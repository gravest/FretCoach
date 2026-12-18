import React, { useState, useEffect, useMemo } from 'react';
import { Mic, Volume2, CheckCircle2, AlertCircle, Lock, Unlock, Sliders } from 'lucide-react';
import { audioEngine, type MicStatus } from '../../utils/audioEngine.ts';
import {
  GUITAR_TUNINGS,
  noteToFrequency,
  type PitchInfo,
} from '../../utils/musicTheory.ts';
import { saveStoredSettings } from '../../utils/practiceStorage.ts';
import { TunerMeter } from '../visualizers/TunerMeter.tsx';

export interface ProTunerModuleProps {
  onBackToHome: () => void;
  onOpenCalibration?: () => void;
}

export const ProTunerModule: React.FC<ProTunerModuleProps> = ({
  onOpenCalibration,
}) => {
  const [tuningId, setTuningId] = useState<string>(audioEngine.settings.instrumentTuning || 'standard');
  const tuning = GUITAR_TUNINGS[tuningId] || GUITAR_TUNINGS.standard;

  const [tunerMode, setTunerMode] = useState<'instrument' | 'chromatic'>('instrument');
  const [autoStringDetect, setAutoStringDetect] = useState<boolean>(true);
  const [lockedStringNumber, setLockedStringNumber] = useState<number>(
    tuning.strings[tuning.strings.length - 1].stringNumber
  );
  const [a4Reference, setA4Reference] = useState<number>(audioEngine.settings.a4Reference || 440);
  const [pitchInfo, setPitchInfo] = useState<PitchInfo | null>(null);
  const [micStatus, setMicStatus] = useState<MicStatus>(audioEngine.micStatus);
  const [tunedStrings, setTunedStrings] = useState<Record<number, boolean>>({});

  // Reset locked string & tuned indicators when tuning changes
  useEffect(() => {
    setLockedStringNumber(tuning.strings[tuning.strings.length - 1].stringNumber);
    setTunedStrings({});
  }, [tuning]);

  // Real-time pitch detection loop
  useEffect(() => {
    let animId: number;
    let active = true;

    if (audioEngine.micStatus !== 'active') {
      audioEngine.startMicrophone().then(() => {
        if (active) setMicStatus(audioEngine.micStatus);
      });
    }

    const loop = () => {
      if (!active) return;
      const res = audioEngine.analyze();
      setPitchInfo(res.pitchInfo);
      setMicStatus(audioEngine.micStatus);
      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);
    return () => {
      active = false;
      cancelAnimationFrame(animId);
    };
  }, []);

  // Determine active target string in instrument mode
  const activeString = useMemo(() => {
    if (tunerMode === 'chromatic') return null;

    if (!autoStringDetect || !pitchInfo) {
      return tuning.strings.find((s) => s.stringNumber === lockedStringNumber) || tuning.strings[0];
    }

    // Auto-detect closest string by semitone/MIDI distance
    let closest = tuning.strings[0];
    let minDiff = Infinity;
    for (const s of tuning.strings) {
      const diff = Math.abs(pitchInfo.midi - s.midi);
      if (diff < minDiff) {
        minDiff = diff;
        closest = s;
      }
    }
    return closest;
  }, [tunerMode, autoStringDetect, pitchInfo, tuning, lockedStringNumber]);

  // Compute cents relative to the active target string (if in instrument mode)
  const effectivePitchInfo = useMemo<PitchInfo | null>(() => {
    if (!pitchInfo) return null;
    if (tunerMode === 'chromatic' || !activeString) return pitchInfo;

    const targetFreq = noteToFrequency(activeString.noteName, activeString.octave, a4Reference);
    const centsFromTarget = Math.round(1200 * Math.log2(pitchInfo.frequency / targetFreq));
    const clampedCents = Math.max(-50, Math.min(50, centsFromTarget));

    return {
      ...pitchInfo,
      cents: Math.abs(centsFromTarget) <= 50 ? clampedCents : pitchInfo.cents,
    };
  }, [pitchInfo, tunerMode, activeString, a4Reference]);

  // Mark string as tuned when within tolerance of target string
  useEffect(() => {
    if (!pitchInfo || tunerMode !== 'instrument' || !activeString) return;
    const targetFreq = noteToFrequency(activeString.noteName, activeString.octave, a4Reference);
    const centsFromTarget = Math.round(1200 * Math.log2(pitchInfo.frequency / targetFreq));
    if (Math.abs(centsFromTarget) <= (audioEngine.settings.toleranceCents || 12)) {
      setTunedStrings((prev) =>
        prev[activeString.stringNumber] ? prev : { ...prev, [activeString.stringNumber]: true }
      );
    }
  }, [pitchInfo, tunerMode, activeString, a4Reference]);

  const handleTuningChange = (newTuningId: string) => {
    setTuningId(newTuningId);
    audioEngine.settings.instrumentTuning = newTuningId;
    saveStoredSettings(audioEngine.settings);
  };

  const handleA4Change = (newA4: number) => {
    const clamped = Math.max(425, Math.min(455, newA4));
    setA4Reference(clamped);
    audioEngine.settings.a4Reference = clamped;
    saveStoredSettings(audioEngine.settings);
  };

  const handleSelectString = (stringNumber: number) => {
    setTunerMode('instrument');
    setAutoStringDetect(false);
    setLockedStringNumber(stringNumber);
  };

  const targetFreq = activeString
    ? noteToFrequency(activeString.noteName, activeString.octave, a4Reference)
    : null;

  return (
    <div className="w-full flex flex-col items-center">
      {/* Top Configuration Bar */}
      <div className="w-full bg-stone-900/90 border border-stone-800 rounded-2xl p-4 mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div>
            <label className="text-[11px] uppercase font-mono text-stone-400 block mb-1">
              Instrument & Tuning
            </label>
            <select
              value={tuningId}
              onChange={(e) => handleTuningChange(e.target.value)}
              className="bg-stone-800 text-white font-bold px-3 py-1.5 rounded-xl border border-stone-700 text-sm focus:ring-2 focus:ring-emerald-500"
              aria-label="Instrument and tuning"
            >
              {Object.values(GUITAR_TUNINGS).map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-[11px] uppercase font-mono text-stone-400 block mb-1">
              Tuner Mode
            </label>
            <div className="flex rounded-xl bg-stone-800 p-0.5 border border-stone-700 text-xs">
              <button
                type="button"
                onClick={() => setTunerMode('instrument')}
                className={`px-3 py-1.5 rounded-lg font-semibold transition ${
                  tunerMode === 'instrument' ? 'bg-emerald-500 text-black' : 'text-stone-300'
                }`}
              >
                {tuning.strings.length}-String Guided
              </button>
              <button
                type="button"
                onClick={() => setTunerMode('chromatic')}
                className={`px-3 py-1.5 rounded-lg font-semibold transition ${
                  tunerMode === 'chromatic' ? 'bg-emerald-500 text-black' : 'text-stone-300'
                }`}
              >
                Chromatic
              </button>
            </div>
          </div>

          {tunerMode === 'instrument' && (
            <div>
              <label className="text-[11px] uppercase font-mono text-stone-400 block mb-1">
                String Detection
              </label>
              <button
                type="button"
                onClick={() => setAutoStringDetect((prev) => !prev)}
                className={`px-3 py-1.5 rounded-xl text-xs font-mono font-bold flex items-center gap-1.5 border transition ${
                  autoStringDetect
                    ? 'bg-cyan-950/60 text-cyan-300 border-cyan-700'
                    : 'bg-amber-950/60 text-amber-300 border-amber-700'
                }`}
              >
                {autoStringDetect ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                <span>{autoStringDetect ? 'Auto-Detect String' : `Locked: String ${lockedStringNumber}`}</span>
              </button>
            </div>
          )}
        </div>

        {/* A4 Reference Calibration */}
        <div className="flex flex-wrap items-center gap-3">
          <div>
            <label className="text-[11px] uppercase font-mono text-stone-400 block mb-1">
              A4 Reference
            </label>
            <div className="flex items-center gap-1.5 bg-stone-800 p-1 rounded-xl border border-stone-700">
              {[432, 440, 442].map((freq) => (
                <button
                  key={freq}
                  type="button"
                  onClick={() => handleA4Change(freq)}
                  className={`px-2.5 py-1 rounded-lg font-mono text-xs font-bold transition ${
                    a4Reference === freq
                      ? 'bg-emerald-500 text-black'
                      : 'text-stone-300 hover:text-white'
                  }`}
                >
                  {freq}Hz
                </button>
              ))}
              <button
                type="button"
                onClick={() => handleA4Change(a4Reference - 1)}
                className="px-2 py-1 text-stone-300 hover:text-white font-mono text-xs font-bold"
                aria-label="Decrease A4 reference by 1 Hz"
              >
                -
              </button>
              <span className="text-xs font-mono font-bold text-amber-300 min-w-[44px] text-center">
                {a4Reference}
              </span>
              <button
                type="button"
                onClick={() => handleA4Change(a4Reference + 1)}
                className="px-2 py-1 text-stone-300 hover:text-white font-mono text-xs font-bold"
                aria-label="Increase A4 reference by 1 Hz"
              >
                +
              </button>
            </div>
          </div>

          {onOpenCalibration && (
            <div className="self-end">
              <button
                type="button"
                onClick={onOpenCalibration}
                className="px-3 py-2 bg-stone-800 hover:bg-stone-700 text-stone-200 rounded-xl text-xs font-mono font-bold flex items-center gap-1.5 border border-stone-700 transition"
              >
                <Sliders className="w-3.5 h-3.5 text-emerald-400" />
                <span>Mic Calibration</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Mic Permission Warning */}
      {micStatus === 'denied' && (
        <div className="w-full mb-6 p-4 bg-rose-950/60 border border-rose-800 rounded-2xl flex items-center gap-3 text-rose-300">
          <AlertCircle className="w-6 h-6 shrink-0" />
          <div className="text-sm">
            <span className="font-bold">Microphone access was denied: </span>
            {audioEngine.micErrorMessage || 'Please allow microphone permissions in your browser address bar.'}
          </div>
        </div>
      )}

      {/* Main Precision Tuner Gauge */}
      <div className="w-full max-w-3xl">
        <TunerMeter
          pitchInfo={effectivePitchInfo}
          targetNote={activeString?.noteName}
          targetOctave={activeString?.octave}
          toleranceCents={audioEngine.settings.toleranceCents}
        />
      </div>

      {/* Live Frequency & Target Readout */}
      <div className="w-full max-w-3xl grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 my-4">
        <div className="bg-stone-900/80 border border-stone-800 rounded-2xl p-3.5 sm:p-4 text-center">
          <div className="text-[11px] font-mono uppercase text-stone-400">Detected Pitch</div>
          <div className="text-xl sm:text-2xl font-black text-white font-mono mt-1">
            {pitchInfo ? `${pitchInfo.frequency.toFixed(1)} Hz` : '--- Hz'}
          </div>
        </div>
        <div className="bg-stone-900/80 border border-stone-800 rounded-2xl p-3.5 sm:p-4 text-center">
          <div className="text-[11px] font-mono uppercase text-stone-400">
            {tunerMode === 'instrument' && activeString ? `String ${activeString.stringNumber} Target` : 'Mode'}
          </div>
          <div className="text-xl sm:text-2xl font-black text-emerald-400 font-mono mt-1">
            {tunerMode === 'instrument' && activeString && targetFreq
              ? `${activeString.noteName}${activeString.octave} (${targetFreq.toFixed(1)} Hz)`
              : 'Chromatic'}
          </div>
        </div>
        <div className="bg-stone-900/80 border border-stone-800 rounded-2xl p-3.5 sm:p-4 text-center">
          <div className="text-[11px] font-mono uppercase text-stone-400">Tuned Strings</div>
          <div className="text-xl sm:text-2xl font-black text-amber-400 font-mono mt-1">
            {Object.keys(tunedStrings).length} / {tuning.strings.length}
          </div>
        </div>
      </div>

      {/* Interactive Tuning Pegs / String Selector */}
      <div className="w-full max-w-3xl bg-stone-900/90 border border-stone-800 rounded-3xl p-6 mt-2 shadow-2xl">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Mic className="w-4 h-4 text-emerald-400" />
            <span className="text-xs font-mono uppercase tracking-wider text-stone-300 font-bold">
              {tuning.name} — Click a string to lock & tune, or play to auto-detect
            </span>
          </div>
          {Object.keys(tunedStrings).length > 0 && (
            <button
              type="button"
              onClick={() => setTunedStrings({})}
              className="text-xs font-mono text-stone-400 hover:text-white underline"
            >
              Reset checks
            </button>
          )}
        </div>

        <div className={`grid gap-3 ${tuning.strings.length <= 4 ? 'grid-cols-2 sm:grid-cols-4' : 'grid-cols-2 sm:grid-cols-3 md:grid-cols-6'}`}>
          {[...tuning.strings].reverse().map((s) => {
            const isSelected = tunerMode === 'instrument' && activeString?.stringNumber === s.stringNumber;
            const isTuned = !!tunedStrings[s.stringNumber];
            const freq = noteToFrequency(s.noteName, s.octave, a4Reference).toFixed(1);

            return (
              <div
                key={s.stringNumber}
                className={`relative rounded-2xl border-2 p-4 transition flex flex-col items-center justify-between gap-2 ${
                  isSelected
                    ? 'bg-emerald-950/40 border-emerald-500 shadow-lg shadow-emerald-950/40'
                    : isTuned
                    ? 'bg-stone-900 border-emerald-700/60'
                    : 'bg-stone-950/70 border-stone-800 hover:border-stone-600'
                }`}
              >
                {isTuned && (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 absolute top-2.5 right-2.5" />
                )}

                <button
                  type="button"
                  onClick={() => handleSelectString(s.stringNumber)}
                  className="w-full flex flex-col items-center text-center"
                >
                  <span className="text-[11px] font-mono uppercase text-stone-400">
                    String {s.stringNumber}
                  </span>
                  <span className="text-3xl font-black text-white mt-0.5">
                    {s.noteName}
                    <span className="text-base font-mono text-amber-400">{s.octave}</span>
                  </span>
                  <span className="text-[11px] font-mono text-stone-400 mt-0.5">{freq} Hz</span>
                </button>

                <button
                  type="button"
                  onClick={() => audioEngine.playReferenceNote(s.noteName, s.octave, 1.8)}
                  className="w-full mt-1 py-1.5 px-2 bg-stone-800 hover:bg-stone-700 text-cyan-300 rounded-xl text-xs font-mono font-bold flex items-center justify-center gap-1.5 border border-stone-700 transition"
                  title={`Play ${s.noteName}${s.octave} reference tone`}
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  <span>Tone</span>
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
