/**
 * Configuration Unit Tests
 * 
 * @author Sai Santhosh V C
 * @license MIT
 */

import { config } from '../../src/config';

describe('Configuration', () => {
  describe('rabbitmq config', () => {
    it('should have valid RabbitMQ configuration', () => {
      expect(config.rabbitmq.host).toBeDefined();
      expect(config.rabbitmq.port).toBeGreaterThan(0);
      expect(config.rabbitmq.user).toBeDefined();
      expect(config.rabbitmq.password).toBeDefined();
      expect(config.rabbitmq.queueName).toBeDefined();
    });

    it('should generate valid connection URL', () => {
      const url = config.rabbitmq.connectionUrl;
      expect(url).toMatch(/^amqp:\/\/.+:.+@.+:\d+/);
    });
  });

  describe('kafka config', () => {
    it('should have valid Kafka configuration', () => {
      expect(config.kafka.brokers).toBeInstanceOf(Array);
      expect(config.kafka.brokers.length).toBeGreaterThan(0);
      expect(config.kafka.clientId).toBeDefined();
      expect(config.kafka.topic).toBeDefined();
    });
  });

  describe('minio config', () => {
    it('should have valid MinIO configuration', () => {
      expect(config.minio.host).toBeDefined();
      expect(config.minio.port).toBeGreaterThan(0);
      expect(config.minio.accessKey).toBeDefined();
      expect(config.minio.secretKey).toBeDefined();
    });
  });

  describe('playwright config', () => {
    it('should have valid Playwright configuration', () => {
      expect(['chromium', 'firefox', 'webkit']).toContain(config.playwright.browser);
      expect(config.playwright.tabLimit).toBeGreaterThan(0);
      expect(config.playwright.pageTimeout).toBeGreaterThan(0);
    });

    it('should have valid viewport dimensions', () => {
      expect(config.playwright.viewport.width).toBeGreaterThan(0);
      expect(config.playwright.viewport.height).toBeGreaterThan(0);
    });
  });

  describe('app config', () => {
    it('should have valid app configuration', () => {
      expect(['development', 'production', 'test']).toContain(config.app.env);
      expect(typeof config.app.isDevelopment).toBe('boolean');
      expect(typeof config.app.isProduction).toBe('boolean');
      expect(typeof config.app.isTest).toBe('boolean');
    });

    it('should be in test environment', () => {
      expect(config.app.isTest).toBe(true);
    });
  });
});
