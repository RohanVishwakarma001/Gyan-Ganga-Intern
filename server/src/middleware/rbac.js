import { ApiError } from '../utils/apiError.js';

/* Role-based access control. Quota limits and role checks are NEVER trusted
   from the frontend (blueprint §04) — they live here, in middleware. */
export const requireRole =
  (...roles) =>
  (req, _res, next) => {
    if (!req.user) return next(ApiError.unauthorized());
    if (!roles.includes(req.user.role)) return next(ApiError.forbidden('Insufficient role'));
    next();
  };

export const requireAdmin = requireRole('admin', 'super_admin');
export const requireVerified = (req, _res, next) => {
  if (!req.user?.isVerified) return next(ApiError.forbidden('Please verify your email first'));
  next();
};
