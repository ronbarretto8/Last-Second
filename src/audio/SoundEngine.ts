import { GameSettings, LevelId } from '../types/game';

export class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private ambienceGain: GainNode | null = null;

  private ambienceNode: AudioBufferSourceNode | null = null;
  private ambienceFilter: BiquadFilterNode | null = null;
  private humOsc: OscillatorNode | null = null;
  private humGain: GainNode | null = null;

  private musicTimer: number | null = null;
  private birdTimer: number | null = null;
  private currentLevel: LevelId = 'ashbourne';
  private chordIndex = 0;
  private initialized = false;

  private settings: GameSettings = {
    masterVolume: 0.75,
    musicVolume: 0.65,
    sfxVolume: 0.8,
    ambienceVolume: 0.6,
    cameraSensitivity: 1.0,
    graphicsQuality: 'high',
    showSubtitles: true,
    invertY: false,
  };

  public init(): void {
    if (this.initialized) {
      if (this.ctx && this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return;
    }

    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();
    this.masterGain = this.ctx.createGain();
    this.musicGain = this.ctx.createGain();
    this.sfxGain = this.ctx.createGain();
    this.ambienceGain = this.ctx.createGain();

    this.musicGain.connect(this.masterGain);
    this.sfxGain.connect(this.masterGain);
    this.ambienceGain.connect(this.masterGain);
    this.masterGain.connect(this.ctx.destination);

    this.applySettings(this.settings);
    this.startAmbienceLoop();
    this.startMusicLoop();
    this.initialized = true;
  }

  public applySettings(settings: GameSettings): void {
    this.settings = { ...settings };
    if (!this.ctx || !this.masterGain || !this.musicGain || !this.sfxGain || !this.ambienceGain) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.setTargetAtTime(settings.masterVolume, now, 0.05);
    this.musicGain.gain.setTargetAtTime(settings.musicVolume * 0.45, now, 0.05);
    this.sfxGain.gain.setTargetAtTime(settings.sfxVolume * 0.85, now, 0.05);
    this.ambienceGain.gain.setTargetAtTime(settings.ambienceVolume * 0.45, now, 0.05);
  }

  public setLevelMood(level: LevelId): void {
    this.currentLevel = level;
    if (!this.ctx || !this.ambienceFilter || !this.humGain) return;
    const now = this.ctx.currentTime;

    if (level === 'ashbourne' || level === 'ashbourne_dawn') {
      this.ambienceFilter.frequency.setTargetAtTime(420, now, 0.6);
      this.humGain.gain.setTargetAtTime(0.0, now, 0.4);
    } else if (level === 'hollow_pines' || level === 'summit') {
      this.ambienceFilter.frequency.setTargetAtTime(680, now, 0.6);
      this.humGain.gain.setTargetAtTime(0.01, now, 0.4);
    } else if (level === 'stillwater' || level === 'fracture') {
      this.ambienceFilter.frequency.setTargetAtTime(920, now, 0.6);
      this.humGain.gain.setTargetAtTime(0.03, now, 0.4);
    } else {
      // greyline / hourglass
      this.ambienceFilter.frequency.setTargetAtTime(300, now, 0.6);
      this.humGain.gain.setTargetAtTime(level === 'hourglass' ? 0.09 : 0.02, now, 0.4);
    }
  }

  private startAmbienceLoop(): void {
    if (!this.ctx || !this.ambienceGain) return;

    // 3-second pink-ish noise buffer for natural wind / rain / water
    const sr = this.ctx.sampleRate;
    const buffer = this.ctx.createBuffer(1, sr * 3, sr);
    const data = buffer.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < data.length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.950 * b2 + white * 0.048;
      data[i] = (b0 + b1 + b2 + white * 0.05) * 0.35;
    }

    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 460;

    src.connect(filter);
    filter.connect(this.ambienceGain);
    src.start();
    this.ambienceNode = src;
    this.ambienceFilter = filter;

    // Subtle deep temporal machine drone
    const hum = this.ctx.createOscillator();
    hum.type = 'sine';
    hum.frequency.value = 55;
    const humGain = this.ctx.createGain();
    humGain.gain.value = 0;
    hum.connect(humGain);
    humGain.connect(this.ambienceGain);
    hum.start();
    this.humOsc = hum;
    this.humGain = humGain;

    // Occasional distant birds in outdoor peaceful levels
    this.birdTimer = window.setInterval(() => {
      if (!this.ctx || this.ctx.state !== 'running') return;
      if (this.currentLevel === 'ashbourne' || this.currentLevel === 'ashbourne_dawn' || this.currentLevel === 'hollow_pines' || this.currentLevel === 'stillwater') {
        if (Math.random() < 0.45) {
          this.playBirdChirp();
        }
      } else if (this.currentLevel === 'fracture' && Math.random() < 0.25) {
        this.playThunderRumble();
      }
    }, 3400);
  }

  private startMusicLoop(): void {
    // Emotional acoustic-piano/synth arpeggio progressions
    const warmChords = [
      [220, 261.63, 329.63, 392], // Am7
      [174.61, 220, 261.63, 329.63], // Fmaj7
      [196, 246.94, 293.66, 392], // G6
      [164.81, 196, 246.94, 329.63], // Em7
    ];
    const mysteryChords = [
      [146.83, 220, 261.63, 349.23], // Dm9
      [130.81, 196, 246.94, 311.13], // Cm(maj7)
      [116.54, 174.61, 220, 293.66], // Bbmaj7
      [110, 164.81, 220, 277.18], // Aadd9
    ];

    this.musicTimer = window.setInterval(() => {
      if (!this.ctx || this.ctx.state !== 'running' || !this.musicGain) return;
      const isWarm =
        this.currentLevel === 'ashbourne' ||
        this.currentLevel === 'ashbourne_dawn' ||
        this.currentLevel === 'stillwater';
      const progression = isWarm ? warmChords : mysteryChords;
      const chord = progression[this.chordIndex % progression.length];
      this.chordIndex++;

      // Play gentle staggered piano-like bell notes
      chord.forEach((freq, idx) => {
        window.setTimeout(() => {
          this.playPianoNote(freq, 2.8, 0.14);
        }, idx * 420);
      });
    }, 3600);
  }

  private playPianoNote(freq: number, duration: number, peak: number): void {
    if (!this.ctx || !this.musicGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(freq * 2, now);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1400, now);
    filter.frequency.exponentialRampToValueAtTime(320, now + duration);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peak, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGain);

    osc.start(now);
    osc2.start(now);
    osc.stop(now + duration + 0.05);
    osc2.stop(now + duration + 0.05);
  }

  private playBirdChirp(): void {
    if (!this.ctx || !this.ambienceGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const base = 1900 + Math.random() * 900;
    osc.type = 'sine';
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(base * 1.35, now + 0.07);
    osc.frequency.exponentialRampToValueAtTime(base * 0.9, now + 0.16);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.08, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);

    osc.connect(gain);
    gain.connect(this.ambienceGain);
    osc.start(now);
    osc.stop(now + 0.2);
  }

  public playThunderRumble(): void {
    if (!this.ctx || !this.ambienceGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(58, now);
    osc.frequency.exponentialRampToValueAtTime(28, now + 1.8);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 140;

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.22, now + 0.12);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 2.0);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.ambienceGain);
    osc.start(now);
    osc.stop(now + 2.1);
  }

  public playFootstep(sprint = false): void {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    const startFreq = sprint ? 140 : 105;
    osc.frequency.setValueAtTime(startFreq + Math.random() * 25, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.07);

    gain.gain.setValueAtTime(sprint ? 0.14 : 0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.08);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.09);
  }

  public playBark(urgent = false): void {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const count = urgent ? 2 : 1;

    for (let i = 0; i < count; i++) {
      const t = now + i * 0.18;
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();

      osc.type = 'sawtooth';
      const pitch = urgent ? 460 : 380;
      osc.frequency.setValueAtTime(pitch * 0.75, t);
      osc.frequency.linearRampToValueAtTime(pitch * 1.35, t + 0.035);
      osc.frequency.exponentialRampToValueAtTime(pitch * 0.6, t + 0.13);

      filter.type = 'bandpass';
      filter.frequency.value = 950;
      filter.Q.value = 2.2;

      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.24, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.15);
    }
  }

  public playTemporalAbility(kind: 'recall' | 'echo' | 'instinct' | 'pulse'): void {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;

    if (kind === 'recall') {
      // Reverse shimmer sweep
      [330, 495, 660, 880].forEach((f, idx) => {
        if (!this.ctx || !this.sfxGain) return;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f * 0.7, now + idx * 0.06);
        osc.frequency.exponentialRampToValueAtTime(f * 1.4, now + 0.55);
        gain.gain.setValueAtTime(0.001, now + idx * 0.06);
        gain.gain.linearRampToValueAtTime(0.14, now + 0.42);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.75);
        osc.connect(gain);
        gain.connect(this.sfxGain);
        osc.start(now + idx * 0.06);
        osc.stop(now + 0.8);
      });
    } else if (kind === 'pulse') {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(140, now);
      osc.frequency.exponentialRampToValueAtTime(520, now + 0.35);
      osc.frequency.exponentialRampToValueAtTime(220, now + 1.1);
      gain.gain.setValueAtTime(0.28, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.15);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 1.2);
    } else if (kind === 'instinct') {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(660, now);
      osc.frequency.exponentialRampToValueAtTime(990, now + 0.28);
      gain.gain.setValueAtTime(0.16, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.5);
    } else {
      // echo
      [293.66, 440, 587.33].forEach((f, idx) => {
        if (!this.ctx || !this.sfxGain) return;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, now + idx * 0.08);
        gain.gain.setValueAtTime(0.001, now + idx * 0.08);
        gain.gain.linearRampToValueAtTime(0.12, now + idx * 0.08 + 0.04);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.9);
        osc.connect(gain);
        gain.connect(this.sfxGain);
        osc.start(now + idx * 0.08);
        osc.stop(now + 0.95);
      });
    }
  }

  public playUiCue(kind: 'click' | 'quest' | 'dialogue' | 'catastrophe'): void {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;

    if (kind === 'catastrophe') {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(110, now);
      osc.frequency.exponentialRampToValueAtTime(26, now + 2.4);
      gain.gain.setValueAtTime(0.45, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 2.6);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 2.7);
      return;
    }

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    if (kind === 'quest') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(523.25, now);
      osc.frequency.setValueAtTime(659.25, now + 0.11);
      osc.frequency.setValueAtTime(783.99, now + 0.22);
      gain.gain.setValueAtTime(0.16, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.65);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.7);
    } else if (kind === 'dialogue') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(420, now);
      gain.gain.setValueAtTime(0.05, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.06);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.07);
    } else {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(640, now);
      gain.gain.setValueAtTime(0.06, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.05);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.06);
    }
  }

  public dispose(): void {
    if (this.musicTimer !== null) clearInterval(this.musicTimer);
    if (this.birdTimer !== null) clearInterval(this.birdTimer);
    if (this.ambienceNode) {
      try {
        this.ambienceNode.stop();
      } catch {
        // ignore
      }
    }
    if (this.humOsc) {
      try {
        this.humOsc.stop();
      } catch {
        // ignore
      }
    }
    if (this.ctx) {
      void this.ctx.close();
    }
  }
}
