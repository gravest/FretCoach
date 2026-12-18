import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  CHORD_LIBRARY,
  TRAVIS_CHORDS,
  TRAVIS_PATTERNS,
  TRAVIS_PROGRESSIONS,
  resolveTravisHit,
  type TravisPattern,
  type ChordShape,
} from '../../utils/musicTheory.ts';
import { audioEngine } from '../../utils/audioEngine.ts';
import { evaluateRhythmOnset, updateSessionStats, type SessionStats, type RhythmEvaluation } from '../../utils/scoring.ts';
import { savePracticeSession } from '../../utils/practiceStorage.ts';
import { TravisTabVisualizer } from '../visualizers/TravisTabVisualizer.tsx';
import { ChordDiagramVisualizer } from '../visualizers/ChordDiagramVisualizer.tsx';
import {
  Play,
  Pause,
  RotateCcw,
  TrendingUp,
  Bell,
  BellOff,
  Volume2,
  Mic,
  ChevronRight,
  Sparkles,
  Plus,
  X,
  ArrowRight,
  Repeat,
} from 'lucide-react';

export interface TravisPickingModuleProps {
  initialConfig?: {
    patternId?: string;
    chordId?: string;
    progressionId?: string;
    bpm?: number;
  };
  onBackToHome: () => void;
}

type ChordMode = 'progression' | 'custom' | 'single';

const ORDERED_PATTERNS: TravisPattern[] = Object.values(TRAVIS_PATTERNS).sort(
  (a, b) => a.level - b.level
);

const PRESET_PROGRESSIONS = Object.values(TRAVIS_PROGRESSIONS).filter(
  (p) => p.id !== 'single' && p.chords.length > 0
);

const ALL_TRAVIS_CHORD_IDS = Object.keys(TRAVIS_CHORDS);

const MiniChordPreview: React.FC<{
  shape: ChordShape;
  isChangingSoon: boolean;
}> = ({ shape, isChangingSoon }) => {
  const fretted = shape.frets.filter((f) => f > 0);
  const minFret = fretted.length > 0 ? Math.min(...fretted) : 1;
  const hasNut = minFret <= 3;
  const startFret = hasNut ? 1 : minFret;
  const numFrets = 4;

  const width = 140;
  const height = 146;
  const leftMargin = 22;
  const topMargin = 24;
  const stringGap = (width - leftMargin - 16) / 5;
  const fretGap = (height - topMargin - 12) / numFrets;

  return (
    <div
      className={`w-full rounded-2xl border p-4 transition-all ${
        isChangingSoon
          ? 'bg-amber-950/35 border-amber-400 shadow-lg shadow-amber-500/20'
          : 'bg-stone-900/90 border-stone-800'
      }`}
    >
      <div className="flex items-center justify-between gap-2 mb-2">
        <div>
          <div className="text-[10px] font-mono uppercase tracking-wider text-stone-400">
            {isChangingSoon ? 'Switch on Beat 1' : 'Up Next Chord'}
          </div>
          <div className={`text-lg font-black leading-tight ${isChangingSoon ? 'text-amber-300' : 'text-white'}`}>
            {shape.name}
          </div>
        </div>
        <button
          type="button"
          onClick={() => audioEngine.playChordShape(shape.id)}
          className="px-2.5 py-1.5 bg-stone-800 hover:bg-stone-700 text-amber-300 rounded-xl border border-stone-700 text-xs font-mono font-bold flex items-center gap-1 transition"
          title={`Preview ${shape.name}`}
        >
          <Volume2 className="w-3.5 h-3.5" />
          Hear
        </button>
      </div>

      <div className="flex items-center gap-3">
        <svg viewBox={`0 0 ${width} ${height}`} className="w-[126px] h-auto shrink-0 select-none">
          {hasNut && (
            <rect
              x={leftMargin - 2}
              y={topMargin - 4}
              width={stringGap * 5 + 4}
              height={5}
              fill="#f5f5f4"
              rx={1.5}
            />
          )}
          {!hasNut && (
            <text
              x={leftMargin - 6}
              y={topMargin + fretGap / 2 + 4}
              textAnchor="end"
              fill="#f59e0b"
              fontSize={10}
              fontFamily="monospace"
              fontWeight="bold"
            >
              {startFret}fr
            </text>
          )}

          {Array.from({ length: 6 }).map((_, sIdx) => {
            const x = leftMargin + sIdx * stringGap;
            const fretVal = shape.frets[sIdx];
            const fingerVal = shape.fingers[sIdx];
            const isMuted = fretVal === -1;
            const isOpen = fretVal === 0;

            return (
              <g key={`mini-str-${sIdx}`}>
                <line
                  x1={x}
                  y1={topMargin}
                  x2={x}
                  y2={topMargin + numFrets * fretGap}
                  stroke={sIdx < 3 ? '#78716c' : '#a8a29e'}
                  strokeWidth={sIdx === 0 ? 2 : 1.2}
                />
                {isMuted && (
                  <text
                    x={x}
                    y={topMargin - 7}
                    textAnchor="middle"
                    fill="#fb7185"
                    fontSize={12}
                    fontWeight="bold"
                    fontFamily="monospace"
                  >
                    ×
                  </text>
                )}
                {isOpen && (
                  <circle
                    cx={x}
                    cy={topMargin - 10}
                    r={3.5}
                    fill="none"
                    stroke="#34d399"
                    strokeWidth={1.6}
                  />
                )}
                {fretVal > 0 && (
                  <g>
                    <circle
                      cx={x}
                      cy={topMargin + (fretVal - startFret + 0.5) * fretGap}
                      r={7.5}
                      fill={isChangingSoon ? '#f59e0b' : '#0ea5e9'}
                      stroke="#ffffff"
                      strokeWidth={1.2}
                    />
                    {fingerVal > 0 && (
                      <text
                        x={x}
                        y={topMargin + (fretVal - startFret + 0.5) * fretGap + 3.2}
                        textAnchor="middle"
                        fill={isChangingSoon ? '#000000' : '#ffffff'}
                        fontSize={9}
                        fontWeight="bold"
                        fontFamily="system-ui"
                      >
                        {fingerVal}
                      </text>
                    )}
                  </g>
                )}
              </g>
            );
          })}

          {Array.from({ length: numFrets + 1 }).map((_, fIdx) => {
            const y = topMargin + fIdx * fretGap;
            return (
              <line
                key={`mini-fret-${fIdx}`}
                x1={leftMargin}
                y1={y}
                x2={leftMargin + 5 * stringGap}
                y2={y}
                stroke="#57534e"
                strokeWidth={fIdx === 0 && hasNut ? 0 : 1.2}
              />
            );
          })}
        </svg>

        <div className="flex flex-col gap-1.5 text-xs font-mono">
          <div className="text-stone-400">Shape:</div>
          <div className="text-stone-200 font-bold tracking-wider">
            {shape.frets.map((f) => (f === -1 ? 'x' : f)).join(' ')}
          </div>
          {isChangingSoon && (
            <span className="mt-1 inline-flex items-center gap-1 text-[11px] font-bold text-amber-300">
              <ArrowRight className="w-3.5 h-3.5" /> Prepare fingers
            </span>
          )}
        </div>
      </div>
    </div>
  );
};

export const TravisPickingModule: React.FC<TravisPickingModuleProps> = ({
  initialConfig,
}) => {
  const initialMode: ChordMode =
    initialConfig?.progressionId === 'single' || (initialConfig?.chordId && !initialConfig?.progressionId)
      ? 'single'
      : 'progression';

  const [patternId, setPatternId] = useState<string>(initialConfig?.patternId || 'thumb_basics');
  const [chordMode, setChordMode] = useState<ChordMode>(initialMode);
  const [progressionId, setProgressionId] = useState<string>(
    initialConfig?.progressionId && initialConfig.progressionId !== 'single'
      ? initialConfig.progressionId
      : 'folk_ballad'
  );
  const [customChords, setCustomChords] = useState<string[]>(['C', 'G', 'Am', 'F']);
  const [singleChordId, setSingleChordId] = useState<string>(initialConfig?.chordId || 'C');
  const [barsPerChord, setBarsPerChord] = useState<1 | 2 | 4>(1);
  const [startBarOffset, setStartBarOffset] = useState<number>(0);

  const [bpm, setBpm] = useState<number>(
    initialConfig?.bpm || TRAVIS_PATTERNS[initialConfig?.patternId || 'thumb_basics']?.defaultBpm || 60
  );
  const [speedMultiplier, setSpeedMultiplier] = useState<number>(1);

  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [isMetronomeOn, setIsMetronomeOn] = useState<boolean>(true);
  const [demoMode, setDemoMode] = useState<'full' | 'bass_only' | 'treble_only' | 'off'>('full');
  const [tempoLadderEnabled, setTempoLadderEnabled] = useState<boolean>(false);

  // Measure & Playhead State
  const [measureProgress, setMeasureProgress] = useState<number>(0);
  const [currentStepIndex, setCurrentStepIndex] = useState<number>(0);
  const [currentBeat, setCurrentBeat] = useState<number>(1);
  const [barIndex, setBarIndex] = useState<number>(0);
  const [resetTick, setResetTick] = useState<number>(0);
  const [recentEvaluation, setRecentEvaluation] = useState<RhythmEvaluation | null>(null);

  // Session Stats
  const [stats, setStats] = useState<SessionStats>({
    module: 'travis',
    exerciseName: 'Travis Picking: Alternating Thumb Motor',
    totalAttempts: 0,
    correctAttempts: 0,
    accuracy: 0,
    currentStreak: 0,
    bestStreak: 0,
    durationSeconds: 0,
    mistakes: {},
  });

  const sessionStartTime = useRef<number>(Date.now());
  const liveTabRef = useRef<HTMLDivElement>(null);
  const scheduledStepsRef = useRef<
    Array<{
      bar: number;
      stepIdx: number;
      audioTime: number;
      stepDurationSec: number;
      perfTimeMs: number;
      hasHits: boolean;
    }>
  >([]);
  const consecutiveCleanBarsRef = useRef<number>(0);

  // Auto-scroll live TAB into view when starting playback if scrolled offscreen (e.g. from bottom Play button on phone)
  useEffect(() => {
    if (!isPlaying) return;
    const el = liveTabRef.current;
    if (!el || typeof window === 'undefined') return;
    const rect = el.getBoundingClientRect();
    const topSafeMargin = 72; // clear sticky navigation header
    const bottomSafeMargin = 16;
    if (rect.top < topSafeMargin || rect.bottom > window.innerHeight - bottomSafeMargin) {
      const targetTop = Math.max(0, window.scrollY + rect.top - topSafeMargin);
      window.scrollTo({ top: targetTop, behavior: 'smooth' });
    }
  }, [isPlaying]);

  const pattern: TravisPattern = TRAVIS_PATTERNS[patternId] || TRAVIS_PATTERNS.thumb_basics;
  const presetProgression = TRAVIS_PROGRESSIONS[progressionId] || TRAVIS_PROGRESSIONS.folk_ballad;

  const activeChordsList = useMemo(() => {
    if (chordMode === 'single') {
      return [singleChordId];
    }
    if (chordMode === 'custom') {
      return customChords.length > 0 ? customChords : ['C'];
    }
    return presetProgression.chords.length > 0 ? presetProgression.chords : ['C'];
  }, [chordMode, singleChordId, customChords, presetProgression]);

  const effectiveBarIndex = startBarOffset + barIndex;
  const currentSlotIndex = Math.floor(effectiveBarIndex / barsPerChord) % activeChordsList.length;
  const barWithinChord = (effectiveBarIndex % barsPerChord) + 1;
  const nextSlotIndex = (currentSlotIndex + 1) % activeChordsList.length;

  const activeChordId = activeChordsList[currentSlotIndex] || 'C';
  const upcomingChordId =
    chordMode !== 'single' && activeChordsList.length > 1
      ? activeChordsList[nextSlotIndex]
      : null;

  const isFinalBarOfChord = barWithinChord === barsPerChord;
  const isChangingSoon =
    isPlaying &&
    isFinalBarOfChord &&
    currentBeat >= 3 &&
    Boolean(upcomingChordId && upcomingChordId !== activeChordId);

  const activeTravisChord = TRAVIS_CHORDS[activeChordId] || TRAVIS_CHORDS.C;
  const nextTravisChord = upcomingChordId ? TRAVIS_CHORDS[upcomingChordId] || null : null;
  const currentChordShape = CHORD_LIBRARY[activeTravisChord.chordId] || CHORD_LIBRARY.C;
  const nextChordShape = nextTravisChord ? CHORD_LIBRARY[nextTravisChord.chordId] || null : null;

  const effectiveBpm = Math.max(30, Math.min(240, Math.round(bpm * speedMultiplier)));

  // Live refs so changing tempo/mode/chord never resets or glitches the scheduler clock
  const effectiveBpmRef = useRef<number>(effectiveBpm);
  const isMetronomeOnRef = useRef<boolean>(isMetronomeOn);
  const demoModeRef = useRef(demoMode);
  const patternRef = useRef(pattern);
  const activeChordsListRef = useRef<string[]>(activeChordsList);
  const barsPerChordRef = useRef<number>(barsPerChord);
  const startBarOffsetRef = useRef<number>(startBarOffset);
  const tempoLadderEnabledRef = useRef(tempoLadderEnabled);

  useEffect(() => {
    effectiveBpmRef.current = effectiveBpm;
    audioEngine.setMetronomeBpm(effectiveBpm);
  }, [effectiveBpm]);

  useEffect(() => {
    isMetronomeOnRef.current = isMetronomeOn;
    audioEngine.setMetronomeMuted(!isMetronomeOn);
  }, [isMetronomeOn]);

  useEffect(() => {
    demoModeRef.current = demoMode;
    if (demoMode === 'off' && audioEngine.micStatus !== 'active') {
      audioEngine.startMicrophone();
    }
  }, [demoMode]);

  useEffect(() => {
    patternRef.current = pattern;
  }, [pattern]);

  useEffect(() => {
    activeChordsListRef.current = activeChordsList;
  }, [activeChordsList]);

  useEffect(() => {
    barsPerChordRef.current = barsPerChord;
  }, [barsPerChord]);

  useEffect(() => {
    startBarOffsetRef.current = startBarOffset;
  }, [startBarOffset]);

  useEffect(() => {
    tempoLadderEnabledRef.current = tempoLadderEnabled;
  }, [tempoLadderEnabled]);

  // Update exercise name when pattern or chord mode changes
  useEffect(() => {
    const modeLabel =
      chordMode === 'single'
        ? singleChordId
        : chordMode === 'custom'
        ? `Custom (${activeChordsList.join('–')})`
        : presetProgression.name;
    setStats((prev) => ({
      ...prev,
      exerciseName: `Travis L${pattern.level}: ${pattern.name} • ${modeLabel}`,
    }));
  }, [pattern.level, pattern.name, chordMode, singleChordId, activeChordsList, presetProgression.name]);

  // Unified sample-accurate Web Audio lookahead scheduler + rAF visual playhead & mic evaluator
  useEffect(() => {
    if (!isPlaying) {
      scheduledStepsRef.current = [];
      setMeasureProgress(0);
      setCurrentStepIndex(0);
      setCurrentBeat(1);
      return;
    }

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
      scheduledStepsRef.current = [];

      const scheduleAhead = () => {
        if (!active) return;
        const currentAudioTime = audioEngine.getAudioTime();
        const lookaheadSec = 0.12;

        while (nextStepTime < currentAudioTime + lookaheadSec) {
          const stepDurationSec = 60 / effectiveBpmRef.current / 2; // exact 8th-note interval
          const barNum = Math.floor(stepCounter / 8);
          const stepIdx = stepCounter % 8;

          // Tempo ladder progression cleanly on bar boundaries
          if (stepIdx === 0 && barNum > 0 && tempoLadderEnabledRef.current) {
            consecutiveCleanBarsRef.current += 1;
            if (consecutiveCleanBarsRef.current >= 3) {
              consecutiveCleanBarsRef.current = 0;
              setBpm((b) => Math.min(180, b + 4));
            }
          }

          // Schedule metronome click on beats 1, 2, 3, 4 (even 8th-note steps)
          if (isMetronomeOnRef.current && stepIdx % 2 === 0) {
            audioEngine.playClickAtTime(nextStepTime, stepIdx === 0);
          }

          // Schedule Travis picking guitar plucks at the exact same Web Audio timestamp
          const activePattern = patternRef.current;
          const stepData = activePattern.steps[stepIdx];
          const hasHits = Boolean(stepData && stepData.hits.length > 0);

          if (demoModeRef.current !== 'off' && stepData && stepData.hits.length > 0) {
            const chords = activeChordsListRef.current;
            const bpc = barsPerChordRef.current;
            const effectiveBar = startBarOffsetRef.current + barNum;
            const chordIdx = Math.floor(effectiveBar / bpc) % chords.length;
            const chordKey = chords[chordIdx] || 'C';
            const chordForBar = TRAVIS_CHORDS[chordKey] || TRAVIS_CHORDS.C;

            stepData.hits.forEach((hit) => {
              if (demoModeRef.current === 'bass_only' && hit.finger !== 'P') return;
              if (demoModeRef.current === 'treble_only' && hit.finger === 'P') return;

              const resolved = resolveTravisHit(chordForBar, hit.role);
              const sustain = hit.finger === 'P' ? 0.85 : hit.isSyncopated ? 1.05 : 0.7;
              const gain = hit.isAccented ? 1.15 : hit.finger === 'P' ? 0.95 : 0.8;
              audioEngine.playNoteAtTime(resolved.noteName, resolved.octave, nextStepTime, sustain, gain);
            });
          }

          const perfTimeMs = performance.now() + (nextStepTime - currentAudioTime) * 1000;
          scheduledStepsRef.current.push({
            bar: barNum,
            stepIdx,
            audioTime: nextStepTime,
            stepDurationSec,
            perfTimeMs,
            hasHits,
          });
          if (scheduledStepsRef.current.length > 32) {
            scheduledStepsRef.current.shift();
          }

          stepCounter += 1;
          nextStepTime += stepDurationSec;
        }
      };

      scheduleAhead();
      schedulerTimer = window.setInterval(scheduleAhead, 20);

      const renderLoop = () => {
        if (!active) return;

        const nowAudio = audioEngine.getAudioTime();
        const queue = scheduledStepsRef.current;

        // Find the most recent scheduled step that has started playing
        let currentItem = queue[0];
        for (let i = queue.length - 1; i >= 0; i--) {
          if (queue[i].audioTime <= nowAudio + 0.005) {
            currentItem = queue[i];
            break;
          }
        }

        if (currentItem) {
          const subProgress = Math.max(
            0,
            Math.min(0.999, (nowAudio - currentItem.audioTime) / currentItem.stepDurationSec)
          );
          setMeasureProgress((currentItem.stepIdx + subProgress) / 8);
          setCurrentStepIndex(currentItem.stepIdx);
          setCurrentBeat(Math.floor(currentItem.stepIdx / 2) + 1);
          setBarIndex(currentItem.bar);
        }

        // Mic onset grading (only when audio demo is OFF so speaker playback doesn't cause false triggers)
        if (demoModeRef.current === 'off' && queue.length > 0) {
          const res = audioEngine.analyze();
          if (res.isOnset) {
            let closestStep: (typeof queue)[number] | null = null;
            let smallestDelta = Infinity;

            for (const candidate of queue) {
              if (!candidate.hasHits) continue;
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
                setStats((prev) => updateSessionStats(prev, true));
              } else {
                setStats((prev) => updateSessionStats(prev, false, evalRes.status));
                consecutiveCleanBarsRef.current = 0;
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
  }, [isPlaying, resetTick]);

  // Save session on unmount
  useEffect(() => {
    return () => {
      const duration = Math.round((Date.now() - sessionStartTime.current) / 1000);
      if (stats.totalAttempts > 0) {
        savePracticeSession({ ...stats, durationSeconds: duration }, 'guided', effectiveBpm);
      }
    };
  }, [stats, effectiveBpm]);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return;
      if (e.code === 'Space') {
        e.preventDefault();
        setIsPlaying((p) => !p);
      } else if (e.key === 'r' || e.key === 'R') {
        setStartBarOffset(0);
        setBarIndex(0);
        consecutiveCleanBarsRef.current = 0;
        setResetTick((t) => t + 1);
      } else if (e.key === 'm' || e.key === 'M') {
        setIsMetronomeOn((m) => !m);
      } else if (e.key === '+' || e.key === '=') {
        setBpm((b) => Math.min(180, b + 5));
      } else if (e.key === '-' || e.key === '_') {
        setBpm((b) => Math.max(40, b - 5));
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleSelectPattern = (id: string) => {
    const nextPat = TRAVIS_PATTERNS[id];
    setPatternId(id);
    if (nextPat && !initialConfig?.bpm) {
      setBpm(nextPat.defaultBpm);
    }
    setBarIndex(0);
    consecutiveCleanBarsRef.current = 0;
    setRecentEvaluation(null);
    if (isPlaying) {
      setResetTick((t) => t + 1);
    }
  };

  const handleJumpToSlot = (slotIdx: number) => {
    const targetBar = slotIdx * barsPerChord;
    setStartBarOffset(targetBar);
    setBarIndex(0);
    if (isPlaying) {
      setResetTick((t) => t + 1);
    } else {
      const chordId = activeChordsList[slotIdx];
      if (chordId) audioEngine.playChordShape(chordId);
    }
  };

  const handleAddCustomChord = (chordId: string) => {
    if (customChords.length >= 8) return;
    setCustomChords((prev) => [...prev, chordId]);
  };

  const handleRemoveCustomChord = (idx: number) => {
    if (customChords.length <= 1) return;
    setCustomChords((prev) => prev.filter((_, i) => i !== idx));
    setStartBarOffset(0);
    setBarIndex(0);
  };

  const nextLevelPattern = ORDERED_PATTERNS.find((p) => p.level === pattern.level + 1) || null;

  return (
    <div className="w-full flex flex-col items-center">
      {/* Progressive 6-Stage Curriculum Stepper */}
      <div className="w-full bg-stone-900/90 border border-stone-800 rounded-2xl p-4 mb-4">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-amber-400" />
            <span className="text-xs font-mono uppercase tracking-wider text-stone-300 font-bold">
              Progressive Travis Picking Curriculum (Basics → Syncopation)
            </span>
          </div>
          {nextLevelPattern && (
            <button
              type="button"
              onClick={() => handleSelectPattern(nextLevelPattern.id)}
              className="px-3 py-1 bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 rounded-lg text-xs font-mono font-bold flex items-center gap-1 transition"
            >
              <span>Advance to Level {nextLevelPattern.level}</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
          {ORDERED_PATTERNS.map((pat) => {
            const isSelected = pat.id === pattern.id;
            return (
              <button
                key={pat.id}
                type="button"
                onClick={() => handleSelectPattern(pat.id)}
                className={`p-3 rounded-xl border text-left transition flex flex-col justify-between ${
                  isSelected
                    ? 'bg-amber-500 text-black border-amber-300 shadow-lg shadow-amber-500/20'
                    : 'bg-stone-950/70 hover:bg-stone-800 text-stone-200 border-stone-800'
                }`}
              >
                <div
                  className={`text-[10px] font-mono uppercase font-bold ${
                    isSelected ? 'text-stone-900' : pat.level >= 5 ? 'text-purple-400' : 'text-amber-400'
                  }`}
                >
                  Stage {pat.level}
                </div>
                <div className="text-xs font-black leading-tight mt-1">{pat.name}</div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Chord Progression & Practice Options Panel */}
      <div className="w-full bg-stone-900/90 border border-stone-800 rounded-2xl p-4 mb-4 flex flex-col gap-4">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex flex-wrap items-end gap-3">
            {/* Chord Practice Mode Selector */}
            <div>
              <label className="text-[11px] uppercase font-mono text-stone-400 block mb-1">
                Left-Hand Chord Mode
              </label>
              <div className="flex rounded-xl bg-stone-800 p-0.5 border border-stone-700 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setChordMode('progression');
                    setStartBarOffset(0);
                    setBarIndex(0);
                  }}
                  className={`px-3 py-1.5 rounded-lg font-bold transition flex items-center gap-1.5 ${
                    chordMode === 'progression' ? 'bg-cyan-500 text-black' : 'text-stone-300 hover:text-white'
                  }`}
                >
                  <Repeat className="w-3.5 h-3.5" />
                  Progressions
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setChordMode('custom');
                    setStartBarOffset(0);
                    setBarIndex(0);
                  }}
                  className={`px-3 py-1.5 rounded-lg font-bold transition ${
                    chordMode === 'custom' ? 'bg-cyan-500 text-black' : 'text-stone-300 hover:text-white'
                  }`}
                >
                  Custom Loop
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setChordMode('single');
                    setStartBarOffset(0);
                    setBarIndex(0);
                  }}
                  className={`px-3 py-1.5 rounded-lg font-bold transition ${
                    chordMode === 'single' ? 'bg-cyan-500 text-black' : 'text-stone-300 hover:text-white'
                  }`}
                >
                  Single Chord
                </button>
              </div>
            </div>

            {/* Preset Progression Dropdown */}
            {chordMode === 'progression' && (
              <div>
                <label className="text-[11px] uppercase font-mono text-stone-400 block mb-1">
                  Travis Chord Progression
                </label>
                <select
                  value={progressionId}
                  onChange={(e) => {
                    setProgressionId(e.target.value);
                    setStartBarOffset(0);
                    setBarIndex(0);
                    if (isPlaying) setResetTick((t) => t + 1);
                  }}
                  className="bg-stone-800 text-white font-bold px-3 py-1.5 rounded-xl border border-stone-700 text-sm focus:ring-2 focus:ring-cyan-500"
                  aria-label="Travis chord progression"
                >
                  {PRESET_PROGRESSIONS.map((prog) => (
                    <option key={prog.id} value={prog.id}>
                      {prog.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Single Chord Dropdown */}
            {chordMode === 'single' && (
              <div>
                <label className="text-[11px] uppercase font-mono text-stone-400 block mb-1">
                  Practice Chord
                </label>
                <select
                  value={singleChordId}
                  onChange={(e) => setSingleChordId(e.target.value)}
                  className="bg-stone-800 text-white font-bold px-3 py-1.5 rounded-xl border border-stone-700 text-sm focus:ring-2 focus:ring-amber-500"
                  aria-label="Practice chord"
                >
                  {Object.values(TRAVIS_CHORDS).map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Bars Per Chord Option */}
            {chordMode !== 'single' && (
              <div>
                <label className="text-[11px] uppercase font-mono text-stone-400 block mb-1">
                  Bars Per Chord
                </label>
                <div className="flex rounded-xl bg-stone-800 p-0.5 border border-stone-700 text-xs">
                  {([1, 2, 4] as const).map((bars) => (
                    <button
                      key={bars}
                      type="button"
                      onClick={() => {
                        setBarsPerChord(bars);
                        setStartBarOffset(0);
                        setBarIndex(0);
                        if (isPlaying) setResetTick((t) => t + 1);
                      }}
                      className={`px-2.5 py-1.5 rounded-lg font-mono font-bold transition ${
                        barsPerChord === bars
                          ? 'bg-amber-500 text-black'
                          : 'text-stone-300 hover:text-white'
                      }`}
                    >
                      {bars} {bars === 1 ? 'Bar' : 'Bars'}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Audio Demo / Mic Mode */}
            <div>
              <label className="text-[11px] uppercase font-mono text-stone-400 block mb-1">
                Audio Playback / Practice Mode
              </label>
              <div className="flex flex-wrap rounded-xl bg-stone-800 p-0.5 border border-stone-700 text-xs">
                <button
                  type="button"
                  onClick={() => setDemoMode('full')}
                  className={`px-2.5 py-1.5 rounded-lg font-semibold transition flex items-center gap-1 ${
                    demoMode === 'full' ? 'bg-amber-500 text-black' : 'text-stone-300'
                  }`}
                >
                  <Volume2 className="w-3.5 h-3.5" /> Full Demo
                </button>
                <button
                  type="button"
                  onClick={() => setDemoMode('bass_only')}
                  className={`px-2.5 py-1.5 rounded-lg font-semibold transition ${
                    demoMode === 'bass_only' ? 'bg-amber-500 text-black' : 'text-stone-300'
                  }`}
                >
                  Thumb Only
                </button>
                <button
                  type="button"
                  onClick={() => setDemoMode('treble_only')}
                  className={`px-2.5 py-1.5 rounded-lg font-semibold transition ${
                    demoMode === 'treble_only' ? 'bg-amber-500 text-black' : 'text-stone-300'
                  }`}
                >
                  Treble Only
                </button>
                <button
                  type="button"
                  onClick={() => setDemoMode('off')}
                  className={`px-2.5 py-1.5 rounded-lg font-semibold transition flex items-center gap-1 ${
                    demoMode === 'off' ? 'bg-emerald-500 text-black' : 'text-stone-300'
                  }`}
                >
                  <Mic className="w-3.5 h-3.5" /> Mic Check
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setTempoLadderEnabled((t) => !t)}
              className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 border transition ${
                tempoLadderEnabled
                  ? 'border-amber-500 bg-amber-950/40 text-amber-300'
                  : 'border-stone-800 bg-stone-800 text-stone-400'
              }`}
            >
              <TrendingUp className="w-3.5 h-3.5" />
              Tempo Ladder (+4 BPM / 3 Bars)
            </button>
          </div>
        </div>

        {/* Preset Progression Description OR Custom Progression Builder */}
        {chordMode === 'progression' && (
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-stone-800/80 text-xs">
            <div className="flex items-center gap-2 text-stone-300">
              <span className="px-2 py-0.5 rounded bg-cyan-950/60 border border-cyan-800/60 text-cyan-300 font-mono font-bold uppercase text-[10px]">
                {presetProgression.style}
              </span>
              <span>{presetProgression.description}</span>
            </div>
            <button
              type="button"
              onClick={() => {
                setCustomChords([...presetProgression.chords]);
                setChordMode('custom');
              }}
              className="text-[11px] font-mono text-cyan-400 hover:text-cyan-300 underline underline-offset-2"
            >
              Customize this progression
            </button>
          </div>
        )}

        {chordMode === 'custom' && (
          <div className="pt-3 border-t border-stone-800/80 flex flex-col gap-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] font-mono uppercase text-stone-400">
                Add Chord to Loop ({customChords.length}/8 Bars)
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setCustomChords(['C', 'G']);
                    setStartBarOffset(0);
                    setBarIndex(0);
                  }}
                  className="text-[11px] font-mono text-stone-400 hover:text-white px-2 py-0.5 rounded bg-stone-800 border border-stone-700"
                >
                  Reset 2-Chord
                </button>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {ALL_TRAVIS_CHORD_IDS.map((cid) => (
                <button
                  key={`add-chord-${cid}`}
                  type="button"
                  disabled={customChords.length >= 8}
                  onClick={() => handleAddCustomChord(cid)}
                  className="px-2.5 py-1 rounded-lg bg-stone-800 hover:bg-cyan-500 hover:text-black disabled:opacity-40 disabled:pointer-events-none text-stone-200 border border-stone-700 text-xs font-mono font-bold flex items-center gap-1 transition"
                >
                  <Plus className="w-3 h-3" />
                  {cid}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Live Chord Progression Timeline Strip */}
      {chordMode !== 'single' && (
        <div className="w-full bg-stone-900/80 border border-stone-800 rounded-2xl p-3.5 mb-5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
            <span className="text-[11px] font-mono uppercase tracking-wider text-stone-400 font-bold">
              Progression Loop • Click a slot to jump{barsPerChord > 1 ? ` • Holding ${barsPerChord} bars per chord` : ''}
            </span>
            <span className="text-xs font-mono text-stone-400">
              Bar {barWithinChord}/{barsPerChord} on{' '}
              <span className="text-cyan-300 font-bold">{activeChordId}</span>
              {upcomingChordId && upcomingChordId !== activeChordId && (
                <>
                  {' '}
                  • Next:{' '}
                  <span className={isChangingSoon ? 'text-amber-300 font-black' : 'text-stone-200 font-bold'}>
                    {upcomingChordId}
                  </span>
                </>
              )}
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2">
            {activeChordsList.map((cid, idx) => {
              const isCurrentSlot = idx === currentSlotIndex;
              const isNextSlot = activeChordsList.length > 1 && idx === nextSlotIndex;
              const chordObj = TRAVIS_CHORDS[cid];
              return (
                <div
                  key={`prog-slot-${idx}-${cid}`}
                  className={`relative rounded-xl border p-2.5 transition-all flex flex-col justify-between cursor-pointer ${
                    isCurrentSlot
                      ? 'bg-cyan-950/60 border-cyan-400 shadow-lg shadow-cyan-500/15 ring-1 ring-cyan-400/50'
                      : isNextSlot && isChangingSoon
                      ? 'bg-amber-950/40 border-amber-400/80'
                      : 'bg-stone-950/70 hover:bg-stone-800/80 border-stone-800'
                  }`}
                  onClick={() => handleJumpToSlot(idx)}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[10px] font-mono text-stone-500 font-bold">
                      #{idx + 1}
                    </span>
                    <div className="flex items-center gap-1">
                      {isCurrentSlot && (
                        <span className="text-[9px] font-mono font-black uppercase px-1.5 py-0.2 rounded bg-cyan-400 text-black">
                          NOW
                        </span>
                      )}
                      {!isCurrentSlot && isNextSlot && (
                        <span
                          className={`text-[9px] font-mono font-black uppercase px-1.5 py-0.2 rounded ${
                            isChangingSoon
                              ? 'bg-amber-400 text-black'
                              : 'bg-stone-800 text-amber-300 border border-amber-500/30'
                          }`}
                        >
                          NEXT
                        </span>
                      )}
                      {chordMode === 'custom' && activeChordsList.length > 1 && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleRemoveCustomChord(idx);
                          }}
                          className="p-0.5 rounded hover:bg-rose-500/20 text-stone-500 hover:text-rose-300"
                          title="Remove chord from loop"
                          aria-label={`Remove ${cid} from custom loop`}
                        >
                          <X className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="mt-1 flex items-baseline justify-between">
                    <span
                      className={`text-lg font-black leading-none ${
                        isCurrentSlot ? 'text-white' : 'text-stone-200'
                      }`}
                    >
                      {cid}
                    </span>
                    <span className="text-[10px] font-mono text-stone-400 truncate ml-1">
                      {chordObj ? `S${chordObj.roleStrings.root}` : ''}
                    </span>
                  </div>

                  {/* Bar progress bar inside active slot */}
                  <div className="w-full h-1 bg-stone-800 rounded-full overflow-hidden mt-2">
                    <div
                      className={`h-full transition-none ${
                        isCurrentSlot ? 'bg-cyan-400' : 'bg-transparent'
                      }`}
                      style={{
                        width: isCurrentSlot
                          ? `${(((barWithinChord - 1) + (isPlaying ? measureProgress : 0)) / barsPerChord) * 100}%`
                          : '0%',
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Main Content: TAB Visualizer + Active & Next Chord Diagrams */}
      <div className="w-full grid grid-cols-1 xl:grid-cols-[1fr_300px] gap-5 items-start">
        <div ref={liveTabRef} className="flex flex-col gap-4 min-w-0">
          <TravisTabVisualizer
            pattern={pattern}
            chord={activeTravisChord}
            nextChord={nextTravisChord}
            currentStepIndex={currentStepIndex}
            measureProgress={measureProgress}
            currentBeat={currentBeat}
            isPlaying={isPlaying}
            demoMode={demoMode}
            recentEvaluation={recentEvaluation}
            barWithinChord={barWithinChord}
            barsPerChord={chordMode === 'single' ? 1 : barsPerChord}
            isChangingSoon={isChangingSoon}
            onTogglePlay={() => setIsPlaying((p) => !p)}
          />

          {/* Pattern Explanation & Technique Tip */}
          <div className="w-full bg-stone-900/70 border border-stone-800 rounded-2xl p-4 flex flex-col gap-1.5">
            <div className="text-sm font-bold text-white">{pattern.subtitle}</div>
            <p className="text-xs text-stone-300 leading-relaxed">{pattern.description}</p>
            <div className="text-xs font-mono text-amber-300/90 mt-1 bg-amber-950/30 border border-amber-900/40 rounded-xl px-3 py-2">
              Tip: {pattern.coachingTip}
            </div>
          </div>
        </div>

        {/* Side Chord Shape Reference + Upcoming Next Chord Preview */}
        <div className="w-full flex flex-col gap-3">
          <ChordDiagramVisualizer currentChord={currentChordShape} />
          {nextChordShape && nextChordShape.id !== currentChordShape.id && (
            <MiniChordPreview shape={nextChordShape} isChangingSoon={isChangingSoon} />
          )}
        </div>
      </div>

      {/* Bottom Controller Bar */}
      <div className="w-full bg-stone-900 border border-stone-800 rounded-3xl p-6 mt-6 flex flex-wrap items-center justify-between gap-6 shadow-2xl">
        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={() => setIsPlaying((p) => !p)}
            className={`px-6 py-4 rounded-2xl font-black text-lg flex items-center gap-3 transition active:scale-95 shadow-xl ${
              isPlaying
                ? 'bg-amber-500 hover:bg-amber-400 text-black shadow-amber-500/30'
                : 'bg-emerald-500 hover:bg-emerald-400 text-black shadow-emerald-500/30'
            }`}
            aria-label={isPlaying ? 'Pause Travis picking' : 'Start Travis picking'}
          >
            {isPlaying ? <Pause className="w-6 h-6 fill-current" /> : <Play className="w-6 h-6 fill-current" />}
            <span>{isPlaying ? 'PAUSE' : 'START PICKING'}</span>
          </button>

          <button
            onClick={() => {
              setStartBarOffset(0);
              setBarIndex(0);
              consecutiveCleanBarsRef.current = 0;
              setResetTick((t) => t + 1);
            }}
            className="p-4 bg-stone-800 hover:bg-stone-700 text-stone-300 rounded-2xl transition border border-stone-700"
            title="Restart progression (R)"
            aria-label="Restart Travis picking pattern"
          >
            <RotateCcw className="w-6 h-6" />
          </button>

          <button
            onClick={() => setIsMetronomeOn((m) => !m)}
            className={`px-4 py-4 rounded-2xl transition border flex items-center gap-2 font-mono text-sm font-bold ${
              isMetronomeOn
                ? 'bg-amber-950/40 text-amber-300 border-amber-800/60'
                : 'bg-stone-800 hover:bg-stone-700 text-stone-400 border-stone-700'
            }`}
            title="Toggle Metronome (M)"
            aria-label={isMetronomeOn ? 'Turn Metronome OFF' : 'Turn Metronome ON'}
          >
            {isMetronomeOn ? <Bell className="w-5 h-5 fill-current text-amber-400" /> : <BellOff className="w-5 h-5" />}
            <span className="hidden sm:inline">Metronome: {isMetronomeOn ? 'ON' : 'OFF'}</span>
          </button>
        </div>

        {/* BPM & Speed Multiplier */}
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setBpm((b) => Math.max(40, b - 5))}
              className="w-12 h-12 bg-stone-800 hover:bg-stone-700 text-white rounded-xl font-black text-2xl flex items-center justify-center border border-stone-700 active:scale-95"
              aria-label="Decrease tempo by 5 BPM"
            >
              -
            </button>
            <div className="flex flex-col items-center min-w-[76px]">
              <span className="text-2xl font-black text-white">{effectiveBpm}</span>
              <span className="text-[10px] font-mono uppercase text-stone-400">BPM</span>
            </div>
            <button
              onClick={() => setBpm((b) => Math.min(180, b + 5))}
              className="w-12 h-12 bg-stone-800 hover:bg-stone-700 text-white rounded-xl font-black text-2xl flex items-center justify-center border border-stone-700 active:scale-95"
              aria-label="Increase tempo by 5 BPM"
            >
              +
            </button>
          </div>

          <div className="flex flex-col">
            <span className="text-[10px] font-mono uppercase text-stone-400 mb-1">Speed</span>
            <div className="flex items-center bg-stone-800 p-1 rounded-xl border border-stone-700 gap-1">
              {[0.5, 0.75, 1, 1.25].map((spd) => (
                <button
                  key={spd}
                  type="button"
                  onClick={() => setSpeedMultiplier(spd)}
                  className={`px-2.5 py-1.5 rounded-lg font-mono text-xs font-bold transition ${
                    speedMultiplier === spd
                      ? 'bg-emerald-500 text-black'
                      : 'text-stone-300 hover:text-white hover:bg-stone-700'
                  }`}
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
            <div className="text-xs font-mono text-stone-400 uppercase">On Beat</div>
            <div className="text-2xl font-black text-emerald-400">{stats.accuracy}%</div>
          </div>
        </div>
      </div>
    </div>
  );
};
