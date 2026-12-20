/**
 * Procedural Web Audio Sound & Music Engine for Lumberjack's Quest
 * Zero external audio assets, zero loading latency, offline & Android APK ready.
 */

export type MusicTheme = 'village' | 'forest' | 'dungeon' | 'boss';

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
  private masterVol: number = 0.88;
  private musicVol: number = 0.85;
  private sfxVol: number = 0.92;
  private musicScale: number = 1.0;
  private activeAudioEl: HTMLAudioElement | null = null;
  private activeTrackUrl: string = '';
  private trackFailed: boolean = false;

  constructor() {
    try {
      if (typeof localStorage !== 'undefined') {
        this.isMusicMuted = localStorage.getItem(MUSIC_MUTE_KEY) === '1';
      }
    } catch {
      this.isMusicMuted = false;
    }
  }

  private getEffectiveSfxGain(): number {
    if (this.isMuted) return 0;
    return Math.min(1.0, 0.78 * this.masterVol * this.sfxVol);
  }

  private getEffectiveMusicGain(): number {
    if (this.isMuted || this.isMusicMuted) return 0;
    return Math.min(0.65, 0.36 * this.masterVol * this.musicVol * this.musicScale);
  }

  private applyGains() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    if (this.masterGain) {
      this.masterGain.gain.setTargetAtTime(this.getEffectiveSfxGain(), now, 0.06);
    }
    if (this.musicGain) {
      this.musicGain.gain.setTargetAtTime(this.getEffectiveMusicGain(), now, 0.14);
    }
    if (this.activeAudioEl) {
      this.activeAudioEl.volume = Math.max(0, Math.min(1, this.getEffectiveMusicGain() * 1.45));
    }
  }

  private init() {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = this.getEffectiveSfxGain();
        this.masterGain.connect(this.ctx.destination);

        this.musicGain = this.ctx.createGain();
        this.musicGain.gain.value = this.getEffectiveMusicGain();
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

  public setVolumes(opts: { master?: number; music?: number; sfx?: number }) {
    if (typeof opts.master === 'number') this.masterVol = Math.max(0, Math.min(1, opts.master));
    if (typeof opts.music === 'number') this.musicVol = Math.max(0, Math.min(1, opts.music));
    if (typeof opts.sfx === 'number') this.sfxVol = Math.max(0, Math.min(1, opts.sfx));
    this.applyGains();
  }

  public setMute(muted: boolean) {
    this.isMuted = muted;
    this.applyGains();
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
    this.applyGains();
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
    const defaultUrl =
      theme === 'boss'
        ? '/audio/packs/theme_raid_combat.wav'
        : theme === 'dungeon'
          ? '/audio/packs/theme_cliffs_mine.wav'
          : theme === 'forest'
            ? '/audio/packs/theme_forest_valley.wav'
            : '/audio/packs/theme_base_hearth.wav';
    this.playTrackUrl(defaultUrl);
  }

  public playTrackUrl(url: string) {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') return;
    if (this.activeTrackUrl === url && this.activeAudioEl) {
      this.activeAudioEl.volume = Math.max(0, Math.min(1, this.getEffectiveMusicGain() * 1.45));
      if (!this.isMuted && !this.isMusicMuted && this.activeAudioEl.paused) {
        void this.activeAudioEl.play().catch(() => {});
      }
      return;
    }
    this.activeTrackUrl = url;
    this.trackFailed = false;
    try {
      if (this.activeAudioEl) {
        this.activeAudioEl.pause();
        this.activeAudioEl.src = '';
        this.activeAudioEl = null;
      }
      const el = new Audio(url);
      el.loop = true;
      el.preload = 'metadata';
      el.volume = Math.max(0, Math.min(1, this.getEffectiveMusicGain() * 1.45));
      el.addEventListener('error', () => {
        this.trackFailed = true;
      });
      this.activeAudioEl = el;
      if (!this.isMuted && !this.isMusicMuted) {
        void el.play().catch(() => {
          // Will unlock smoothly on next user gesture
        });
      }
    } catch {
      this.trackFailed = true;
    }
  }

  public setMusicVolumeScale(scale: number) {
    this.musicScale = Math.max(0.25, Math.min(1.5, scale));
    this.applyGains();
  }

  public startMusic(theme: MusicTheme = 'village') {
    this.musicTheme = theme;
    if (this.activeTrackUrl) {
      this.playTrackUrl(this.activeTrackUrl);
    } else {
      const defaultUrl =
        theme === 'boss'
          ? '/audio/packs/theme_raid_combat.wav'
          : theme === 'dungeon'
            ? '/audio/packs/theme_cliffs_mine.wav'
            : theme === 'forest'
              ? '/audio/packs/theme_forest_valley.wav'
              : '/audio/packs/theme_base_hearth.wav';
      this.playTrackUrl(defaultUrl);
    }
    if (this.musicPlaying) return;
    if (typeof window === 'undefined') return;
    this.musicPlaying = true;
    this.musicTimer = window.setInterval(() => {
      if (this.isMuted || this.isMusicMuted || !this.ctx || !this.musicGain || this.ctx.state !== 'running') {
        return;
      }
      // Si la pista WAV estéreo real está sonando sin errores, evitar duplicar el sintetizador
      if (this.activeAudioEl && !this.activeAudioEl.paused && !this.trackFailed) {
        return;
      }
      this.playMusicBeat();
    }, 300);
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
    gain.gain.linearRampToValueAtTime(volume, t + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0008, t + duration);
    osc.connect(gain);
    gain.connect(target);
    osc.start(t);
    osc.stop(t + duration + 0.04);
  }

  private playDrum(freq: number, volume: number, decay: number, delay = 0) {
    if (!this.ctx || !this.musicGain) return;
    const t = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(36, freq * 0.42), t + decay);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(volume, t + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.001, t + decay);
    osc.connect(gain);
    gain.connect(this.musicGain);
    osc.start(t);
    osc.stop(t + decay + 0.02);
  }

  private playMusicBeat() {
    if (!this.ctx || !this.musicGain) return;
    const step = this.musicStep++;

    if (this.musicTheme === 'village' || this.musicTheme === 'forest') {
      // Banda sonora medieval en Re dórico / Re mayor (Laúd + Flauta dulce + Bodhrán + Bordón)
      const lute = [
        293.66, 440.0, 523.25, 440.0, 392.0, 440.0, 329.63, 293.66,
        261.63, 392.0, 440.0, 392.0, 329.63, 293.66, 261.63, 293.66,
        293.66, 440.0, 587.33, 523.25, 493.88, 440.0, 392.0, 329.63,
        349.23, 392.0, 440.0, 392.0, 329.63, 293.66, 220.0, 0,
      ];
      const flute = [
        0, 0, 587.33, 0, 523.25, 493.88, 440.0, 0,
        0, 0, 523.25, 0, 440.0, 392.0, 329.63, 0,
        587.33, 0, 659.25, 587.33, 523.25, 0, 440.0, 0,
        392.0, 440.0, 523.25, 440.0, 329.63, 293.66, 0, 0,
      ];
      const drone = [146.83, 130.81, 146.83, 110.0];
      const note = lute[step % lute.length];
      if (note > 0) {
        this.playTone(note, 0.48, 'triangle', 0.24, this.musicGain);
        // Armónico de cuerda de laúd
        this.playTone(note * 0.5, 0.36, 'sine', 0.1, this.musicGain, 0.01);
      }
      const fNote = flute[step % flute.length];
      if (fNote > 0) {
        this.playTone(fNote, 0.72, 'sine', 0.13, this.musicGain, 0.03);
      }
      // Pulso medieval de bodhrán / tambor de marco
      if (step % 4 === 0) {
        this.playDrum(118, 0.22, 0.16);
      } else if (step % 8 === 6) {
        this.playDrum(156, 0.12, 0.1);
      }
      // Bordón de zanfona (hurdy-gurdy) cada compás
      if (step % 8 === 0) {
        const d = drone[Math.floor(step / 8) % drone.length];
        this.playTone(d, 2.35, 'sawtooth', 0.045, this.musicGain);
        this.playTone(d * 1.5, 2.35, 'sine', 0.06, this.musicGain);
      }
    } else if (this.musicTheme === 'dungeon') {
      // Cueva medieval sombría (La menor, arpa grave, eco y tambor lejano)
      const melody = [
        220.0, 0, 261.63, 329.63, 0, 293.66, 246.94, 0,
        196.0, 0, 246.94, 293.66, 0, 261.63, 220.0, 0,
      ];
      const bass = [110.0, 98.0];
      const note = melody[step % melody.length];
      if (note > 0) {
        this.playTone(note, 0.68, 'triangle', 0.2, this.musicGain);
        this.playTone(note * 1.5, 0.42, 'sine', 0.09, this.musicGain, 0.12);
      }
      if (step % 8 === 0) {
        const b = bass[Math.floor(step / 8) % bass.length];
        this.playTone(b, 2.3, 'triangle', 0.26, this.musicGain);
        this.playDrum(82, 0.25, 0.22);
      }
    } else {
      // Combate épico contra jefes (percusión de guerra + metales sintetizados)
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
        this.playDrum(96, 0.34, 0.18);
      } else if (step % 4 === 2) {
        this.playDrum(142, 0.2, 0.11);
      }
    }
  }

  // --- Sound Effects ---

  public playUiClick() {
    if (this.isMuted) return;
    this.init();
    if (!this.ctx || !this.masterGain) return;
    this.playTone(620, 0.06, 'sine', 0.18, this.masterGain);
  }

  public playEquip() {
    if (this.isMuted) return;
    this.init();
    if (!this.ctx || !this.masterGain) return;
    this.playTone(392, 0.09, 'triangle', 0.28, this.masterGain, 0);
    this.playTone(587.33, 0.16, 'triangle', 0.3, this.masterGain, 0.06);
  }

  public playBuildPlace() {
    if (this.isMuted) return;
    this.init();
    if (!this.ctx || !this.masterGain) return;
    this.playTone(165, 0.12, 'triangle', 0.42, this.masterGain, 0);
    this.playTone(247, 0.14, 'square', 0.12, this.masterGain, 0.04);
    this.playTone(330, 0.18, 'triangle', 0.22, this.masterGain, 0.09);
  }

  public playBuildUpgrade() {
    if (this.isMuted) return;
    this.init();
    if (!this.ctx || !this.masterGain) return;
    this.playTone(392, 0.12, 'triangle', 0.3, this.masterGain, 0);
    this.playTone(523.25, 0.15, 'triangle', 0.32, this.masterGain, 0.08);
    this.playTone(783.99, 0.26, 'sine', 0.34, this.masterGain, 0.16);
  }

  public playFurnaceSmelt() {
    if (this.isMuted) return;
    this.init();
    if (!this.ctx || !this.masterGain) return;
    this.playTone(140, 0.35, 'sawtooth', 0.12, this.masterGain, 0);
    this.playTone(520, 0.2, 'sine', 0.14, this.masterGain, 0.08);
    this.playTone(880, 0.22, 'triangle', 0.18, this.masterGain, 0.16);
  }

  public playTravelHorn() {
    if (this.isMuted) return;
    this.init();
    if (!this.ctx || !this.masterGain) return;
    this.playTone(220, 0.32, 'sawtooth', 0.15, this.masterGain, 0);
    this.playTone(329.63, 0.44, 'triangle', 0.28, this.masterGain, 0.16);
  }

  public playEnergyError() {
    if (this.isMuted) return;
    this.init();
    if (!this.ctx || !this.masterGain) return;
    this.playTone(210, 0.12, 'square', 0.16, this.masterGain, 0);
    this.playTone(155, 0.18, 'square', 0.16, this.masterGain, 0.1);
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
      gain.gain.setValueAtTime(0.24, t + offset);
      gain.gain.exponentialRampToValueAtTime(0.001, t + offset + 0.14);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(t + offset);
      osc.stop(t + offset + 0.15);
    });
    this.playTone(1320, 0.28, 'sine', 0.18, this.masterGain, 0.22);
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
    gain.gain.setValueAtTime(0.38, t);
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
    this.playTone(523.25, 0.14, 'triangle', 0.28, this.masterGain, 0);
    this.playTone(659.25, 0.16, 'triangle', 0.3, this.masterGain, 0.08);
    this.playTone(783.99, 0.26, 'sine', 0.32, this.masterGain, 0.16);
  }

  public playFootstep() {
    if (this.isMuted) return;
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (now - this.lastFootstepMs < 320) return;
    this.lastFootstepMs = now;
    if (!this.ctx || !this.masterGain || this.ctx.state !== 'running') return;
    this.playTone(95 + Math.random() * 25, 0.045, 'triangle', 0.08, this.masterGain);
  }

  public playSparkle() {
    if (this.isMuted) return;
    this.init();
    if (!this.ctx || !this.masterGain) return;
    this.playTone(880, 0.12, 'sine', 0.2, this.masterGain, 0);
    this.playTone(1318.5, 0.18, 'sine', 0.18, this.masterGain, 0.05);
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

  public playWallBreak() {
    if (this.isMuted) return;
    this.init();
    if (!this.ctx || !this.masterGain) return;
    const t = this.ctx.currentTime;
    [135, 92, 66].forEach((f, i) => {
      this.playTone(f, 0.24, 'sawtooth', 0.32, this.masterGain!, i * 0.045);
    });
  }

  public playNoiseAlert() {
    if (this.isMuted) return;
    this.init();
    if (!this.ctx || !this.masterGain) return;
    this.playTone(520, 0.14, 'square', 0.22, this.masterGain, 0);
    this.playTone(390, 0.2, 'square', 0.24, this.masterGain, 0.14);
  }

  public playDash() {
    if (this.isMuted) return;
    this.init();
    if (!this.ctx || !this.masterGain) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(340, t);
    osc.frequency.exponentialRampToValueAtTime(110, t + 0.18);
    gain.gain.setValueAtTime(0.35, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.22);
  }

  public playUltimate() {
    if (this.isMuted) return;
    this.init();
    if (!this.ctx || !this.masterGain) return;
    this.playTone(196, 0.35, 'sawtooth', 0.34, this.masterGain, 0);
    this.playTone(293.66, 0.32, 'triangle', 0.32, this.masterGain, 0.06);
    this.playTone(440, 0.42, 'triangle', 0.36, this.masterGain, 0.12);
    this.playTone(659.25, 0.55, 'sine', 0.28, this.masterGain, 0.18);
  }

  public playSkillError() {
    if (this.isMuted) return;
    this.init();
    if (!this.ctx || !this.masterGain) return;
    this.playTone(180, 0.08, 'square', 0.14, this.masterGain, 0);
  }
}

export const sound = new SoundEngine();
