"""
Configuration Unit Tests

Author: Sai Santhosh V C
License: MIT
"""

import os
import pytest

from runner.config import Settings, get_settings, clear_settings_cache


class TestSettings:
    """Tests for Settings class."""
    
    def test_default_settings(self):
        """Test default settings values."""
        settings = Settings()
        
        assert settings.app_name == "webcrawler-runner"
        assert settings.rabbitmq_port == 5672
        assert settings.rabbitmq_queue_name == "frontier"
    
    def test_rabbitmq_url_generation(self):
        """Test RabbitMQ URL generation."""
        settings = Settings(
            rabbitmq_user="user",
            rabbitmq_password="pass",
            rabbitmq_host="localhost",
            rabbitmq_port=5672,
            rabbitmq_vhost="/",
        )
        
        assert "user:pass@localhost:5672" in settings.rabbitmq_url
    
    def test_vhost_normalization(self):
        """Test vhost is normalized with leading slash."""
        settings = Settings(rabbitmq_vhost="test")
        assert settings.rabbitmq_vhost == "/test"
    
    def test_vhost_with_slash_unchanged(self):
        """Test vhost with slash remains unchanged."""
        settings = Settings(rabbitmq_vhost="/test")
        assert settings.rabbitmq_vhost == "/test"
    
    def test_environment_flags(self):
        """Test environment flag properties."""
        settings = Settings(app_env="production")
        assert settings.is_production is True
        assert settings.is_development is False
        assert settings.is_test is False
    
    def test_settings_from_env(self, monkeypatch):
        """Test settings loaded from environment variables."""
        monkeypatch.setenv("RABBITMQ_HOST", "rmq-server")
        monkeypatch.setenv("RABBITMQ_PORT", "5673")
        
        # Clear cache to pick up new env vars
        clear_settings_cache()
        
        settings = Settings()
        assert settings.rabbitmq_host == "rmq-server"
        assert settings.rabbitmq_port == 5673


class TestGetSettings:
    """Tests for get_settings function."""
    
    def test_get_settings_returns_settings(self):
        """Test get_settings returns Settings instance."""
        clear_settings_cache()
        settings = get_settings()
        assert isinstance(settings, Settings)
    
    def test_get_settings_is_cached(self):
        """Test get_settings returns cached instance."""
        clear_settings_cache()
        settings1 = get_settings()
        settings2 = get_settings()
        assert settings1 is settings2
    
    def test_clear_cache(self):
        """Test cache clearing works."""
        settings1 = get_settings()
        clear_settings_cache()
        settings2 = get_settings()
        # After clearing, should be different objects
        # (though with same values)
        assert settings1 is not settings2
