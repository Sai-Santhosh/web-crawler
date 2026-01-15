# 🕷️ Production Web Crawler

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.3-blue.svg)](https://www.typescriptlang.org/)
[![Python](https://img.shields.io/badge/Python-3.10+-green.svg)](https://www.python.org/)
[![Scala](https://img.shields.io/badge/Scala-2.12-red.svg)](https://www.scala-lang.org/)
[![Flink](https://img.shields.io/badge/Apache%20Flink-1.17-orange.svg)](https://flink.apache.org/)

A **production-grade distributed web crawler** built with modern technologies for high-performance, scalable web crawling. Features headless browser automation, real-time stream processing, and robust infrastructure.

## 📋 Table of Contents

- [Overview](#-overview)
- [Architecture](#-architecture)
- [Features](#-features)
- [Technology Stack](#-technology-stack)
- [Quick Start](#-quick-start)
- [Services](#-services)
- [Configuration](#-configuration)
- [Development](#-development)
- [Testing](#-testing)
- [Monitoring](#-monitoring)
- [API Reference](#-api-reference)
- [Contributing](#-contributing)
- [License](#-license)

## 🔍 Overview

This web crawler is designed for **recursive website crawling** with enterprise-grade reliability. It fetches web pages using headless browsers, extracts internal links, and systematically crawls entire websites while storing screenshots and HTML content.

### Use Cases

- 🔍 **SEO Analysis** - Crawl websites to analyze structure and content
- 📊 **Content Archiving** - Store website snapshots with screenshots
- 🔗 **Link Analysis** - Build website link graphs
- 📈 **Competitive Intelligence** - Monitor competitor websites
- 🧪 **Quality Assurance** - Automated website testing

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                         PRODUCTION WEB CRAWLER                               │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│  ┌──────────────┐         ┌──────────────┐         ┌──────────────┐         │
│  │   RUNNER     │         │   FETCHER    │         │  EXTRACTOR   │         │
│  │   (Python)   │─────────│  (TypeScript)│─────────│   (Scala)    │         │
│  │              │         │              │         │              │         │
│  │ Orchestrates │         │ Playwright   │         │ Apache Flink │         │
│  │ crawl jobs   │         │ headless     │         │ stream       │         │
│  │              │         │ browser      │         │ processing   │         │
│  └──────┬───────┘         └──────┬───────┘         └──────┬───────┘         │
│         │                        │                        │                  │
│         │                        │                        │                  │
│         ▼                        ▼                        ▼                  │
│  ┌─────────────────────────────────────────────────────────────────────┐    │
│  │                     MESSAGE & DATA LAYER                             │    │
│  │                                                                      │    │
│  │  ┌─────────────┐    ┌─────────────┐    ┌─────────────┐              │    │
│  │  │  RabbitMQ   │    │   Kafka     │    │   MinIO     │              │    │
│  │  │             │    │             │    │             │              │    │
│  │  │ URL Queue   │    │ HTML Stream │    │ Screenshots │              │    │
│  │  │ (frontier)  │    │ (htmls)     │    │ Storage     │              │    │
│  │  └─────────────┘    └─────────────┘    └─────────────┘              │    │
│  │                                                                      │    │
│  └─────────────────────────────────────────────────────────────────────┘    │
│                                                                              │
└─────────────────────────────────────────────────────────────────────────────┘
```

### Data Flow

```
┌─────────┐     ┌──────────────┐     ┌─────────────┐     ┌──────────────┐
│ Runner  │────▶│   RabbitMQ   │────▶│   Fetcher   │────▶│    Kafka     │
│         │     │  (frontier)  │     │             │     │   (htmls)    │
└─────────┘     └──────────────┘     └──────┬──────┘     └──────┬───────┘
     │                                      │                    │
     │                                      ▼                    ▼
     │                              ┌─────────────┐      ┌─────────────┐
     │                              │    MinIO    │      │  Extractor  │
     │                              │ Screenshots │      │   (Flink)   │
     │                              └─────────────┘      └──────┬──────┘
     │                                                          │
     │                                    ┌─────────────────────┘
     │                                    │
     │                                    ▼
     │                             ┌──────────────┐
     └────────────────────────────▶│   RabbitMQ   │
           Flink Job Submit        │  (frontier)  │
                                   └──────────────┘
                                          │
                                          │ New URLs
                                          ▼
                                    ┌───────────┐
                                    │  Fetcher  │
                                    │  (loop)   │
                                    └───────────┘
```

### Component Interaction Sequence

```
┌────────┐   ┌─────────┐   ┌─────────┐   ┌───────┐   ┌───────────┐   ┌───────┐
│ Runner │   │RabbitMQ │   │ Fetcher │   │ Kafka │   │ Extractor │   │ MinIO │
└───┬────┘   └────┬────┘   └────┬────┘   └───┬───┘   └─────┬─────┘   └───┬───┘
    │             │             │            │             │             │
    │ Start Flink │             │            │             │             │
    │────────────────────────────────────────────────────▶│             │
    │             │             │            │             │             │
    │ Publish URL │             │            │             │             │
    │────────────▶│             │            │             │             │
    │             │             │            │             │             │
    │             │ Consume URL │            │             │             │
    │             │────────────▶│            │             │             │
    │             │             │            │             │             │
    │             │             │ Fetch Page │             │             │
    │             │             │───────────▶│             │             │
    │             │             │            │             │             │
    │             │             │ Store Screenshot         │             │
    │             │             │─────────────────────────────────────▶│
    │             │             │            │             │             │
    │             │             │ Publish HTML             │             │
    │             │             │───────────▶│             │             │
    │             │             │            │             │             │
    │             │             │            │ Consume HTML│             │
    │             │             │            │────────────▶│             │
    │             │             │            │             │             │
    │             │             │            │Extract Links│             │
    │             │             │            │◀────────────│             │
    │             │             │            │             │             │
    │             │ Publish New URLs         │             │             │
    │             │◀─────────────────────────────────────── │             │
    │             │             │            │             │             │
```

## ✨ Features

### Core Features

- 🌐 **Headless Browser Crawling** - Uses Playwright for JavaScript-rendered pages
- 📸 **Automatic Screenshots** - Captures full-page screenshots
- 🔗 **Link Extraction** - Automatically discovers and follows internal links
- 🚫 **URL Deduplication** - Stateful filtering to avoid re-crawling
- ⚡ **Stream Processing** - Real-time data processing with Apache Flink
- 📦 **Object Storage** - Scalable storage with MinIO (S3-compatible)

### Production Features

- 🔄 **Auto-retry & Recovery** - Resilient to transient failures
- 📊 **Structured Logging** - JSON logging with correlation IDs
- 🩺 **Health Checks** - Built-in health monitoring
- 🔧 **Configuration Management** - Environment-based configuration
- 🐳 **Docker Ready** - Full containerization with Docker Compose
- ✅ **Comprehensive Testing** - Unit and integration tests

### Technical Highlights

- **TypeScript** for type-safe Node.js development
- **Pydantic** for Python configuration validation
- **Avro** serialization for efficient data transfer
- **Flink MapState** for distributed deduplication
- **Graceful shutdown** handling in all services

## 🛠️ Technology Stack

| Layer | Technology | Purpose |
|-------|------------|---------|
| **Fetcher** | TypeScript, Playwright, Node.js | Page fetching with headless browser |
| **Runner** | Python 3.10+, Typer, Pydantic | Orchestration and CLI |
| **Extractor** | Scala 2.12, Apache Flink | Stream processing and link extraction |
| **Queue** | RabbitMQ 3.12 | URL frontier queue |
| **Streaming** | Apache Kafka 3.5 | HTML content streaming |
| **Storage** | MinIO | Screenshot storage |
| **Coordination** | Apache Zookeeper | Kafka coordination |
| **Container** | Docker, Docker Compose | Containerization |

## 🚀 Quick Start

### Prerequisites

- Docker 24.0+ and Docker Compose v2
- 8GB+ RAM recommended
- Git

### Installation

```bash
# Clone the repository
git clone https://github.com/saisanthosh/webcrawler.git
cd webcrawler

# Build all services
docker-compose build

# Start infrastructure (wait ~30 seconds for services to be ready)
docker-compose up -d

# Verify services are healthy
docker-compose ps
```

### Start Crawling

```bash
# Start a crawl for a domain
docker-compose run -v /var/run/docker.sock:/var/run/docker.sock \
    runner python -m runner.cli crawl example.com

# Or use the shorthand
docker-compose run runner webcrawler crawl example.com
```

### View Results

- **RabbitMQ Console**: http://localhost:15672 (rmq/rmq123)
- **MinIO Console**: http://localhost:9001 (minio/minio123)
- **Flink Dashboard**: http://localhost:8081

## 📦 Services

### Fetcher Service (TypeScript)

The fetcher consumes URLs from RabbitMQ, fetches pages using Playwright, and:
- Publishes HTML content to Kafka
- Stores screenshots in MinIO

```bash
cd fetcher
npm install
npm run build
npm start
```

**Key Files:**
```
fetcher/
├── src/
│   ├── index.ts              # Application entry point
│   ├── config/               # Configuration management
│   ├── services/             # Service modules
│   │   ├── browser.service.ts    # Playwright browser
│   │   ├── queue.service.ts      # RabbitMQ consumer
│   │   ├── kafka.service.ts      # Kafka producer
│   │   └── storage.service.ts    # MinIO client
│   ├── types/                # TypeScript types
│   └── utils/                # Utilities
├── tests/                    # Test suite
├── Dockerfile
└── package.json
```

### Runner Service (Python)

The runner orchestrates crawl jobs:
- Submits Flink jobs to the cluster
- Publishes seed URLs to the frontier

```bash
cd runner
pip install -r requirements.txt
python -m runner.cli crawl example.com
```

**CLI Commands:**
```bash
# Start a crawl
webcrawler crawl <domain>

# Check service health
webcrawler health

# Show configuration
webcrawler config
```

### Extractor Service (Scala/Flink)

The extractor is a Flink streaming job that:
- Consumes HTML from Kafka
- Extracts and normalizes links
- Deduplicates URLs using MapState
- Publishes new URLs to RabbitMQ

```bash
cd extractor
sbt assembly
```

**Key Components:**
```
extractor/
├── src/main/scala/com/webcrawler/extractor/
│   ├── Extractor.scala           # Main Flink job
│   ├── config/                   # Configuration
│   ├── models/                   # Data models
│   ├── operators/                # Flink operators
│   │   └── UrlSeenFilter.scala   # URL deduplication
│   ├── parsers/                  # HTML parsing
│   └── sinks/                    # RabbitMQ sink
├── src/test/                     # Tests
└── build.sbt
```

## ⚙️ Configuration

### Environment Variables

All services support configuration via environment variables:

#### Fetcher

| Variable | Default | Description |
|----------|---------|-------------|
| `RABBITMQ_HOST` | `rmq` | RabbitMQ hostname |
| `RABBITMQ_PORT` | `5672` | RabbitMQ port |
| `KAFKA_BROKER_01` | `kafka:29092` | Kafka broker |
| `MINIO_HOST` | `minio` | MinIO hostname |
| `PLAYWRIGHT_BROWSER` | `chromium` | Browser type |
| `PLAYWRIGHT_TAB_LIMIT` | `10` | Concurrent pages |

#### Runner

| Variable | Default | Description |
|----------|---------|-------------|
| `RABBITMQ_HOST` | `rmq` | RabbitMQ hostname |
| `FLINK_JOB_CLASS_NAME` | `Extractor` | Flink main class |
| `APP_ENV` | `development` | Environment |
| `LOG_LEVEL` | `INFO` | Logging level |

#### Extractor

| Variable | Default | Description |
|----------|---------|-------------|
| `KAFKA_BOOTSTRAP_SERVERS` | `kafka:29092` | Kafka brokers |
| `RABBITMQ_HOST` | `rmq` | RabbitMQ hostname |
| `FLINK_PARALLELISM` | `1` | Flink parallelism |
| `URL_PREFER_HTTPS` | `true` | Normalize to HTTPS |

## 💻 Development

### Fetcher Development

```bash
cd fetcher
npm install
npm run dev        # Development mode with ts-node
npm run lint       # Run ESLint
npm run typecheck  # Type checking
npm test           # Run tests
```

### Runner Development

```bash
cd runner
python -m venv venv
source venv/bin/activate  # or venv\Scripts\activate on Windows
pip install -r requirements-dev.txt
pytest                    # Run tests
mypy src/                 # Type checking
ruff check src/           # Linting
```

### Extractor Development

```bash
cd extractor
sbt compile      # Compile
sbt test         # Run tests
sbt assembly     # Build fat JAR
sbt scalafmt     # Format code
```

## 🧪 Testing

### Run All Tests

```bash
# Fetcher tests
cd fetcher && npm test

# Runner tests
cd runner && pytest

# Extractor tests
cd extractor && sbt test
```

### Test Coverage

```bash
# Fetcher
npm run test -- --coverage

# Runner
pytest --cov=runner --cov-report=html

# Extractor
sbt coverage test coverageReport
```

## 📊 Monitoring

### Service Health

```bash
# Check all services
docker-compose ps

# View logs
docker-compose logs -f fetcher
docker-compose logs -f jobmanager

# Runner health check
docker-compose run runner webcrawler health
```

### Management Consoles

| Service | URL | Credentials |
|---------|-----|-------------|
| RabbitMQ | http://localhost:15672 | rmq / rmq123 |
| MinIO | http://localhost:9001 | minio / minio123 |
| Flink | http://localhost:8081 | N/A |

### Metrics

The fetcher logs periodic metrics:
```json
{
  "totalPagesFetched": 150,
  "successfulFetches": 145,
  "failedFetches": 5,
  "averageFetchDuration": 2340,
  "uptimeSeconds": 3600
}
```

## 📚 API Reference

### Runner CLI

```bash
webcrawler crawl <domain> [--skip-flink]
webcrawler health
webcrawler config
webcrawler --version
```

### Kafka Topics

| Topic | Schema | Description |
|-------|--------|-------------|
| `htmls` | Avro | Crawled page content |

### RabbitMQ Queues

| Queue | Purpose |
|-------|---------|
| `frontier` | URLs pending crawl |

### MinIO Buckets

| Bucket | Content |
|--------|---------|
| `screenshots` | Page screenshots (PNG) |
| `htmls` | Archived HTML (optional) |

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

### Code Style

- **TypeScript**: Prettier + ESLint
- **Python**: Black + Ruff
- **Scala**: Scalafmt

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 👤 Author

**Sai Santhosh V C**

- GitHub: [@saisanthosh](https://github.com/sai-santhosh)

---

<p align="center">
  Made with ❤️ for the data engineering community
</p>
