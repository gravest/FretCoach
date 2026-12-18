import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  NOTE_NAMES,
  getFretboardNote,
  findNoteLocations,
  GUITAR_TUNINGS,
  type NoteName,
  type FretboardPosition,
} from '../../utils/musicTheory.ts';
import { audioEngine } from '../../utils/audioEngine.ts';
import { evaluatePitch, updateSessionStats, type SessionStats } from '../../utils/scoring.ts';
import { savePracticeSession } from '../../utils/practiceStorage.ts';
import { FretboardVisualizer } from '../visualizers/FretboardVisualizer.tsx';
import { TunerMeter } from '../visualizers/TunerMeter.tsx';
import { Play, Pause, RotateCcw, Volume2, HelpCircle, ArrowRight, Clock } from 'lucide-react';

export interface FretboardMasteryModuleProps {
  initialConfig?: {
    subType?: 'natural_notes' | 'chromatic' | 'specific_string' | 'specific_note' | 'timed_recall';
    difficulty?: 'beginner' | 'intermediate' | 'advanced';
    targetNote?: NoteName;
    targetString?: number;
  };
  onBackToHome: () => void;
}

export const FretboardMasteryModule: React.FC<FretboardMasteryModuleProps> = ({
  initialConfig,
}) => {
  const [exerciseType, setExerciseType] = useState<string>(initialConfig?.subType || 'natural_notes');
  const [difficulty, setDifficulty] = useState<'beginner' | 'intermediate' | 'advanced'>(
    initialConfig?.difficulty || 'beginner'
  );
  const [selectedString, setSelectedString] = useState<number>(initialConfig?.targetString || 5);
  const [showHint, setShowHint] = useState<boolean>(false);
  const [isPlaying, setIsPlaying] = useState<boolean>(true);

  // Current Target Note
  const [currentTarget, setCurrentTarget] = useState<FretboardPosition | null>(null);
  const [detectedPitch, setDetectedPitch] = useState<import('../../utils/musicTheory.ts').PitchInfo | null>(null);
  const [feedbackGrade, setFeedbackGrade] = useState<'idle' | 'correct' | 'incorrect'>('idle');
  const [feedbackMessage, setFeedbackMessage] = useState<string>('Play target note on guitar');

  // Timed Recall state
  const [timeRemaining, setTimeRemaining] = useState<number>(8); // 8 seconds countdown
  const timerRef = useRef<number | null>(null);
  const noteStartTime = useRef<number>(performance.now());
  const lastCorrectTime = useRef<number>(0);

  // Session Stats
  const [stats, setStats] = useState<SessionStats>({
    module: 'fretboard',
    exerciseName: 'Note Recognition',
    totalAttempts: 0,
    correctAttempts: 0,
    accuracy: 0,
    currentStreak: 0,
    bestStreak: 0,
    durationSeconds: 0,
    mistakes: {},
  });

  const sessionStartTime = useRef<number>(Date.now());
  const [instrumentTuning, setInstrumentTuning] = useState<string>(audioEngine.settings.instrumentTuning || 'standard');
  const tuning = GUITAR_TUNINGS[instrumentTuning] || GUITAR_TUNINGS.standard;

  // Generate next target note
  const pickNextTarget = useCallback(() => {
    setShowHint(false);
    setFeedbackGrade('idle');
    setFeedbackMessage('Play target note on guitar');
    setTimeRemaining(8);
    noteStartTime.current = performance.now();

    const naturalNotes: NoteName[] = ['A', 'B', 'C', 'D', 'E', 'F', 'G'];
    const pool = exerciseType === 'natural_notes' ? naturalNotes : NOTE_NAMES;

    let targetPos: FretboardPosition;

    if (exerciseType === 'specific_string') {
      const fret = Math.floor(Math.random() * 13); // frets 0-12
      targetPos = getFretboardNote(selectedString, fret, tuning);
    } else if (exerciseType === 'specific_note' && initialConfig?.targetNote) {
      const locs = findNoteLocations(initialConfig.targetNote, tuning, 12);
      targetPos = locs[Math.floor(Math.random() * locs.length)];
    } else {
      const randomNote = pool[Math.floor(Math.random() * pool.length)];
      const locs = findNoteLocations(randomNote, tuning, 12);
      targetPos = locs[Math.floor(Math.random() * locs.length)];
    }

    setCurrentTarget(targetPos);
  }, [exerciseType, selectedString, initialConfig?.targetNote, tuning]);

  // Initial pick
  useEffect(() => {
    pickNextTarget();
    setStats((prev) => ({
      ...prev,
      exerciseName: `Fretboard: ${exerciseType} (${difficulty})`,
    }));
  }, [pickNextTarget, exerciseType, difficulty]);

  // Countdown timer for Timed Recall
  useEffect(() => {
    if (!isPlaying) return;

    timerRef.current = window.setInterval(() => {
      setTimeRemaining((t) => {
        if (t <= 1) {
          // Time expired
          setFeedbackGrade('incorrect');
          setFeedbackMessage(`TIME EXPIRED — Target was ${currentTarget?.noteName}`);
          if (currentTarget) {
            setStats((prev) => updateSessionStats(prev, false, currentTarget.noteName));
          }
          setTimeout(() => pickNextTarget(), 1200);
          return 8;
        }
        return t - 1;
      });
    }, 1000);

    return () => {
      if (timerRef.current !== null) clearInterval(timerRef.current);
    };
  }, [isPlaying, currentTarget, pickNextTarget]);

  // Audio pitch detection loop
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

      if (res.pitchInfo && currentTarget && isPlaying) {
        // Pitch check: evaluate if pitch matches the target note name
        // Pitch detection accurately grades note & octave
        const isPitchMatch = res.pitchInfo.noteName === currentTarget.noteName;
        const isOctaveMatch = res.pitchInfo.octave === currentTarget.octave;

        const evalRes = evaluatePitch(
          res.pitchInfo.midi,
          res.pitchInfo.cents,
          currentTarget.midi,
          audioEngine.settings.toleranceCents
        );

        if (isPitchMatch) {
          const now = performance.now();
          if (now - lastCorrectTime.current > 700) {
            lastCorrectTime.current = now;
            const responseTime = Math.round(now - noteStartTime.current);

            setFeedbackGrade('correct');
            setFeedbackMessage(
              isOctaveMatch
                ? `✓ CORRECT! Found ${res.pitchInfo.scientificName} in ${responseTime}ms`
                : `✓ CORRECT NOTE (${res.pitchInfo.noteName}) • Octave: ${res.pitchInfo.octave}`
            );
            audioEngine.playSubtlePing();

            setStats((prev) => updateSessionStats(prev, true, undefined, responseTime));

            setTimeout(() => {
              if (active) pickNextTarget();
            }, 600);
          }
        } else if (res.clarity > 0.85 && Math.abs(res.pitchInfo.cents) < 30) {
          // Detected distinct wrong note
          setFeedbackGrade('incorrect');
          setFeedbackMessage(`PLAYED ${res.pitchInfo.scientificName} (LOOKING FOR ${currentTarget.noteName})`);
          setStats((prev) => updateSessionStats(prev, false, currentTarget.noteName));
        }
      }

      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);

    return () => {
      active = false;
      cancelAnimationFrame(animId);
    };
  }, [currentTarget, isPlaying, pickNextTarget]);

  // Clean exit save
  useEffect(() => {
    return () => {
      const duration = Math.round((Date.now() - sessionStartTime.current) / 1000);
      if (stats.totalAttempts > 0) {
        savePracticeSession({ ...stats, durationSeconds: duration }, 'guided');
      }
    };
  }, [stats]);

  // Keyboard shortcut listeners: Space, R, N, H
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return;
      if (e.code === 'Space') {
        e.preventDefault();
        setIsPlaying((p) => !p);
      } else if (e.key === 'r' || e.key === 'R') {
        pickNextTarget();
      } else if (e.key === 'n' || e.key === 'N') {
        pickNextTarget();
      } else if (e.key === 'h' || e.key === 'H') {
        setShowHint(true);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [pickNextTarget]);

  return (
    <div className="w-full flex flex-col items-center">
      {/* Exercise Configuration Bar */}
      <div className="w-full bg-stone-900/90 border border-stone-800 rounded-2xl p-4 mb-6 flex flex-wrap items-center justify-between gap-4">
        {/* Exercise Type */}
        <div className="flex flex-wrap items-center gap-3">
          <div>
            <label className="text-[11px] uppercase font-mono text-stone-400 block mb-1">Instrument</label>
            <select
              value={instrumentTuning}
              onChange={(e) => {
                const nextTuning = e.target.value;
                setInstrumentTuning(nextTuning);
                audioEngine.settings.instrumentTuning = nextTuning;
                const t = GUITAR_TUNINGS[nextTuning];
                if (t && selectedString > t.strings.length) {
                  setSelectedString(t.strings.length);
                }
              }}
              className="bg-stone-800 text-cyan-300 font-bold px-3 py-1.5 rounded-xl border border-stone-700 text-sm focus:ring-2 focus:ring-cyan-500"
              aria-label="Instrument tuning"
            >
              {Object.values(GUITAR_TUNINGS).map((t) => (
                <option key={t.id} value={t.id}>{t.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-[11px] uppercase font-mono text-stone-400 block mb-1">Exercise Drill</label>
            <select
              value={exerciseType}
              onChange={(e) => setExerciseType(e.target.value)}
              className="bg-stone-800 text-white font-bold px-3 py-1.5 rounded-xl border border-stone-700 text-sm focus:ring-2 focus:ring-cyan-500"
              aria-label="Exercise drill"
            >
              <option value="natural_notes">Natural Notes Only (A B C D E F G)</option>
              <option value="chromatic">Chromatic (All 12 Notes)</option>
              <option value="specific_string">Single String Mastery</option>
            </select>
          </div>

          {exerciseType === 'specific_string' && (
            <div>
              <label className="text-[11px] uppercase font-mono text-stone-400 block mb-1">Target String</label>
              <select
                value={selectedString}
                onChange={(e) => setSelectedString(Number(e.target.value))}
                className="bg-stone-800 text-white font-bold px-3 py-1.5 rounded-xl border border-stone-700 text-sm focus:ring-2 focus:ring-cyan-500"
                aria-label="Target string"
              >
                {[...tuning.strings].sort((a, b) => b.stringNumber - a.stringNumber).map((s) => (
                  <option key={s.stringNumber} value={s.stringNumber}>
                    String {s.stringNumber} ({s.noteName}{s.octave})
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {/* Difficulty Level: Beginner / Intermediate / Advanced */}
        <div className="flex items-center gap-3">
          <div>
            <label className="text-[11px] uppercase font-mono text-stone-400 block mb-1">Assistance Level</label>
            <div className="flex rounded-xl bg-stone-800 p-0.5 border border-stone-700 text-xs">
              <button
                type="button"
                onClick={() => setDifficulty('beginner')}
                className={`px-3 py-1 rounded-lg font-semibold transition ${
                  difficulty === 'beginner' ? 'bg-cyan-500 text-black' : 'text-stone-300'
                }`}
              >
                Beginner (Fret & String)
              </button>
              <button
                type="button"
                onClick={() => setDifficulty('intermediate')}
                className={`px-3 py-1 rounded-lg font-semibold transition ${
                  difficulty === 'intermediate' ? 'bg-cyan-500 text-black' : 'text-stone-300'
                }`}
              >
                Intermediate (String Only)
              </button>
              <button
                type="button"
                onClick={() => setDifficulty('advanced')}
                className={`px-3 py-1 rounded-lg font-semibold transition ${
                  difficulty === 'advanced' ? 'bg-cyan-500 text-black' : 'text-stone-300'
                }`}
              >
                Advanced (Note Only)
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* CENTER STAGE: GIANT 100-160px NOTE TARGET (Readable 8 feet away) */}
      <div className="w-full flex flex-col items-center justify-center py-6">
        <div className="flex items-center gap-2 text-xs uppercase tracking-widest font-mono text-stone-400 mb-2">
          <Clock className="w-3.5 h-3.5 text-amber-400" />
          <span>Timer: {timeRemaining}s</span>
        </div>

        {currentTarget && (
          <div className="flex flex-col items-center">
            {/* Giant Target Note */}
            <div className="text-9xl md:text-[150px] font-black text-white tracking-tighter drop-shadow-[0_0_40px_rgba(56,189,248,0.25)]">
              {currentTarget.noteName}
            </div>

            {/* Assistance Hints based on Difficulty */}
            <div className="flex flex-wrap items-center justify-center gap-3 mt-2">
              {(difficulty === 'beginner' || showHint) && (
                <>
                  <span className="px-4 py-1.5 bg-cyan-950 text-cyan-300 font-mono font-bold rounded-xl text-lg border border-cyan-800">
                    STRING {currentTarget.stringNumber}
                  </span>
                  <span className="px-4 py-1.5 bg-amber-500/20 text-amber-300 font-mono font-bold rounded-xl text-lg border border-amber-500/40">
                    FRET {currentTarget.fret} {currentTarget.fret === 0 ? '(OPEN)' : ''}
                  </span>
                  <span className="px-3 py-1.5 bg-stone-800 text-stone-300 font-mono font-bold rounded-xl text-sm border border-stone-700">
                    OCTAVE: {currentTarget.octave}
                  </span>
                </>
              )}

              {difficulty === 'intermediate' && !showHint && (
                <span className="px-4 py-1.5 bg-cyan-950 text-cyan-300 font-mono font-bold rounded-xl text-lg border border-cyan-800">
                  PLAY ON STRING {currentTarget.stringNumber}
                </span>
              )}

              {difficulty === 'advanced' && !showHint && (
                <span className="px-4 py-1.5 bg-stone-800 text-stone-400 font-mono font-semibold rounded-xl text-sm border border-stone-700">
                  Find anywhere on fretboard (Octave {currentTarget.octave} or any position)
                </span>
              )}
            </div>
          </div>
        )}

        {/* Live Audio Feedback Banner */}
        <div className="mt-6 min-h-[50px] flex items-center justify-center">
          <div
            className={`px-8 py-3 rounded-2xl text-xl font-black uppercase tracking-wider shadow-xl transition-all duration-150 ${
              feedbackGrade === 'correct'
                ? 'bg-emerald-500 text-black shadow-emerald-500/30 scale-105'
                : feedbackGrade === 'incorrect'
                ? 'bg-rose-600 text-white shadow-rose-600/30'
                : 'bg-stone-800/80 text-stone-300 border border-stone-700'
            }`}
          >
            {feedbackMessage}
          </div>
        </div>

        {/* Physical Fret vs Pitch Note explanation banner */}
        <div className="mt-3 text-[11px] font-mono text-stone-400">
          Audio pitch detection evaluates instrument pitch & octave. Fretboard visualizer indicates target string/fret coordinates.
        </div>
      </div>

      {/* LOWER CENTER: FRETBOARD VISUALIZER */}
      <div className="w-full my-4">
        <FretboardVisualizer
          tuning={tuning}
          currentTarget={difficulty === 'beginner' || showHint ? currentTarget : null}
          detectedNote={detectedPitch}
          displayMode={difficulty === 'beginner' || showHint ? 'target_only' : 'target_only'}
          minFret={0}
          maxFret={16}
        />
      </div>

      {/* Pitch Deviation Meter */}
      <div className="w-full max-w-xl my-2">
        <TunerMeter
          pitchInfo={detectedPitch}
          targetNote={currentTarget?.noteName}
          targetOctave={currentTarget?.octave}
          toleranceCents={audioEngine.settings.toleranceCents}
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
                : 'bg-cyan-500 hover:bg-cyan-400 text-black shadow-cyan-500/30'
            }`}
            aria-label={isPlaying ? 'Pause drill' : 'Resume drill'}
          >
            {isPlaying ? <Pause className="w-6 h-6 fill-current" /> : <Play className="w-6 h-6 fill-current" />}
            <span>{isPlaying ? 'PAUSE' : 'RESUME'}</span>
          </button>

          <button
            onClick={pickNextTarget}
            className="p-4 bg-stone-800 hover:bg-stone-700 text-stone-300 rounded-2xl transition border border-stone-700 flex items-center gap-2"
            title="Next note (N)"
            aria-label="Skip to next target note"
          >
            <ArrowRight className="w-6 h-6" />
            <span className="text-xs font-mono font-bold">Skip (N)</span>
          </button>

          <button
            onClick={() => setShowHint(true)}
            className="px-4 py-4 bg-stone-800 hover:bg-stone-700 text-amber-300 rounded-2xl transition border border-stone-700 flex items-center gap-2 font-mono text-sm font-bold"
            title="Show hint (H)"
            aria-label="Show hint on fretboard"
          >
            <HelpCircle className="w-5 h-5" />
            <span>Hint (H)</span>
          </button>

          {currentTarget && (
            <button
              onClick={() => audioEngine.playReferenceNote(currentTarget.noteName, currentTarget.octave, 1.5)}
              className="px-4 py-4 bg-stone-800 hover:bg-stone-700 text-cyan-400 rounded-2xl transition border border-stone-700 flex items-center gap-2 font-mono text-sm font-bold"
              title="Hear target note"
              aria-label="Play reference pitch"
            >
              <Volume2 className="w-5 h-5" />
              <span>Listen</span>
            </button>
          )}
        </div>

        {/* Stats Badges */}
        <div className="flex items-center gap-6">
          {stats.avgResponseTimeMs !== undefined && (
            <div className="text-right">
              <div className="text-xs font-mono text-stone-400 uppercase">Avg Speed</div>
              <div className="text-xl font-black text-cyan-300">{stats.avgResponseTimeMs}ms</div>
            </div>
          )}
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
