/**
 * Queue Service
 * 
 * Manages RabbitMQ connection and message consumption for the URL frontier.
 * Implements reliable message handling with acknowledgment.
 * 
 * @module services/queue
 * @author Sai Santhosh V C
 * @license MIT
 */

import amqplib, { Connection, Channel, ConsumeMessage } from 'amqplib';
import { config } from '../config';
import { createLogger } from '../utils/logger';

const logger = createLogger({ module: 'QueueService' });

/**
 * Message handler callback type
 */
export type MessageHandler = (url: string, ack: () => void, nack: () => void) => Promise<void>;

/**
 * Queue Service Class
 * 
 * Handles RabbitMQ connection, channel management, and message consumption
 */
export class QueueService {
  private connection: Connection | null = null;
  private channel: Channel | null = null;
  private readonly queueName: string;
  private isConnected = false;
  private reconnectAttempts = 0;
  private readonly maxReconnectAttempts = 10;
  private readonly reconnectDelay = 5000;

  constructor(queueName: string = config.rabbitmq.queueName) {
    this.queueName = queueName;
    logger.info({ queueName }, 'QueueService created');
  }

  /**
   * Connect to RabbitMQ server
   * 
   * @throws Error if connection fails after max retries
   */
  async connect(): Promise<void> {
    if (this.isConnected) {
      logger.warn('Already connected to RabbitMQ');
      return;
    }

    const connectionUrl = config.rabbitmq.connectionUrl;
    logger.info({ host: config.rabbitmq.host }, 'Connecting to RabbitMQ...');

    try {
      this.connection = await amqplib.connect(connectionUrl);
      
      // Set up connection event handlers
      this.connection.on('error', (err) => {
        logger.error({ error: err.message }, 'RabbitMQ connection error');
        this.isConnected = false;
      });

      this.connection.on('close', () => {
        logger.warn('RabbitMQ connection closed');
        this.isConnected = false;
        this.handleReconnect();
      });

      // Create channel
      this.channel = await this.connection.createChannel();
      
      // Set prefetch count for fair dispatch
      await this.channel.prefetch(config.rabbitmq.prefetchCount);

      // Assert queue exists
      await this.channel.assertQueue(this.queueName, {
        durable: true,
      });

      this.isConnected = true;
      this.reconnectAttempts = 0;
      
      logger.info({ 
        queueName: this.queueName, 
        prefetch: config.rabbitmq.prefetchCount 
      }, 'Connected to RabbitMQ successfully');
    } catch (error) {
      logger.error({ error }, 'Failed to connect to RabbitMQ');
      await this.handleReconnect();
    }
  }

  /**
   * Handle reconnection logic with exponential backoff
   */
  private async handleReconnect(): Promise<void> {
    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      logger.error('Max reconnection attempts reached, giving up');
      throw new Error('Failed to connect to RabbitMQ after max retries');
    }

    this.reconnectAttempts++;
    const delay = this.reconnectDelay * Math.pow(2, this.reconnectAttempts - 1);
    
    logger.info({ 
      attempt: this.reconnectAttempts, 
      maxAttempts: this.maxReconnectAttempts,
      delay 
    }, 'Attempting to reconnect...');

    await this.sleep(delay);
    await this.connect();
  }

  /**
   * Start consuming messages from the queue
   * 
   * @param handler - Callback function to handle incoming messages
   */
  async consume(handler: MessageHandler): Promise<void> {
    if (!this.channel) {
      throw new Error('Not connected to RabbitMQ. Call connect() first.');
    }

    logger.info({ queueName: this.queueName }, 'Starting to consume messages...');

    await this.channel.consume(
      this.queueName,
      async (msg: ConsumeMessage | null) => {
        if (!msg) {
          return;
        }

        const url = msg.content.toString();
        logger.debug({ url }, 'Received message from queue');

        const ack = () => {
          if (this.channel) {
            this.channel.ack(msg);
            logger.debug({ url }, 'Message acknowledged');
          }
        };

        const nack = () => {
          if (this.channel) {
            this.channel.nack(msg, false, true);
            logger.debug({ url }, 'Message negative-acknowledged, will be requeued');
          }
        };

        await handler(url, ack, nack);
      },
      { noAck: false }
    );

    logger.info('Message consumer started');
  }

  /**
   * Publish a message to the queue
   * 
   * @param message - Message content to publish
   */
  async publish(message: string): Promise<void> {
    if (!this.channel) {
      throw new Error('Not connected to RabbitMQ. Call connect() first.');
    }

    this.channel.sendToQueue(
      this.queueName,
      Buffer.from(message),
      { persistent: true }
    );

    logger.debug({ message }, 'Message published to queue');
  }

  /**
   * Get queue statistics
   */
  async getQueueStats(): Promise<{ messageCount: number; consumerCount: number }> {
    if (!this.channel) {
      throw new Error('Not connected to RabbitMQ');
    }

    const queueInfo = await this.channel.checkQueue(this.queueName);
    
    return {
      messageCount: queueInfo.messageCount,
      consumerCount: queueInfo.consumerCount,
    };
  }

  /**
   * Check if connected to RabbitMQ
   */
  isHealthy(): boolean {
    return this.isConnected && this.channel !== null;
  }

  /**
   * Close the connection gracefully
   */
  async close(): Promise<void> {
    logger.info('Closing RabbitMQ connection...');

    try {
      if (this.channel) {
        await this.channel.close();
        this.channel = null;
      }

      if (this.connection) {
        await this.connection.close();
        this.connection = null;
      }

      this.isConnected = false;
      logger.info('RabbitMQ connection closed successfully');
    } catch (error) {
      logger.error({ error }, 'Error closing RabbitMQ connection');
      throw error;
    }
  }

  /**
   * Helper function to sleep for a given duration
   */
  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

/**
 * Create a singleton queue service instance
 */
let queueServiceInstance: QueueService | null = null;

export function getQueueService(): QueueService {
  if (!queueServiceInstance) {
    queueServiceInstance = new QueueService();
  }
  return queueServiceInstance;
}

export function resetQueueService(): void {
  queueServiceInstance = null;
}

export default QueueService;
