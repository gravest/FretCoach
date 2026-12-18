import React, { useState, useEffect } from 'react';
import { X, Mic, CheckCircle2, AlertCircle, Volume2 } from 'lucide-react';
import { audioEngine, type MicStatus } from '../../utils/audioEngine.ts';
import { GUITAR_TUNINGS, noteToFrequency, type PitchInfo } from '../../utils/musicTheory.ts';
import { TunerMeter } from '../visualizers/TunerMeter.tsx';

export interface TunerCalibrationModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const TunerCalibrationModal: React.FC<TunerCalibrationModalProps> = ({ isOpen, onClose }) => {
  const [pitchInfo, setPitchInfo] = useState<PitchInfo | null>(null);
  const [micStatus, setMicStatus] = useState<MicStatus>(audioEngine.micStatus);
  const [tuningId, setTuningId] = useState<string>(audioEngine.settings.instrumentTuning || 'standard');
  const tuning = GUITAR_TUNINGS[tuningId] || GUITAR_TUNINGS.standard;
  const [selectedString, setSelectedString] = useState<number>(tuning.strings[tuning.strings.length - 1].stringNumber);
  const [calibrationStep, setCalibrationStep] = useState<'idle' | 'lowE' | 'highE' | 'complete'>('idle');
  const [lowEDone, setLowEDone] = useState<boolean>(false);
  const [highEDone, setHighEDone] = useState<boolean>(false);

  useEffect(() => {
    if (!isOpen) return;

    let animId: number;
    let isMounted = true;

    // Ensure mic is running
    if (audioEngine.micStatus !== 'active') {
      audioEngine.startMicrophone().then(() => {
        if (isMounted) setMicStatus(audioEngine.micStatus);
      });
    }

    const loop = () => {
      const res = audioEngine.analyze();
      setPitchInfo(res.pitchInfo);
      setMicStatus(audioEngine.micStatus);

      // Check calibration steps
      if (res.pitchInfo) {
        if (calibrationStep === 'lowE') {
          if (res.pitchInfo.noteName === 'E' && res.pitchInfo.octave === 2 && Math.abs(res.pitchInfo.cents) < 25) {
            setLowEDone(true);
            setCalibrationStep('highE');
            audioEngine.speak('Low E confirmed. Now play high E.');
          }
        } else if (calibrationStep === 'highE') {
          if (res.pitchInfo.noteName === 'E' && res.pitchInfo.octave === 4 && Math.abs(res.pitchInfo.cents) < 25) {
            setHighEDone(true);
            setCalibrationStep('complete');
            audioEngine.speak('Calibration complete! Microphone is ready.');
          }
        }
      }

      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);

    return () => {
      isMounted = false;
      cancelAnimationFrame(animId);
    };
  }, [isOpen, calibrationStep]);

  if (!isOpen) return null;

  const currentStringTarget = tuning.strings.find((s) => s.stringNumber === selectedString);

  const playReferenceTone = () => {
    if (currentStringTarget) {
      audioEngine.playReferenceNote(currentStringTarget.noteName, currentStringTarget.octave, 2.0);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4">
      <div className="relative w-full max-w-4xl bg-stone-900 border border-stone-800 rounded-3xl shadow-2xl p-6 md:p-8 max-h-[92vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between pb-6 border-b border-stone-800">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-emerald-950/60 text-emerald-400 rounded-2xl border border-emerald-800/50">
              <Mic className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-2xl font-black text-white tracking-tight">Guitar Tuner & Audio Calibration</h2>
              <p className="text-xs font-mono text-stone-400">
                Precision chromatic pitch detection & full-range frequency calibration
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2.5 bg-stone-800 hover:bg-stone-700 text-stone-400 hover:text-white rounded-xl transition"
            aria-label="Close tuner modal"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Mic Status Warning if denied */}
        {micStatus === 'denied' && (
          <div className="mt-4 p-4 bg-rose-950/60 border border-rose-800 rounded-2xl flex items-center gap-3 text-rose-300">
            <AlertCircle className="w-6 h-6 shrink-0" />
            <div className="text-sm">
              <span className="font-bold">Microphone access was denied: </span>
              {audioEngine.micErrorMessage || 'Please allow microphone permissions in your browser address bar.'}
            </div>
          </div>
        )}

        {/* Instrument / Tuning Select Bar */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 bg-stone-950/60 p-3 rounded-2xl border border-stone-800">
          <div className="flex items-center gap-2">
            <span className="text-xs font-mono uppercase tracking-wider text-stone-400">Instrument:</span>
            <select
              value={tuningId}
              onChange={(e) => {
                const nextId = e.target.value;
                setTuningId(nextId);
                const nextTuning = GUITAR_TUNINGS[nextId];
                if (nextTuning && nextTuning.strings.length > 0) {
                  setSelectedString(nextTuning.strings[nextTuning.strings.length - 1].stringNumber);
                }
              }}
              className="bg-stone-800 text-white font-bold px-3 py-1.5 rounded-xl border border-stone-700 text-sm focus:ring-2 focus:ring-emerald-500"
              aria-label="Select instrument tuning"
            >
              {Object.values(GUITAR_TUNINGS).map((t) => (
                <option key={t.id} value={t.id}>{t.name}</option>
              ))}
            </select>
          </div>
          <span className="text-xs font-mono text-stone-400">
            {tuning.strings.length} Strings
          </span>
        </div>

        {/* Dynamic String Selector Bar */}
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
          {tuning.strings.map((str) => {
            const isSelected = selectedString === str.stringNumber;
            const freq = noteToFrequency(str.noteName, str.octave).toFixed(1);

            return (
              <button
                key={`tuning-str-${str.stringNumber}`}
                onClick={() => setSelectedString(str.stringNumber)}
                className={`flex-1 min-w-[100px] py-3 px-2 rounded-2xl border-2 flex flex-col items-center transition-all ${
                  isSelected
                    ? 'border-emerald-400 bg-emerald-950/40 text-emerald-300 shadow-lg scale-105'
                    : 'border-stone-800 bg-stone-800/40 text-stone-400 hover:border-stone-700 hover:text-stone-200'
                }`}
              >
                <span className="text-xs font-mono uppercase tracking-wider">String {str.stringNumber}</span>
                <span className="text-2xl font-black">{str.noteName}{str.octave}</span>
                <span className="text-[11px] font-mono text-stone-500">{freq} Hz</span>
              </button>
            );
          })}
        </div>

        {/* Reference Tone Audio Button */}
        <div className="mt-4 flex justify-center">
          <button
            onClick={playReferenceTone}
            className="px-5 py-2.5 bg-stone-800 hover:bg-stone-700 text-cyan-300 rounded-xl border border-stone-700 flex items-center gap-2 text-sm font-semibold transition active:scale-95"
          >
            <Volume2 className="w-4 h-4" />
            Play Reference Tone ({currentStringTarget?.noteName}{currentStringTarget?.octave})
          </button>
        </div>

        {/* Live Pitch Tuner Meter */}
        <div className="mt-6">
          <TunerMeter
            pitchInfo={pitchInfo}
            targetNote={currentStringTarget?.noteName}
            toleranceCents={15}
          />
        </div>

        {/* Instrument Range Calibration Wizard */}
        <div className="mt-6 p-6 bg-stone-950/80 border border-stone-800 rounded-2xl">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-bold text-white">Full-Range Frequency Calibration</h3>
              <p className="text-xs text-stone-400">
                Verifies your microphone accurately captures both low bass notes and high treble strings.
              </p>
            </div>
            {calibrationStep === 'idle' && (
              <button
                onClick={() => {
                  setCalibrationStep('lowE');
                  audioEngine.speak('Play low E string.');
                }}
                className="px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-black font-bold text-xs uppercase tracking-wider rounded-xl transition"
              >
                Start Calibration
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className={`p-4 rounded-xl border flex items-center justify-between ${
              lowEDone
                ? 'bg-emerald-950/30 border-emerald-500/60 text-emerald-300'
                : calibrationStep === 'lowE'
                ? 'bg-amber-950/30 border-amber-500/60 text-amber-300 animate-pulse'
                : 'bg-stone-900/60 border-stone-800 text-stone-500'
            }`}>
              <div className="flex items-center gap-3">
                <CheckCircle2 className={`w-5 h-5 ${lowEDone ? 'text-emerald-400' : 'text-stone-600'}`} />
                <div>
                  <div className="font-bold text-sm">Step 1: Open Low E (E2 ~82.4 Hz)</div>
                  <div className="text-xs opacity-75">Tests low frequency fundamental response</div>
                </div>
              </div>
              <span className="font-mono text-xs font-semibold">
                {lowEDone ? 'VERIFIED' : calibrationStep === 'lowE' ? 'WAITING...' : 'PENDING'}
              </span>
            </div>

            <div className={`p-4 rounded-xl border flex items-center justify-between ${
              highEDone
                ? 'bg-emerald-950/30 border-emerald-500/60 text-emerald-300'
                : calibrationStep === 'highE'
                ? 'bg-amber-950/30 border-amber-500/60 text-amber-300 animate-pulse'
                : 'bg-stone-900/60 border-stone-800 text-stone-500'
            }`}>
              <div className="flex items-center gap-3">
                <CheckCircle2 className={`w-5 h-5 ${highEDone ? 'text-emerald-400' : 'text-stone-600'}`} />
                <div>
                  <div className="font-bold text-sm">Step 2: Open High E (E4 ~329.6 Hz)</div>
                  <div className="text-xs opacity-75">Tests high frequency treble clarity</div>
                </div>
              </div>
              <span className="font-mono text-xs font-semibold">
                {highEDone ? 'VERIFIED' : calibrationStep === 'highE' ? 'WAITING...' : 'PENDING'}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
