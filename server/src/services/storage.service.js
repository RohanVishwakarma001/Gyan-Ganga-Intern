import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { v2 as cloudinary } from 'cloudinary';
import { env } from '../config/env.js';
import { logger } from '../utils/logger.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const UPLOAD_DIR = path.resolve(__dirname, '../../storage/uploads');

if (env.cloudinary.enabled) {
  cloudinary.config({
    cloud_name: env.cloudinary.cloudName,
    api_key: env.cloudinary.apiKey,
    api_secret: env.cloudinary.apiSecret,
    secure: true,
  });
}

const extFor = (mime) =>
  ({
    'application/pdf': '.pdf',
    'application/msword': '.doc',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document': '.docx',
    'image/png': '.png',
    'image/jpeg': '.jpg',
    'image/webp': '.webp',
  })[mime] || '';

/**
 * Persist a buffer and return its public URL.
 * @param {Buffer} buffer
 * @param {{ folder?: string, mime?: string, resourceType?: 'raw'|'image'|'auto' }} opts
 */
export async function uploadBuffer(buffer, { folder = 'misc', mime = '', resourceType = 'auto' } = {}) {
  if (env.cloudinary.enabled) {
    return new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        { folder: `gyan-ganga/${folder}`, resource_type: resourceType },
        (err, result) => (err ? reject(err) : resolve(result.secure_url)),
      );
      stream.end(buffer);
    });
  }

  // Local-disk fallback (dev).
  const dir = path.join(UPLOAD_DIR, folder);
  await fs.mkdir(dir, { recursive: true });
  const name = `${crypto.randomBytes(12).toString('hex')}${extFor(mime)}`;
  await fs.writeFile(path.join(dir, name), buffer);
  const url = `${env.publicApiUrl}/uploads/${folder}/${name}`;
  logger.debug(`stored file locally → ${url}`);
  return url;
}

export const storageMode = env.cloudinary.enabled ? 'cloudinary' : 'local-disk';
