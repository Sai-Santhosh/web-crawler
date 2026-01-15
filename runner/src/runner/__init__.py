"""
Web Crawler Runner Package

Production-grade orchestration service for the distributed web crawler.
Manages RabbitMQ connections and Flink job submissions.

Author: Sai Santhosh V C
License: MIT
"""

__version__ = "1.0.0"
__author__ = "Sai Santhosh V C"
__license__ = "MIT"

from runner.config import Settings, get_settings
from runner.crawler import WebCrawler
from runner.services.queue import QueueService
from runner.services.docker import DockerService

__all__ = [
    "Settings",
    "get_settings",
    "WebCrawler",
    "QueueService",
    "DockerService",
]
