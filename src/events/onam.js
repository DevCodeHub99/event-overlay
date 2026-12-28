const POOKALAM_COLORS = ['#f97316', '#facc15', '#ec4899', '#22c55e', '#fef3c7'];

function drawPookalam(ctx, x, y, r, rot) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    for (let ring = 0; ring < 3; ring++) {
        const rr = r * (1 - ring * 0.28);
        const petals = 12 - ring * 2;
        ctx.fillStyle = POOKALAM_COLORS[ring % POOKALAM_COLORS.length];
        for (let i = 0; i < petals; i++) {
            const a = (i / petals) * Math.PI * 2;
            ctx.beginPath();
            ctx.arc(Math.cos(a) * rr * 0.65, Math.sin(a) * rr * 0.65, rr * 0.22, 0, Math.PI * 2);
            ctx.fill();
        }
    }
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.16, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
}

export const OnamEvent = {
    id: 'onam',
    name: 'Onam',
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
        if (opts.enablePookalam === false) return;
        const r = width < 600 ? 28 : 42;
        drawPookalam(ctx, r + 20, height - r - 56, r, t * 0.25);
        drawPookalam(ctx, width - r - 20, height - r - 56, r, -t * 0.25);
    },
    destroy() {
        this.options = null;
        this.elapsed = 0;
    }
};
