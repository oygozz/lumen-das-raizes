{
const rand = (a, b) => a + Math.random() * (b - a);

window.Lumen = window.Lumen || {};
window.Lumen.ParticleSystem = class ParticleSystem {
  constructor(world) {
    this.world = world;
    this.particles = [];
    this.motes = Array.from({ length: 120 }, () => ({
      x: rand(0, world.width),
      y: rand(70, world.height - 120),
      r: rand(0.6, 2.4),
      phase: rand(0, Math.PI * 2),
      speed: rand(0.15, 0.6)
    }));
  }

  burst(x, y, color = "#8effcf", count = 10, speed = 160) {
    for (let i = 0; i < count; i++) {
      const a = rand(0, Math.PI * 2);
      const s = rand(speed * 0.25, speed);
      this.particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, r: rand(1, 4), life: rand(0.25, 0.7), color });
    }
  }

  update(dt) {
    for (const p of this.particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 180 * dt;
      p.vx *= Math.pow(0.1, dt);
      p.life -= dt;
    }
    this.particles = this.particles.filter(p => p.life > 0);
  }

  render(ctx, camera, time, view) {
    for (const m of this.motes) {
      const x = m.x + Math.sin(time * m.speed + m.phase) * 26;
      const y = m.y + Math.cos(time * m.speed * 0.7 + m.phase) * 16;
      if (x < camera.x - 10 || x > camera.x + view.w + 10) continue;
      ctx.globalAlpha = 0.18 + 0.32 * (0.5 + 0.5 * Math.sin(time * 1.4 + m.phase));
      ctx.fillStyle = "#a8f5d5";
      ctx.shadowColor = "#6df5c1";
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.arc(x, y, m.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.shadowBlur = 0;

    for (const p of this.particles) {
      ctx.globalAlpha = Math.max(0, Math.min(1, p.life / 0.5));
      ctx.fillStyle = p.color;
      ctx.shadowColor = p.color;
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.shadowBlur = 0;
  }
};
}
