import { createApp } from './app.js';
import { env } from './config/env.js';
import { prisma } from './config/prisma.js';
import { logger } from './utils/logger.js';
import { paymentMode } from './services/payment.service.js';
import { storageMode } from './services/storage.service.js';
import { mailMode } from './services/mail.service.js';
import { toolsMode } from './services/tools.service.js';

const app = createApp();

const server = app.listen(env.port, () => {
  logger.info(`🌊 GYAN GANGA API listening on ${env.publicApiUrl}`);
  logger.info(
    `   modes → payment:${paymentMode}  storage:${storageMode}  mail:${mailMode}  tools:${toolsMode}`,
  );
});

async function shutdown(signal) {
  logger.info(`${signal} received — shutting down`);
  server.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
}
process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
