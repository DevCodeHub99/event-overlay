function drawLantern(ctx, x, y, s, sway) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(sway);
    ctx.scale(s, s);
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, -24);
    ctx.lineTo(0, -14);
    ctx.stroke();
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.ellipse(0, 0, 14, 17, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fbbf24';
    ctx.strokeRect(-7, -17, 14, 4);
    ctx.strokeRect(-7, 13, 14, 4);
    ctx.beginPath();
    ctx.moveTo(0, 17);
    ctx.lineTo(0, 29);
    ctx.stroke();
    ctx.restore();
}

function drawEnvelope(ctx, x, y, rot) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.fillStyle = '#b91c1c';
    ctx.strokeStyle = '#fcd34d';
    ctx.lineWidth = 1.2;
    ctx.fillRect(-9, -12, 18, 24);
    ctx.strokeRect(-9, -12, 18, 24);
    ctx.fillStyle = '#fcd34d';
    ctx.beginPath();
    ctx.arc(0, -2, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
}

export const LunarNewYearEvent = {
    id: 'lunar-new-year',
    name: 'Lunar New Year',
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
        if (opts.enableLanterns !== false) {
            const count = width < 600 ? 3 : 5;
            for (let i = 0; i < count; i++) {
                const x = (i + 0.5) * (width / count);
                drawLantern(ctx, x, 42 + (i % 2) * 14, width < 600 ? 0.85 : 1.05, Math.sin(t * 1.4 + i) * 0.12);
            }
        }
        if (opts.enableEnvelopes !== false) {
            const count = width < 600 ? 6 : 12;
            for (let i = 0; i < count; i++) {
                const x = ((i * 113 + 30) % width) + Math.sin(t + i) * 14;
                const y = (i * 89 + t * (34 + (i % 4) * 6)) % (height + 40) - 20;
                drawEnvelope(ctx, x, y, Math.sin(t * 1.6 + i) * 0.25);
            }
        }
    },
    destroy() {
        this.options = null;
        this.elapsed = 0;
    }
};
