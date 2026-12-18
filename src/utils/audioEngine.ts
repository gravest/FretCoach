/**
 * Audio and DSP Engine for FretCoach
 * Low-latency pitch detection (YIN/Autocorrelation), chroma chord recognition,
 * strum onset detection, precise Web Audio metronome, and plucked audio synthesis.
 */

import {
  frequencyToPitch,
  noteToFrequency,
  NOTE_NAMES,
  CHORD_LIBRARY,
  type PitchInfo,
  type NoteName,
} from './musicTheory.ts';
import { buildStrumVoicingEvents } from './rhythmTiming.ts';

export interface AudioEngineSettings {
  guitarType: 'acoustic' | 'electric' | 'ukulele' | 'baritone_uke';
  instrumentTuning: string; // e.g. 'standard', 'ukulele', 'baritoneUke', 'dropD', 'dadgad', 'openG'
  noiseThreshold: number; // RMS gate (default 0.012)
  confidenceThreshold: number; // Minimum clarity for pitch (default 0.80)
  a4Reference: number; // default 440 Hz
  toleranceCents: number; // strict: 15, relaxed: 30 (default 25)
  timingToleranceMs: number; // strict: 60, relaxed: 100 (default 80)
  speechCuesEnabled: boolean;
  metronomeVolume: number; // 0 to 1 (default 0.7)
  metronomeMuted: boolean; // true to mute clicks
}

export const DEFAULT_SETTINGS: AudioEngineSettings = {
  guitarType: 'acoustic',
  instrumentTuning: 'standard',
  noiseThreshold: 0.012,
  confidenceThreshold: 0.80,
  a4Reference: 440,
  toleranceCents: 25,
  timingToleranceMs: 80,
  speechCuesEnabled: true,
  metronomeVolume: 0.7,
  metronomeMuted: false,
};

export interface AudioAnalysisResult {
  rms: number;
  frequency: number;
  clarity: number;
  isSilent: boolean;
  pitchInfo: PitchInfo | null;
  chroma: number[]; // 12-element pitch class vector (C to B)
  bestChordMatch: { chordId: string; confidence: number; name: string } | null;
  isOnset: boolean;
  onsetTimeMs: number;
}

export type MicStatus = 'uninitialized' | 'requesting' | 'active' | 'denied' | 'error';

class AudioEngineService {
  private ctx: AudioContext | null = null;
  private mediaStream: MediaStream | null = null;
  private sourceNode: MediaStreamAudioSourceNode | null = null;
  private filterNode: BiquadFilterNode | null = null;
  private analyserNode: AnalyserNode | null = null;
  private timeData: Float32Array<ArrayBuffer> | null = null;
  private freqData: Float32Array<ArrayBuffer> | null = null;

  public settings: AudioEngineSettings = { ...DEFAULT_SETTINGS };
  public micStatus: MicStatus = 'uninitialized';
  public micErrorMessage: string = '';

  // Onset tracking
  private prevEnergy: number = 0;
  private lastOnsetTime: number = 0;
  private readonly ONSET_COOLDOWN_MS = 110;

  // Speech cues
  private lastSpokenTime: number = 0;
  private lastSpokenPhrase: string = '';

  // Cached noise buffer for muted percussive guitar strums
  private mutedNoiseBuffer: AudioBuffer | null = null;

  // Metronome state
  private metronomeTimer: number | null = null;
  private isMetronomeRunning: boolean = false;
  private metronomeBpm: number = 60;
  private metronomeBeatsPerMeasure: number = 4;
  private currentMetronomeBeat: number = 0;
  private nextBeatTime: number = 0;
  private metronomeCallbacks: Set<(beat: number, isAccent: boolean, time: number) => void> = new Set();

  /**
   * Initialize or resume the Web Audio context
   */
  public async ensureContext(): Promise<AudioContext> {
    if (!this.ctx) {
      const AudioCtxClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtxClass();
    }
    if (this.ctx.state === 'suspended') {
      await this.ctx.resume();
    }
    return this.ctx;
  }

  /**
   * Request microphone stream and setup DSP graph
   */
  public async startMicrophone(deviceId?: string): Promise<boolean> {
    try {
      this.micStatus = 'requesting';
      await this.ensureContext();

      const constraints: MediaStreamConstraints = {
        audio: {
          deviceId: deviceId ? { exact: deviceId } : undefined,
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false,
          channelCount: 1,
        },
      };

      this.mediaStream = await navigator.mediaDevices.getUserMedia(constraints);

      // Create DSP nodes
      this.sourceNode = this.ctx!.createMediaStreamSource(this.mediaStream);

      // Bandpass / Highpass + Lowpass filtering to isolate guitar fundamental frequencies
      // Guitar frequency range: Low E (E2) ~82Hz (Drop D ~73Hz) to 1200Hz
      this.filterNode = this.ctx!.createBiquadFilter();
      this.filterNode.type = 'bandpass';
      this.filterNode.frequency.value = 350; // Center frequency
      this.filterNode.Q.value = 0.5; // Broad Q for natural guitar coverage

      this.analyserNode = this.ctx!.createAnalyser();
      this.analyserNode.fftSize = 2048; // Good balance for latency and frequency resolution
      this.analyserNode.smoothingTimeConstant = 0.2;

      // Connect source -> filter -> analyser (DO NOT connect to destination to avoid feedback!)
      this.sourceNode.connect(this.filterNode);
      this.filterNode.connect(this.analyserNode);

      this.timeData = new Float32Array(this.analyserNode.fftSize);
      this.freqData = new Float32Array(this.analyserNode.frequencyBinCount);

      this.micStatus = 'active';
      this.micErrorMessage = '';
      return true;
    } catch (err: unknown) {
      this.micStatus = 'denied';
      this.micErrorMessage = err instanceof Error ? err.message : 'Microphone access denied or unavailable';
      console.warn('Microphone initialization failed:', err);
      return false;
    }
  }

  /**
   * Stop microphone stream and disconnect DSP nodes
   */
  public stopMicrophone(): void {
    if (this.mediaStream) {
      this.mediaStream.getTracks().forEach((track) => track.stop());
      this.mediaStream = null;
    }
    if (this.sourceNode) {
      this.sourceNode.disconnect();
      this.sourceNode = null;
    }
    if (this.filterNode) {
      this.filterNode.disconnect();
      this.filterNode = null;
    }
    this.micStatus = 'uninitialized';
  }

  /**
   * Analyze the latest audio buffer for pitch, volume, chroma, chords, and onsets
   */
  public analyze(): AudioAnalysisResult {
    const defaultResult: AudioAnalysisResult = {
      rms: 0,
      frequency: 0,
      clarity: 0,
      isSilent: true,
      pitchInfo: null,
      chroma: new Array(12).fill(0),
      bestChordMatch: null,
      isOnset: false,
      onsetTimeMs: performance.now(),
    };

    if (!this.analyserNode || !this.timeData || !this.freqData || this.micStatus !== 'active') {
      return defaultResult;
    }

    // 1. Get time domain data
    this.analyserNode.getFloatTimeDomainData(this.timeData);
    const sampleRate = this.ctx!.sampleRate;

    // 2. Compute RMS (volume)
    let sumSquares = 0;
    for (let i = 0; i < this.timeData.length; i++) {
      sumSquares += this.timeData[i] * this.timeData[i];
    }
    const rms = Math.sqrt(sumSquares / this.timeData.length);
    const isSilent = rms < this.settings.noiseThreshold;

    if (isSilent) {
      this.prevEnergy = rms;
      return { ...defaultResult, rms, isSilent: true };
    }

    // 3. Pitch Detection via Normalized Difference / Autocorrelation (YIN inspired)
    const { frequency, clarity } = this.detectPitch(this.timeData, sampleRate);
    let pitchInfo: PitchInfo | null = null;

    if (frequency > 65 && frequency < 1350 && clarity >= this.settings.confidenceThreshold) {
      pitchInfo = frequencyToPitch(frequency, this.settings.a4Reference);
    }

    // 4. Frequency domain analysis for Chroma & Chord Recognition
    this.analyserNode.getFloatFrequencyData(this.freqData);
    const chroma = this.computeChroma(this.freqData, sampleRate);
    const bestChordMatch = this.detectChord(chroma);

    // 5. Transient / Onset Detection for Strumming
    const now = performance.now();
    let isOnset = false;
    const energyDelta = rms - this.prevEnergy;
    // An onset occurs when energy jumps significantly above noise floor and cooldown has passed
    if (energyDelta > 0.025 && rms > this.settings.noiseThreshold * 2 && now - this.lastOnsetTime > this.ONSET_COOLDOWN_MS) {
      isOnset = true;
      this.lastOnsetTime = now;
    }
    this.prevEnergy = rms;

    return {
      rms,
      frequency,
      clarity,
      isSilent: false,
      pitchInfo,
      chroma,
      bestChordMatch,
      isOnset,
      onsetTimeMs: now,
    };
  }

  /**
   * Time-domain Pitch Detection algorithm with parabolic interpolation
   */
  private detectPitch(buffer: Float32Array, sampleRate: number): { frequency: number; clarity: number } {
    const bufferSize = buffer.length;
    // Search pitch range: min 65 Hz (Drop D low string ~73Hz, low C ~65Hz), max 1250 Hz (High E 24th fret)
    const minPeriod = Math.floor(sampleRate / 1250);
    const maxPeriod = Math.floor(sampleRate / 65);

    // Difference function d(tau) = sum (x[i] - x[i+tau])^2
    const halfSize = Math.floor(bufferSize / 2);
    const d = new Float32Array(maxPeriod + 1);

    for (let tau = 0; tau <= maxPeriod; tau++) {
      let sum = 0;
      for (let i = 0; i < halfSize; i++) {
        const delta = buffer[i] - buffer[i + tau];
        sum += delta * delta;
      }
      d[tau] = sum;
    }

    // Cumulative mean normalized difference function (CMNDF)
    const dPrime = new Float32Array(maxPeriod + 1);
    dPrime[0] = 1;
    let runningSum = 0;

    for (let tau = 1; tau <= maxPeriod; tau++) {
      runningSum += d[tau];
      dPrime[tau] = runningSum > 0 ? (d[tau] * tau) / runningSum : 1;
    }

    // Absolute thresholding to find first prominent dip
    const threshold = 0.20;
    let tauEstimate = -1;

    for (let tau = minPeriod; tau <= maxPeriod; tau++) {
      if (dPrime[tau] < threshold) {
        while (tau + 1 <= maxPeriod && dPrime[tau + 1] < dPrime[tau]) {
          tau++;
        }
        tauEstimate = tau;
        break;
      }
    }

    // If no dip below threshold, search for absolute minimum in range
    if (tauEstimate === -1) {
      let minVal = Infinity;
      for (let tau = minPeriod; tau <= maxPeriod; tau++) {
        if (dPrime[tau] < minVal) {
          minVal = dPrime[tau];
          tauEstimate = tau;
        }
      }
      if (minVal > 0.45) {
        // Not periodic enough
        return { frequency: 0, clarity: 1 - Math.min(1, minVal) };
      }
    }

    // Parabolic interpolation around tauEstimate for sub-sample accuracy
    let refinedTau = tauEstimate;
    if (tauEstimate > 1 && tauEstimate < maxPeriod) {
      const s0 = dPrime[tauEstimate - 1];
      const s1 = dPrime[tauEstimate];
      const s2 = dPrime[tauEstimate + 1];
      const denom = 2 * (2 * s1 - s0 - s2);
      if (Math.abs(denom) > 1e-6) {
        const shift = (s2 - s0) / denom;
        refinedTau = tauEstimate + shift;
      }
    }

    const frequency = sampleRate / refinedTau;
    const clarity = Math.max(0, Math.min(1, 1 - dPrime[tauEstimate]));

    return { frequency, clarity };
  }

  /**
   * Computes 12-dimensional chroma vector from FFT spectrum (C, C#, D... B)
   */
  private computeChroma(freqData: Float32Array, sampleRate: number): number[] {
    const chroma = new Array(12).fill(0);
    const binCount = freqData.length;
    const binFreq = sampleRate / (binCount * 2);

    for (let i = 1; i < binCount; i++) {
      const freq = i * binFreq;
      // Focus on guitar musical frequencies (70Hz to 1200Hz)
      if (freq < 70 || freq > 1200) continue;

      // Convert dB [-100, 0] to linear amplitude
      const db = freqData[i];
      if (db < -75) continue;
      const mag = Math.pow(10, db / 20);

      const midiExact = 69 + 12 * Math.log2(freq / 440);
      const pitchClass = ((Math.round(midiExact) % 12) + 12) % 12;
      chroma[pitchClass] += mag;
    }

    // Normalize chroma vector
    const maxVal = Math.max(...chroma, 1e-6);
    return chroma.map((v) => v / maxVal);
  }

  /**
   * Detects best matching chord from chroma profile using chord templates
   */
  private detectChord(chroma: number[]): { chordId: string; confidence: number; name: string } | null {
    let bestMatch: { chordId: string; confidence: number; name: string } | null = null;
    let highestScore = 0;

    for (const [chordId, shape] of Object.entries(CHORD_LIBRARY)) {
      // Calculate correlation with chord's pitch classes
      let chordScore = 0;
      let nonChordPenalty = 0;

      const chordIndices = new Set(shape.pitchClasses.map((pc) => NOTE_NAMES.indexOf(pc)));

      for (let i = 0; i < 12; i++) {
        if (chordIndices.has(i)) {
          chordScore += chroma[i];
        } else {
          nonChordPenalty += chroma[i] * 0.4;
        }
      }

      const netScore = (chordScore / chordIndices.size) - (nonChordPenalty / (12 - chordIndices.size));

      if (netScore > highestScore) {
        highestScore = netScore;
        bestMatch = {
          chordId,
          confidence: Math.max(0, Math.min(1, netScore)),
          name: shape.name,
        };
      }
    }

    // Require decent confidence (> 0.55) to report a chord
    if (bestMatch && bestMatch.confidence >= 0.55) {
      return bestMatch;
    }

    return null;
  }

  // -------------------------------------------------------------
  // METRONOME (Zero-Jitter Web Audio Scheduling)
  // -------------------------------------------------------------

  public setMetronomeBpm(bpm: number): void {
    this.metronomeBpm = Math.max(30, Math.min(240, bpm));
  }

  public getMetronomeBpm(): number {
    return this.metronomeBpm;
  }

  public setMetronomeBeatsPerMeasure(beats: number): void {
    this.metronomeBeatsPerMeasure = Math.max(1, Math.min(12, beats));
  }

  public onMetronomeBeat(cb: (beat: number, isAccent: boolean, time: number) => void): () => void {
    this.metronomeCallbacks.add(cb);
    return () => this.metronomeCallbacks.delete(cb);
  }

  public async startMetronome(): Promise<void> {
    if (this.isMetronomeRunning) return;
    await this.ensureContext();
    this.isMetronomeRunning = true;
    this.currentMetronomeBeat = 0;
    this.nextBeatTime = this.ctx!.currentTime + 0.05;

    this.scheduleMetronome();
  }

  public stopMetronome(): void {
    this.isMetronomeRunning = false;
    if (this.metronomeTimer !== null) {
      window.clearTimeout(this.metronomeTimer);
      this.metronomeTimer = null;
    }
  }

  private scheduleMetronome(): void {
    if (!this.isMetronomeRunning || !this.ctx) return;

    const secondsPerBeat = 60.0 / this.metronomeBpm;
    const lookahead = 0.1; // 100ms lookahead window

    while (this.nextBeatTime < this.ctx.currentTime + lookahead) {
      const beatNum = (this.currentMetronomeBeat % this.metronomeBeatsPerMeasure) + 1;
      const isAccent = beatNum === 1;

      // Play audio click at exact scheduled time
      this.playClick(this.nextBeatTime, isAccent);

      // Notify listeners for UI animation sync
      const scheduleTime = this.nextBeatTime;
      const beatForCallback = beatNum;
      this.metronomeCallbacks.forEach((cb) => cb(beatForCallback, isAccent, scheduleTime));

      this.currentMetronomeBeat++;
      this.nextBeatTime += secondsPerBeat;
    }

    this.metronomeTimer = window.setTimeout(() => this.scheduleMetronome(), 25);
  }

  public isMetronomeMuted(): boolean {
    return this.settings.metronomeMuted;
  }

  public setMetronomeMuted(muted: boolean): void {
    this.settings.metronomeMuted = muted;
  }

  public toggleMetronomeMuted(): boolean {
    this.settings.metronomeMuted = !this.settings.metronomeMuted;
    return this.settings.metronomeMuted;
  }

  public playClickAtTime(time: number, isAccent: boolean): void {
    if (!this.ctx || this.settings.metronomeVolume <= 0.001) return;
    const t = Math.max(time, this.ctx.currentTime);
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(isAccent ? 1200 : 800, t);

    const volume = this.settings.metronomeVolume;
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.exponentialRampToValueAtTime(isAccent ? volume : volume * 0.7, t + 0.002);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.04);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(t);
    osc.stop(t + 0.05);
  }

  private playClick(time: number, isAccent: boolean): void {
    if (!this.ctx || this.settings.metronomeMuted || this.settings.metronomeVolume <= 0.001) return;
    this.playClickAtTime(time, isAccent);
  }

  // -------------------------------------------------------------
  // SYNTHESIS (Plucked Guitar Audio & Chord Demonstration)
  // -------------------------------------------------------------

  public async ensureAudioReady(): Promise<void> {
    await this.ensureContext();
  }

  public getAudioTime(): number {
    return this.ctx ? this.ctx.currentTime : 0;
  }

  /**
   * Plays a synthesized guitar pluck at a specific Web Audio timestamp
   */
  public playNoteAtTime(
    noteName: string,
    octave: number,
    startTime: number,
    durationSec: number = 0.85,
    gainScale: number = 1.0
  ): void {
    if (!this.ctx) return;

    const freq = noteToFrequency(noteName, octave, this.settings.a4Reference);
    const t = Math.max(startTime, this.ctx.currentTime);

    // Harmonic plucked string synthesis (fundamental + warm harmonics)
    const harmonics = [1, 2, 3, 4, 5];
    const gains = [0.6, 0.3, 0.15, 0.08, 0.04];

    harmonics.forEach((harmonic, idx) => {
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();

      osc.type = idx === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq * harmonic, t);

      gain.gain.setValueAtTime(0.001, t);
      gain.gain.exponentialRampToValueAtTime(Math.max(0.002, gains[idx] * 0.4 * gainScale), t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + durationSec / (harmonic * 0.7));

      osc.connect(gain);
      gain.connect(this.ctx!.destination);

      osc.start(t);
      osc.stop(t + durationSec);
    });
  }

  /**
   * Plays a synthesized guitar pluck for reference
   */
  public async playReferenceNote(noteName: string, octave: number, durationSec: number = 1.2): Promise<void> {
    await this.ensureContext();
    if (!this.ctx) return;
    this.playNoteAtTime(noteName, octave, this.ctx.currentTime, durationSec, 1.0);
  }

  /**
   * Plays a strummed chord shape with realistic stagger between strings
   */
  public async playChordShape(chordId: string): Promise<void> {
    const shape = CHORD_LIBRARY[chordId];
    if (!shape) return;

    await this.ensureContext();
    if (!this.ctx) return;

    const standardTuning = [
      { s: 6, note: 'E', oct: 2 },
      { s: 5, note: 'A', oct: 2 },
      { s: 4, note: 'D', oct: 3 },
      { s: 3, note: 'G', oct: 3 },
      { s: 2, note: 'B', oct: 3 },
      { s: 1, note: 'E', oct: 4 },
    ];

    let delay = 0;
    for (let i = 0; i < 6; i++) {
      const fret = shape.frets[i];
      if (fret >= 0) {
        // String is played
        const base = standardTuning[i];
        const midi = base.oct + 1; // calculate actual midi
        const stringNoteFreq = noteToFrequency(base.note, base.oct) * Math.pow(2, fret / 12);

        window.setTimeout(() => {
          this.playFrequency(stringNoteFreq, 1.5);
        }, delay * 1000);

        delay += 0.035; // 35ms strum stagger between strings
      }
    }
  }

  /**
   * Plays any 6-string guitar fret array [-1=mute, 0+=fret] with realistic strum stagger.
   */
  public async playFrets(
    frets: [number, number, number, number, number, number],
    staggerSec: number = 0.032,
    durationSec: number = 1.35
  ): Promise<void> {
    await this.ensureContext();
    if (!this.ctx) return;

    const standardTuning = [
      { note: 'E', oct: 2 },
      { note: 'A', oct: 2 },
      { note: 'D', oct: 3 },
      { note: 'G', oct: 3 },
      { note: 'B', oct: 3 },
      { note: 'E', oct: 4 },
    ];

    const baseTime = this.ctx.currentTime + 0.02;
    let stringIdx = 0;

    for (let i = 0; i < 6; i++) {
      const fret = frets[i];
      if (fret >= 0) {
        const base = standardTuning[i];
        const freq = noteToFrequency(base.note, base.oct, this.settings.a4Reference) * Math.pow(2, fret / 12);
        const gainScale = Math.max(0.55, 1.0 - stringIdx * 0.06);
        this.playStrumStringTone(freq, baseTime + stringIdx * staggerSec, durationSec, gainScale);
        stringIdx++;
      }
    }
  }

  /**
   * Plays an arbitrary set of chord notes (used by Circle of Fifths & Theory Guide)
   */
  public async playChordTones(
    notes: Array<{ noteName: string; octave: number }>,
    staggerSec: number = 0.04,
    durationSec: number = 1.4
  ): Promise<void> {
    if (notes.length === 0) return;
    await this.ensureContext();
    if (!this.ctx) return;

    const baseTime = this.ctx.currentTime + 0.02;
    notes.forEach((n, idx) => {
      this.playNoteAtTime(n.noteName, n.octave, baseTime + idx * staggerSec, durationSec, 0.78);
    });
  }

  /**
   * Plays an ascending scale or interval sequence cleanly on Web Audio clock
   */
  public async playScaleTones(
    notes: Array<{ noteName: string; octave: number }>,
    stepSec: number = 0.28,
    durationSec: number = 0.55
  ): Promise<void> {
    if (notes.length === 0) return;
    await this.ensureContext();
    if (!this.ctx) return;

    const baseTime = this.ctx.currentTime + 0.02;
    notes.forEach((n, idx) => {
      this.playNoteAtTime(n.noteName, n.octave, baseTime + idx * stepSec, durationSec, 0.85);
    });
  }

  /**
   * Plays a directional guitar chord strum (downstroke bass->treble or upstroke treble->mid)
   * or a crisp muted percussive brush at an exact Web Audio clock timestamp.
   */
  public playStrumAtTime(
    chordId: string,
    direction: 'down' | 'up',
    startTime: number,
    isAccented: boolean = false,
    durationSec: number = 0.52
  ): void {
    if (!this.ctx) return;
    const baseTime = Math.max(startTime, this.ctx.currentTime);

    if (chordId === 'muted') {
      this.playMutedStrumBrush(baseTime, direction, isAccented);
      return;
    }

    const voicing = buildStrumVoicingEvents(
      chordId,
      direction,
      isAccented,
      this.settings.a4Reference
    );
    if (voicing.length === 0) return;

    const clampedDuration = Math.max(0.2, Math.min(1.2, durationSec));
    for (const note of voicing) {
      this.playStrumStringTone(
        note.frequency,
        baseTime + note.delaySec,
        clampedDuration,
        note.gainScale
      );
    }
  }

  private playStrumStringTone(
    freq: number,
    startTime: number,
    durationSec: number,
    gainScale: number
  ): void {
    if (!this.ctx) return;
    const t = Math.max(startTime, this.ctx.currentTime);

    // Lightweight 2-harmonic plucked string synthesis (warm body + crisp overtone)
    const fundOsc = this.ctx.createOscillator();
    const fundGain = this.ctx.createGain();
    fundOsc.type = 'triangle';
    fundOsc.frequency.setValueAtTime(freq, t);

    const peakGain = Math.min(0.24, Math.max(0.02, 0.14 * gainScale));
    fundGain.gain.setValueAtTime(0.0001, t);
    fundGain.gain.exponentialRampToValueAtTime(peakGain, t + 0.008);
    fundGain.gain.exponentialRampToValueAtTime(0.0001, t + durationSec);

    fundOsc.connect(fundGain);
    fundGain.connect(this.ctx.destination);
    fundOsc.start(t);
    fundOsc.stop(t + durationSec + 0.02);

    const overtoneOsc = this.ctx.createOscillator();
    const overtoneGain = this.ctx.createGain();
    overtoneOsc.type = 'sine';
    overtoneOsc.frequency.setValueAtTime(freq * 2, t);

    overtoneGain.gain.setValueAtTime(0.0001, t);
    overtoneGain.gain.exponentialRampToValueAtTime(peakGain * 0.35, t + 0.006);
    overtoneGain.gain.exponentialRampToValueAtTime(0.0001, t + durationSec * 0.55);

    overtoneOsc.connect(overtoneGain);
    overtoneGain.connect(this.ctx.destination);
    overtoneOsc.start(t);
    overtoneOsc.stop(t + durationSec * 0.6);
  }

  private playMutedStrumBrush(
    startTime: number,
    direction: 'down' | 'up',
    isAccented: boolean
  ): void {
    if (!this.ctx) return;
    if (!this.mutedNoiseBuffer || this.mutedNoiseBuffer.sampleRate !== this.ctx.sampleRate) {
      const length = Math.max(1, Math.floor(this.ctx.sampleRate * 0.065));
      const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / length);
      }
      this.mutedNoiseBuffer = buffer;
    }

    const t = Math.max(startTime, this.ctx.currentTime);
    const src = this.ctx.createBufferSource();
    src.buffer = this.mutedNoiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(direction === 'down' ? 920 : 1450, t);
    filter.Q.setValueAtTime(2.2, t);

    const gain = this.ctx.createGain();
    const peak = (direction === 'down' ? 0.36 : 0.28) * (isAccented ? 1.25 : 1.0);
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.exponentialRampToValueAtTime(peak, t + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.055);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);

    src.start(t);
    src.stop(t + 0.065);
  }

  private playFrequency(freq: number, durationSec: number): void {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.2, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(now);
    osc.stop(now + durationSec);
  }

  /**
   * Plays a gentle, subtle high-frequency ping (above the guitar pitch/chroma
   * detection band so speaker output does not cause microphone false positives).
   */
  public async playSubtlePing(): Promise<void> {
    await this.ensureContext();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    // 1567.98 Hz (G6) — soft chime above the 65–1250 Hz guitar detection band
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1567.98, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.08, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(now);
    osc.stop(now + 0.18);
  }

  // -------------------------------------------------------------
  // SPEECH CUES (Audible Coaching)
  // -------------------------------------------------------------

  public speak(phrase: string): void {
    if (!this.settings.speechCuesEnabled) return;
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;

    const now = performance.now();
    // Prevent overlapping chatter (at least 1.5s between cues unless different)
    if (now - this.lastSpokenTime < 1400 && phrase === this.lastSpokenPhrase) return;

    window.speechSynthesis.cancel(); // Stop prior cue
    const utterance = new SpeechSynthesisUtterance(phrase);
    utterance.rate = 1.2;
    utterance.pitch = 1.0;
    utterance.volume = 0.85;

    this.lastSpokenTime = now;
    this.lastSpokenPhrase = phrase;
    window.speechSynthesis.speak(utterance);
  }
}

export const audioEngine = new AudioEngineService();
