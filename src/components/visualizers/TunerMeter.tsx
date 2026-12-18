import React from 'react';
import { type PitchInfo } from '../../utils/musicTheory.ts';

export interface TunerMeterProps {
  pitchInfo: PitchInfo | null;
  targetNote?: string;
  targetOctave?: number;
  targetMidi?: number;
  toleranceCents?: number;
  showCalibration?: boolean;
  onCalibrateComplete?: () => void;
}

export const TunerMeter: React.FC<TunerMeterProps> = ({
  pitchInfo,
  targetNote,
  targetOctave,
  toleranceCents = 15,
}) => {
  const cents = pitchInfo?.cents ?? 0;
  const isDetected = !!pitchInfo;
  const isInTune = isDetected && Math.abs(cents) <= toleranceCents;
  const isFlat = isDetected && cents < -toleranceCents;
  const isSharp = isDetected && cents > toleranceCents;

  // Needle position clamp (-50 to +50 cents mapped to percentage 0% to 100%)
  const clampedCents = Math.max(-50, Math.min(50, cents));
  const needlePercent = ((clampedCents + 50) / 100) * 100;

  return (
    <div className="w-full flex flex-col items-center justify-center bg-stone-950/95 border border-stone-800 rounded-3xl p-8 shadow-2xl">
      {/* Giant Detected Note & Octave - fixed height and layout to eliminate jitter */}
      <div
        className="flex flex-col items-center justify-center my-2 h-44 min-h-[176px] max-h-[176px] w-full select-none overflow-hidden"
        style={{ contain: 'layout paint style' }}
      >
        <div className="relative flex items-center justify-center h-28 w-80 max-w-full">
          <div className="flex items-baseline justify-center leading-none">
            <span
              className={`inline-block text-center tabular-nums text-8xl md:text-9xl font-black tracking-tight leading-none transition-colors duration-100 ${
                !isDetected
                  ? 'text-stone-700'
                  : isInTune
                  ? 'text-emerald-400 drop-shadow-[0_0_35px_rgba(16,185,129,0.7)]'
                  : isFlat
                  ? 'text-cyan-400'
                  : 'text-amber-400'
              }`}
            >
              {pitchInfo ? pitchInfo.noteName : targetNote || '—'}
            </span>
            <span className="w-10 ml-2 text-left text-3xl md:text-4xl font-mono font-bold text-stone-500 leading-none select-none inline-block">
              {pitchInfo ? pitchInfo.octave : targetOctave ? `${targetOctave}` : '\u00A0'}
            </span>
          </div>
        </div>

        {/* Status Text - fixed height pill in all states to completely eliminate vertical layout shifts */}
        <div className="mt-2 text-center h-10 min-h-[40px] max-h-[40px] w-full flex items-center justify-center">
          <div
            className={`h-9 px-5 rounded-full border text-sm font-mono font-bold tracking-wider uppercase flex items-center justify-center whitespace-nowrap transition-colors duration-150 ${
              !isDetected
                ? 'bg-stone-900/60 border-stone-800 text-stone-500'
                : isInTune
                ? 'bg-emerald-950/60 border-emerald-500/50 text-emerald-300 font-black'
                : isFlat
                ? 'bg-cyan-950/60 border-cyan-500/50 text-cyan-300 font-black'
                : 'bg-amber-950/60 border-amber-500/50 text-amber-300 font-black'
            }`}
          >
            {!isDetected
              ? 'Pluck note to tune'
              : isInTune
              ? '✓ IN TUNE'
              : isFlat
              ? `▼ ${Math.abs(cents)}¢ FLAT — TUNE UP`
              : `▲ +${cents}¢ SHARP — TUNE DOWN`}
          </div>
        </div>
      </div>

      {/* Cents Scale Meter Arc / Bar */}
      <div className="w-full max-w-xl mt-6 px-4">
        {/* Tick labels */}
        <div className="flex justify-between text-xs font-mono font-semibold text-stone-500 mb-2">
          <span>-50¢</span>
          <span>-25¢</span>
          <span className="text-emerald-400 font-bold">0¢ (IN TUNE)</span>
          <span>+25¢</span>
          <span>+50¢</span>
        </div>

        {/* Scale Meter Track */}
        <div className="relative w-full h-8 bg-stone-900 rounded-2xl border border-stone-800 overflow-hidden shadow-inner">
          {/* In-tune sweet spot center highlight */}
          <div
            className="absolute top-0 bottom-0 bg-emerald-500/20 border-x border-emerald-500/40"
            style={{
              left: `${50 - (toleranceCents / 100) * 100}%`,
              width: `${(toleranceCents * 2 / 100) * 100}%`,
            }}
          />

          {/* Center Zero Line */}
          <div className="absolute top-0 bottom-0 left-1/2 w-0.5 bg-emerald-400 -translate-x-1/2 z-10" />

          {/* Moving Needle */}
          {isDetected && (
            <div
              className={`absolute top-0 bottom-0 w-2.5 rounded-full -translate-x-1/2 z-20 transition-all duration-75 shadow-lg ${
                isInTune
                  ? 'bg-emerald-400 shadow-[0_0_14px_#34d399]'
                  : isFlat
                  ? 'bg-cyan-400 shadow-[0_0_12px_#38bdf8]'
                  : 'bg-amber-400 shadow-[0_0_12px_#fbbf24]'
              }`}
              style={{ left: `${needlePercent}%` }}
            />
          )}
        </div>

        {/* Frequency Readouts */}
        <div className="flex items-center justify-between mt-3 text-xs font-mono text-stone-400">
          <div>
            <span>Detected: </span>
            <span className="text-white font-bold">
              {pitchInfo ? `${pitchInfo.frequency.toFixed(1)} Hz` : '—'}
            </span>
          </div>
          <div>
            <span>Reference: </span>
            <span className="text-stone-300 font-bold">A4 = 440 Hz</span>
          </div>
        </div>
      </div>
    </div>
  );
};
