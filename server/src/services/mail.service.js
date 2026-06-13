import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import nodemailer from 'nodemailer';
import { env } from '../config/env.js';
import { logger } from '../utils/logger.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const MAIL_DIR = path.resolve(__dirname, '../../storage/mail');

let transporter = null;
if (env.mail.enabled) {
  transporter = nodemailer.createTransport({
    host: env.mail.host,
    port: env.mail.port,
    secure: env.mail.port === 465,
    auth: env.mail.user ? { user: env.mail.user, pass: env.mail.pass } : undefined,
  });
}

/**
 * Low-level send. In dev (no SMTP) the email is logged and written to
 * server/storage/mail/*.html so you can open and inspect it.
 * @param {{to:string, subject:string, html:string, attachments?:any[]}} msg
 */
export async function sendMail({ to, subject, html, attachments }) {
  if (transporter) {
    const info = await transporter.sendMail({ from: env.mail.from, to, subject, html, attachments });
    logger.info(`mail sent → ${to} (${subject}) id=${info.messageId}`);
    return;
  }

  // Dev fallback.
  await fs.mkdir(MAIL_DIR, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const safe = to.replace(/[^a-z0-9]/gi, '_');
  await fs.writeFile(path.join(MAIL_DIR, `${stamp}__${safe}.html`), html);
  logger.info(`📧 [dev mail] → ${to} | ${subject}`);
  const link = html.match(/https?:\/\/[^\s"']+verify[^\s"']*/i);
  if (link) logger.info(`   ↳ link: ${link[0]}`);
}

export const mailMode = env.mail.enabled ? 'smtp' : 'dev-console';
