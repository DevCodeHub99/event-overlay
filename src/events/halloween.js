function pumpkin(ctx, x, y, size) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size, size);
    ctx.fillStyle = '#557349';
    ctx.fillRect(-2, -22, 5, 10);
    for (const offset of [-8, 8, 0]) {
        ctx.fillStyle = offset ? '#d75216' : '#ff922b';
        ctx.beginPath();
        ctx.ellipse(offset, 0, 11, 15, 0, 0, Math.PI * 2);
        ctx.fill();
    }
    ctx.fillStyle = '#321632';
    ctx.beginPath();
    for (const eye of [-7, 7]) {
        ctx.moveTo(eye, -9);
        ctx.lineTo(eye + 4, -2);
        ctx.lineTo(eye - 4, -2);
        ctx.closePath();
    }
    ctx.moveTo(-11, 3);
    ctx.quadraticCurveTo(0, 18, 11, 3);
    ctx.lineTo(3, 6);
    ctx.lineTo(2, 4);
    ctx.lineTo(-2, 4);
    ctx.lineTo(-3, 6);
    ctx.fill();
    ctx.restore();
}

function bat(ctx, x, y, lift) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = '#321545';
    ctx.strokeStyle = '#bc91ee';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-4, -7);
    ctx.lineTo(0, -4);
    ctx.lineTo(4, -7);
    ctx.lineTo(4, -2);
    ctx.quadraticCurveTo(12, lift - 5, 21, lift);
    ctx.quadraticCurveTo(14, 0, 14, 5);
    ctx.quadraticCurveTo(6, 2, 0, 10);
    ctx.quadraticCurveTo(-6, 2, -14, 5);
    ctx.quadraticCurveTo(-14, 0, -21, lift);
    ctx.quadraticCurveTo(-12, lift - 5, -4, -2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
}

export const HalloweenEvent = {
    id: 'halloween',
    name: 'Halloween',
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
        if (opts.enableBats !== false) {
            const count = width < 600 ? 3 : 7;
            for (let i = 0; i < count; i++) {
                const x = ((i + 0.5) / count * (width + 48) + t * (32 + i * 4)) % (width + 48) - 24;
                const y = 26 + height * (0.05 + 0.07 * (i % 3)) + 13 * Math.sin(t + i);
                bat(ctx, x, y, -7 + 6 * Math.sin(8 * t + i));
            }
        }
        if (opts.enablePumpkins !== false) {
            const size = width < 600 ? 1 : 1.5;
            for (const x of [32 * size, width - 32 * size]) {
                pumpkin(ctx, x, height - 92, size);
                pumpkin(ctx, x < width / 2 ? x * 2 : x - 32 * size, height - 84, size * 0.65);
            }
        }
    },
    destroy() {
        this.options = null;
        this.elapsed = 0;
    }
};
