import multer from 'multer';
import { ApiError } from '../utils/apiError.js';

/* In-memory upload; the storage service decides where bytes land
   (Cloudinary or local disk). MIME type and size are validated here AND
   re-validated server-side in the service — never trust the extension (§14). */

const RESUME_TYPES = new Set([
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
]);

const IMAGE_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp']);

export const uploadResume = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB cap
  fileFilter: (_req, file, cb) => {
    if (!RESUME_TYPES.has(file.mimetype)) {
      return cb(new ApiError(400, 'Resume must be a PDF or Word document'));
    }
    cb(null, true);
  },
}).single('resume');

export const uploadImage = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (!IMAGE_TYPES.has(file.mimetype)) {
      return cb(new ApiError(400, 'Cover must be a PNG, JPEG or WebP image'));
    }
    cb(null, true);
  },
}).single('cover');

/* Adapt multer's callback-style middleware to surface clean errors. */
export const handleUpload = (mw) => (req, res, next) =>
  mw(req, res, (err) => {
    if (err) {
      if (err.code === 'LIMIT_FILE_SIZE') return next(new ApiError(400, 'File exceeds 5 MB limit'));
      return next(err instanceof ApiError ? err : new ApiError(400, err.message));
    }
    next();
  });
