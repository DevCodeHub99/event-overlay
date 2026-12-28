# Changelog

All notable changes to this project are documented here. Format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and [Semantic Versioning](https://semver.org/).

## [Unreleased]

## [1.2.0] - 2026-12-28

### Added
- 16 new opt-in festival overlays for Issue #15 (`halloween`, `new-years-eve`, `lunar-new-year`, `eid-al-fitr`, `valentines-day`, `easter`, `carnival`, `makar-sankranti`, `navratri`, `durga-puja`, `dussehra`, `ganesh-chaturthi`, `krishna-janmashtami`, `onam`, `lohri`, `pongal`) with standalone packages, React wrappers, types, docs, and demo integration.
- Focused Playwright Chromium E2E suite (`test/e2e/demo.spec.mjs`) covering all 20 overlays, desktop/mobile viewports, keyboard navigation, and reduced motion.
- Boundary, impossible-input, and deterministic seeded property test suite (`test/boundary-and-property-test.js`) across all 20 events.
- Legacy overlay modernization test suite (`test/legacy-overlays-test.js`) verifying `reducedMotion`, mobile caps, option validation, and burst cooldown on `independence-day`, `holi`, and `diwali`.
- Dynamic workspace package validation script (`scripts/validate-packages.mjs`) with isolated tarball consumer testing (`--consumer`).
- Bundle size budget guard (`scripts/check-bundle-size.mjs`) with GitHub Step Summary reporting.
- Static secret pattern scanner (`scripts/check-secrets.mjs`).
- PR demo preview artifact workflow (`.github/workflows/pr-preview.yml`) with zero secret exposure.
- Repository governance files: `AGENTS.md`, `CONTRIBUTING.md`, `SECURITY.md`, `.github/CODEOWNERS`, PR and issue templates, and `docs/`.

### Fixed
- Modernized `independence-day`, `holi`, and `diwali` with `reducedMotion`, mobile viewport caps, option clamping/RGB validation, `triggerBurst` cooldown (`_lastBurstTime = -Infinity`), and dual-signature `DiwaliEvent.init` support.
- Wrapped desktop `.selector-group` in `index.html` so all 20 overlays stay visible and unclipped on desktop viewports.
- Guarded all 16 new overlays against `NaN`/negative/`Infinity` `delta` and non-positive viewports.
- Added SSR `document`/`window` and `getContext('2d')` null guards in `independence-day.js` and `holi.js`.
- Fixed `SIGPIPE` false failure in Pages post-deployment smoke test (`.github/workflows/static.yml`) and `DEP0190` deprecation warning in `scripts/validate-packages.mjs`.
- Prevented prerelease tags from publishing under `dist-tag: latest` in `.github/workflows/publish.yml`.

### Removed
- Dead internal helpers (`stepParticle`, `lerp`, `hexToRgb`, `rgbToString`) from `src/core/utils.js`, unused `src/react.jsx` shim, and stale `.npmignore`.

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
