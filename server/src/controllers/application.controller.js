import { prisma } from '../config/prisma.js';
import { ApiError } from '../utils/apiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { uploadBuffer } from '../services/storage.service.js';
import { enqueueEmail } from '../jobs/emailQueue.js';
import { templates } from '../templates/email.js';

/* Apply to a project (blueprint §05, §09). Server-enforced rules:
   - must have a paid enrolment
   - project must be published and eligible for the user's tier
   - quota: count of non-rejected applications < applicationQuota → else 409
   - duplicate application blocked by the DB unique constraint (userId, projectId)
   - resume validated + stored, secure URL persisted (never raw bytes) */
export const applyToProject = asyncHandler(async (req, res) => {
  const { projectId, details } = req.body;
  if (!req.file) throw ApiError.badRequest('Resume file is required');

  const enrolment = await prisma.enrolment.findFirst({
    where: { userId: req.user.id, status: 'paid' },
    orderBy: { createdAt: 'desc' },
  });
  if (!enrolment) throw ApiError.forbidden('Pay for a plan before applying');

  const project = await prisma.project.findUnique({ where: { id: projectId } });
  if (!project || project.status !== 'published') throw ApiError.notFound('Project not available');
  if (!project.eligibleTiers.includes(enrolment.durationMonths)) {
    throw ApiError.forbidden('Your plan tier is not eligible for this project');
  }

  // Quota guard — enforced server-side (blueprint §05).
  const used = await prisma.application.count({
    where: { userId: req.user.id, status: { not: 'rejected' } },
  });
  if (used >= enrolment.applicationQuota) {
    throw ApiError.conflict('Application quota reached for your plan', {
      quota: enrolment.applicationQuota,
      used,
    });
  }

  const existing = await prisma.application.findUnique({
    where: { userId_projectId: { userId: req.user.id, projectId } },
  });
  if (existing) throw ApiError.conflict('You have already applied to this project');

  const resumeUrl = await uploadBuffer(req.file.buffer, {
    folder: 'resumes',
    mime: req.file.mimetype,
    resourceType: 'raw',
  });

  let parsedDetails = {};
  try {
    parsedDetails = details ? JSON.parse(details) : {};
  } catch {
    parsedDetails = { note: String(details || '') };
  }

  const application = await prisma.application.create({
    data: {
      userId: req.user.id,
      projectId,
      enrolmentId: enrolment.id,
      resumeUrl,
      details: parsedDetails,
      status: 'applied',
    },
    include: { project: { select: { title: true } } },
  });

  // Keep the latest resume on the profile too.
  await prisma.profile.update({ where: { userId: req.user.id }, data: { resumeUrl } }).catch(() => {});

  enqueueEmail(
    { to: req.user.email, ...templates.applicationReceived({ name: req.user.name, project: project.title }) },
    { userId: req.user.id, type: 'application_received', message: `Application received for ${project.title}` },
  );

  res.status(201).json({ ok: true, application });
});

export const myApplications = asyncHandler(async (req, res) => {
  const applications = await prisma.application.findMany({
    where: { userId: req.user.id },
    include: { project: { select: { id: true, title: true, coverUrl: true, difficulty: true } } },
    orderBy: { createdAt: 'desc' },
  });
  res.json({ ok: true, applications });
});
