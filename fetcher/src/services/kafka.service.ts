/**
 * Kafka Service
 * 
 * Manages Kafka producer connection for publishing crawled HTML content.
 * Implements Avro serialization for message encoding.
 * 
 * @module services/kafka
 * @author Sai Santhosh V C
 * @license MIT
 */

import { Kafka, Producer, Partitioners, logLevel } from 'kafkajs';
import avro from 'avro-js';
import { config } from '../config';
import { createLogger } from '../utils/logger';
import { URLResponse } from '../types';
import crypto from 'crypto';

const logger = createLogger({ module: 'KafkaService' });

/**
 * Avro schema for URL response messages
 */
const URL_RESPONSE_SCHEMA = avro.parse({
  name: 'URLResponse',
  type: 'record',
  fields: [
    { name: 'status', type: 'int' },
    { name: 'domain', type: 'string' },
    { name: 'url', type: 'string' },
    { name: 'queue', type: 'string' },
    { name: 'html', type: 'string' },
  ],
});

/**
 * Kafka Service Class
 * 
 * Handles Kafka producer connection and message publishing
 */
export class KafkaService {
  private kafka: Kafka;
  private producer: Producer | null = null;
  private isConnected = false;
  private readonly topic: string;

  constructor(topic: string = config.kafka.topic) {
    this.topic = topic;
    
    this.kafka = new Kafka({
      clientId: config.kafka.clientId,
      brokers: config.kafka.brokers,
      connectionTimeout: config.kafka.connectionTimeout,
      requestTimeout: config.kafka.requestTimeout,
      logLevel: config.app.isDevelopment ? logLevel.DEBUG : logLevel.WARN,
      retry: {
        initialRetryTime: 300,
        retries: 10,
      },
    });

    logger.info({ 
      brokers: config.kafka.brokers, 
      topic 
    }, 'KafkaService created');
  }

  /**
   * Connect to Kafka brokers
   */
  async connect(): Promise<void> {
    if (this.isConnected) {
      logger.warn('Already connected to Kafka');
      return;
    }

    logger.info('Connecting to Kafka...');

    try {
      this.producer = this.kafka.producer({
        createPartitioner: Partitioners.DefaultPartitioner,
        allowAutoTopicCreation: true,
        transactionTimeout: 30000,
      });

      await this.producer.connect();
      this.isConnected = true;

      logger.info('Connected to Kafka successfully');
    } catch (error) {
      logger.error({ error }, 'Failed to connect to Kafka');
      throw error;
    }
  }

  /**
   * Publish a URL response to Kafka
   * 
   * @param response - URL response data to publish
   */
  async publishResponse(response: URLResponse): Promise<void> {
    if (!this.producer || !this.isConnected) {
      throw new Error('Not connected to Kafka. Call connect() first.');
    }

    const urlHash = this.generateHash(response.url);

    try {
      // Serialize using Avro
      const value = URL_RESPONSE_SCHEMA.toBuffer(response);

      await this.producer.send({
        topic: this.topic,
        messages: [
          {
            key: urlHash,
            value: value,
            partition: 0,
          },
        ],
      });

      logger.debug({ 
        url: response.url, 
        status: response.status,
        htmlSize: response.html.length 
      }, 'Published response to Kafka');
    } catch (error) {
      logger.error({ error, url: response.url }, 'Failed to publish to Kafka');
      throw error;
    }
  }

  /**
   * Publish HTML content for a URL
   * 
   * @param url - Source URL
   * @param htmlContent - HTML content to publish
   * @param statusCode - HTTP status code
   */
  async publishHtml(
    url: string,
    htmlContent: string,
    statusCode: number
  ): Promise<void> {
    const domain = this.extractDomain(url);

    const response: URLResponse = {
      status: statusCode,
      domain,
      url,
      queue: 'frontier',
      html: htmlContent,
    };

    await this.publishResponse(response);
  }

  /**
   * Extract domain from URL
   */
  private extractDomain(url: string): string {
    try {
      const urlObj = new URL(url);
      return urlObj.hostname;
    } catch {
      return url;
    }
  }

  /**
   * Generate MD5 hash for a string
   */
  private generateHash(input: string): string {
    return crypto.createHash('md5').update(input).digest('hex');
  }

  /**
   * Check if connected to Kafka
   */
  isHealthy(): boolean {
    return this.isConnected && this.producer !== null;
  }

  /**
   * Close the Kafka producer connection
   */
  async close(): Promise<void> {
    logger.info('Closing Kafka connection...');

    try {
      if (this.producer) {
        await this.producer.disconnect();
        this.producer = null;
      }

      this.isConnected = false;
      logger.info('Kafka connection closed successfully');
    } catch (error) {
      logger.error({ error }, 'Error closing Kafka connection');
      throw error;
    }
  }
}

/**
 * Create a singleton Kafka service instance
 */
let kafkaServiceInstance: KafkaService | null = null;

export function getKafkaService(): KafkaService {
  if (!kafkaServiceInstance) {
    kafkaServiceInstance = new KafkaService();
  }
  return kafkaServiceInstance;
}

export function resetKafkaService(): void {
  kafkaServiceInstance = null;
}

export default KafkaService;
