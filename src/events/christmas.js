/**
 * 🎄 Christmas at Dusk Event Module for Event Overlay
 * Features:
 *  - Multilayer Snowfall (3 depth layers + cached 6-sided snow crystals among foreground flakes)
 *  - Upper String Lights (curved quadratic Bézier cable with sag, sockets, cached bulb/glow sprites, gentle twinkle)
 *  - Procedural Christmas Tree (bottom-left default, responsive/hidden on tiny viewports, cached static geometry + dynamic lights)
 *  - Golden Sparkle & triggerBurst(x, y) (bounded pool: 12-28 per burst, max 100 active, short cooldown)
 *  - Strict option validation (never mutates caller options, preserves false/0, handles NaN/Infinity, clamps ranges, validates RGB colors)
 *  - Respects options.reducedMotion and frame-independent dt physics
 *  - Transparent overlay, zero runtime dependencies, no global click interception
 *
 * @module event-overlay/events/christmas
 */

import { clamp, filterInPlace, randomRange } from '../core/utils.js';

export const CHRISTMAS_COLORS = [
    { r: 255, g: 209, b: 102 }, // Warm Gold
    { r: 214, g: 40, b: 57 },   // Cranberry Red
    { r: 46, g: 139, b: 87 },   // Holly Pine Green
    { r: 168, g: 218, b: 255 }, // Frosted Ice Blue
    { r: 255, g: 173, b: 96 },  // Candlelight Amber
    { r: 255, g: 248, b: 231 }  // Champagne Warm White
];

const DEFAULT_OPTIONS = {
    enableSnow: true,
    snowCount: 90,
    snowSpeed: 1,
    wind: 0.25,
    enableLights: true,
    enableTree: true,
    enableBursts: true
};

const MAX_SNOW_DESKTOP = 240;
const MAX_SNOW_MOBILE = 60;
const MAX_SNOW_REDUCED = 24;
const MOBILE_BREAKPOINT = 768;
const TINY_VIEWPORT_WIDTH = 480;
const TINY_VIEWPORT_HEIGHT = 420;
const MAX_BURST_PARTICLES = 100;
const BURST_MIN_COUNT = 12;
const BURST_MAX_COUNT = 28;
const BURST_COOLDOWN_MS = 120;

function toFiniteNumber(value, fallback) {
    if (typeof value !== 'number' || !Number.isFinite(value)) {
        return fallback;
    }
    return value;
}

function toBoolean(value, fallback) {
    return typeof value === 'boolean' ? value : fallback;
}

function isValidRgbColor(c) {
    if (!c || typeof c !== 'object') return false;
    return (
        typeof c.r === 'number' && Number.isFinite(c.r) &&
        typeof c.g === 'number' && Number.isFinite(c.g) &&
        typeof c.b === 'number' && Number.isFinite(c.b)
    );
}

function normalizeColors(input) {
    if (!Array.isArray(input) || input.length === 0) {
        return CHRISTMAS_COLORS.map((c) => ({ r: c.r, g: c.g, b: c.b }));
    }
    const valid = [];
    for (let i = 0; i < input.length; i++) {
        const c = input[i];
        if (isValidRgbColor(c)) {
            valid.push({
                r: Math.round(clamp(c.r, 0, 255)),
                g: Math.round(clamp(c.g, 0, 255)),
                b: Math.round(clamp(c.b, 0, 255))
            });
        }
    }
    if (valid.length === 0) {
        return CHRISTMAS_COLORS.map((c) => ({ r: c.r, g: c.g, b: c.b }));
    }
    return valid;
}

function normalizeOptions(rawOptions, viewportWidth) {
    const src = rawOptions && typeof rawOptions === 'object' ? rawOptions : {};
    const reducedMotion = src.reducedMotion === true;
    const isMobile = toFiniteNumber(viewportWidth, 1280) < MOBILE_BREAKPOINT;

    const enableSnow = toBoolean(src.enableSnow, DEFAULT_OPTIONS.enableSnow);
    const rawSnowCount = Math.round(clamp(toFiniteNumber(src.snowCount, DEFAULT_OPTIONS.snowCount), 0, MAX_SNOW_DESKTOP));
    let snowCount = Math.min(rawSnowCount, isMobile ? MAX_SNOW_MOBILE : MAX_SNOW_DESKTOP);
    if (reducedMotion) {
        snowCount = Math.min(snowCount, MAX_SNOW_REDUCED);
    }

    const snowSpeed = clamp(toFiniteNumber(src.snowSpeed, DEFAULT_OPTIONS.snowSpeed), 0, 3);
    const wind = clamp(toFiniteNumber(src.wind, DEFAULT_OPTIONS.wind), -1, 1);
    const enableLights = toBoolean(src.enableLights, DEFAULT_OPTIONS.enableLights);
    const enableTree = toBoolean(src.enableTree, DEFAULT_OPTIONS.enableTree);
    const enableBursts = toBoolean(src.enableBursts, DEFAULT_OPTIONS.enableBursts);
    const colors = normalizeColors(src.colors);

    return {
        enableSnow,
        snowCount,
        snowSpeed,
        wind,
        enableLights,
        enableTree,
        enableBursts,
        colors,
        reducedMotion
    };
}

function createOffscreenCanvas(width, height) {
    if (typeof document === 'undefined' || typeof document.createElement !== 'function') {
        return null;
    }
    const c = document.createElement('canvas');
    c.width = width;
    c.height = height;
    const ctx = c.getContext ? c.getContext('2d') : null;
    if (!ctx) return null;
    return { canvas: c, ctx };
}

function createSnowCrystalSprite(size = 24) {
    const surface = createOffscreenCanvas(size, size);
    if (!surface) return null;
    const { canvas, ctx } = surface;
    const half = size / 2;
    const radius = half * 0.78;

    ctx.save();
    ctx.translate(half, half);
    ctx.strokeStyle = 'rgba(240, 248, 255, 0.92)';
    ctx.lineCap = 'round';
    ctx.lineWidth = 1.2;

    for (let i = 0; i < 6; i++) {
        ctx.save();
        ctx.rotate((i * Math.PI) / 3);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0, -radius);
        ctx.stroke();

        // Small branch ticks
        ctx.lineWidth = 0.85;
        ctx.beginPath();
        ctx.moveTo(0, -radius * 0.55);
        ctx.lineTo(-radius * 0.25, -radius * 0.78);
        ctx.moveTo(0, -radius * 0.55);
        ctx.lineTo(radius * 0.25, -radius * 0.78);
        ctx.stroke();
        ctx.lineWidth = 1.2;
        ctx.restore();
    }

    ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
    ctx.beginPath();
    ctx.arc(0, 0, 1.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    return canvas;
}

function createGlowSprite(color, size = 48) {
    const surface = createOffscreenCanvas(size, size);
    if (!surface) return null;
    const { canvas, ctx } = surface;
    const half = size / 2;
    const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
    grad.addColorStop(0, `rgba(255,252,240,0.95)`);
    grad.addColorStop(0.22, `rgba(${color.r},${color.g},${color.b},0.85)`);
    grad.addColorStop(0.55, `rgba(${color.r},${color.g},${color.b},0.25)`);
    grad.addColorStop(1, `rgba(${color.r},${color.g},${color.b},0)`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
    return canvas;
}

function drawFourPointStar(ctx, x, y, outerR, innerR, color, alpha) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = `rgba(${color.r},${color.g},${color.b},${clamp(alpha, 0, 1)})`;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
        const r = i % 2 === 0 ? outerR : innerR;
        const a = (i * Math.PI) / 4;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
}

function drawFivePointStar(ctx, x, y, outerR, innerR) {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
        const r = i % 2 === 0 ? outerR : innerR;
        const a = (i * Math.PI) / 5 - Math.PI / 2;
        const px = x + Math.cos(a) * r;
        const py = y + Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
    }
    ctx.closePath();
}

export const ChristmasEvent = {
    id: 'christmas',
    name: 'Christmas at Dusk',

    init(ctx, width, height, options = {}) {
        this._width = toFiniteNumber(width, 1280);
        this._height = toFiniteNumber(height, 720);
        this._rawOptions = options && typeof options === 'object' ? { ...options } : {};
        if (Array.isArray(options?.colors)) {
            this._rawOptions.colors = options.colors.map((c) => (c && typeof c === 'object' ? { ...c } : c));
        }
        this._options = normalizeOptions(this._rawOptions, this._width);

        this._snowflakes = [];
        this._lights = [];
        this._burstParticles = [];
        this._treeLights = [];
        this._sparkles = [];
        this._lastBurstTime = -Infinity;
        this._timeSec = 0;

        this._crystalSprite = createSnowCrystalSprite(24);
        this._glowSprites = this._options.colors.map((c) => createGlowSprite(c, 44));
        this._goldGlowSprite = createGlowSprite({ r: 255, g: 215, b: 102 }, 48);
        this._treeCache = null;
        this._treeBounds = null;

        this._buildSnowflakes();
        this._buildStringLights();
        this._buildTree();
    },

    _buildSnowflakes() {
        this._snowflakes = [];
        if (!this._options.enableSnow || this._options.snowCount <= 0) return;

        const w = Math.max(1, this._width);
        const h = Math.max(1, this._height);
        const count = this._options.snowCount;

        for (let i = 0; i < count; i++) {
            const ratio = i / count;
            // 3 depth layers: 0 = far (45%), 1 = mid (35%), 2 = foreground (20%)
            const layer = ratio < 0.45 ? 0 : ratio < 0.8 ? 1 : 2;
            const isCrystal = layer === 2 && i % 3 === 0;
            this._snowflakes.push({
                x: Math.random() * w,
                y: Math.random() * h,
                layer,
                isCrystal,
                radius: layer === 0 ? randomRange(1.0, 1.9) : layer === 1 ? randomRange(1.8, 3.1) : randomRange(3.2, 5.2),
                speedY: layer === 0 ? randomRange(18, 30) : layer === 1 ? randomRange(34, 54) : randomRange(56, 82),
                driftScale: layer === 0 ? 0.55 : layer === 1 ? 1.0 : 1.45,
                alpha: layer === 0 ? randomRange(0.28, 0.48) : layer === 1 ? randomRange(0.5, 0.72) : randomRange(0.75, 0.94),
                swayPhase: randomRange(0, Math.PI * 2),
                swayFreq: randomRange(0.8, 1.8),
                swayAmp: layer === 0 ? randomRange(6, 12) : layer === 1 ? randomRange(12, 22) : randomRange(16, 28),
                rotation: randomRange(0, Math.PI * 2),
                rotSpeed: randomRange(-0.8, 0.8)
            });
        }
    },

    _buildStringLights() {
        this._lights = [];
        if (!this._options.enableLights) return;

        const w = Math.max(1, this._width);
        const h = Math.max(1, this._height);
        const isMobile = w < MOBILE_BREAKPOINT;
        const count = isMobile ? Math.max(9, Math.min(14, Math.floor(w / 38))) : Math.max(16, Math.min(34, Math.floor(w / 52)));
        const sag = isMobile ? clamp(h * 0.065, 22, 46) : clamp(h * 0.09, 44, 92);
        const startX = -12;
        const endX = w + 12;
        const startY = isMobile ? 6 : 8;
        const endY = isMobile ? 8 : 12;
        const ctrlX = w * 0.5;
        const ctrlY = sag;

        this._cableCurve = { startX, startY, ctrlX, ctrlY, endX, endY };
        const colors = this._options.colors;

        for (let i = 0; i < count; i++) {
            const t = (i + 0.5) / count;
            const omt = 1 - t;
            const x = omt * omt * startX + 2 * omt * t * ctrlX + t * t * endX;
            const y = omt * omt * startY + 2 * omt * t * ctrlY + t * t * endY;
            const colorIdx = i % colors.length;
            this._lights.push({
                x,
                y,
                colorIdx,
                color: colors[colorIdx],
                phase: randomRange(0, Math.PI * 2),
                freq: randomRange(0.7, 1.55),
                dropLen: isMobile ? 7 : 9,
                radius: isMobile ? 3.2 : 4.2
            });
        }
    },

    _buildTree() {
        this._treeCache = null;
        this._treeBounds = null;
        this._treeLights = [];
        this._sparkles = [];

        if (!this._options.enableTree) return;
        if (this._width < TINY_VIEWPORT_WIDTH || this._height < TINY_VIEWPORT_HEIGHT) {
            return;
        }

        const scale = clamp(Math.min(this._width / 1280, this._height / 760), 0.62, 1.18);
        const treeW = Math.round(170 * scale);
        const treeH = Math.round(235 * scale);
        const pad = Math.round(28 * scale);
        const canvasW = treeW + pad * 2;
        const canvasH = treeH + pad * 2;

        // Place bottom-left with safe breathing room from viewport edge
        const marginLeft = Math.round(clamp(this._width * 0.025, 16, 40));
        const marginBottom = Math.round(clamp(this._height * 0.02, 10, 24));
        const drawX = marginLeft - pad;
        const drawY = this._height - canvasH + pad - marginBottom;

        this._treeBounds = { x: drawX, y: drawY, w: canvasW, h: canvasH, scale, centerX: drawX + canvasW / 2, topY: drawY + pad + 18 * scale };

        const surface = createOffscreenCanvas(canvasW, canvasH);
        const cx = canvasW / 2;
        const baseY = canvasH - pad;
        const colors = this._options.colors;

        if (surface) {
            const { canvas, ctx } = surface;

            // Soft ground snow mound beneath the tree
            const groundGrad = ctx.createRadialGradient(cx, baseY - 2 * scale, 6 * scale, cx, baseY - 2 * scale, treeW * 0.48);
            groundGrad.addColorStop(0, 'rgba(220, 236, 255, 0.34)');
            groundGrad.addColorStop(0.65, 'rgba(180, 210, 240, 0.14)');
            groundGrad.addColorStop(1, 'rgba(180, 210, 240, 0)');
            ctx.fillStyle = groundGrad;
            ctx.beginPath();
            ctx.ellipse(cx, baseY - 2 * scale, treeW * 0.48, 12 * scale, 0, 0, Math.PI * 2);
            ctx.fill();

            // Trunk
            const trunkW = 20 * scale;
            const trunkH = 30 * scale;
            const trunkGrad = ctx.createLinearGradient(cx - trunkW / 2, 0, cx + trunkW / 2, 0);
            trunkGrad.addColorStop(0, '#3D2314');
            trunkGrad.addColorStop(0.45, '#5C3824');
            trunkGrad.addColorStop(1, '#2D190E');
            ctx.fillStyle = trunkGrad;
            ctx.fillRect(cx - trunkW / 2, baseY - trunkH, trunkW, trunkH);

            // Layered asymmetric pine branches (bottom to top)
            const tiers = [
                { y: baseY - 26 * scale, w: 146 * scale, h: 66 * scale, skew: -3 * scale },
                { y: baseY - 62 * scale, w: 124 * scale, h: 62 * scale, skew: 4 * scale },
                { y: baseY - 96 * scale, w: 100 * scale, h: 56 * scale, skew: -2 * scale },
                { y: baseY - 128 * scale, w: 76 * scale, h: 50 * scale, skew: 3 * scale },
                { y: baseY - 158 * scale, w: 52 * scale, h: 46 * scale, skew: -1.5 * scale }
            ];

            tiers.forEach((tier, idx) => {
                const topY = tier.y - tier.h;
                const leftX = cx - tier.w / 2 + tier.skew;
                const rightX = cx + tier.w / 2 + tier.skew * 0.4;
                const grad = ctx.createLinearGradient(cx, topY, cx, tier.y);
                grad.addColorStop(0, idx > 2 ? '#1F6346' : '#19543B');
                grad.addColorStop(1, '#0D2F22');

                ctx.fillStyle = grad;
                ctx.beginPath();
                ctx.moveTo(cx + tier.skew * 0.25, topY);
                ctx.quadraticCurveTo(leftX + tier.w * 0.2, tier.y - tier.h * 0.35, leftX, tier.y);
                // Scalloped bottom edge for pine boughs
                const notches = 4;
                for (let n = 0; n < notches; n++) {
                    const segStart = leftX + (n / notches) * (rightX - leftX);
                    const segEnd = leftX + ((n + 1) / notches) * (rightX - leftX);
                    const mid = (segStart + segEnd) / 2;
                    ctx.quadraticCurveTo(mid, tier.y + (n % 2 === 0 ? 7 : 4) * scale, segEnd, tier.y - 2 * scale);
                }
                ctx.quadraticCurveTo(rightX - tier.w * 0.2, tier.y - tier.h * 0.35, cx + tier.skew * 0.25, topY);
                ctx.closePath();
                ctx.fill();

                // Soft snow caps along the upper outer edges
                ctx.strokeStyle = 'rgba(232, 244, 255, 0.55)';
                ctx.lineWidth = Math.max(1.8, 3.2 * scale);
                ctx.lineCap = 'round';
                ctx.beginPath();
                ctx.moveTo(leftX + 4 * scale, tier.y - 2 * scale);
                ctx.quadraticCurveTo(leftX + tier.w * 0.14, tier.y - tier.h * 0.14, leftX + tier.w * 0.24, tier.y - tier.h * 0.08);
                ctx.moveTo(rightX - 4 * scale, tier.y - 3 * scale);
                ctx.quadraticCurveTo(rightX - tier.w * 0.14, tier.y - tier.h * 0.15, rightX - tier.w * 0.22, tier.y - tier.h * 0.09);
                ctx.stroke();
            });

            // Static ornaments
            const ornaments = [
                { rx: -0.26, ry: -34, r: 4.4, ci: 1 },
                { rx: 0.18, ry: -42, r: 4.0, ci: 0 },
                { rx: 0.34, ry: -30, r: 3.6, ci: 3 },
                { rx: -0.04, ry: -54, r: 3.8, ci: 4 },
                { rx: -0.22, ry: -76, r: 4.1, ci: 3 },
                { rx: 0.2, ry: -82, r: 4.2, ci: 1 },
                { rx: 0.02, ry: -102, r: 3.6, ci: 0 },
                { rx: -0.16, ry: -112, r: 3.7, ci: 4 },
                { rx: 0.16, ry: -120, r: 3.5, ci: 3 },
                { rx: -0.08, ry: -140, r: 3.4, ci: 1 },
                { rx: 0.1, ry: -146, r: 3.2, ci: 0 }
            ];
            ornaments.forEach((o) => {
                const ox = cx + o.rx * treeW;
                const oy = baseY + o.ry * scale;
                const c = colors[o.ci % colors.length];
                ctx.fillStyle = `rgb(${c.r},${c.g},${c.b})`;
                ctx.beginPath();
                ctx.arc(ox, oy, o.r * scale, 0, Math.PI * 2);
                ctx.fill();
                // Glossy highlight
                ctx.fillStyle = 'rgba(255,255,255,0.65)';
                ctx.beginPath();
                ctx.arc(ox - o.r * 0.3 * scale, oy - o.r * 0.3 * scale, o.r * 0.28 * scale, 0, Math.PI * 2);
                ctx.fill();
            });

            // Golden star topper
            const starY = baseY - 206 * scale;
            const starGlow = ctx.createRadialGradient(cx, starY, 1, cx, starY, 22 * scale);
            starGlow.addColorStop(0, 'rgba(255, 238, 160, 0.88)');
            starGlow.addColorStop(0.45, 'rgba(255, 200, 75, 0.35)');
            starGlow.addColorStop(1, 'rgba(255, 200, 75, 0)');
            ctx.fillStyle = starGlow;
            ctx.beginPath();
            ctx.arc(cx, starY, 22 * scale, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = '#FFD166';
            drawFivePointStar(ctx, cx, starY, 11 * scale, 4.8 * scale);
            ctx.fill();

            this._treeCache = canvas;
        }

        // Dynamic twinkling fairy lights on the tree
        const lightOffsets = [
            [-0.3, -38], [-0.12, -32], [0.09, -36], [0.27, -40],
            [-0.24, -68], [-0.04, -66], [0.15, -70], [0.28, -64],
            [-0.18, -98], [0.0, -96], [0.18, -98],
            [-0.12, -128], [0.06, -126], [0.16, -132],
            [-0.06, -154], [0.07, -156],
            [0, -206] // star center shimmer
        ];
        lightOffsets.forEach(([rx, ry], idx) => {
            this._treeLights.push({
                x: drawX + cx + rx * treeW,
                y: drawY + baseY + ry * scale,
                colorIdx: idx % colors.length,
                color: colors[idx % colors.length],
                phase: randomRange(0, Math.PI * 2),
                freq: randomRange(0.9, 1.8),
                isStar: idx === lightOffsets.length - 1
            });
        });
    },

    resize(width, height) {
        this._width = toFiniteNumber(width, this._width);
        this._height = toFiniteNumber(height, this._height);
        this._options = normalizeOptions(this._rawOptions, this._width);
        this._buildSnowflakes();
        this._buildStringLights();
        this._buildTree();
    },

    triggerBurst(x, y) {
        if (!this._options || !this._options.enableBursts || this._options.reducedMotion) {
            return 0;
        }
        const bx = toFiniteNumber(x, NaN);
        const by = toFiniteNumber(y, NaN);
        if (!Number.isFinite(bx) || !Number.isFinite(by)) return 0;

        const nowMs = this._timeSec * 1000;
        if (nowMs - this._lastBurstTime < BURST_COOLDOWN_MS) {
            return 0;
        }
        this._lastBurstTime = nowMs;

        const available = MAX_BURST_PARTICLES - this._burstParticles.length;
        if (available <= 0) return 0;

        const desired = Math.floor(randomRange(BURST_MIN_COUNT, BURST_MAX_COUNT + 1));
        const count = Math.min(desired, available);

        for (let i = 0; i < count; i++) {
            const angle = (Math.PI * 2 * i) / count + randomRange(-0.18, 0.18);
            const speed = randomRange(42, 145);
            const color = i % 3 === 0
                ? { r: 255, g: 245, b: 205 }
                : this._options.colors[i % this._options.colors.length];
            this._burstParticles.push({
                x: bx,
                y: by,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed - randomRange(10, 35),
                size: randomRange(2.2, 5.2),
                life: 0,
                maxLife: randomRange(0.55, 1.05),
                color,
                isStar: i % 2 === 0
            });
        }

        return count;
    },

    update(time, delta, width, height) {
        const dt = clamp(toFiniteNumber(delta, 16.67), 0, 64) / 1000;
        this._timeSec += dt;

        const w = Math.max(1, toFiniteNumber(width, this._width));
        const h = Math.max(1, toFiniteNumber(height, this._height));
        const { snowSpeed, wind, reducedMotion } = this._options;

        // Multilayer Snowfall (snowSpeed === 0 freezes both falling and wind drift)
        if (this._options.enableSnow && snowSpeed > 0) {
            const windPxPerSec = wind * 58 * snowSpeed;
            for (let i = 0; i < this._snowflakes.length; i++) {
                const f = this._snowflakes[i];
                const sway = Math.sin(this._timeSec * f.swayFreq + f.swayPhase) * f.swayAmp * dt;
                f.y += f.speedY * snowSpeed * dt;
                f.x += windPxPerSec * f.driftScale * dt + sway;
                if (f.isCrystal) {
                    f.rotation += f.rotSpeed * snowSpeed * dt;
                }

                // Recycle particles cleanly at viewport boundaries
                if (f.y > h + 14) {
                    f.y = -12;
                    f.x = Math.random() * w;
                }
                if (f.x > w + 16) f.x = -14;
                else if (f.x < -16) f.x = w + 14;
            }
        }

        // Update burst particles (frame-independent)
        if (this._burstParticles.length > 0) {
            const drag = Math.pow(0.28, dt);
            for (let i = 0; i < this._burstParticles.length; i++) {
                const p = this._burstParticles[i];
                p.vx *= drag;
                p.vy = p.vy * drag + 115 * dt;
                p.x += p.vx * dt;
                p.y += p.vy * dt;
                p.life += dt;
            }
            filterInPlace(this._burstParticles, (p) => p.life < p.maxLife);
        }

        // Subtle ambient sparkle near tree star (skipped under reducedMotion)
        if (this._options.enableTree && this._treeBounds && !reducedMotion) {
            if (this._sparkles.length < 6 && Math.random() < dt * 1.8) {
                this._sparkles.push({
                    x: this._treeBounds.centerX + randomRange(-26, 26) * this._treeBounds.scale,
                    y: this._treeBounds.topY + randomRange(-12, 16) * this._treeBounds.scale,
                    life: 0,
                    maxLife: randomRange(0.7, 1.3),
                    size: randomRange(2.5, 4.5)
                });
            }
            for (let i = 0; i < this._sparkles.length; i++) {
                this._sparkles[i].life += dt;
            }
            filterInPlace(this._sparkles, (s) => s.life < s.maxLife);
        }
    },

    draw(ctx, width, height, time) {
        if (!ctx) return;
        const t = this._timeSec || (toFiniteNumber(time, 0) / 1000);
        const { reducedMotion } = this._options;

        // 1. Far & Mid Snow Layers (behind tree)
        if (this._options.enableSnow && this._snowflakes.length > 0) {
            ctx.save();
            for (let i = 0; i < this._snowflakes.length; i++) {
                const f = this._snowflakes[i];
                if (f.layer === 2) continue;
                ctx.fillStyle = `rgba(240,248,255,${f.alpha})`;
                ctx.beginPath();
                ctx.arc(f.x, f.y, f.radius, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.restore();
        }

        // 2. Procedural Christmas Tree (cached static geometry + dynamic twinkling lights)
        if (this._options.enableTree && this._treeBounds) {
            if (this._treeCache) {
                ctx.drawImage(this._treeCache, this._treeBounds.x, this._treeBounds.y);
            }

            // Dynamic fairy lights on tree
            for (let i = 0; i < this._treeLights.length; i++) {
                const l = this._treeLights[i];
                const twinkle = reducedMotion ? 0.8 : 0.58 + 0.42 * (0.5 + 0.5 * Math.sin(t * l.freq + l.phase));
                const sprite = l.isStar ? this._goldGlowSprite : this._glowSprites[l.colorIdx];
                if (sprite) {
                    const size = (l.isStar ? 34 : 18) * this._treeBounds.scale;
                    ctx.save();
                    ctx.globalAlpha = twinkle * (l.isStar ? 0.85 : 0.9);
                    ctx.drawImage(sprite, l.x - size / 2, l.y - size / 2, size, size);
                    ctx.restore();
                } else {
                    ctx.fillStyle = `rgba(${l.color.r},${l.color.g},${l.color.b},${twinkle})`;
                    ctx.beginPath();
                    ctx.arc(l.x, l.y, l.isStar ? 4 : 2.5, 0, Math.PI * 2);
                    ctx.fill();
                }
            }

            // Ambient golden sparkles near star
            for (let i = 0; i < this._sparkles.length; i++) {
                const s = this._sparkles[i];
                const progress = s.life / s.maxLife;
                const alpha = Math.sin(progress * Math.PI) * 0.9;
                drawFourPointStar(ctx, s.x, s.y, s.size, s.size * 0.28, { r: 255, g: 228, b: 148 }, alpha);
            }
        }

        // 3. Upper String Lights (quadratic Bézier cable, sockets, cached glow sprites)
        if (this._options.enableLights && this._cableCurve && this._lights.length > 0) {
            const c = this._cableCurve;
            ctx.save();
            ctx.strokeStyle = 'rgba(20, 26, 36, 0.85)';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(c.startX, c.startY);
            ctx.quadraticCurveTo(c.ctrlX, c.ctrlY, c.endX, c.endY);
            ctx.stroke();

            for (let i = 0; i < this._lights.length; i++) {
                const l = this._lights[i];
                const twinkle = reducedMotion ? 0.85 : 0.62 + 0.38 * (0.5 + 0.5 * Math.sin(t * l.freq + l.phase));

                // Socket
                ctx.fillStyle = '#1E293B';
                ctx.fillRect(l.x - 2.2, l.y - 1, 4.4, l.dropLen * 0.65);

                const by = l.y + l.dropLen;
                const sprite = this._glowSprites[l.colorIdx];
                if (sprite) {
                    const glowSize = l.radius * 7.2;
                    ctx.save();
                    ctx.globalAlpha = twinkle;
                    ctx.drawImage(sprite, l.x - glowSize / 2, by - glowSize / 2, glowSize, glowSize);
                    ctx.restore();
                }

                // Bulb glass
                ctx.fillStyle = `rgba(${l.color.r},${l.color.g},${l.color.b},${clamp(twinkle + 0.15, 0, 1)})`;
                ctx.beginPath();
                ctx.arc(l.x, by, l.radius, 0, Math.PI * 2);
                ctx.fill();

                ctx.fillStyle = `rgba(255,255,255,${twinkle * 0.6})`;
                ctx.beginPath();
                ctx.arc(l.x - l.radius * 0.25, by - l.radius * 0.25, l.radius * 0.32, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.restore();
        }

        // 4. Foreground Snow Layer (with cached 6-sided snow crystals)
        if (this._options.enableSnow && this._snowflakes.length > 0) {
            ctx.save();
            for (let i = 0; i < this._snowflakes.length; i++) {
                const f = this._snowflakes[i];
                if (f.layer !== 2) continue;

                if (f.isCrystal && this._crystalSprite) {
                    const size = f.radius * 4.2;
                    ctx.save();
                    ctx.translate(f.x, f.y);
                    ctx.rotate(f.rotation);
                    ctx.globalAlpha = f.alpha;
                    ctx.drawImage(this._crystalSprite, -size / 2, -size / 2, size, size);
                    ctx.restore();
                } else {
                    ctx.fillStyle = `rgba(248,252,255,${f.alpha})`;
                    ctx.beginPath();
                    ctx.arc(f.x, f.y, f.radius, 0, Math.PI * 2);
                    ctx.fill();
                }
            }
            ctx.restore();
        }

        // 5. Golden Sparkle Bursts
        if (this._burstParticles.length > 0) {
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            for (let i = 0; i < this._burstParticles.length; i++) {
                const p = this._burstParticles[i];
                const fade = clamp(1 - p.life / p.maxLife, 0, 1);
                if (p.isStar) {
                    drawFourPointStar(ctx, p.x, p.y, p.size * fade * 1.4, p.size * fade * 0.35, p.color, fade);
                } else {
                    ctx.fillStyle = `rgba(${p.color.r},${p.color.g},${p.color.b},${fade})`;
                    ctx.beginPath();
                    ctx.arc(p.x, p.y, Math.max(0.6, p.size * fade * 0.65), 0, Math.PI * 2);
                    ctx.fill();
                }
            }
            ctx.restore();
        }
    },

    destroy() {
        this._snowflakes = [];
        this._lights = [];
        this._burstParticles = [];
        this._treeLights = [];
        this._sparkles = [];
        this._crystalSprite = null;
        this._glowSprites = [];
        this._goldGlowSprite = null;
        this._treeCache = null;
        this._treeBounds = null;
        this._cableCurve = null;
    }
};

export default ChristmasEvent;
