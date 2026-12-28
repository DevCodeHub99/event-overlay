function drawModak(ctx, x, y, s) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    ctx.fillStyle = '#fef3c7';
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, -18);
    ctx.quadraticCurveTo(16, 0, 12, 12);
    ctx.quadraticCurveTo(0, 18, -12, 12);
    ctx.quadraticCurveTo(-16, 0, 0, -18);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
}

export const GaneshChaturthiEvent = {
    id: 'ganesh-chaturthi',
    name: 'Ganesh Chaturthi',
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
        if (opts.enableMarigolds !== false) {
            const count = width < 600 ? 12 : 24;
            for (let i = 0; i < count; i++) {
                const x = ((i * 89 + 15) % width) + Math.sin(t + i) * 14;
                const y = (i * 61 + t * (28 + (i % 4) * 5)) % (height + 30) - 15;
                ctx.save();
                ctx.fillStyle = i % 2 === 0 ? '#f97316' : '#facc15';
                ctx.beginPath();
                ctx.arc(x, y, 4.5 + (i % 2) * 1.5, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
            }
        }
        if (opts.enableModaks !== false) {
            const s = width < 600 ? 0.85 : 1.1;
            drawModak(ctx, 48, height - 92, s);
            drawModak(ctx, width - 48, height - 92, s);
        }
    },
    destroy() {
        this.options = null;
        this.elapsed = 0;
    }
};
