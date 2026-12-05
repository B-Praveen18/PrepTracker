import fs from 'node:fs';
import path from 'node:path';

export type LogLevel = 'INFO' | 'WARN' | 'ERROR';

const MAX_LOG_BYTES = 2 * 1024 * 1024; // 2 MB

class AppLogger {
  private logFilePath: string | null = null;

  init(logsDir: string): void {
    fs.mkdirSync(logsDir, { recursive: true });
    this.logFilePath = path.join(logsDir, 'preptrack.log');
    this.rotateIfNeeded();
  }

  info(scope: string, message: string, meta?: unknown): void {
    this.write('INFO', scope, message, meta);
  }

  warn(scope: string, message: string, meta?: unknown): void {
    this.write('WARN', scope, message, meta);
  }

  error(scope: string, message: string, meta?: unknown): void {
    this.write('ERROR', scope, message, meta);
  }

  private rotateIfNeeded(): void {
    if (!this.logFilePath || !fs.existsSync(this.logFilePath)) {
      return;
    }
    try {
      const stat = fs.statSync(this.logFilePath);
      if (stat.size >= MAX_LOG_BYTES) {
        const archivePath = `${this.logFilePath}.prev`;
        if (fs.existsSync(archivePath)) {
          fs.unlinkSync(archivePath);
        }
        fs.renameSync(this.logFilePath, archivePath);
      }
    } catch {
      // Never crash the app due to log rotation.
    }
  }

  private write(level: LogLevel, scope: string, message: string, meta?: unknown): void {
    const timestamp = new Date().toISOString();
    const metaSuffix = meta !== undefined ? ` | ${this.formatMeta(meta)}` : '';
    const line = `[${timestamp}] [${level}] [${scope}] ${message}${metaSuffix}`;

    if (level === 'ERROR') {
      console.error(line);
    } else if (level === 'WARN') {
      console.warn(line);
    } else {
      console.log(line);
    }

    if (this.logFilePath) {
      try {
        this.rotateIfNeeded();
        fs.appendFileSync(this.logFilePath, `${line}\n`, 'utf8');
      } catch {
        // Never throw from logger.
      }
    }
  }

  private formatMeta(meta: unknown): string {
    if (meta instanceof Error) {
      return `${meta.name}: ${meta.message}`;
    }
    try {
      return JSON.stringify(meta);
    } catch {
      return String(meta);
    }
  }
}

export const logger = new AppLogger();
