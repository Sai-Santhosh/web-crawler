/**
 * Configuration Module
 * 
 * Centralized configuration management with environment variable validation
 * using Zod schema validation for type safety and runtime checks.
 * 
 * @module config
 * @author Sai Santhosh V C
 * @license MIT
 */

import { z } from 'zod';
import dotenv from 'dotenv';

// Load environment variables from .env file
dotenv.config();

/**
 * Environment variable schema with validation rules
 */
const envSchema = z.object({
  // RabbitMQ Configuration
  RABBITMQ_HOST: z.string().default('localhost'),
  RABBITMQ_PORT: z.coerce.number().int().positive().default(5672),
  RABBITMQ_USER: z.string().default('rmq'),
  RABBITMQ_PASSWORD: z.string().default('rmq123'),
  RABBITMQ_VHOST: z.string().default('/'),
  RABBITMQ_QUEUE_NAME: z.string().default('frontier'),
  RABBITMQ_PREFETCH_COUNT: z.coerce.number().int().positive().default(10),

  // Kafka Configuration
  KAFKA_BROKER_01: z.string().default('kafka:29092'),
  KAFKA_CLIENT_ID: z.string().default('webcrawler-fetcher'),
  KAFKA_TOPIC: z.string().default('htmls'),
  KAFKA_CONNECTION_TIMEOUT: z.coerce.number().int().positive().default(10000),
  KAFKA_REQUEST_TIMEOUT: z.coerce.number().int().positive().default(30000),

  // MinIO Configuration
  MINIO_HOST: z.string().default('localhost'),
  MINIO_PORT: z.coerce.number().int().positive().default(9000),
  MINIO_USE_SSL: z.coerce.boolean().default(false),
  MINIO_ACCESS_KEY: z.string().default('minio'),
  MINIO_SECRET_KEY: z.string().default('minio123'),
  MINIO_SCREENSHOT_BUCKET: z.string().default('screenshots'),

  // Playwright Configuration
  PLAYWRIGHT_BROWSER: z.enum(['chromium', 'firefox', 'webkit']).default('chromium'),
  PLAYWRIGHT_HEADLESS: z.coerce.boolean().default(true),
  PLAYWRIGHT_TAB_LIMIT: z.coerce.number().int().positive().default(10),
  PLAYWRIGHT_PAGE_TIMEOUT: z.coerce.number().int().positive().default(30000),
  PLAYWRIGHT_NAVIGATION_TIMEOUT: z.coerce.number().int().positive().default(30000),
  PLAYWRIGHT_USER_AGENT: z.string().optional(),
  PLAYWRIGHT_VIEWPORT_WIDTH: z.coerce.number().int().positive().default(1280),
  PLAYWRIGHT_VIEWPORT_HEIGHT: z.coerce.number().int().positive().default(720),
  PLAYWRIGHT_IS_MOBILE: z.coerce.boolean().default(false),
  PLAYWRIGHT_SCREENSHOTS_ENABLED: z.coerce.boolean().default(true),
  PLAYWRIGHT_CONTENT_ENABLED: z.coerce.boolean().default(true),

  // Application Configuration
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  LOG_LEVEL: z.enum(['trace', 'debug', 'info', 'warn', 'error', 'fatal']).default('info'),
  GRACEFUL_SHUTDOWN_TIMEOUT: z.coerce.number().int().positive().default(30000),
});

/**
 * Validated environment configuration
 */
const parseResult = envSchema.safeParse(process.env);

if (!parseResult.success) {
  console.error('❌ Invalid environment configuration:');
  console.error(parseResult.error.format());
  process.exit(1);
}

const env = parseResult.data;

/**
 * Application configuration object
 */
export const config = {
  /**
   * RabbitMQ message queue configuration
   */
  rabbitmq: {
    host: env.RABBITMQ_HOST,
    port: env.RABBITMQ_PORT,
    user: env.RABBITMQ_USER,
    password: env.RABBITMQ_PASSWORD,
    vhost: env.RABBITMQ_VHOST,
    queueName: env.RABBITMQ_QUEUE_NAME,
    prefetchCount: env.RABBITMQ_PREFETCH_COUNT,
    get connectionUrl(): string {
      return `amqp://${this.user}:${this.password}@${this.host}:${this.port}${this.vhost}`;
    },
  },

  /**
   * Kafka streaming configuration
   */
  kafka: {
    brokers: [env.KAFKA_BROKER_01],
    clientId: env.KAFKA_CLIENT_ID,
    topic: env.KAFKA_TOPIC,
    connectionTimeout: env.KAFKA_CONNECTION_TIMEOUT,
    requestTimeout: env.KAFKA_REQUEST_TIMEOUT,
  },

  /**
   * MinIO object storage configuration
   */
  minio: {
    host: env.MINIO_HOST,
    port: env.MINIO_PORT,
    useSSL: env.MINIO_USE_SSL,
    accessKey: env.MINIO_ACCESS_KEY,
    secretKey: env.MINIO_SECRET_KEY,
    screenshotBucket: env.MINIO_SCREENSHOT_BUCKET,
  },

  /**
   * Playwright browser automation configuration
   */
  playwright: {
    browser: env.PLAYWRIGHT_BROWSER,
    headless: env.PLAYWRIGHT_HEADLESS,
    tabLimit: env.PLAYWRIGHT_TAB_LIMIT,
    pageTimeout: env.PLAYWRIGHT_PAGE_TIMEOUT,
    navigationTimeout: env.PLAYWRIGHT_NAVIGATION_TIMEOUT,
    userAgent: env.PLAYWRIGHT_USER_AGENT,
    viewport: {
      width: env.PLAYWRIGHT_VIEWPORT_WIDTH,
      height: env.PLAYWRIGHT_VIEWPORT_HEIGHT,
    },
    isMobile: env.PLAYWRIGHT_IS_MOBILE,
    screenshotsEnabled: env.PLAYWRIGHT_SCREENSHOTS_ENABLED,
    contentEnabled: env.PLAYWRIGHT_CONTENT_ENABLED,
  },

  /**
   * Application runtime configuration
   */
  app: {
    env: env.NODE_ENV,
    isDevelopment: env.NODE_ENV === 'development',
    isProduction: env.NODE_ENV === 'production',
    isTest: env.NODE_ENV === 'test',
    logLevel: env.LOG_LEVEL,
    gracefulShutdownTimeout: env.GRACEFUL_SHUTDOWN_TIMEOUT,
  },
} as const;

export type Config = typeof config;
export default config;
