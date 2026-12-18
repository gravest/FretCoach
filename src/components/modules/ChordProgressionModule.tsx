import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  NOTE_NAMES,
  COMMON_PROGRESSIONS,
  CHORD_LIBRARY,
  romanToChord,
  type NoteName,
  type ChordShape,
  type ChordProgressionDefinition,
} from '../../utils/musicTheory.ts';
import { audioEngine } from '../../utils/audioEngine.ts';
import { updateSessionStats, type SessionStats } from '../../utils/scoring.ts';
import { savePracticeSession } from '../../utils/practiceStorage.ts';
import { ChordDiagramVisualizer } from '../visualizers/ChordDiagramVisualizer.tsx';
import { Play, Pause, RotateCcw, SkipForward, Volume2, Bell, BellOff, LayoutGrid } from 'lucide-react';

export interface ChordProgressionModuleProps {
  initialConfig?: {
    progressionId?: string;
    key?: NoteName;
    subType?: 'progression' | 'single_chord' | 'two_chord_transitions';
  };
  onBackToHome: () => void;
  onOpenChordCharts?: (root: NoteName) => void;
}

export const ChordProgressionModule: React.FC<ChordProgressionModuleProps> = ({
  initialConfig,
  onOpenChordCharts,
}) => {
  const [keyRoot, setKeyRoot] = useState<NoteName>(initialConfig?.key || 'G');
  const [progressionId, setProgressionId] = useState<string>(initialConfig?.progressionId || 'pop_4_chord');
  const [exerciseType, setExerciseType] = useState<string>(initialConfig?.subType || 'progression');
  const [twoChordA, setTwoChordA] = useState<string>('G');
  const [twoChordB, setTwoChordB] = useState<string>('D');

  // Metronome & Progression playback
  const [bpm, setBpm] = useState<number>(75);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [isMetronomeMuted, setIsMetronomeMuted] = useState<boolean>(audioEngine.isMetronomeMuted());
  const [beatsPerChord, setBeatsPerChord] = useState<number>(4);
  const [currentChordIndex, setCurrentChordIndex] = useState<number>(0);
  const [currentBeatInBar, setCurrentBeatInBar] = useState<number>(1);

  // Audio Detection
  const [detectedChord, setDetectedChord] = useState<{ chordId: string; confidence: number; name: string } | null>(null);
  const [isEvaluationUncertain, setIsEvaluationUncertain] = useState<boolean>(false);
  const [feedbackGrade, setFeedbackGrade] = useState<'idle' | 'correct' | 'incorrect' | 'uncertain'>('idle');
  const [feedbackMessage, setFeedbackMessage] = useState<string>('Strum chord cleanly into microphone');

  // Session Stats
  const [stats, setStats] = useState<SessionStats>({
    module: 'chords',
    exerciseName: 'Chord Progression',
    totalAttempts: 0,
    correctAttempts: 0,
    accuracy: 0,
    currentStreak: 0,
    bestStreak: 0,
    durationSeconds: 0,
    mistakes: {},
  });

  const sessionStartTime = useRef<number>(Date.now());
  const lastStrumEvalTime = useRef<number>(0);

  // Resolve progression chords
  const progressionDef = COMMON_PROGRESSIONS.find((p) => p.id === progressionId) || COMMON_PROGRESSIONS[0];

  const resolvedChords: { shape: ChordShape; roman: string }[] = React.useMemo(() => {
    if (exerciseType === 'two_chord_transitions') {
      const shapeA = CHORD_LIBRARY[twoChordA] || CHORD_LIBRARY['G'];
      const shapeB = CHORD_LIBRARY[twoChordB] || CHORD_LIBRARY['D'];
      return [
        { shape: shapeA, roman: shapeA.name },
        { shape: shapeB, roman: shapeB.name },
      ];
    }
    return progressionDef.romanNumerals.map((roman) => {
      const res = romanToChord(roman, keyRoot);
      return { shape: res.shape, roman };
    });
  }, [progressionDef, keyRoot, exerciseType, twoChordA, twoChordB]);

  const currentItem = resolvedChords[currentChordIndex] || resolvedChords[0];
  const nextItem = resolvedChords[(currentChordIndex + 1) % resolvedChords.length];

  // Metronome sync
  useEffect(() => {
    audioEngine.setMetronomeBpm(bpm);
    audioEngine.setMetronomeBeatsPerMeasure(beatsPerChord);

    const cleanupBeat = audioEngine.onMetronomeBeat((beatNum) => {
      setCurrentBeatInBar(beatNum);
      if (beatNum === 1) {
        // Advance chord on measure bar 1
        setCurrentChordIndex((idx) => (idx + 1) % resolvedChords.length);
        setFeedbackGrade('idle');
        setFeedbackMessage('Prepare chord transition');
      }
    });

    if (isPlaying) {
      audioEngine.startMetronome();
    } else {
      audioEngine.stopMetronome();
    }

    return () => {
      cleanupBeat();
      audioEngine.stopMetronome();
    };
  }, [isPlaying, bpm, beatsPerChord, resolvedChords.length]);

  // Audio Chroma loop
  useEffect(() => {
    let animId: number;
    let active = true;

    if (audioEngine.micStatus !== 'active') {
      audioEngine.startMicrophone();
    }

    const loop = () => {
      if (!active) return;
      const res = audioEngine.analyze();
      setDetectedChord(res.bestChordMatch);

      // Evaluate chord if microphone captures acoustic strum
      if (!res.isSilent && res.rms > 0.02) {
        const now = performance.now();
        if (now - lastStrumEvalTime.current > 750) {
          lastStrumEvalTime.current = now;

          if (res.bestChordMatch && res.bestChordMatch.confidence >= 0.55) {
            setIsEvaluationUncertain(false);
            const targetId = currentItem.shape.id;
            const isMatch = res.bestChordMatch.chordId === targetId ||
              res.bestChordMatch.name.includes(currentItem.shape.name);

            if (isMatch) {
              setFeedbackGrade('correct');
              setFeedbackMessage(`✓ CLEAN CHORD: ${res.bestChordMatch.name}`);
              audioEngine.speak('Clean');
              setStats((prev) => updateSessionStats(prev, true));
            } else {
              setFeedbackGrade('incorrect');
              setFeedbackMessage(`DETECTED ${res.bestChordMatch.name} (EXPECTED ${currentItem.shape.name})`);
              setStats((prev) => updateSessionStats(prev, false, currentItem.shape.name));
            }
          } else {
            // Signal is not clean enough or polyphony is ambiguous
            setIsEvaluationUncertain(true);
            setFeedbackGrade('uncertain');
            setFeedbackMessage('UNCERTAIN — Strum strings firmly again');
          }
        }
      }

      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);

    return () => {
      active = false;
      cancelAnimationFrame(animId);
    };
  }, [currentItem]);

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
        setIsPlaying((p) => !p);
      } else if (e.key === 'r' || e.key === 'R') {
        setCurrentChordIndex(0);
        setCurrentBeatInBar(1);
      } else if (e.key === 'n' || e.key === 'N') {
        setCurrentChordIndex((idx) => (idx + 1) % resolvedChords.length);
      } else if (e.key === '+' || e.key === '=') {
        setBpm((b) => Math.min(240, b + 5));
      } else if (e.key === '-' || e.key === '_') {
        setBpm((b) => Math.max(30, b - 5));
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [resolvedChords.length]);

  return (
    <div className="w-full flex flex-col items-center">
      {/* Exercise Configuration Bar */}
      <div className="w-full bg-stone-900/90 border border-stone-800 rounded-2xl p-4 mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div>
            <label className="text-[11px] uppercase font-mono text-stone-400 block mb-1">Exercise Type</label>
            <select
              value={exerciseType}
              onChange={(e) => setExerciseType(e.target.value)}
              className="bg-stone-800 text-white font-bold px-3 py-1.5 rounded-xl border border-stone-700 text-sm focus:ring-2 focus:ring-emerald-500"
              aria-label="Exercise type"
            >
              <option value="progression">Full Progression</option>
              <option value="two_chord_transitions">Two-Chord Transitions</option>
            </select>
          </div>

          {exerciseType === 'progression' ? (
            <>
              <div>
                <label className="text-[11px] uppercase font-mono text-stone-400 block mb-1">Progression</label>
                <select
                  value={progressionId}
                  onChange={(e) => setProgressionId(e.target.value)}
                  className="bg-stone-800 text-white font-bold px-3 py-1.5 rounded-xl border border-stone-700 text-sm focus:ring-2 focus:ring-emerald-500"
                  aria-label="Progression pattern"
                >
                  {COMMON_PROGRESSIONS.map((p) => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-[11px] uppercase font-mono text-stone-400 block mb-1">Key Transposition</label>
                <select
                  value={keyRoot}
                  onChange={(e) => setKeyRoot(e.target.value as NoteName)}
                  className="bg-stone-800 text-white font-bold px-3 py-1.5 rounded-xl border border-stone-700 text-sm focus:ring-2 focus:ring-emerald-500"
                  aria-label="Key root"
                >
                  {NOTE_NAMES.map((k) => (
                    <option key={k} value={k}>Key of {k}</option>
                  ))}
                </select>
              </div>
            </>
          ) : (
            <>
              <div>
                <label className="text-[11px] uppercase font-mono text-stone-400 block mb-1">Chord A</label>
                <select
                  value={twoChordA}
                  onChange={(e) => setTwoChordA(e.target.value)}
                  className="bg-stone-800 text-white font-bold px-3 py-1.5 rounded-xl border border-stone-700 text-sm focus:ring-2 focus:ring-emerald-500"
                  aria-label="Chord A"
                >
                  {Object.keys(CHORD_LIBRARY).map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-[11px] uppercase font-mono text-stone-400 block mb-1">Chord B</label>
                <select
                  value={twoChordB}
                  onChange={(e) => setTwoChordB(e.target.value)}
                  className="bg-stone-800 text-white font-bold px-3 py-1.5 rounded-xl border border-stone-700 text-sm focus:ring-2 focus:ring-emerald-500"
                  aria-label="Chord B"
                >
                  {Object.keys(CHORD_LIBRARY).map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
            </>
          )}

          <div>
            <label className="text-[11px] uppercase font-mono text-stone-400 block mb-1">Beats Per Chord</label>
            <select
              value={beatsPerChord}
              onChange={(e) => setBeatsPerChord(Number(e.target.value))}
              className="bg-stone-800 text-white font-bold px-3 py-1.5 rounded-xl border border-stone-700 text-sm focus:ring-2 focus:ring-emerald-500"
              aria-label="Beats per chord"
            >
              <option value={2}>2 Beats (Fast Change)</option>
              <option value={4}>4 Beats (Standard 1 Measure)</option>
              <option value={8}>8 Beats (Slow 2 Measures)</option>
            </select>
          </div>

          {onOpenChordCharts && (
            <button
              type="button"
              onClick={() => onOpenChordCharts(keyRoot)}
              className="self-end px-3.5 py-2 rounded-xl bg-stone-800 hover:bg-cyan-500 hover:text-black text-cyan-300 border border-stone-700 text-xs font-mono font-bold flex items-center gap-1.5 transition"
              title="Browse standard & alternative chord shapes"
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>Chord Charts</span>
            </button>
          )}
        </div>

        {/* Progression Progression Stepper Pill */}
        <div className="flex items-center gap-1.5 bg-stone-950 p-2 rounded-2xl border border-stone-800">
          {resolvedChords.map((item, idx) => {
            const isCurrent = idx === currentChordIndex;
            return (
              <span
                key={`crumb-${idx}`}
                className={`px-3 py-1 rounded-xl text-xs font-mono font-bold transition-all ${
                  isCurrent
                    ? 'bg-emerald-500 text-black scale-105 shadow-md'
                    : 'bg-stone-900 text-stone-400'
                }`}
              >
                {item.shape.id} ({item.roman})
              </span>
            );
          })}
        </div>
      </div>

      {/* CENTER STAGE: GIANT CHORD DIAGRAM & UPCOMING NEXT PREVIEW */}
      <div className="w-full flex flex-col items-center justify-center py-4">
        {/* Giant Chord Title & Roman Numeral */}
        <div className="flex items-baseline gap-4 mb-2">
          <span className="text-8xl md:text-[130px] font-black text-white tracking-tighter drop-shadow-[0_0_35px_rgba(16,185,129,0.3)]">
            {currentItem.shape.id}
          </span>
          <span className="text-3xl md:text-5xl font-mono font-black text-emerald-400">
            {currentItem.roman}
          </span>
        </div>

        {/* Metronome Beat Indicator: 1 - 2 - 3 - 4 */}
        <div className="flex items-center gap-3 my-3">
          {Array.from({ length: beatsPerChord }).map((_, bIdx) => {
            const beatNum = bIdx + 1;
            const isBeatActive = isPlaying && currentBeatInBar === beatNum;
            return (
              <div
                key={`metronome-dot-${bIdx}`}
                className={`w-10 h-10 rounded-2xl flex items-center justify-center font-mono font-black text-base border-2 transition-all duration-100 ${
                  isBeatActive
                    ? 'bg-emerald-400 text-black border-emerald-300 scale-110 shadow-[0_0_16px_#34d399]'
                    : 'bg-stone-900 text-stone-500 border-stone-800'
                }`}
              >
                {beatNum}
              </div>
            );
          })}
        </div>

        {/* Real-Time Audio Feedback Message */}
        <div className="my-3 min-h-[48px] flex items-center justify-center">
          <div
            className={`px-8 py-2.5 rounded-2xl text-lg font-black uppercase tracking-wider shadow-xl transition-all duration-150 ${
              feedbackGrade === 'correct'
                ? 'bg-emerald-500 text-black shadow-emerald-500/30'
                : feedbackGrade === 'incorrect'
                ? 'bg-rose-600 text-white shadow-rose-600/30'
                : feedbackGrade === 'uncertain'
                ? 'bg-amber-500/30 text-amber-300 border border-amber-500/50'
                : 'bg-stone-800/80 text-stone-300 border border-stone-700'
            }`}
          >
            {feedbackMessage}
          </div>
        </div>
      </div>

      {/* LOWER CENTER: SIDE-BY-SIDE CHORD DIAGRAMS */}
      <div className="w-full my-4">
        <ChordDiagramVisualizer
          currentChord={currentItem.shape}
          nextChord={nextItem ? nextItem.shape : null}
          detectedChordName={detectedChord?.name}
          isCorrect={feedbackGrade === 'correct'}
          confidence={detectedChord?.confidence}
        />
      </div>

      {/* BOTTOM CONTROLLER BAR */}
      <div className="w-full bg-stone-900 border border-stone-800 rounded-3xl p-6 mt-6 flex flex-wrap items-center justify-between gap-6 shadow-2xl">
        <div className="flex items-center gap-4">
          <button
            onClick={() => setIsPlaying(!isPlaying)}
            className={`px-6 py-4 rounded-2xl font-black text-lg flex items-center gap-3 transition active:scale-95 shadow-xl ${
              isPlaying
                ? 'bg-amber-500 hover:bg-amber-400 text-black shadow-amber-500/30'
                : 'bg-emerald-500 hover:bg-emerald-400 text-black shadow-emerald-500/30'
            }`}
            aria-label={isPlaying ? 'Pause metronome' : 'Start progression practice'}
          >
            {isPlaying ? <Pause className="w-6 h-6 fill-current" /> : <Play className="w-6 h-6 fill-current" />}
            <span>{isPlaying ? 'PAUSE' : 'START PROGRESSION'}</span>
          </button>

          <button
            onClick={() => {
              setCurrentChordIndex(0);
              setCurrentBeatInBar(1);
            }}
            className="p-4 bg-stone-800 hover:bg-stone-700 text-stone-300 rounded-2xl transition border border-stone-700"
            title="Restart progression (R)"
            aria-label="Restart progression"
          >
            <RotateCcw className="w-6 h-6" />
          </button>

          <button
            onClick={() => setCurrentChordIndex((idx) => (idx + 1) % resolvedChords.length)}
            className="p-4 bg-stone-800 hover:bg-stone-700 text-stone-300 rounded-2xl transition border border-stone-700"
            title="Next chord (N)"
            aria-label="Skip to next chord"
          >
            <SkipForward className="w-6 h-6" />
          </button>

          <button
            onClick={() => audioEngine.playChordShape(currentItem.shape.id)}
            className="px-4 py-4 bg-stone-800 hover:bg-stone-700 text-cyan-400 rounded-2xl transition border border-stone-700 flex items-center gap-2 font-mono text-sm font-bold"
            title="Strum audio preview"
            aria-label="Play reference chord audio"
          >
            <Volume2 className="w-5 h-5" />
            <span>Strum</span>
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
            <div className="text-xs font-mono text-stone-400 uppercase">Clean Chords</div>
            <div className="text-2xl font-black text-emerald-400">{stats.accuracy}%</div>
          </div>
        </div>
      </div>
    </div>
  );
};
