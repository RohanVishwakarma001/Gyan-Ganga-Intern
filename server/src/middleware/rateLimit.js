import rateLimit from 'express-rate-limit';

const make = (windowMs, max, message) =>
  rateLimit({
    windowMs,
    max,
    standardHeaders: true,
    legacyHeaders: false,
    message: { ok: false, error: message },
  });

// Throttle auth, payment and tool endpoints to deter abuse / brute force (§15).
export const authLimiter = make(15 * 60 * 1000, 50, 'Too many auth attempts, try again later');
export const paymentLimiter = make(15 * 60 * 1000, 60, 'Too many payment requests');
export const toolLimiter = make(60 * 60 * 1000, 40, 'Optimizer rate limit reached, try again later');
export const globalLimiter = make(60 * 1000, 300, 'Too many requests');
