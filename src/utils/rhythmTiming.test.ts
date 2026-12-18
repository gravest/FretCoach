import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getRhythmPlayheadLayout,
  computeAudioTimelineState,
  buildStrumVoicingEvents,
  computeTravisCursorFraction,
  computeTravisCursorPx,
  computeRhythmCursorPx,
  computePlayheadAutoScrollLeft,
  computeSmoothedScrollLeft,
  STRUM_CHORD_OPTIONS,
  type ScheduledRhythmStep,
} from './rhythmTiming.ts';

test('getRhythmPlayheadLayout sweeps cleanly inside the active card column on every beat and subdivision', () => {
  // 8-step pattern (Folk Rock / Alternating 8ths) at 1000px container width with 8px gaps:
  // totalGap = 56px, colWidth = (1000 - 56) / 8 = 118px
  // Card k spans [k * 126, k * 126 + 118]
  const colWidth8 = (1000 - 7 * 8) / 8;

  for (let step = 0; step < 8; step++) {
    const startLayout = getRhythmPlayheadLayout(step / 8, 8, 8);
    assert.equal(startLayout.activeStepIndex, step);

    // Mid-step (subProgress = 0.5) must lie squarely inside card `step`
    const midLayout = getRhythmPlayheadLayout((step + 0.5) / 8, 8, 8);
    assert.equal(midLayout.activeStepIndex, step);
    const gapFloat = step < 7 ? step + 0.5 : 7;
    const midPx = colWidth8 * midLayout.columnFloat + gapFloat * 8;
    const cardLeft = step * (colWidth8 + 8);
    const cardRight = cardLeft + colWidth8;
    assert.ok(midPx >= cardLeft && midPx <= cardRight);

    // Near end of step (subProgress = 0.9) must still stay inside card `step` (never enter step + 1 early)
    const lateLayout = getRhythmPlayheadLayout((step + 0.9) / 8, 8, 8);
    const lateGapFloat = step < 7 ? step + 0.9 : 7;
    const latePx = colWidth8 * lateLayout.columnFloat + lateGapFloat * 8;
    assert.ok(latePx >= cardLeft && latePx <= cardRight + 1);
  }

  // 4-step pattern (Quarter notes) & 6-step pattern (Waltz 3/4)
  assert.equal(getRhythmPlayheadLayout(0.75, 4, 8).activeStepIndex, 3);
  assert.equal(getRhythmPlayheadLayout(5 / 6, 6, 8).activeStepIndex, 5);
});

test('computeAudioTimelineState syncs visual progress cleanly to Web Audio schedule without early jumps', () => {
  const queue: ScheduledRhythmStep[] = [
    { bar: 0, stepIdx: 0, beat: 1, audioTime: 1.0, stepDurationSec: 0.5, perfTimeMs: 1000, hasStroke: true },
    { bar: 0, stepIdx: 1, beat: 1, audioTime: 1.5, stepDurationSec: 0.5, perfTimeMs: 1500, hasStroke: true },
    { bar: 0, stepIdx: 2, beat: 2, audioTime: 2.0, stepDurationSec: 0.5, perfTimeMs: 2000, hasStroke: true },
  ];

  // During initial lookahead buffer before beat 1 sounds (nowAudio = 0.96 < 1.0)
  const pre = computeAudioTimelineState(queue, 0.96, 8)!;
  assert.equal(pre.stepIdx, 0);
  assert.equal(pre.measureProgress, 0);

  // Halfway through step 0 (nowAudio = 1.25) -> 0.5 / 8 = 0.0625
  const midStep0 = computeAudioTimelineState(queue, 1.25, 8)!;
  assert.equal(midStep0.stepIdx, 0);
  assert.equal(midStep0.beat, 1);
  assert.ok(Math.abs(midStep0.measureProgress - 0.0625) < 1e-6);

  // Exact arrival of step 2 / Beat 2 (nowAudio = 2.0) -> 2 / 8 = 0.25
  const beat2 = computeAudioTimelineState(queue, 2.0, 8)!;
  assert.equal(beat2.stepIdx, 2);
  assert.equal(beat2.beat, 2);
  assert.ok(Math.abs(beat2.measureProgress - 0.25) < 1e-6);
});

test('buildStrumVoicingEvents produces bass-to-treble downstrokes and treble-to-mid upstrokes', () => {
  assert.ok(STRUM_CHORD_OPTIONS.length >= 5);

  const gDown = buildStrumVoicingEvents('G', 'down', true);
  assert.equal(gDown.length, 6);
  assert.equal(gDown[0].stringNumber, 6);
  assert.equal(gDown[5].stringNumber, 1);
  assert.ok(gDown[0].delaySec < gDown[5].delaySec);

  const gUp = buildStrumVoicingEvents('G', 'up', false);
  assert.equal(gUp.length, 4);
  assert.equal(gUp[0].stringNumber, 1);
  assert.equal(gUp[3].stringNumber, 4);
  assert.ok(gUp[0].delaySec < gUp[3].delaySec);
  assert.ok(gUp[0].gainScale < gDown[0].gainScale);

  // Muted percussive option emits no pitched notes
  assert.deepEqual(buildStrumVoicingEvents('muted', 'down'), []);
});

test('computePlayheadAutoScrollLeft keeps cursor and next note visible on narrow phone screens', () => {
  const viewportWidth = 318; // typical phone card inner width
  const travisWidth = 640;

  // On desktop (content fits inside viewport), scrollLeft is always 0
  assert.equal(
    computePlayheadAutoScrollLeft({
      cursorPx: 480,
      viewportWidth: 900,
      contentWidth: travisWidth,
    }),
    0
  );

  // Across all 8 Travis steps on phone, cursor AND next step remain inside [scrollLeft, scrollLeft + viewportWidth]
  for (let step = 0; step < 8; step++) {
    const progress = step / 8;
    const cursorPx = computeTravisCursorPx(progress, travisWidth);
    const nextCursorPx = step < 7 ? computeTravisCursorPx((step + 1) / 8, travisWidth) : undefined;
    const scrollLeft = computePlayheadAutoScrollLeft({
      cursorPx,
      nextTargetPx: nextCursorPx,
      viewportWidth,
      contentWidth: travisWidth,
    });

    assert.ok(cursorPx >= scrollLeft && cursorPx <= scrollLeft + viewportWidth, `step ${step} cursor visible`);
    if (nextCursorPx !== undefined) {
      assert.ok(
        nextCursorPx >= scrollLeft && nextCursorPx <= scrollLeft + viewportWidth,
        `step ${step} next note visible ahead of cursor`
      );
    }
  }

  // Strumming track cursor pixel monotonic check
  const p0 = computeRhythmCursorPx(0.05, 8, 540, 8);
  const p6 = computeRhythmCursorPx(0.75, 8, 540, 8);
  assert.ok(p6 > p0);
  assert.ok(computeTravisCursorFraction(0) > 0 && computeTravisCursorFraction(0.99) <= 1);
});

test('computeSmoothedScrollLeft tracks forward immediately and glides cleanly back on wraparound', () => {
  // Forward movement tracks target cleanly
  assert.equal(computeSmoothedScrollLeft(100, 108), 108);

  // Wraparound from step 7 (scrollLeft 320) back to step 0 (target 0) eases smoothly
  const wrappedStep = computeSmoothedScrollLeft(320, 0, 0.4);
  assert.ok(wrappedStep > 0 && wrappedStep < 320);

  // Already close snaps cleanly
  assert.equal(computeSmoothedScrollLeft(1.2, 0), 0);
});
