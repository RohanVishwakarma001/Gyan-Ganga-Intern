import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { requireAdmin } from '../middleware/rbac.js';
import { handleUpload, uploadImage } from '../middleware/upload.js';
import * as admin from '../controllers/admin.controller.js';

const router = Router();

// Every admin route is guarded by auth + role middleware (blueprint §04).
router.use(requireAuth, requireAdmin);

router.get('/dashboard', admin.dashboard);

router.get('/projects', admin.listAllProjects);
router.post('/projects', handleUpload(uploadImage), admin.createProject);
router.patch('/projects/:id', handleUpload(uploadImage), admin.updateProject);

router.get('/applications', admin.listApplications);
router.patch('/applications/:id', admin.decideApplication);

router.get('/users', admin.listUsers);
router.post('/documents', admin.issueDocument);

export default router;
