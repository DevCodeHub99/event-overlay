/**
 * Unit tests verifying modern parity for Independence Day, Holi, and Diwali:
 * - reducedMotion caps/disables bursts
 * - mobile viewport caps (< 768px)
 * - option validation, clamping, RGB normalization, and immutability
 * - triggerBurst cooldown protection
 */
import assert from 'node:assert/strict';
import { IndependenceDayEvent } from '../src/events/independence-day.js';
import { HoliEvent, HOLI_COLORS } from '../src/events/holi.js';
import { DiwaliEvent, DIWALI_COLORS } from '../src/events/diwali.js';

const mockCtx = new Proxy({}, {
    get(_, k) {
        if (k === 'createLinearGradient' || k === 'createRadialGradient') return () => ({ addColorStop: () => {} });
        return () => {};
    },
    set() { return true; }
});

// 1. Independence Day
{
    const opts = { maxFlags: 99, maxKites: -5, maxPetals: NaN, waveOpacity: 5 };
    const snap = JSON.stringify(opts);
    IndependenceDayEvent.init(mockCtx, 1280, 720, opts);
    assert.equal(JSON.stringify(opts), snap, 'IndependenceDay must not mutate caller options');
    assert.equal(IndependenceDayEvent.maxFlags, 12, 'maxFlags clamped to 12');
    assert.equal(IndependenceDayEvent.maxKites, 0, 'maxKites clamped to 0');
    assert.equal(IndependenceDayEvent.maxPetals, 35, 'NaN maxPetals falls back to 35 on desktop');
    assert.equal(IndependenceDayEvent.waveOpacity, 1, 'waveOpacity clamped to 1');
    assert.equal(IndependenceDayEvent.triggerBurst(400, 300), 1, 'First burst allowed');
    assert.equal(IndependenceDayEvent.triggerBurst(410, 310), 0, 'Burst cooldown blocks rapid repeat');
    IndependenceDayEvent.destroy();

    IndependenceDayEvent.init(mockCtx, 375, 700, {});
    assert.equal(IndependenceDayEvent.maxPetals, 16, 'Mobile caps maxPetals to 16');
    assert.equal(IndependenceDayEvent.maxKites, 3, 'Mobile caps maxKites to 3');
    IndependenceDayEvent.destroy();

    IndependenceDayEvent.init(mockCtx, 1280, 720, { reducedMotion: true });
    assert.equal(IndependenceDayEvent.maxFireworks, 0, 'reducedMotion disables fireworks');
    assert.equal(IndependenceDayEvent.maxJets, 0, 'reducedMotion disables jets');
    assert.equal(IndependenceDayEvent.triggerBurst(400, 300), 0, 'reducedMotion disables click bursts');
    IndependenceDayEvent.destroy();
    console.log('PASS: IndependenceDayEvent modern parity');
}

// 2. Holi
{
    const badColors = [{ r: 400, g: -10, b: 120 }, { r: 'bad', g: 0, b: 0 }, null];
    const opts = { maxBalloons: 999, maxPichkaaris: -2, colors: badColors };
    const snap = JSON.stringify(opts);
    HoliEvent.init(mockCtx, 1280, 720, opts);
    assert.equal(JSON.stringify(opts), snap, 'Holi must not mutate caller options');
    assert.equal(HoliEvent.maxBalloons, 30, 'maxBalloons clamped to 30');
    assert.equal(HoliEvent.maxPichkaaris, 0, 'maxPichkaaris clamped to 0');
    assert.deepEqual(HoliEvent.colors, [{ r: 255, g: 0, b: 120 }], 'Invalid RGB entries filtered & clamped');
    assert.equal(HoliEvent.triggerBurst(300, 200), 1, 'First splash burst allowed');
    assert.equal(HoliEvent.triggerBurst(310, 210), 0, 'Splash burst cooldown blocks rapid repeat');
    HoliEvent.destroy();

    HoliEvent.init(mockCtx, 1280, 720, { colors: [{ r: NaN, g: 0, b: 0 }] });
    assert.equal(HoliEvent.colors, HOLI_COLORS, 'All-invalid colors fall back to HOLI_COLORS');
    HoliEvent.destroy();

    HoliEvent.init(mockCtx, 375, 700, {});
    assert.equal(HoliEvent.maxBalloons, 7, 'Mobile caps maxBalloons to 7');
    assert.equal(HoliEvent.maxPichkaaris, 2, 'Mobile caps maxPichkaaris to 2');
    HoliEvent.destroy();

    HoliEvent.init(mockCtx, 1280, 720, { reducedMotion: true });
    assert.equal(HoliEvent.maxPichkaaris, 0, 'reducedMotion disables pichkaaris');
    assert.equal(HoliEvent.triggerBurst(300, 200), 0, 'reducedMotion disables splash bursts');
    HoliEvent.destroy();
    console.log('PASS: HoliEvent modern parity');
}

// 3. Diwali
{
    const opts = { colors: [{ r: -5, g: 300, b: 50 }] };
    const snap = JSON.stringify(opts);
    DiwaliEvent.init(mockCtx, 1280, 720, opts);
    assert.equal(JSON.stringify(opts), snap, 'Diwali must not mutate caller options');
    assert.deepEqual(DiwaliEvent.colors, [{ r: 0, g: 255, b: 50 }], 'Diwali clamps RGB channels');
    assert.ok(DiwaliEvent.triggerBurst(400, 250) > 0, 'First firework burst allowed');
    assert.equal(DiwaliEvent.triggerBurst(400, 250), 0, 'Diwali burst cooldown blocks rapid repeat');
    DiwaliEvent.destroy();

    DiwaliEvent.init(mockCtx, 1280, 720, { colors: [] });
    assert.equal(DiwaliEvent.colors, DIWALI_COLORS, 'Empty colors array falls back to DIWALI_COLORS');
    DiwaliEvent.destroy();

    DiwaliEvent.init(mockCtx, 375, 700, {});
    assert.equal(DiwaliEvent.maxSparks, 420, 'Mobile halves maxSparks cap to 420');
    DiwaliEvent.destroy();

    DiwaliEvent.init(mockCtx, 1280, 720, { reducedMotion: true });
    assert.equal(DiwaliEvent.enableFireworks, false, 'reducedMotion disables fireworks');
    assert.equal(DiwaliEvent.sparklerCursor, false, 'reducedMotion disables cursor sparkler');
    assert.equal(DiwaliEvent.triggerBurst(400, 250), 0, 'reducedMotion disables click bursts');
    DiwaliEvent.destroy();
    console.log('PASS: DiwaliEvent modern parity');
}

console.log('\nAll 3 legacy overlay modernization tests PASSED!');
