/**
 * Web Crawler Fetcher Service
 * 
 * Production-grade web page fetcher that:
 * - Consumes URLs from RabbitMQ frontier queue
 * - Fetches pages using Playwright headless browser
 * - Publishes HTML content to Kafka
 * - Stores screenshots in MinIO object storage
 * 
 * @module index
 * @author Sai Santhosh V C
 * @license MIT
 */

import PQueue from 'p-queue';
import { config } from './config';
import logger, { createLogger } from './utils/logger';
import {
  getBrowserService,
  getQueueService,
  getKafkaService,
  getStorageService,
} from './services';
import type { ShutdownHandler, Metrics } from './types';

const appLogger = createLogger({ module: 'Application' });

/**
 * Application state
 */
interface AppState {
  isShuttingDown: boolean;
  startTime: Date;
  metrics: Metrics;
}

const state: AppState = {
  isShuttingDown: false,
  startTime: new Date(),
  metrics: {
    totalPagesFetched: 0,
    successfulFetches: 0,
    failedFetches: 0,
    averageFetchDuration: 0,
    currentQueueSize: 0,
    uptimeSeconds: 0,
  },
};

/**
 * Shutdown handlers registry
 */
const shutdownHandlers: ShutdownHandler[] = [];

/**
 * Register a shutdown handler
 */
function registerShutdownHandler(handler: ShutdownHandler): void {
  shutdownHandlers.push(handler);
}

/**
 * Execute graceful shutdown
 */
async function gracefulShutdown(signal: string): Promise<void> {
  if (state.isShuttingDown) {
    appLogger.warn('Shutdown already in progress...');
    return;
  }

  state.isShuttingDown = true;
  appLogger.info({ signal }, 'Received shutdown signal, starting graceful shutdown...');

  const shutdownTimeout = setTimeout(() => {
    appLogger.error('Graceful shutdown timed out, forcing exit');
    process.exit(1);
  }, config.app.gracefulShutdownTimeout);

  try {
    // Execute all shutdown handlers in reverse order
    for (let i = shutdownHandlers.length - 1; i >= 0; i--) {
      await shutdownHandlers[i]();
    }

    clearTimeout(shutdownTimeout);
    appLogger.info('Graceful shutdown completed');
    process.exit(0);
  } catch (error) {
    appLogger.error({ error }, 'Error during graceful shutdown');
    process.exit(1);
  }
}

/**
 * Update running average for fetch duration
 */
function updateAverageFetchDuration(newDuration: number): void {
  const totalFetches = state.metrics.totalPagesFetched;
  const currentAvg = state.metrics.averageFetchDuration;
  
  // Cumulative moving average
  state.metrics.averageFetchDuration = 
    (currentAvg * (totalFetches - 1) + newDuration) / totalFetches;
}

/**
 * Main application entry point
 */
async function main(): Promise<void> {
  appLogger.info({
    env: config.app.env,
    browser: config.playwright.browser,
    tabLimit: config.playwright.tabLimit,
  }, '🚀 Starting Web Crawler Fetcher Service...');

  // Initialize services
  const browserService = getBrowserService();
  const queueService = getQueueService();
  const kafkaService = getKafkaService();
  const storageService = getStorageService();

  // Create promise queue for concurrent page fetching
  const promiseQueue = new PQueue({
    concurrency: config.playwright.tabLimit,
    autoStart: true,
  });

  try {
    // Initialize all services
    appLogger.info('Initializing services...');
    
    await Promise.all([
      browserService.initialize(),
      queueService.connect(),
      kafkaService.connect(),
      storageService.initialize(),
    ]);

    appLogger.info('All services initialized successfully');

    // Register shutdown handlers
    registerShutdownHandler(async () => {
      appLogger.info('Waiting for pending tasks to complete...');
      await promiseQueue.onIdle();
    });

    registerShutdownHandler(async () => {
      appLogger.info('Closing browser...');
      await browserService.close();
    });

    registerShutdownHandler(async () => {
      appLogger.info('Closing queue connection...');
      await queueService.close();
    });

    registerShutdownHandler(async () => {
      appLogger.info('Closing Kafka connection...');
      await kafkaService.close();
    });

    // Start consuming messages
    await queueService.consume(async (url, ack, nack) => {
      if (state.isShuttingDown) {
        nack();
        return;
      }

      // Add to promise queue for controlled concurrency
      promiseQueue.add(async () => {
        const fetchLogger = createLogger({ module: 'Fetcher', url });

        try {
          fetchLogger.info('Processing URL...');
          
          // Fetch the page
          const result = await browserService.fetchPage(url);
          
          state.metrics.totalPagesFetched++;

          if (result.error || !result.htmlContent) {
            state.metrics.failedFetches++;
            fetchLogger.warn({ 
              statusCode: result.statusCode, 
              error: result.error 
            }, 'Failed to fetch page content');
            
            // Still acknowledge the message to prevent infinite retries
            ack();
            return;
          }

          state.metrics.successfulFetches++;
          updateAverageFetchDuration(result.fetchDuration);

          // Publish HTML to Kafka
          await kafkaService.publishHtml(
            result.url,
            result.htmlContent,
            result.statusCode
          );

          // Store screenshot in MinIO
          if (result.screenshotBuffer) {
            try {
              await storageService.storeScreenshot(result.url, result.screenshotBuffer);
              fetchLogger.debug('Screenshot stored successfully');
            } catch (storageError) {
              fetchLogger.warn({ error: storageError }, 'Failed to store screenshot');
              // Don't fail the whole operation for screenshot errors
            }
          }

          fetchLogger.info({
            statusCode: result.statusCode,
            duration: result.fetchDuration,
            htmlSize: result.htmlContent.length,
          }, 'Page processed successfully');

          ack();
        } catch (error) {
          fetchLogger.error({ error }, 'Error processing URL');
          state.metrics.failedFetches++;
          
          // Negative acknowledge for retry
          nack();
        }
      });
    });

    appLogger.info('🎉 Fetcher service is running and consuming messages');

    // Log periodic stats
    setInterval(() => {
      state.metrics.uptimeSeconds = Math.floor(
        (Date.now() - state.startTime.getTime()) / 1000
      );
      
      appLogger.info({
        ...state.metrics,
        queueSize: promiseQueue.size,
        pending: promiseQueue.pending,
      }, '📊 Service statistics');
    }, 60000); // Every minute

  } catch (error) {
    appLogger.fatal({ error }, 'Failed to start the application');
    process.exit(1);
  }
}

// Signal handlers for graceful shutdown
process.on('SIGINT', () => gracefulShutdown('SIGINT'));
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));

// Handle uncaught errors
process.on('uncaughtException', (error) => {
  logger.fatal({ error }, 'Uncaught exception');
  gracefulShutdown('uncaughtException');
});

process.on('unhandledRejection', (reason) => {
  logger.fatal({ reason }, 'Unhandled rejection');
  gracefulShutdown('unhandledRejection');
});

// Start the application
main().catch((error) => {
  logger.fatal({ error }, 'Application startup failed');
  process.exit(1);
});
