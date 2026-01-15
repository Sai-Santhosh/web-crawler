"""
Queue Service Module

Manages RabbitMQ connections and message publishing.
Implements retry logic and connection health monitoring.

Author: Sai Santhosh V C
License: MIT
"""

from __future__ import annotations

from contextlib import contextmanager
from typing import Generator

import pika
from pika.adapters.blocking_connection import BlockingChannel, BlockingConnection
from pika.exceptions import AMQPConnectionError, AMQPChannelError
from tenacity import (
    retry,
    stop_after_attempt,
    wait_exponential,
    retry_if_exception_type,
)

from runner.config import Settings, get_settings
from runner.logger import get_logger


class QueueConnectionError(Exception):
    """Raised when queue connection fails."""
    pass


class QueuePublishError(Exception):
    """Raised when message publishing fails."""
    pass


class QueueService:
    """
    RabbitMQ queue service for message publishing.
    
    Provides reliable message publishing with automatic retries
    and connection management.
    
    Example:
        >>> queue = QueueService()
        >>> with queue.connect() as channel:
        ...     queue.publish(channel, "https://example.com")
    """
    
    def __init__(self, settings: Settings | None = None) -> None:
        """
        Initialize queue service.
        
        Args:
            settings: Application settings (uses default if None)
        """
        self.settings = settings or get_settings()
        self.logger = get_logger(__name__, service="queue")
        self._connection: BlockingConnection | None = None
    
    def _create_connection_parameters(self) -> pika.ConnectionParameters:
        """Create RabbitMQ connection parameters."""
        credentials = pika.PlainCredentials(
            username=self.settings.rabbitmq_user,
            password=self.settings.rabbitmq_password,
        )
        
        return pika.ConnectionParameters(
            host=self.settings.rabbitmq_host,
            port=self.settings.rabbitmq_port,
            virtual_host=self.settings.rabbitmq_vhost,
            credentials=credentials,
            connection_attempts=self.settings.rabbitmq_retry_attempts,
            retry_delay=self.settings.rabbitmq_retry_delay,
            socket_timeout=self.settings.rabbitmq_connection_timeout,
            blocked_connection_timeout=self.settings.rabbitmq_connection_timeout,
        )
    
    @retry(
        stop=stop_after_attempt(3),
        wait=wait_exponential(multiplier=1, min=1, max=10),
        retry=retry_if_exception_type((AMQPConnectionError, AMQPChannelError)),
        reraise=True,
    )
    def _establish_connection(self) -> BlockingConnection:
        """
        Establish connection to RabbitMQ with retry logic.
        
        Returns:
            Active RabbitMQ connection
            
        Raises:
            QueueConnectionError: If connection cannot be established
        """
        self.logger.info(
            "connecting_to_rabbitmq",
            host=self.settings.rabbitmq_host,
            port=self.settings.rabbitmq_port,
        )
        
        try:
            params = self._create_connection_parameters()
            connection = pika.BlockingConnection(params)
            self.logger.info("rabbitmq_connected")
            return connection
        except Exception as e:
            self.logger.error("rabbitmq_connection_failed", error=str(e))
            raise QueueConnectionError(f"Failed to connect to RabbitMQ: {e}") from e
    
    @contextmanager
    def connect(self) -> Generator[BlockingChannel, None, None]:
        """
        Context manager for RabbitMQ connections.
        
        Automatically manages connection lifecycle.
        
        Yields:
            Active RabbitMQ channel
            
        Example:
            >>> with queue.connect() as channel:
            ...     queue.publish(channel, "message")
        """
        connection: BlockingConnection | None = None
        channel: BlockingChannel | None = None
        
        try:
            connection = self._establish_connection()
            channel = connection.channel()
            
            # Declare queue
            channel.queue_declare(
                queue=self.settings.rabbitmq_queue_name,
                durable=True,
            )
            
            yield channel
        except Exception as e:
            self.logger.error("queue_operation_failed", error=str(e))
            raise
        finally:
            if channel and channel.is_open:
                try:
                    channel.close()
                except Exception as e:
                    self.logger.warning("channel_close_failed", error=str(e))
            
            if connection and connection.is_open:
                try:
                    connection.close()
                    self.logger.debug("rabbitmq_disconnected")
                except Exception as e:
                    self.logger.warning("connection_close_failed", error=str(e))
    
    def publish(
        self, 
        channel: BlockingChannel, 
        message: str,
        routing_key: str | None = None,
    ) -> None:
        """
        Publish a message to the queue.
        
        Args:
            channel: Active RabbitMQ channel
            message: Message content to publish
            routing_key: Optional routing key (defaults to queue name)
            
        Raises:
            QueuePublishError: If publishing fails
        """
        routing_key = routing_key or self.settings.rabbitmq_queue_name
        
        try:
            channel.basic_publish(
                exchange="",
                routing_key=routing_key,
                body=message.encode("utf-8"),
                properties=pika.BasicProperties(
                    delivery_mode=pika.DeliveryMode.Persistent,
                    content_type="text/plain",
                ),
            )
            self.logger.info("message_published", routing_key=routing_key, message=message)
        except Exception as e:
            self.logger.error("publish_failed", error=str(e), message=message)
            raise QueuePublishError(f"Failed to publish message: {e}") from e
    
    def health_check(self) -> bool:
        """
        Check if RabbitMQ is reachable.
        
        Returns:
            True if connection can be established, False otherwise
        """
        try:
            with self.connect():
                return True
        except Exception:
            return False
