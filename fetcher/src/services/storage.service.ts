/**
 * Storage Service
 * 
 * Manages MinIO object storage for storing screenshots and other binary data.
 * Provides async interface for object operations.
 * 
 * @module services/storage
 * @author Sai Santhosh V C
 * @license MIT
 */

import { Client } from 'minio';
import { config } from '../config';
import { createLogger } from '../utils/logger';
import crypto from 'crypto';

const logger = createLogger({ module: 'StorageService' });

/**
 * Storage Service Class
 * 
 * Handles MinIO connection and object storage operations
 */
export class StorageService {
  private client: Client;
  private isInitialized = false;
  private readonly screenshotBucket: string;

  constructor() {
    this.screenshotBucket = config.minio.screenshotBucket;
    
    this.client = new Client({
      endPoint: config.minio.host,
      port: config.minio.port,
      useSSL: config.minio.useSSL,
      accessKey: config.minio.accessKey,
      secretKey: config.minio.secretKey,
    });

    logger.info({ 
      host: config.minio.host,
      port: config.minio.port 
    }, 'StorageService created');
  }

  /**
   * Initialize the storage service
   * Ensures required buckets exist
   */
  async initialize(): Promise<void> {
    if (this.isInitialized) {
      logger.warn('Storage service already initialized');
      return;
    }

    logger.info('Initializing storage service...');

    try {
      await this.ensureBucketExists(this.screenshotBucket);
      this.isInitialized = true;
      logger.info('Storage service initialized successfully');
    } catch (error) {
      logger.error({ error }, 'Failed to initialize storage service');
      throw error;
    }
  }

  /**
   * Ensure a bucket exists, create if it doesn't
   * 
   * @param bucketName - Name of the bucket
   */
  private async ensureBucketExists(bucketName: string): Promise<void> {
    try {
      const exists = await this.client.bucketExists(bucketName);
      
      if (!exists) {
        await this.client.makeBucket(bucketName);
        logger.info({ bucketName }, 'Created bucket');
      } else {
        logger.debug({ bucketName }, 'Bucket already exists');
      }
    } catch (error) {
      logger.error({ error, bucketName }, 'Failed to ensure bucket exists');
      throw error;
    }
  }

  /**
   * Store a screenshot in MinIO
   * 
   * @param url - Source URL for the screenshot
   * @param buffer - Screenshot buffer (PNG)
   * @returns Object ETag
   */
  async storeScreenshot(url: string, buffer: Buffer): Promise<string> {
    const hash = this.generateHash(url);
    const objectName = `${hash}.png`;

    return this.putObject(this.screenshotBucket, objectName, buffer);
  }

  /**
   * Store an object in MinIO
   * 
   * @param bucketName - Target bucket name
   * @param objectName - Object name/key
   * @param buffer - Object content as buffer
   * @returns Object ETag
   */
  async putObject(
    bucketName: string,
    objectName: string,
    buffer: Buffer
  ): Promise<string> {
    try {
      const result = await this.client.putObject(
        bucketName,
        objectName,
        buffer,
        buffer.length,
        { 'Content-Type': this.getContentType(objectName) }
      );

      logger.debug({ 
        bucketName, 
        objectName, 
        size: buffer.length,
        etag: result.etag 
      }, 'Object stored successfully');

      return result.etag;
    } catch (error) {
      logger.error({ error, bucketName, objectName }, 'Failed to store object');
      throw error;
    }
  }

  /**
   * Get an object from MinIO
   * 
   * @param bucketName - Source bucket name
   * @param objectName - Object name/key
   * @returns Object content as buffer
   */
  async getObject(bucketName: string, objectName: string): Promise<Buffer> {
    try {
      const stream = await this.client.getObject(bucketName, objectName);
      const chunks: Buffer[] = [];

      return new Promise((resolve, reject) => {
        stream.on('data', (chunk) => chunks.push(chunk));
        stream.on('end', () => resolve(Buffer.concat(chunks)));
        stream.on('error', reject);
      });
    } catch (error) {
      logger.error({ error, bucketName, objectName }, 'Failed to get object');
      throw error;
    }
  }

  /**
   * Check if an object exists
   * 
   * @param bucketName - Bucket name
   * @param objectName - Object name/key
   * @returns True if object exists
   */
  async objectExists(bucketName: string, objectName: string): Promise<boolean> {
    try {
      await this.client.statObject(bucketName, objectName);
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Delete an object
   * 
   * @param bucketName - Bucket name
   * @param objectName - Object name/key
   */
  async deleteObject(bucketName: string, objectName: string): Promise<void> {
    try {
      await this.client.removeObject(bucketName, objectName);
      logger.debug({ bucketName, objectName }, 'Object deleted');
    } catch (error) {
      logger.error({ error, bucketName, objectName }, 'Failed to delete object');
      throw error;
    }
  }

  /**
   * Get content type based on file extension
   */
  private getContentType(objectName: string): string {
    const extension = objectName.split('.').pop()?.toLowerCase();
    
    const mimeTypes: Record<string, string> = {
      'png': 'image/png',
      'jpg': 'image/jpeg',
      'jpeg': 'image/jpeg',
      'gif': 'image/gif',
      'webp': 'image/webp',
      'html': 'text/html',
      'json': 'application/json',
    };

    return mimeTypes[extension ?? ''] ?? 'application/octet-stream';
  }

  /**
   * Generate MD5 hash for a string
   */
  private generateHash(input: string): string {
    return crypto.createHash('md5').update(input).digest('hex');
  }

  /**
   * Check if storage service is healthy
   */
  async isHealthy(): Promise<boolean> {
    try {
      await this.client.bucketExists(this.screenshotBucket);
      return true;
    } catch {
      return false;
    }
  }
}

/**
 * Create a singleton storage service instance
 */
let storageServiceInstance: StorageService | null = null;

export function getStorageService(): StorageService {
  if (!storageServiceInstance) {
    storageServiceInstance = new StorageService();
  }
  return storageServiceInstance;
}

export function resetStorageService(): void {
  storageServiceInstance = null;
}

export default StorageService;
