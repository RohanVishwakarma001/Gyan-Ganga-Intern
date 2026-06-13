import { prisma } from '../config/prisma.js';
import { ApiError } from '../utils/apiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const myDocuments = asyncHandler(async (req, res) => {
  const documents = await prisma.document.findMany({
    where: { userId: req.user.id },
    orderBy: { issuedAt: 'desc' },
  });
  res.json({ ok: true, documents });
});

export const myNotifications = asyncHandler(async (req, res) => {
  const notifications = await prisma.notification.findMany({
    where: { userId: req.user.id },
    orderBy: { createdAt: 'desc' },
    take: 30,
  });
  res.json({ ok: true, notifications, unread: notifications.filter((n) => !n.read).length });
});

export const markNotificationsRead = asyncHandler(async (req, res) => {
  await prisma.notification.updateMany({ where: { userId: req.user.id, read: false }, data: { read: true } });
  res.json({ ok: true });
});

/* PUBLIC verify page (blueprint §17): recruiters check a certificate by id. */
export const verifyCertificate = asyncHandler(async (req, res) => {
  const doc = await prisma.document.findUnique({
    where: { id: req.params.id },
    include: { user: { select: { name: true } } },
  });
  if (!doc || doc.type !== 'certificate') throw ApiError.notFound('Certificate not found');
  res.json({
    ok: true,
    valid: true,
    certificate: {
      id: doc.id,
      holder: doc.user.name,
      issuedAt: doc.issuedAt,
      fileUrl: doc.fileUrl,
      meta: doc.meta,
    },
  });
});
