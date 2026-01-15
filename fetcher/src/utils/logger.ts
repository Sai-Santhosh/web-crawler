/**
 * Logger Module
 * 
 * Production-grade logging with structured JSON output using Pino.
 * Supports different log levels and pretty printing for development.
 * 
 * @module utils/logger
 * @author Sai Santhosh V C
 * @license MIT
 */

import pino from 'pino';
import { config } from '../config';

/**
 * Configure transport based on environment
 */
const transport = config.app.isDevelopment
  ? {
      target: 'pino-pretty',
      options: {
        colorize: true,
        translateTime: 'SYS:standard',
        ignore: 'pid,hostname',
      },
    }
  : undefined;

/**
 * Create the main logger instance
 */
export const logger = pino({
  name: 'webcrawler-fetcher',
  level: config.app.logLevel,
  transport,
  formatters: {
    level: (label) => ({ level: label }),
  },
  timestamp: pino.stdTimeFunctions.isoTime,
  base: {
    service: 'fetcher',
    version: '1.0.0',
  },
});

/**
 * Create a child logger with additional context
 * 
 * @param context - Additional context to include in log messages
 * @returns Child logger instance
 */
export function createLogger(context: Record<string, unknown>) {
  return logger.child(context);
}

/**
 * Log levels enumeration
 */
export const LogLevel = {
  TRACE: 'trace',
  DEBUG: 'debug',
  INFO: 'info',
  WARN: 'warn',
  ERROR: 'error',
  FATAL: 'fatal',
} as const;

export type LogLevel = (typeof LogLevel)[keyof typeof LogLevel];

export default logger;
