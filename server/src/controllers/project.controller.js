import { prisma } from '../config/prisma.js';
import { ApiError } from '../utils/apiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

/* Public-facing catalogue: published projects, annotated with whether the
   current user's tier may apply (blueprint §06 step 5). */
export const listProjects = asyncHandler(async (req, res) => {
  const projects = await prisma.project.findMany({
    where: { status: 'published' },
    orderBy: { createdAt: 'desc' },
    include: { _count: { select: { applications: true } } },
  });

  let tier = null;
  let appliedIds = new Set();
  if (req.user) {
    const enrolment = await prisma.enrolment.findFirst({
      where: { userId: req.user.id, status: 'paid' },
      orderBy: { createdAt: 'desc' },
    });
    tier = enrolment?.durationMonths ?? null;
    const apps = await prisma.application.findMany({
      where: { userId: req.user.id },
      select: { projectId: true },
    });
    appliedIds = new Set(apps.map((a) => a.projectId));
  }

  const data = projects.map((p) => ({
    ...p,
    seatsLeft: Math.max(0, p.seats - p._count.applications),
    eligibleForTier: tier ? p.eligibleTiers.includes(tier) : false,
    alreadyApplied: appliedIds.has(p.id),
  }));
  res.json({ ok: true, projects: data, tier });
});

export const getProject = asyncHandler(async (req, res) => {
  const project = await prisma.project.findUnique({
    where: { id: req.params.id },
    include: { _count: { select: { applications: true } } },
  });
  if (!project || project.status === 'archived') throw ApiError.notFound('Project not found');
  res.json({
    ok: true,
    project: { ...project, seatsLeft: Math.max(0, project.seats - project._count.applications) },
  });
});
