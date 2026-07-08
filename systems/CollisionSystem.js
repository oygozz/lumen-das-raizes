{
window.Lumen = window.Lumen || {};
window.Lumen.rectsOverlap = (a, b) =>
  a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

window.Lumen.CollisionSystem = class CollisionSystem {
  resolveActor(actor, platforms, dt) {
    const oldX = actor.x;
    const oldY = actor.y;
    actor.x += actor.vx * dt;
    for (const p of platforms) {
      if (window.Lumen.rectsOverlap(actor.bounds, p)) {
        if (actor.vx > 0) actor.x = p.x - actor.w;
        if (actor.vx < 0) actor.x = p.x + p.w;
        actor.vx = 0;
      }
    }

    actor.y += actor.vy * dt;
    actor.grounded = false;
    for (const p of platforms) {
      if (!window.Lumen.rectsOverlap(actor.bounds, p)) continue;
      if (actor.vy >= 0 && oldY + actor.h <= p.y + 8) {
        actor.y = p.y - actor.h;
        actor.vy = 0;
        actor.grounded = true;
      } else if (actor.vy < 0) {
        actor.y = p.y + p.h;
        actor.vy = 0;
      }
    }

    actor.lastX = oldX;
    actor.lastY = oldY;
  }
};
}
