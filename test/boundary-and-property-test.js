/**
 * Targeted boundary, impossible-input, and reproducible seeded property tests
 * across ALL registered @event-overlay/* event modules (20 events).
 *
 * Uses a fixed-seed Mulberry32 PRNG for deterministic randomized stress runs.
 * Zero external dependencies.
 */
import assert from 'node:assert/strict';
import * as core from '../dist/event-overlay.js';

const SEED = 0x5eed1234;

function mulberry32(seed) {
    let a = seed >>> 0;
    return () => {
        a |= 0;
        a = (a + 0x6d2b79f5) | 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

function createStrictMockCtx(label, issues) {
    const gradient = { addColorStop: () => {} };
    const numericOps = new Set([
        'arc', 'ellipse', 'moveTo', 'lineTo', 'quadraticCurveTo', 'bezierCurveTo',
        'fillRect', 'strokeRect', 'clearRect', 'translate', 'scale', 'rotate', 'rect'
    ]);
    return new Proxy({}, {
        get(_, key) {
            if (key === 'createLinearGradient' || key === 'createRadialGradient') {
                return () => gradient;
            }
            if (key === 'measureText') {
                return () => ({ width: 0 });
            }
            return (...args) => {
                if (numericOps.has(key)) {
                    for (let i = 0; i < args.length; i++) {
                        if (typeof args[i] === 'number' && !Number.isFinite(args[i])) {
                            issues.push(`${label}: non-finite arg[${i}]=${args[i]} in ctx.${String(key)}(${args.join(', ')})`);
                        }
                    }
                }
            };
        },
        set(_, key, value) {
            if (key === 'globalAlpha' && typeof value === 'number' && !Number.isFinite(value)) {
                issues.push(`${label}: non-finite globalAlpha=${value}`);
            }
            return true;
        }
    });
}

// Minimal window/document/performance stubs for legacy events that touch globals
if (typeof globalThis.window === 'undefined') {
    globalThis.window = {
        innerWidth: 1280,
        innerHeight: 720,
        devicePixelRatio: 1,
        addEventListener: () => {},
        removeEventListener: () => {},
        matchMedia: () => ({ matches: false })
    };
}
if (typeof globalThis.document === 'undefined') {
    globalThis.document = {
        body: { appendChild: () => {}, removeChild: () => {} },
        createElement: () => ({ style: {}, setAttribute: () => {}, appendChild: () => {}, removeChild: () => {}, getContext: () => null }),
        addEventListener: () => {},
        removeEventListener: () => {},
        hidden: false
    };
}

const eventIds = core.getRegisteredEventIds();
assert.ok(eventIds.length >= 20, `Expected at least 20 registered events, got ${eventIds.length}`);

const rng = mulberry32(SEED);
const issues = [];

const IMPOSSIBLE_VIEWPORTS = [
    [0, 0],
    [1, 1],
    [-100, -50],
    [320, 240],
    [768, 1024],
    [3840, 2160]
];

const IMPOSSIBLE_TIMINGS = [
    [0, 0],
    [NaN, NaN],
    [-1000, -50],
    [1e9, 1e6]
];

const IMPOSSIBLE_OPTIONS = [
    undefined,
    null,
    {},
    { reducedMotion: true, opacity: NaN, snowSpeed: NaN, wind: Infinity, count: -50, colors: [] }
];

for (const id of eventIds) {
    const evt = core.getRegisteredEvent(id);
    assert.ok(evt, `Registered event '${id}' must resolve`);

    // 1. Impossible viewports & options
    for (const [w, h] of IMPOSSIBLE_VIEWPORTS) {
        for (const opts of IMPOSSIBLE_OPTIONS) {
            const label = `[${id}] vp=${w}x${h}`;
            const ctx = createStrictMockCtx(label, issues);
            const snapshot = opts && typeof opts === 'object' ? JSON.stringify(opts) : null;
            try {
                evt.init(ctx, w, h, opts);
                if (snapshot !== null) {
                    assert.equal(JSON.stringify(opts), snapshot, `${label}: init mutated caller options`);
                }
                for (const [time, delta] of IMPOSSIBLE_TIMINGS) {
                    evt.update(time, delta, w, h);
                    evt.draw(ctx, w, h, time);
                }
                if (typeof evt.resize === 'function') {
                    evt.resize(w, h);
                    evt.draw(ctx, w, h, 16);
                }
                evt.destroy();
            } catch (err) {
                issues.push(`${label}: threw ${err.name}: ${err.message}`);
            }
        }
    }

    // 2. Reproducible seeded randomized stress sequence (40 steps per event)
    const randCtx = createStrictMockCtx(`[${id}] seeded`, issues);
    try {
        evt.init(randCtx, 1280, 720, { reducedMotion: rng() < 0.3 });
        let t = 0;
        for (let step = 0; step < 40; step++) {
            const dt = rng() * 120;
            t += dt;
            const w = Math.floor(rng() * 1920);
            const h = Math.floor(rng() * 1080);
            if (step % 13 === 0 && typeof evt.resize === 'function') {
                evt.resize(w, h);
            }
            evt.update(t, dt, w, h);
            evt.draw(randCtx, w, h, t);
        }
        evt.destroy();
    } catch (err) {
        issues.push(`[${id}] seeded: threw ${err.name}: ${err.message}`);
    }
}

if (issues.length > 0) {
    const unique = [...new Set(issues)];
    console.error(`Found ${issues.length} issue(s) (${unique.length} unique):\n`);
    for (const msg of unique.slice(0, 40)) {
        console.error(`  FAIL: ${msg}`);
    }
    if (unique.length > 40) {
        console.error(`  ... and ${unique.length - 40} more unique issue(s).`);
    }
    process.exit(1);
}

console.log(`PASS: All ${eventIds.length} events survived impossible viewports, NaN/Infinity/negative timings, option immutability, and 40 seeded random steps (seed=0x${SEED.toString(16)}).`);
