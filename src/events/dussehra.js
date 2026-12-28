function drawBow(ctx, x, y, s) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, 26, -Math.PI * 0.45, Math.PI * 0.45);
    ctx.stroke();
    ctx.strokeStyle = '#fef3c7';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(4, -26);
    ctx.lineTo(4, 26);
    ctx.stroke();
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-10, 0);
    ctx.lineTo(30, 0);
    ctx.stroke();
    ctx.restore();
}

export const DussehraEvent = {
    id: 'dussehra',
    name: 'Dussehra',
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
        if (opts.enableTrails !== false) {
            const count = width < 600 ? 12 : 22;
            for (let i = 0; i < count; i++) {
                const progress = (t * 0.35 + i / count) % 1;
                const x = progress * width;
                const y = 60 + (i % 5) * 42 + Math.sin(progress * Math.PI * 2 + i) * 16;
                ctx.save();
                ctx.globalAlpha = 1 - Math.abs(progress - 0.5) * 1.4;
                ctx.fillStyle = i % 2 === 0 ? '#fbbf24' : '#fde68a';
                ctx.beginPath();
                ctx.arc(x, y, 2.5 + (i % 2), 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
            }
        }
        if (opts.enableBow !== false) {
            drawBow(ctx, 48, height - 96, width < 600 ? 0.8 : 1.05);
        }
    },
    destroy() {
        this.options = null;
        this.elapsed = 0;
    }
};
