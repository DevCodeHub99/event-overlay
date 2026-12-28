# Changelog

All notable changes to this project are documented here. Format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and [Semantic Versioning](https://semver.org/).

## [Unreleased]

### Added
- Dynamic workspace package validation script (`scripts/validate-packages.mjs`) with isolated tarball consumer testing (`--consumer`).
- Bundle size budget guard (`scripts/check-bundle-size.mjs`) with GitHub Step Summary reporting.
- Static secret pattern scanner (`scripts/check-secrets.mjs`).
- PR demo preview artifact workflow (`.github/workflows/pr-preview.yml`) with zero secret exposure.
- Repository governance files: `AGENTS.md`, `CONTRIBUTING.md`, `SECURITY.md`, `.github/CODEOWNERS`, PR and issue templates, and `docs/`.

### Changed
- Pinned all GitHub Actions across workflows to immutable commit SHAs.
- Gated GitHub Pages deployment (`.github/workflows/static.yml`) behind `npm ci`, build, typecheck, tests, and package validation, plus post-deployment HTTP smoke tests.
- Hardened npm release workflow (`.github/workflows/publish.yml`) with dynamic workspace discovery, SemVer tag-to-version verification, prerelease dist-tag support, dry-run default on manual dispatch, `npm-release` environment gate, and post-publish verification.

## [1.1.0] - 2026-12-24

### Added
- `@event-overlay/christmas` (`Christmas at Dusk`) overlay package, React component, and demo integration.

### Changed
- Demo UI/UX refinements (ZYK-18), lockfile sync for v1.1.0 workspaces, hardened GitHub Actions workflows, and restored "Star on GitHub" header button label.

## [1.0.6] - 2026-10-28

### Changed
- Synchronized v1.0.6 release across all workspace packages and published workspaces individually to prevent cascade aborts.

## [1.0.5] - 2026-10-28

### Added
- Decoupled `@event-overlay/core` headless engine, accessibility controls (`aria-live`, launcher badge, reduced motion), and dynamic CDN version URLs.
