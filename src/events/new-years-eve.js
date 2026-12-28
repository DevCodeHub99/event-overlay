function drawClock(ctx, x, y, r, t) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.82)';
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * r * 0.78, Math.sin(a) * r * 0.78);
        ctx.lineTo(Math.cos(a) * r * 0.9, Math.sin(a) * r * 0.9);
        ctx.stroke();
    }
    ctx.strokeStyle = '#fef3c7';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(t * 0.4 - Math.PI / 2) * r * 0.48, Math.sin(t * 0.4 - Math.PI / 2) * r * 0.48);
    ctx.stroke();
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(t * 2.2 - Math.PI / 2) * r * 0.72, Math.sin(t * 2.2 - Math.PI / 2) * r * 0.72);
    ctx.stroke();
    ctx.restore();
}

const NYE_COLORS = ['#fbbf24', '#f8fafc', '#38bdf8', '#f472b6', '#a78bfa'];

export const NewYearsEveEvent = {
    id: 'new-years-eve',
    name: "New Year's Eve",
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
        if (opts.enableClock !== false) {
            const r = width < 600 ? 24 : 34;
            drawClock(ctx, width - r - 24, r + 24, r, t);
        }
        if (opts.enableConfetti !== false) {
            const count = width < 600 ? 18 : 34;
            for (let i = 0; i < count; i++) {
                const x = ((i * 73) % width) + Math.sin(t * 1.4 + i) * 18;
                const y = (i * 41 + t * (48 + (i % 5) * 9)) % (height + 24) - 12;
                ctx.save();
                ctx.translate(x, y);
                ctx.rotate(t * (1.2 + (i % 3) * 0.4) + i);
                ctx.fillStyle = NYE_COLORS[i % NYE_COLORS.length];
                ctx.fillRect(-5, -2.5, 10, 5);
                ctx.restore();
            }
        }
    },
    destroy() {
        this.options = null;
        this.elapsed = 0;
    }
};
