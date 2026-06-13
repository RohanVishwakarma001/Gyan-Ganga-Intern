import { prisma } from '../config/prisma.js';
import { ApiError } from '../utils/apiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

/* Select a plan → creates a PENDING enrolment. The seat is only confirmed
   after verified payment (blueprint §06). Reuses an existing pending enrolment
   for the same plan instead of piling up duplicates. */
export const createEnrolment = asyncHandler(async (req, res) => {
  const { planId } = req.body;
  const plan = await prisma.internshipPlan.findUnique({ where: { id: planId } });
  if (!plan) throw ApiError.notFound('Plan not found');

  const existingPending = await prisma.enrolment.findFirst({
    where: { userId: req.user.id, planId, status: 'pending' },
  });
  if (existingPending) return res.status(200).json({ ok: true, enrolment: existingPending });

  const enrolment = await prisma.enrolment.create({
    data: {
      userId: req.user.id,
      planId: plan.id,
      durationMonths: plan.durationMonths,
      price: plan.price,
      applicationQuota: plan.applicationQuota,
      status: 'pending',
    },
  });
  res.status(201).json({ ok: true, enrolment });
});

export const myEnrolments = asyncHandler(async (req, res) => {
  const enrolments = await prisma.enrolment.findMany({
    where: { userId: req.user.id },
    include: { plan: true, payment: true },
    orderBy: { createdAt: 'desc' },
  });
  res.json({ ok: true, enrolments });
});

/* The user's active (paid) enrolment, with quota usage — drives the dashboard. */
export const myActiveEnrolment = asyncHandler(async (req, res) => {
  const enrolment = await prisma.enrolment.findFirst({
    where: { userId: req.user.id, status: 'paid' },
    include: { plan: true },
    orderBy: { createdAt: 'desc' },
  });
  if (!enrolment) return res.json({ ok: true, enrolment: null, quotaUsed: 0 });

  const quotaUsed = await prisma.application.count({
    where: { userId: req.user.id, status: { not: 'rejected' } },
  });
  res.json({ ok: true, enrolment, quotaUsed, quotaRemaining: enrolment.applicationQuota - quotaUsed });
});
