function drawKite(ctx, x, y, s, color, angle) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.scale(s, s);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, -18);
    ctx.lineTo(14, 0);
    ctx.lineTo(0, 18);
    ctx.lineTo(-14, 0);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, -18);
    ctx.lineTo(0, 18);
    ctx.moveTo(-14, 0);
    ctx.lineTo(14, 0);
    ctx.stroke();
    ctx.strokeStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, 18);
    ctx.quadraticCurveTo(8, 28, -4, 38);
    ctx.stroke();
    ctx.restore();
}

const KITE_COLORS = ['#f97316', '#ef4444', '#eab308', '#06b6d4', '#a855f7'];

export const MakarSankrantiEvent = {
    id: 'makar-sankranti',
    name: 'Makar Sankranti',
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
        if (opts.enableKites === false) return;
        const count = width < 600 ? 4 : 8;
        for (let i = 0; i < count; i++) {
            const x = ((i + 0.5) / count) * width + Math.sin(t * 1.1 + i) * 20;
            const y = 70 + (i % 3) * (height * 0.14) + Math.cos(t * 1.5 + i) * 14;
            drawKite(ctx, x, y, width < 600 ? 0.8 : 1.05, KITE_COLORS[i % KITE_COLORS.length], Math.sin(t * 1.8 + i) * 0.25);
        }
    },
    destroy() {
        this.options = null;
        this.elapsed = 0;
    }
};
