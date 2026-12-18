import React, { useState } from 'react';
import { X, Sliders, Volume2, Mic, RotateCcw, Check } from 'lucide-react';
import { audioEngine, type AudioEngineSettings } from '../../utils/audioEngine.ts';
import { saveStoredSettings, clearPracticeHistory } from '../../utils/practiceStorage.ts';

export interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSettingsSaved?: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({ isOpen, onClose, onSettingsSaved }) => {
  const [settings, setSettings] = useState<AudioEngineSettings>({ ...audioEngine.settings });
  const [savedToast, setSavedToast] = useState(false);
  const [resetConfirm, setResetConfirm] = useState(false);

  if (!isOpen) return null;

  const handleSave = () => {
    audioEngine.settings = { ...settings };
    saveStoredSettings(settings);
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 1500);
    if (onSettingsSaved) onSettingsSaved();
  };

  const handleClearHistory = () => {
    clearPracticeHistory();
    setResetConfirm(false);
    alert('Practice history has been reset.');
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4">
      <div className="relative w-full max-w-2xl bg-stone-900 border border-stone-800 rounded-3xl shadow-2xl p-6 md:p-8 max-h-[92vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between pb-6 border-b border-stone-800">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-cyan-950/60 text-cyan-400 rounded-2xl border border-cyan-800/50">
              <Sliders className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-2xl font-black text-white tracking-tight">Audio & Practice Settings</h2>
              <p className="text-xs font-mono text-stone-400">
                Calibrate instrument, tolerances, microphone, and coaching feedback
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2.5 bg-stone-800 hover:bg-stone-700 text-stone-400 hover:text-white rounded-xl transition"
            aria-label="Close settings"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        <div className="mt-6 space-y-6">
          {/* Guitar & Ukulele Instrument Type */}
          <div>
            <label className="text-xs uppercase font-mono tracking-wider text-stone-400 block mb-2">
              Instrument Type & Tuning
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
              <button
                type="button"
                onClick={() => setSettings({ ...settings, guitarType: 'acoustic', instrumentTuning: 'standard' })}
                className={`py-3 px-4 rounded-xl border-2 font-bold transition text-left ${
                  settings.guitarType === 'acoustic' && settings.instrumentTuning === 'standard'
                    ? 'border-cyan-500 bg-cyan-950/40 text-cyan-300'
                    : 'border-stone-800 bg-stone-800/40 text-stone-400 hover:text-white'
                }`}
              >
                <div className="text-sm">Acoustic Guitar</div>
                <div className="text-xs text-stone-500 font-normal">Standard 6-string (E A D G B E)</div>
              </button>

              <button
                type="button"
                onClick={() => setSettings({ ...settings, guitarType: 'electric', instrumentTuning: 'standard' })}
                className={`py-3 px-4 rounded-xl border-2 font-bold transition text-left ${
                  settings.guitarType === 'electric'
                    ? 'border-cyan-500 bg-cyan-950/40 text-cyan-300'
                    : 'border-stone-800 bg-stone-800/40 text-stone-400 hover:text-white'
                }`}
              >
                <div className="text-sm">Electric Guitar / Line-In</div>
                <div className="text-xs text-stone-500 font-normal">Direct audio interface / amp mic</div>
              </button>

              <button
                type="button"
                onClick={() => setSettings({ ...settings, guitarType: 'ukulele', instrumentTuning: 'ukulele' })}
                className={`py-3 px-4 rounded-xl border-2 font-bold transition text-left ${
                  settings.guitarType === 'ukulele' && settings.instrumentTuning === 'ukulele'
                    ? 'border-cyan-500 bg-cyan-950/40 text-cyan-300'
                    : 'border-stone-800 bg-stone-800/40 text-stone-400 hover:text-white'
                }`}
              >
                <div className="text-sm">Standard Ukulele</div>
                <div className="text-xs text-stone-500 font-normal">Soprano / Concert / Tenor (G C E A)</div>
              </button>

              <button
                type="button"
                onClick={() => setSettings({ ...settings, guitarType: 'baritone_uke', instrumentTuning: 'baritoneUke' })}
                className={`py-3 px-4 rounded-xl border-2 font-bold transition text-left ${
                  settings.guitarType === 'baritone_uke' || settings.instrumentTuning === 'baritoneUke'
                    ? 'border-cyan-500 bg-cyan-950/40 text-cyan-300'
                    : 'border-stone-800 bg-stone-800/40 text-stone-400 hover:text-white'
                }`}
              >
                <div className="text-sm">Baritone Ukulele</div>
                <div className="text-xs text-stone-500 font-normal">4-String Baritone (D G B E)</div>
              </button>

              <button
                type="button"
                onClick={() => setSettings({ ...settings, guitarType: 'ukulele', instrumentTuning: 'lowGUke' })}
                className={`py-3 px-4 rounded-xl border-2 font-bold transition text-left ${
                  settings.instrumentTuning === 'lowGUke'
                    ? 'border-cyan-500 bg-cyan-950/40 text-cyan-300'
                    : 'border-stone-800 bg-stone-800/40 text-stone-400 hover:text-white'
                }`}
              >
                <div className="text-sm">Low-G Ukulele</div>
                <div className="text-xs text-stone-500 font-normal">Linear Low-G (G3 C4 E4 A4)</div>
              </button>

              <button
                type="button"
                onClick={() => setSettings({ ...settings, guitarType: 'ukulele', instrumentTuning: 'dtuningUke' })}
                className={`py-3 px-4 rounded-xl border-2 font-bold transition text-left ${
                  settings.instrumentTuning === 'dtuningUke'
                    ? 'border-cyan-500 bg-cyan-950/40 text-cyan-300'
                    : 'border-stone-800 bg-stone-800/40 text-stone-400 hover:text-white'
                }`}
              >
                <div className="text-sm">D-Tuning Ukulele</div>
                <div className="text-xs text-stone-500 font-normal">Traditional Soprano (A D F# B)</div>
              </button>
            </div>
          </div>

          {/* Tolerances Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Pitch Tolerance */}
            <div className="p-4 bg-stone-950/60 rounded-2xl border border-stone-800">
              <label className="text-xs uppercase font-mono tracking-wider text-stone-400 block mb-1">
                Pitch Tolerance (Cents)
              </label>
              <div className="flex items-center gap-2 mt-2">
                {[15, 25, 35].map((val) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setSettings({ ...settings, toleranceCents: val })}
                    className={`flex-1 py-2 rounded-xl text-xs font-bold border transition ${
                      settings.toleranceCents === val
                        ? 'border-emerald-500 bg-emerald-950/50 text-emerald-300'
                        : 'border-stone-800 bg-stone-900 text-stone-400'
                    }`}
                  >
                    ±{val}¢ {val === 15 ? '(Strict)' : val === 25 ? '(Normal)' : '(Relaxed)'}
                  </button>
                ))}
              </div>
            </div>

            {/* Rhythm Timing Tolerance */}
            <div className="p-4 bg-stone-950/60 rounded-2xl border border-stone-800">
              <label className="text-xs uppercase font-mono tracking-wider text-stone-400 block mb-1">
                Rhythm Timing Window (ms)
              </label>
              <div className="flex items-center gap-2 mt-2">
                {[50, 80, 120].map((val) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setSettings({ ...settings, timingToleranceMs: val })}
                    className={`flex-1 py-2 rounded-xl text-xs font-bold border transition ${
                      settings.timingToleranceMs === val
                        ? 'border-cyan-500 bg-cyan-950/50 text-cyan-300'
                        : 'border-stone-800 bg-stone-900 text-stone-400'
                    }`}
                  >
                    ±{val}ms {val === 50 ? '(Strict)' : val === 80 ? '(Normal)' : '(Relaxed)'}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Reference Tuning & Sensitivity */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Reference Pitch */}
            <div className="p-4 bg-stone-950/60 rounded-2xl border border-stone-800">
              <label className="text-xs uppercase font-mono tracking-wider text-stone-400 block mb-1">
                Reference A4 Pitch: {settings.a4Reference} Hz
              </label>
              <input
                type="range"
                min="432"
                max="446"
                step="1"
                value={settings.a4Reference}
                onChange={(e) => setSettings({ ...settings, a4Reference: Number(e.target.value) })}
                className="w-full accent-cyan-400 mt-2"
              />
              <div className="flex justify-between text-[11px] text-stone-500 font-mono mt-1">
                <span>432 Hz (Verdi)</span>
                <span className="text-cyan-400 font-bold">440 Hz (Standard)</span>
                <span>446 Hz</span>
              </div>
            </div>

            {/* Noise Gate Sensitivity */}
            <div className="p-4 bg-stone-950/60 rounded-2xl border border-stone-800">
              <label className="text-xs uppercase font-mono tracking-wider text-stone-400 block mb-1">
                Microphone Noise Gate: {(settings.noiseThreshold * 1000).toFixed(0)}
              </label>
              <input
                type="range"
                min="0.005"
                max="0.035"
                step="0.002"
                value={settings.noiseThreshold}
                onChange={(e) => setSettings({ ...settings, noiseThreshold: Number(e.target.value) })}
                className="w-full accent-cyan-400 mt-2"
              />
              <div className="flex justify-between text-[11px] text-stone-500 font-mono mt-1">
                <span>Sensitive</span>
                <span>Default</span>
                <span>High Noise Rejection</span>
              </div>
            </div>
          </div>

          {/* Toggles: Speech & Metronome */}
          <div className="space-y-3">
            <div className="flex items-center justify-between p-4 bg-stone-950/60 rounded-2xl border border-stone-800">
              <div className="flex items-center gap-3">
                <Volume2 className="w-5 h-5 text-cyan-400" />
                <div>
                  <div className="text-sm font-bold text-white">Audible Voice Coaching</div>
                  <div className="text-xs text-stone-400">
                    Spoken prompts during calibration and rhythm/scale milestones
                  </div>
                </div>
              </div>
              <input
                type="checkbox"
                checked={settings.speechCuesEnabled}
                onChange={(e) => setSettings({ ...settings, speechCuesEnabled: e.target.checked })}
                className="w-5 h-5 accent-cyan-500 rounded cursor-pointer"
              />
            </div>

            <div className="flex items-center justify-between p-4 bg-stone-950/60 rounded-2xl border border-stone-800">
              <div className="flex items-center gap-3">
                <Mic className="w-5 h-5 text-emerald-400" />
                <div>
                  <div className="text-sm font-bold text-white">Pitch Detection Confidence</div>
                  <div className="text-xs text-stone-400">
                    Minimum clarity threshold ({(settings.confidenceThreshold * 100).toFixed(0)}%)
                  </div>
                </div>
              </div>
              <input
                type="range"
                min="0.65"
                max="0.90"
                step="0.05"
                value={settings.confidenceThreshold}
                onChange={(e) => setSettings({ ...settings, confidenceThreshold: Number(e.target.value) })}
                className="w-32 accent-emerald-500"
              />
            </div>
          </div>

          {/* Reset Practice History */}
          <div className="p-4 bg-rose-950/20 border border-rose-900/40 rounded-2xl flex items-center justify-between">
            <div>
              <div className="text-sm font-bold text-rose-300">Reset Practice History</div>
              <div className="text-xs text-stone-400">Clears all recorded scores, streaks, and session logs</div>
            </div>
            {resetConfirm ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleClearHistory}
                  className="px-3 py-1.5 bg-rose-600 hover:bg-rose-500 text-white rounded-lg text-xs font-bold transition"
                >
                  Confirm Delete
                </button>
                <button
                  type="button"
                  onClick={() => setResetConfirm(false)}
                  className="px-3 py-1.5 bg-stone-800 text-stone-300 rounded-lg text-xs font-bold transition"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setResetConfirm(true)}
                className="px-4 py-2 bg-stone-800 hover:bg-stone-700 text-rose-400 rounded-xl text-xs font-bold flex items-center gap-2 transition"
              >
                <RotateCcw className="w-4 h-4" /> Reset Data
              </button>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="mt-8 pt-4 border-t border-stone-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            {savedToast && (
              <span className="text-xs font-mono text-emerald-400 flex items-center gap-1 font-bold animate-pulse">
                <Check className="w-4 h-4" /> Settings Saved!
              </span>
            )}
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 bg-stone-800 hover:bg-stone-700 text-stone-300 rounded-xl text-sm font-semibold transition"
            >
              Close
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="px-6 py-2.5 bg-cyan-500 hover:bg-cyan-400 text-black font-bold rounded-xl text-sm transition shadow-lg shadow-cyan-950/50"
            >
              Apply Settings
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
