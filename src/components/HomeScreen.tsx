import React from 'react';
import {
  Layers,
  MapPin,
  Music,
  Activity,
  Play,
  Sparkles,
  Award,
  Mic,
  Clock,
  ArrowRight,
  Hand,
  Compass,
} from 'lucide-react';
import { getPracticeHistory, generateRecommendations, type PracticeHistoryEntry } from '../utils/practiceStorage.ts';

export interface HomeScreenProps {
  onSelectModule: (module: 'tuner' | 'scales' | 'fretboard' | 'chords' | 'strumming' | 'travis' | 'theory', config?: Record<string, unknown>) => void;
  onOpenTuner: () => void;
  onOpenHistory: () => void;
  onOpenRoutines: () => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  onSelectModule,
  onOpenTuner,
  onOpenHistory,
  onOpenRoutines,
}) => {
  const history: PracticeHistoryEntry[] = getPracticeHistory();
  const lastSession = history.length > 0 ? history[0] : null;
  const recommendations = generateRecommendations();
  const topRec = recommendations.length > 0 ? recommendations[0] : null;

  return (
    <div className="w-full flex flex-col items-center">
      {/* Hero Welcome Banner */}
      <div className="w-full text-center py-3 sm:py-6 mb-2 sm:mb-4">
        <h1 className="text-3xl sm:text-4xl md:text-6xl font-black text-white tracking-tight">
          Select Practice Module
        </h1>
        <p className="text-sm sm:text-base md:text-lg font-mono text-stone-400 mt-2 max-w-2xl mx-auto">
          Position your guitar in front of your microphone. All practice screens feature real-time audio evaluation with zero round-trip lag.
        </p>
      </div>

      {/* FOUR OVERSIZED PRACTICE TILES (Prompt Section 14) */}
      <div className="w-full grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6 my-3 sm:my-4">
        {/* Module 1: Scales */}
        <button
          onClick={() => onSelectModule('scales')}
          className="group relative p-5 sm:p-7 md:p-8 bg-gradient-to-br from-stone-900 to-stone-950 border-2 border-stone-800 hover:border-cyan-500/80 rounded-3xl text-left transition-all duration-200 hover:scale-[1.01] hover:shadow-2xl hover:shadow-cyan-950/40 flex flex-col justify-between overflow-hidden"
          aria-label="Select Scale Practice module"
        >
          <div className="absolute top-0 right-0 w-36 h-36 bg-cyan-500/10 rounded-full blur-3xl group-hover:bg-cyan-500/20 transition" />
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <div className="p-3 sm:p-4 bg-cyan-950/60 text-cyan-400 rounded-2xl border border-cyan-800/50 group-hover:scale-110 transition">
                <Layers className="w-7 h-7 sm:w-8 sm:h-8" />
              </div>
              <span className="text-xs font-mono font-bold uppercase px-3 py-1 bg-cyan-950 text-cyan-300 rounded-full border border-cyan-800">
                12 Scales & Boxes
              </span>
            </div>
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-black text-white group-hover:text-cyan-300 transition">
              Scale Practice
            </h2>
            <p className="text-stone-400 text-sm md:text-base mt-2 leading-relaxed">
              Learn and practice scales, pentatonic box positions, CAGED patterns, intervals, and fingerings with real-time pitch deviation feedback.
            </p>
          </div>

          <div className="mt-8 flex items-center justify-between pt-4 border-t border-stone-800/80 text-cyan-400 font-mono text-sm font-bold">
            <span className="flex items-center gap-2">
              <Play className="w-4 h-4 fill-current" /> Start Practice
            </span>
            <ArrowRight className="w-5 h-5 transform group-hover:translate-x-1 transition" />
          </div>
        </button>

        {/* Module 2: Fretboard & Notes */}
        <button
          onClick={() => onSelectModule('fretboard')}
          className="group relative p-5 sm:p-7 md:p-8 bg-gradient-to-br from-stone-900 to-stone-950 border-2 border-stone-800 hover:border-purple-500/80 rounded-3xl text-left transition-all duration-200 hover:scale-[1.01] hover:shadow-2xl hover:shadow-purple-950/40 flex flex-col justify-between overflow-hidden"
          aria-label="Select Note Recognition and Fretboard Mastery module"
        >
          <div className="absolute top-0 right-0 w-36 h-36 bg-purple-500/10 rounded-full blur-3xl group-hover:bg-purple-500/20 transition" />
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <div className="p-3 sm:p-4 bg-purple-950/60 text-purple-400 rounded-2xl border border-purple-800/50 group-hover:scale-110 transition">
                <MapPin className="w-7 h-7 sm:w-8 sm:h-8" />
              </div>
              <span className="text-xs font-mono font-bold uppercase px-3 py-1 bg-purple-950 text-purple-300 rounded-full border border-purple-800">
                Neck Mastery
              </span>
            </div>
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-black text-white group-hover:text-purple-300 transition">
              Fretboard & Notes
            </h2>
            <p className="text-stone-400 text-sm md:text-base mt-2 leading-relaxed">
              Master note locations across all six strings. Practice natural notes, single string recall, octave finding, and timed speed challenges.
            </p>
          </div>

          <div className="mt-8 flex items-center justify-between pt-4 border-t border-stone-800/80 text-purple-400 font-mono text-sm font-bold">
            <span className="flex items-center gap-2">
              <Play className="w-4 h-4 fill-current" /> Start Practice
            </span>
            <ArrowRight className="w-5 h-5 transform group-hover:translate-x-1 transition" />
          </div>
        </button>

        {/* Module 3: Chord Progressions */}
        <button
          onClick={() => onSelectModule('chords')}
          className="group relative p-5 sm:p-7 md:p-8 bg-gradient-to-br from-stone-900 to-stone-950 border-2 border-stone-800 hover:border-emerald-500/80 rounded-3xl text-left transition-all duration-200 hover:scale-[1.01] hover:shadow-2xl hover:shadow-emerald-950/40 flex flex-col justify-between overflow-hidden"
          aria-label="Select Chord Progressions module"
        >
          <div className="absolute top-0 right-0 w-36 h-36 bg-emerald-500/10 rounded-full blur-3xl group-hover:bg-emerald-500/20 transition" />
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <div className="p-3 sm:p-4 bg-emerald-950/60 text-emerald-400 rounded-2xl border border-emerald-800/50 group-hover:scale-110 transition">
                <Music className="w-7 h-7 sm:w-8 sm:h-8" />
              </div>
              <span className="text-xs font-mono font-bold uppercase px-3 py-1 bg-emerald-950 text-emerald-300 rounded-full border border-emerald-800">
                Chords & Voicings
              </span>
            </div>
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-black text-white group-hover:text-emerald-300 transition">
              Chord Progressions
            </h2>
            <p className="text-stone-400 text-sm md:text-base mt-2 leading-relaxed">
              Learn chord shapes and transition timing. Practice standard progressions (I-V-vi-IV, 12-bar blues) with upcoming chord previews and chroma analysis.
            </p>
          </div>

          <div className="mt-8 flex items-center justify-between pt-4 border-t border-stone-800/80 text-emerald-400 font-mono text-sm font-bold">
            <span className="flex items-center gap-2">
              <Play className="w-4 h-4 fill-current" /> Start Practice
            </span>
            <ArrowRight className="w-5 h-5 transform group-hover:translate-x-1 transition" />
          </div>
        </button>

        {/* Module 4: Strumming & Rhythm */}
        <button
          onClick={() => onSelectModule('strumming')}
          className="group relative p-5 sm:p-7 md:p-8 bg-gradient-to-br from-stone-900 to-stone-950 border-2 border-stone-800 hover:border-amber-500/80 rounded-3xl text-left transition-all duration-200 hover:scale-[1.01] hover:shadow-2xl hover:shadow-amber-950/40 flex flex-col justify-between overflow-hidden"
          aria-label="Select Strumming and Rhythm module"
        >
          <div className="absolute top-0 right-0 w-36 h-36 bg-amber-500/10 rounded-full blur-3xl group-hover:bg-amber-500/20 transition" />
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <div className="p-3 sm:p-4 bg-amber-950/60 text-amber-400 rounded-2xl border border-amber-800/50 group-hover:scale-110 transition">
                <Activity className="w-7 h-7 sm:w-8 sm:h-8" />
              </div>
              <span className="text-xs font-mono font-bold uppercase px-3 py-1 bg-amber-950 text-amber-300 rounded-full border border-amber-800">
                Timing & Consistency
              </span>
            </div>
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-black text-white group-hover:text-amber-300 transition">
              Strumming & Rhythm
            </h2>
            <p className="text-stone-400 text-sm md:text-base mt-2 leading-relaxed">
              Develop bulletproof timing with animated rhythm timelines. Real-time audio onset detection verifies down/up grooves with millisecond precision.
            </p>
          </div>

          <div className="mt-8 flex items-center justify-between pt-4 border-t border-stone-800/80 text-amber-400 font-mono text-sm font-bold">
            <span className="flex items-center gap-2">
              <Play className="w-4 h-4 fill-current" /> Start Practice
            </span>
            <ArrowRight className="w-5 h-5 transform group-hover:translate-x-1 transition" />
          </div>
        </button>

        {/* Module 5: Travis Picking */}
        <button
          onClick={() => onSelectModule('travis')}
          className="group relative p-5 sm:p-7 md:p-8 bg-gradient-to-br from-stone-900 to-stone-950 border-2 border-stone-800 hover:border-orange-500/80 rounded-3xl text-left transition-all duration-200 hover:scale-[1.01] hover:shadow-2xl hover:shadow-orange-950/40 flex flex-col justify-between overflow-hidden"
          aria-label="Select Travis Picking module"
        >
          <div className="absolute top-0 right-0 w-44 h-44 bg-orange-500/10 rounded-full blur-3xl group-hover:bg-orange-500/20 transition" />
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <div className="p-3 sm:p-4 bg-orange-950/60 text-orange-400 rounded-2xl border border-orange-800/50 group-hover:scale-110 transition">
                <Hand className="w-7 h-7 sm:w-8 sm:h-8" />
              </div>
              <span className="text-xs font-mono font-bold uppercase px-3 py-1 bg-orange-950 text-orange-300 rounded-full border border-orange-800">
                6 Progressive Stages
              </span>
            </div>
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-black text-white group-hover:text-orange-300 transition">
              Travis Picking
            </h2>
            <p className="text-stone-400 text-sm md:text-base mt-2 leading-relaxed">
              Step-by-step alternating-thumb fingerstyle training. Build your boom-chick thumb motor, add pinches and syncopation, and drill over real chord progressions.
            </p>
          </div>

          <div className="mt-8 flex items-center justify-between pt-4 border-t border-stone-800/80 text-orange-400 font-mono text-sm font-bold">
            <span className="flex items-center gap-2">
              <Play className="w-4 h-4 fill-current" /> Start Picking Progression
            </span>
            <ArrowRight className="w-5 h-5 transform group-hover:translate-x-1 transition" />
          </div>
        </button>

        {/* Module 6: Circle of 5ths, Fretboard Explorer & Theory Guide */}
        <button
          onClick={() => onSelectModule('theory')}
          className="group relative p-5 sm:p-7 md:p-8 bg-gradient-to-br from-stone-900 to-stone-950 border-2 border-stone-800 hover:border-sky-500/80 rounded-3xl text-left transition-all duration-200 hover:scale-[1.01] hover:shadow-2xl hover:shadow-sky-950/40 flex flex-col justify-between overflow-hidden"
          aria-label="Select Circle of 5ths & Theory Lab module"
        >
          <div className="absolute top-0 right-0 w-44 h-44 bg-sky-500/10 rounded-full blur-3xl group-hover:bg-sky-500/20 transition" />
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <div className="p-3 sm:p-4 bg-sky-950/60 text-sky-400 rounded-2xl border border-sky-800/50 group-hover:scale-110 transition">
                <Compass className="w-7 h-7 sm:w-8 sm:h-8" />
              </div>
              <span className="text-xs font-mono font-bold uppercase px-3 py-1 bg-sky-950 text-sky-300 rounded-full border border-sky-800">
                Circle · Neck · Chords · Guide
              </span>
            </div>
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-black text-white group-hover:text-sky-300 transition">
              Circle of 5ths &amp; Theory Lab
            </h2>
            <p className="text-stone-400 text-sm md:text-base mt-2 leading-relaxed">
              Interactive Circle of Fifths wheel, diatonic chord harmonizer, interactive chord charts with alternate fingerings, full 0–22 fret explorer, and music theory guide.
            </p>
          </div>

          <div className="mt-8 flex items-center justify-between pt-4 border-t border-stone-800/80 text-sky-400 font-mono text-sm font-bold">
            <span className="flex items-center gap-2">
              <Play className="w-4 h-4 fill-current" /> Open Theory Lab
            </span>
            <ArrowRight className="w-5 h-5 transform group-hover:translate-x-1 transition" />
          </div>
        </button>
      </div>

      {/* SECONDARY DASHBOARD ROW (Prompt Section 14) */}
      <div className="w-full grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 my-4">
        {/* Continue Last Practice */}
        <div
          onClick={() => {
            if (lastSession) {
              onSelectModule(lastSession.module);
            } else {
              onSelectModule('scales');
            }
          }}
          className="p-5 bg-stone-900/80 border border-stone-800 hover:border-cyan-500/60 rounded-2xl transition cursor-pointer flex flex-col justify-between group"
        >
          <div>
            <span className="text-xs font-mono uppercase text-stone-400 tracking-wider flex items-center gap-1.5 mb-2">
              <Clock className="w-3.5 h-3.5 text-cyan-400" /> Continue Last
            </span>
            <div className="font-bold text-white text-base group-hover:text-cyan-300 transition">
              {lastSession ? lastSession.exerciseName : 'A Minor Pentatonic Scale'}
            </div>
            <div className="text-xs text-stone-500 font-mono mt-1">
              {lastSession ? `Accuracy: ${lastSession.accuracy}%` : 'Quick start first drill'}
            </div>
          </div>
          <div className="mt-3 text-cyan-400 text-xs font-mono font-bold flex items-center gap-1">
            <span>Resume</span> <ArrowRight className="w-3.5 h-3.5" />
          </div>
        </div>

        {/* Recommended Practice */}
        <div
          onClick={() => {
            if (topRec) {
              onSelectModule(topRec.module, topRec.exerciseConfig);
            } else {
              onSelectModule('scales');
            }
          }}
          className="p-5 bg-stone-900/80 border border-stone-800 hover:border-amber-500/60 rounded-2xl transition cursor-pointer flex flex-col justify-between group"
        >
          <div>
            <span className="text-xs font-mono uppercase text-amber-400 tracking-wider flex items-center gap-1.5 mb-2">
              <Sparkles className="w-3.5 h-3.5" /> Recommended
            </span>
            <div className="font-bold text-white text-base group-hover:text-amber-300 transition">
              {topRec ? topRec.title : 'A Minor Pentatonic Box 1'}
            </div>
            <div className="text-xs text-stone-400 mt-1 line-clamp-2">
              {topRec ? topRec.reason : 'Solid foundation for soloing and rhythm.'}
            </div>
          </div>
          <div className="mt-3 text-amber-400 text-xs font-mono font-bold flex items-center gap-1">
            <span>Start Drill</span> <ArrowRight className="w-3.5 h-3.5" />
          </div>
        </div>

        {/* Custom Routines */}
        <div
          onClick={onOpenRoutines}
          className="p-5 bg-stone-900/80 border border-stone-800 hover:border-indigo-500/60 rounded-2xl transition cursor-pointer flex flex-col justify-between group"
        >
          <div>
            <span className="text-xs font-mono uppercase text-indigo-400 tracking-wider flex items-center gap-1.5 mb-2">
              <Sparkles className="w-3.5 h-3.5" /> Custom Routines
            </span>
            <div className="font-bold text-white text-base group-hover:text-indigo-300 transition">
              Daily 20-Min Workout
            </div>
            <div className="text-xs text-stone-400 mt-1">
              Notes → Pentatonic → Chords → Strumming
            </div>
          </div>
          <div className="mt-3 text-indigo-400 text-xs font-mono font-bold flex items-center gap-1">
            <span>View Routines</span> <ArrowRight className="w-3.5 h-3.5" />
          </div>
        </div>

        {/* Pro Guitar & Ukulele Tuner */}
        <div
          onClick={onOpenTuner}
          className="p-5 bg-stone-900/80 border border-stone-800 hover:border-emerald-500/60 rounded-2xl transition cursor-pointer flex flex-col justify-between group"
        >
          <div>
            <span className="text-xs font-mono uppercase text-emerald-400 tracking-wider flex items-center gap-1.5 mb-2">
              <Mic className="w-3.5 h-3.5" /> Pro Tuner
            </span>
            <div className="font-bold text-white text-base group-hover:text-emerald-300 transition">
              Guitar & Ukulele Tuner
            </div>
            <div className="text-xs text-stone-400 mt-1">
              Auto-detect strings, chromatic mode, A4 calibration & reference tones
            </div>
          </div>
          <div className="mt-3 text-emerald-400 text-xs font-mono font-bold flex items-center gap-1">
            <span>Launch Tuner</span> <ArrowRight className="w-3.5 h-3.5" />
          </div>
        </div>
      </div>
    </div>
  );
};
