# Security Policy

## Supported Versions

Only the latest minor release line (`1.1.x`) receives security fixes.

## Reporting a Vulnerability

Please report security vulnerabilities privately via **GitHub Security Advisories**:

- https://github.com/DevCodeHub99/event-overlay/security/advisories/new

Include reproduction steps, affected package(s) and version(s), and potential impact. Do not disclose vulnerabilities in public issues or pull requests before a fix is released.

## CI/CD & Supply Chain Controls
- All GitHub Actions are pinned to immutable commit SHAs.
- Workflows run with minimal, least-privilege `permissions`.
- Untrusted pull requests never receive deployment or npm publishing secrets.
- npm releases use OIDC Trusted Publishing with SLSA provenance (`--provenance`).
- `npm audit --audit-level=high` and static secret pattern scanning run on every PR.
