import { prisma } from '../config/prisma.js';
import { ApiError } from '../utils/apiError.js';
import { env } from '../config/env.js';
import { buildOfferLetter, buildCertificate } from './pdf.service.js';
import { uploadBuffer } from './storage.service.js';
import { enqueueEmail } from '../jobs/emailQueue.js';
import { templates } from '../templates/email.js';
import { logger } from '../utils/logger.js';

/* Confirm a verified payment exactly once (idempotent on razorpayOrderId),
   mark the enrolment paid, generate + store the offer letter, and queue the
   offer-letter email. Wrapped in a DB transaction so a retried request never
   creates two enrolments or charges twice (blueprint §12). */
export async function confirmPaidEnrolment({ enrolmentId, orderId, paymentId, signature }) {
  const enrolment = await prisma.enrolment.findUnique({
    where: { id: enrolmentId },
    include: { payment: true, plan: true, user: true },
  });
  if (!enrolment) throw ApiError.notFound('Enrolment not found');
  if (!enrolment.payment || enrolment.payment.razorpayOrderId !== orderId) {
    throw ApiError.badRequest('Order does not match this enrolment');
  }

  // Idempotency: already confirmed → return existing offer doc, do nothing else.
  if (enrolment.status === 'paid') {
    const existing = await prisma.document.findFirst({
      where: { userId: enrolment.userId, type: 'offer' },
      orderBy: { issuedAt: 'desc' },
    });
    return { enrolment, offer: existing, alreadyConfirmed: true };
  }

  const now = new Date();
  const endsAt = new Date(now);
  endsAt.setMonth(endsAt.getMonth() + enrolment.durationMonths);

  const updated = await prisma.$transaction(async (tx) => {
    await tx.payment.update({
      where: { enrolmentId },
      data: { status: 'paid', razorpayPaymentId: paymentId, signature },
    });
    return tx.enrolment.update({
      where: { id: enrolmentId },
      data: { status: 'paid', startsAt: now, endsAt },
      include: { plan: true, user: true },
    });
  });

  // Generate + store the branded offer letter (outside the txn — external I/O).
  let offer = null;
  try {
    const pdf = await buildOfferLetter({
      name: updated.user.name,
      planName: updated.plan.name,
      durationMonths: updated.durationMonths,
      quota: updated.applicationQuota,
      date: now.toDateString(),
      refId: `GG-OFR-${updated.id.slice(-8).toUpperCase()}`,
    });
    const fileUrl = await uploadBuffer(pdf, { folder: 'offers', mime: 'application/pdf', resourceType: 'raw' });
    offer = await prisma.document.create({
      data: { userId: updated.userId, type: 'offer', fileUrl, meta: { plan: updated.plan.name } },
    });
  } catch (err) {
    logger.error('offer letter generation failed:', err.message);
  }

  enqueueEmail(
    {
      to: updated.user.email,
      ...templates.offerLetter({
        name: updated.user.name,
        plan: updated.plan.name,
        offerUrl: offer?.fileUrl || `${env.clientOrigin}/dashboard`,
        dashboardUrl: `${env.clientOrigin}/dashboard`,
      }),
    },
    { userId: updated.userId, type: 'offer_letter', message: 'Your offer letter is ready 🎉' },
  );

  return { enrolment: updated, offer, alreadyConfirmed: false };
}

/* Issue a verifiable completion certificate and email it. */
export async function issueCertificate({ userId, projectTitle, durationMonths }) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw ApiError.notFound('User not found');

  const now = new Date();
  // Create the row first so we have a stable cert id baked into the PDF + verify URL.
  const doc = await prisma.document.create({
    data: { userId, type: 'certificate', fileUrl: 'pending', meta: { projectTitle, durationMonths } },
  });
  const verifyUrl = `${env.clientOrigin}/verify/${doc.id}`;

  const pdf = await buildCertificate({
    name: user.name,
    projectTitle,
    durationMonths,
    date: now.toDateString(),
    certId: doc.id,
    verifyUrl,
  });
  const fileUrl = await uploadBuffer(pdf, { folder: 'certificates', mime: 'application/pdf', resourceType: 'raw' });
  const updated = await prisma.document.update({ where: { id: doc.id }, data: { fileUrl } });

  enqueueEmail(
    { to: user.email, ...templates.certificate({ name: user.name, certUrl: fileUrl, verifyUrl }) },
    { userId, type: 'certificate', message: 'Your completion certificate is ready 🏆' },
  );

  return updated;
}
