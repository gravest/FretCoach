import React, { useState, useEffect, useRef } from 'react';
import {
  STRUMMING_PATTERNS,
  type StrummingPattern,
} from '../../utils/musicTheory.ts';
import { audioEngine } from '../../utils/audioEngine.ts';
import {
  computeAudioTimelineState,
  STRUM_CHORD_OPTIONS,
  type ScheduledRhythmStep,
} from '../../utils/rhythmTiming.ts';
import { evaluateRhythmOnset, updateSessionStats, type SessionStats, type RhythmEvaluation } from '../../utils/scoring.ts';
import { savePracticeSession } from '../../utils/practiceStorage.ts';
import { RhythmTimelineVisualizer } from '../visualizers/RhythmTimelineVisualizer.tsx';
import { Play, Pause, RotateCcw, TrendingUp, Bell, BellOff, Volume2, VolumeX, Headphones, Square } from 'lucide-react';

export interface StrummingRhythmModuleProps {
  initialConfig?: {
    patternId?: string;
    bpm?: number;
  };
  onBackToHome: () => void;
}

export const StrummingRhythmModule: React.FC<StrummingRhythmModuleProps> = ({
  initialConfig,
}) => {
  const [patternId, setPatternId] = useState<string>(initialConfig?.patternId || 'folk_rock');
  const [bpm, setBpm] = useState<number>(initialConfig?.bpm || 70);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [isPreviewingBar, setIsPreviewingBar] = useState<boolean>(false);
  const [strumAudioEnabled, setStrumAudioEnabled] = useState<boolean>(true);
  const [strumChordId, setStrumChordId] = useState<string>('G');
  const [isMetronomeMuted, setIsMetronomeMuted] = useState<boolean>(audioEngine.isMetronomeMuted());
  const [tempoLadderEnabled, setTempoLadderEnabled] = useState<boolean>(true);

  // Playhead & Rhythm Tracking
  const [measureProgress, setMeasureProgress] = useState<number>(0);
  const [currentStepIndex, setCurrentStepIndex] = useState<number>(0);
  const [currentBeat, setCurrentBeat] = useState<number>(1);
  const [resetTick, setResetTick] = useState<number>(0);
  const [recentEvaluation, setRecentEvaluation] = useState<RhythmEvaluation | null>(null);

  // Session Stats
  const [stats, setStats] = useState<SessionStats>({
    module: 'strumming',
    exerciseName: 'Strumming & Rhythm',
    totalAttempts: 0,
    correctAttempts: 0,
    accuracy: 0,
    currentStreak: 0,
    bestStreak: 0,
    durationSeconds: 0,
    mistakes: {},
  });

  const sessionStartTime = useRef<number>(Date.now());
  const liveTimelineRef = useRef<HTMLDivElement>(null);
  const scheduledStepsRef = useRef<ScheduledRhythmStep[]>([]);
  const consecutiveCleanMeasuresRef = useRef<number>(0);

  // Auto-scroll live rhythm bar into view when starting playback or preview if offscreen on mobile
  useEffect(() => {
    if (!isPlaying && !isPreviewingBar) return;
    const el = liveTimelineRef.current;
    if (!el || typeof window === 'undefined') return;
    const rect = el.getBoundingClientRect();
    const topSafeMargin = 72;
    const bottomSafeMargin = 16;
    if (rect.top < topSafeMargin || rect.bottom > window.innerHeight - bottomSafeMargin) {
      const targetTop = Math.max(0, window.scrollY + rect.top - topSafeMargin);
      window.scrollTo({ top: targetTop, behavior: 'smooth' });
    }
  }, [isPlaying, isPreviewingBar]);

  const pattern: StrummingPattern = STRUMMING_PATTERNS[patternId] || STRUMMING_PATTERNS.folk_rock;
  const beatsInMeasure = pattern.timeSignature === '3/4' ? 3 : 4;

  // Live refs so changing tempo/mute/chord/audio/ladder never glitches or restarts the active beat
  const bpmRef = useRef<number>(bpm);
  const isMetronomeMutedRef = useRef<boolean>(isMetronomeMuted);
  const tempoLadderEnabledRef = useRef<boolean>(tempoLadderEnabled);
  const strumAudioEnabledRef = useRef<boolean>(strumAudioEnabled);
  const strumChordIdRef = useRef<string>(strumChordId);
  const patternRef = useRef<StrummingPattern>(pattern);
  const beatsInMeasureRef = useRef<number>(beatsInMeasure);

  useEffect(() => {
    bpmRef.current = bpm;
    audioEngine.setMetronomeBpm(bpm);
  }, [bpm]);

  useEffect(() => {
    isMetronomeMutedRef.current = isMetronomeMuted;
    audioEngine.setMetronomeMuted(isMetronomeMuted);
  }, [isMetronomeMuted]);

  useEffect(() => {
    tempoLadderEnabledRef.current = tempoLadderEnabled;
  }, [tempoLadderEnabled]);

  useEffect(() => {
    strumAudioEnabledRef.current = strumAudioEnabled;
    if (strumAudioEnabled) {
      setRecentEvaluation(null);
    }
  }, [strumAudioEnabled]);

  useEffect(() => {
    strumChordIdRef.current = strumChordId;
  }, [strumChordId]);

  useEffect(() => {
    patternRef.current = pattern;
    beatsInMeasureRef.current = beatsInMeasure;
  }, [pattern, beatsInMeasure]);

  // Only engage microphone onset analysis when in solo mic mode (Strum Audio OFF)
  useEffect(() => {
    if (isPlaying && !strumAudioEnabled && audioEngine.micStatus !== 'active') {
      audioEngine.startMicrophone();
    }
  }, [isPlaying, strumAudioEnabled]);

  // Unified sample-accurate Web Audio lookahead scheduler + 60fps playhead & mic onset detector
  useEffect(() => {
    if (!isPlaying && !isPreviewingBar) {
      scheduledStepsRef.current = [];
      setMeasureProgress(0);
      setCurrentStepIndex(0);
      setCurrentBeat(1);
      return;
    }

    const isPreviewOnly = !isPlaying && isPreviewingBar;
    let active = true;
    let schedulerTimer: number | null = null;
    let animId = 0;

    // Ensure standalone global metronome isn't competing with our unified scheduler
    audioEngine.stopMetronome();

    const startScheduler = async () => {
      await audioEngine.ensureAudioReady();
      if (!active) return;

      let nextStepTime = audioEngine.getAudioTime() + 0.06;
      let stepCounter = 0;
      let previewEndTime: number | null = null;
      scheduledStepsRef.current = [];

      const scheduleAhead = () => {
        if (!active) return;
        const currentAudioTime = audioEngine.getAudioTime();
        const lookaheadSec = 0.12;

        while (nextStepTime < currentAudioTime + lookaheadSec) {
          const activePattern = patternRef.current;
          const stepCount = Math.max(1, activePattern.events.length);
          if (isPreviewOnly && stepCounter >= stepCount) {
            break;
          }

          const beatsCount = beatsInMeasureRef.current;
          const stepsPerBeat = stepCount / beatsCount;
          const stepDurationSec = 60 / bpmRef.current / stepsPerBeat;

          const barNum = Math.floor(stepCounter / stepCount);
          const stepIdx = stepCounter % stepCount;
          const evt = activePattern.events[stepIdx];
          const beatNum = evt ? evt.beat : Math.floor(stepIdx / stepsPerBeat) + 1;

          // Tempo ladder progression cleanly on bar boundaries (continuous play only)
          if (!isPreviewOnly && stepIdx === 0 && barNum > 0 && tempoLadderEnabledRef.current) {
            consecutiveCleanMeasuresRef.current += 1;
            if (consecutiveCleanMeasuresRef.current >= 3) {
              consecutiveCleanMeasuresRef.current = 0;
              setBpm((b) => Math.min(200, b + 4));
              audioEngine.speak('Tempo up');
            }
          }

          // Schedule metronome click on exact beat boundaries
          if (!isMetronomeMutedRef.current && stepIdx % stepsPerBeat === 0) {
            audioEngine.playClickAtTime(nextStepTime, stepIdx === 0);
          }

          // Schedule synthesized guitar chord strum or percussive brush on strokes
          if (
            (isPreviewOnly || strumAudioEnabledRef.current) &&
            evt &&
            (evt.stroke === 'down' || evt.stroke === 'up')
          ) {
            audioEngine.playStrumAtTime(
              strumChordIdRef.current,
              evt.stroke,
              nextStepTime,
              evt.isAccented,
              Math.min(0.75, stepDurationSec * 1.45)
            );
          }

          const perfTimeMs = performance.now() + (nextStepTime - currentAudioTime) * 1000;
          scheduledStepsRef.current.push({
            bar: barNum,
            stepIdx,
            beat: beatNum,
            audioTime: nextStepTime,
            stepDurationSec,
            perfTimeMs,
            hasStroke: Boolean(evt && evt.stroke !== 'rest'),
          });
          if (scheduledStepsRef.current.length > 32) {
            scheduledStepsRef.current.shift();
          }

          stepCounter += 1;
          nextStepTime += stepDurationSec;

          if (isPreviewOnly && stepCounter >= stepCount) {
            previewEndTime = nextStepTime;
          }
        }
      };

      scheduleAhead();
      schedulerTimer = window.setInterval(scheduleAhead, 20);

      const renderLoop = () => {
        if (!active) return;

        const nowAudio = audioEngine.getAudioTime();
        if (isPreviewOnly && previewEndTime !== null && nowAudio >= previewEndTime) {
          setIsPreviewingBar(false);
          return;
        }

        const queue = scheduledStepsRef.current;
        const stepCount = Math.max(1, patternRef.current.events.length);

        const timeline = computeAudioTimelineState(queue, nowAudio, stepCount);
        if (timeline) {
          setMeasureProgress(timeline.measureProgress);
          setCurrentStepIndex(timeline.stepIdx);
          setCurrentBeat(timeline.beat);
        }

        // Check audio onset against nearest scheduled non-rest step in solo mic mode
        if (!isPreviewOnly && !strumAudioEnabledRef.current) {
          const res = audioEngine.analyze();
          if (res.isOnset && queue.length > 0) {
            let closestStep: ScheduledRhythmStep | null = null;
            let smallestDelta = Infinity;

            for (const candidate of queue) {
              if (!candidate.hasStroke) continue;
              const delta = Math.abs(res.onsetTimeMs - candidate.perfTimeMs);
              if (delta < smallestDelta) {
                smallestDelta = delta;
                closestStep = candidate;
              }
            }

            if (closestStep) {
              const evalRes = evaluateRhythmOnset(
                res.onsetTimeMs,
                closestStep.perfTimeMs,
                audioEngine.settings.timingToleranceMs
              );
              setRecentEvaluation(evalRes);
              const isCorrect = evalRes.status === 'on_beat';

              if (isCorrect) {
                audioEngine.speak('On beat');
                setStats((prev) => updateSessionStats(prev, true));
              } else {
                setStats((prev) => updateSessionStats(prev, false, evalRes.status));
                consecutiveCleanMeasuresRef.current = 0; // reset ladder streak
              }
            }
          }
        }

        animId = requestAnimationFrame(renderLoop);
      };

      animId = requestAnimationFrame(renderLoop);
    };

    startScheduler();

    return () => {
      active = false;
      if (schedulerTimer !== null) window.clearInterval(schedulerTimer);
      cancelAnimationFrame(animId);
    };
  }, [isPlaying, isPreviewingBar, patternId, resetTick]);

  // Clean exit save
  useEffect(() => {
    return () => {
      const duration = Math.round((Date.now() - sessionStartTime.current) / 1000);
      if (stats.totalAttempts > 0) {
        savePracticeSession({ ...stats, durationSeconds: duration }, 'guided', bpm);
      }
    };
  }, [stats, bpm]);

  // Keyboard shortcut listeners
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return;
      if (e.code === 'Space') {
        e.preventDefault();
        setIsPreviewingBar(false);
        setIsPlaying((p) => !p);
      } else if (e.key === 'r' || e.key === 'R') {
        consecutiveCleanMeasuresRef.current = 0;
        setResetTick((t) => t + 1);
      } else if (e.key === '+' || e.key === '=') {
        setBpm((b) => Math.min(240, b + 5));
      } else if (e.key === '-' || e.key === '_') {
        setBpm((b) => Math.max(30, b - 5));
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleTogglePlay = () => {
    setIsPreviewingBar(false);
    setIsPlaying((prev) => !prev);
  };

  const handleTogglePreview = () => {
    if (isPreviewingBar) {
      setIsPreviewingBar(false);
      return;
    }
    setIsPlaying(false);
    setIsPreviewingBar(true);
  };

  return (
    <div className="w-full flex flex-col items-center">
      {/* Pattern & Hear-Along Controls Bar */}
      <div className="w-full bg-stone-900/90 border border-stone-800 rounded-2xl p-4 mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-end gap-3">
          <div>
            <label htmlFor="strumming-pattern-select" className="text-[11px] uppercase font-mono text-stone-400 block mb-1">
              Strumming Pattern
            </label>
            <select
              id="strumming-pattern-select"
              value={patternId}
              onChange={(e) => {
                setIsPreviewingBar(false);
                setPatternId(e.target.value);
              }}
              className="bg-stone-800 text-white font-bold px-3 py-1.5 rounded-xl border border-stone-700 text-sm focus:ring-2 focus:ring-amber-500"
              aria-label="Strumming pattern"
            >
              {Object.values(STRUMMING_PATTERNS).map((p) => (
                <option key={p.id} value={p.id}>{p.name} ({p.timeSignature})</option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="strum-chord-select" className="text-[11px] uppercase font-mono text-stone-400 block mb-1">
              Strum Chord
            </label>
            <select
              id="strum-chord-select"
              value={strumChordId}
              onChange={(e) => setStrumChordId(e.target.value)}
              className="bg-stone-800 text-white font-bold px-3 py-1.5 rounded-xl border border-stone-700 text-sm focus:ring-2 focus:ring-emerald-500"
              aria-label="Strum chord"
            >
              {STRUM_CHORD_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>{opt.label}</option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={() => setStrumAudioEnabled((prev) => !prev)}
            aria-pressed={strumAudioEnabled}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 border transition ${
              strumAudioEnabled
                ? 'border-emerald-500 bg-emerald-950/40 text-emerald-300'
                : 'border-stone-700 bg-stone-800 text-stone-400 hover:text-stone-200'
            }`}
          >
            {strumAudioEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
            Strum Audio: {strumAudioEnabled ? 'ON' : 'OFF'}
          </button>

          <button
            type="button"
            onClick={handleTogglePreview}
            aria-pressed={isPreviewingBar}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 border transition ${
              isPreviewingBar
                ? 'border-cyan-400 bg-cyan-950/50 text-cyan-200'
                : 'border-cyan-700/60 bg-cyan-950/30 text-cyan-300 hover:bg-cyan-900/40'
            }`}
          >
            {isPreviewingBar ? <Square className="w-3.5 h-3.5 fill-current" /> : <Headphones className="w-3.5 h-3.5" />}
            {isPreviewingBar ? 'Stop Preview' : 'Hear 1 Bar'}
          </button>

          <button
            type="button"
            onClick={() => setTempoLadderEnabled(!tempoLadderEnabled)}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 border transition ${
              tempoLadderEnabled
                ? 'border-amber-500 bg-amber-950/40 text-amber-300'
                : 'border-stone-800 bg-stone-800 text-stone-400'
            }`}
          >
            <TrendingUp className="w-3.5 h-3.5" />
            Tempo Ladder (+4 BPM / 3 Clean Bars)
          </button>
        </div>

        {/* Tolerance Info Badge */}
        <div className="text-xs font-mono text-stone-400 bg-stone-950 px-3 py-1.5 rounded-xl border border-stone-800">
          Tolerance Window: ±{audioEngine.settings.timingToleranceMs} ms
        </div>
      </div>

      {/* CENTER STAGE: GIANT RHYTHM TIMELINE */}
      <div ref={liveTimelineRef} className="w-full my-4">
        <RhythmTimelineVisualizer
          pattern={pattern}
          currentStepIndex={currentStepIndex}
          measureProgress={measureProgress}
          currentBeat={currentBeat}
          recentEvaluation={recentEvaluation}
          isPlaying={isPlaying}
          isPreviewing={isPreviewingBar}
          strumAudioEnabled={strumAudioEnabled}
          onTogglePlay={handleTogglePlay}
        />
      </div>

      {/* Strumming Direction Note */}
      <div className="w-full max-w-2xl text-center text-xs font-mono text-stone-400 bg-stone-950/60 p-3 rounded-xl border border-stone-800/80 my-2">
        {strumAudioEnabled
          ? 'Strum Audio is ON: downstrokes sweep bass-to-treble, upstrokes brush lighter treble-to-mid strings so you can hear and play along. Switch Strum Audio OFF for solo microphone timing evaluation.'
          : 'Audio transient analysis evaluates exact strike onset timing. Directional arrows (↓ Down / ↑ Up) display intended technique.'}
      </div>

      {/* BOTTOM CONTROLLER BAR */}
      <div className="w-full bg-stone-900 border border-stone-800 rounded-3xl p-6 mt-6 flex flex-wrap items-center justify-between gap-6 shadow-2xl">
        <div className="flex items-center gap-4">
          <button
            onClick={handleTogglePlay}
            className={`px-6 py-4 rounded-2xl font-black text-lg flex items-center gap-3 transition active:scale-95 shadow-xl ${
              isPlaying
                ? 'bg-amber-500 hover:bg-amber-400 text-black shadow-amber-500/30'
                : 'bg-emerald-500 hover:bg-emerald-400 text-black shadow-emerald-500/30'
            }`}
            aria-label={isPlaying ? 'Pause metronome strumming' : 'Start strumming groove'}
          >
            {isPlaying ? <Pause className="w-6 h-6 fill-current" /> : <Play className="w-6 h-6 fill-current" />}
            <span>{isPlaying ? 'PAUSE' : 'START STRUMMING'}</span>
          </button>

          <button
            onClick={() => {
              consecutiveCleanMeasuresRef.current = 0;
              setResetTick((t) => t + 1);
            }}
            className="p-4 bg-stone-800 hover:bg-stone-700 text-stone-300 rounded-2xl transition border border-stone-700"
            title="Reset measure (R)"
            aria-label="Restart rhythm exercise"
          >
            <RotateCcw className="w-6 h-6" />
          </button>

          <button
            onClick={() => {
              const muted = audioEngine.toggleMetronomeMuted();
              setIsMetronomeMuted(muted);
            }}
            className={`px-4 py-4 rounded-2xl transition border flex items-center gap-2 font-mono text-sm font-bold ${
              !isMetronomeMuted
                ? 'bg-amber-950/40 text-amber-300 border-amber-800/60'
                : 'bg-stone-800 hover:bg-stone-700 text-stone-400 border-stone-700'
            }`}
            title="Toggle Metronome Audio On/Off (M)"
            aria-label={!isMetronomeMuted ? 'Mute Metronome (M)' : 'Unmute Metronome (M)'}
          >
            {!isMetronomeMuted ? <Bell className="w-5 h-5 fill-current text-amber-400" /> : <BellOff className="w-5 h-5" />}
            <span className="hidden sm:inline">Metronome: {!isMetronomeMuted ? 'ON' : 'OFF'}</span>
          </button>
        </div>

        {/* BPM Tempo Controls */}
        <div className="flex items-center gap-3">
          <button
            onClick={() => setBpm((b) => Math.max(30, b - 5))}
            className="w-12 h-12 bg-stone-800 hover:bg-stone-700 text-white rounded-xl font-black text-2xl flex items-center justify-center border border-stone-700 active:scale-95"
            aria-label="Decrease tempo"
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
            aria-label="Increase tempo"
          >
            +
          </button>
        </div>

        {/* Stats Badges */}
        <div className="flex items-center gap-6">
          <div className="text-right">
            <div className="text-xs font-mono text-stone-400 uppercase">Streak</div>
            <div className="text-2xl font-black text-amber-400">{stats.currentStreak}</div>
          </div>
          <div className="text-right">
            <div className="text-xs font-mono text-stone-400 uppercase">On Beat</div>
            <div className="text-2xl font-black text-emerald-400">{stats.accuracy}%</div>
          </div>
        </div>
      </div>
    </div>
  );
};
