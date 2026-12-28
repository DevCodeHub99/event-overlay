<h1 align="center">@event-overlay</h1>

<p align="center">
  <strong>Zero-dependency seasonal Canvas 2D celebration overlays for React, Next.js, and vanilla JavaScript.</strong>
</p>

<p align="center">
  <a href="https://devcodehub99.github.io/event-overlay/">Live Demo</a> &middot;
  <a href="docs/architecture.md">Architecture</a> &middot;
  <a href="docs/development.md">Development</a> &middot;
  <a href="docs/release-and-rollback.md">Release &amp; Rollback</a>
</p>

<p align="center">
  <a href="https://github.com/DevCodeHub99/event-overlay/releases/tag/v1.1.0"><img src="https://img.shields.io/badge/release-v1.1.0-00bfff?style=flat-square" alt="GitHub Release v1.1.0" /></a>
  <a href="https://www.npmjs.com/package/@event-overlay/core"><img src="https://img.shields.io/npm/v/@event-overlay/core.svg?style=flat-square&color=38bdf8&label=@event-overlay/core" alt="npm core version" /></a>
  <img src="https://img.shields.io/badge/dependencies-0-brightgreen?style=flat-square" alt="Zero Dependencies" />
  <img src="https://img.shields.io/badge/node-%3E%3D18-339933?style=flat-square" alt="Node 18+" />
  <img src="https://img.shields.io/badge/typescript-ready-3178c6?style=flat-square" alt="TypeScript Ready" />
  <img src="https://img.shields.io/badge/license-MIT-ffdf00?style=flat-square" alt="MIT License" />
  <a href="https://github.com/sponsors/DevCodeHub99"><img src="https://img.shields.io/badge/sponsor-GitHub%20Sponsors-ea4aaa?style=flat-square&logo=githubsponsors" alt="Sponsor" /></a>
</p>

---

## Highlights

- **Zero Runtime Dependencies**: Self-contained ESM, CJS, UMD, and React (`>=16.8.0` optional peer) bundles across all 21 workspace packages.
- **Non-Intrusive Canvas**: Renders with `pointer-events: none` and `aria-hidden="true"` so page clicks, forms, and links are never blocked.
- **Built-in User Controls & Reduced Motion**:
  - Floating pause/resume & dismiss pill (`✕`) collapsing to an unobtrusive launcher badge, plus <kbd>Esc</kbd> keyboard shortcut and `aria-live="polite"` status announcements.
  - Detects `prefers-reduced-motion: reduce` and scales down particle counts/bursts across all 20 overlays.
  - Pauses automatically when the browser tab is hidden via the Page Visibility API.
  - Responsive mobile viewport caps (`< 768px` / `< 600px`) and guarded against non-finite/SSR inputs.
- **Interactive Demo Studio**: Try every overlay and copy generated integration snippets at https://devcodehub99.github.io/event-overlay/.

---

## Packages

### Core & Flagship Packages (Published on npm `v1.1.0`)

| Package | Install | Highlights |
| :--- | :--- | :--- |
| `@event-overlay/core` | `npm i @event-overlay/core` | Headless engine with ticker loop, controls, and custom event registry. |
| `@event-overlay/christmas` | `npm i @event-overlay/christmas` | Snowfall crystals, curved string lights, pine tree & sparkle bursts. |
| `@event-overlay/diwali` | `npm i @event-overlay/diwali` | Fireworks, clay diyas, anar fountains, chakris, sky lanterns & sparkler cursor. |
| `@event-overlay/holi` | `npm i @event-overlay/holi` | Water balloons, sweeping pichkaari streams, gulal splashes & ambient color. |
| `@event-overlay/independence-day` | `npm i @event-overlay/independence-day` | Tricolor silk waves, waving flags, kites, fighter jet airshows & flower petals. |

### Additional Seasonal Overlays (Opt-In Workspaces — Next Minor Release)

All 16 additional overlays from `#15` are built into the unified bundle (`@event-overlay/core`) and standalone workspaces (`packages/*`):

| Festival | Package / Export | Icon | Visual |
| :--- | :--- | :---: | :--- |
| Halloween | `@event-overlay/halloween` | 🎃 | Pumpkins and flying bats ([guide](packages/halloween/README.md)) |
| New Year's Eve | `@event-overlay/new-years-eve` | 🕛 | Clock face and confetti ([guide](packages/new-years-eve/README.md)) |
| Lunar New Year | `@event-overlay/lunar-new-year` | 🏮 | Glowing lanterns and red envelopes ([guide](packages/lunar-new-year/README.md)) |
| Eid al-Fitr | `@event-overlay/eid-al-fitr` | 🌙 | Crescent moon and twinkling stars ([guide](packages/eid-al-fitr/README.md)) |
| Valentine's Day | `@event-overlay/valentines-day` | ❤️ | Floating hearts ([guide](packages/valentines-day/README.md)) |
| Easter | `@event-overlay/easter` | 🥚 | Painted eggs ([guide](packages/easter/README.md)) |
| Carnival | `@event-overlay/carnival` | 🎭 | Masks and streamers ([guide](packages/carnival/README.md)) |
| Makar Sankranti | `@event-overlay/makar-sankranti` | 🪁 | Colourful kites ([guide](packages/makar-sankranti/README.md)) |
| Navratri | `@event-overlay/navratri` | 🪘 | Dandiya sticks and mandala patterns ([guide](packages/navratri/README.md)) |
| Durga Puja | `@event-overlay/durga-puja` | 🌺 | Dhak drums and flower petals ([guide](packages/durga-puja/README.md)) |
| Dussehra | `@event-overlay/dussehra` | 🏹 | Bow motif and golden spark trails ([guide](packages/dussehra/README.md)) |
| Ganesh Chaturthi | `@event-overlay/ganesh-chaturthi` | 🌼 | Modaks and marigold flowers ([guide](packages/ganesh-chaturthi/README.md)) |
| Krishna Janmashtami | `@event-overlay/krishna-janmashtami` | 🦚 | Flute and peacock feathers ([guide](packages/krishna-janmashtami/README.md)) |
| Onam | `@event-overlay/onam` | 🌸 | Rotating floral pookalam ([guide](packages/onam/README.md)) |
| Lohri | `@event-overlay/lohri` | 🔥 | Bonfire and rising sparks ([guide](packages/lohri/README.md)) |
| Pongal | `@event-overlay/pongal` | 🍯 | Decorated pot and sugarcane ([guide](packages/pongal/README.md)) |

---

## Quick Start

### 1. React & Next.js (Client Component)

```tsx
'use client';

import { DiwaliOverlay } from '@event-overlay/diwali/react';

export default function FestivePage() {
  return (
    <main>
      <h1>Happy Diwali</h1>
      <DiwaliOverlay
        showControls={true}
        controlPosition="bottom-right"
        persistPreference={true}
        respectReducedMotion={true}
      />
    </main>
  );
}
```

> **Next.js SSR tip:** Use `dynamic(() => import('@event-overlay/diwali/react').then((m) => m.DiwaliOverlay), { ssr: false })` if your bundler forbids top-level client imports. All event modules also guard `window`/`document` during import and initialization.

### 2. Vanilla JavaScript / TypeScript

```js
import { start, pause, resume, togglePause, dismiss, undismiss, stop } from '@event-overlay/diwali';

start({
  showControls: true,
  controlPosition: 'bottom-right',
  persistPreference: true,
  respectReducedMotion: true
});

pause();
resume();
togglePause();
dismiss();
undismiss();
stop();
```

### 3. Drop-in Browser CDN Script

```html
<script src="https://cdn.jsdelivr.net/npm/@event-overlay/christmas@1.1.0/dist/index.umd.js" data-autostart></script>
```

---

## Configuration Reference

### Common Options (All Packages)

| Property | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `showControls` | `boolean` | `true` | Show floating pause/resume and dismiss control pill. |
| `controlPosition` | `string` | `'bottom-right'` | `'bottom-right'`, `'bottom-left'`, `'top-right'`, or `'top-left'`. |
| `persistPreference` | `boolean` | `true` | Save pause/dismiss state in `sessionStorage`. |
| `respectReducedMotion` | `boolean` | `true` | Respect `prefers-reduced-motion: reduce`. |
| `opacity` | `number` | `0.95` | Master canvas opacity (`0.0`–`1.0`). |
| `zIndex` | `number` | `99999` | CSS `z-index` applied to the canvas overlay. |
| `duration` | `number` | `0` | Auto-stop timer in ms (`0` runs continuously). |
| `container` | `string` | `'body'` | Selector for mounting container. |
| `onToggle` | `Function` | `undefined` | Callback on pause/resume: `(isPaused: boolean) => void`. |
| `onDismiss` | `Function` | `undefined` | Callback on dismiss: `() => void`. |

### Flagship Event Options

- **Christmas (`@event-overlay/christmas`):** `enableSnow` (`true`), `snowCount` (`90`, `0..240`, mobile cap `60`), `snowSpeed` (`1`, `0..3`), `wind` (`0.25`, `-1..1`), `enableLights` (`true`), `enableTree` (`true`), `enableBursts` (`true`), `colors`.
- **Diwali (`@event-overlay/diwali`):** `enableFireworks` (`true`), `enableDiyas` (`true`), `enableFountains` (`true`), `enableSpinners` (`true`), `enableLanterns` (`true`), `sparklerCursor` (`true`), `colors`.
- **Holi (`@event-overlay/holi`):** `maxBalloons` (`15`, clamped `0..30`, mobile cap `7`), `maxPichkaaris` (`4`, clamped `0..10`, mobile cap `2`), `showAmbient` (`true`), `colors`.
- **Independence Day (`@event-overlay/independence-day`):** `showWave` (`true`), `waveOpacity` (`0.65`, `0..1`), `maxFlags` (`3`), `maxKites` (`6`), `maxJets` (`2`), `maxFireworks` (`3`), `maxPetals` (`35`), `showGlow` (`true`).

---

## Documentation

- [Architecture Overview](docs/architecture.md)
- [Development & Testing Guide](docs/development.md)
- [Release & Rollback Guide](docs/release-and-rollback.md)
- [Contributing Guidelines](CONTRIBUTING.md)
- [Security Policy](SECURITY.md)
- [Changelog](CHANGELOG.md)
- [Agent Operating Standard](AGENTS.md)

## License

MIT © [Vikas](https://github.com/DevCodeHub99)
