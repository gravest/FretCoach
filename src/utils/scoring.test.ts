import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluatePitch, evaluateRhythmOnset, updateSessionStats, type SessionStats } from './scoring.ts';

test('evaluatePitch flags exact pitch and cents', () => {
  // Target: A2 (MIDI 45)
  // Detected: A2 (MIDI 45), 2 cents sharp -> should be perfect
  const perfect = evaluatePitch(45, 2, 45);
  assert.equal(perfect.isCorrect, true);
  assert.equal(perfect.grade, 'perfect');

  // Detected: A2, +20 cents -> in_tune
  const inTune = evaluatePitch(45, 20, 45, 25);
  assert.equal(inTune.isCorrect, true);
  assert.equal(inTune.grade, 'in_tune');

  // Detected: A2, +35 cents -> sharp
  const sharp = evaluatePitch(45, 35, 45, 25);
  assert.equal(sharp.isCorrect, false);
  assert.equal(sharp.grade, 'sharp');

  // Detected: A3 (MIDI 57) instead of A2 (MIDI 45) -> one octave high
  const wrongOctave = evaluatePitch(57, 0, 45);
  assert.equal(wrongOctave.isCorrect, false);
  assert.equal(wrongOctave.grade, 'wrong_octave');
  assert.equal(wrongOctave.octaveDifference, 1);

  // Detected: G2 (MIDI 43) instead of A2 (MIDI 45) -> wrong note (2 semitones low)
  const wrongNote = evaluatePitch(43, 0, 45);
  assert.equal(wrongNote.isCorrect, false);
  assert.equal(wrongNote.grade, 'wrong_note');
});

test('evaluateRhythmOnset flags on-beat, early, late', () => {
  // Expected 1000ms, actual 1010ms -> on_beat
  const onBeat = evaluateRhythmOnset(1010, 1000, 50);
  assert.equal(onBeat.status, 'on_beat');

  // Expected 1000ms, actual 900ms (-100ms) -> early
  const early = evaluateRhythmOnset(900, 1000, 50);
  assert.equal(early.status, 'early');

  // Expected 1000ms, actual 1120ms (+120ms) -> late
  const late = evaluateRhythmOnset(1120, 1000, 50);
  assert.equal(late.status, 'late');
});

test('updateSessionStats tracks accuracy, streak, and mistakes', () => {
  let stats: SessionStats = {
    module: 'scales',
    exerciseName: 'A Minor Pentatonic',
    totalAttempts: 0,
    correctAttempts: 0,
    accuracy: 0,
    currentStreak: 0,
    bestStreak: 0,
    durationSeconds: 0,
    mistakes: {},
  };

  // Attempt 1: Correct
  stats = updateSessionStats(stats, true);
  assert.equal(stats.totalAttempts, 1);
  assert.equal(stats.correctAttempts, 1);
  assert.equal(stats.accuracy, 100);
  assert.equal(stats.currentStreak, 1);
  assert.equal(stats.bestStreak, 1);

  // Attempt 2: Correct
  stats = updateSessionStats(stats, true);
  assert.equal(stats.currentStreak, 2);
  assert.equal(stats.bestStreak, 2);

  // Attempt 3: Wrong
  stats = updateSessionStats(stats, false, 'F#');
  assert.equal(stats.totalAttempts, 3);
  assert.equal(stats.correctAttempts, 2);
  assert.equal(stats.accuracy, 67);
  assert.equal(stats.currentStreak, 0);
  assert.equal(stats.bestStreak, 2);
  assert.equal(stats.mistakes['F#'], 1);
});
