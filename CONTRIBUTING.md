# Contributing to Web Crawler

Thank you for your interest in contributing to the Web Crawler project! This document provides guidelines and instructions for contributing.

## 📋 Table of Contents

- [Code of Conduct](#code-of-conduct)
- [Getting Started](#getting-started)
- [Development Setup](#development-setup)
- [Making Changes](#making-changes)
- [Submitting Changes](#submitting-changes)
- [Coding Standards](#coding-standards)
- [Testing](#testing)
- [Documentation](#documentation)

## Code of Conduct

By participating in this project, you agree to maintain a respectful and inclusive environment for everyone.

## Getting Started

1. **Fork the repository** on GitHub
2. **Clone your fork** locally:
   ```bash
   git clone https://github.com/YOUR_USERNAME/webcrawler.git
   cd webcrawler
   ```
3. **Add the upstream remote**:
   ```bash
   git remote add upstream https://github.com/saisanthosh/webcrawler.git
   ```

## Development Setup

### Prerequisites

- Docker 24.0+
- Docker Compose v2
- Node.js 18+ (for fetcher development)
- Python 3.10+ (for runner development)
- Scala 2.12 and SBT (for extractor development)

### Local Development

```bash
# Start infrastructure only
docker-compose up -d zookeeper kafka rmq minio

# Fetcher development
cd fetcher
npm install
npm run dev

# Runner development
cd runner
pip install -r requirements-dev.txt
python -m runner.cli --help

# Extractor development
cd extractor
sbt compile
```

## Making Changes

### Branching Strategy

- Create a feature branch from `main`:
  ```bash
  git checkout -b feature/your-feature-name
  ```
- Use descriptive branch names:
  - `feature/add-retry-logic`
  - `fix/connection-timeout`
  - `docs/update-readme`

### Commit Messages

Follow conventional commits:

```
type(scope): description

[optional body]

[optional footer]
```

Types:
- `feat`: New feature
- `fix`: Bug fix
- `docs`: Documentation
- `style`: Formatting
- `refactor`: Code restructuring
- `test`: Adding tests
- `chore`: Maintenance

Example:
```
feat(fetcher): add retry logic for failed page loads

- Implement exponential backoff
- Add max retry configuration
- Log retry attempts

Closes #123
```

## Submitting Changes

1. **Update your fork**:
   ```bash
   git fetch upstream
   git rebase upstream/main
   ```

2. **Run tests**:
   ```bash
   make test
   ```

3. **Run linters**:
   ```bash
   make lint
   ```

4. **Push your branch**:
   ```bash
   git push origin feature/your-feature-name
   ```

5. **Create a Pull Request** on GitHub

### Pull Request Guidelines

- Fill out the PR template completely
- Reference any related issues
- Include tests for new functionality
- Update documentation as needed
- Ensure CI passes

## Coding Standards

### TypeScript (Fetcher)

- Use strict mode
- Define types for all parameters and return values
- Follow ESLint rules
- Format with Prettier

```typescript
// Good
export async function fetchPage(url: string): Promise<PageResult> {
  // ...
}

// Bad
export async function fetchPage(url) {
  // ...
}
```

### Python (Runner)

- Use type hints
- Follow PEP 8
- Format with Black
- Lint with Ruff

```python
# Good
def start_crawl(domain: str) -> CrawlResult:
    """Start a crawl for the given domain."""
    ...

# Bad
def start_crawl(domain):
    ...
```

### Scala (Extractor)

- Follow Scala style guide
- Use immutable data structures
- Format with Scalafmt

```scala
// Good
def processUrl(url: String): Option[String] = {
  // ...
}

// Bad
def processUrl(url: String) = {
  // ...
}
```

## Testing

### Writing Tests

- Write unit tests for all new functionality
- Include edge cases
- Mock external dependencies

### Running Tests

```bash
# All tests
make test

# Individual services
make test-fetcher
make test-runner
make test-extractor
```

### Test Coverage

Aim for at least 70% code coverage for new features.

## Documentation

- Update README.md for user-facing changes
- Add JSDoc/docstrings for public APIs
- Include examples for new features

---

Thank you for contributing! 🎉
