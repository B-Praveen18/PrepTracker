/** Browser stand-in for electron/logger.ts (which writes to disk). */
export const logger = {
  info: (tag: string, message: string): void => console.info(`[${tag}] ${message}`),
  warn: (tag: string, message: string): void => console.warn(`[${tag}] ${message}`),
  error: (tag: string, message: string, error?: unknown): void => console.error(`[${tag}] ${message}`, error),
};
