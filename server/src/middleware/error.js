import { ApiError } from '../utils/apiError.js';
import { logger } from '../utils/logger.js';

export function notFound(_req, res) {
  res.status(404).json({ ok: false, error: 'Route not found' });
}

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, _req, res, _next) {
  // Prisma unique-constraint → 409
  if (err?.code === 'P2002') {
    return res.status(409).json({ ok: false, error: 'Resource already exists', details: err.meta?.target });
  }
  if (err?.code === 'P2025') {
    return res.status(404).json({ ok: false, error: 'Resource not found' });
  }

  if (err instanceof ApiError) {
    if (err.status >= 500) logger.error(err);
    return res.status(err.status).json({ ok: false, error: err.message, details: err.details });
  }

  logger.error('Unhandled error:', err);
  res.status(500).json({ ok: false, error: 'Internal server error' });
}
