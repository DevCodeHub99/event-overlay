# Architecture

Event Overlay is a zero-dependency JavaScript/TypeScript monorepo that produces both a unified bundle and standalone per-festival npm packages.

## Source Layout

- `src/core/engine.js` — headless canvas engine managing RAF loop, DPR scaling, pause/resume, dismiss/launcher lifecycle, reduced motion, tab visibility, and `aria-live` status updates.
- `src/core/utils.js` — shared particle/math helpers.
- `src/core/types.d.ts` — shared TypeScript declarations.
- `src/events/` — self-contained festival modules (`christmas.js`, `diwali.js`, `holi.js`, `independence-day.js`).
- `src/react/` — optional React wrapper components (`react >=16.8.0` optional peer dependency).
- `index.html` — static demo studio deployed to GitHub Pages.

## Build & Distribution

`build.js` compiles sources with zero external build dependencies into:
- `dist/` — unified ESM/CJS/UMD/minified bundles and per-event bundles used by the demo site and root package exports.
- `packages/<workspace>/` — publishable npm workspaces discovered dynamically by CI and release workflows:
  - `@event-overlay/core`
  - `@event-overlay/christmas`
  - `@event-overlay/diwali`
  - `@event-overlay/holi`
  - `@event-overlay/independence-day`

## CI/CD Flow

```text
Feature Branch -> PR -> CI (Node 18/20/22 + Security + Tarball Consumer Test)
                     -> PR Preview Artifact (no secrets)
                     -> Review & Squash Merge to main
                     -> GitHub Pages Pipeline (build -> validate -> deploy -> HTTP smoke test)
```

npm releases run separately via `.github/workflows/publish.yml` from validated SemVer tags (`vX.Y.Z` or `vX.Y.Z-prerelease`).
