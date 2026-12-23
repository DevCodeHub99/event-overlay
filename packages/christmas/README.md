<p align="center">
  <span style="font-size: 72px;">🎄</span>
</p>

<h1 align="center">@event-overlay/christmas</h1>

<p align="center">
  <strong>Atmospheric Christmas at Dusk celebration overlay for React, Next.js, Vue, and Vanilla JS. Multilayer snowfall, curved string lights, procedural tree, and golden sparkle bursts.</strong>
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@event-overlay/christmas"><img src="https://img.shields.io/npm/v/@event-overlay/christmas.svg?style=flat-square&color=2e8b57" alt="npm version" /></a>
  <img src="https://img.shields.io/badge/dependencies-0-brightgreen?style=flat-square" alt="Zero Dependencies" />
  <img src="https://img.shields.io/badge/framework-agnostic-9400d3?style=flat-square" alt="Framework Agnostic" />
  <img src="https://img.shields.io/badge/typescript-ready-3178c6?style=flat-square" alt="TypeScript" />
  <img src="https://img.shields.io/badge/license-MIT-ffdf00?style=flat-square" alt="MIT License" />
</p>

---

## 🎄 Overview

Bring **Christmas at Dusk** to any website or web app with zero runtime dependencies. Transparent Canvas 2D overlay with built-in WCAG controls and reduced-motion support.

- ❄️ **Multilayer Snowfall**: 3 depth layers with cached 6-sided snow crystals in the foreground and frame-independent wind physics.
- 💡 **Upper String Lights**: Curved quadratic Bézier cable with sockets, cached glow sprites, and gentle independent twinkle.
- 🌲 **Procedural Christmas Tree**: Cached static pine geometry, snow caps, ornaments, golden star topper, and dynamic fairy lights (responsive/hidden on tiny viewports).
- ✨ **Golden Sparkle Bursts**: Bounded particle pool via `triggerBurst(x, y)` with short cooldown.

---

## 📦 Installation

```bash
npm install @event-overlay/christmas
```

---

## 🚀 Quick Start

### React & Next.js

```tsx
import { ChristmasOverlay } from '@event-overlay/christmas/react';

export default function App() {
  return (
    <main>
      <ChristmasOverlay
        enableSnow={true}
        snowCount={90}
        snowSpeed={1}
        wind={0.25}
        enableLights={true}
        enableTree={true}
        enableBursts={true}
      />
      <h1>Merry Christmas! 🎄✨</h1>
    </main>
  );
}
```

### Vanilla JavaScript

```javascript
import { start, stop } from '@event-overlay/christmas';

const overlay = start({
  snowCount: 90,
  snowSpeed: 1,
  wind: 0.25,
  enableLights: true,
  enableTree: true,
  enableBursts: true
});
```

### HTML CDN

```html
<script src="https://cdn.jsdelivr.net/npm/@event-overlay/christmas@1.1.0/dist/index.umd.js" data-autostart></script>
```

---

## ⚙️ Options

| Prop / Option | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `enableSnow` | `boolean` | `true` | Enable multilayer snowfall. |
| `snowCount` | `number` | `90` | Snowflake count (`0..240`, capped at `60` on mobile). |
| `snowSpeed` | `number` | `1` | Fall & wind speed multiplier (`0..3`; `0` freezes snow and wind). |
| `wind` | `number` | `0.25` | Horizontal wind drift (`-1..1`). |
| `enableLights` | `boolean` | `true` | Enable upper curved string lights. |
| `enableTree` | `boolean` | `true` | Enable bottom-left procedural Christmas tree. |
| `enableBursts` | `boolean` | `true` | Enable golden sparkle bursts via `triggerBurst(x, y)`. |
| `colors` | `ColorRGB[]` | `CHRISTMAS_COLORS` | Custom RGB palette for lights, ornaments, and sparkles. |

---

## 📄 License

MIT © [Vikas](https://github.com/DevCodeHub99)
