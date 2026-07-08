{
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

window.Lumen = window.Lumen || {};
window.Lumen.Player = class Player {
  constructor(save) {
    this.w = 38;
    this.h = 62;
    this.maxHealth = save.maxHealth ?? 100;
    this.health = save.health ?? this.maxHealth;
    this.maxEnergy = save.maxEnergy ?? 100;
    this.energy = save.energy ?? this.maxEnergy;
    this.x = Number.isFinite(save.playerPosition?.x) ? save.playerPosition.x : 120;
    this.y = Number.isFinite(save.playerPosition?.y) ? save.playerPosition.y : 420;
    this.vx = 0;
    this.vy = 0;
    this.dir = 1;
    this.grounded = false;
    this.coyote = 0;
    this.invuln = 0;
    this.dashTimer = 0;
    this.dashCooldown = 0;
    this.blocking = false;
    this.parryWindow = 0;
    this.hurtFlash = 0;
    this.anim = 0;
    this.trail = [];
    this.lastX = this.x;
    this.lastY = this.y;
    this.altarPosition = Number.isFinite(save.altarPosition?.x) && Number.isFinite(save.altarPosition?.y)
      ? save.altarPosition
      : { x: 120, y: 420 };
  }

  get bounds() {
    return { x: this.x, y: this.y, w: this.w, h: this.h };
  }

  update(input, world, dt, audio, particles) {
    this.invuln = Math.max(0, this.invuln - dt);
    this.dashCooldown = Math.max(0, this.dashCooldown - dt);
    this.coyote = Math.max(0, this.coyote - dt);
    this.hurtFlash = Math.max(0, this.hurtFlash - dt);
    if (this.grounded) this.coyote = 0.1;

    this.blocking = input.actionDown("block") && this.energy > 0 && this.dashTimer <= 0;
    if (input.actionPressed("block") && this.energy >= 8) {
      this.parryWindow = 0.16;
      this.energy -= 4;
    }
    this.parryWindow = Math.max(0, this.parryWindow - dt);
    if (this.blocking) this.energy = Math.max(0, this.energy - 10 * dt);
    else this.energy = Math.min(this.maxEnergy, this.energy + 22 * dt);

    if (input.consumeBuffer("dash")) this.tryDash(audio, particles);

    if (this.dashTimer > 0) {
      this.dashTimer -= dt;
      this.vx = this.dir * 760;
      this.vy = 0;
      this.trail.push({ x: this.x, y: this.y, dir: this.dir, life: 0.18 });
    } else {
      const axis = input.axis();
      const accel = this.grounded ? 2600 : 1700;
      this.vx += axis * accel * dt;
      if (!axis || this.blocking) this.vx *= Math.pow(this.grounded ? 0.001 : 0.08, dt);
      this.vx = clamp(this.vx, -290, 290);
      if (axis) this.dir = axis;

      if (input.consumeBuffer("jump") && this.coyote > 0 && !this.blocking) {
        this.vy = -720;
        this.coyote = 0;
        this.grounded = false;
        audio.tone(220, 0.13, "sine", 160);
        particles.burst(this.x + 20, this.y + this.h, "#6abf9f", 7, 80);
      }
      if (!input.actionDown("jump") && this.vy < -250) this.vy += 1800 * dt;
      this.vy += world.gravity * dt;
    }

    this.anim += dt * (Math.abs(this.vx) > 20 ? 10 : 3);
    for (const t of this.trail) t.life -= dt;
    this.trail = this.trail.filter(t => t.life > 0);
  }

  tryDash(audio, particles) {
    if (this.dashCooldown > 0 || this.blocking) return false;
    this.dashTimer = 0.16;
    this.dashCooldown = 0.55;
    this.invuln = Math.max(this.invuln, 0.2);
    audio.tone(120, 0.16, "triangle", 350);
    particles.burst(this.x + this.w / 2, this.y + this.h / 2, "#b2ffe4", 14, 190);
    return true;
  }

  receiveDamage(amount, direction, particles, audio) {
    if (this.invuln > 0) return false;
    if (this.blocking && this.energy > 0) {
      this.energy = Math.max(0, this.energy - 18);
      amount *= 0.35;
    }
    this.health = Math.max(0, this.health - amount);
    this.invuln = 0.85;
    this.hurtFlash = 0.28;
    this.vx = direction * 380;
    this.vy = -340;
    particles.burst(this.x + 20, this.y + 26, "#f09b73", 18, 230);
    audio.tone(75, 0.24, "sawtooth", -30);
    return true;
  }

  snapshot() {
    return {
      health: Math.round(this.health),
      maxHealth: this.maxHealth,
      energy: Math.round(this.energy),
      maxEnergy: this.maxEnergy,
      playerPosition: { x: Math.round(this.x), y: Math.round(this.y) },
      altarPosition: this.altarPosition
    };
  }

  render(ctx, time, combat) {
    for (const t of this.trail) {
      ctx.globalAlpha = t.life / 0.18 * 0.24;
      this.drawBody(ctx, t.x, t.y, t.dir, time, true);
    }
    ctx.globalAlpha = 1;
    this.drawBody(ctx, this.x, this.y, this.dir, time, false, combat);
  }

  drawBody(ctx, x, y, dir, time, ghost, combat) {
    ctx.save();
    ctx.translate(x + this.w / 2, y + this.h / 2);
    ctx.scale(dir, 1);
    const run = this.grounded && Math.abs(this.vx) > 25 ? Math.sin(this.anim) : 0;
    const bob = this.grounded ? Math.sin(this.anim * 0.5) * 1.5 : 0;
    if (this.hurtFlash > 0 && !ghost) ctx.globalAlpha = 0.55 + 0.45 * Math.sin(time * 60);

    ctx.fillStyle = ghost ? "#75dcb5" : "#7e3150";
    ctx.beginPath();
    ctx.moveTo(-7, -15);
    ctx.quadraticCurveTo(-24, 4, -17, 25 + run * 3);
    ctx.quadraticCurveTo(-2, 18, 7, 8);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = "#161e20";
    ctx.lineWidth = 8;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-6, 15);
    ctx.lineTo(-8 + run * 5, 27);
    ctx.moveTo(6, 15);
    ctx.lineTo(8 - run * 5, 27);
    ctx.stroke();

    ctx.fillStyle = ghost ? "#8ae8c2" : this.blocking ? "#2d5c65" : "#214a42";
    roundedRect(ctx, -12, -14 + bob, 24, 34, 7);
    ctx.fill();
    ctx.fillStyle = "#d0a35f";
    ctx.fillRect(-12, 8 + bob, 24, 4);

    ctx.strokeStyle = "#9b6245";
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(7, -7 + bob);
    ctx.lineTo(14, 8 + bob);
    ctx.stroke();

    ctx.fillStyle = "#a86c4c";
    ctx.beginPath();
    ctx.arc(0, -22 + bob, 12, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#201718";
    [[-9,-30],[-3,-34],[4,-34],[10,-29],[-12,-24],[-7,-36],[8,-35]].forEach(c => {
      ctx.beginPath();
      ctx.arc(c[0], c[1] + bob, 5.5, 0, Math.PI * 2);
      ctx.fill();
    });

    ctx.fillStyle = "#d9f8e9";
    ctx.beginPath();
    ctx.arc(7, -22 + bob, 1.5, 0, Math.PI * 2);
    ctx.fill();

    if (this.blocking && !ghost) {
      ctx.strokeStyle = this.parryWindow > 0 ? "rgba(160,255,226,.95)" : "rgba(104,215,255,.55)";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(20, 0, 22, -1.2, 1.2);
      ctx.stroke();
    }

    combat?.renderPlayerAttack(ctx);
    ctx.restore();
  }
};

function roundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
}
