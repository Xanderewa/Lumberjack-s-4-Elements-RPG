/**
 * Procedural Web Audio Sound & Music Engine for Lumberjack's Quest
 * Zero external audio assets, zero loading latency, offline & Android APK ready.
 */

export type MusicTheme = 'village' | 'dungeon' | 'boss';

const MUSIC_MUTE_KEY = 'lumberjacks_quest_music_muted_v1';

class SoundEngine {
  private ctx: AudioContext | null = null;
  public isMuted: boolean = false;
  public isMusicMuted: boolean = false;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private musicTimer: number | null = null;
  private musicStep: number = 0;
  private musicTheme: MusicTheme = 'village';
  private musicPlaying: boolean = false;
  private lastFootstepMs: number = 0;

  constructor() {
    try {
      if (typeof localStorage !== 'undefined') {
        this.isMusicMuted = localStorage.getItem(MUSIC_MUTE_KEY) === '1';
      }
    } catch {
      this.isMusicMuted = false;
    }
  }

  private init() {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = this.isMuted ? 0 : 0.35;
        this.masterGain.connect(this.ctx.destination);

        this.musicGain = this.ctx.createGain();
        this.musicGain.gain.value = this.isMuted || this.isMusicMuted ? 0 : 0.14;
        this.musicGain.connect(this.ctx.destination);
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
  }

  public unlock() {
    if (this.isMuted) return;
    this.init();
    if (!this.musicPlaying && !this.isMusicMuted) {
      this.startMusic(this.musicTheme);
    }
  }

  public setMute(muted: boolean) {
    this.isMuted = muted;
    if (this.masterGain) {
      this.masterGain.gain.value = muted ? 0 : 0.35;
    }
    if (this.musicGain) {
      this.musicGain.gain.value = muted || this.isMusicMuted ? 0 : 0.14;
    }
  }

  public toggleMute(): boolean {
    this.setMute(!this.isMuted);
    return this.isMuted;
  }

  public setMusicMuted(muted: boolean) {
    this.isMusicMuted = muted;
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(MUSIC_MUTE_KEY, muted ? '1' : '0');
      }
    } catch {
      // Ignore storage failures
    }
    if (this.musicGain) {
      this.musicGain.gain.value = this.isMuted || muted ? 0 : 0.14;
    }
    if (!muted && !this.musicPlaying) {
      this.startMusic(this.musicTheme);
    }
  }

  public toggleMusic(): boolean {
    this.setMusicMuted(!this.isMusicMuted);
    return this.isMusicMuted;
  }

  public setMusicTheme(theme: MusicTheme) {
    if (this.musicTheme === theme) return;
    this.musicTheme = theme;
    this.musicStep = 0;
  }

  public setMusicVolumeScale(scale: number) {
    if (!this.musicGain || !this.ctx) return;
    const target = this.isMuted || this.isMusicMuted ? 0 : Math.max(0, Math.min(0.22, 0.14 * scale));
    this.musicGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.12);
  }

  public startMusic(theme: MusicTheme = 'village') {
    this.musicTheme = theme;
    if (this.musicPlaying) return;
    if (typeof window === 'undefined') return;
    this.musicPlaying = true;
    this.musicTimer = window.setInterval(() => {
      if (this.isMuted || this.isMusicMuted || !this.ctx || !this.musicGain || this.ctx.state !== 'running') {
        return;
      }
      this.playMusicBeat();
    }, 340);
  }

  public stopMusic() {
    this.musicPlaying = false;
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType,
    volume: number,
    target: AudioNode,
    delay = 0
  ) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(volume, t + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0008, t + duration);
    osc.connect(gain);
    gain.connect(target);
    osc.start(t);
    osc.stop(t + duration + 0.03);
  }

  private playMusicBeat() {
    if (!this.ctx || !this.musicGain) return;
    const step = this.musicStep++;

    if (this.musicTheme === 'village') {
      // Cozy Terraria/Minecraft-inspired D-major / B-minor pastoral lute arpeggio
      const melody = [
        293.66, 369.99, 440.0, 587.33, 440.0, 369.99, 329.63, 440.0,
        246.94, 293.66, 369.99, 493.88, 369.99, 293.66, 220.0, 329.63,
        196.0, 293.66, 392.0, 493.88, 392.0, 329.63, 293.66, 246.94,
        220.0, 277.18, 329.63, 440.0, 369.99, 329.63, 293.66, 0,
      ];
      const bass = [146.83, 123.47, 98.0, 110.0];
      const note = melody[step % melody.length];
      if (note > 0) {
        this.playTone(note, 0.52, 'triangle', 0.24, this.musicGain);
        if (step % 4 === 0) {
          this.playTone(note * 2, 0.28, 'sine', 0.07, this.musicGain, 0.08);
        }
      }
      if (step % 8 === 0) {
        const b = bass[Math.floor(step / 8) % bass.length];
        this.playTone(b, 1.8, 'sine', 0.34, this.musicGain);
      }
    } else if (this.musicTheme === 'dungeon') {
      // Mysterious subterranean minor harp + dark fifth drone
      const melody = [
        220.0, 0, 261.63, 329.63, 0, 293.66, 246.94, 0,
        196.0, 0, 233.08, 293.66, 0, 261.63, 220.0, 0,
      ];
      const bass = [110.0, 98.0];
      const note = melody[step % melody.length];
      if (note > 0) {
        this.playTone(note, 0.65, 'sine', 0.22, this.musicGain);
        this.playTone(note * 1.5, 0.38, 'triangle', 0.06, this.musicGain, 0.1);
      }
      if (step % 8 === 0) {
        const b = bass[Math.floor(step / 8) % bass.length];
        this.playTone(b, 2.2, 'triangle', 0.28, this.musicGain);
      }
    } else {
      // Boss battle driving heroic rhythm
      const riff = [
        146.83, 146.83, 220.0, 146.83, 174.61, 146.83, 261.63, 220.0,
        130.81, 130.81, 196.0, 130.81, 164.81, 130.81, 220.0, 196.0,
      ];
      const note = riff[step % riff.length];
      this.playTone(note, 0.24, 'sawtooth', 0.14, this.musicGain);
      if (step % 2 === 0) {
        this.playTone(note * 2, 0.22, 'triangle', 0.18, this.musicGain);
      }
      if (step % 4 === 0) {
        this.playTone(note * 0.5, 0.35, 'sine', 0.36, this.musicGain);
      }
    }
  }

  // --- Sound Effects ---

  public playUiClick() {
    if (this.isMuted) return;
    this.init();
    if (!this.ctx || !this.masterGain) return;
    this.playTone(620, 0.06, 'sine', 0.14, this.masterGain);
  }

  public playEquip() {
    if (this.isMuted) return;
    this.init();
    if (!this.ctx || !this.masterGain) return;
    this.playTone(392, 0.09, 'triangle', 0.25, this.masterGain, 0);
    this.playTone(587.33, 0.16, 'triangle', 0.28, this.masterGain, 0.06);
  }

  public playCraftHammer() {
    if (this.isMuted) return;
    this.init();
    if (!this.ctx || !this.masterGain) return;
    const t = this.ctx.currentTime;
    [0, 0.14].forEach((offset, i) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(i === 0 ? 780 : 1040, t + offset);
      osc.frequency.exponentialRampToValueAtTime(320, t + offset + 0.12);
      gain.gain.setValueAtTime(0.18, t + offset);
      gain.gain.exponentialRampToValueAtTime(0.001, t + offset + 0.14);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(t + offset);
      osc.stop(t + offset + 0.15);
    });
    this.playTone(1320, 0.28, 'sine', 0.14, this.masterGain, 0.22);
  }

  public playOreMine() {
    if (this.isMuted) return;
    this.init();
    if (!this.ctx || !this.masterGain) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(920 + Math.random() * 140, t);
    osc.frequency.exponentialRampToValueAtTime(280, t + 0.11);
    gain.gain.setValueAtTime(0.32, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.13);
  }

  public playTutorialStep() {
    if (this.isMuted) return;
    this.init();
    if (!this.ctx || !this.masterGain) return;
    this.playTone(523.25, 0.14, 'triangle', 0.24, this.masterGain, 0);
    this.playTone(659.25, 0.16, 'triangle', 0.26, this.masterGain, 0.08);
    this.playTone(783.99, 0.26, 'sine', 0.28, this.masterGain, 0.16);
  }

  public playFootstep() {
    if (this.isMuted) return;
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (now - this.lastFootstepMs < 320) return;
    this.lastFootstepMs = now;
    if (!this.ctx || !this.masterGain || this.ctx.state !== 'running') return;
    this.playTone(95 + Math.random() * 25, 0.045, 'triangle', 0.06, this.masterGain);
  }

  public playSparkle() {
    if (this.isMuted) return;
    this.init();
    if (!this.ctx || !this.masterGain) return;
    this.playTone(880, 0.12, 'sine', 0.16, this.masterGain, 0);
    this.playTone(1318.5, 0.18, 'sine', 0.14, this.masterGain, 0.05);
  }

  public playAxeSwing() {
    if (this.isMuted) return;
    this.init();
    if (!this.ctx || !this.masterGain) return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    const pitch = 220 + (Math.random() * 40 - 20);
    osc.frequency.setValueAtTime(pitch, t);
    osc.frequency.exponentialRampToValueAtTime(80, t + 0.14);

    gain.gain.setValueAtTime(0.3, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start(t);
    osc.stop(t + 0.15);
  }

  public playTreeChop() {
    if (this.isMuted) return;
    this.init();
    if (!this.ctx || !this.masterGain) return;

    const t = this.ctx.currentTime;

    // 1. Thump
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(160 + Math.random() * 30, t);
    osc.frequency.exponentialRampToValueAtTime(45, t + 0.1);
    gain.gain.setValueAtTime(0.6, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.12);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.13);

    // 2. Wood snap noise crackle
    const bufferSize = this.ctx.sampleRate * 0.08;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.3));
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1200;
    filter.Q.value = 3;

    const noiseGain = this.ctx.createGain();
    noiseGain.gain.setValueAtTime(0.4, t);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, t + 0.08);

    noise.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(this.masterGain);
    noise.start(t);
  }

  public playTreeFall() {
    if (this.isMuted) return;
    this.init();
    if (!this.ctx || !this.masterGain) return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(140, t);
    osc.frequency.exponentialRampToValueAtTime(30, t + 0.45);

    gain.gain.setValueAtTime(0.5, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.45);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 400;

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    osc.start(t);
    osc.stop(t + 0.48);
  }

  public playWhirlwind() {
    if (this.isMuted) return;
    this.init();
    if (!this.ctx || !this.masterGain) return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(180, t);
    osc.frequency.linearRampToValueAtTime(520, t + 0.15);
    osc.frequency.exponentialRampToValueAtTime(90, t + 0.4);

    gain.gain.setValueAtTime(0.45, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.4);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start(t);
    osc.stop(t + 0.42);
  }

  public playEnemyHit() {
    if (this.isMuted) return;
    this.init();
    if (!this.ctx || !this.masterGain) return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'square';
    osc.frequency.setValueAtTime(320 + Math.random() * 80, t);
    osc.frequency.exponentialRampToValueAtTime(90, t + 0.12);

    gain.gain.setValueAtTime(0.35, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.12);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start(t);
    osc.stop(t + 0.13);
  }

  public playEnemyDeath() {
    if (this.isMuted) return;
    this.init();
    if (!this.ctx || !this.masterGain) return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(240, t);
    osc.frequency.exponentialRampToValueAtTime(40, t + 0.28);

    gain.gain.setValueAtTime(0.4, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.28);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start(t);
    osc.stop(t + 0.3);
  }

  public playPlayerHurt() {
    if (this.isMuted) return;
    this.init();
    if (!this.ctx || !this.masterGain) return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(150, t);
    osc.frequency.exponentialRampToValueAtTime(70, t + 0.18);

    gain.gain.setValueAtTime(0.5, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start(t);
    osc.stop(t + 0.2);
  }

  public playPickup() {
    if (this.isMuted) return;
    this.init();
    if (!this.ctx || !this.masterGain) return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(587.33, t); // D5
    osc.frequency.setValueAtTime(880, t + 0.06); // A5

    gain.gain.setValueAtTime(0.25, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start(t);
    osc.stop(t + 0.2);
  }

  public playLevelUp() {
    if (this.isMuted) return;
    this.init();
    if (!this.ctx || !this.masterGain) return;

    const t = this.ctx.currentTime;
    const notes = [440, 554.37, 659.25, 880]; // A major arpeggio
    notes.forEach((freq, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const startTime = t + idx * 0.08;

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, startTime);

      gain.gain.setValueAtTime(0.35, startTime);
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.25);

      osc.connect(gain);
      gain.connect(this.masterGain);

      osc.start(startTime);
      osc.stop(startTime + 0.26);
    });
  }

  public playPortalEnter() {
    if (this.isMuted) return;
    this.init();
    if (!this.ctx || !this.masterGain) return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(220, t);
    osc.frequency.exponentialRampToValueAtTime(880, t + 0.35);

    gain.gain.setValueAtTime(0.3, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.4);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start(t);
    osc.stop(t + 0.42);
  }

  public playBossRoar() {
    if (this.isMuted) return;
    this.init();
    if (!this.ctx || !this.masterGain) return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(90, t);
    osc.frequency.linearRampToValueAtTime(140, t + 0.2);
    osc.frequency.exponentialRampToValueAtTime(45, t + 0.6);

    gain.gain.setValueAtTime(0.65, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.65);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 500;

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    osc.start(t);
    osc.stop(t + 0.7);
  }

  public playVictory() {
    if (this.isMuted) return;
    this.init();
    if (!this.ctx || !this.masterGain) return;

    const t = this.ctx.currentTime;
    const fanfare = [
      { f: 523.25, dur: 0.15, offset: 0 },
      { f: 659.25, dur: 0.15, offset: 0.15 },
      { f: 783.99, dur: 0.2, offset: 0.3 },
      { f: 1046.50, dur: 0.6, offset: 0.52 }
    ];

    fanfare.forEach(note => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const startTime = t + note.offset;

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(note.f, startTime);

      gain.gain.setValueAtTime(0.4, startTime);
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + note.dur);

      osc.connect(gain);
      gain.connect(this.masterGain);

      osc.start(startTime);
      osc.stop(startTime + note.dur + 0.05);
    });
  }

  public playTreeHit() {
    this.playTreeChop();
  }

  public playChestOpen() {
    if (this.isMuted) return;
    this.init();
    if (!this.ctx || !this.masterGain) return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(440, t);
    osc.frequency.exponentialRampToValueAtTime(880, t + 0.18);

    gain.gain.setValueAtTime(0.4, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start(t);
    osc.stop(t + 0.25);
  }

  public playGameOver() {
    if (this.isMuted) return;
    this.init();
    if (!this.ctx || !this.masterGain) return;

    const t = this.ctx.currentTime;
    const notes = [330, 293.66, 261.63, 196];
    notes.forEach((freq, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const startTime = t + idx * 0.16;

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, startTime);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.7, startTime + 0.3);

      gain.gain.setValueAtTime(0.45, startTime);
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.35);

      osc.connect(gain);
      gain.connect(this.masterGain);

      osc.start(startTime);
      osc.stop(startTime + 0.36);
    });
  }
}

export const sound = new SoundEngine();
