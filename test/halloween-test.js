import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { HalloweenEvent, getRegisteredEventIds } from '../dist/event-overlay.js';
import { registerEvent, getRegisteredEvent } from '@event-overlay/core';
import standalone from '@event-overlay/halloween';
import { HalloweenOverlay } from '@event-overlay/halloween/react';

assert.equal(typeof HalloweenOverlay, 'function');
assert.equal(createRequire(import.meta.url)('@event-overlay/halloween').HalloweenEvent.id, 'halloween');
assert.ok(getRegisteredEventIds().includes('halloween'));
registerEvent(standalone.HalloweenEvent);
assert.equal(getRegisteredEvent('halloween'), standalone.HalloweenEvent);

for (const width of [375, 1440]) {
    const calls = [];
    const ctx = new Proxy({}, { get: (_, key) => (...args) => calls.push([key, ...args]) });
    for (const reducedMotion of [true, false]) {
        HalloweenEvent.init(ctx, width, 800, { reducedMotion });
        function frame() {
            calls.length = 0;
            HalloweenEvent.update(16, 16, width, 800);
            HalloweenEvent.draw(ctx, width, 800);
            assert.equal(calls.filter(([op]) => op === 'stroke').length, width < 600 ? 3 : 7);
            assert.equal(calls.filter(([op]) => op === 'ellipse').length, 12);
            return JSON.stringify(calls);
        }
        assert.equal(frame() === frame(), reducedMotion);
        HalloweenEvent.destroy();
    }
}
