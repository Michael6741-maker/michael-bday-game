export class AudioBus {
  constructor() {
    this.ctx = null;
    this.volume = 0.7;
  }

  ensure() {
    if (!this.ctx) this.ctx = new AudioContext();
    if (this.ctx.state === "suspended") this.ctx.resume();
    return this.ctx;
  }

  setVolume(v) {
    this.volume = v;
  }

  tone(freq, dur, type = "square", gain = 0.08, slide = 0) {
    const ctx = this.ensure();
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.value = freq;
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), ctx.currentTime + dur);
    g.gain.value = gain * this.volume;
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
    o.connect(g).connect(ctx.destination);
    o.start();
    o.stop(ctx.currentTime + dur);
  }

  noise(dur, gain = 0.12, hp = 400) {
    const ctx = this.ensure();
    const buffer = ctx.createBuffer(1, ctx.sampleRate * dur, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = "highpass";
    filter.frequency.value = hp;
    const g = ctx.createGain();
    g.gain.value = gain * this.volume;
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
    src.connect(filter).connect(g).connect(ctx.destination);
    src.start();
  }

  shoot(kind) {
    if (kind === "melee" || kind === "slash" || kind === "stab") return this.noise(0.08, 0.08, 800);
    if (kind === "saw") return this.tone(90, 0.08, "sawtooth", 0.05);
    if (kind === "flame") return this.noise(0.06, 0.05, 200);
    if (kind === "beam") return this.tone(880, 0.07, "sine", 0.04, 200);
    if (kind === "throw") return this.tone(240, 0.12, "triangle", 0.05, -80);
    if (kind === "heal") return this.tone(520, 0.18, "sine", 0.05, 180);
    if (kind === "hook") return this.tone(180, 0.16, "square", 0.05, 220);
    if (kind === "sniper" || kind === "bolt") {
      this.noise(0.18, 0.16, 200);
      this.tone(90, 0.2, "sawtooth", 0.08, -40);
      return;
    }
    if (kind === "shotgun" || kind === "pump") {
      this.noise(0.16, 0.18, 150);
      this.tone(70, 0.16, "square", 0.07);
      return;
    }
    this.noise(0.09, 0.12, 300);
    this.tone(140, 0.08, "square", 0.05, -60);
  }

  reload() {
    this.tone(320, 0.08, "triangle", 0.04);
    setTimeout(() => this.tone(210, 0.1, "triangle", 0.04), 180);
  }

  equip() {
    this.tone(180, 0.08, "triangle", 0.03, 80);
  }

  explode() {
    this.noise(0.35, 0.22, 80);
    this.tone(60, 0.3, "sawtooth", 0.08, -20);
  }

  hit() {
    this.tone(740, 0.05, "square", 0.03);
  }

  hurt() {
    this.tone(110, 0.16, "sawtooth", 0.06, -40);
  }
}
