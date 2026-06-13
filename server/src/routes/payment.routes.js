import { Router } from 'express';
import { z } from 'zod';
import { validate } from '../middleware/validate.js';
import { requireAuth } from '../middleware/auth.js';
import { requireVerified } from '../middleware/rbac.js';
import { paymentLimiter } from '../middleware/rateLimit.js';
import * as pay from '../controllers/payment.controller.js';

const router = Router();

router.post(
  '/order',
  requireAuth,
  requireVerified,
  paymentLimiter,
  validate(z.object({ enrolmentId: z.string().min(1) })),
  pay.createPaymentOrder,
);

router.post(
  '/verify',
  requireAuth,
  paymentLimiter,
  validate(
    z.object({
      enrolmentId: z.string().min(1),
      razorpay_order_id: z.string().min(1),
      razorpay_payment_id: z.string().min(1),
      razorpay_signature: z.string().min(1),
    }),
  ),
  pay.verifyPayment,
);

// Mock-mode helper (disabled automatically when live keys are present).
router.post('/mock-complete', requireAuth, validate(z.object({ razorpay_order_id: z.string().min(1) })), pay.mockComplete);

export default router;
