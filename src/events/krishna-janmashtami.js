function drawFeather(ctx, x, y, s, rot) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.scale(s, s);
    ctx.fillStyle = '#0d9488';
    ctx.beginPath();
    ctx.ellipse(0, 0, 7, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1d4ed8';
    ctx.beginPath();
    ctx.arc(0, -3, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(0, -3, 1.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
}

export const KrishnaJanmashtamiEvent = {
    id: 'krishna-janmashtami',
    name: 'Krishna Janmashtami',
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
        if (opts.enableFlute !== false) {
            ctx.save();
            ctx.translate(width / 2, 34);
            ctx.rotate(-0.08);
            ctx.fillStyle = '#d97706';
            ctx.fillRect(-58, -4, 116, 8);
            ctx.fillStyle = '#451a03';
            for (let i = -30; i <= 30; i += 15) {
                ctx.beginPath();
                ctx.arc(i, 0, 2, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.restore();
        }
        if (opts.enableFeathers !== false) {
            const count = width < 600 ? 6 : 12;
            for (let i = 0; i < count; i++) {
                const x = ((i * 101 + 24) % width) + Math.sin(t * 1.2 + i) * 18;
                const y = (i * 71 + t * (22 + (i % 3) * 6)) % (height + 36) - 18;
                drawFeather(ctx, x, y, width < 600 ? 0.8 : 1.0, Math.sin(t + i) * 0.4);
            }
        }
    },
    destroy() {
        this.options = null;
        this.elapsed = 0;
    }
};
