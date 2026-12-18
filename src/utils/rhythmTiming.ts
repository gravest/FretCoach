import { CHORD_LIBRARY, noteToFrequency } from './musicTheory.ts';

/**
 * Pure rhythm playhead, strum voicing synthesis helpers, and audio-clock synchronization for Strumming & Rhythm.
 */

export const STRUM_CHORD_OPTIONS: Array<{ id: string; label: string }> = [
  { id: 'G', label: 'G Major' },
  { id: 'C', label: 'C Major' },
  { id: 'D', label: 'D Major' },
  { id: 'Em', label: 'E Minor' },
  { id: 'Am', label: 'A Minor' },
  { id: 'F', label: 'F Major' },
  { id: 'A', label: 'A Major' },
  { id: 'E', label: 'E Major' },
  { id: 'muted', label: 'Muted Percussive (No Pitch)' },
];

const STANDARD_GUITAR_STRINGS = [
  { stringNumber: 6, note: 'E', octave: 2 },
  { stringNumber: 5, note: 'A', octave: 2 },
  { stringNumber: 4, note: 'D', octave: 3 },
  { stringNumber: 3, note: 'G', octave: 3 },
  { stringNumber: 2, note: 'B', octave: 3 },
  { stringNumber: 1, note: 'E', octave: 4 },
] as const;

export interface StrumVoicingNote {
  stringNumber: number;
  frequency: number;
  delaySec: number;
  gainScale: number;
}

/**
 * Builds the exact ordered sequence of plucked string notes and micro-stagger timings
 * for a realistic guitar downstroke (bass -> treble) or upstroke (treble -> mid strings).
 */
export function buildStrumVoicingEvents(
  chordId: string,
  direction: 'down' | 'up',
  isAccented: boolean = false,
  a4Reference: number = 440
): StrumVoicingNote[] {
  if (chordId === 'muted') return [];
  const shape = CHORD_LIBRARY[chordId] || CHORD_LIBRARY.G;
  if (!shape) return [];

  const soundedStrings: Array<{ stringNumber: number; frequency: number }> = [];
  for (let i = 0; i < 6; i++) {
    const fret = shape.frets[i];
    if (fret >= 0) {
      const base = STANDARD_GUITAR_STRINGS[i];
      const frequency = noteToFrequency(base.note, base.octave, a4Reference) * Math.pow(2, fret / 12);
      soundedStrings.push({ stringNumber: base.stringNumber, frequency });
    }
  }

  if (soundedStrings.length === 0) return [];

  const accentMult = isAccented ? 1.25 : 1.0;

  if (direction === 'down') {
    // Downstroke: bass (string 6) -> treble (string 1)
    return soundedStrings.map((item, idx) => ({
      stringNumber: item.stringNumber,
      frequency: item.frequency,
      delaySec: idx * 0.014,
      gainScale: (idx === 0 ? 0.95 : 0.78) * accentMult,
    }));
  }

  // Upstroke: treble (string 1) -> top 4 sounded strings upward, lighter & crisper
  const reversed = [...soundedStrings].reverse().slice(0, 4);
  return reversed.map((item, idx) => ({
    stringNumber: item.stringNumber,
    frequency: item.frequency,
    delaySec: idx * 0.011,
    gainScale: (0.68 - idx * 0.06) * accentMult,
  }));
}

export interface ScheduledRhythmStep {
  bar: number;
  stepIdx: number;
  beat: number;
  audioTime: number;
  stepDurationSec: number;
  perfTimeMs: number;
  hasStroke: boolean;
}

export interface RhythmPlayheadLayout {
  activeStepIndex: number;
  columnFloat: number;
  cssLeft: string;
}

/**
 * Computes exact horizontal placement for the moving playhead bar over an N-column
 * CSS Grid (with `gapPx` gap between columns) so that during step `k`
 * (`k / stepCount <= measureProgress < (k + 1) / stepCount`), the bar sweeps cleanly
 * from the left edge of column `k` across its center to its right edge.
 */
export function getRhythmPlayheadLayout(
  measureProgress: number,
  stepCount: number,
  gapPx: number = 8
): RhythmPlayheadLayout {
  const safeCount = Math.max(1, stepCount);
  const clamped = Math.max(0, Math.min(0.9999, measureProgress));
  const stepFloat = clamped * safeCount;
  const activeStepIndex = Math.min(safeCount - 1, Math.floor(stepFloat));

  const lastIndex = safeCount - 1;
  const gapFloat = activeStepIndex < lastIndex ? stepFloat : lastIndex;

  const totalGapPx = Math.max(0, safeCount - 1) * gapPx;
  const colMultiplier = stepFloat.toFixed(4);
  const gapOffsetPx = (gapFloat * gapPx).toFixed(2);
  const cssLeft = `calc(((100% - ${totalGapPx}px) / ${safeCount}) * ${colMultiplier} + ${gapOffsetPx}px)`;

  return {
    activeStepIndex,
    columnFloat: stepFloat,
    cssLeft,
  };
}

/**
 * Derives current measure progress, active step index, beat number, and bar index
 * directly from the Web Audio hardware clock (`nowAudio`) and the scheduled step queue.
 */
export function computeAudioTimelineState(
  queue: ScheduledRhythmStep[],
  nowAudio: number,
  stepCount: number
): {
  bar: number;
  stepIdx: number;
  beat: number;
  measureProgress: number;
} | null {
  if (queue.length === 0 || stepCount <= 0) return null;

  // Before the very first scheduled audio beat fires, hold cleanly at step 0
  if (nowAudio < queue[0].audioTime) {
    return {
      bar: queue[0].bar,
      stepIdx: 0,
      beat: queue[0].beat,
      measureProgress: 0,
    };
  }

  let currentItem = queue[0];
  for (let i = queue.length - 1; i >= 0; i--) {
    if (queue[i].audioTime <= nowAudio + 0.002) {
      currentItem = queue[i];
      break;
    }
  }

  const subProgress = Math.max(
    0,
    Math.min(0.9999, (nowAudio - currentItem.audioTime) / currentItem.stepDurationSec)
  );
  const measureProgress = (currentItem.stepIdx + subProgress) / stepCount;

  return {
    bar: currentItem.bar,
    stepIdx: currentItem.stepIdx,
    beat: currentItem.beat,
    measureProgress,
  };
}

/**
 * Computes the normalized [0..1] horizontal position of the Travis playhead laser
 * across the 8 eighth-note columns (centered on each beat column when steps fire).
 */
export function computeTravisCursorFraction(measureProgress: number): number {
  const clamped = Math.max(0, Math.min(1, measureProgress));
  const stepFloat = clamped * 8;
  return stepFloat <= 7
    ? (stepFloat + 0.5) / 8
    : (7.5 + (stepFloat - 7) * 0.5) / 8;
}

/**
 * Returns the pixel X coordinate of the Travis playhead inside a track of width `contentWidth`.
 * Matches `left: calc(57px + (100% - 66px) * fraction)`.
 */
export function computeTravisCursorPx(measureProgress: number, contentWidth: number): number {
  const fraction = computeTravisCursorFraction(measureProgress);
  const trackSpan = Math.max(0, contentWidth - 66);
  return Math.min(contentWidth, 57 + trackSpan * fraction);
}

/**
 * Returns the pixel X coordinate of the Strumming playhead inside an N-column grid of width `contentWidth`.
 */
export function computeRhythmCursorPx(
  measureProgress: number,
  stepCount: number,
  contentWidth: number,
  gapPx: number = 8
): number {
  const safeCount = Math.max(1, stepCount);
  const layout = getRhythmPlayheadLayout(measureProgress, safeCount, gapPx);
  const totalGapPx = Math.max(0, safeCount - 1) * gapPx;
  const colWidth = Math.max(0, contentWidth - totalGapPx) / safeCount;
  const gapFloat = layout.activeStepIndex < safeCount - 1 ? layout.columnFloat : safeCount - 1;
  return colWidth * layout.columnFloat + gapFloat * gapPx;
}

export interface PlayheadAutoScrollParams {
  cursorPx: number;
  nextTargetPx?: number;
  viewportWidth: number;
  contentWidth: number;
  anchorRatio?: number;
}

/**
 * Computes target `scrollLeft` so the live playhead cursor stays anchored comfortably
 * (~30% from the left on phone screens) with ~70% lookahead keeping the next note visible.
 * Returns 0 whenever content fits cleanly inside the viewport (desktop).
 */
export function computePlayheadAutoScrollLeft({
  cursorPx,
  nextTargetPx,
  viewportWidth,
  contentWidth,
  anchorRatio = 0.28,
}: PlayheadAutoScrollParams): number {
  if (contentWidth <= viewportWidth + 1 || viewportWidth <= 0) {
    return 0;
  }

  const maxScroll = Math.max(0, contentWidth - viewportWidth);
  let targetScroll = cursorPx - viewportWidth * anchorRatio;
  targetScroll = Math.max(0, Math.min(maxScroll, targetScroll));

  // Ensure the upcoming note ahead of the cursor also remains inside the visible window
  const rightMargin = 28;
  if (nextTargetPx !== undefined && nextTargetPx > cursorPx) {
    const visibleRight = targetScroll + viewportWidth - rightMargin;
    if (nextTargetPx > visibleRight) {
      const minCursorLeft = 24;
      const nudged = nextTargetPx - (viewportWidth - rightMargin);
      targetScroll = Math.min(maxScroll, Math.max(targetScroll, Math.min(nudged, cursorPx - minCursorLeft)));
    }
  }

  return Math.max(0, Math.min(maxScroll, targetScroll));
}

/**
 * Smoothly steps `currentScrollLeft` toward `targetScrollLeft`, allowing instant forward
 * tracking of the playhead while gracefully gliding back to 0 on measure wraparound.
 */
export function computeSmoothedScrollLeft(
  currentScrollLeft: number,
  targetScrollLeft: number,
  smoothingFactor: number = 0.38
): number {
  const diff = targetScrollLeft - currentScrollLeft;
  if (Math.abs(diff) <= 1.5) return targetScrollLeft;
  // On large backward wraps (e.g. bar loop reset from beat 4& to beat 1), ease fast so Beat 1 is quickly centered
  if (diff < -24) {
    return currentScrollLeft + diff * smoothingFactor;
  }
  return targetScrollLeft;
}

