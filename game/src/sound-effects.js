// sound-effects.js — tiny synthesized WebAudio cues; no audio files, works offline.
export class SoundEffects {
  constructor() { this.ctx = null; this.muted = false; }
  ensure() {
    if (!this.ctx) { try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { this.ctx = null; } }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  }
  tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
    if (this.muted || !this.ctx) return;
    const t = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator(), g = this.ctx.createGain();
    osc.type = type; osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(g).connect(this.ctx.destination); osc.start(t); osc.stop(t + dur + 0.02);
  }
  select() { this.tone(660, 0.07, 'triangle', 0.06); }
  move() { this.tone(300, 0.12, 'triangle', 0.05, 420); }
  swing() { this.tone(900, 0.1, 'sawtooth', 0.04, 300); }
  hit() { this.tone(160, 0.16, 'square', 0.1, 70); }
  crit() { this.tone(1200, 0.2, 'square', 0.09, 2400); this.tone(180, 0.25, 'square', 0.12, 60, 0.02); }
  miss() { this.tone(500, 0.14, 'sine', 0.05, 900); }
  heal() { [523, 659, 784].forEach((f, i) => this.tone(f, 0.18, 'sine', 0.07, null, i * 0.09)); }
  mark() { this.tone(1046, 0.12, 'triangle', 0.08); this.tone(1568, 0.16, 'triangle', 0.07, null, 0.08); }
  death() { this.tone(400, 0.4, 'sawtooth', 0.07, 60); }
  victory() { [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.3, 'triangle', 0.1, null, i * 0.14)); }
  defeat() { [392, 330, 262, 196].forEach((f, i) => this.tone(f, 0.35, 'triangle', 0.09, null, i * 0.16)); }
}
