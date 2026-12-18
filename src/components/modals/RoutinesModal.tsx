import React from 'react';
import { X, Sparkles, Play, Clock, ArrowRight } from 'lucide-react';
import {
  getCustomRoutines,
  generateRecommendations,
  type CustomRoutineItem,
  type PracticeRecommendation,
} from '../../utils/practiceStorage.ts';

export interface RoutinesModalProps {
  isOpen: boolean;
  onClose: () => void;
  onStartExercise: (module: 'scales' | 'fretboard' | 'chords' | 'strumming' | 'travis', config: Record<string, unknown>) => void;
}

export const RoutinesModal: React.FC<RoutinesModalProps> = ({ isOpen, onClose, onStartExercise }) => {
  const routines = getCustomRoutines();
  const recommendations = generateRecommendations();

  if (!isOpen) return null;

  const handleStartItem = (item: CustomRoutineItem) => {
    onStartExercise(item.module, item.config);
    onClose();
  };

  const handleStartRecommendation = (rec: PracticeRecommendation) => {
    onStartExercise(rec.module, rec.exerciseConfig);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4">
      <div className="relative w-full max-w-4xl bg-stone-900 border border-stone-800 rounded-3xl shadow-2xl p-6 md:p-8 max-h-[92vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between pb-6 border-b border-stone-800">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-indigo-950/60 text-indigo-400 rounded-2xl border border-indigo-800/50">
              <Sparkles className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-2xl font-black text-white tracking-tight">Routines & Intelligent Drills</h2>
              <p className="text-xs font-mono text-stone-400">
                Targeted workouts adapted to your recent practice mistakes and weaknesses
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2.5 bg-stone-800 hover:bg-stone-700 text-stone-400 hover:text-white rounded-xl transition"
            aria-label="Close routines"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* AI / Intelligent Recommendations Section */}
        <div className="mt-6">
          <div className="flex items-center gap-2 mb-3">
            <Sparkles className="w-4 h-4 text-amber-400" />
            <h3 className="text-base font-bold text-white uppercase font-mono tracking-wider">
              Targeted Recommendations (From Your History)
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {recommendations.map((rec) => (
              <div
                key={rec.id}
                className="p-5 bg-gradient-to-br from-stone-950 via-stone-900 to-stone-950 border border-stone-800 hover:border-amber-500/50 rounded-2xl flex flex-col justify-between transition-all group shadow-lg"
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-mono font-bold uppercase px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40">
                      {rec.priority} priority
                    </span>
                    <span className="text-xs font-mono text-stone-400 uppercase">{rec.module}</span>
                  </div>
                  <h4 className="text-lg font-bold text-white group-hover:text-amber-300 transition">
                    {rec.title}
                  </h4>
                  <p className="text-xs text-stone-400 mt-1 leading-relaxed">{rec.reason}</p>
                </div>

                <button
                  onClick={() => handleStartRecommendation(rec)}
                  className="mt-4 w-full py-2.5 bg-stone-800 hover:bg-amber-500 hover:text-black text-amber-300 font-bold text-xs uppercase tracking-wider rounded-xl flex items-center justify-center gap-2 transition active:scale-95 border border-stone-700"
                >
                  <Play className="w-3.5 h-3.5 fill-current" /> Start Drill
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Built-in Routines */}
        <div className="mt-8">
          <h3 className="text-base font-bold text-white uppercase font-mono tracking-wider mb-3">
            Standard Daily Routine
          </h3>

          {routines.map((routine) => (
            <div key={routine.id} className="p-6 bg-stone-950/70 border border-stone-800 rounded-2xl">
              <div className="flex items-center justify-between mb-4">
                <span className="text-xl font-black text-white">{routine.name}</span>
                <span className="text-xs font-mono text-stone-400 flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-cyan-400" /> Total 20 Mins
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {routine.items.map((item, idx) => (
                  <div
                    key={item.id}
                    className="p-4 bg-stone-900 border border-stone-800/80 rounded-xl flex items-center justify-between hover:border-cyan-500/60 transition group cursor-pointer"
                    onClick={() => handleStartItem(item)}
                  >
                    <div className="flex items-center gap-3">
                      <span className="w-7 h-7 rounded-full bg-cyan-950 text-cyan-300 font-mono font-bold flex items-center justify-center text-xs border border-cyan-800">
                        {idx + 1}
                      </span>
                      <div>
                        <div className="text-sm font-bold text-white group-hover:text-cyan-300 transition">
                          {item.exerciseName}
                        </div>
                        <div className="text-xs text-stone-400 font-mono capitalize">
                          {item.module} • {item.targetMinutes} mins
                        </div>
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-stone-500 group-hover:text-cyan-400 transition transform group-hover:translate-x-1" />
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
