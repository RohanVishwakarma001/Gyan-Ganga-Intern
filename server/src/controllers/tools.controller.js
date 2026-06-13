import { prisma } from '../config/prisma.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { optimizeResume, optimizeLinkedin, toolsMode } from '../services/tools.service.js';

export const runResumeOptimizer = asyncHandler(async (req, res) => {
  const { resumeText, targetRole, jobDescription } = req.body;
  const { atsScore, suggestions } = await optimizeResume({ resumeText, targetRole, jobDescription });

  const review = await prisma.resumeReview.create({
    data: {
      userId: req.user.id,
      input: { targetRole: targetRole || null, jobDescription: jobDescription || null },
      atsScore,
      suggestions,
    },
  });
  res.json({ ok: true, engine: toolsMode, atsScore, suggestions, reviewId: review.id });
});

export const runLinkedinOptimizer = asyncHandler(async (req, res) => {
  const { headline, about, experience, targetRole } = req.body;
  const { score, suggestions } = await optimizeLinkedin({ headline, about, experience, targetRole });

  const review = await prisma.linkedinReview.create({
    data: {
      userId: req.user.id,
      input: { headline, targetRole: targetRole || null },
      score,
      suggestions,
    },
  });
  res.json({ ok: true, engine: toolsMode, score, suggestions, reviewId: review.id });
});

export const toolHistory = asyncHandler(async (req, res) => {
  const [resume, linkedin] = await Promise.all([
    prisma.resumeReview.findMany({ where: { userId: req.user.id }, orderBy: { createdAt: 'desc' }, take: 10 }),
    prisma.linkedinReview.findMany({ where: { userId: req.user.id }, orderBy: { createdAt: 'desc' }, take: 10 }),
  ]);
  res.json({ ok: true, resume, linkedin });
});
