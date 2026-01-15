# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.0.0] - 2026-01-14

### Added

- **Fetcher Service (TypeScript)**
  - Production-grade page fetching with Playwright
  - Support for Chromium, Firefox, and WebKit browsers
  - Concurrent page processing with configurable limits
  - Screenshot capture and storage to MinIO
  - HTML content publishing to Kafka
  - Structured logging with Pino
  - Graceful shutdown handling
  - Health checks and metrics
  - Comprehensive unit tests

- **Runner Service (Python)**
  - CLI interface with Typer for crawl orchestration
  - Flink job submission via Docker API
  - RabbitMQ seed URL publishing
  - Domain validation and normalization
  - Health check commands
  - Configuration display
  - Pydantic-based configuration management
  - Structured logging with structlog
  - Unit tests with pytest

- **Extractor Service (Scala/Flink)**
  - Apache Flink streaming job for link extraction
  - HTML parsing with JSoup
  - URL normalization and validation
  - Stateful URL deduplication with MapState
  - RabbitMQ sink for new URLs
  - Avro serialization for Kafka messages
  - Configurable URL processing rules
  - Unit tests with ScalaTest

- **Infrastructure**
  - Docker Compose orchestration
  - Apache Kafka for message streaming
  - RabbitMQ for URL queue management
  - MinIO for object storage
  - Apache Flink cluster (JobManager + TaskManager)
  - Zookeeper for Kafka coordination
  - Health checks for all services
  - Volume persistence for data

- **Developer Experience**
  - Makefile with common commands
  - EditorConfig for consistent formatting
  - ESLint + Prettier for TypeScript
  - Black + Ruff for Python
  - Scalafmt for Scala
  - Comprehensive README with architecture diagrams
  - Contributing guidelines
  - MIT License

### Changed

- Complete rewrite from scratch for production readiness
- Migrated fetcher from JavaScript to TypeScript
- Migrated runner to modern Python with type hints
- Restructured extractor with proper package organization
- Updated all dependencies to latest stable versions
- Improved error handling across all services
- Enhanced logging with structured JSON output

### Removed

- Legacy JavaScript code
- Outdated dependencies
- Unused configuration options

---

## [Unreleased]

### Planned

- [ ] Prometheus metrics export
- [ ] Grafana dashboards
- [ ] Kubernetes deployment manifests
- [ ] Rate limiting per domain
- [ ] Robots.txt compliance
- [ ] Sitemap.xml discovery
- [ ] Custom user-agent rotation
- [ ] Proxy support
- [ ] REST API for crawl management
