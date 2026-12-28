# Release & Rollback Guide

## Versioning Strategy (Changesets Evaluation)

Because `build.js` keeps all `@event-overlay/*` packages synchronized to the root `package.json` version and the repo has zero runtime dependencies, **Changesets is not adopted at this time**. It would add extra tooling and maintenance overhead without solving a current bottleneck. Re-evaluate only if packages begin versioning independently.

## npm Release Lifecycle

1. Ensure `main` is green (`ci.yml` and `static.yml` passing).
2. Update `version` in `package.json`, run `npm run build`, update `CHANGELOG.md`, and merge via PR.
3. Create and push a SemVer tag on the merged `main` commit:
   - Stable release: `v1.2.0` (publishes with dist-tag `latest`)
   - Prerelease: `v1.2.0-next.1` (publishes with dist-tag `next`)
4. Publish a GitHub Release for that tag (or run `.github/workflows/publish.yml` via `workflow_dispatch` with `dry_run: true` first to validate).
5. The release workflow:
   - validates the SemVer tag format and matches it against root and workspace `package.json` versions,
   - runs `npm ci`, `npm run build`, `npm run typecheck`, `npm test`, and `node scripts/validate-packages.mjs --consumer`,
   - requires the `npm-release` GitHub Environment gate before publishing,
   - dynamically discovers `packages/*`, skips already-published `name@version` packages (safe for partial-failure retries),
   - publishes with OIDC Trusted Publishing (`--provenance`), and
   - verifies each published version with `npm view`.

## Partial Publication Failure Retry

If one workspace fails mid-release, fix the issue and re-run `.github/workflows/publish.yml` via `workflow_dispatch` with the same `tag`, `dist_tag`, and `dry_run: false`. Already-published packages are skipped automatically.

## GitHub Pages Rollback

Production URL: https://devcodehub99.github.io/event-overlay/

1. **Fast rollback (revert commit):** Create a PR reverting the faulty commit on `main`. Merging triggers `.github/workflows/static.yml` to rebuild, validate, deploy, and smoke-test the previous known-good state.
2. **Manual redeploy:** Trigger `.github/workflows/static.yml` via `workflow_dispatch` on `main` (or re-run the last passing `Deploy Demo to GitHub Pages` workflow run in GitHub Actions).
