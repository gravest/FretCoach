import React, { useEffect, useRef } from 'react';
import {
  resolveTravisHit,
  type PickingFinger,
  type TravisChordShape,
  type TravisPattern,
  type TravisStep,
} from '../../utils/musicTheory.ts';
import { type RhythmEvaluation } from '../../utils/scoring.ts';
import { audioEngine } from '../../utils/audioEngine.ts';
import {
  computeTravisCursorFraction,
  computeTravisCursorPx,
  computePlayheadAutoScrollLeft,
  computeSmoothedScrollLeft,
} from '../../utils/rhythmTiming.ts';
import { Play, Pause } from 'lucide-react';

export interface TravisTabVisualizerProps {
  pattern: TravisPattern;
  chord: TravisChordShape;
  nextChord?: TravisChordShape | null;
  currentStepIndex: number;
  measureProgress: number;
  currentBeat: number;
  isPlaying: boolean;
  demoMode: 'full' | 'bass_only' | 'treble_only' | 'off';
  recentEvaluation?: RhythmEvaluation | null;
  barWithinChord?: number;
  barsPerChord?: number;
  isChangingSoon?: boolean;
  onTogglePlay?: () => void;
}

const STRING_ROWS = [
  { stringNumber: 1, label: 'e', roleHint: 'A' },
  { stringNumber: 2, label: 'B', roleHint: 'M' },
  { stringNumber: 3, label: 'G', roleHint: 'I' },
  { stringNumber: 4, label: 'D', roleHint: 'P' },
  { stringNumber: 5, label: 'A', roleHint: 'P' },
  { stringNumber: 6, label: 'E', roleHint: 'P' },
] as const;

const STRING_LABEL_BY_NUMBER: Record<number, string> = {
  1: 'e',
  2: 'B',
  3: 'G',
  4: 'D',
  5: 'A',
  6: 'E',
};

function getFingerBadgeStyles(finger: PickingFinger, isCurrent: boolean): string {
  if (isCurrent) {
    return 'bg-white text-black border-white shadow-[0_0_16px_rgba(255,255,255,0.8)] scale-110';
  }
  switch (finger) {
    case 'P':
      return 'bg-amber-500 text-black border-amber-300';
    case 'I':
      return 'bg-cyan-400 text-black border-cyan-200';
    case 'M':
      return 'bg-emerald-400 text-black border-emerald-200';
    case 'A':
      return 'bg-purple-400 text-black border-purple-200';
  }
}

function formatStepSummary(step: TravisStep | undefined, chord: TravisChordShape): string {
  if (!step || step.hits.length === 0) return 'Ring (Hold)';
  return step.hits
    .map((hit) => {
      const resolved = resolveTravisHit(chord, hit.role);
      const strLabel = STRING_LABEL_BY_NUMBER[resolved.stringNumber] || `S${resolved.stringNumber}`;
      return `${hit.finger}:${strLabel}(${resolved.fret})`;
    })
    .join(' + ');
}

export const TravisTabVisualizer: React.FC<TravisTabVisualizerProps> = ({
  pattern,
  chord,
  nextChord,
  currentStepIndex,
  measureProgress,
  currentBeat,
  isPlaying,
  demoMode,
  recentEvaluation,
  barWithinChord = 1,
  barsPerChord = 1,
  isChangingSoon = false,
  onTogglePlay,
}) => {
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);

  const nextStepIndex = (currentStepIndex + 1) % pattern.steps.length;
  const activeStep = pattern.steps[currentStepIndex];
  const nextStep = pattern.steps[nextStepIndex];
  const nextStepChord = nextStepIndex === 0 && isChangingSoon && nextChord ? nextChord : chord;

  const currentSummary = formatStepSummary(activeStep, chord);
  const nextSummary = formatStepSummary(nextStep, nextStepChord);
  const cursorFraction = computeTravisCursorFraction(measureProgress);

  // Auto-scroll the horizontal TAB track on narrow viewports so the cursor and next note never go offscreen
  useEffect(() => {
    const container = scrollContainerRef.current;
    const track = trackRef.current;
    if (!container || !track) return;

    if (!isPlaying) {
      if (container.scrollLeft > 0) {
        container.scrollTo({ left: 0, behavior: 'smooth' });
      }
      return;
    }

    const viewportWidth = container.clientWidth;
    const contentWidth = track.scrollWidth || container.scrollWidth;
    if (contentWidth <= viewportWidth + 1) return;

    const cursorPx = computeTravisCursorPx(measureProgress, contentWidth);
    const nextTargetPx =
      currentStepIndex < pattern.steps.length - 1
        ? computeTravisCursorPx((currentStepIndex + 1) / pattern.steps.length, contentWidth)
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
  }, [isPlaying, measureProgress, currentStepIndex, pattern.steps.length]);

  return (
    <div className="w-full flex flex-col bg-stone-950/90 border border-stone-800 rounded-3xl p-4 sm:p-5 md:p-6 shadow-2xl">
      {/* Top Info Header */}
      <div className="w-full flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-stone-800/80">
        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <span className="px-2.5 py-1 rounded-lg bg-amber-500/20 text-amber-300 border border-amber-500/40 font-mono text-xs font-bold uppercase">
            {pattern.levelLabel}
          </span>
          <span className="text-white font-black text-base sm:text-lg md:text-xl tracking-tight">
            {pattern.name}
          </span>
          <span className="text-xs font-mono px-2.5 py-1 rounded-lg bg-stone-900 border border-stone-800 text-cyan-300 font-bold">
            Chord: {chord.name}
            {barsPerChord > 1 ? ` (Bar ${barWithinChord}/${barsPerChord})` : ''}
            {nextChord ? ` → Next: ${nextChord.id}` : ''}
          </span>
          {isChangingSoon && nextChord && (
            <span className="text-xs font-mono px-2.5 py-1 rounded-lg bg-amber-500/20 border border-amber-400 text-amber-300 font-black animate-pulse">
              PREPARE → {nextChord.id}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2.5 text-xs font-mono text-stone-400">
          {onTogglePlay && (
            <button
              type="button"
              onClick={onTogglePlay}
              className={`min-h-[38px] px-3 py-1.5 rounded-xl font-black text-xs flex items-center gap-1.5 border transition active:scale-95 ${
                isPlaying
                  ? 'bg-amber-500 hover:bg-amber-400 text-black border-amber-300'
                  : 'bg-emerald-500 hover:bg-emerald-400 text-black border-emerald-300'
              }`}
              aria-label={isPlaying ? 'Pause live picking' : 'Start live picking'}
            >
              {isPlaying ? <Pause className="w-3.5 h-3.5 fill-current" /> : <Play className="w-3.5 h-3.5 fill-current" />}
              <span>{isPlaying ? 'Pause' : 'Play'}</span>
            </button>
          )}
          <div className="flex items-center gap-1.5 bg-stone-900 border border-stone-800 px-2.5 py-1 rounded-xl">
            <span className="uppercase tracking-wider">Beat:</span>
            <span className="text-lg font-black text-amber-400">{currentBeat}</span>
          </div>
        </div>
      </div>

      {/* Always-Visible Compact Timing Bar + Now / Next Note Readout (never scrolls off horizontally) */}
      <div
        data-testid="travis-timing-strip"
        className="w-full mt-3 bg-stone-900/90 border border-stone-800 rounded-2xl px-3.5 py-2.5 flex flex-col gap-2"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
          <div className="flex items-center gap-2 min-w-0">
            <span className="px-1.5 py-0.5 rounded bg-amber-400 text-black font-black text-[10px] uppercase shrink-0">
              {isPlaying ? `Now · ${activeStep?.subdivision === '&' ? `${activeStep.beat}&` : activeStep?.beat}` : 'Step 1'}
            </span>
            <span className="text-white font-bold truncate">{currentSummary}</span>
          </div>

          <div className="flex items-center gap-2 min-w-0">
            <span className="px-1.5 py-0.5 rounded bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 font-black text-[10px] uppercase shrink-0">
              Next · {nextStep?.subdivision === '&' ? `${nextStep.beat}&` : nextStep?.beat}
            </span>
            <span className="text-cyan-200 font-bold truncate">
              {nextSummary}
              {nextStepIndex === 0 && isChangingSoon && nextChord ? ` (${nextChord.id})` : ''}
            </span>
          </div>
        </div>

        {/* Full-Bar Timing Position Meter */}
        <div className="relative w-full h-2.5 bg-stone-950 rounded-full border border-stone-800 overflow-hidden">
          {/* 4 Quarter-Beat Tick Markers */}
          {[25, 50, 75].map((pct) => (
            <div
              key={`tick-${pct}`}
              className="absolute top-0 bottom-0 w-px bg-stone-700 z-10"
              style={{ left: `${pct}%` }}
            />
          ))}
          <div
            className={`h-full transition-none rounded-full ${
              isPlaying ? 'bg-gradient-to-r from-amber-500 to-amber-300' : 'bg-stone-700'
            }`}
            style={{ width: `${Math.max(isPlaying ? 4 : 0, Math.min(100, measureProgress * 100)).toFixed(1)}%` }}
          />
        </div>
      </div>

      {/* Interactive 6-String Tablature + Fingerpicking Grid (with Horizontal Auto-Scroll) */}
      <div
        ref={scrollContainerRef}
        data-testid="travis-tab-scroll"
        className="relative w-full mt-4 overflow-x-auto pb-2"
      >
        <div ref={trackRef} className="min-w-[640px] relative">
          {/* Moving Playhead Laser (aligned to exact center of each step column) */}
          {isPlaying && (
            <div
              data-travis-playhead="true"
              className="absolute top-8 bottom-8 w-1 -translate-x-1/2 bg-amber-400/90 shadow-[0_0_16px_#f59e0b] z-20 pointer-events-none"
              style={{
                left: `calc(57px + (100% - 66px) * ${cursorFraction.toFixed(4)})`,
              }}
            />
          )}

          {/* Subdivision Header Row */}
          <div className="grid grid-cols-[48px_repeat(8,minmax(0,1fr))] items-center mb-2 px-2 border border-transparent">
            <div className="text-[11px] font-mono uppercase text-stone-500 font-bold pl-1">
              TAB
            </div>
            {pattern.steps.map((step, idx) => {
              const isCurrent = isPlaying && idx === currentStepIndex;
              const isUpcoming = isPlaying && idx === nextStepIndex;
              const hasSyncopation = step.hits.some((h) => h.isSyncopated);
              const isPinch = step.hits.length > 1;
              return (
                <div
                  key={`head-${idx}`}
                  data-step-header={idx}
                  data-upcoming={isUpcoming ? 'true' : 'false'}
                  className={`flex flex-col items-center justify-center py-1 rounded-xl transition ${
                    isCurrent
                      ? 'bg-amber-500/20 ring-1 ring-amber-400/60'
                      : isUpcoming
                      ? 'bg-cyan-500/15 ring-1 ring-cyan-400/50'
                      : ''
                  }`}
                >
                  <div className="flex items-center gap-1">
                    <span
                      className={`text-sm font-mono font-black ${
                        isCurrent
                          ? 'text-amber-300'
                          : isUpcoming
                          ? 'text-cyan-300'
                          : step.subdivision === '&'
                          ? hasSyncopation
                            ? 'text-purple-300'
                            : 'text-stone-400'
                          : 'text-white'
                      }`}
                    >
                      {step.subdivision === '&' ? '&' : step.beat}
                    </span>
                    {hasSyncopation && (
                      <span
                        className="text-[9px] font-mono font-black px-1 py-0.2 rounded bg-purple-500/25 text-purple-300 border border-purple-500/40"
                        title="Syncopated off-beat accent"
                      >
                        SYNC
                      </span>
                    )}
                    {isPinch && !hasSyncopation && (
                      <span
                        className="text-[9px] font-mono font-bold px-1 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
                        title="Pinch bass + treble together"
                      >
                        PINCH
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* 6 Guitar String Rows */}
          <div className="relative flex flex-col gap-2.5 py-2 bg-stone-900/60 rounded-2xl border border-stone-800/80 px-2">
            {STRING_ROWS.map((row) => (
              <div
                key={`tab-row-${row.stringNumber}`}
                className="grid grid-cols-[48px_repeat(8,minmax(0,1fr))] items-center relative h-10"
              >
                {/* String Label */}
                <div className="flex items-center gap-1.5 pl-1 z-10">
                  <span className="w-5 text-center font-mono font-black text-sm text-stone-300">
                    {row.label}
                  </span>
                  <span className="text-[10px] font-mono text-stone-500">
                    ({row.stringNumber})
                  </span>
                </div>

                {/* Horizontal String Wire */}
                <div
                  className="absolute left-12 right-2 top-1/2 -translate-y-1/2 bg-stone-700/80 z-0"
                  style={{ height: row.stringNumber >= 4 ? '2px' : '1px' }}
                />

                {/* 8 Step Cells */}
                {pattern.steps.map((step, stepIdx) => {
                  const isCurrent = isPlaying && stepIdx === currentStepIndex;
                  const isUpcoming = isPlaying && stepIdx === nextStepIndex;
                  const matchingHit = step.hits.find((hit) => {
                    const resolved = resolveTravisHit(chord, hit.role);
                    return resolved.stringNumber === row.stringNumber;
                  });

                  if (!matchingHit) {
                    return (
                      <div
                        key={`cell-${row.stringNumber}-${stepIdx}`}
                        className="flex items-center justify-center z-10"
                      >
                        {isCurrent && (
                          <span className="w-1.5 h-1.5 rounded-full bg-amber-400/50" />
                        )}
                      </div>
                    );
                  }

                  const resolved = resolveTravisHit(chord, matchingHit.role);
                  const isMutedByDemo =
                    (demoMode === 'bass_only' && matchingHit.finger !== 'P') ||
                    (demoMode === 'treble_only' && matchingHit.finger === 'P');

                  return (
                    <div
                      key={`cell-${row.stringNumber}-${stepIdx}`}
                      className="flex items-center justify-center z-10 relative"
                    >
                      <button
                        type="button"
                        onClick={() =>
                          audioEngine.playReferenceNote(resolved.noteName, resolved.octave, 1.0)
                        }
                        title={`String ${resolved.stringNumber} Fret ${resolved.fret} (${resolved.scientificName}) • Finger ${matchingHit.finger}`}
                        className={`w-9 h-9 rounded-xl border-2 font-mono font-black text-sm flex flex-col items-center justify-center leading-none transition-all cursor-pointer hover:scale-110 ${getFingerBadgeStyles(
                          matchingHit.finger,
                          isCurrent
                        )} ${isMutedByDemo ? 'opacity-35' : ''} ${
                          matchingHit.isSyncopated
                            ? 'ring-2 ring-purple-400 ring-offset-2 ring-offset-stone-950'
                            : isUpcoming
                            ? 'ring-2 ring-cyan-400 ring-offset-1 ring-offset-stone-950'
                            : ''
                        }`}
                      >
                        <span>{resolved.fret}</span>
                      </button>
                    </div>
                  );
                })}
              </div>
            ))}
          </div>

          {/* Right-Hand Finger Assignment Row */}
          <div className="grid grid-cols-[48px_repeat(8,minmax(0,1fr))] items-center mt-3 px-2 border border-transparent">
            <div className="text-[11px] font-mono uppercase text-stone-400 font-bold pl-1">
              HAND
            </div>
            {pattern.steps.map((step, idx) => {
              const isCurrent = isPlaying && idx === currentStepIndex;
              const isUpcoming = isPlaying && idx === nextStepIndex;
              const label =
                step.hits.length === 0
                  ? '—'
                  : step.hits.map((h) => h.finger).join('+');
              const isPinch = step.hits.length > 1;
              const isSyncopated = step.hits.some((h) => h.isSyncopated);

              return (
                <div
                  key={`hand-${idx}`}
                  className={`flex flex-col items-center justify-center py-1.5 mx-0.5 rounded-xl border text-xs font-mono font-black transition ${
                    isCurrent
                      ? 'bg-amber-400 text-black border-amber-300 shadow-lg'
                      : isUpcoming
                      ? 'bg-cyan-950/60 text-cyan-200 border-cyan-400/70 ring-1 ring-cyan-400/40'
                      : step.hits.length === 0
                      ? 'bg-stone-900/50 text-stone-600 border-stone-800/60'
                      : isSyncopated
                      ? 'bg-purple-950/60 text-purple-200 border-purple-700/70'
                      : isPinch
                      ? 'bg-emerald-950/50 text-emerald-300 border-emerald-700/60'
                      : 'bg-stone-900 text-stone-200 border-stone-800'
                  }`}
                >
                  <span>{label}</span>
                  <span className="text-[9px] font-normal opacity-75">
                    {isUpcoming
                      ? 'next'
                      : step.hits.length === 0
                      ? 'ring'
                      : isPinch
                      ? 'pinch'
                      : step.hits[0].finger === 'P'
                      ? 'thumb'
                      : 'finger'}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Legend & Live Feedback Row */}
      <div className="w-full mt-4 pt-3 border-t border-stone-800/80 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3 text-xs font-mono text-stone-300">
          <span className="flex items-center gap-1.5">
            <span className="w-4 h-4 rounded bg-amber-500 text-black font-black flex items-center justify-center text-[10px]">P</span>
            Thumb (Bass)
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-4 h-4 rounded bg-cyan-400 text-black font-black flex items-center justify-center text-[10px]">I</span>
            Index (G)
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-4 h-4 rounded bg-emerald-400 text-black font-black flex items-center justify-center text-[10px]">M</span>
            Middle (B)
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-4 h-4 rounded bg-purple-400 text-black font-black flex items-center justify-center text-[10px]">A</span>
            Ring (e)
          </span>
        </div>

        <div className="min-h-[36px] flex items-center">
          {recentEvaluation ? (
            <div
              className={`px-4 py-1.5 rounded-xl text-sm font-black tracking-wide ${
                recentEvaluation.status === 'on_beat'
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500'
                  : recentEvaluation.status === 'early'
                  ? 'bg-amber-500/20 text-amber-300 border border-amber-500'
                  : 'bg-rose-500/20 text-rose-300 border border-rose-500'
              }`}
            >
              {recentEvaluation.message}
            </div>
          ) : (
            <span className="text-xs font-mono text-stone-400">
              {demoMode === 'off'
                ? isPlaying
                  ? 'Mic evaluating pluck timing on beat...'
                  : 'Audio Demo OFF — Press Start to practice with Mic grading'
                : 'Click any fret number on the TAB to hear that note individually'}
            </span>
          )}
        </div>
      </div>
    </div>
  );
};
