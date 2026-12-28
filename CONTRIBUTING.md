# Contributing

Thank you for contributing to **Event Overlay**.

## Workflow (GitHub Flow)
1. Branch from `main` using a short-lived prefix: `feat/`, `fix/`, `refactor/`, `perf/`, `docs/`, or `chore/`.
2. Keep PRs focused, small, and linked to an issue where applicable.
3. Use [Conventional Commits](https://www.conventionalcommits.org/).
4. Ensure all local checks pass before requesting review (see [docs/development.md](docs/development.md)).
5. Squash-merge after CI passes and review conversations are resolved.

## Standards
- Preserve zero runtime dependencies in all published packages.
- Maintain Node.js 18+ compatibility and existing public exports.
- Never commit secrets, tokens, or unrelated generated churn.
- Follow [AGENTS.md](AGENTS.md) if using automated coding agents.

## Security Issues
Please do not open public issues for security vulnerabilities. See [SECURITY.md](SECURITY.md).
