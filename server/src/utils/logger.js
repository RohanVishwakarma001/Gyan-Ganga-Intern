/* Tiny structured logger — swap for pino/winston in production. */
const ts = () => new Date().toISOString();

export const logger = {
  info: (...a) => console.log(`[${ts()}] INFO `, ...a),
  warn: (...a) => console.warn(`[${ts()}] WARN `, ...a),
  error: (...a) => console.error(`[${ts()}] ERROR`, ...a),
  debug: (...a) => process.env.NODE_ENV === 'development' && console.debug(`[${ts()}] DEBUG`, ...a),
};

export default logger;
