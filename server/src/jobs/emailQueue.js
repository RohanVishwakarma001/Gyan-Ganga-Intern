import { sendMail } from '../services/mail.service.js';
import { prisma } from '../config/prisma.js';
import { logger } from '../utils/logger.js';

/* In-process email queue with retry (blueprint §13). A slow mail call never
   blocks the API response, and transient failures retry with backoff. Every
   email is mirrored to the notifications table for the in-app bell.
   Swap this module for a BullMQ-backed worker in production without touching callers. */

const MAX_ATTEMPTS = 4;
const queue = [];
let draining = false;

async function processJob(job) {
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    try {
      await sendMail(job.mail);
      return true;
    } catch (err) {
      logger.warn(`email attempt ${attempt}/${MAX_ATTEMPTS} failed for ${job.mail.to}: ${err.message}`);
      if (attempt === MAX_ATTEMPTS) {
        logger.error(`email permanently failed for ${job.mail.to} (${job.mail.subject})`);
        return false;
      }
      await new Promise((r) => setTimeout(r, attempt * attempt * 500)); // 0.5s,2s,4.5s backoff
    }
  }
}

async function drain() {
  if (draining) return;
  draining = true;
  while (queue.length) {
    const job = queue.shift();
    await processJob(job);
  }
  draining = false;
}

/**
 * Enqueue an email and (optionally) write an in-app notification.
 * @param {{ to:string, subject:string, html:string, attachments?:any[] }} mail
 * @param {{ userId?:string, type?:string, message?:string }} [notify]
 */
export function enqueueEmail(mail, notify) {
  queue.push({ mail });
  setImmediate(drain);

  if (notify?.userId) {
    prisma.notification
      .create({
        data: {
          userId: notify.userId,
          type: notify.type || 'email',
          message: notify.message || mail.subject,
        },
      })
      .catch((e) => logger.error('notification write failed:', e.message));
  }
}

export default enqueueEmail;
