// ============================================================
//  Motor de audio procedural (WebAudio): SFX + música synthwave
// ============================================================
const CHORDS = [
  { bass: 55.0, tones: [220.0, 261.63, 329.63, 440.0, 523.25], pad: [220.0, 261.63, 329.63, 440.0] }, // Am
  { bass: 43.65, tones: [174.61, 220.0, 261.63, 349.23, 440.0], pad: [174.61, 220.0, 261.63, 349.23] }, // F
  { bass: 65.41, tones: [261.63, 329.63, 392.0, 523.25, 659.25], pad: [261.63, 329.63, 392.0, 523.25] }, // C
  { bass: 49.0, tones: [196.0, 246.94, 293.66, 392.0, 493.88], pad: [196.0, 246.94, 293.66, 392.0] }, // G
];

const THROTTLE = {
  shoot_nova: 0.05, shoot_prisma: 0.05, shoot_tesla: 0.08, shoot_missile: 0.06, shoot_fusion: 0.05,
  shoot_riel: 0.05, shoot_metralla: 0.06, shoot_rocket: 0.2, drone: 0.2, droneShot: 0.08,
  hit: 0.04, explode: 0.045, explodeBig: 0.08, pickup: 0.03, shieldUp: 0.08, shieldHit: 0.1,
  emp: 0.2, dash: 0.15, bossAlarm: 0.5, sectorClear: 0.5, laserCharge: 0.3, deny: 0.15,
};

export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.sfxBus = null;
    this.musicBus = null;
    this.delayIn = null;
    this.noiseBuf = null;
    this.musicOn = true;
    this.sfxOn = true;
    this.mood = 'menu';
    this.musicTimer = null;
    this.step = 0;
    this.nextTime = 0;
    this.last = {};
  }

  // Debe llamarse tras un gesto del usuario
  init() {
    if (this.ctx) {
      this.resume();
      return;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      const ctx = new AC();
      this.ctx = ctx;

      this.master = ctx.createGain();
      this.master.gain.value = 0.85;
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -14;
      comp.knee.value = 18;
      comp.ratio.value = 5;
      comp.attack.value = 0.004;
      comp.release.value = 0.2;
      this.master.connect(comp);
      comp.connect(ctx.destination);

      this.sfxBus = ctx.createGain();
      this.sfxBus.gain.value = this.sfxOn ? 1 : 0;
      this.sfxBus.connect(this.master);

      this.musicBus = ctx.createGain();
      this.musicBus.gain.value = this.musicOn ? this.musicGain() : 0;
      this.musicBus.connect(this.master);

      // Eco para el arpegio
      this.delayIn = ctx.createGain();
      this.delayIn.gain.value = 1;
      const delay = ctx.createDelay(1.0);
      delay.delayTime.value = 0.24;
      const fb = ctx.createGain();
      fb.gain.value = 0.3;
      const wet = ctx.createGain();
      wet.gain.value = 0.3;
      this.delayIn.connect(delay);
      delay.connect(fb);
      fb.connect(delay);
      delay.connect(wet);
      wet.connect(this.musicBus);

      // Búfer de ruido blanco
      const len = Math.floor(ctx.sampleRate * 1.2);
      this.noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;

      this.startMusic();
    } catch (e) {
      this.ctx = null;
    }
  }

  resume() {
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  musicGain() {
    return this.mood === 'boss' ? 0.56 : this.mood === 'game' ? 0.5 : 0.4;
  }

  setMusic(on) {
    this.musicOn = !!on;
    if (this.ctx && this.musicBus) {
      this.musicBus.gain.setTargetAtTime(this.musicOn ? this.musicGain() : 0, this.ctx.currentTime, 0.06);
    }
  }

  setSfx(on) {
    this.sfxOn = !!on;
    if (this.ctx && this.sfxBus) {
      this.sfxBus.gain.setTargetAtTime(this.sfxOn ? 1 : 0, this.ctx.currentTime, 0.03);
    }
  }

  setMood(mood) {
    if (this.mood === mood) return;
    this.mood = mood;
    if (this.ctx && this.musicBus) {
      this.musicBus.gain.setTargetAtTime(this.musicOn ? this.musicGain() : 0, this.ctx.currentTime, 0.25);
    }
  }

  stepDur(mood = this.mood) {
    return mood === 'boss' ? 0.12 : mood === 'menu' ? 0.16 : 0.132;
  }

  // ---------------- Música ----------------
  startMusic() {
    if (!this.ctx || this.musicTimer) return;
    this.step = 0;
    this.nextTime = this.ctx.currentTime + 0.1;
    this.musicTimer = setInterval(() => this.scheduleMusic(), 50);
  }

  stopMusic() {
    if (this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  scheduleMusic() {
    const ctx = this.ctx;
    if (!ctx) return;
    if (!this.musicOn || !this.sfxBus || ctx.state !== 'running') {
      this.nextTime = ctx.currentTime + 0.06;
      return;
    }
    if (this.nextTime < ctx.currentTime - 0.25) this.nextTime = ctx.currentTime + 0.05;
    let guard = 0;
    while (this.nextTime < ctx.currentTime + 0.18 && guard++ < 8) {
      const dur = this.stepDur();
      try {
        this.scheduleStep(this.step, this.nextTime, dur);
      } catch (e) {
        /* nunca romper el audio por un error de scheduling */
      }
      this.step++;
      this.nextTime += dur;
    }
  }

  scheduleStep(step, t, dur) {
    const mood = this.mood;
    const out = this.musicBus;
    const bar = Math.floor(step / 16) % 4;
    const s = step % 16;
    const chord = CHORDS[bar];

    // Bajo
    const bassSteps = [0, 2, 3, 6, 8, 10, 11, 14];
    if (bassSteps.includes(s)) {
      const oct = s === 3 || s === 11 || s === 14 ? 2 : 1;
      this.mNote(t, 'sawtooth', chord.bass * oct, dur * 2.1, 0.08, 360, out, false);
      if (s === 0 || s === 8) this.mNote(t, 'sine', chord.bass, dur * 3.6, 0.12, 220, out, false);
    }

    // Arpegio
    const arpEvery = mood === 'menu' ? 2 : 1;
    if (s % arpEvery === 0) {
      const pat = [0, 2, 1, 3, 2, 4, 3, 1, 0, 2, 1, 3, 2, 4, 3, 2];
      const menuPat = [0, 1, 2, 3, 4, 3, 2, 1];
      const idx = mood === 'menu' ? menuPat[(s / 2) % 8] : pat[s];
      let f = chord.tones[idx];
      if (mood === 'boss') f *= 2;
      const vol = mood === 'menu' ? 0.032 : mood === 'boss' ? 0.05 : 0.042;
      this.mNote(t, mood === 'menu' ? 'sine' : 'triangle', f, dur * 1.7, vol, 4200, out, true);
      this.mNote(t, 'square', f * 0.5, dur * 0.85, vol * 0.32, 1500, out, true);
    }

    // Pad al inicio de cada compás
    if (s === 0) {
      for (const f of chord.pad) this.padNote(t, f, dur * 16, 0.026);
    }

    // Percusión
    if (mood !== 'menu') {
      if (s === 0 || s === 8 || (mood === 'boss' && s === 10)) this.kick(t);
      if (s === 4 || s === 12) this.snare(t);
      if (s % 2 === 0 || mood === 'boss') this.hat(t, s % 4 === 0 ? 0.032 : 0.018);
    }
  }

  mNote(t, type, freq, dur, vol, cutoff, dest, sendDelay) {
    const ctx = this.ctx;
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    let node = o;
    if (cutoff) {
      const f = ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = cutoff;
      f.Q.value = 1.2;
      o.connect(f);
      node = f;
    }
    node.connect(g);
    g.connect(dest);
    if (sendDelay && this.delayIn) g.connect(this.delayIn);
    o.start(t);
    o.stop(t + dur + 0.03);
  }

  padNote(t, freq, dur, vol) {
    const ctx = this.ctx;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.5);
    g.gain.setValueAtTime(vol, t + dur - 0.25);
    g.gain.linearRampToValueAtTime(0.0001, t + dur);
    const flt = ctx.createBiquadFilter();
    flt.type = 'lowpass';
    flt.frequency.value = 900;
    flt.Q.value = 0.6;
    for (const det of [-6, 7]) {
      const o = ctx.createOscillator();
      o.type = 'sawtooth';
      o.frequency.value = freq;
      o.detune.value = det;
      o.connect(flt);
      o.start(t);
      o.stop(t + dur + 0.05);
    }
    flt.connect(g);
    g.connect(this.musicBus);
  }

  kick(t) {
    const ctx = this.ctx;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(150, t);
    o.frequency.exponentialRampToValueAtTime(42, t + 0.16);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.3, t + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
    o.connect(g);
    g.connect(this.musicBus);
    o.start(t);
    o.stop(t + 0.22);
  }

  snare(t) {
    this.mNoise(t, 0.14, 0.085, 1700, 1400, 0.8, 'bandpass');
  }

  hat(t, vol) {
    this.mNoise(t, 0.035, vol, 7500, 6500, 0.7, 'highpass');
  }

  mNoise(t, dur, vol, f0, f1, q, type) {
    const ctx = this.ctx;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    src.loop = true;
    const flt = ctx.createBiquadFilter();
    flt.type = type;
    flt.Q.value = q;
    flt.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) flt.frequency.exponentialRampToValueAtTime(f1, t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(flt);
    flt.connect(g);
    g.connect(this.musicBus);
    src.start(t, Math.random() * 0.4);
    src.stop(t + dur + 0.03);
  }

  // ---------------- SFX ----------------
  play(name) {
    if (!this.ctx || !this.sfxOn || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const min = THROTTLE[name] ?? 0;
    if (now - (this.last[name] ?? -99) < min) return;
    this.last[name] = now;
    try {
      this.sfx(name, now);
    } catch (e) {
      /* ignorar errores puntuales de audio */
    }
  }

  tone(t, f0, f1, dur, type = 'sine', vol = 0.1, attack = 0.005) {
    const ctx = this.ctx;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(Math.max(20, f0), t);
    if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g);
    g.connect(this.sfxBus);
    o.start(t);
    o.stop(t + dur + 0.03);
  }

  noise(t, dur, vol, f0, f1, q = 1, type = 'lowpass', attack = 0.004) {
    const ctx = this.ctx;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    src.loop = true;
    const flt = ctx.createBiquadFilter();
    flt.type = type;
    flt.Q.value = q;
    flt.frequency.setValueAtTime(Math.max(20, f0), t);
    if (f1 !== f0) flt.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(flt);
    flt.connect(g);
    g.connect(this.sfxBus);
    src.start(t, Math.random() * 0.4);
    src.stop(t + dur + 0.03);
  }

  sfx(name, t) {
    switch (name) {
      case 'shoot_nova':
        this.tone(t, 880, 380, 0.075, 'square', 0.034);
        this.tone(t, 1760, 760, 0.05, 'triangle', 0.022);
        break;
      case 'shoot_prisma':
        this.tone(t, 1500, 320, 0.13, 'sawtooth', 0.045);
        this.tone(t, 2600, 1200, 0.07, 'triangle', 0.036);
        break;
      case 'shoot_missile':
        this.noise(t, 0.14, 0.06, 700, 2400, 1.5, 'bandpass');
        this.tone(t, 220, 520, 0.11, 'sawtooth', 0.036);
        break;
      case 'shoot_tesla':
        this.noise(t, 0.05, 0.05, 2600, 1800, 5, 'bandpass');
        this.tone(t, 1900, 800, 0.05, 'square', 0.02);
        break;
      case 'shoot_fusion':
        this.tone(t, 150, 48, 0.3, 'sawtooth', 0.1);
        this.noise(t, 0.22, 0.07, 700, 120, 1, 'lowpass');
        break;
      case 'shoot_riel':
        this.tone(t, 2400, 180, 0.16, 'sawtooth', 0.05);
        this.tone(t, 1200, 90, 0.2, 'square', 0.03);
        this.noise(t, 0.12, 0.05, 3000, 700, 2, 'bandpass');
        break;
      case 'shoot_metralla':
        this.noise(t, 0.14, 0.11, 1600, 420, 1.2, 'bandpass');
        this.tone(t, 180, 70, 0.16, 'square', 0.055);
        break;
      case 'shoot_rocket':
        this.noise(t, 0.32, 0.12, 500, 2600, 1.4, 'bandpass', 0.01);
        this.tone(t, 140, 520, 0.24, 'sawtooth', 0.06);
        this.tone(t + 0.04, 90, 40, 0.3, 'sine', 0.12);
        break;
      case 'drone':
        this.tone(t, 520, 780, 0.09, 'triangle', 0.09);
        this.tone(t + 0.09, 780, 1040, 0.12, 'triangle', 0.08);
        break;
      case 'droneShot':
        this.tone(t, 1250, 720, 0.05, 'triangle', 0.035);
        break;
      case 'hit':
        this.noise(t, 0.035, 0.05, 2200, 1400, 2, 'bandpass');
        this.tone(t, 340, 180, 0.035, 'square', 0.022);
        break;
      case 'explode':
        this.noise(t, 0.32, 0.18, 1500, 90, 0.8, 'lowpass');
        this.tone(t, 130, 36, 0.34, 'sine', 0.2);
        break;
      case 'explodeBig':
        this.noise(t, 0.7, 0.28, 1000, 60, 0.8, 'lowpass');
        this.tone(t, 100, 26, 0.75, 'sine', 0.32);
        this.noise(t + 0.12, 0.5, 0.16, 500, 60, 0.8, 'lowpass');
        break;
      case 'pickup':
        this.tone(t, 660, 660, 0.09, 'triangle', 0.09);
        this.tone(t + 0.06, 880, 880, 0.09, 'triangle', 0.09);
        this.tone(t + 0.12, 1320, 1320, 0.14, 'triangle', 0.09);
        break;
      case 'shieldUp':
        this.tone(t, 420, 420, 0.14, 'sine', 0.13);
        this.tone(t + 0.07, 640, 640, 0.16, 'sine', 0.12);
        this.tone(t + 0.14, 960, 960, 0.2, 'triangle', 0.08);
        break;
      case 'shieldHit':
        this.tone(t, 900, 200, 0.22, 'triangle', 0.15);
        this.noise(t, 0.09, 0.06, 2400, 1200, 2, 'bandpass');
        this.tone(t, 140, 60, 0.18, 'square', 0.055);
        break;
      case 'emp':
        this.tone(t, 60, 28, 0.8, 'sine', 0.34);
        this.noise(t, 0.65, 0.2, 250, 3800, 1.2, 'bandpass');
        this.tone(t, 240, 1900, 0.32, 'sawtooth', 0.065);
        this.tone(t + 0.05, 1200, 200, 0.5, 'triangle', 0.065);
        break;
      case 'dash':
        this.noise(t, 0.18, 0.09, 450, 2600, 1.4, 'bandpass');
        break;
      case 'playerDie':
        this.noise(t, 0.85, 0.34, 1700, 60, 0.8, 'lowpass');
        this.tone(t, 380, 30, 0.9, 'sawtooth', 0.18);
        this.tone(t, 180, 24, 0.7, 'square', 0.1);
        break;
      case 'bossAlarm':
        for (let i = 0; i < 3; i++) {
          this.tone(t + i * 0.62, 466, 466, 0.3, 'square', 0.065, 0.02);
          this.tone(t + i * 0.62 + 0.31, 349, 349, 0.3, 'square', 0.065, 0.02);
        }
        break;
      case 'bossDown':
        this.noise(t, 1.4, 0.32, 1200, 50, 0.8, 'lowpass');
        this.tone(t, 140, 22, 1.4, 'sine', 0.34);
        this.tone(t, 440, 880, 0.5, 'triangle', 0.08);
        this.noise(t + 0.25, 0.9, 0.22, 800, 60, 0.8, 'lowpass');
        this.noise(t + 0.55, 0.9, 0.2, 700, 60, 0.8, 'lowpass');
        break;
      case 'laserCharge':
        this.tone(t, 200, 1300, 0.8, 'sawtooth', 0.045, 0.1);
        break;
      case 'laserFire':
        this.noise(t, 0.85, 0.14, 3200, 600, 3, 'bandpass');
        this.tone(t, 880, 220, 0.8, 'sawtooth', 0.06);
        break;
      case 'sectorClear':
        [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => this.tone(t + i * 0.085, f, f, 0.2, 'triangle', 0.085));
        this.tone(t + 0.36, 1046.5, 1046.5, 0.45, 'triangle', 0.06);
        break;
      case 'sectorStart':
        this.tone(t, 196, 392, 0.28, 'triangle', 0.085);
        this.tone(t + 0.1, 294, 587, 0.3, 'sine', 0.055);
        break;
      case 'gameOver':
        [392, 329.63, 261.63, 196, 164.81].forEach((f, i) => {
          this.tone(t + i * 0.2, f, f, 0.38, 'triangle', 0.1);
          this.tone(t + i * 0.2, f / 2, f / 2, 0.42, 'sawtooth', 0.035);
        });
        this.tone(t + 1.05, 82.41, 55, 0.7, 'sine', 0.14);
        break;
      case 'life':
        [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => this.tone(t + i * 0.07, f, f, 0.16, 'triangle', 0.085));
        break;
      case 'ui':
        this.tone(t, 720, 960, 0.05, 'triangle', 0.06);
        break;
      case 'deny':
        this.tone(t, 190, 130, 0.14, 'square', 0.06);
        break;
      case 'freeze':
        this.noise(t, 0.35, 0.08, 4200, 900, 4, 'bandpass');
        this.tone(t, 1800, 420, 0.32, 'sine', 0.07);
        this.tone(t + 0.05, 1200, 300, 0.28, 'triangle', 0.045);
        break;
      default:
        break;
    }
  }
}
