import test from 'node:test';
import assert from 'node:assert/strict';
import { GUITAR_TUNINGS } from './musicTheory.ts';
import {
  CIRCLE_OF_FIFTHS_KEYS,
  formatNoteForKey,
  getDiatonicChordsForKey,
  getKeyNeighborhood,
  getIntervalDetail,
  findChordVoicingNearPosition,
  THEORY_GUIDE_TOPICS,
} from './circleOfFifths.ts';

test('Circle of Fifths contains 12 unique positions with accurate key signatures', () => {
  assert.equal(CIRCLE_OF_FIFTHS_KEYS.length, 12);
  assert.equal(CIRCLE_OF_FIFTHS_KEYS[0].majorLabel, 'C');
  assert.equal(CIRCLE_OF_FIFTHS_KEYS[0].minorLabel, 'Am');
  assert.equal(CIRCLE_OF_FIFTHS_KEYS[0].accidentalCount, 0);

  // G Major = 1 sharp (F#)
  assert.equal(CIRCLE_OF_FIFTHS_KEYS[1].majorLabel, 'G');
  assert.deepEqual(CIRCLE_OF_FIFTHS_KEYS[1].accidentals, ['F#']);

  // F Major = 1 flat (Bb)
  assert.equal(CIRCLE_OF_FIFTHS_KEYS[11].majorLabel, 'F');
  assert.equal(CIRCLE_OF_FIFTHS_KEYS[11].prefersFlats, true);
  assert.deepEqual(CIRCLE_OF_FIFTHS_KEYS[11].accidentals, ['Bb']);
});

test('formatNoteForKey renders flats in flat keys and sharps in sharp keys', () => {
  assert.equal(formatNoteForKey('A#', true), 'Bb');
  assert.equal(formatNoteForKey('D#', true), 'Eb');
  assert.equal(formatNoteForKey('F#', false), 'F#');
  assert.equal(formatNoteForKey('A#', false), 'A#');
});

test('getDiatonicChordsForKey harmonizes Major and Minor keys accurately', () => {
  // C Major: C, Dm, Em, F, G, Am, Bdim
  const cMajor = getDiatonicChordsForKey(0, 'major');
  assert.deepEqual(
    cMajor.map((c) => c.triadSymbol),
    ['C', 'Dm', 'Em', 'F', 'G', 'Am', 'Bdim']
  );
  assert.deepEqual(
    cMajor.map((c) => c.seventhSymbol),
    ['Cmaj7', 'Dm7', 'Em7', 'Fmaj7', 'G7', 'Am7', 'Bm7b5']
  );

  // F Major (1 flat): F, Gm, Am, Bb, C, Dm, Edim
  const fMajor = getDiatonicChordsForKey(11, 'major');
  assert.deepEqual(
    fMajor.map((c) => c.triadSymbol),
    ['F', 'Gm', 'Am', 'Bb', 'C', 'Dm', 'Edim']
  );
  assert.deepEqual(fMajor[3].displayNotes, ['Bb', 'D', 'F']);

  // G Major (1 sharp): G, Am, Bm, C, D, Em, F#dim
  const gMajor = getDiatonicChordsForKey(1, 'major');
  assert.deepEqual(
    gMajor.map((c) => c.triadSymbol),
    ['G', 'Am', 'Bm', 'C', 'D', 'Em', 'F#dim']
  );

  // A Natural Minor (position 0 minor): Am, Bdim, C, Dm, Em, F, G
  const aMinor = getDiatonicChordsForKey(0, 'minor');
  assert.deepEqual(
    aMinor.map((c) => c.triadSymbol),
    ['Am', 'Bdim', 'C', 'Dm', 'Em', 'F', 'G']
  );
});

test('getKeyNeighborhood wraps cleanly at 12 oclock and 11 oclock', () => {
  const cHood = getKeyNeighborhood(0);
  assert.equal(cHood.subdominant.majorLabel, 'F');
  assert.equal(cHood.dominant.majorLabel, 'G');

  const fHood = getKeyNeighborhood(11);
  assert.equal(fHood.subdominant.majorLabel, 'Bb');
  assert.equal(fHood.dominant.majorLabel, 'C');
});

test('getIntervalDetail returns accurate semitones and labels', () => {
  assert.equal(getIntervalDetail('C', 'C').shortLabel, 'R');
  assert.equal(getIntervalDetail('C', 'E').shortLabel, 'M3');
  assert.equal(getIntervalDetail('C', 'G').shortLabel, 'P5');
  assert.equal(getIntervalDetail('A', 'C').shortLabel, 'm3');
  assert.equal(getIntervalDetail('E', 'D').shortLabel, 'm7');
  assert.ok(THEORY_GUIDE_TOPICS.length >= 5);
});

test('findChordVoicingNearPosition finds playable local chord voicings anchored at hovered notes', () => {
  const std = GUITAR_TUNINGS.standard;

  // Open C chord when hovering C at string 5, fret 3
  const openC = findChordVoicingNearPosition(
    std,
    ['C', 'E', 'G'],
    { stringNumber: 5, fret: 3 },
    0,
    15,
    'C'
  );
  assert.ok(openC.some((p) => p.stringNumber === 5 && p.fret === 3 && p.noteName === 'C'));
  assert.ok(openC.some((p) => p.stringNumber === 4 && p.fret === 2 && p.noteName === 'E'));
  assert.ok(openC.some((p) => p.stringNumber === 3 && p.fret === 0 && p.noteName === 'G'));
  assert.deepEqual(
    Array.from(new Set(openC.map((p) => p.noteName))).sort(),
    ['C', 'E', 'G']
  );

  // 8th-fret E-shape C barre chord when hovering C at string 6, fret 8
  const barreC = findChordVoicingNearPosition(
    std,
    ['C', 'E', 'G'],
    { stringNumber: 6, fret: 8 },
    0,
    15,
    'C'
  );
  assert.ok(barreC.some((p) => p.stringNumber === 6 && p.fret === 8 && p.noteName === 'C'));
  assert.ok(barreC.some((p) => p.stringNumber === 3 && p.fret === 9 && p.noteName === 'E'));
  assert.ok(barreC.some((p) => p.stringNumber === 5 && p.fret === 10 && p.noteName === 'G'));

  // A-minor-shape Bm chord when hovering B at string 5, fret 2
  const bmVoicing = findChordVoicingNearPosition(
    std,
    ['B', 'D', 'F#'],
    { stringNumber: 5, fret: 2 },
    0,
    15,
    'B'
  );
  assert.deepEqual(
    Array.from(new Set(bmVoicing.map((p) => p.noteName))).sort(),
    ['B', 'D', 'F#']
  );
  assert.ok(bmVoicing.every((p) => p.stringNumber <= 5)); // Root B in bass on string 5

  // Ukulele C chord (4 strings)
  const ukeC = findChordVoicingNearPosition(
    GUITAR_TUNINGS.ukulele,
    ['C', 'E', 'G'],
    { stringNumber: 1, fret: 3 },
    0,
    15,
    'C'
  );
  assert.equal(ukeC.length, 4);
  assert.deepEqual(
    Array.from(new Set(ukeC.map((p) => p.noteName))).sort(),
    ['C', 'E', 'G']
  );
});

