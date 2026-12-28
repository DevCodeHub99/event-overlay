# Architecture

Event Overlay is a zero-dependency JavaScript/TypeScript monorepo that produces both a unified bundle and standalone per-festival npm packages.

## Source Layout

- `src/core/engine.js` — headless canvas engine managing RAF loop, DPR scaling, pause/resume, dismiss/launcher lifecycle, reduced motion, tab visibility, and `aria-live` status updates.
- `src/core/utils.js` — shared particle/math helpers.
- `src/core/types.d.ts` — shared TypeScript declarations.
- `src/events/` — 20 self-contained festival overlay modules (including `christmas.js`, `diwali.js`, `holi.js`, `independence-day.js`, `halloween.js`, and 15 Issue #15 overlays).
- `src/react/` — optional React wrapper components (`react >=16.8.0` optional peer dependency).
- `index.html` — static demo studio deployed to GitHub Pages.

## Build & Distribution

`build.js` compiles sources with zero external build dependencies into:
- `dist/` — unified ESM/CJS/UMD/minified bundles and per-event bundles used by the demo site and root package exports.
- `packages/<workspace>/` — 21 publishable npm workspaces (`@event-overlay/core` plus 20 festival packages) discovered dynamically by CI and release workflows.

## CI/CD Flow

```text
Feature Branch -> PR -> CI (Node 18/20/22 + Security + Tarball Consumer Test + Playwright E2E)
                     -> PR Preview Artifact (no secrets)
                     -> Review & Squash Merge to main
                     -> GitHub Pages Pipeline (build -> validate -> deploy -> HTTP smoke test)
```

npm releases run separately via `.github/workflows/publish.yml` from validated SemVer tags (`vX.Y.Z` or `vX.Y.Z-prerelease`).
