/**
 * Type Definitions
 * 
 * Centralized TypeScript type definitions for the Fetcher service.
 * 
 * @module types
 * @author Sai Santhosh V C
 * @license MIT
 */

/**
 * Supported browser types for Playwright
 */
export type BrowserType = 'chromium' | 'firefox' | 'webkit';

/**
 * Page fetch response containing all extracted data
 */
export interface PageFetchResult {
  /** HTTP status code of the response */
  statusCode: number;
  /** Original URL that was requested */
  url: string;
  /** Extracted HTML content (null if disabled or error) */
  htmlContent: string | null;
  /** Screenshot as Buffer (null if disabled or error) */
  screenshotBuffer: Buffer | null;
  /** Page metadata */
  metadata: PageMetadata | null;
  /** Time taken to fetch the page in milliseconds */
  fetchDuration: number;
  /** Any error that occurred during fetching */
  error: string | null;
}

/**
 * Page metadata extracted during fetch
 */
export interface PageMetadata {
  /** Final URL after redirects */
  finalUrl: string;
  /** Page title */
  title: string | null;
  /** Content type header */
  contentType: string | null;
  /** Timestamp of fetch */
  timestamp: string;
}

/**
 * URL Response schema for Kafka/Avro serialization
 */
export interface URLResponse {
  /** HTTP status code */
  status: number;
  /** Domain of the URL */
  domain: string;
  /** Full URL that was crawled */
  url: string;
  /** Queue name for routing */
  queue: string;
  /** HTML content of the page */
  html: string;
}

/**
 * Queue message representing a URL to fetch
 */
export interface QueueMessage {
  /** URL to fetch */
  url: string;
  /** Priority of the request (lower = higher priority) */
  priority?: number;
  /** Retry count */
  retryCount?: number;
  /** Maximum retries allowed */
  maxRetries?: number;
}

/**
 * Health check status
 */
export interface HealthStatus {
  /** Overall health status */
  status: 'healthy' | 'degraded' | 'unhealthy';
  /** Timestamp of the check */
  timestamp: string;
  /** Individual component statuses */
  components: {
    browser: ComponentHealth;
    rabbitmq: ComponentHealth;
    kafka: ComponentHealth;
    minio: ComponentHealth;
  };
}

/**
 * Individual component health status
 */
export interface ComponentHealth {
  /** Component status */
  status: 'up' | 'down' | 'degraded';
  /** Additional details */
  details?: string;
  /** Last check timestamp */
  lastCheck: string;
}

/**
 * Application metrics
 */
export interface Metrics {
  /** Total pages fetched */
  totalPagesFetched: number;
  /** Successful fetches */
  successfulFetches: number;
  /** Failed fetches */
  failedFetches: number;
  /** Average fetch duration in ms */
  averageFetchDuration: number;
  /** Current queue size */
  currentQueueSize: number;
  /** Uptime in seconds */
  uptimeSeconds: number;
}

/**
 * Graceful shutdown handler type
 */
export type ShutdownHandler = () => Promise<void>;

/**
 * Error with additional context
 */
export interface ContextualError extends Error {
  context?: Record<string, unknown>;
  isRetryable?: boolean;
  statusCode?: number;
}

/**
 * Custom HTTP error codes for internal use
 */
export const CustomStatusCodes = {
  /** Page timeout error */
  TIMEOUT: 504,
  /** Navigation error */
  NAVIGATION_ERROR: 600,
  /** Browser error */
  BROWSER_ERROR: 601,
  /** Network error */
  NETWORK_ERROR: 602,
  /** Unknown error */
  UNKNOWN_ERROR: 603,
  /** SSL error */
  SSL_ERROR: 604,
} as const;

export type CustomStatusCode = (typeof CustomStatusCodes)[keyof typeof CustomStatusCodes];
