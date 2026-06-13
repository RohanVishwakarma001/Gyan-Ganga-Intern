import { prisma } from '../config/prisma.js';
import { ApiError } from '../utils/apiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { uploadBuffer } from '../services/storage.service.js';
import { enqueueEmail } from '../jobs/emailQueue.js';
import { templates } from '../templates/email.js';
import { issueCertificate } from '../services/enrolment.service.js';

/* ── Dashboard KPIs (blueprint §07) ───────────────────────── */
export const dashboard = asyncHandler(async (_req, res) => {
  const [enrolments, paidEnrolments, pendingApps, activeInterns, revenueAgg, projects, byStatus] =
    await Promise.all([
      prisma.enrolment.count(),
      prisma.enrolment.count({ where: { status: 'paid' } }),
      prisma.application.count({ where: { status: { in: ['applied', 'under_review'] } } }),
      prisma.application.count({ where: { status: 'approved' } }),
      prisma.payment.aggregate({ _sum: { amount: true }, where: { status: 'paid' } }),
      prisma.project.count({ where: { status: 'published' } }),
      prisma.application.groupBy({ by: ['status'], _count: true }),
    ]);

  res.json({
    ok: true,
    kpis: {
      enrolments,
      paidEnrolments,
      revenue: (revenueAgg._sum.amount || 0) / 100, // ₹
      pendingApplications: pendingApps,
      activeInterns,
      publishedProjects: projects,
      conversionRate: enrolments ? Math.round((paidEnrolments / enrolments) * 100) : 0,
    },
    applicationsByStatus: byStatus.map((b) => ({ status: b.status, count: b._count })),
  });
});

/* ── Projects CRUD ────────────────────────────────────────── */
export const createProject = asyncHandler(async (req, res) => {
  const { title, summary, description, difficulty, seats, status } = req.body;
  const techStack = parseArray(req.body.techStack);
  const eligibleTiers = parseArray(req.body.eligibleTiers).map(Number).filter(Boolean);

  let coverUrl = null;
  if (req.file) {
    coverUrl = await uploadBuffer(req.file.buffer, { folder: 'covers', mime: req.file.mimetype, resourceType: 'image' });
  }

  const project = await prisma.project.create({
    data: {
      createdById: req.user.id,
      title,
      summary,
      description,
      difficulty: difficulty || 'Intermediate',
      seats: Number(seats) || 10,
      techStack,
      eligibleTiers: eligibleTiers.length ? eligibleTiers : [1, 2, 3],
      coverUrl,
      status: status === 'published' ? 'published' : 'draft',
    },
  });
  res.status(201).json({ ok: true, project });
});

export const updateProject = asyncHandler(async (req, res) => {
  const data = {};
  const { title, summary, description, difficulty, seats, status } = req.body;
  if (title !== undefined) data.title = title;
  if (summary !== undefined) data.summary = summary;
  if (description !== undefined) data.description = description;
  if (difficulty !== undefined) data.difficulty = difficulty;
  if (seats !== undefined) data.seats = Number(seats);
  if (status !== undefined) data.status = status;
  if (req.body.techStack !== undefined) data.techStack = parseArray(req.body.techStack);
  if (req.body.eligibleTiers !== undefined)
    data.eligibleTiers = parseArray(req.body.eligibleTiers).map(Number).filter(Boolean);
  if (req.file)
    data.coverUrl = await uploadBuffer(req.file.buffer, { folder: 'covers', mime: req.file.mimetype, resourceType: 'image' });

  const project = await prisma.project.update({ where: { id: req.params.id }, data });
  res.json({ ok: true, project });
});

export const listAllProjects = asyncHandler(async (_req, res) => {
  const projects = await prisma.project.findMany({
    orderBy: { createdAt: 'desc' },
    include: { _count: { select: { applications: true } } },
  });
  res.json({ ok: true, projects });
});

/* ── Application inbox + decisions ────────────────────────── */
export const listApplications = asyncHandler(async (req, res) => {
  const { status, projectId } = req.query;
  const where = {};
  if (status) where.status = status;
  if (projectId) where.projectId = projectId;

  const applications = await prisma.application.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    include: {
      user: { select: { id: true, name: true, email: true } },
      project: { select: { id: true, title: true } },
      enrolment: { select: { durationMonths: true } },
    },
  });
  res.json({ ok: true, applications });
});

export const decideApplication = asyncHandler(async (req, res) => {
  const { decision, adminNote } = req.body; // 'approved' | 'rejected'
  if (!['approved', 'rejected'].includes(decision)) throw ApiError.badRequest('Invalid decision');

  const application = await prisma.application.findUnique({
    where: { id: req.params.id },
    include: { user: true, project: true },
  });
  if (!application) throw ApiError.notFound('Application not found');

  const updated = await prisma.application.update({
    where: { id: application.id },
    data: { status: decision, adminNote: adminNote || null, decidedAt: new Date() },
  });

  const tpl =
    decision === 'approved'
      ? templates.applicationApproved({ name: application.user.name, project: application.project.title })
      : templates.applicationRejected({ name: application.user.name, project: application.project.title, reason: adminNote });

  enqueueEmail(
    { to: application.user.email, ...tpl },
    {
      userId: application.userId,
      type: `application_${decision}`,
      message: `Your application for ${application.project.title} was ${decision}`,
    },
  );

  res.json({ ok: true, application: updated });
});

/* ── Users & payments view ────────────────────────────────── */
export const listUsers = asyncHandler(async (_req, res) => {
  const users = await prisma.user.findMany({
    where: { role: 'student' },
    orderBy: { createdAt: 'desc' },
    select: {
      id: true,
      name: true,
      email: true,
      isVerified: true,
      createdAt: true,
      enrolments: {
        select: { durationMonths: true, status: true, price: true, payment: { select: { status: true } } },
        orderBy: { createdAt: 'desc' },
      },
      _count: { select: { applications: true } },
    },
  });
  res.json({ ok: true, users });
});

/* ── Document control: issue / resend offer or certificate ── */
export const issueDocument = asyncHandler(async (req, res) => {
  const { userId, type, projectTitle, durationMonths } = req.body;
  if (type !== 'certificate') throw ApiError.badRequest('Only certificate issuance is supported here; offer letters are auto-generated on payment');

  const doc = await issueCertificate({
    userId,
    projectTitle: projectTitle || null,
    durationMonths: Number(durationMonths) || 1,
  });
  res.status(201).json({ ok: true, document: doc });
});

/* helper: accept JSON arrays, comma strings, or repeated fields from multipart */
function parseArray(value) {
  if (Array.isArray(value)) return value;
  if (typeof value !== 'string') return [];
  const t = value.trim();
  if (!t) return [];
  if (t.startsWith('[')) {
    try {
      return JSON.parse(t);
    } catch {
      /* fall through */
    }
  }
  return t.split(',').map((s) => s.trim()).filter(Boolean);
}
