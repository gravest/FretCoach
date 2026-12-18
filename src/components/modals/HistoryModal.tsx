import React from 'react';
import { X, Award, Flame, Calendar, Clock, Download, Trash2 } from 'lucide-react';
import { getPracticeHistory, clearPracticeHistory, type PracticeHistoryEntry } from '../../utils/practiceStorage.ts';

export interface HistoryModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const HistoryModal: React.FC<HistoryModalProps> = ({ isOpen, onClose }) => {
  const history: PracticeHistoryEntry[] = getPracticeHistory();

  if (!isOpen) return null;

  const totalSessions = history.length;
  const avgAccuracy = totalSessions > 0
    ? Math.round(history.reduce((acc, h) => acc + h.accuracy, 0) / totalSessions)
    : 0;
  const totalSeconds = history.reduce((acc, h) => acc + h.durationSeconds, 0);
  const totalMinutes = Math.round(totalSeconds / 60);
  const bestOverallStreak = history.reduce((acc, h) => Math.max(acc, h.bestStreak), 0);

  const handleExportJSON = () => {
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(history, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `fretcoach-history-${new Date().toISOString().slice(0, 10)}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  const handleClear = () => {
    if (confirm('Are you sure you want to clear your practice history?')) {
      clearPracticeHistory();
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4">
      <div className="relative w-full max-w-4xl bg-stone-900 border border-stone-800 rounded-3xl shadow-2xl p-6 md:p-8 max-h-[92vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between pb-6 border-b border-stone-800">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-amber-950/60 text-amber-400 rounded-2xl border border-amber-800/50">
              <Award className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-2xl font-black text-white tracking-tight">Practice History & Stats</h2>
              <p className="text-xs font-mono text-stone-400">
                Track your accuracy, consistency, and progress across all modules
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2.5 bg-stone-800 hover:bg-stone-700 text-stone-400 hover:text-white rounded-xl transition"
            aria-label="Close history"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Overview Stats Badges */}
        <div className="mt-6 grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="p-4 bg-stone-950/70 border border-stone-800 rounded-2xl">
            <div className="text-xs font-mono uppercase text-stone-400 flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-cyan-400" /> Sessions
            </div>
            <div className="text-3xl font-black text-white mt-1">{totalSessions}</div>
          </div>

          <div className="p-4 bg-stone-950/70 border border-stone-800 rounded-2xl">
            <div className="text-xs font-mono uppercase text-stone-400 flex items-center gap-1.5">
              <Award className="w-3.5 h-3.5 text-emerald-400" /> Avg Accuracy
            </div>
            <div className="text-3xl font-black text-emerald-400 mt-1">{avgAccuracy}%</div>
          </div>

          <div className="p-4 bg-stone-950/70 border border-stone-800 rounded-2xl">
            <div className="text-xs font-mono uppercase text-stone-400 flex items-center gap-1.5">
              <Flame className="w-3.5 h-3.5 text-amber-400" /> Best Streak
            </div>
            <div className="text-3xl font-black text-amber-400 mt-1">{bestOverallStreak}</div>
          </div>

          <div className="p-4 bg-stone-950/70 border border-stone-800 rounded-2xl">
            <div className="text-xs font-mono uppercase text-stone-400 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-purple-400" /> Time Logged
            </div>
            <div className="text-3xl font-black text-purple-300 mt-1">{totalMinutes}m</div>
          </div>
        </div>

        {/* History Table */}
        <div className="mt-8">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-base font-bold text-white uppercase font-mono tracking-wider">Recent Sessions</h3>
            <div className="flex items-center gap-2">
              {history.length > 0 && (
                <>
                  <button
                    onClick={handleExportJSON}
                    className="px-3 py-1.5 bg-stone-800 hover:bg-stone-700 text-stone-300 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition"
                  >
                    <Download className="w-3.5 h-3.5" /> Export Data
                  </button>
                  <button
                    onClick={handleClear}
                    className="px-3 py-1.5 bg-stone-800 hover:bg-stone-700 text-rose-400 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Clear
                  </button>
                </>
              )}
            </div>
          </div>

          {history.length === 0 ? (
            <div className="p-12 text-center bg-stone-950/40 rounded-2xl border border-stone-800/80 text-stone-500 font-mono text-sm">
              No practice sessions recorded yet. Start practicing any module to build your stats!
            </div>
          ) : (
            <div className="space-y-3">
              {history.map((entry) => (
                <div
                  key={entry.id}
                  className="p-4 bg-stone-950/60 border border-stone-800 rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-3">
                    <span className={`px-2.5 py-1 text-xs font-bold rounded-lg uppercase tracking-wider ${
                      entry.module === 'scales'
                        ? 'bg-cyan-950 text-cyan-300 border border-cyan-800'
                        : entry.module === 'fretboard'
                        ? 'bg-purple-950 text-purple-300 border border-purple-800'
                        : entry.module === 'chords'
                        ? 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                        : entry.module === 'travis'
                        ? 'bg-orange-950 text-orange-300 border border-orange-800'
                        : 'bg-amber-950 text-amber-300 border border-amber-800'
                    }`}>
                      {entry.module}
                    </span>
                    <div>
                      <div className="font-bold text-white text-base">{entry.exerciseName}</div>
                      <div className="text-xs text-stone-500 font-mono">
                        {entry.dateStr} • {Math.round(entry.durationSeconds)}s • Mode: {entry.mode}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-6 text-right">
                    {entry.bpm && (
                      <div>
                        <div className="text-xs text-stone-500 font-mono">BPM</div>
                        <div className="text-sm font-bold text-stone-300">{entry.bpm}</div>
                      </div>
                    )}
                    <div>
                      <div className="text-xs text-stone-500 font-mono">Streak</div>
                      <div className="text-sm font-bold text-amber-400">{entry.bestStreak}</div>
                    </div>
                    <div>
                      <div className="text-xs text-stone-500 font-mono">Accuracy</div>
                      <div className={`text-lg font-black ${
                        entry.accuracy >= 80 ? 'text-emerald-400' : entry.accuracy >= 60 ? 'text-amber-400' : 'text-rose-400'
                      }`}>
                        {entry.accuracy}%
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
