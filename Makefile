# =============================================================================
# Web Crawler - Makefile
#
# Common commands for development and deployment
#
# Author: Sai Santhosh V C
# License: MIT
# =============================================================================

.PHONY: help build up down logs clean test lint

# Default target
help:
	@echo "Web Crawler - Available Commands"
	@echo "================================="
	@echo ""
	@echo "Docker Commands:"
	@echo "  make build      - Build all Docker images"
	@echo "  make up         - Start all services"
	@echo "  make down       - Stop all services"
	@echo "  make restart    - Restart all services"
	@echo "  make logs       - View logs from all services"
	@echo "  make clean      - Remove all containers, volumes, and images"
	@echo ""
	@echo "Development Commands:"
	@echo "  make test       - Run all tests"
	@echo "  make lint       - Run linters on all services"
	@echo "  make format     - Format code in all services"
	@echo ""
	@echo "Crawling Commands:"
	@echo "  make crawl DOMAIN=example.com - Start crawling a domain"
	@echo "  make health     - Check health of all services"
	@echo ""
	@echo "Individual Service Commands:"
	@echo "  make fetcher-dev   - Run fetcher in development mode"
	@echo "  make runner-dev    - Run runner in development mode"
	@echo "  make extractor-build - Build extractor JAR"

# =============================================================================
# Docker Commands
# =============================================================================

build:
	@echo "Building all Docker images..."
	docker-compose build

up:
	@echo "Starting all services..."
	docker-compose up -d
	@echo "Services started. Wait ~30 seconds for initialization."
	@echo ""
	@echo "Management Consoles:"
	@echo "  - RabbitMQ: http://localhost:15672 (rmq/rmq123)"
	@echo "  - MinIO:    http://localhost:9001 (minio/minio123)"
	@echo "  - Flink:    http://localhost:8081"

down:
	@echo "Stopping all services..."
	docker-compose down

restart: down up

logs:
	docker-compose logs -f

logs-fetcher:
	docker-compose logs -f fetcher

logs-flink:
	docker-compose logs -f jobmanager taskmanager

clean:
	@echo "Cleaning up all Docker resources..."
	docker-compose down -v --remove-orphans
	docker system prune -f

# =============================================================================
# Crawling Commands
# =============================================================================

crawl:
ifndef DOMAIN
	$(error DOMAIN is required. Usage: make crawl DOMAIN=example.com)
endif
	@echo "Starting crawl for $(DOMAIN)..."
	docker-compose run -v /var/run/docker.sock:/var/run/docker.sock \
		runner python -m runner.cli crawl $(DOMAIN)

health:
	@echo "Checking service health..."
	docker-compose run runner webcrawler health

# =============================================================================
# Test Commands
# =============================================================================

test: test-fetcher test-runner test-extractor

test-fetcher:
	@echo "Testing Fetcher service..."
	cd fetcher && npm test

test-runner:
	@echo "Testing Runner service..."
	cd runner && pytest

test-extractor:
	@echo "Testing Extractor service..."
	cd extractor && sbt test

# =============================================================================
# Lint Commands
# =============================================================================

lint: lint-fetcher lint-runner

lint-fetcher:
	@echo "Linting Fetcher service..."
	cd fetcher && npm run lint

lint-runner:
	@echo "Linting Runner service..."
	cd runner && ruff check src/

# =============================================================================
# Format Commands
# =============================================================================

format: format-fetcher format-runner format-extractor

format-fetcher:
	@echo "Formatting Fetcher service..."
	cd fetcher && npm run lint:fix

format-runner:
	@echo "Formatting Runner service..."
	cd runner && black src/ tests/

format-extractor:
	@echo "Formatting Extractor service..."
	cd extractor && sbt scalafmt

# =============================================================================
# Development Commands
# =============================================================================

fetcher-dev:
	@echo "Starting Fetcher in development mode..."
	cd fetcher && npm run dev

runner-dev:
	@echo "Starting Runner in development mode..."
	cd runner && python -m runner.cli --help

extractor-build:
	@echo "Building Extractor JAR..."
	cd extractor && sbt clean assembly

# =============================================================================
# Setup Commands
# =============================================================================

setup-fetcher:
	@echo "Setting up Fetcher development environment..."
	cd fetcher && npm install

setup-runner:
	@echo "Setting up Runner development environment..."
	cd runner && pip install -r requirements-dev.txt

setup-all: setup-fetcher setup-runner
	@echo "All development environments set up!"

# =============================================================================
# Version Information
# =============================================================================

version:
	@echo "Web Crawler v1.0.0"
	@echo "Author: Sai Santhosh V C"
	@echo "License: MIT"
