/**
 * Browser Service
 * 
 * Manages Playwright browser instances for web page fetching.
 * Handles browser lifecycle, page creation, and content extraction.
 * 
 * @module services/browser
 * @author Sai Santhosh V C
 * @license MIT
 */

import { Browser, BrowserContext, Page, chromium, firefox, webkit } from 'playwright';
import { config } from '../config';
import { createLogger } from '../utils/logger';
import { 
  BrowserType, 
  PageFetchResult, 
  PageMetadata, 
  CustomStatusCodes 
} from '../types';

const logger = createLogger({ module: 'BrowserService' });

/**
 * Browser type to Playwright browser mapping
 */
const BROWSER_LAUNCHERS = {
  chromium,
  firefox,
  webkit,
} as const;

/**
 * Browser Service Class
 * 
 * Manages browser instance lifecycle and page operations
 */
export class BrowserService {
  private browser: Browser | null = null;
  private context: BrowserContext | null = null;
  private readonly browserType: BrowserType;
  private isInitialized = false;

  constructor(browserType: BrowserType = config.playwright.browser) {
    this.browserType = browserType;
    logger.info({ browserType }, 'BrowserService created');
  }

  /**
   * Initialize the browser instance
   * 
   * @throws Error if browser fails to launch
   */
  async initialize(): Promise<void> {
    if (this.isInitialized) {
      logger.warn('Browser already initialized, skipping...');
      return;
    }

    try {
      logger.info({ browserType: this.browserType }, 'Launching browser...');
      
      const launcher = BROWSER_LAUNCHERS[this.browserType];
      this.browser = await launcher.launch({
        headless: config.playwright.headless,
      });

      this.context = await this.browser.newContext({
        viewport: config.playwright.viewport,
        userAgent: config.playwright.userAgent,
        isMobile: config.playwright.isMobile,
      });

      // Set default timeouts
      this.context.setDefaultTimeout(config.playwright.pageTimeout);
      this.context.setDefaultNavigationTimeout(config.playwright.navigationTimeout);

      this.isInitialized = true;
      logger.info('Browser initialized successfully');
    } catch (error) {
      logger.error({ error }, 'Failed to initialize browser');
      throw error;
    }
  }

  /**
   * Fetch a web page and extract content
   * 
   * @param url - URL to fetch
   * @returns PageFetchResult with all extracted data
   */
  async fetchPage(url: string): Promise<PageFetchResult> {
    const startTime = Date.now();
    
    if (!this.context) {
      throw new Error('Browser not initialized. Call initialize() first.');
    }

    // Normalize URL
    const normalizedUrl = this.normalizeUrl(url);
    logger.debug({ url: normalizedUrl }, 'Fetching page...');

    let page: Page | null = null;

    try {
      page = await this.context.newPage();

      const response = await page.goto(normalizedUrl, {
        waitUntil: 'load',
        timeout: config.playwright.navigationTimeout,
      });

      const statusCode = response?.status() ?? 200;
      const finalUrl = page.url();

      // Extract content
      const htmlContent = config.playwright.contentEnabled 
        ? await page.content() 
        : null;

      const screenshotBuffer = config.playwright.screenshotsEnabled
        ? await page.screenshot({ type: 'png' })
        : null;

      // Extract metadata
      const title = await page.title().catch(() => null);
      const contentType = response?.headers()['content-type'] ?? null;

      const metadata: PageMetadata = {
        finalUrl,
        title,
        contentType,
        timestamp: new Date().toISOString(),
      };

      const fetchDuration = Date.now() - startTime;

      logger.info({ 
        url: normalizedUrl, 
        statusCode, 
        fetchDuration,
        htmlSize: htmlContent?.length ?? 0,
      }, 'Page fetched successfully');

      return {
        statusCode,
        url: normalizedUrl,
        htmlContent,
        screenshotBuffer,
        metadata,
        fetchDuration,
        error: null,
      };
    } catch (error) {
      const fetchDuration = Date.now() - startTime;
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      
      logger.error({ url: normalizedUrl, error: errorMessage }, 'Failed to fetch page');

      const statusCode = this.getErrorStatusCode(error);

      return {
        statusCode,
        url: normalizedUrl,
        htmlContent: null,
        screenshotBuffer: null,
        metadata: null,
        fetchDuration,
        error: errorMessage,
      };
    } finally {
      if (page) {
        await page.close().catch((err) => {
          logger.warn({ error: err }, 'Failed to close page');
        });
      }
    }
  }

  /**
   * Get error status code based on error type
   */
  private getErrorStatusCode(error: unknown): number {
    if (!(error instanceof Error)) {
      return CustomStatusCodes.UNKNOWN_ERROR;
    }

    const message = error.message.toLowerCase();

    if (message.includes('timeout')) {
      return CustomStatusCodes.TIMEOUT;
    }
    if (message.includes('navigation')) {
      return CustomStatusCodes.NAVIGATION_ERROR;
    }
    if (message.includes('net::') || message.includes('network')) {
      return CustomStatusCodes.NETWORK_ERROR;
    }
    if (message.includes('ssl') || message.includes('certificate')) {
      return CustomStatusCodes.SSL_ERROR;
    }

    return CustomStatusCodes.BROWSER_ERROR;
  }

  /**
   * Normalize URL to ensure proper format
   */
  private normalizeUrl(url: string): string {
    let normalized = url.trim();
    
    if (!normalized.startsWith('http://') && !normalized.startsWith('https://')) {
      normalized = `https://${normalized}`;
    }

    return normalized;
  }

  /**
   * Check if browser is healthy
   */
  async isHealthy(): Promise<boolean> {
    try {
      if (!this.browser || !this.context) {
        return false;
      }

      // Try to create and close a page as a health check
      const page = await this.context.newPage();
      await page.close();
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Get the number of open pages
   */
  getOpenPagesCount(): number {
    return this.context?.pages().length ?? 0;
  }

  /**
   * Close the browser instance and cleanup resources
   */
  async close(): Promise<void> {
    logger.info('Closing browser...');

    try {
      if (this.context) {
        await this.context.close();
        this.context = null;
      }

      if (this.browser) {
        await this.browser.close();
        this.browser = null;
      }

      this.isInitialized = false;
      logger.info('Browser closed successfully');
    } catch (error) {
      logger.error({ error }, 'Error closing browser');
      throw error;
    }
  }
}

/**
 * Create a singleton browser service instance
 */
let browserServiceInstance: BrowserService | null = null;

export function getBrowserService(): BrowserService {
  if (!browserServiceInstance) {
    browserServiceInstance = new BrowserService();
  }
  return browserServiceInstance;
}

export function resetBrowserService(): void {
  browserServiceInstance = null;
}

export default BrowserService;
