function drawMask(ctx, x, y, s, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    ctx.fillStyle = color;
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-22, -4);
    ctx.quadraticCurveTo(-10, -14, 0, -4);
    ctx.quadraticCurveTo(10, -14, 22, -4);
    ctx.quadraticCurveTo(18, 12, 0, 8);
    ctx.quadraticCurveTo(-18, 12, -22, -4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.ellipse(-9, -1, 4.5, 2.5, 0, 0, Math.PI * 2);
    ctx.ellipse(9, -1, 4.5, 2.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
}

const STREAMER_COLORS = ['#ec4899', '#a855f7', '#facc15', '#22d3ee'];

export const CarnivalEvent = {
    id: 'carnival',
    name: 'Carnival',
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
        if (opts.enableStreamers !== false) {
            const count = width < 600 ? 6 : 10;
            for (let i = 0; i < count; i++) {
                const x = (i + 0.5) * (width / count);
                ctx.save();
                ctx.strokeStyle = STREAMER_COLORS[i % STREAMER_COLORS.length];
                ctx.lineWidth = 3;
                ctx.beginPath();
                for (let y = 0; y <= 90; y += 10) {
                    const dx = Math.sin(t * 2.4 + i + y * 0.08) * 10;
                    if (y === 0) ctx.moveTo(x + dx, y);
                    else ctx.lineTo(x + dx, y);
                }
                ctx.stroke();
                ctx.restore();
            }
        }
        if (opts.enableMasks !== false) {
            drawMask(ctx, 56, height - 92, width < 600 ? 0.85 : 1.1, '#9333ea');
            drawMask(ctx, width - 56, height - 92, width < 600 ? 0.85 : 1.1, '#db2777');
        }
    },
    destroy() {
        this.options = null;
        this.elapsed = 0;
    }
};
