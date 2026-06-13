import { Router } from 'express';
import { z } from 'zod';
import { validate } from '../middleware/validate.js';
import { requireAuth, optionalAuth } from '../middleware/auth.js';
import { requireVerified } from '../middleware/rbac.js';
import { toolLimiter } from '../middleware/rateLimit.js';
import { handleUpload, uploadResume } from '../middleware/upload.js';

import { listPlans } from '../controllers/plan.controller.js';
import * as enrol from '../controllers/enrolment.controller.js';
import * as projects from '../controllers/project.controller.js';
import * as apps from '../controllers/application.controller.js';
import * as tools from '../controllers/tools.controller.js';
import * as docs from '../controllers/document.controller.js';

const router = Router();

// Plans & catalogue (browsable; auth optional so eligibility can be annotated)
router.get('/plans', listPlans);
router.get('/projects', optionalAuth, projects.listProjects);
router.get('/projects/:id', optionalAuth, projects.getProject);

// Enrolment
const enrolSchema = z.object({ planId: z.string().min(1) });
router.post('/enrolments', requireAuth, requireVerified, validate(enrolSchema), enrol.createEnrolment);
router.get('/enrolments/me', requireAuth, enrol.myEnrolments);
router.get('/enrolments/active', requireAuth, enrol.myActiveEnrolment);

// Applications (resume multipart upload)
router.post('/applications', requireAuth, requireVerified, handleUpload(uploadResume), apps.applyToProject);
router.get('/applications/me', requireAuth, apps.myApplications);

// Career tools
const resumeSchema = z.object({
  resumeText: z.string().min(30, 'Paste at least a few lines of your resume'),
  targetRole: z.string().max(120).optional(),
  jobDescription: z.string().max(8000).optional(),
});
const linkedinSchema = z.object({
  headline: z.string().max(300).optional().default(''),
  about: z.string().max(4000).optional().default(''),
  experience: z.string().max(8000).optional().default(''),
  targetRole: z.string().max(120).optional().default(''),
});
router.post('/tools/resume', requireAuth, toolLimiter, validate(resumeSchema), tools.runResumeOptimizer);
router.post('/tools/linkedin', requireAuth, toolLimiter, validate(linkedinSchema), tools.runLinkedinOptimizer);
router.get('/tools/history', requireAuth, tools.toolHistory);

// Documents & notifications
router.get('/documents/me', requireAuth, docs.myDocuments);
router.get('/notifications', requireAuth, docs.myNotifications);
router.post('/notifications/read', requireAuth, docs.markNotificationsRead);

export default router;
