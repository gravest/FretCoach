import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  NOTE_NAMES,
  SCALES,
  generateScaleSequence,
  GUITAR_TUNINGS,
  type NoteName,
  type ScaleExerciseTarget,
} from '../../utils/musicTheory.ts';
import { audioEngine } from '../../utils/audioEngine.ts';
import { evaluatePitch, updateSessionStats, type SessionStats } from '../../utils/scoring.ts';
import { savePracticeSession } from '../../utils/practiceStorage.ts';
import { FretboardVisualizer } from '../visualizers/FretboardVisualizer.tsx';
import { TunerMeter } from '../visualizers/TunerMeter.tsx';
import { RotateCcw, Volume2, SkipForward, Bell, BellOff, Play, Square } from 'lucide-react';

export interface ScalePracticeModuleProps {
  initialConfig?: {
    root?: NoteName;
    scaleId?: string;
    box?: number;
    direction?: 'ascending' | 'descending' | 'both';
    bpm?: number;
  };
  onBackToHome: () => void;
}

export const ScalePracticeModule: React.FC<ScalePracticeModuleProps> = ({
  initialConfig,
}) => {
  // Practice configuration
  const [instrumentTuning, setInstrumentTuning] = useState<string>(audioEngine.settings.instrumentTuning || 'standard');
  const currentTuning = GUITAR_TUNINGS[instrumentTuning] || GUITAR_TUNINGS.standard;
  const [rootNote, setRootNote] = useState<NoteName>(initialConfig?.root || 'A');
  const [scaleId, setScaleId] = useState<string>(initialConfig?.scaleId || 'minorPentatonic');
  const [boxPosition, setBoxPosition] = useState<number>(initialConfig?.box || 1);
  const [direction, setDirection] = useState<'ascending' | 'descending' | 'both'>(
    initialConfig?.direction || 'ascending'
  );
  const [practiceMode, setPracticeMode] = useState<'guided' | 'learn' | 'challenge'>('guided');
  const [displayMode, setDisplayMode] = useState<'names' | 'degrees' | 'fingers' | 'target_only'>('names');
  const [octaveRule, setOctaveRule] = useState<'any_octave' | 'exact_octave'>('any_octave');

  // Metronome & Play-Along state
  const [isMetronomeOn, setIsMetronomeOn] = useState<boolean>(false);
  const [bpm, setBpm] = useState<number>(initialConfig?.bpm || 60);
  const [isPlayingAlong, setIsPlayingAlong] = useState<boolean>(false);
  const [playSpeed, setPlaySpeed] = useState<number>(1);

  // Sequence state
  const [sequence, setSequence] = useState<ScaleExerciseTarget[]>([]);
  const [currentIndex, setCurrentIndex] = useState<number>(0);

  // Audio & Detection state
  const [detectedPitch, setDetectedPitch] = useState<import('../../utils/musicTheory.ts').PitchInfo | null>(null);
  const [feedbackGrade, setFeedbackGrade] = useState<'idle' | 'correct' | 'incorrect'>('idle');
  const [feedbackMessage, setFeedbackMessage] = useState<string>('Play target note on guitar');

  // Refs for zero-jitter, non-blocking real-time pitch detection
  const sequenceRef = useRef<ScaleExerciseTarget[]>([]);
  const currentIndexRef = useRef<number>(0);
  const isAdvancingRef = useRef<boolean>(false);
  const lastCorrectTimeRef = useRef<number>(0);
  const isPlayingAlongRef = useRef<boolean>(false);

  // Session Stats
  const [stats, setStats] = useState<SessionStats>({
    module: 'scales',
    exerciseName: `${rootNote} ${SCALES[scaleId]?.name || ''}`,
    totalAttempts: 0,
    correctAttempts: 0,
    accuracy: 0,
    currentStreak: 0,
    bestStreak: 0,
    durationSeconds: 0,
    mistakes: {},
  });

  const sessionStartTime = useRef<number>(Date.now());
  const scaleDef = SCALES[scaleId] || SCALES.minorPentatonic;

  // Keep refs in sync with state
  useEffect(() => {
    sequenceRef.current = sequence;
  }, [sequence]);

  useEffect(() => {
    currentIndexRef.current = currentIndex;
  }, [currentIndex]);

  useEffect(() => {
    isPlayingAlongRef.current = isPlayingAlong;
  }, [isPlayingAlong]);

  // Build target sequence
  const rebuildSequence = useCallback(() => {
    const seq = generateScaleSequence(rootNote, scaleDef, boxPosition, direction, currentTuning);
    setSequence(seq);
    sequenceRef.current = seq;
    setCurrentIndex(0);
    currentIndexRef.current = 0;
    isAdvancingRef.current = false;
    setFeedbackGrade('idle');
    setFeedbackMessage(`Play target note: ${seq[0]?.noteName || ''}`);
  }, [rootNote, scaleDef, boxPosition, direction, currentTuning]);

  useEffect(() => {
    rebuildSequence();
    setStats((prev) => ({
      ...prev,
      exerciseName: `${rootNote} ${scaleDef.name} (${currentTuning.name}, Box ${boxPosition})`,
    }));
  }, [rebuildSequence, rootNote, scaleDef.name, boxPosition, currentTuning.name]);

  // Metronome control
  useEffect(() => {
    audioEngine.setMetronomeBpm(bpm);
    if (isMetronomeOn) {
      audioEngine.setMetronomeMuted(false);
      audioEngine.startMetronome();
    } else {
      audioEngine.setMetronomeMuted(true);
      audioEngine.stopMetronome();
    }
    return () => audioEngine.stopMetronome();
  }, [isMetronomeOn, bpm]);

  // Play-Along timed sequence playback
  useEffect(() => {
    if (!isPlayingAlong) return;

    const intervalMs = Math.max(150, Math.round((60000 / bpm) / playSpeed));
    const noteDurationSec = Math.min(1.2, Math.max(0.22, (intervalMs / 1000) * 0.88));

    const playCurrentStep = () => {
      const seq = sequenceRef.current;
      if (seq.length === 0) return;
      const idx = currentIndexRef.current % seq.length;
      const note = seq[idx];
      if (note) {
        audioEngine.playReferenceNote(note.noteName, note.octave, noteDurationSec);
      }
    };

    // Play the current note immediately when starting
    playCurrentStep();

    const timerId = window.setInterval(() => {
      const seq = sequenceRef.current;
      if (seq.length === 0) return;
      const nextIdx = (currentIndexRef.current + 1) % seq.length;
      currentIndexRef.current = nextIdx;
      setCurrentIndex(nextIdx);
      setFeedbackGrade('idle');
      setFeedbackMessage(`Play along: ${seq[nextIdx].scientificName}`);
      const nextNote = seq[nextIdx];
      if (nextNote) {
        audioEngine.playReferenceNote(nextNote.noteName, nextNote.octave, noteDurationSec);
      }
    }, intervalMs);

    return () => {
      window.clearInterval(timerId);
    };
  }, [isPlayingAlong, bpm, playSpeed]);

  // Toggle metronome handler
  const handleToggleMetronome = () => {
    setIsMetronomeOn((prev) => {
      const next = !prev;
      if (next) {
        audioEngine.setMetronomeMuted(false);
        audioEngine.startMetronome();
      } else {
        audioEngine.setMetronomeMuted(true);
        audioEngine.stopMetronome();
      }
      return next;
    });
  };

  // Immediate note advance handler
  const advanceToNextNote = useCallback(() => {
    const seq = sequenceRef.current;
    if (seq.length === 0) return;
    const nextIdx = (currentIndexRef.current + 1) % seq.length;
    currentIndexRef.current = nextIdx;
    setCurrentIndex(nextIdx);

    if (nextIdx === 0) {
      audioEngine.speak('Scale complete!');
    }
  }, []);

  // Real-time audio pitch detection loop
  useEffect(() => {
    let animId: number;
    let active = true;

    if (audioEngine.micStatus !== 'active') {
      audioEngine.startMicrophone();
    }

    const loop = () => {
      if (!active) return;

      const res = audioEngine.analyze();
      setDetectedPitch(res.pitchInfo);

      const seq = sequenceRef.current;
      const curIdx = currentIndexRef.current;
      const target = seq[curIdx];

      if (res.pitchInfo && target && !isAdvancingRef.current) {
        // Check if note matches
        const noteNameMatches = res.pitchInfo.noteName === target.noteName;
        const octaveMatches = res.pitchInfo.octave === target.octave;
        const isRightNote = octaveRule === 'exact_octave' ? (noteNameMatches && octaveMatches) : noteNameMatches;

        if (isRightNote) {
          const now = performance.now();
          // Short cooldown to prevent double triggering on string resonance
          if (now - lastCorrectTimeRef.current > 280) {
            lastCorrectTimeRef.current = now;
            isAdvancingRef.current = true;

            // Immediately mark correct
            setFeedbackGrade('correct');
            setFeedbackMessage(`✓ CORRECT — ${res.pitchInfo.scientificName}`);
            audioEngine.playSubtlePing();

            setStats((prev) => updateSessionStats(prev, true));

            // Only auto-advance on pitch detection when not in timed Play-Along mode
            if (!isPlayingAlongRef.current) {
              setTimeout(() => {
                if (!active) return;
                advanceToNextNote();
                setFeedbackGrade('idle');
                setFeedbackMessage('Play next note on guitar');
                isAdvancingRef.current = false;
              }, 240);
            } else {
              setTimeout(() => {
                if (!active) return;
                isAdvancingRef.current = false;
              }, 180);
            }
          }
        } else if (res.clarity > 0.85 && Math.abs(res.pitchInfo.cents) < 30) {
          // Distinct wrong note played
          setFeedbackGrade('incorrect');
          setFeedbackMessage(`PLAYED ${res.pitchInfo.scientificName} (TARGET ${target.scientificName})`);
          setStats((prev) => updateSessionStats(prev, false, target.noteName));
        }
      }

      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);

    return () => {
      active = false;
      cancelAnimationFrame(animId);
    };
  }, [octaveRule, advanceToNextNote]);

  // Clean exit save
  useEffect(() => {
    return () => {
      const duration = Math.round((Date.now() - sessionStartTime.current) / 1000);
      if (stats.totalAttempts > 0) {
        savePracticeSession({ ...stats, durationSeconds: duration }, practiceMode, bpm);
      }
    };
  }, [stats, practiceMode, bpm]);

  // Keyboard shortcut listeners: Space (Advance/Play), M (Metronome), R (Restart), N (Next), +/- (BPM)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return;
      if (e.key === 'm' || e.key === 'M') {
        handleToggleMetronome();
      } else if (e.code === 'Space') {
        e.preventDefault();
        handleToggleMetronome();
      } else if (e.key === 'r' || e.key === 'R') {
        rebuildSequence();
      } else if (e.key === 'n' || e.key === 'N') {
        advanceToNextNote();
      } else if (e.key === '+' || e.key === '=') {
        setBpm((b) => Math.min(240, b + 5));
      } else if (e.key === '-' || e.key === '_') {
        setBpm((b) => Math.max(30, b - 5));
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [advanceToNextNote, rebuildSequence]);

  const currentTarget = sequence[currentIndex] || null;

  return (
    <div className="w-full flex flex-col items-center">
      {/* Exercise Configuration Bar */}
      <div className="w-full bg-stone-900/90 border border-stone-800 rounded-2xl p-4 mb-6 flex flex-wrap items-center justify-between gap-4">
        {/* Instrument, Scale & Key Selectors */}
        <div className="flex flex-wrap items-center gap-3">
          <div>
            <label className="text-[11px] uppercase font-mono text-stone-400 block mb-1">Instrument</label>
            <select
              value={instrumentTuning}
              onChange={(e) => {
                const nextTuning = e.target.value;
                setInstrumentTuning(nextTuning);
                audioEngine.settings.instrumentTuning = nextTuning;
              }}
              className="bg-stone-800 text-cyan-300 font-bold px-3 py-1.5 rounded-xl border border-stone-700 text-sm focus:ring-2 focus:ring-emerald-500"
              aria-label="Instrument tuning"
            >
              {Object.values(GUITAR_TUNINGS).map((t) => (
                <option key={t.id} value={t.id}>{t.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-[11px] uppercase font-mono text-stone-400 block mb-1">Key Root</label>
            <select
              value={rootNote}
              onChange={(e) => setRootNote(e.target.value as NoteName)}
              className="bg-stone-800 text-white font-bold px-3 py-1.5 rounded-xl border border-stone-700 text-sm focus:ring-2 focus:ring-emerald-500"
              aria-label="Root note"
            >
              {NOTE_NAMES.map((n) => (
                <option key={n} value={n}>{n}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-[11px] uppercase font-mono text-stone-400 block mb-1">Scale Type</label>
            <select
              value={scaleId}
              onChange={(e) => setScaleId(e.target.value)}
              className="bg-stone-800 text-white font-bold px-3 py-1.5 rounded-xl border border-stone-700 text-sm focus:ring-2 focus:ring-emerald-500"
              aria-label="Scale type"
            >
              {Object.values(SCALES).map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-[11px] uppercase font-mono text-stone-400 block mb-1">Position / Box</label>
            <select
              value={boxPosition}
              onChange={(e) => setBoxPosition(Number(e.target.value))}
              className="bg-stone-800 text-white font-bold px-3 py-1.5 rounded-xl border border-stone-700 text-sm focus:ring-2 focus:ring-emerald-500"
              aria-label="Box position"
            >
              {[1, 2, 3, 4, 5].map((b) => (
                <option key={b} value={b}>Position {b}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-[11px] uppercase font-mono text-stone-400 block mb-1">Direction</label>
            <select
              value={direction}
              onChange={(e) => setDirection(e.target.value as 'ascending' | 'descending' | 'both')}
              className="bg-stone-800 text-white font-bold px-3 py-1.5 rounded-xl border border-stone-700 text-sm focus:ring-2 focus:ring-emerald-500"
              aria-label="Scale direction"
            >
              <option value="ascending">Ascending (Low → High)</option>
              <option value="descending">Descending (High → Low)</option>
              <option value="both">Both (Up & Down)</option>
            </select>
          </div>
        </div>

        {/* Mode & Octave Toggle */}
        <div className="flex flex-wrap items-center gap-3">
          <div>
            <label className="text-[11px] uppercase font-mono text-stone-400 block mb-1">Octave Matching</label>
            <div className="flex rounded-xl bg-stone-800 p-0.5 border border-stone-700 text-xs">
              <button
                type="button"
                onClick={() => setOctaveRule('any_octave')}
                className={`px-2.5 py-1 rounded-lg font-semibold transition ${
                  octaveRule === 'any_octave' ? 'bg-emerald-500 text-black' : 'text-stone-300'
                }`}
                title="Identify correct note at any octave"
              >
                Any Octave
              </button>
              <button
                type="button"
                onClick={() => setOctaveRule('exact_octave')}
                className={`px-2.5 py-1 rounded-lg font-semibold transition ${
                  octaveRule === 'exact_octave' ? 'bg-emerald-500 text-black' : 'text-stone-300'
                }`}
                title="Requires exact string octave pitch"
              >
                Exact Octave
              </button>
            </div>
          </div>

          <div>
            <label className="text-[11px] uppercase font-mono text-stone-400 block mb-1">Fretboard Labels</label>
            <div className="flex rounded-xl bg-stone-800 p-0.5 border border-stone-700 text-xs">
              <button
                type="button"
                onClick={() => setDisplayMode('names')}
                className={`px-2.5 py-1 rounded-lg font-semibold transition ${displayMode === 'names' ? 'bg-emerald-500 text-black' : 'text-stone-300'}`}
              >
                Notes
              </button>
              <button
                type="button"
                onClick={() => setDisplayMode('degrees')}
                className={`px-2.5 py-1 rounded-lg font-semibold transition ${displayMode === 'degrees' ? 'bg-emerald-500 text-black' : 'text-stone-300'}`}
              >
                Degrees
              </button>
              <button
                type="button"
                onClick={() => setDisplayMode('target_only')}
                className={`px-2.5 py-1 rounded-lg font-semibold transition ${displayMode === 'target_only' ? 'bg-emerald-500 text-black' : 'text-stone-300'}`}
              >
                Target Only
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* CENTER STAGE: GIANT CURRENT TARGET WITH FIXED ZERO-JITTER GEOMETRY */}
      <div className="w-full flex flex-col items-center justify-center py-6">
        <div className="text-xs uppercase tracking-widest font-mono text-stone-400 mb-2">
          Step {currentIndex + 1} of {sequence.length} • {rootNote} {scaleDef.name} ({currentTuning.name})
        </div>

        {currentTarget && (
          <div className="flex flex-col items-center">
            {/* Giant Target Note Display - fixed height & alignment to prevent layout bounce */}
            <div className="flex items-center justify-center gap-3 h-36 md:h-44 min-w-[280px]">
              <span className="text-9xl md:text-[140px] font-black text-white tracking-tighter leading-none drop-shadow-[0_0_40px_rgba(255,255,255,0.2)]">
                {currentTarget.noteName}
              </span>
              <span className="text-4xl md:text-5xl font-mono font-bold text-amber-400 leading-none">
                {currentTarget.octave}
              </span>
            </div>

            {/* String & Fret Physical Placement */}
            <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-4 mt-2">
              <span className="px-3 sm:px-4 py-1.5 bg-stone-800 text-white font-mono font-bold rounded-xl text-base sm:text-lg border border-stone-700">
                STRING {currentTarget.stringNumber}
              </span>
              <span className="px-3 sm:px-4 py-1.5 bg-amber-500/20 text-amber-300 font-mono font-bold rounded-xl text-base sm:text-lg border border-amber-500/40">
                FRET {currentTarget.fret} {currentTarget.fret === 0 ? '(OPEN)' : ''}
              </span>
              {currentTarget.degreeName && (
                <span className="px-3 py-1.5 bg-cyan-950 text-cyan-300 font-mono font-bold rounded-xl text-sm border border-cyan-800">
                  DEGREE {currentTarget.degreeName} {currentTarget.isRoot ? '(ROOT)' : ''}
                </span>
              )}
            </div>
          </div>
        )}

        {/* Live Audio Feedback Banner - fixed width & height to prevent horizontal or vertical shifts */}
        <div className="mt-6 min-h-14 w-full flex items-center justify-center">
          <div
            className={`w-full max-w-md text-center px-4 sm:px-8 py-2.5 rounded-2xl text-lg sm:text-xl font-black uppercase tracking-wider shadow-xl transition-colors duration-150 ${
              feedbackGrade === 'correct'
                ? 'bg-emerald-500 text-black shadow-emerald-500/30'
                : feedbackGrade === 'incorrect'
                ? 'bg-rose-600 text-white shadow-rose-600/30'
                : 'bg-stone-800/80 text-stone-300 border border-stone-700'
            }`}
          >
            {feedbackMessage}
          </div>
        </div>

        {/* Auto-Advance / Play-Along indicator */}
        <div className="mt-2 text-xs font-mono text-stone-400">
          {isPlayingAlong
            ? `Playing sequence in time at ${Math.round(bpm * playSpeed)} effective BPM (${bpm} BPM × ${playSpeed}x) • Play along on ${currentTuning.name.toLowerCase()}`
            : `Auto-advancing upon pitch detection • Play note on ${currentTuning.name.toLowerCase()} to trigger next note`}
        </div>
      </div>

      {/* LOWER CENTER: INTERACTIVE GUITAR / UKULELE FRETBOARD */}
      <div className="w-full my-4">
        <FretboardVisualizer
          tuning={currentTuning}
          currentTarget={currentTarget}
          detectedNote={detectedPitch}
          highlightedPositions={sequence.map((item) => ({
            stringNumber: item.stringNumber,
            fret: item.fret,
            noteName: item.noteName,
            isRoot: item.isRoot,
            degreeName: item.degreeName,
          }))}
          displayMode={displayMode}
          minFret={0}
          maxFret={16}
        />
      </div>

      {/* Mini Pitch Deviations Tuner Strip */}
      <div className="w-full max-w-xl my-2">
        <TunerMeter
          pitchInfo={detectedPitch}
          targetNote={currentTarget?.noteName}
          targetOctave={currentTarget?.octave}
          toleranceCents={audioEngine.settings.toleranceCents}
        />
      </div>

      {/* BOTTOM CONTROLLER BAR: Metronome Toggle, Skip, Restart, Tempo */}
      <div className="w-full bg-stone-900 border border-stone-800 rounded-3xl p-6 mt-6 flex flex-wrap items-center justify-between gap-6 shadow-2xl">
        <div className="flex flex-wrap items-center gap-3">
          {/* Play Along Sequence Button */}
          <button
            onClick={() => setIsPlayingAlong((p) => !p)}
            className={`px-6 py-4 rounded-2xl font-black text-base flex items-center gap-2.5 transition active:scale-95 shadow-xl border ${
              isPlayingAlong
                ? 'bg-rose-500 hover:bg-rose-400 text-white border-rose-400 shadow-rose-500/30'
                : 'bg-emerald-500 hover:bg-emerald-400 text-black border-emerald-400 shadow-emerald-500/30'
            }`}
            title="Play sequence in time to play along"
            aria-label={isPlayingAlong ? 'Stop Play Along' : 'Start Play Along'}
          >
            {isPlayingAlong ? <Square className="w-5 h-5 fill-current" /> : <Play className="w-5 h-5 fill-current" />}
            <span>{isPlayingAlong ? 'STOP' : 'PLAY ALONG'}</span>
          </button>

          {/* Dedicated Metronome On/Off Button */}
          <button
            onClick={handleToggleMetronome}
            className={`px-6 py-4 rounded-2xl font-black text-base flex items-center gap-2.5 transition active:scale-95 shadow-xl border ${
              isMetronomeOn
                ? 'bg-amber-500 hover:bg-amber-400 text-black border-amber-400 shadow-amber-500/30'
                : 'bg-stone-800 hover:bg-stone-700 text-stone-300 border-stone-700'
            }`}
            title="Toggle Metronome (M or Space)"
            aria-label={isMetronomeOn ? 'Turn Metronome OFF' : 'Turn Metronome ON'}
          >
            {isMetronomeOn ? <Bell className="w-5 h-5 fill-current" /> : <BellOff className="w-5 h-5 text-stone-400" />}
            <span>METRONOME: {isMetronomeOn ? 'ON' : 'OFF'}</span>
          </button>

          {/* Skip / Next Note */}
          <button
            onClick={advanceToNextNote}
            className="px-5 py-4 bg-stone-800 hover:bg-stone-700 text-cyan-300 rounded-2xl transition border border-stone-700 flex items-center gap-2 font-mono text-sm font-bold"
            title="Next note (N)"
            aria-label="Skip to next note"
          >
            <SkipForward className="w-5 h-5" />
            <span>Next Note (N)</span>
          </button>

          {/* Restart */}
          <button
            onClick={() => {
              setIsPlayingAlong(false);
              rebuildSequence();
            }}
            className="p-4 bg-stone-800 hover:bg-stone-700 text-stone-300 rounded-2xl transition border border-stone-700"
            title="Restart scale (R)"
            aria-label="Restart scale exercise"
          >
            <RotateCcw className="w-5 h-5" />
          </button>

          {/* Reference Tone */}
          {currentTarget && (
            <button
              onClick={() => audioEngine.playReferenceNote(currentTarget.noteName, currentTarget.octave, 1.5)}
              className="px-4 py-4 bg-stone-800 hover:bg-stone-700 text-cyan-400 rounded-2xl transition border border-stone-700 flex items-center gap-2 font-mono text-sm font-bold"
              title="Hear reference note"
              aria-label="Play reference audio"
            >
              <Volume2 className="w-5 h-5" />
              <span>Hear Note</span>
            </button>
          )}
        </div>

        {/* BPM & Variable Speed Controls */}
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setBpm((b) => Math.max(30, b - 5))}
              className="w-12 h-12 bg-stone-800 hover:bg-stone-700 text-white rounded-xl font-black text-2xl flex items-center justify-center border border-stone-700 active:scale-95"
              aria-label="Decrease tempo by 5 BPM"
            >
              -
            </button>
            <div className="flex flex-col items-center min-w-[70px]">
              <span className="text-2xl font-black text-white">{bpm}</span>
              <span className="text-[10px] font-mono uppercase text-stone-400">BPM</span>
            </div>
            <button
              onClick={() => setBpm((b) => Math.min(240, b + 5))}
              className="w-12 h-12 bg-stone-800 hover:bg-stone-700 text-white rounded-xl font-black text-2xl flex items-center justify-center border border-stone-700 active:scale-95"
              aria-label="Increase tempo by 5 BPM"
            >
              +
            </button>
          </div>

          <div className="flex flex-col">
            <span className="text-[10px] font-mono uppercase text-stone-400 mb-1">Speed</span>
            <div className="flex items-center bg-stone-800 p-1 rounded-xl border border-stone-700 gap-1">
              {[0.5, 0.75, 1, 1.25, 1.5].map((spd) => (
                <button
                  key={spd}
                  type="button"
                  onClick={() => setPlaySpeed(spd)}
                  className={`px-2.5 py-1.5 rounded-lg font-mono text-xs font-bold transition ${
                    playSpeed === spd
                      ? 'bg-emerald-500 text-black'
                      : 'text-stone-300 hover:text-white hover:bg-stone-700'
                  }`}
                  aria-label={`Set playback speed to ${spd}x`}
                >
                  {spd}x
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Stats Badges */}
        <div className="flex items-center gap-6">
          <div className="text-right">
            <div className="text-xs font-mono text-stone-400 uppercase">Streak</div>
            <div className="text-2xl font-black text-amber-400">{stats.currentStreak}</div>
          </div>
          <div className="text-right">
            <div className="text-xs font-mono text-stone-400 uppercase">Accuracy</div>
            <div className="text-2xl font-black text-emerald-400">{stats.accuracy}%</div>
          </div>
        </div>
      </div>
    </div>
  );
};
