import React, { useEffect, useRef } from 'react';
import { type StrummingPattern } from '../../utils/musicTheory.ts';
import { type RhythmEvaluation } from '../../utils/scoring.ts';
import {
  getRhythmPlayheadLayout,
  computeRhythmCursorPx,
  computePlayheadAutoScrollLeft,
  computeSmoothedScrollLeft,
} from '../../utils/rhythmTiming.ts';
import { ArrowDown, ArrowUp, Minus, Play, Pause } from 'lucide-react';

export interface RhythmTimelineVisualizerProps {
  pattern: StrummingPattern;
  currentStepIndex: number;
  measureProgress: number; // 0.0 to 1.0 (synchronized with current measure)
  currentBeat: number; // 1, 2, 3, 4
  recentEvaluation?: RhythmEvaluation | null;
  isPlaying: boolean;
  isPreviewing?: boolean;
  strumAudioEnabled?: boolean;
  onTogglePlay?: () => void;
}

export const RhythmTimelineVisualizer: React.FC<RhythmTimelineVisualizerProps> = ({
  pattern,
  currentStepIndex,
  measureProgress,
  currentBeat,
  recentEvaluation,
  isPlaying,
  isPreviewing = false,
  strumAudioEnabled = false,
  onTogglePlay,
}) => {
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);

  const stepCount = Math.max(1, pattern.events.length);
  const playhead = getRhythmPlayheadLayout(measureProgress, stepCount, 8);
  const isActivePlayback = isPlaying || isPreviewing;

  const nextStepIndex = (currentStepIndex + 1) % stepCount;
  const activeEvent = pattern.events[currentStepIndex];
  const nextEvent = pattern.events[nextStepIndex];

  const formatStrokeLabel = (evt: typeof activeEvent) => {
    if (!evt) return '—';
    const countLabel = evt.subdivision !== String(evt.beat) ? `${evt.beat}${evt.subdivision}` : `${evt.beat}`;
    const strokeText = evt.stroke === 'down' ? 'DOWN ↓' : evt.stroke === 'up' ? 'UP ↑' : 'REST —';
    return `${countLabel} · ${strokeText}`;
  };

  // Auto-scroll horizontally on phone screens so the moving timing bar & next stroke stay visible
  useEffect(() => {
    const container = scrollContainerRef.current;
    const track = trackRef.current;
    if (!container || !track) return;

    if (!isActivePlayback) {
      if (container.scrollLeft > 0) {
        container.scrollTo({ left: 0, behavior: 'smooth' });
      }
      return;
    }

    const viewportWidth = container.clientWidth;
    const contentWidth = track.scrollWidth || container.scrollWidth;
    if (contentWidth <= viewportWidth + 1) return;

    const cursorPx = computeRhythmCursorPx(measureProgress, stepCount, contentWidth, 8);
    const nextTargetPx =
      currentStepIndex < stepCount - 1
        ? computeRhythmCursorPx((currentStepIndex + 1.5) / stepCount, stepCount, contentWidth, 8)
        : undefined;

    const targetScrollLeft = computePlayheadAutoScrollLeft({
      cursorPx,
      nextTargetPx,
      viewportWidth,
      contentWidth,
      anchorRatio: 0.28,
    });

    const nextScroll = computeSmoothedScrollLeft(container.scrollLeft, targetScrollLeft);
    if (Math.abs(nextScroll - container.scrollLeft) > 0.5) {
      container.scrollLeft = nextScroll;
    }
  }, [isActivePlayback, measureProgress, currentStepIndex, stepCount]);

  return (
    <div className="w-full flex flex-col items-center bg-stone-950/90 border border-stone-800 rounded-3xl p-4 sm:p-6 shadow-2xl">
      {/* Top Rhythm Info */}
      <div className="w-full flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-stone-800/80 text-sm font-mono text-stone-400">
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-cyan-400 font-bold uppercase text-base">{pattern.name}</span>
          <span className="px-2.5 py-0.5 bg-stone-800 text-stone-300 rounded-md font-semibold">
            {pattern.timeSignature}
          </span>
        </div>
        <div className="flex items-center gap-2.5">
          {onTogglePlay && (
            <button
              type="button"
              onClick={onTogglePlay}
              className={`min-h-[38px] px-3 py-1.5 rounded-xl font-black text-xs flex items-center gap-1.5 border transition active:scale-95 ${
                isPlaying
                  ? 'bg-amber-500 hover:bg-amber-400 text-black border-amber-300'
                  : 'bg-emerald-500 hover:bg-emerald-400 text-black border-emerald-300'
              }`}
              aria-label={isPlaying ? 'Pause strumming' : 'Start strumming'}
            >
              {isPlaying ? <Pause className="w-3.5 h-3.5 fill-current" /> : <Play className="w-3.5 h-3.5 fill-current" />}
              <span>{isPlaying ? 'Pause' : 'Play'}</span>
            </button>
          )}
          <div className="flex items-center gap-2 bg-stone-900 border border-stone-800 px-2.5 py-1 rounded-xl">
            <span className="text-xs uppercase tracking-wider">Beat:</span>
            <span className="text-lg font-black text-amber-400">{currentBeat}</span>
          </div>
        </div>
      </div>

      {/* Always-Visible Compact Timing Progress & Next Stroke Bar */}
      <div
        data-testid="rhythm-timing-strip"
        className="w-full mt-3 bg-stone-900/90 border border-stone-800 rounded-2xl px-3.5 py-2.5 flex flex-col gap-2"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
          <div className="flex items-center gap-2">
            <span className="px-1.5 py-0.5 rounded bg-amber-400 text-black font-black text-[10px] uppercase">
              {isActivePlayback ? 'Now' : 'Beat 1'}
            </span>
            <span className="text-white font-bold">{formatStrokeLabel(activeEvent)}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="px-1.5 py-0.5 rounded bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 font-black text-[10px] uppercase">
              Next
            </span>
            <span className="text-cyan-200 font-bold">{formatStrokeLabel(nextEvent)}</span>
          </div>
        </div>
        <div className="relative w-full h-2.5 bg-stone-950 rounded-full border border-stone-800 overflow-hidden">
          {[25, 50, 75].map((pct) => (
            <div
              key={`r-tick-${pct}`}
              className="absolute top-0 bottom-0 w-px bg-stone-700 z-10"
              style={{ left: `${pct}%` }}
            />
          ))}
          <div
            className={`h-full transition-none rounded-full ${
              isActivePlayback ? 'bg-gradient-to-r from-amber-500 to-amber-300' : 'bg-stone-700'
            }`}
            style={{ width: `${Math.max(isActivePlayback ? 4 : 0, Math.min(100, measureProgress * 100)).toFixed(1)}%` }}
          />
        </div>
      </div>

      {/* Main Giant Rhythm Track (with Horizontal Auto-Scroll) */}
      <div
        ref={scrollContainerRef}
        data-testid="rhythm-track-scroll"
        className="w-full mt-5 overflow-x-auto pb-2"
      >
        <div ref={trackRef} className="relative w-full min-w-[540px] py-6">
          {/* Moving Playhead Laser Bar (centered on active note at exact Web Audio timestamp) */}
          {isActivePlayback && (
            <div
              data-playhead="true"
              className="absolute top-0 bottom-0 w-1.5 -translate-x-1/2 bg-amber-400 shadow-[0_0_16px_#f59e0b] z-20 pointer-events-none"
              style={{ left: playhead.cssLeft }}
            >
              <div className="w-4 h-4 bg-amber-400 rounded-full -ml-[5px] -mt-1 shadow-[0_0_8px_#f59e0b]" />
            </div>
          )}

          {/* Timeline Grid Line */}
          <div className="w-full h-1 bg-stone-800 absolute top-1/2 -translate-y-1/2 z-0" />

          {/* Strum Event Blocks */}
          <div
            className="relative w-full grid gap-2 z-10"
            style={{ gridTemplateColumns: `repeat(${stepCount}, minmax(0, 1fr))` }}
          >
            {pattern.events.map((evt, idx) => {
              const isCurrent = isActivePlayback && idx === currentStepIndex;
              const isUpcoming = isActivePlayback && idx === nextStepIndex;

              let strokeColor = 'text-stone-500 bg-stone-900 border-stone-800';
              if (evt.stroke === 'down') {
                strokeColor = 'text-cyan-300 bg-cyan-950/40 border-cyan-700/60';
              } else if (evt.stroke === 'up') {
                strokeColor = 'text-indigo-300 bg-indigo-950/40 border-indigo-700/60';
              } else if (evt.stroke === 'rest') {
                strokeColor = 'text-stone-600 bg-stone-900/60 border-stone-800';
              }

              if (isCurrent) {
                strokeColor =
                  'text-black bg-amber-400 border-amber-300 shadow-[0_0_24px_rgba(245,158,11,0.5)] scale-105 z-30';
              } else if (isUpcoming) {
                strokeColor = `${strokeColor} ring-2 ring-amber-400/50`;
              }

              return (
                <div
                  key={`strum-step-${idx}`}
                  data-step={idx}
                  data-active={isCurrent ? 'true' : 'false'}
                  className={`flex flex-col items-center justify-center p-3 rounded-2xl border-2 transition-colors duration-100 ${strokeColor}`}
                >
                  {/* Subdivision Count (1, &, 2, &) */}
                  <span
                    className={`text-xs font-mono font-bold uppercase mb-1 ${
                      isCurrent ? 'text-stone-900' : evt.isAccented ? 'text-amber-400' : 'text-stone-400'
                    }`}
                  >
                    {evt.beat} {evt.subdivision !== String(evt.beat) ? evt.subdivision : ''}
                  </span>

                  {/* Big Stroke Icon */}
                  <div className="my-1">
                    {evt.stroke === 'down' && <ArrowDown className="w-8 h-8 stroke-[3]" />}
                    {evt.stroke === 'up' && <ArrowUp className="w-8 h-8 stroke-[3]" />}
                    {evt.stroke === 'rest' && <Minus className="w-8 h-8 stroke-[3] text-stone-600" />}
                  </div>

                  {/* Stroke Direction Label */}
                  <span
                    className={`text-[11px] font-mono uppercase font-black tracking-wider ${
                      isCurrent ? 'text-stone-950' : 'text-stone-400'
                    }`}
                  >
                    {evt.stroke === 'down' ? 'DOWN' : evt.stroke === 'up' ? 'UP' : 'REST'}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Real-time Feedback Banner */}
      <div className="w-full mt-4 flex items-center justify-center min-h-[48px]">
        {recentEvaluation && !strumAudioEnabled && !isPreviewing ? (
          <div
            className={`px-6 py-2 rounded-xl text-lg font-black tracking-wide flex items-center gap-3 animate-bounce shadow-lg ${
              recentEvaluation.status === 'on_beat'
                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500'
                : recentEvaluation.status === 'early'
                ? 'bg-amber-500/20 text-amber-300 border border-amber-500'
                : 'bg-rose-500/20 text-rose-300 border border-rose-500'
            }`}
          >
            <span>{recentEvaluation.message}</span>
          </div>
        ) : (
          <span className="text-sm font-mono text-stone-400 text-center">
            {isPreviewing
              ? 'Playing 1-bar preview — listen to the accent and feel before strumming along'
              : isPlaying
              ? strumAudioEnabled
                ? 'Play-along strum audio ON — listen and strum along (turn Strum Audio OFF for solo mic grading)'
                : 'Listening for guitar strum onsets...'
              : 'Press Start or Space to play along, or click Hear 1 Bar to preview the pattern'}
          </span>
        )}
      </div>
    </div>
  );
};
