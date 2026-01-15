"""
CLI Module

Command-line interface for the web crawler runner.
Provides commands for starting crawls and health checks.

Author: Sai Santhosh V C
License: MIT
"""

from typing import Optional

import typer
from rich.console import Console
from rich.panel import Panel
from rich.table import Table

from runner import __version__
from runner.config import get_settings
from runner.crawler import WebCrawler
from runner.logger import get_logger


# Create CLI app
app = typer.Typer(
    name="webcrawler",
    help="Production-grade distributed web crawler orchestration CLI",
    add_completion=False,
)

console = Console()
logger = get_logger(__name__)


def version_callback(value: bool) -> None:
    """Print version and exit."""
    if value:
        console.print(f"[bold blue]Web Crawler Runner[/bold blue] v{__version__}")
        raise typer.Exit()


@app.callback()
def main(
    version: Optional[bool] = typer.Option(
        None,
        "--version",
        "-v",
        help="Show version and exit",
        callback=version_callback,
        is_eager=True,
    ),
) -> None:
    """Web Crawler Runner - Distributed web crawling orchestration."""
    pass


@app.command()
def crawl(
    domain: str = typer.Argument(
        ...,
        help="Domain to crawl (e.g., example.com)",
    ),
    skip_flink: bool = typer.Option(
        False,
        "--skip-flink",
        help="Skip Flink job submission (for testing)",
    ),
) -> None:
    """
    Start a crawl for the specified domain.
    
    The crawler will:
    1. Validate the domain
    2. Submit the Flink extractor job
    3. Publish the seed URL to the frontier queue
    
    Example:
        $ webcrawler crawl example.com
    """
    console.print(Panel(
        f"[bold]Starting crawl for:[/bold] [cyan]{domain}[/cyan]",
        title="🕷️ Web Crawler",
        border_style="blue",
    ))
    
    crawler = WebCrawler()
    result = crawler.start_crawl(domain, skip_flink=skip_flink)
    
    if result.success:
        console.print(f"\n[bold green]✓[/bold green] {result.message}")
        console.print(f"  [dim]Domain:[/dim] {result.domain}")
        console.print(f"  [dim]Flink Job:[/dim] {'✓ Submitted' if result.flink_job_submitted else '○ Skipped'}")
        console.print(f"  [dim]Seed URL:[/dim] {'✓ Published' if result.url_published else '✗ Failed'}")
    else:
        console.print(f"\n[bold red]✗[/bold red] {result.message}")
        raise typer.Exit(1)


@app.command()
def health() -> None:
    """
    Check health of all dependencies.
    
    Verifies connectivity to:
    - RabbitMQ message broker
    - Docker daemon
    
    Example:
        $ webcrawler health
    """
    console.print(Panel(
        "[bold]Checking service health...[/bold]",
        title="🏥 Health Check",
        border_style="blue",
    ))
    
    crawler = WebCrawler()
    health_status = crawler.health_check()
    
    table = Table(show_header=True, header_style="bold")
    table.add_column("Service", style="cyan")
    table.add_column("Status")
    
    all_healthy = True
    for service, is_healthy in health_status.items():
        status = "[bold green]✓ Healthy[/bold green]" if is_healthy else "[bold red]✗ Unhealthy[/bold red]"
        table.add_row(service.title(), status)
        if not is_healthy:
            all_healthy = False
    
    console.print(table)
    
    if not all_healthy:
        console.print("\n[bold red]Some services are unhealthy![/bold red]")
        raise typer.Exit(1)
    else:
        console.print("\n[bold green]All services are healthy![/bold green]")


@app.command()
def config() -> None:
    """
    Display current configuration.
    
    Shows all configuration values (sensitive values are masked).
    
    Example:
        $ webcrawler config
    """
    settings = get_settings()
    
    console.print(Panel(
        "[bold]Current Configuration[/bold]",
        title="⚙️ Configuration",
        border_style="blue",
    ))
    
    table = Table(show_header=True, header_style="bold")
    table.add_column("Setting", style="cyan")
    table.add_column("Value")
    
    # Display non-sensitive settings
    table.add_row("Environment", settings.app_env)
    table.add_row("Log Level", settings.log_level)
    table.add_row("RabbitMQ Host", settings.rabbitmq_host)
    table.add_row("RabbitMQ Port", str(settings.rabbitmq_port))
    table.add_row("RabbitMQ Queue", settings.rabbitmq_queue_name)
    table.add_row("RabbitMQ User", settings.rabbitmq_user)
    table.add_row("RabbitMQ Password", "****" if settings.rabbitmq_password else "(not set)")
    table.add_row("Kafka Topic", settings.kafka_topic_name)
    table.add_row("Flink Job Class", settings.flink_job_class_name)
    table.add_row("Flink JAR Path", settings.flink_jar_path)
    
    console.print(table)


if __name__ == "__main__":
    app()
