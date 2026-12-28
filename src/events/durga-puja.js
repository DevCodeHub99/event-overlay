function drawDhak(ctx, x, y, s, tilt) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(tilt);
    ctx.scale(s, s);
    ctx.fillStyle = '#9a3412';
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(-22, -11, 44, 22, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fef3c7';
    ctx.beginPath();
    ctx.ellipse(-22, 0, 4, 11, 0, 0, Math.PI * 2);
    ctx.ellipse(22, 0, 4, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
}

const FLOWER_COLORS = ['#ef4444', '#f97316', '#fde047', '#fda4af'];

export const DurgaPujaEvent = {
    id: 'durga-puja',
    name: 'Durga Puja',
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
        if (opts.enableFlowers !== false) {
            const count = width < 600 ? 12 : 24;
            for (let i = 0; i < count; i++) {
                const x = ((i * 79) % width) + Math.sin(t + i) * 18;
                const y = (i * 53 + t * (26 + (i % 4) * 6)) % (height + 30) - 15;
                ctx.save();
                ctx.fillStyle = FLOWER_COLORS[i % FLOWER_COLORS.length];
                ctx.beginPath();
                ctx.arc(x, y, 4 + (i % 2) * 2, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
            }
        }
        if (opts.enableDhak !== false) {
            const s = width < 600 ? 0.85 : 1.1;
            drawDhak(ctx, 56, height - 92, s, Math.sin(t * 2.5) * 0.12);
            drawDhak(ctx, width - 56, height - 92, s, -Math.sin(t * 2.5) * 0.12);
        }
    },
    destroy() {
        this.options = null;
        this.elapsed = 0;
    }
};
