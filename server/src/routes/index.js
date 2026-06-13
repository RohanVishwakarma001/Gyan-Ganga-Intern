import { Router } from 'express';
import authRoutes from './auth.routes.js';
import studentRoutes from './student.routes.js';
import paymentRoutes from './payment.routes.js';
import adminRoutes from './admin.routes.js';
import { verifyCertificate } from '../controllers/document.controller.js';
import { storageMode } from '../services/storage.service.js';
import { mailMode } from '../services/mail.service.js';
import { paymentMode } from '../services/payment.service.js';
import { toolsMode } from '../services/tools.service.js';

const router = Router();

router.get('/health', (_req, res) =>
  res.json({
    ok: true,
    service: 'gyan-ganga-api',
    modes: { payment: paymentMode, storage: storageMode, mail: mailMode, tools: toolsMode },
  }),
);

router.use('/auth', authRoutes);
router.use('/payments', paymentRoutes);
router.use('/admin', adminRoutes);

// Public certificate verification (blueprint §17).
router.get('/verify/:id', verifyCertificate);

// Student + catalogue routes mounted at root of /api.
router.use('/', studentRoutes);

export default router;
