{
window.Lumen = window.Lumen || {};
window.Lumen.CombatSystem = class CombatSystem {
  constructor(audio, particles, camera) {
    this.audio = audio;
    this.particles = particles;
    this.camera = camera;
    this.combo = 0;
    this.comboTimer = 0;
    this.attack = null;
    this.chargeStart = null;
    this.slowMo = 0;
    this.hitIds = new Set();
  }

  update(player, enemies, input, dt) {
    this.comboTimer = Math.max(0, this.comboTimer - dt);
    if (this.comboTimer <= 0 && !this.attack) this.combo = 0;
    this.slowMo = Math.max(0, this.slowMo - dt);

    if (input.actionPressed("attack")) this.chargeStart = 0;
    if (input.actionDown("attack") && this.chargeStart !== null) this.chargeStart += dt;
    if (input.actionReleased("attack")) {
      const charged = this.chargeStart ?? 0;
      this.chargeStart = null;
      if (charged > 0.45) this.startCharged(player);
      else this.startAttack(player, input.actionDown("down"));
    }

    if (this.attack) {
      this.attack.timer -= dt;
      if (this.attack.timer <= 0) {
        this.attack = null;
        this.hitIds.clear();
      } else {
        this.checkHits(player, enemies);
      }
    }

    for (const enemy of enemies) {
      const hit = enemy.attackHitbox();
      if (!hit || enemy._hitThisSwing) continue;
      if (!window.Lumen.rectsOverlap(hit, player.bounds)) continue;
      enemy._hitThisSwing = true;
      if (player.parryWindow > 0) {
        enemy.takeDamage(1, player.dir * 260, true);
        this.slowMo = 0.1;
        this.camera.addShake(9);
        this.particles.burst(enemy.x + 22, enemy.y + 22, "#c9ffe9", 26, 260);
        this.audio.tone(520, 0.22, "triangle", 260);
      } else {
        player.receiveDamage(16, enemy.x < player.x ? 1 : -1, this.particles, this.audio);
        this.camera.addShake(8);
      }
    }
    for (const enemy of enemies) {
      if (enemy.state !== "attacking") enemy._hitThisSwing = false;
    }
  }

  startAttack(player, downHeld) {
    if (this.attack) return;
    const airborne = !player.grounded;
    if (airborne && downHeld) {
      this.attack = { kind: "down", timer: 0.32, total: 0.32, damage: 3, knock: 150, hitbox: () => ({ x: player.x - 8, y: player.y + 45, w: player.w + 16, h: 55 }) };
      player.vy = 600;
    } else if (airborne) {
      this.attack = { kind: "air", timer: 0.26, total: 0.26, damage: 2, knock: 210, hitbox: () => ({ x: player.dir > 0 ? player.x + 18 : player.x - 56, y: player.y + 6, w: 76, h: 54 }) };
    } else {
      this.combo = (this.combo % 4) + 1;
      const data = [
        null,
        { kind: "quick", damage: 1, total: 0.2, knock: 180, w: 62, h: 42 },
        { kind: "horizontal", damage: 2, total: 0.26, knock: 230, w: 80, h: 46 },
        { kind: "spin", damage: 2, total: 0.34, knock: 180, w: 96, h: 62 },
        { kind: "finisher", damage: 4, total: 0.42, knock: 360, w: 96, h: 58 }
      ][this.combo];
      this.attack = {
        ...data,
        timer: data.total,
        hitbox: () => ({ x: player.dir > 0 ? player.x + 24 : player.x - data.w + 14, y: player.y + 8, w: data.w, h: data.h })
      };
      this.comboTimer = 0.75;
    }
    this.audio.tone(170 + this.combo * 40, 0.08, "sawtooth", 220);
  }

  startCharged(player) {
    if (this.attack) return;
    this.combo = 0;
    this.attack = {
      kind: "charged",
      timer: 0.48,
      total: 0.48,
      damage: 6,
      knock: 440,
      hitbox: () => ({ x: player.dir > 0 ? player.x + 10 : player.x - 92, y: player.y - 6, w: 120, h: 76 })
    };
    this.camera.addShake(5);
    this.audio.tone(90, 0.24, "triangle", 460);
    this.particles.burst(player.x + player.w / 2, player.y + 26, "#f6d786", 18, 200);
  }

  checkHits(player, enemies) {
    const hb = this.attack.hitbox();
    for (const enemy of enemies) {
      if (enemy.dead || this.hitIds.has(enemy)) continue;
      if (!window.Lumen.rectsOverlap(hb, enemy.bounds)) continue;
      this.hitIds.add(enemy);
      enemy.takeDamage(this.attack.damage, player.dir * this.attack.knock);
      this.camera.addShake(this.attack.damage * 2.2);
      this.particles.burst(enemy.x + enemy.w / 2, enemy.y + enemy.h / 2, this.attack.kind === "charged" ? "#f6d786" : "#dcbd73", 14 + this.attack.damage * 3, 220);
      this.audio.tone(95, 0.1, "square", 65);
    }
  }

  renderPlayerAttack(ctx) {
    if (!this.attack) {
      if (this.chargeStart > 0.15) {
        ctx.strokeStyle = `rgba(246,215,134,${Math.min(0.8, this.chargeStart)})`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, 24 + this.chargeStart * 18, 0, Math.PI * 2);
        ctx.stroke();
      }
      return;
    }
    const p = 1 - this.attack.timer / this.attack.total;
    ctx.save();
    ctx.strokeStyle = this.attack.kind === "charged" ? "rgba(246,215,134,.85)" : "rgba(120,255,210,.62)";
    ctx.shadowColor = ctx.strokeStyle;
    ctx.shadowBlur = 16;
    ctx.lineWidth = this.attack.kind === "finisher" || this.attack.kind === "charged" ? 12 : 8;
    ctx.beginPath();
    if (this.attack.kind === "down") ctx.arc(0, 30, 42, Math.PI * 0.15, Math.PI * 0.85);
    else ctx.arc(4, 2, 38 + this.attack.damage * 5, -1.1 + p * 2.4, -0.45 + p * 2.4);
    ctx.stroke();
    ctx.restore();
  }
};
}
