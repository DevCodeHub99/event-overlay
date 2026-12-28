function drawEgg(ctx, x, y, s, base, stripe, bob) {
    ctx.save();
    ctx.translate(x, y + bob);
    ctx.scale(s, s);
    ctx.fillStyle = base;
    ctx.beginPath();
    ctx.ellipse(0, 0, 12, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = stripe;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-11, -2);
    ctx.lineTo(11, -2);
    ctx.moveTo(-9, 6);
    ctx.lineTo(9, 6);
    ctx.stroke();
    ctx.restore();
}

const EGG_PALETTES = [
    ['#fbcfe8', '#db2777'],
    ['#bfdbfe', '#2563eb'],
    ['#fef08a', '#ca8a04'],
    ['#bbf7d0', '#16a34a']
];

export const EasterEvent = {
    id: 'easter',
    name: 'Easter',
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
        if (opts.enableEggs === false) return;
        const count = width < 600 ? 4 : 6;
        const s = width < 600 ? 0.9 : 1.15;
        for (let i = 0; i < count; i++) {
            const x = 36 + (i / (count - 1)) * (width - 72);
            const [base, stripe] = EGG_PALETTES[i % EGG_PALETTES.length];
            drawEgg(ctx, x, height - 86, s, base, stripe, Math.sin(t * 2 + i) * 4);
        }
    },
    destroy() {
        this.options = null;
        this.elapsed = 0;
    }
};
