{
const dist = (a, b) => Math.hypot((a.x + a.w / 2) - (b.x + b.w / 2), (a.y + a.h / 2) - (b.y + b.h / 2));

window.Lumen = window.Lumen || {};
window.Lumen.Enemy = class Enemy {
  constructor(x, y, min, max, important = false) {
    this.spawn = { x, y };
    this.x = x;
    this.y = y;
    this.w = 46;
    this.h = 55;
    this.min = min;
    this.max = max;
    this.homeMin = min;
    this.homeMax = max;
    this.vx = 45;
    this.vy = 0;
    this.health = important ? 6 : 3;
    this.maxHealth = this.health;
    this.state = "patrol";
    this.stateTimer = 0;
    this.attackTimer = 0;
    this.attackCooldown = 0;
    this.hurt = 0;
    this.dead = false;
    this.important = important;
    this.phase = Math.random() * 6;
    this.dropTimer = 0;
  }

  get bounds() {
    return { x: this.x, y: this.y, w: this.w, h: this.h };
  }

  update(player, dt, particles) {
    if (this.dead) {
      this.dropTimer -= dt;
      return;
    }
    this.phase += dt * 3;
    this.hurt = Math.max(0, this.hurt - dt);
    this.attackCooldown = Math.max(0, this.attackCooldown - dt);
    this.stateTimer = Math.max(0, this.stateTimer - dt);

    if (this.hurt > 0) return;
    const d = dist(this, player);
    if (this.state !== "stunned" && d < 290 && Math.abs(player.y - this.y) < 120) this.state = "chasing";
    if (this.state === "chasing" && d > 480) this.state = "returning";
    if (this.state === "chasing" && d < 58 && this.attackCooldown <= 0) {
      this.state = "attacking";
      this.attackTimer = 0.34;
      this.attackCooldown = 1.05;
    }

    switch (this.state) {
      case "idle":
        if (this.stateTimer <= 0) this.state = "patrol";
        break;
      case "patrol":
        this.x += this.vx * dt;
        if (this.x < this.min) { this.x = this.min; this.vx = Math.abs(this.vx); }
        if (this.x + this.w > this.max) { this.x = this.max - this.w; this.vx = -Math.abs(this.vx); }
        break;
      case "investigating":
        this.x += Math.sign(player.x - this.x) * 35 * dt;
        if (this.stateTimer <= 0) this.state = "patrol";
        break;
      case "chasing":
        this.x += Math.sign(player.x - this.x) * 90 * dt;
        break;
      case "attacking":
        this.attackTimer -= dt;
        if (this.attackTimer <= 0) this.state = "chasing";
        break;
      case "stunned":
        if (this.stateTimer <= 0) this.state = "patrol";
        break;
      case "returning":
        this.x += Math.sign(this.spawn.x - this.x) * 70 * dt;
        if (Math.abs(this.x - this.spawn.x) < 10) this.state = "patrol";
        break;
    }

    if (this.state === "attacking" && Math.abs(this.attackTimer - 0.18) < dt) {
      particles.burst(this.x + this.w / 2, this.y + 22, "#ffcf72", 8, 120);
    }
  }

  attackHitbox() {
    if (this.state !== "attacking" || this.attackTimer > 0.23 || this.attackTimer < 0.1) return null;
    const dir = this.vx >= 0 ? 1 : -1;
    return { x: dir > 0 ? this.x + 26 : this.x - 46, y: this.y + 10, w: 66, h: 38 };
  }

  takeDamage(amount, knockback, parried = false) {
    this.health -= amount;
    this.vx = knockback;
    this.hurt = 0.18;
    if (parried) {
      this.state = "stunned";
      this.stateTimer = 1.1;
    }
    if (this.health <= 0) {
      this.dead = true;
      this.state = "dead";
      this.dropTimer = 5;
    }
  }

  render(ctx, time) {
    if (this.dead && this.dropTimer <= 0) return;
    if (this.dead) {
      ctx.globalAlpha = Math.max(0, this.dropTimer / 5);
      ctx.fillStyle = "#a8f5d5";
      ctx.shadowColor = "#67f5c4";
      ctx.shadowBlur = 18;
      ctx.beginPath();
      ctx.arc(this.x + 22, this.y + 24 + Math.sin(time * 5) * 8, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.shadowBlur = 0;
      return;
    }

    ctx.save();
    ctx.translate(this.x + this.w / 2, this.y + this.h / 2 + Math.sin(this.phase) * 2);
    if (this.hurt > 0) ctx.globalAlpha = 0.6 + 0.4 * Math.sin(time * 50);
    if (this.state === "stunned") ctx.rotate(Math.sin(time * 18) * 0.08);

    ctx.fillStyle = this.important ? "#241119" : "#0a1714";
    ctx.beginPath();
    ctx.moveTo(-20, 25);
    ctx.quadraticCurveTo(-31, -5, -18, -24);
    ctx.quadraticCurveTo(0, -40, 18, -24);
    ctx.quadraticCurveTo(31, -5, 20, 25);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = this.state === "stunned" ? "#8effcf" : "#c89552";
    ctx.shadowColor = ctx.fillStyle;
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.ellipse(-7, -8, 3, 2, 0, 0, Math.PI * 2);
    ctx.ellipse(7, -8, 3, 2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;

    if (this.state === "attacking") {
      ctx.strokeStyle = "rgba(255,207,114,.58)";
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(0, 0, 35, -0.35, 0.55);
      ctx.stroke();
    }
    ctx.restore();
  }
};
}
