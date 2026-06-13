import { prisma } from '../config/prisma.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const listPlans = asyncHandler(async (_req, res) => {
  const plans = await prisma.internshipPlan.findMany({ orderBy: { durationMonths: 'asc' } });
  res.json({ ok: true, plans });
});
