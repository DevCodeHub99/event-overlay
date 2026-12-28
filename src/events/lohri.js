export const LohriEvent = {
    id: 'lohri',
    name: 'Lohri',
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
        const cx = width / 2;
        const baseY = height - 76;
        if (opts.enableBonfire !== false) {
            const flicker = Math.sin(t * 7) * 5;
            ctx.save();
            ctx.fillStyle = '#78350f';
            ctx.fillRect(cx - 26, baseY, 52, 8);
            ctx.fillStyle = '#ea580c';
            ctx.beginPath();
            ctx.moveTo(cx - 22, baseY);
            ctx.quadraticCurveTo(cx - 8, baseY - 38 + flicker, cx, baseY - 46 - flicker);
            ctx.quadraticCurveTo(cx + 8, baseY - 38 - flicker, cx + 22, baseY);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = '#facc15';
            ctx.beginPath();
            ctx.moveTo(cx - 12, baseY);
            ctx.quadraticCurveTo(cx, baseY - 26 + flicker, cx + 12, baseY);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
        }
        if (opts.enableSparks !== false) {
            const count = width < 600 ? 12 : 24;
            for (let i = 0; i < count; i++) {
                const progress = (t * 0.4 + i / count) % 1;
                const x = cx + Math.sin(i * 2.1 + t * 2) * (18 + progress * 34);
                const y = baseY - 20 - progress * 160;
                ctx.save();
                ctx.globalAlpha = 1 - progress;
                ctx.fillStyle = i % 2 === 0 ? '#fde047' : '#fb923c';
                ctx.beginPath();
                ctx.arc(x, y, 2.2, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
            }
        }
    },
    destroy() {
        this.options = null;
        this.elapsed = 0;
    }
};
