import { api } from './api.js';

function loadRazorpay() {
  return new Promise((resolve) => {
    if (window.Razorpay) return resolve(true);
    const s = document.createElement('script');
    s.src = 'https://checkout.razorpay.com/v1/checkout.js';
    s.onload = () => resolve(true);
    s.onerror = () => resolve(false);
    document.body.appendChild(s);
  });
}

/**
 * Run the full payment flow for an enrolment.
 * In mock mode (no Razorpay keys) it completes instantly via the dev helper.
 * In live mode it opens the real Razorpay checkout widget.
 * Returns the verify response ({ enrolment, offer }).
 */
export async function payForEnrolment(enrolmentId, user) {
  const { data: orderRes } = await api.post('/payments/order', { enrolmentId });
  const { order, mode, keyId } = orderRes;

  if (mode === 'mock') {
    // Simulate a successful checkout: fetch a valid dev signature, then verify.
    const { data: sig } = await api.post('/payments/mock-complete', { razorpay_order_id: order.id });
    const { data } = await api.post('/payments/verify', {
      enrolmentId,
      razorpay_order_id: sig.razorpay_order_id,
      razorpay_payment_id: sig.razorpay_payment_id,
      razorpay_signature: sig.razorpay_signature,
    });
    return data;
  }

  // Live Razorpay checkout.
  const ok = await loadRazorpay();
  if (!ok) throw new Error('Failed to load Razorpay checkout');

  return new Promise((resolve, reject) => {
    const rzp = new window.Razorpay({
      key: keyId,
      amount: order.amount,
      currency: order.currency,
      name: 'GYAN GANGA',
      description: 'Internship enrolment',
      order_id: order.id,
      prefill: { name: user?.name, email: user?.email },
      theme: { color: '#7c3aed' },
      handler: async (resp) => {
        try {
          const { data } = await api.post('/payments/verify', {
            enrolmentId,
            razorpay_order_id: resp.razorpay_order_id,
            razorpay_payment_id: resp.razorpay_payment_id,
            razorpay_signature: resp.razorpay_signature,
          });
          resolve(data);
        } catch (e) {
          reject(e);
        }
      },
      modal: { ondismiss: () => reject(new Error('Payment cancelled')) },
    });
    rzp.open();
  });
}
