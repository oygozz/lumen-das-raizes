{
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;

window.Lumen = window.Lumen || {};
window.Lumen.CameraSystem = class CameraSystem {
  constructor(world) {
    this.world = world;
    this.x = 0;
    this.y = 0;
    this.shake = 0;
  }

  update(target, view, dt) {
    const tx = clamp(target.x - view.w * 0.42, 0, Math.max(0, this.world.width - view.w));
    const ty = clamp(target.y - view.h * 0.58, 0, Math.max(0, this.world.height - view.h));
    this.x = lerp(this.x, tx, 1 - Math.pow(0.0005, dt));
    this.y = lerp(this.y, ty, 1 - Math.pow(0.002, dt));
    this.shake *= Math.pow(0.02, dt);
  }

  addShake(amount) {
    this.shake = Math.max(this.shake, amount);
  }

  offset() {
    return {
      x: (Math.random() - 0.5) * this.shake,
      y: (Math.random() - 0.5) * this.shake
    };
  }
};
}
