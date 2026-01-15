"""
Web Crawler Module

Main crawler orchestration logic for starting crawl jobs.
Coordinates between RabbitMQ, Docker, and Flink.

Author: Sai Santhosh V C
License: MIT
"""

from __future__ import annotations

import re
from dataclasses import dataclass
from urllib.parse import urlparse

from runner.config import Settings, get_settings
from runner.logger import get_logger
from runner.services.queue import QueueService, QueueConnectionError
from runner.services.docker import (
    DockerService,
    ContainerNotFoundError,
    CommandExecutionError,
)


class CrawlerError(Exception):
    """Base exception for crawler errors."""
    pass


class InvalidDomainError(CrawlerError):
    """Raised when domain validation fails."""
    pass


class FlinkJobError(CrawlerError):
    """Raised when Flink job submission fails."""
    pass


@dataclass
class CrawlResult:
    """Result of a crawl operation."""
    
    success: bool
    domain: str
    message: str
    flink_job_submitted: bool = False
    url_published: bool = False


class WebCrawler:
    """
    Web crawler orchestrator.
    
    Manages the crawling process by:
    1. Validating input domain
    2. Submitting Flink extractor job
    3. Publishing initial URL to RabbitMQ frontier queue
    
    Example:
        >>> crawler = WebCrawler()
        >>> result = crawler.start_crawl("example.com")
        >>> print(result.success)
        True
    """
    
    # Valid domain pattern
    DOMAIN_PATTERN = re.compile(
        r"^(?:[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?\.)+"
        r"[a-zA-Z]{2,}$"
    )
    
    def __init__(
        self,
        settings: Settings | None = None,
        queue_service: QueueService | None = None,
        docker_service: DockerService | None = None,
    ) -> None:
        """
        Initialize web crawler.
        
        Args:
            settings: Application settings
            queue_service: Queue service instance
            docker_service: Docker service instance
        """
        self.settings = settings or get_settings()
        self.queue_service = queue_service or QueueService(self.settings)
        self.docker_service = docker_service or DockerService(self.settings)
        self.logger = get_logger(__name__, component="crawler")
    
    def validate_domain(self, domain: str) -> str:
        """
        Validate and normalize a domain name.
        
        Args:
            domain: Domain name or URL to validate
            
        Returns:
            Normalized domain name
            
        Raises:
            InvalidDomainError: If domain is invalid
        """
        # Strip whitespace
        domain = domain.strip()
        
        if not domain:
            raise InvalidDomainError("Domain cannot be empty")
        
        # Handle full URLs
        if "://" in domain:
            parsed = urlparse(domain)
            domain = parsed.netloc or parsed.path
        
        # Remove protocol prefixes if present
        domain = domain.replace("http://", "").replace("https://", "")
        
        # Remove trailing slashes and paths
        domain = domain.split("/")[0]
        
        # Remove port if present
        domain = domain.split(":")[0]
        
        # Remove www prefix for consistency
        if domain.startswith("www."):
            domain = domain[4:]
        
        # Validate domain format
        if not self.DOMAIN_PATTERN.match(domain):
            raise InvalidDomainError(
                f"Invalid domain format: {domain}. "
                "Expected format: example.com or sub.example.com"
            )
        
        return domain.lower()
    
    def submit_flink_job(self) -> None:
        """
        Submit the Flink extractor job.
        
        Raises:
            FlinkJobError: If job submission fails
        """
        self.logger.info("submitting_flink_job")
        
        try:
            container = self.docker_service.find_container(
                self.settings.flink_container_name
            )
            
            command = (
                f"flink run -d -c {self.settings.flink_job_class_name} "
                f"{self.settings.flink_jar_path} {self.settings.kafka_topic_name}"
            )
            
            self.docker_service.execute_command(container, command, detach=True)
            self.logger.info("flink_job_submitted")
            
        except ContainerNotFoundError as e:
            self.logger.error("flink_container_not_found", error=str(e))
            raise FlinkJobError(f"Flink container not found: {e}") from e
        except CommandExecutionError as e:
            self.logger.error("flink_job_submission_failed", error=str(e))
            raise FlinkJobError(f"Failed to submit Flink job: {e}") from e
    
    def publish_seed_url(self, domain: str) -> None:
        """
        Publish the seed URL to the frontier queue.
        
        Args:
            domain: Domain to start crawling
            
        Raises:
            CrawlerError: If publishing fails
        """
        self.logger.info("publishing_seed_url", domain=domain)
        
        try:
            with self.queue_service.connect() as channel:
                self.queue_service.publish(channel, domain)
            self.logger.info("seed_url_published", domain=domain)
        except QueueConnectionError as e:
            self.logger.error("seed_url_publish_failed", error=str(e))
            raise CrawlerError(f"Failed to publish seed URL: {e}") from e
    
    def start_crawl(self, domain: str, skip_flink: bool = False) -> CrawlResult:
        """
        Start a crawl for the given domain.
        
        Args:
            domain: Domain to crawl (e.g., "example.com")
            skip_flink: Skip Flink job submission (for testing)
            
        Returns:
            CrawlResult with operation status
        """
        self.logger.info("starting_crawl", domain=domain)
        
        result = CrawlResult(
            success=False,
            domain="",
            message="",
        )
        
        try:
            # Validate domain
            normalized_domain = self.validate_domain(domain)
            result.domain = normalized_domain
            
            self.logger.info("domain_validated", domain=normalized_domain)
            
            # Submit Flink job
            if not skip_flink:
                self.submit_flink_job()
                result.flink_job_submitted = True
            
            # Publish seed URL
            self.publish_seed_url(normalized_domain)
            result.url_published = True
            
            result.success = True
            result.message = f"Crawl started successfully for {normalized_domain}"
            
            self.logger.info(
                "crawl_started",
                domain=normalized_domain,
                flink_submitted=result.flink_job_submitted,
            )
            
        except InvalidDomainError as e:
            result.message = f"Invalid domain: {e}"
            self.logger.error("crawl_failed", error=str(e))
        except FlinkJobError as e:
            result.message = f"Flink job error: {e}"
            self.logger.error("crawl_failed", error=str(e))
        except CrawlerError as e:
            result.message = f"Crawler error: {e}"
            self.logger.error("crawl_failed", error=str(e))
        except Exception as e:
            result.message = f"Unexpected error: {e}"
            self.logger.exception("crawl_failed_unexpected", error=str(e))
        
        return result
    
    def health_check(self) -> dict[str, bool]:
        """
        Check health of all dependencies.
        
        Returns:
            Dictionary with component health status
        """
        return {
            "rabbitmq": self.queue_service.health_check(),
            "docker": self.docker_service.health_check(),
        }
