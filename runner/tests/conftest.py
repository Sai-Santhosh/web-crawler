"""
Pytest Configuration and Fixtures

Author: Sai Santhosh V C
License: MIT
"""

import os
import pytest
from unittest.mock import MagicMock, patch

# Set test environment
os.environ["APP_ENV"] = "test"
os.environ["LOG_LEVEL"] = "DEBUG"


@pytest.fixture
def mock_settings():
    """Provide mock settings for testing."""
    from runner.config import Settings
    
    return Settings(
        app_env="test",
        rabbitmq_host="localhost",
        rabbitmq_port=5672,
        rabbitmq_user="test",
        rabbitmq_password="test123",
    )


@pytest.fixture
def mock_queue_service():
    """Provide mock queue service."""
    from runner.services.queue import QueueService
    
    service = MagicMock(spec=QueueService)
    service.health_check.return_value = True
    
    # Mock context manager
    channel_mock = MagicMock()
    context_mock = MagicMock()
    context_mock.__enter__ = MagicMock(return_value=channel_mock)
    context_mock.__exit__ = MagicMock(return_value=None)
    service.connect.return_value = context_mock
    
    return service


@pytest.fixture
def mock_docker_service():
    """Provide mock Docker service."""
    from runner.services.docker import DockerService
    
    service = MagicMock(spec=DockerService)
    service.health_check.return_value = True
    
    # Mock container
    container_mock = MagicMock()
    container_mock.name = "jobmanager"
    container_mock.short_id = "abc123"
    service.find_container.return_value = container_mock
    service.execute_command.return_value = (0, "")
    
    return service


@pytest.fixture
def web_crawler(mock_settings, mock_queue_service, mock_docker_service):
    """Provide web crawler with mocked dependencies."""
    from runner.crawler import WebCrawler
    
    return WebCrawler(
        settings=mock_settings,
        queue_service=mock_queue_service,
        docker_service=mock_docker_service,
    )
