/**
 * Unit & integration tests for Christmas at Dusk (@event-overlay/christmas)
 */
import assert from 'node:assert';
import { pathToFileURL } from 'node:url';
import path from 'node:path';

const ROOT_DIR = process.cwd();

console.log('🎄 Running Christmas at Dusk Unit & Integration Tests...\n');

// Minimal mock canvas context
function createMockCtx() {
    return {
        setTransform: () => {},
        scale: () => {},
        clearRect: () => {},
        save: () => {},
        restore: () => {},
        translate: () => {},
        rotate: () => {},
        beginPath: () => {},
        closePath: () => {},
        moveTo: () => {},
        lineTo: () => {},
        quadraticCurveTo: () => {},
        arc: () => {},
        ellipse: () => {},
        fill: () => {},
        stroke: () => {},
        fillRect: () => {},
        drawImage: () => {},
        createLinearGradient: () => ({ addColorStop: () => {} }),
        createRadialGradient: () => ({ addColorStop: () => {} })
    };
}

// Lightweight DOM mock for EventOverlayEngine
class MockElement {
    constructor(tagName) {
        this.tagName = tagName.toUpperCase();
        this.id = '';
        this.attributes = {};
        this.style = {};
        this.children = [];
        this.parentNode = null;
        this._html = '';
        this._listeners = {};
    }
    get innerHTML() { return this._html; }
    set innerHTML(val) { this._html = val; if (val === '') this.children = []; }
    setAttribute(k, v) { this.attributes[k] = String(v); }
    getAttribute(k) { return this.attributes[k]; }
    appendChild(child) { child.parentNode = this; this.children.push(child); return child; }
    removeChild(child) {
        const idx = this.children.indexOf(child);
        if (idx !== -1) { this.children.splice(idx, 1); child.parentNode = null; }
        return child;
    }
    addEventListener(event, fn) {
        this._listeners[event] = this._listeners[event] || [];
        this._listeners[event].push(fn);
    }
    removeEventListener(event, fn) {
        if (!this._listeners[event]) return;
        this._listeners[event] = this._listeners[event].filter(l => l !== fn);
    }
    getContext() { return createMockCtx(); }
}

const mockBody = new MockElement('BODY');
global.window = {
    innerWidth: 1280,
    innerHeight: 720,
    devicePixelRatio: 1,
    addEventListener: () => {},
    removeEventListener: () => {},
    matchMedia: () => ({ matches: false })
};
global.document = {
    body: mockBody,
    createElement: (tag) => new MockElement(tag),
    addEventListener: () => {},
    removeEventListener: () => {},
    hidden: false
};
global.requestAnimationFrame = () => 1;
global.cancelAnimationFrame = () => {};
global.performance = { now: () => 0 };

const { EventOverlayEngine, registerEvent, getRegisteredEvent } = await import('../src/core/engine.js');
const { ChristmasEvent, CHRISTMAS_COLORS } = await import('../src/events/christmas.js');
registerEvent(ChristmasEvent);

// 1. Engine contract: passes eventOptions to ChristmasEvent.init + icon check
{
    const engine = new EventOverlayEngine({
        event: 'christmas',
        showControls: false,
        persistPreference: false,
        eventOptions: {
            snowCount: 42,
            snowSpeed: 0,
            wind: -0.5,
            enableLights: false,
            enableTree: false,
            enableBursts: false
        }
    });
    assert.strictEqual(engine._getEventIcon(), '🎄', 'Engine icon for christmas should be 🎄');
    engine.start();
    assert.strictEqual(getRegisteredEvent('christmas'), ChristmasEvent, 'ChristmasEvent should be registered');
    assert.strictEqual(ChristmasEvent._options.snowCount, 42, 'Engine must pass snowCount via eventOptions');
    assert.strictEqual(ChristmasEvent._options.snowSpeed, 0, 'Engine must pass explicit 0 snowSpeed');
    assert.strictEqual(ChristmasEvent._options.wind, -0.5, 'Engine must pass wind');
    assert.strictEqual(ChristmasEvent._options.enableLights, false, 'Engine must preserve explicit false enableLights');
    assert.strictEqual(ChristmasEvent._options.enableTree, false, 'Engine must preserve explicit false enableTree');
    assert.strictEqual(ChristmasEvent._options.enableBursts, false, 'Engine must preserve explicit false enableBursts');
    assert.strictEqual(ChristmasEvent._lights.length, 0, 'Lights should be empty when disabled');
    assert.strictEqual(ChristmasEvent._treeBounds, null, 'Tree should be null when disabled');
    engine.stop();
    console.log('✅ PASS: Engine passes eventOptions to ChristmasEvent.init and maps icon 🎄');
}

// 2. Option validation: immutability, NaN/Infinity, clamping, RGB validation, explicit false/0
{
    const callerColors = [{ r: 300, g: -10, b: 120 }, { r: 'bad', g: 0, b: 0 }, null];
    const callerOpts = {
        enableSnow: false,
        snowCount: 999,
        snowSpeed: NaN,
        wind: Infinity,
        colors: callerColors
    };
    const snapshot = JSON.stringify(callerOpts);
    ChristmasEvent.init(createMockCtx(), 1280, 720, callerOpts);
    assert.strictEqual(JSON.stringify(callerOpts), snapshot, 'Caller options must never be mutated');
    assert.strictEqual(ChristmasEvent._options.enableSnow, false, 'Explicit false enableSnow preserved');
    assert.strictEqual(ChristmasEvent._options.snowCount, 240, 'snowCount clamped to 240 on desktop');
    assert.strictEqual(ChristmasEvent._options.snowSpeed, 1, 'NaN snowSpeed falls back to 1');
    assert.strictEqual(ChristmasEvent._options.wind, 0.25, 'Infinity wind falls back to 0.25');
    assert.strictEqual(ChristmasEvent._options.colors.length, 1, 'Invalid RGB entries filtered out');
    assert.deepStrictEqual(ChristmasEvent._options.colors[0], { r: 255, g: 0, b: 120 }, 'RGB channels clamped to 0..255');

    // All invalid colors fall back to CHRISTMAS_COLORS
    ChristmasEvent.init(createMockCtx(), 1280, 720, { colors: [{ r: NaN, g: 0, b: 0 }] });
    assert.strictEqual(ChristmasEvent._options.colors.length, CHRISTMAS_COLORS.length, 'Invalid color array falls back to CHRISTMAS_COLORS');

    // Explicit 0 snowCount & wind
    ChristmasEvent.init(createMockCtx(), 1280, 720, { snowCount: 0, wind: 0, snowSpeed: 0 });
    assert.strictEqual(ChristmasEvent._options.snowCount, 0, 'Explicit 0 snowCount preserved');
    assert.strictEqual(ChristmasEvent._options.wind, 0, 'Explicit 0 wind preserved');
    assert.strictEqual(ChristmasEvent._options.snowSpeed, 0, 'Explicit 0 snowSpeed preserved');
    assert.strictEqual(ChristmasEvent._snowflakes.length, 0, 'Zero snowflakes created when snowCount is 0');

    // Mobile cap of 60
    ChristmasEvent.init(createMockCtx(), 500, 800, { snowCount: 200 });
    assert.strictEqual(ChristmasEvent._snowflakes.length, 60, 'snowCount capped at 60 on mobile (<768px)');
    assert.ok(ChristmasEvent._treeBounds !== null, 'Tree renders at 500x800');

    // Tiny viewport hides tree
    ChristmasEvent.resize(400, 380);
    assert.strictEqual(ChristmasEvent._treeBounds, null, 'Tree hidden on tiny viewport (<480x420)');

    ChristmasEvent.destroy();
    console.log('✅ PASS: Option validation, immutability, clamping, mobile cap, and tiny viewport tree hiding');
}

// 3. snowSpeed === 0 freezes both snow and wind
{
    ChristmasEvent.init(createMockCtx(), 1280, 720, { snowCount: 20, snowSpeed: 0, wind: 1 });
    const before = ChristmasEvent._snowflakes.map(f => ({ x: f.x, y: f.y }));
    ChristmasEvent.update(1000, 16, 1280, 720);
    ChristmasEvent.update(1016, 16, 1280, 720);
    const after = ChristmasEvent._snowflakes.map(f => ({ x: f.x, y: f.y }));
    assert.deepStrictEqual(after, before, 'snowSpeed=0 must freeze both snow fall and wind drift');
    ChristmasEvent.destroy();
    console.log('✅ PASS: snowSpeed=0 freezes both snowfall and wind drift');
}

// 4. reducedMotion caps snow and disables bursts
{
    ChristmasEvent.init(createMockCtx(), 1280, 720, { snowCount: 150, reducedMotion: true, enableBursts: true });
    assert.ok(ChristmasEvent._snowflakes.length <= 24, 'reducedMotion must cap snowflakes');
    const emitted = ChristmasEvent.triggerBurst(400, 300);
    assert.strictEqual(emitted, 0, 'reducedMotion must disable sparkle bursts');
    ChristmasEvent.destroy();
    console.log('✅ PASS: reducedMotion caps snow and disables bursts');
}

// 5. triggerBurst bounded pool (12-28 per burst, max 100 simultaneous, cooldown)
{
    ChristmasEvent.init(createMockCtx(), 1280, 720, { enableBursts: true });
    const first = ChristmasEvent.triggerBurst(300, 200);
    assert.ok(first >= 12 && first <= 28, `First burst should emit 12-28 particles (got ${first})`);
    const immediate = ChristmasEvent.triggerBurst(310, 210);
    assert.strictEqual(immediate, 0, 'Cooldown must prevent immediate repeated bursts');

    // Advance time past cooldown repeatedly and assert hard cap of 100
    for (let i = 0; i < 10; i++) {
        ChristmasEvent.update(i * 200, 16, 1280, 720);
        // Push _timeSec past cooldown without expiring particles
        ChristmasEvent._timeSec += 0.15;
        ChristmasEvent.triggerBurst(400 + i * 10, 250);
        assert.ok(ChristmasEvent._burstParticles.length <= 100, 'Burst pool must never exceed 100 particles');
    }
    ChristmasEvent.draw(createMockCtx(), 1280, 720, 1000);
    ChristmasEvent.destroy();
    assert.strictEqual(ChristmasEvent._burstParticles.length, 0, 'destroy() clears burst pool');
    console.log('✅ PASS: triggerBurst enforces 12-28 count, cooldown, max 100 cap, and clean destroy()');
}

// 6. Dedicated package exports (@event-overlay/christmas & /react)
{
    const pkgUrl = pathToFileURL(path.join(ROOT_DIR, 'packages/christmas/dist/index.js')).href;
    const pkg = await import(pkgUrl);
    assert.strictEqual(typeof pkg.start, 'function', '@event-overlay/christmas exports start()');
    assert.strictEqual(typeof pkg.stop, 'function', '@event-overlay/christmas exports stop()');
    assert.strictEqual(typeof pkg.dismiss, 'function', '@event-overlay/christmas exports dismiss()');
    assert.strictEqual(typeof pkg.undismiss, 'function', '@event-overlay/christmas exports undismiss()');
    assert.ok(pkg.ChristmasEvent, '@event-overlay/christmas exports ChristmasEvent');
    assert.ok(Array.isArray(pkg.CHRISTMAS_COLORS) && pkg.CHRISTMAS_COLORS.length >= 4, '@event-overlay/christmas exports CHRISTMAS_COLORS');

    const reactUrl = pathToFileURL(path.join(ROOT_DIR, 'packages/christmas/dist/react.js')).href;
    const reactPkg = await import(reactUrl);
    assert.strictEqual(typeof reactPkg.ChristmasOverlay, 'function', '@event-overlay/christmas/react exports ChristmasOverlay');
    console.log('✅ PASS: @event-overlay/christmas and /react exports verified');
}

console.log('\n🎉 ALL CHRISTMAS AT DUSK TESTS PASSED!');
