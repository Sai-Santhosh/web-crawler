/**
 * Jest Test Setup
 * 
 * Global test configuration and mocks
 * 
 * @author Sai Santhosh V C
 * @license MIT
 */

// Set test environment variables
process.env.NODE_ENV = 'test';
process.env.LOG_LEVEL = 'error';
process.env.RABBITMQ_HOST = 'localhost';
process.env.KAFKA_BROKER_01 = 'localhost:9092';
process.env.MINIO_HOST = 'localhost';

// Increase timeout for integration tests
jest.setTimeout(30000);

// Global afterAll to clean up
afterAll(async () => {
  // Allow time for cleanup
  await new Promise(resolve => setTimeout(resolve, 500));
});
