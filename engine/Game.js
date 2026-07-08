{
window.Lumen = window.Lumen || {};
const WORLD = { width: 2400, height: 900, gravity: 2100 };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const DEFAULT_RUNTIME_SAVE = {
  id: 1,
  empty: false,
  name: "Raiz 1",
  playTime: 0,
  progress: 0,
  currentArea: "SantuÃ¡rio das RaÃ­zes",
  health: 100,
  maxHealth: 100,
  energy: 100,
  maxEnergy: 100,
  playerPosition: { x: 120, y: 420 },
  unlockedPowers: [],
  defeatedBosses: [],
  inventory: [],
  altarPosition: { x: 120, y: 420 }
};

window.Lumen.Game = class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.saveSystem = new window.Lumen.SaveSystem();
    this.settings = this.saveSystem.loadSettings(window.Lumen.DEFAULT_SETTINGS);
    this.input = new window.Lumen.InputManager(this.settings);
    this.audio = new window.Lumen.AudioManager(this.settings);
    this.ui = new window.Lumen.UIManager({
      overlay: document.querySelector("#overlay"),
      hud: document.querySelector("#hud"),
      healthFill: document.querySelector("#health-fill"),
      energyFill: document.querySelector("#energy-fill"),
      currentPower: document.querySelector("#current-power"),
      fpsCounter: document.querySelector("#fps-counter")
    });
    this.collision = new window.Lumen.CollisionSystem();
    this.camera = new window.Lumen.CameraSystem(WORLD);
    this.particles = new window.Lumen.ParticleSystem(WORLD);
    this.combat = new window.Lumen.CombatSystem(this.audio, this.particles, this.camera);
    this.view = { w: innerWidth, h: innerHeight };
    this.dpr = 1;
    this.state = "menu";
    this.time = 0;
    this.fps = 0;
    this.activeSlot = null;
    this.playTime = 0;
    this.currentArea = "SantuÃ¡rio das RaÃ­zes";
    this.platforms = this.createPlatforms();
    this.enemies = [];
    this.player = null;
    this.abilities = new window.Lumen.AbilityManager();
    this.flash = 0;

    this.bindUI();
    this.resize();
    addEventListener("resize", () => this.resize());
    this.applySettings();
    this.ui.mainMenu(this.saveSystem);
  }

  bindUI() {
    this.ui.bind({
      settings: this.settings,
      input: this.input,
      continue: () => {
        const save = this.saveSystem.getLastSave();
        if (save && !save.empty) this.loadGame(save.id);
        else this.startFromSave(DEFAULT_RUNTIME_SAVE);
      },
      newGame: slot => this.newGame(slot),
      loadGame: slot => this.loadGame(slot),
      saveSettings: () => this.saveSystem.saveSettings(this.settings),
      applySettings: () => this.applySettings(),
      backFromSettings: () => this.state === "paused" ? this.ui.pauseMenu() : this.ui.mainMenu(this.saveSystem),
      resume: () => this.resume(),
      manualSave: () => this.manualSave(),
      returnMenu: () => this.returnMenu(),
      respawnAtAltar: () => this.respawnAtAltar(),
      openLoad: () => this.ui.slotScreen(this.saveSystem, "load")
    });
  }

  resize() {
    this.view.w = innerWidth;
    this.view.h = innerHeight;
    this.dpr = Math.min(devicePixelRatio || 1, 2);
    this.canvas.width = Math.round(this.view.w * this.dpr);
    this.canvas.height = Math.round(this.view.h * this.dpr);
    this.canvas.style.width = `${this.view.w}px`;
    this.canvas.style.height = `${this.view.h}px`;
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  applySettings() {
    document.documentElement.style.filter = `brightness(${this.settings.video.brightness})`;
    this.audio.applySettings();
    if (this.settings.video.fullscreen && !document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else if (!this.settings.video.fullscreen && document.fullscreenElement) {
      document.exitFullscreen?.().catch(() => {});
    }
  }

  newGame(slot) {
    this.audio.init();
    const save = this.saveSystem.startNewGame(slot);
    this.startFromSave(save);
  }

  loadGame(slot) {
    this.audio.init();
    const save = this.saveSystem.loadGame(slot);
    this.startFromSave(save || { ...DEFAULT_RUNTIME_SAVE, id: slot || 1 });
  }

  startFromSave(save) {
    save = this.normalizeSave(save);
    this.activeSlot = save.id;
    this.playTime = save.playTime || 0;
    this.currentArea = save.currentArea || "SantuÃ¡rio das RaÃ­zes";
    this.player = new window.Lumen.Player(save);
    this.abilities = new window.Lumen.AbilityManager(save.unlockedPowers);
    this.enemies = this.createEnemies(save.defeatedBosses || []);
    this.centerCameraOnPlayer();
    this.flash = 0;
    this.state = "playing";
    this.ui.hideOverlay();
    this.ui.showHud(true);
    console.log("Game started");
    console.log("Player position", { x: this.player.x, y: this.player.y });
    console.log("Platforms", this.platforms.length);
    console.log("Enemies", this.enemies.length);
    console.log("Scene state", this.state);
    this.autoSave("entrada de Ã¡rea");
  }

  normalizeSave(save) {
    const fallback = structuredClone(DEFAULT_RUNTIME_SAVE);
    const safe = save && typeof save === "object" ? { ...fallback, ...save } : fallback;
    const pos = safe.playerPosition;
    if (!Number.isFinite(pos?.x) || !Number.isFinite(pos?.y)) safe.playerPosition = { x: 120, y: 420 };
    safe.playerPosition.x = clamp(safe.playerPosition.x, 0, WORLD.width - 38);
    safe.playerPosition.y = clamp(safe.playerPosition.y, 0, WORLD.height - 62);
    if (!Number.isFinite(safe.health) || safe.health <= 0) safe.health = safe.maxHealth || 100;
    if (!Number.isFinite(safe.energy)) safe.energy = safe.maxEnergy || 100;
    if (!Array.isArray(safe.unlockedPowers)) safe.unlockedPowers = [];
    if (!Array.isArray(safe.defeatedBosses)) safe.defeatedBosses = [];
    return safe;
  }

  centerCameraOnPlayer() {
    this.camera.x = clamp(this.player.x - this.view.w * 0.42, 0, Math.max(0, WORLD.width - this.view.w));
    this.camera.y = clamp(this.player.y - this.view.h * 0.58, 0, Math.max(0, WORLD.height - this.view.h));
  }

  createPlatforms() {
    return [
      { x: 0, y: 690, w: 2400, h: 210 },
      { x: 420, y: 560, w: 260, h: 28 },
      { x: 820, y: 470, w: 250, h: 28 },
      { x: 1220, y: 590, w: 310, h: 28 },
      { x: 1680, y: 500, w: 280, h: 28 }
    ];
  }

  createEnemies(defeatedBosses) {
    const list = [
      new window.Lumen.Enemy(760, 635, 620, 980),
      new window.Lumen.Enemy(1450, 635, 1260, 1660)
    ];
    return list.filter((enemy, index) => !defeatedBosses.includes(`enemy-${index}`));
  }

  loop(ts) {
    const dt = Math.min((ts - (this.lastTs || ts)) / 1000 || 0, 0.033);
    this.lastTs = ts;
    this.fps = this.fps * 0.9 + (1 / Math.max(dt, 0.001)) * 0.1;
    this.update(dt);
    this.render();
    this.input.endFrame();
    requestAnimationFrame(t => this.loop(t));
  }

  update(dt) {
    this.time += dt;
    this.input.update(dt);
    if (this.input.actionPressed("pause")) {
      if (this.state === "playing") this.pause();
      else if (this.state === "paused") this.resume();
    }
    if (this.state !== "playing") return;

    const step = this.combat.slowMo > 0 ? dt * 0.25 : dt;
    this.playTime += dt;
    this.player.update(this.input, WORLD, step, this.audio, this.particles);
    this.collision.resolveActor(this.player, this.platforms, step);
    this.player.x = clamp(this.player.x, 0, WORLD.width - this.player.w);
    if (this.player.y > WORLD.height + 150) this.player.receiveDamage(999, 0, this.particles, this.audio);

    for (const enemy of this.enemies) enemy.update(this.player, step, this.particles);
    this.combat.update(this.player, this.enemies, this.input, step);
    this.particles.update(step);
    this.camera.update(this.player, this.view, dt);
    this.updateAreaAndAutosave();
    this.ui.updateHud(this.player, this.abilities, this.settings.video.showFps, this.fps);
    this.flash = Math.max(0, this.flash - dt * 2.6);

    if (this.player.health <= 0) this.die();
  }

  updateAreaAndAutosave() {
    const areas = [
      [0, "SantuÃ¡rio das RaÃ­zes"], [1350, "Galeria dos Ancestrais"],
      [2000, "Clareira do Lúmen"]
    ];
    let area = areas[0][1];
    for (const [x, name] of areas) if (this.player.x >= x) area = name;
    if (area !== this.currentArea) {
      this.currentArea = area;
      this.autoSave("entrada de Ã¡rea");
    }
  }

  pause() {
    this.state = "paused";
    this.ui.pauseMenu();
  }

  resume() {
    this.state = "playing";
    this.ui.hideOverlay();
  }

  die() {
    this.state = "dead";
    this.ui.deathScreen();
  }

  respawnAtAltar() {
    this.player.health = this.player.maxHealth;
    this.player.energy = this.player.maxEnergy;
    this.player.x = this.player.altarPosition.x;
    this.player.y = this.player.altarPosition.y;
    this.player.vx = this.player.vy = 0;
    this.state = "playing";
    this.ui.hideOverlay();
  }

  returnMenu() {
    this.state = "menu";
    this.ui.showHud(false);
    this.ui.mainMenu(this.saveSystem);
  }

  manualSave() {
    if (!this.activeSlot) return;
    this.player.altarPosition = { x: Math.round(this.player.x), y: Math.round(this.player.y) };
    this.save("altar");
  }

  autoSave(reason) {
    if (!this.activeSlot) return;
    this.save(reason);
  }

  save(reason) {
    const defeatedBosses = this.enemies
      .map((enemy, index) => enemy.dead && enemy.important ? `enemy-${index}` : null)
      .filter(Boolean);
    this.saveSystem.saveGame(this.activeSlot, {
      ...this.player.snapshot(),
      name: `Raiz ${this.activeSlot}`,
      playTime: this.playTime,
      progress: Math.min(100, Math.round((this.player.x / WORLD.width) * 100)),
      currentArea: this.currentArea,
      unlockedPowers: this.abilities.unlockedKeys(),
      defeatedBosses,
      inventory: ["Fragmento de LÃºmen", "EssÃªncia temporÃ¡ria"],
      lastReason: reason
    });
  }

  render() {
    const ctx = this.ctx;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, this.view.w, this.view.h);
    this.drawBackground(ctx);
    if (!this.player) return;
    const shake = this.camera.offset();
    ctx.save();
    ctx.translate(-this.camera.x + shake.x, -this.camera.y + shake.y);
    this.drawWorld(ctx);
    for (const enemy of this.enemies) enemy.render(ctx, this.time);
    this.player.render(ctx, this.time, this.combat);
    this.particles.render(ctx, this.camera, this.time, this.view);
    ctx.restore();
    if (this.player.hurtFlash > 0) {
      ctx.fillStyle = `rgba(255,145,120,${this.player.hurtFlash * 0.42})`;
      ctx.fillRect(0, 0, this.view.w, this.view.h);
    }
  }

  drawBackground(ctx) {
    const g = ctx.createLinearGradient(0, 0, 0, this.view.h);
    g.addColorStop(0, "#071816");
    g.addColorStop(0.55, "#12332c");
    g.addColorStop(1, "#06110f");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, this.view.w, this.view.h);
    drawLayer(ctx, this.camera.x, this.view, 0.09, 0.62, "#0a211d", 210);
    drawLayer(ctx, this.camera.x, this.view, 0.18, 0.72, "#0b2722", 150);
    drawRuins(ctx, this.camera.x, this.view);
  }

  drawWorld(ctx) {
    for (const p of this.platforms) drawPlatform(ctx, p);
    drawAltar(ctx, 180, 650, this.time);
    drawAltar(ctx, 1800, 650, this.time);
  }
};

function drawLayer(ctx, cameraX, view, depth, basePct, color, amp) {
  const off = -(cameraX * depth) % 520;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, view.h);
  for (let x = off - 520; x < view.w + 520; x += 130) {
    const n = Math.sin((x + cameraX * depth) * 0.008) * amp * 0.35 + Math.sin((x + 200) * 0.003) * amp * 0.25;
    ctx.lineTo(x, view.h * basePct - n);
  }
  ctx.lineTo(view.w, view.h);
  ctx.fill();
}

function drawRuins(ctx, cameraX, view) {
  const off = -(cameraX * 0.28) % 900;
  ctx.fillStyle = "rgba(5,19,16,.72)";
  for (let x = off - 500; x < view.w + 500; x += 900) {
    ctx.fillRect(x + 160, view.h * 0.27, 55, view.h * 0.47);
    ctx.fillRect(x + 140, view.h * 0.25, 95, 20);
    ctx.beginPath();
    ctx.arc(x + 350, view.h * 0.52, 150, Math.PI, 0);
    ctx.lineTo(x + 500, view.h * 0.75);
    ctx.lineTo(x + 200, view.h * 0.75);
    ctx.fill();
  }
}

function drawPlatform(ctx, p) {
  const grad = ctx.createLinearGradient(0, p.y, 0, p.y + 110);
  grad.addColorStop(0, "#244d3d");
  grad.addColorStop(0.08, "#17372e");
  grad.addColorStop(1, "#091b17");
  ctx.fillStyle = grad;
  ctx.fillRect(p.x, p.y, p.w, p.h);
  ctx.fillStyle = "rgba(110,193,145,.28)";
  ctx.fillRect(p.x, p.y, p.w, 3);
}

function drawAltar(ctx, x, y, time) {
  ctx.fillStyle = "#122b25";
  ctx.fillRect(x - 28, y - 50, 56, 50);
  ctx.fillStyle = "#67f5c4";
  ctx.shadowColor = "#67f5c4";
  ctx.shadowBlur = 16;
  ctx.beginPath();
  ctx.arc(x, y - 60 + Math.sin(time * 3) * 4, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
}
}

