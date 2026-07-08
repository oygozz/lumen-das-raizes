{
window.Lumen = window.Lumen || {};
window.Lumen.InputManager = class InputManager {
  constructor(settings) {
    this.settings = settings;
    this.down = new Set();
    this.pressed = new Set();
    this.released = new Set();
    this.hold = new Map();
    this.buffer = new Map();
    this.mouse = { x: 0, y: 0 };
    this.listeningFor = null;

    addEventListener("keydown", event => this.handleDown(event.code, event));
    addEventListener("keyup", event => this.handleUp(event.code, event));
    addEventListener("mousedown", event => this.handleDown(`Mouse${event.button}`, event));
    addEventListener("mouseup", event => this.handleUp(`Mouse${event.button}`, event));
    addEventListener("mousemove", event => {
      this.mouse.x = event.clientX;
      this.mouse.y = event.clientY;
    });
    addEventListener("contextmenu", event => event.preventDefault());
  }

  handleDown(code, event) {
    if (this.listeningFor) {
      this.settings.controls[this.listeningFor] = [code];
      const action = this.listeningFor;
      this.listeningFor = null;
      event?.preventDefault();
      this.onRemap?.(action, code);
      return;
    }
    if (!this.down.has(code)) {
      this.pressed.add(code);
      this.hold.set(code, 0);
      for (const action of ["jump", "dash", "attack"]) {
        if (this.isCodeForAction(code, action)) this.buffer.set(action, 0.14);
      }
    }
    this.down.add(code);
    if (["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Escape"].includes(code)) {
      event?.preventDefault();
    }
  }

  handleUp(code, event) {
    this.down.delete(code);
    this.released.add(code);
    this.hold.delete(code);
    if (code.startsWith("Mouse")) event?.preventDefault();
  }

  update(dt) {
    for (const code of this.down) this.hold.set(code, (this.hold.get(code) || 0) + dt);
    for (const [action, t] of this.buffer) {
      const next = t - dt;
      if (next <= 0) this.buffer.delete(action);
      else this.buffer.set(action, next);
    }
  }

  endFrame() {
    this.pressed.clear();
    this.released.clear();
  }

  consumeBuffer(action) {
    if (!this.buffer.has(action)) return false;
    this.buffer.delete(action);
    return true;
  }

  actionDown(action) {
    return this.codes(action).some(code => this.down.has(code));
  }

  actionPressed(action) {
    return this.codes(action).some(code => this.pressed.has(code));
  }

  actionReleased(action) {
    return this.codes(action).some(code => this.released.has(code));
  }

  actionHoldTime(action) {
    return Math.max(0, ...this.codes(action).map(code => this.hold.get(code) || 0));
  }

  axis() {
    return (this.actionDown("right") ? 1 : 0) - (this.actionDown("left") ? 1 : 0);
  }

  startRemap(action) {
    this.listeningFor = action;
  }

  label(action) {
    return this.codes(action).map(cleanCode).join(" / ");
  }

  codes(action) {
    return this.settings.controls[action] || [];
  }

  isCodeForAction(code, action) {
    return this.codes(action).includes(code);
  }
};
}

window.Lumen.cleanCode = function cleanCode(code) {
  return code
    .replace("Key", "")
    .replace("Arrow", "Seta ")
    .replace("Space", "Espaço")
    .replace("ShiftLeft", "Shift")
    .replace("ShiftRight", "Shift")
    .replace("Mouse0", "Mouse Esq.")
    .replace("Mouse2", "Mouse Dir.");
};
