// Synthesised WebAudio sounds — no audio files, no network.
// Water, splashes, reel clicks and a soft evening gamelan-ish pluck.

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.reelTimer = 0;
  }

  ensure() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === "suspended") this.ctx.resume();
    return this.ctx;
  }

  tone(freq, dur, type = "sine", gain = 0.12, slideTo = null, delay = 0) {
    const ctx = this.ensure();
    if (!ctx || this.muted) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
    amp.gain.setValueAtTime(gain, t0);
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(amp).connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  noise(dur, gain = 0.15, freq = 900, delay = 0) {
    const ctx = this.ensure();
    if (!ctx || this.muted) return;
    const t0 = ctx.currentTime + delay;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = freq;
    const amp = ctx.createGain();
    amp.gain.setValueAtTime(gain, t0);
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter).connect(amp).connect(ctx.destination);
    src.start(t0);
  }

  cast() { this.noise(0.35, 0.06, 2400); }
  plop() { this.tone(420, 0.18, "sine", 0.14, 140); this.noise(0.22, 0.10, 700); }
  nibble() { this.tone(660, 0.07, "triangle", 0.05); }
  bite() { this.tone(880, 0.12, "square", 0.07); this.tone(1174, 0.16, "square", 0.07, null, 0.09); this.noise(0.3, 0.14, 600); }
  hook() { this.noise(0.25, 0.16, 500); this.tone(196, 0.25, "triangle", 0.14, 98); }
  splash(big = false) { this.noise(big ? 0.55 : 0.3, big ? 0.2 : 0.12, 550); }
  snap() { this.tone(1400, 0.1, "sawtooth", 0.1, 300); this.noise(0.15, 0.1, 3000); }
  coin() { this.tone(1318, 0.09, "square", 0.05); this.tone(1760, 0.18, "square", 0.05, null, 0.07); }
  buy() { this.coin(); this.tone(880, 0.2, "triangle", 0.08, null, 0.12); }
  denied() { this.tone(160, 0.2, "square", 0.06, 120); }
  catchJingle(rare = false) {
    const notes = rare ? [523, 659, 784, 1046, 1318] : [523, 659, 784, 1046];
    notes.forEach((n, i) => this.tone(n, 0.32, "triangle", 0.1, null, i * 0.11));
    this.splash(true);
  }
  dayEnd() { [392, 523, 659, 784].forEach((n, i) => this.tone(n, 0.5, "triangle", 0.09, null, i * 0.16)); }

  reelTick(dt, tension) {
    this.reelTimer -= dt;
    if (this.reelTimer <= 0) {
      this.reelTimer = tension > 70 ? 0.05 : 0.09;
      this.tone(tension > 75 ? 1500 : 950, 0.03, "square", 0.025);
    }
  }
}
