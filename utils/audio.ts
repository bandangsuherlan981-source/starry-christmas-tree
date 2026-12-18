/**
 * Lightweight Web Audio soundtrack & sound effects.
 * No external audio assets are required: the music box arrangement is synthesized
 * locally (public-domain "Jingle Bells" melody) so the experience works fully offline.
 */

type TimedNote = [string | null, number];

const NOTE_INDEX: Record<string, number> = {
  C: 0,
  'C#': 1,
  Db: 1,
  D: 2,
  'D#': 3,
  Eb: 3,
  E: 4,
  F: 5,
  'F#': 6,
  Gb: 6,
  G: 7,
  'G#': 8,
  Ab: 8,
  A: 9,
  'A#': 10,
  Bb: 10,
  B: 11,
};

function noteToMidi(note: string): number {
  const match = /^([A-G][#b]?)(-?\d)$/.exec(note);
  if (!match) return 60;
  const semitone = NOTE_INDEX[match[1]] ?? 0;
  const octave = parseInt(match[2], 10);
  return (octave + 1) * 12 + semitone;
}

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

function noteToFreq(note: string): number {
  return midiToFreq(noteToMidi(note));
}

const MELODY: TimedNote[] = [
  // Bar 1 - 4
  ['E4', 1], ['E4', 1], ['E4', 2],
  ['E4', 1], ['E4', 1], ['E4', 2],
  ['E4', 1], ['G4', 1], ['C4', 1.5], ['D4', 0.5],
  ['E4', 4],
  // Bar 5 - 8
  ['F4', 1], ['F4', 1], ['F4', 1.5], ['F4', 0.5],
  ['F4', 1], ['E4', 1], ['E4', 1], ['E4', 0.5], ['E4', 0.5],
  ['E4', 1], ['D4', 1], ['D4', 1], ['E4', 1],
  ['D4', 2], ['G4', 2],
  // Bar 9 - 12
  ['E4', 1], ['E4', 1], ['E4', 2],
  ['E4', 1], ['E4', 1], ['E4', 2],
  ['E4', 1], ['G4', 1], ['C4', 1.5], ['D4', 0.5],
  ['E4', 4],
  // Bar 13 - 16
  ['F4', 1], ['F4', 1], ['F4', 1.5], ['F4', 0.5],
  ['F4', 1], ['E4', 1], ['E4', 1], ['E4', 0.5], ['E4', 0.5],
  ['G4', 1], ['G4', 1], ['F4', 1], ['D4', 1],
  ['C4', 4],
];

const CHORDS: string[][] = [
  ['C3', 'G3', 'E4'], ['C3', 'G3', 'E4'], ['C3', 'G3', 'E4'], ['C3', 'G3', 'E4'],
  ['F2', 'C3', 'A3'], ['C3', 'G3', 'E4'], ['G2', 'D3', 'B3'], ['G2', 'D3', 'B3'],
  ['C3', 'G3', 'E4'], ['C3', 'G3', 'E4'], ['C3', 'G3', 'E4'], ['C3', 'G3', 'E4'],
  ['F2', 'C3', 'A3'], ['C3', 'G3', 'E4'], ['G2', 'D3', 'B3'], ['C3', 'G3', 'E4'],
];

interface ScheduledBar {
  chord: string[];
  melody: TimedNote[];
}

function buildBars(): ScheduledBar[] {
  const bars: ScheduledBar[] = [];
  let cursor = 0;
  for (let bar = 0; bar < 16; bar++) {
    let beats = 0;
    const melody: TimedNote[] = [];
    while (cursor < MELODY.length && beats < 4 - 0.001) {
      const item = MELODY[cursor];
      melody.push(item);
      beats += item[1];
      cursor++;
    }
    bars.push({ chord: CHORDS[bar], melody });
  }
  return bars;
}

const BARS = buildBars();

interface ActiveNode {
  node: AudioScheduledSourceNode;
  end: number;
}

class MusicEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private musicBus: GainNode | null = null;
  private sfxBus: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private activeNodes: ActiveNode[] = [];
  private playing = false;
  private timer: number | null = null;
  private barIndex = 0;
  private nextBarTime = 0;
  private beat = 0.5; // 120 BPM
  private volume = 0.55;
  private token = 0;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (this.ctx) return this.ctx;

    const AudioCtor =
      window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtor) return null;

    const ctx = new AudioCtor();
    this.ctx = ctx;

    const master = ctx.createGain();
    master.gain.value = this.volume;
    master.connect(ctx.destination);
    this.master = master;

    const musicBus = ctx.createGain();
    musicBus.gain.value = 0.5;
    musicBus.connect(master);
    this.musicBus = musicBus;

    // Lush stereo-ish echo for the music box
    const delay = ctx.createDelay(1);
    delay.delayTime.value = 0.34;
    const feedback = ctx.createGain();
    feedback.gain.value = 0.24;
    const wet = ctx.createGain();
    wet.gain.value = 0.26;
    musicBus.connect(delay);
    delay.connect(feedback);
    feedback.connect(delay);
    delay.connect(wet);
    wet.connect(master);

    const sfxBus = ctx.createGain();
    sfxBus.gain.value = 0.8;
    sfxBus.connect(master);
    this.sfxBus = sfxBus;

    return ctx;
  }

  unlock(): void {
    const ctx = this.ensureContext();
    if (ctx && ctx.state === 'suspended') {
      void ctx.resume().catch(() => undefined);
    }
  }

  setVolume(value: number): void {
    this.volume = Math.max(0, Math.min(1, value));
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.05);
    }
  }

  start(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.musicBus) return;
    this.unlock();
    if (this.playing) return;

    this.playing = true;
    this.token++;
    this.barIndex = 0;
    this.nextBarTime = ctx.currentTime + 0.12;

    const now = ctx.currentTime;
    this.musicBus.gain.cancelScheduledValues(now);
    this.musicBus.gain.setValueAtTime(0.0001, now);
    this.musicBus.gain.exponentialRampToValueAtTime(0.5, now + 1.1);

    this.tick();
  }

  stop(): void {
    this.playing = false;
    this.token++;
    if (this.timer !== null) {
      window.clearTimeout(this.timer);
      this.timer = null;
    }
    if (!this.ctx || !this.musicBus) return;
    const now = this.ctx.currentTime;
    this.musicBus.gain.cancelScheduledValues(now);
    this.musicBus.gain.setTargetAtTime(0.0001, now, 0.08);
    this.stopActiveNodes(now + 0.08);
  }

  private stopActiveNodes(when: number): void {
    for (const entry of this.activeNodes) {
      try {
        entry.node.stop(when);
      } catch {
        // already stopped
      }
    }
    this.activeNodes = [];
  }

  private pruneNodes(now: number): void {
    this.activeNodes = this.activeNodes.filter((entry) => entry.end > now - 0.4);
  }

  private track(node: AudioScheduledSourceNode, end: number): void {
    this.activeNodes.push({ node, end });
  }

  private tick = (): void => {
    if (!this.playing || !this.ctx || !this.musicBus) return;
    const ctx = this.ctx;
    const token = this.token;
    const now = ctx.currentTime;
    this.pruneNodes(now);

    while (this.nextBarTime < now + 0.65) {
      this.scheduleBar(this.barIndex, this.nextBarTime);
      this.nextBarTime += this.beat * 4;
      this.barIndex = (this.barIndex + 1) % BARS.length;
    }

    if (token === this.token) {
      this.timer = window.setTimeout(this.tick, 140);
    }
  };

  private scheduleBar(barIndex: number, start: number): void {
    if (!this.musicBus) return;
    const bar = BARS[barIndex];
    const barLength = this.beat * 4;

    // Warm pad
    bar.chord.forEach((note, i) => {
      this.playPad(noteToFreq(note), start, barLength + 0.9, 0.036, i);
    });

    // Music box melody
    let cursor = start;
    for (const [note, beats] of bar.melody) {
      const duration = beats * this.beat;
      if (note) {
        this.playBell(noteToFreq(note), cursor, Math.min(1.8, duration + 0.8), 0.34, 1);
      }
      cursor += duration;
    }

    // High shimmer arpeggio
    const chordFreqs = bar.chord.map(noteToFreq);
    this.playBell(chordFreqs[2] * 2, start + this.beat * 0.5, 1.2, 0.055, 2);
    this.playBell(chordFreqs[0] * 4, start + this.beat * 2, 1.1, 0.045, 2);
    this.playBell(chordFreqs[1] * 4, start + this.beat * 3, 1.1, 0.04, 2);
  }

  private playBell(freq: number, start: number, duration: number, level: number, brightness: number): void {
    if (!this.ctx || !this.musicBus) return;
    const ctx = this.ctx;

    const envelope = ctx.createGain();
    envelope.gain.setValueAtTime(0.0001, start);
    envelope.gain.linearRampToValueAtTime(level, start + 0.008);
    envelope.gain.exponentialRampToValueAtTime(0.0001, start + Math.max(0.35, duration));
    envelope.connect(this.musicBus);

    const partials: Array<[number, number, OscillatorType]> = [
      [1, 1, 'sine'],
      [2.003, 0.28 * brightness, 'sine'],
      [3.01, 0.1 * brightness, 'sine'],
    ];

    const stopAt = start + Math.max(0.4, duration) + 0.05;
    for (const [ratio, gainValue, type] of partials) {
      const osc = ctx.createOscillator();
      osc.type = type;
      osc.frequency.setValueAtTime(freq * ratio, start);
      const g = ctx.createGain();
      g.gain.value = gainValue;
      osc.connect(g);
      g.connect(envelope);
      osc.start(start);
      osc.stop(stopAt);
      this.track(osc, stopAt);
    }
  }

  private playPad(freq: number, start: number, duration: number, level: number, index: number): void {
    if (!this.ctx || !this.musicBus) return;
    const ctx = this.ctx;
    const envelope = ctx.createGain();
    envelope.gain.setValueAtTime(0.0001, start);
    envelope.gain.linearRampToValueAtTime(level, start + 0.7);
    envelope.gain.setValueAtTime(level, start + Math.max(0.8, duration - 1.0));
    envelope.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    envelope.connect(this.musicBus);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 950 + index * 180;
    filter.Q.value = 0.4;
    filter.connect(envelope);

    const stopAt = start + duration + 0.08;
    [-4, 4].forEach((detune) => {
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);
      osc.detune.value = detune;
      const g = ctx.createGain();
      g.gain.value = 0.5;
      osc.connect(g);
      g.connect(filter);
      osc.start(start);
      osc.stop(stopAt);
      this.track(osc, stopAt);
    });
  }

  private playSfxTone(freq: number, start: number, duration: number, level: number, type: OscillatorType = 'sine'): void {
    if (!this.ctx || !this.sfxBus) return;
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, start);
    g.gain.linearRampToValueAtTime(level, start + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(g);
    g.connect(this.sfxBus);
    osc.start(start);
    osc.stop(start + duration + 0.05);
    this.track(osc, start + duration + 0.05);
  }

  private getNoiseBuffer(): AudioBuffer | null {
    if (!this.ctx) return null;
    if (this.noiseBuffer) return this.noiseBuffer;
    const length = Math.floor(this.ctx.sampleRate * 1.2);
    const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
    this.noiseBuffer = buffer;
    return buffer;
  }

  private playNoise(start: number, duration: number, level: number, filterType: BiquadFilterType, f0: number, f1: number): void {
    if (!this.ctx || !this.sfxBus) return;
    const ctx = this.ctx;
    const buffer = this.getNoiseBuffer();
    if (!buffer) return;
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(f0, start);
    filter.frequency.exponentialRampToValueAtTime(Math.max(60, f1), start + duration);
    filter.Q.value = 0.9;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, start);
    g.gain.linearRampToValueAtTime(level, start + 0.04);
    g.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    src.connect(filter);
    filter.connect(g);
    g.connect(this.sfxBus);
    src.start(start);
    src.stop(start + duration + 0.05);
    this.track(src, start + duration + 0.05);
  }

  uiClick(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.unlock();
    const now = ctx.currentTime;
    this.playSfxTone(1320, now, 0.09, 0.06, 'sine');
    this.playSfxTone(1980, now + 0.025, 0.08, 0.035, 'sine');
  }

  firework(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.unlock();
    const now = ctx.currentTime;
    // soft launch
    this.playNoise(now, 0.55, 0.09, 'bandpass', 420, 2400);
    // burst
    this.playSfxTone(110, now + 0.5, 0.35, 0.16, 'sine');
    this.playNoise(now + 0.5, 0.55, 0.12, 'highpass', 900, 5200);
    // sparkle tail
    [1760, 2217, 2637, 3136].forEach((freq, i) => {
      this.playSfxTone(freq, now + 0.6 + i * 0.065, 0.35, 0.035, 'sine');
    });
  }

  swoosh(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.unlock();
    const now = ctx.currentTime;
    this.playNoise(now, 0.9, 0.07, 'bandpass', 3200, 500);
    this.playSfxTone(1568, now + 0.25, 0.5, 0.025, 'sine');
  }

  wish(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.unlock();
    const now = ctx.currentTime;
    [880, 1108.73, 1318.51, 1760].forEach((freq, i) => {
      this.playSfxTone(freq, now + i * 0.11, 0.9, 0.075, 'sine');
      this.playSfxTone(freq * 2, now + i * 0.11, 0.5, 0.025, 'sine');
    });
  }

  themeSwish(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.unlock();
    const now = ctx.currentTime;
    this.playNoise(now, 0.6, 0.045, 'bandpass', 600, 3600);
    this.playSfxTone(1046.5, now + 0.05, 0.5, 0.045, 'sine');
    this.playSfxTone(1568, now + 0.16, 0.55, 0.04, 'sine');
  }
}

export const musicEngine = new MusicEngine();
