"""
Crawler Unit Tests

Author: Sai Santhosh V C
License: MIT
"""

import pytest

from runner.crawler import WebCrawler, InvalidDomainError, CrawlResult


class TestDomainValidation:
    """Tests for domain validation logic."""
    
    def test_valid_domain(self, web_crawler):
        """Test validation of valid domain."""
        result = web_crawler.validate_domain("example.com")
        assert result == "example.com"
    
    def test_valid_domain_with_subdomain(self, web_crawler):
        """Test validation of domain with subdomain."""
        result = web_crawler.validate_domain("sub.example.com")
        assert result == "sub.example.com"
    
    def test_domain_with_https(self, web_crawler):
        """Test domain extraction from HTTPS URL."""
        result = web_crawler.validate_domain("https://example.com")
        assert result == "example.com"
    
    def test_domain_with_http(self, web_crawler):
        """Test domain extraction from HTTP URL."""
        result = web_crawler.validate_domain("http://example.com")
        assert result == "example.com"
    
    def test_domain_with_www(self, web_crawler):
        """Test removal of www prefix."""
        result = web_crawler.validate_domain("www.example.com")
        assert result == "example.com"
    
    def test_domain_with_path(self, web_crawler):
        """Test removal of path from URL."""
        result = web_crawler.validate_domain("example.com/path/to/page")
        assert result == "example.com"
    
    def test_domain_with_port(self, web_crawler):
        """Test removal of port number."""
        result = web_crawler.validate_domain("example.com:8080")
        assert result == "example.com"
    
    def test_domain_uppercase(self, web_crawler):
        """Test lowercase conversion."""
        result = web_crawler.validate_domain("EXAMPLE.COM")
        assert result == "example.com"
    
    def test_domain_with_whitespace(self, web_crawler):
        """Test whitespace trimming."""
        result = web_crawler.validate_domain("  example.com  ")
        assert result == "example.com"
    
    def test_empty_domain_raises_error(self, web_crawler):
        """Test that empty domain raises error."""
        with pytest.raises(InvalidDomainError, match="cannot be empty"):
            web_crawler.validate_domain("")
    
    def test_invalid_domain_raises_error(self, web_crawler):
        """Test that invalid domain raises error."""
        with pytest.raises(InvalidDomainError, match="Invalid domain format"):
            web_crawler.validate_domain("not-a-valid-domain")
    
    def test_domain_with_invalid_chars_raises_error(self, web_crawler):
        """Test that domain with invalid characters raises error."""
        with pytest.raises(InvalidDomainError):
            web_crawler.validate_domain("exam ple.com")


class TestStartCrawl:
    """Tests for the main crawl operation."""
    
    def test_successful_crawl(self, web_crawler, mock_queue_service, mock_docker_service):
        """Test successful crawl start."""
        result = web_crawler.start_crawl("example.com")
        
        assert result.success is True
        assert result.domain == "example.com"
        assert result.flink_job_submitted is True
        assert result.url_published is True
    
    def test_crawl_skips_flink(self, web_crawler, mock_docker_service):
        """Test crawl with Flink skipped."""
        result = web_crawler.start_crawl("example.com", skip_flink=True)
        
        assert result.success is True
        assert result.flink_job_submitted is False
        mock_docker_service.find_container.assert_not_called()
    
    def test_crawl_with_invalid_domain(self, web_crawler):
        """Test crawl with invalid domain."""
        result = web_crawler.start_crawl("")
        
        assert result.success is False
        assert "Invalid domain" in result.message
    
    def test_health_check(self, web_crawler, mock_queue_service, mock_docker_service):
        """Test health check returns all services status."""
        health = web_crawler.health_check()
        
        assert "rabbitmq" in health
        assert "docker" in health
        assert health["rabbitmq"] is True
        assert health["docker"] is True


class TestCrawlResult:
    """Tests for CrawlResult dataclass."""
    
    def test_crawl_result_defaults(self):
        """Test CrawlResult default values."""
        result = CrawlResult(
            success=True,
            domain="example.com",
            message="Success",
        )
        
        assert result.flink_job_submitted is False
        assert result.url_published is False
