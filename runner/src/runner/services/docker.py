"""
Docker Service Module

Manages Docker container operations for Flink job submission.
Provides container discovery and command execution.

Author: Sai Santhosh V C
License: MIT
"""

from __future__ import annotations

from typing import Any

import docker
from docker.errors import APIError, ContainerError, DockerException, NotFound
from docker.models.containers import Container

from runner.config import Settings, get_settings
from runner.logger import get_logger


class DockerServiceError(Exception):
    """Base exception for Docker service errors."""
    pass


class ContainerNotFoundError(DockerServiceError):
    """Raised when container is not found."""
    pass


class CommandExecutionError(DockerServiceError):
    """Raised when command execution fails."""
    pass


class DockerService:
    """
    Docker service for container management.
    
    Provides functionality for container discovery and
    command execution within containers.
    
    Example:
        >>> docker_service = DockerService()
        >>> container = docker_service.find_container("jobmanager")
        >>> docker_service.execute_command(container, "flink run ...")
    """
    
    def __init__(self, settings: Settings | None = None) -> None:
        """
        Initialize Docker service.
        
        Args:
            settings: Application settings (uses default if None)
        """
        self.settings = settings or get_settings()
        self.logger = get_logger(__name__, service="docker")
        self._client: docker.DockerClient | None = None
    
    @property
    def client(self) -> docker.DockerClient:
        """
        Get Docker client instance.
        
        Creates client on first access (lazy initialization).
        
        Returns:
            Docker client instance
            
        Raises:
            DockerServiceError: If Docker is not available
        """
        if self._client is None:
            try:
                self._client = docker.from_env(
                    timeout=self.settings.docker_timeout
                )
                self.logger.debug("docker_client_initialized")
            except DockerException as e:
                self.logger.error("docker_initialization_failed", error=str(e))
                raise DockerServiceError(f"Failed to initialize Docker client: {e}") from e
        
        return self._client
    
    def find_container(self, name_filter: str) -> Container:
        """
        Find a container by name filter.
        
        Args:
            name_filter: Container name to search for (partial match)
            
        Returns:
            Container object
            
        Raises:
            ContainerNotFoundError: If no matching container is found
        """
        self.logger.debug("finding_container", name_filter=name_filter)
        
        try:
            containers = self.client.containers.list(
                filters={"name": name_filter}
            )
            
            if not containers:
                raise ContainerNotFoundError(
                    f"No container found matching: {name_filter}"
                )
            
            container = containers[0]
            self.logger.info(
                "container_found",
                container_id=container.short_id,
                container_name=container.name,
            )
            return container
            
        except NotFound as e:
            raise ContainerNotFoundError(f"Container not found: {name_filter}") from e
        except APIError as e:
            self.logger.error("container_search_failed", error=str(e))
            raise DockerServiceError(f"Docker API error: {e}") from e
    
    def execute_command(
        self, 
        container: Container, 
        command: str,
        detach: bool = True,
    ) -> tuple[int, str]:
        """
        Execute a command inside a container.
        
        Args:
            container: Container to execute command in
            command: Command string to execute
            detach: Run command in detached mode
            
        Returns:
            Tuple of (exit_code, output)
            
        Raises:
            CommandExecutionError: If command execution fails
        """
        self.logger.info(
            "executing_command",
            container=container.name,
            command=command,
            detach=detach,
        )
        
        try:
            result = container.exec_run(
                cmd=command,
                detach=detach,
            )
            
            if detach:
                self.logger.info("command_started_detached", container=container.name)
                return 0, ""
            
            exit_code = result.exit_code
            output = result.output.decode("utf-8") if result.output else ""
            
            if exit_code != 0:
                self.logger.warning(
                    "command_non_zero_exit",
                    exit_code=exit_code,
                    output=output,
                )
            else:
                self.logger.info("command_completed", exit_code=exit_code)
            
            return exit_code, output
            
        except ContainerError as e:
            self.logger.error("command_execution_failed", error=str(e))
            raise CommandExecutionError(f"Command execution failed: {e}") from e
        except APIError as e:
            self.logger.error("docker_api_error", error=str(e))
            raise CommandExecutionError(f"Docker API error: {e}") from e
    
    def get_container_status(self, container: Container) -> dict[str, Any]:
        """
        Get detailed container status.
        
        Args:
            container: Container to check
            
        Returns:
            Dictionary containing container status information
        """
        container.reload()
        
        return {
            "id": container.short_id,
            "name": container.name,
            "status": container.status,
            "running": container.status == "running",
            "health": container.attrs.get("State", {}).get("Health", {}).get("Status"),
        }
    
    def health_check(self) -> bool:
        """
        Check if Docker is available and responsive.
        
        Returns:
            True if Docker is available, False otherwise
        """
        try:
            self.client.ping()
            return True
        except Exception:
            return False
    
    def close(self) -> None:
        """Close Docker client connection."""
        if self._client:
            try:
                self._client.close()
                self._client = None
                self.logger.debug("docker_client_closed")
            except Exception as e:
                self.logger.warning("docker_close_failed", error=str(e))
