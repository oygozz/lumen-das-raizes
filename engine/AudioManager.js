{
window.Lumen = window.Lumen || {};
window.Lumen.AudioManager = class AudioManager {
  constructor(settings) {
    this.settings = settings;
    this.ctx = null;
    this.master = null;
    this.music = null;
    this.sfx = null;
  }

  init() {
    if (this.ctx) {
      this.ctx.resume();
      this.applySettings();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.music = this.ctx.createGain();
    this.sfx = this.ctx.createGain();
    this.music.connect(this.master);
    this.sfx.connect(this.master);
    this.master.connect(this.ctx.destination);
    this.applySettings();
    this.startAmbient();
  }

  applySettings() {
    if (!this.ctx) return;
    this.master.gain.value = this.settings.audio.master;
    this.music.gain.value = this.settings.audio.music * 0.18;
    this.sfx.gain.value = this.settings.audio.sfx * 0.45;
  }

  startAmbient() {
    [55, 82.41, 110, 164.81].forEach((freq, i) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = i % 2 ? "sine" : "triangle";
      osc.frequency.value = freq;
      gain.gain.value = 0.15 / (i + 1);
      osc.connect(gain).connect(this.music);
      osc.start();
    });
  }

  tone(freq, duration = 0.12, type = "sine", slide = 0) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(20, freq + slide), now + duration);
    gain.gain.setValueAtTime(0.5, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain).connect(this.sfx);
    osc.start(now);
    osc.stop(now + duration);
  }
};
}
