function drawHeart(ctx, x, y, s, color, alpha) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);
    ctx.scale(s, s);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, 6);
    ctx.bezierCurveTo(0, 3, -10, -4, -10, -10);
    ctx.bezierCurveTo(-10, -16, -2, -18, 0, -11);
    ctx.bezierCurveTo(2, -18, 10, -16, 10, -10);
    ctx.bezierCurveTo(10, -4, 0, 3, 0, 6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
}

const HEART_COLORS = ['#fb7185', '#f43f5e', '#f472b6', '#fda4af'];

export const ValentinesDayEvent = {
    id: 'valentines-day',
    name: "Valentine's Day",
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
        if (opts.enableHearts === false) return;
        const count = width < 600 ? 12 : 22;
        for (let i = 0; i < count; i++) {
            const x = ((i * 83 + 20) % width) + Math.sin(t * 1.3 + i) * 16;
            const y = height - ((i * 67 + t * (28 + (i % 4) * 7)) % (height + 40)) + 20;
            const s = 0.75 + (i % 3) * 0.3;
            drawHeart(ctx, x, y, s, HEART_COLORS[i % HEART_COLORS.length], 0.85);
        }
    },
    destroy() {
        this.options = null;
        this.elapsed = 0;
    }
};
