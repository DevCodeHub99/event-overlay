# Development Guide

## Prerequisites
- Node.js 18+ (CI validates Node 18.x, 20.x, and 22.x)
- npm (uses `package-lock.json` via `npm ci`)

## Local Verification Commands

```bash
npm ci
npm run build
npm run typecheck
npm test                     # unit, smoke, dismiss lifecycle, boundary & seeded property tests
npm run test:e2e             # Playwright Chromium E2E tests (all 20 overlays & layout checks)
npm run validate:packages    # dynamic workspace checks + npm pack --dry-run
npm run validate:consumer    # packs tarballs & tests isolated ESM/CJS/React imports
npm run check:bundle-size    # checks bundle size budgets
npm run check:secrets        # scans tracked files for secret patterns
```

Run the demo site locally:

```bash
npm run dev
```

## PR Preview Deployment Evaluation

| Option | Cost | Isolation | Cleanup | Verdict |
|---|---|---|---|---|
| **GitHub Actions Artifact (current)** | Free | Full (no deploy secrets) | Auto-expires (7 days) | Enabled now in `.github/workflows/pr-preview.yml` with zero external setup. |
| **Cloudflare Pages** | Free tier | Dedicated preview URL per PR | Automatic on PR close | **Recommended hosted option** when you want live click-through preview URLs without billing risk. |
| **Vercel Preview Deployments** | Free Hobby tier | Dedicated preview URL per PR | Automatic on PR close | Good alternative, though tighter commercial/team limits. |
| **Separate GitHub Pages repo** | Free | Shared origin, custom cleanup scripts | Manual workflow required | Not recommended (extra repo & maintenance overhead). |

### Enabling Cloudflare Pages PR Previews (optional, requires your authorization)
1. Connect `DevCodeHub99/event-overlay` in Cloudflare Pages (zero cost, no credit card required).
2. Configure build command: `npm ci && npm run build && mkdir -p _site && cp index.html _site/ && cp -r dist _site/dist`.
3. Configure output directory: `_site`.
4. Leave GitHub Pages (`https://devcodehub99.github.io/event-overlay/`) as the sole production site.
