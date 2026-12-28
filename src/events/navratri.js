function drawMandala(ctx, x, y, r, rot) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(249, 115, 22, 0.45)' : 'rgba(236, 72, 153, 0.45)';
        ctx.beginPath();
        ctx.ellipse(Math.cos(a) * r * 0.65, Math.sin(a) * r * 0.65, r * 0.3, r * 0.13, a, 0, Math.PI * 2);
        ctx.fill();
    }
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
}

function drawDandiyaPair(ctx, x, y, swing) {
    ctx.save();
    ctx.translate(x, y);
    ctx.strokeStyle = '#f97316';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-18, 16);
    ctx.lineTo(14 + swing * 6, -16);
    ctx.stroke();
    ctx.strokeStyle = '#ec4899';
    ctx.beginPath();
    ctx.moveTo(18, 16);
    ctx.lineTo(-14 - swing * 6, -16);
    ctx.stroke();
    ctx.restore();
}

export const NavratriEvent = {
    id: 'navratri',
    name: 'Navratri',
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
        if (opts.enablePatterns !== false) {
            drawMandala(ctx, 56, 56, width < 600 ? 28 : 40, t * 0.5);
            drawMandala(ctx, width - 56, 56, width < 600 ? 28 : 40, -t * 0.5);
        }
        if (opts.enableDandiya !== false) {
            const swing = Math.sin(t * 3.2);
            drawDandiyaPair(ctx, 56, height - 92, swing);
            drawDandiyaPair(ctx, width - 56, height - 92, -swing);
        }
    },
    destroy() {
        this.options = null;
        this.elapsed = 0;
    }
};
