function drawSugarcane(ctx, x, y, tilt) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(tilt);
    ctx.fillStyle = '#65a30d';
    ctx.fillRect(-4, -56, 8, 56);
    ctx.fillStyle = '#365314';
    for (let j = -44; j <= -12; j += 16) ctx.fillRect(-4, j, 8, 2);
    ctx.restore();
}

export const PongalEvent = {
    id: 'pongal',
    name: 'Pongal',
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
        if (opts.enableSugarcane !== false) {
            drawSugarcane(ctx, cx - 34, baseY, -0.18);
            drawSugarcane(ctx, cx + 34, baseY, 0.18);
        }
        if (opts.enablePot !== false) {
            ctx.save();
            ctx.fillStyle = '#b45309';
            ctx.beginPath();
            ctx.ellipse(cx, baseY - 12, 22, 18, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#fde047';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(cx - 20, baseY - 12);
            ctx.lineTo(cx + 20, baseY - 12);
            ctx.stroke();
            const foam = Math.sin(t * 2.5) * 2;
            ctx.fillStyle = '#fffbeb';
            ctx.beginPath();
            ctx.arc(cx - 6, baseY - 30 + foam, 6, 0, Math.PI * 2);
            ctx.arc(cx + 4, baseY - 32 - foam, 7, 0, Math.PI * 2);
            ctx.arc(cx + 12, baseY - 28 + foam, 4, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }
    },
    destroy() {
        this.options = null;
        this.elapsed = 0;
    }
};
