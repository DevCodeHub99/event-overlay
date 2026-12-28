/**
 * Verification tests for all 15 additional Issue #15 festival overlays.
 * Tests registration, icon mapping, init/update/draw across desktop & mobile,
 * reducedMotion stability, safe destroy(), and standalone ESM/CJS/React exports.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import * as coreBundle from '../dist/event-overlay.js';

const require = createRequire(import.meta.url);
const ROOT = process.cwd();

const FESTIVALS = [
    ['new-years-eve', 'NewYearsEveEvent', 'NewYearsEveOverlay', '🕛'],
    ['lunar-new-year', 'LunarNewYearEvent', 'LunarNewYearOverlay', '🏮'],
    ['eid-al-fitr', 'EidAlFitrEvent', 'EidAlFitrOverlay', '🌙'],
    ['valentines-day', 'ValentinesDayEvent', 'ValentinesDayOverlay', '❤️'],
    ['easter', 'EasterEvent', 'EasterOverlay', '🥚'],
    ['carnival', 'CarnivalEvent', 'CarnivalOverlay', '🎭'],
    ['makar-sankranti', 'MakarSankrantiEvent', 'MakarSankrantiOverlay', '🪁'],
    ['navratri', 'NavratriEvent', 'NavratriOverlay', '🪘'],
    ['durga-puja', 'DurgaPujaEvent', 'DurgaPujaOverlay', '🌺'],
    ['dussehra', 'DussehraEvent', 'DussehraOverlay', '🏹'],
    ['ganesh-chaturthi', 'GaneshChaturthiEvent', 'GaneshChaturthiOverlay', '🌼'],
    ['krishna-janmashtami', 'KrishnaJanmashtamiEvent', 'KrishnaJanmashtamiOverlay', '🦚'],
    ['onam', 'OnamEvent', 'OnamOverlay', '🌸'],
    ['lohri', 'LohriEvent', 'LohriOverlay', '🔥'],
    ['pongal', 'PongalEvent', 'PongalOverlay', '🍯']
];

const registeredIds = coreBundle.getRegisteredEventIds();
const seenIds = new Set(registeredIds);
assert.equal(seenIds.size, registeredIds.length, 'Registered event IDs must be unique');

function createRecordingCtx() {
    const calls = [];
    const ctx = new Proxy({}, {
        get(_, key) {
            if (typeof key === 'string' && key.endsWith('Style')) return undefined;
            return (...args) => calls.push([key, ...args]);
        },
        set(_, key, value) {
            calls.push(['set', key, value]);
            return true;
        }
    });
    return { ctx, calls };
}

for (const [id, eventName, componentName, icon] of FESTIVALS) {
    assert.ok(registeredIds.includes(id), `Unified core registers '${id}'`);
    const evt = coreBundle[eventName];
    assert.ok(evt, `Unified core exports ${eventName}`);
    assert.equal(evt.id, id, `${eventName}.id matches '${id}'`);

    const engine = new coreBundle.EventOverlayEngine({ event: id, showControls: false, persistPreference: false });
    assert.equal(engine._getEventIcon(), icon, `Engine maps launcher icon ${icon} for '${id}'`);

    for (const width of [375, 1440]) {
        const { ctx, calls } = createRecordingCtx();
        evt.init(ctx, width, 800, { reducedMotion: true });
        evt.update(16, 16, width, 800);
        evt.draw(ctx, width, 800);
        const frame1 = JSON.stringify(calls);
        assert.ok(calls.length > 0, `'${id}' renders at width ${width}`);

        calls.length = 0;
        evt.update(32, 16, width, 800);
        evt.draw(ctx, width, 800);
        const frame2 = JSON.stringify(calls);
        assert.equal(frame2, frame1, `'${id}' respects reducedMotion at width ${width}`);

        evt.destroy();
        // Safe draw/update after destroy
        evt.update(48, 16, width, 800);
        evt.draw(ctx, width, 800);
    }

    // Verify standalone ESM, CJS, React, and package.json
    const pkgDir = path.join(ROOT, 'packages', id);
    assert.ok(fs.existsSync(path.join(pkgDir, 'package.json')), `packages/${id}/package.json exists`);
    assert.ok(fs.existsSync(path.join(pkgDir, 'README.md')), `packages/${id}/README.md exists`);

    const esm = await import(pathToFileURL(path.join(pkgDir, 'dist', 'index.js')).href);
    assert.equal(typeof esm.start, 'function', `@event-overlay/${id} ESM exports start()`);
    assert.equal(esm[eventName]?.id, id, `@event-overlay/${id} ESM exports ${eventName}`);

    const cjs = require(path.join(pkgDir, 'dist', 'index.cjs'));
    assert.equal(cjs[eventName]?.id, id, `@event-overlay/${id} CJS exports ${eventName}`);

    const reactMod = await import(pathToFileURL(path.join(pkgDir, 'dist', 'react.js')).href);
    assert.equal(typeof reactMod[componentName], 'function', `@event-overlay/${id}/react exports ${componentName}`);

    console.log(`PASS: ${id} (${icon})`);
}

console.log(`\nAll ${FESTIVALS.length} additional festival overlays PASSED!`);
