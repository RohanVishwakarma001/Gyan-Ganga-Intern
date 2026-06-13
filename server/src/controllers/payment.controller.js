import { prisma } from '../config/prisma.js';
import { ApiError } from '../utils/apiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  createOrder,
  verifySignature,
  verifyWebhook,
  mockSignature,
  paymentMode,
  publicKey,
} from '../services/payment.service.js';
import { confirmPaidEnrolment } from '../services/enrolment.service.js';

/* 1) Create a Razorpay order. Amount is taken from the enrolment (server-side),
      never from the request body. Idempotent: reuses the order on retry. */
export const createPaymentOrder = asyncHandler(async (req, res) => {
  const { enrolmentId } = req.body;
  const enrolment = await prisma.enrolment.findFirst({
    where: { id: enrolmentId, userId: req.user.id },
    include: { payment: true, plan: true },
  });
  if (!enrolment) throw ApiError.notFound('Enrolment not found');
  if (enrolment.status === 'paid') throw ApiError.conflict('Enrolment already paid');

  // Reuse a previously created order for this enrolment (idempotency anchor).
  if (enrolment.payment?.razorpayOrderId && enrolment.payment.status === 'created') {
    return res.json({
      ok: true,
      mode: paymentMode,
      keyId: publicKey,
      order: { id: enrolment.payment.razorpayOrderId, amount: enrolment.payment.amount, currency: 'INR' },
    });
  }

  const order = await createOrder({
    amount: enrolment.price,
    receipt: `enr_${enrolment.id}`,
    notes: { enrolmentId: enrolment.id, plan: enrolment.plan.name },
  });

  await prisma.payment.upsert({
    where: { enrolmentId: enrolment.id },
    create: { enrolmentId: enrolment.id, razorpayOrderId: order.id, amount: enrolment.price, status: 'created' },
    update: { razorpayOrderId: order.id, amount: enrolment.price, status: 'created' },
  });

  res.json({ ok: true, mode: paymentMode, keyId: publicKey, order });
});

/* 2) Verify the HMAC signature, then confirm the enrolment + queue the offer
      letter. Returns the dev signature helper only in mock mode for the demo UI. */
export const verifyPayment = asyncHandler(async (req, res) => {
  const { enrolmentId, razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;

  if (!verifySignature({ orderId: razorpay_order_id, paymentId: razorpay_payment_id, signature: razorpay_signature })) {
    await prisma.payment.updateMany({ where: { razorpayOrderId: razorpay_order_id }, data: { status: 'failed' } });
    throw ApiError.badRequest('Invalid payment signature');
  }

  const result = await confirmPaidEnrolment({
    enrolmentId,
    orderId: razorpay_order_id,
    paymentId: razorpay_payment_id,
    signature: razorpay_signature,
  });

  res.json({ ok: true, enrolment: result.enrolment, offer: result.offer, alreadyConfirmed: result.alreadyConfirmed });
});

/* Mock-mode only: returns the signature a real Razorpay checkout would produce,
   so the demo "Pay" button can complete the verified flow offline. */
export const mockComplete = asyncHandler(async (req, res) => {
  if (paymentMode !== 'mock') throw ApiError.forbidden('Mock completion is disabled in live mode');
  const { razorpay_order_id } = req.body;
  const payment = await prisma.payment.findUnique({ where: { razorpayOrderId: razorpay_order_id } });
  if (!payment) throw ApiError.notFound('Order not found');
  const razorpay_payment_id = `pay_mock_${Date.now()}`;
  const razorpay_signature = mockSignature({ orderId: razorpay_order_id, paymentId: razorpay_payment_id });
  res.json({ ok: true, razorpay_order_id, razorpay_payment_id, razorpay_signature });
});

/* 3) Webhook — independent source of truth for payment state (§12.5). */
export const webhook = asyncHandler(async (req, res) => {
  const signature = req.headers['x-razorpay-signature'];
  const raw = req.body instanceof Buffer ? req.body.toString('utf8') : JSON.stringify(req.body);
  if (!verifyWebhook(raw, signature)) throw ApiError.badRequest('Invalid webhook signature');

  const event = typeof req.body === 'object' && !(req.body instanceof Buffer) ? req.body : JSON.parse(raw);
  const entity = event?.payload?.payment?.entity;
  if (event?.event === 'payment.captured' && entity?.order_id) {
    const payment = await prisma.payment.findUnique({
      where: { razorpayOrderId: entity.order_id },
      include: { enrolment: true },
    });
    if (payment && payment.enrolment.status !== 'paid') {
      await confirmPaidEnrolment({
        enrolmentId: payment.enrolmentId,
        orderId: entity.order_id,
        paymentId: entity.id,
        signature: 'webhook',
      }).catch(() => {});
    }
  }
  res.json({ ok: true });
});
