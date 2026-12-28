function drawStar(ctx, x, y, r, alpha) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);
    ctx.fillStyle = '#fde68a';
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        const rad = i % 2 === 0 ? r : r * 0.35;
        if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
        else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
}

export const EidAlFitrEvent = {
    id: 'eid-al-fitr',
    name: 'Eid al-Fitr',
    init(ctx, width, height, options = {}) {
        this.elapsed = 0;
        this.options = options && typeof options === 'object' ? options : {};
    },
    update(time, delta) {
        if (!this.options?.reducedMotion && Number.isFinite(delta) && delta > 0) {
            this.elapsed += Math.min(delta, 100) / 1000;
        }
    },
    draw(ctx, width, height) {
        if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) return;
        const t = Number.isFinite(this.elapsed) ? this.elapsed : 0;
        const opts = this.options || {};
        if (opts.enableCrescent !== false) {
            const r = width < 600 ? 22 : 34;
            const cx = width - r - 28;
            const cy = r + 26;
            ctx.save();
            ctx.fillStyle = '#fde68a';
            ctx.beginPath();
            ctx.arc(cx, cy, r, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#0f172a';
            ctx.beginPath();
            ctx.arc(cx + r * 0.32, cy - r * 0.12, r * 0.86, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }
        if (opts.enableStars !== false) {
            const count = width < 600 ? 14 : 26;
            for (let i = 0; i < count; i++) {
                const x = (i * 97 + 25) % width;
                const y = (i * 53 + 18) % (height * 0.65);
                const twinkle = 0.45 + 0.55 * Math.abs(Math.sin(t * (1.2 + (i % 3) * 0.5) + i));
                drawStar(ctx, x, y, 4 + (i % 3) * 2.2, twinkle);
            }
        }
    },
    destroy() {
        this.options = null;
        this.elapsed = 0;
    }
};
