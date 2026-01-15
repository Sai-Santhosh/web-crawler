"""
Configuration Module

Centralized configuration management using Pydantic Settings.
Supports environment variables and .env file loading.

Author: Sai Santhosh V C
License: MIT
"""

from functools import lru_cache
from typing import Literal

from pydantic import Field, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """
    Application settings with validation.
    
    All settings can be overridden via environment variables.
    """
    
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )
    
    # Application
    app_name: str = Field(default="webcrawler-runner", description="Application name")
    app_env: Literal["development", "production", "test"] = Field(
        default="development", 
        description="Application environment"
    )
    log_level: Literal["DEBUG", "INFO", "WARNING", "ERROR", "CRITICAL"] = Field(
        default="INFO",
        description="Logging level"
    )
    
    # RabbitMQ Configuration
    rabbitmq_host: str = Field(default="rmq", description="RabbitMQ host")
    rabbitmq_port: int = Field(default=5672, ge=1, le=65535, description="RabbitMQ port")
    rabbitmq_user: str = Field(default="rmq", description="RabbitMQ username")
    rabbitmq_password: str = Field(default="rmq123", description="RabbitMQ password")
    rabbitmq_vhost: str = Field(default="/", description="RabbitMQ virtual host")
    rabbitmq_queue_name: str = Field(default="frontier", description="RabbitMQ queue name")
    rabbitmq_connection_timeout: int = Field(
        default=30, 
        ge=1, 
        description="Connection timeout in seconds"
    )
    rabbitmq_retry_attempts: int = Field(
        default=5, 
        ge=1, 
        description="Number of retry attempts"
    )
    rabbitmq_retry_delay: float = Field(
        default=2.0, 
        ge=0.1, 
        description="Delay between retries in seconds"
    )
    
    # Kafka Configuration
    kafka_topic_name: str = Field(default="htmls", description="Kafka topic for HTML content")
    
    # Flink Configuration
    flink_job_class_name: str = Field(
        default="Extractor", 
        description="Flink job main class name"
    )
    flink_jar_path: str = Field(
        default="jars/extractor-assembly-0.1.jar",
        description="Path to Flink job JAR file"
    )
    flink_container_name: str = Field(
        default="jobmanager",
        description="Name of the Flink JobManager container"
    )
    
    # Docker Configuration
    docker_socket_path: str = Field(
        default="/var/run/docker.sock",
        description="Path to Docker socket"
    )
    docker_timeout: int = Field(
        default=60,
        ge=1,
        description="Docker operation timeout in seconds"
    )
    
    @field_validator("rabbitmq_vhost")
    @classmethod
    def validate_vhost(cls, v: str) -> str:
        """Ensure vhost starts with /"""
        if not v.startswith("/"):
            return f"/{v}"
        return v
    
    @property
    def rabbitmq_url(self) -> str:
        """Generate RabbitMQ connection URL."""
        vhost = self.rabbitmq_vhost.lstrip("/") or ""
        return (
            f"amqp://{self.rabbitmq_user}:{self.rabbitmq_password}"
            f"@{self.rabbitmq_host}:{self.rabbitmq_port}/{vhost}"
        )
    
    @property
    def is_production(self) -> bool:
        """Check if running in production environment."""
        return self.app_env == "production"
    
    @property
    def is_development(self) -> bool:
        """Check if running in development environment."""
        return self.app_env == "development"
    
    @property
    def is_test(self) -> bool:
        """Check if running in test environment."""
        return self.app_env == "test"


@lru_cache()
def get_settings() -> Settings:
    """
    Get cached settings instance.
    
    Uses lru_cache for singleton pattern.
    
    Returns:
        Settings instance
    """
    return Settings()


def clear_settings_cache() -> None:
    """Clear the settings cache. Useful for testing."""
    get_settings.cache_clear()
