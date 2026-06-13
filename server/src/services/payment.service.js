import crypto from 'node:crypto';
import Razorpay from 'razorpay';
import { env } from '../config/env.js';
import { logger } from '../utils/logger.js';

/* Razorpay integration (blueprint §12). The secret key lives ONLY here on the
   server. Amount is decided server-side, never trusted from the browser. When
   no keys are configured we run in MOCK mode so the full pay→verify→offer-letter
   loop works offline; the signature check still runs against the dev secret. */

const live = env.razorpay.enabled;
const rzp = live ? new Razorpay({ key_id: env.razorpay.keyId, key_secret: env.razorpay.keySecret }) : null;

// In mock mode we sign with this fixed secret so the client can produce a valid signature.
const MOCK_SECRET = 'mock_dev_secret';
const secret = live ? env.razorpay.keySecret : MOCK_SECRET;

export const paymentMode = live ? 'razorpay-live' : 'mock';
export const publicKey = live ? env.razorpay.keyId : 'rzp_test_mock';

/** Create an order for a server-decided amount (in paise). */
export async function createOrder({ amount, receipt, notes }) {
  if (live) {
    const order = await rzp.orders.create({ amount, currency: 'INR', receipt, notes });
    return { id: order.id, amount: order.amount, currency: order.currency };
  }
  // Mock order
  const id = `order_mock_${crypto.randomBytes(8).toString('hex')}`;
  logger.debug(`[mock pay] created ${id} for ₹${amount / 100}`);
  return { id, amount, currency: 'INR' };
}

/** Recompute HMAC-SHA256(order_id|payment_id) and compare in constant time. */
export function verifySignature({ orderId, paymentId, signature }) {
  const expected = crypto.createHmac('sha256', secret).update(`${orderId}|${paymentId}`).digest('hex');
  try {
    return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(signature || ''));
  } catch {
    return false;
  }
}

/** For mock mode only: lets the client/server produce the signature a real
 *  Razorpay checkout would return, so verification passes end-to-end. */
export function mockSignature({ orderId, paymentId }) {
  return crypto.createHmac('sha256', secret).update(`${orderId}|${paymentId}`).digest('hex');
}

/** Verify a Razorpay webhook payload signature. */
export function verifyWebhook(rawBody, signature) {
  if (!env.razorpay.webhookSecret) return !live; // accept in mock/dev
  const expected = crypto
    .createHmac('sha256', env.razorpay.webhookSecret)
    .update(rawBody)
    .digest('hex');
  try {
    return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(signature || ''));
  } catch {
    return false;
  }
}
