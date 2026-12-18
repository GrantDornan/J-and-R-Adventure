import { FALLS, riverZ } from './world/landscape';

export type Channel = 'music' | 'ambient' | 'effects';
const defaults: Record<Channel, number> = { music: 0.36, ambient: 0.62, effects: 0.55 };

export class AdventureAudio {
  readonly volume = { ...defaults };
  private context?: AudioContext;
  private bus?: Record<Channel, GainNode>;
  private finaleGain?: GainNode;
  private finaleBeat = -1;
  private wind?: GainNode;
  private water?: GainNode;
  private footNoise?: AudioBuffer;
  private birdAt = 0;
  private melodyAt = 0;
  private melodyIndex = 0;
  private energy = 0;
  private active = true;

  constructor() {
    try {
      const stored = JSON.parse(localStorage.getItem('jra-volume') ?? '{}');
      for (const key of Object.keys(defaults) as Channel[]) {
        if (typeof stored[key] === 'number') this.volume[key] = Math.max(0, Math.min(1, stored[key]));
      }
    } catch { /* Browser storage is optional. */ }
  }

  unlock() {
    if (!this.context) {
      const context = new AudioContext();
      this.context = context;
      const bus = { music: context.createGain(), ambient: context.createGain(), effects: context.createGain() };
      for (const key of Object.keys(bus) as Channel[]) {
        bus[key].gain.value = this.volume[key];
        bus[key].connect(context.destination);
      }
      this.bus = bus;
      this.finaleGain = context.createGain();
      this.finaleGain.gain.value = 0;
      this.finaleGain.connect(bus.music);
      const noise = context.createBuffer(1, context.sampleRate * 4, context.sampleRate);
      const data = noise.getChannelData(0);
      let previous = 0;
      for (let i = 0; i < data.length; i++) {
        previous = (previous + Math.random() * 0.09 - 0.045) / 1.036;
        data[i] = previous * 4.5;
      }
      this.footNoise = noise;
      const layer = (filterType: BiquadFilterType, frequency: number) => {
        const source = context.createBufferSource();
        source.buffer = noise;
        source.loop = true;
        const filter = context.createBiquadFilter();
        filter.type = filterType;
        filter.frequency.value = frequency;
        filter.Q.value = 0.5;
        const gain = context.createGain();
        gain.gain.value = 0;
        source.connect(filter).connect(gain).connect(bus.ambient);
        source.start();
        return gain;
      };
      this.wind = layer('lowpass', 410);
      this.water = layer('bandpass', 1150);
      this.birdAt = context.currentTime + 1.1;
      this.melodyAt = context.currentTime + 1.2;
    }
    if (this.context.state === 'suspended') void this.context.resume().catch(() => {});
  }

  setVolume(channel: Channel, volume: number) {
    this.volume[channel] = volume;
    this.applyVolumes();
    try { localStorage.setItem('jra-volume', JSON.stringify(this.volume)); } catch { /* Private browsing. */ }
  }

  setActive(active: boolean) {
    if (this.active === active) return;
    this.active = active;
    this.applyVolumes();
  }

  private applyVolumes() {
    if (!this.context || !this.bus) return;
    for (const key of Object.keys(this.bus) as Channel[]) {
      this.bus[key].gain.setTargetAtTime(this.volume[key] * (this.active ? 1 : 0.04), this.context.currentTime, 0.18);
    }
  }

  private tone(channel: Channel, time: number, from: number, to: number, duration: number, amplitude: number,
    type: OscillatorType, destination = this.bus![channel]) {
    const context = this.context!;
    const voice = context.createOscillator();
    voice.type = type;
    voice.frequency.setValueAtTime(from, time);
    voice.frequency.exponentialRampToValueAtTime(to, time + duration * 0.78);
    const gain = context.createGain();
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, amplitude), time + Math.min(0.032, duration / 4));
    gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);
    voice.connect(gain).connect(destination);
    voice.start(time);
    voice.stop(time + duration + 0.02);
  }

  startFinale() {
    this.finaleBeat = -1;
    if (!this.context || !this.finaleGain) return;
    this.finaleGain.gain.cancelScheduledValues(this.context.currentTime);
    this.finaleGain.gain.setValueAtTime(1, this.context.currentTime);
  }

  updateFinale(elapsed: number) {
    if (!this.context || this.context.state !== 'running' || !this.finaleGain) return;
    const beat = Math.floor(elapsed * 2);
    if (beat === this.finaleBeat || beat >= fanfare.length) return;
    this.finaleBeat = beat;
    const time = this.context.currentTime;
    const note = (semitones: number, delay: number, duration: number, amplitude: number, voice: OscillatorType) => {
      const hertz = 261.63 * 2 ** (semitones / 12);
      this.tone('music', time + delay, hertz, hertz, duration, amplitude, voice, this.finaleGain);
    };
    note(fanfare[beat], 0, beat === fanfare.length - 1 ? 1.1 : 0.42, 0.13, 'triangle');
    note(fanfare[beat] + 12, 0.015, 0.22, 0.05, 'sine');
    if (beat % 2 === 1) note(fanfare[beat] + 7, 0.24, 0.18, 0.047, 'sine');
    if (beat % 4 === 0) {
      const [bass, third] = fanfareChords[beat / 4];
      note(bass - 12, 0, 0.89, 0.17, 'sine');
      note(bass + third, 0.035, 0.62, 0.07, 'triangle');
      note(bass + 7, 0.065, 0.66, 0.06, 'sine');
    }
  }

  stopFinale() {
    if (this.context && this.finaleGain) this.finaleGain.gain.setTargetAtTime(0, this.context.currentTime, 0.055);
  }

  update(x: number, z: number, speed: number, footstep: boolean, onTrail: boolean, dt: number) {
    const context = this.context;
    if (!context || context.state !== 'running' || !this.active) return;
    const time = context.currentTime;
    const river = x < 100 ? Math.max(0, Math.abs(z - riverZ(x)) - 5) : 32;
    const falls = Math.hypot(x - FALLS.x, z - FALLS.z);
    this.wind!.gain.setTargetAtTime(0.09 + 0.025 * Math.sin(time * 0.65) + (z < -21 ? 0.065 : 0), time, 0.45);
    this.water!.gain.setTargetAtTime(Math.exp(-river / 8) * 0.23 + Math.exp(-falls / 13) * 0.48, time, 0.28);
    if (time >= this.birdAt) {
      const tone = 1580 + Math.random() * 820;
      this.tone('ambient', time, tone, tone * 1.42, 0.16, 0.035, 'sine');
      this.tone('ambient', time + 0.14, tone * 1.32, tone * 0.87, 0.21, 0.025, 'sine');
      if (Math.random() > 0.5) this.tone('ambient', time + 0.42, tone * 1.27, tone * 1.03, 0.16, 0.021, 'sine');
      this.birdAt = time + 3.5 + Math.random() * 5.5;
    }
    const target = Math.min(1, Math.max(0, (speed - 2.55) / 1.17));
    this.energy += (target - this.energy) * (1 - Math.exp(-dt * 1.25));
    const phrase = [0, 7, 12, 14, 16, 14, 7, 12, 5, 9, 12, 17, 16, 12, 9, 7, 2, 9, 14, 21, 19, 14, 9, 14, 0, 7, 12, 16, 14, 12, 7, 4];
    if (this.energy > 0.045 && time >= this.melodyAt) {
      const note = phrase[this.melodyIndex % phrase.length];
      const hertz = 261.63 * Math.pow(2, note / 12);
      this.tone('music', time, hertz, hertz, 0.52, this.energy * 0.07, 'sine');
      this.tone('music', time, hertz * 2, hertz * 2, 0.21, this.energy * 0.019, 'sine');
      if (this.melodyIndex % 4 === 0) this.tone('music', time, hertz / 2, hertz / 2, 0.96, this.energy * 0.035, 'triangle');
      this.melodyAt = time + 0.29;
      this.melodyIndex++;
    }
    if (footstep) {
      const sample = context.createBufferSource();
      sample.buffer = this.footNoise!;
      sample.playbackRate.value = 0.86 + Math.random() * 0.28;
      const filter = context.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = onTrail ? 660 : 440;
      filter.Q.value = 0.54;
      const level = context.createGain();
      level.gain.setValueAtTime(0.001, time);
      level.gain.exponentialRampToValueAtTime(speed > 2.5 ? 0.24 : 0.16, time + 0.018);
      level.gain.exponentialRampToValueAtTime(0.001, time + 0.14);
      sample.connect(filter).connect(level).connect(this.bus!.effects);
      sample.start(time, Math.random() * 2.5, 0.17);
    }
  }
}

// A 120 BPM melody and chord progression written for the lake choreography.
const fanfare = [12, 16, 19, 16, 17, 21, 24, 21, 19, 23, 26, 23, 24, 19, 16, 12,
  16, 19, 21, 24, 22, 21, 17, 14, 19, 23, 26, 29, 28, 24, 21, 16, 17, 21, 24, 29, 31, 28, 24, 24];
const fanfareChords = [[0, 4], [5, 4], [7, 4], [0, 4], [9, 3], [2, 3], [7, 4], [9, 3], [5, 4], [0, 4]];
