/**
 * Browser Service Unit Tests
 * 
 * @author Sai Santhosh V C
 * @license MIT
 */

import { BrowserService } from '../../src/services/browser.service';

describe('BrowserService', () => {
  let browserService: BrowserService;

  beforeEach(() => {
    browserService = new BrowserService('chromium');
  });

  afterEach(async () => {
    await browserService.close();
  });

  describe('constructor', () => {
    it('should create instance with default browser type', () => {
      const service = new BrowserService();
      expect(service).toBeInstanceOf(BrowserService);
    });

    it('should create instance with specified browser type', () => {
      const service = new BrowserService('firefox');
      expect(service).toBeInstanceOf(BrowserService);
    });
  });

  describe('initialize', () => {
    it('should initialize browser successfully', async () => {
      await browserService.initialize();
      expect(await browserService.isHealthy()).toBe(true);
    });

    it('should not reinitialize if already initialized', async () => {
      await browserService.initialize();
      await browserService.initialize(); // Should not throw
      expect(await browserService.isHealthy()).toBe(true);
    });
  });

  describe('fetchPage', () => {
    beforeEach(async () => {
      await browserService.initialize();
    });

    it('should fetch a valid page successfully', async () => {
      const result = await browserService.fetchPage('https://example.com');
      
      expect(result.statusCode).toBe(200);
      expect(result.url).toContain('example.com');
      expect(result.htmlContent).toContain('<!doctype html>');
      expect(result.error).toBeNull();
    });

    it('should normalize URLs without protocol', async () => {
      const result = await browserService.fetchPage('example.com');
      
      expect(result.url).toBe('https://example.com');
    });

    it('should handle timeout errors gracefully', async () => {
      // This URL should timeout or fail
      const result = await browserService.fetchPage('https://httpstat.us/200?sleep=60000');
      
      expect(result.statusCode).toBeGreaterThanOrEqual(500);
      expect(result.error).not.toBeNull();
    });

    it('should handle invalid URLs gracefully', async () => {
      const result = await browserService.fetchPage('not-a-valid-url-at-all');
      
      expect(result.error).not.toBeNull();
    });
  });

  describe('getOpenPagesCount', () => {
    it('should return 0 when no pages are open', async () => {
      await browserService.initialize();
      expect(browserService.getOpenPagesCount()).toBe(0);
    });
  });

  describe('close', () => {
    it('should close browser gracefully', async () => {
      await browserService.initialize();
      await browserService.close();
      expect(await browserService.isHealthy()).toBe(false);
    });

    it('should handle closing when not initialized', async () => {
      await browserService.close(); // Should not throw
    });
  });
});
