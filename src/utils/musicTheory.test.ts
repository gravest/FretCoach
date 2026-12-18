import test from 'node:test';
import assert from 'node:assert/strict';
import {
  frequencyToPitch,
  midiToFrequency,
  noteToMidi,
  getFretboardNote,
  findNoteLocations,
  SCALES,
  getScaleNotes,
  generateScaleSequence,
  CHORD_LIBRARY,
  romanToChord,
  COMMON_PROGRESSIONS,
  STRUMMING_PATTERNS,
  GUITAR_TUNINGS,
  TRAVIS_PATTERNS,
  TRAVIS_CHORDS,
  TRAVIS_PROGRESSIONS,
  resolveTravisHit,
} from './musicTheory.ts';

test('frequencyToPitch calculates standard guitar pitches correctly', () => {
  // A4 = 440 Hz -> A4, midi 69, 0 cents
  const a4 = frequencyToPitch(440);
  assert.ok(a4);
  assert.equal(a4.noteName, 'A');
  assert.equal(a4.octave, 4);
  assert.equal(a4.midi, 69);
  assert.equal(a4.cents, 0);

  // Low E (E2) on guitar is approx 82.41 Hz (MIDI 40)
  const lowE = frequencyToPitch(82.41);
  assert.ok(lowE);
  assert.equal(lowE.noteName, 'E');
  assert.equal(lowE.octave, 2);
  assert.equal(lowE.midi, 40);

  // High E (E4) on guitar is approx 329.63 Hz (MIDI 64)
  const highE = frequencyToPitch(329.63);
  assert.ok(highE);
  assert.equal(highE.noteName, 'E');
  assert.equal(highE.octave, 4);
  assert.equal(highE.midi, 64);
});

test('guitar fretboard notes match standard tuning', () => {
  // String 6 (Low E), Fret 0 -> E2
  const s6f0 = getFretboardNote(6, 0);
  assert.equal(s6f0.scientificName, 'E2');
  assert.equal(s6f0.midi, 40);

  // String 6, Fret 5 -> A2
  const s6f5 = getFretboardNote(6, 5);
  assert.equal(s6f5.scientificName, 'A2');
  assert.equal(s6f5.midi, 45);

  // String 5, Fret 0 -> A2
  const s5f0 = getFretboardNote(5, 0);
  assert.equal(s5f0.scientificName, 'A2');

  // String 1 (High E), Fret 0 -> E4
  const s1f0 = getFretboardNote(1, 0);
  assert.equal(s1f0.scientificName, 'E4');
  assert.equal(s1f0.midi, 64);

  // String 1, Fret 12 -> E5 (one octave higher)
  const s1f12 = getFretboardNote(1, 12);
  assert.equal(s1f12.scientificName, 'E5');
  assert.equal(s1f12.midi, 76);
});

test('findNoteLocations finds multiple frets for a note', () => {
  const cLocations = findNoteLocations('C', undefined, 12);
  assert.ok(cLocations.length >= 6);
  // String 5 fret 3 is C3
  const s5f3 = cLocations.find((loc) => loc.stringNumber === 5 && loc.fret === 3);
  assert.ok(s5f3);
  assert.equal(s5f3.scientificName, 'C3');
});

test('scale notes and sequences generate correctly', () => {
  // A Minor Pentatonic: A, C, D, E, G
  const aMinPentNotes = getScaleNotes('A', SCALES.minorPentatonic);
  const noteNames = aMinPentNotes.map((n) => n.noteName);
  assert.deepEqual(noteNames, ['A', 'C', 'D', 'E', 'G']);

  // C Major: C, D, E, F, G, A, B
  const cMajNotes = getScaleNotes('C', SCALES.major);
  const cMajNames = cMajNotes.map((n) => n.noteName);
  assert.deepEqual(cMajNames, ['C', 'D', 'E', 'F', 'G', 'A', 'B']);

  // Generate sequence for A minor pentatonic box 1
  const seq = generateScaleSequence('A', SCALES.minorPentatonic, 1, 'ascending');
  assert.ok(seq.length > 5);
  // First note should be lowest string
  assert.equal(seq[0].stringNumber, 6);
});

test('chord progressions and chord library are consistent', () => {
  // Check C Major open chord
  const cChord = CHORD_LIBRARY['C'];
  assert.ok(cChord);
  assert.deepEqual(cChord.pitchClasses, ['C', 'E', 'G']);

  // Roman numeral transpose in G major: I-V-vi-IV -> G, D, Em, C
  const popProg = COMMON_PROGRESSIONS.find((p) => p.id === 'pop_4_chord')!;
  const chordsInG = popProg.romanNumerals.map((r) => romanToChord(r, 'G').chordId);
  assert.deepEqual(chordsInG, ['G', 'D', 'Em', 'C']);
});

test('strumming patterns have valid time fractions', () => {
  const folk = STRUMMING_PATTERNS['folk_rock'];
  assert.ok(folk);
  assert.equal(folk.events.length, 8);
  assert.equal(folk.events[0].stroke, 'down');
  assert.equal(folk.events[1].stroke, 'rest');
  assert.equal(folk.events[7].timeFraction, 0.875);
});

test('standard ukulele and baritone uke tunings and scales operate correctly', () => {
  // Standard Ukulele (G4, C4, E4, A4)
  const ukeTuning = GUITAR_TUNINGS.ukulele;
  assert.equal(ukeTuning.strings.length, 4);
  const ukeS4 = getFretboardNote(4, 0, ukeTuning);
  assert.equal(ukeS4.scientificName, 'G4');
  const ukeS1 = getFretboardNote(1, 0, ukeTuning);
  assert.equal(ukeS1.scientificName, 'A4');

  // Baritone Ukulele (D3, G3, B3, E4)
  const bariTuning = GUITAR_TUNINGS.baritoneUke;
  assert.equal(bariTuning.strings.length, 4);
  const bariS4 = getFretboardNote(4, 0, bariTuning);
  assert.equal(bariS4.scientificName, 'D3');
  const bariS1 = getFretboardNote(1, 0, bariTuning);
  assert.equal(bariS1.scientificName, 'E4');

  // Generate C Major scale on standard ukulele
  const ukeCSeq = generateScaleSequence('C', SCALES.major, 1, 'ascending', ukeTuning);
  assert.ok(ukeCSeq.length > 0);
  // All generated notes must be on strings 1 to 4
  assert.ok(ukeCSeq.every((n) => n.stringNumber >= 1 && n.stringNumber <= 4));

  // Generate G Major scale on baritone ukulele
  const bariGSeq = generateScaleSequence('G', SCALES.major, 1, 'ascending', bariTuning);
  assert.ok(bariGSeq.length > 0);
  assert.ok(bariGSeq.every((n) => n.stringNumber >= 1 && n.stringNumber <= 4));
});

test('travis picking patterns progress from basics to syncopation with valid pitches', () => {
  const levels = Object.values(TRAVIS_PATTERNS)
    .map((p) => p.level)
    .sort((a, b) => a - b);
  assert.deepEqual(levels, [1, 2, 3, 4, 5, 6]);

  for (const pat of Object.values(TRAVIS_PATTERNS)) {
    assert.equal(pat.steps.length, 8);
    assert.equal(pat.steps[0].timeFraction, 0);
    assert.equal(pat.steps[7].timeFraction, 0.875);
  }

  // Advanced patterns contain syncopated off-beat notes
  assert.ok(
    TRAVIS_PATTERNS.syncopated_anticipation.steps.some((s) => s.hits.some((h) => h.isSyncopated))
  );
  assert.ok(
    TRAVIS_PATTERNS.merle_ragtime_syncopation.steps.some((s) => s.hits.some((h) => h.isSyncopated))
  );

  // Resolve C Major Travis picking hits
  const cChord = TRAVIS_CHORDS.C;
  const cRoot = resolveTravisHit(cChord, 'root');
  assert.equal(cRoot.stringNumber, 5);
  assert.equal(cRoot.fret, 3);
  assert.equal(cRoot.scientificName, 'C3');

  const cAlt = resolveTravisHit(cChord, 'alt_bass');
  assert.equal(cAlt.stringNumber, 4);
  assert.equal(cAlt.fret, 2);
  assert.equal(cAlt.scientificName, 'E3');

  const cTrebleB = resolveTravisHit(cChord, 'treble_b');
  assert.equal(cTrebleB.stringNumber, 2);
  assert.equal(cTrebleB.fret, 1);
  assert.equal(cTrebleB.scientificName, 'C4');
});

test('travis progressions reference valid travis chords and chord shapes', () => {
  const presets = Object.values(TRAVIS_PROGRESSIONS).filter((p) => p.id !== 'single');
  assert.ok(presets.length >= 8);

  for (const chord of Object.values(TRAVIS_CHORDS)) {
    assert.ok(CHORD_LIBRARY[chord.chordId], `Missing CHORD_LIBRARY entry for ${chord.chordId}`);
    const root = resolveTravisHit(chord, 'root');
    assert.ok(root.stringNumber >= 4 && root.stringNumber <= 6);
  }

  for (const prog of presets) {
    assert.ok(prog.chords.length >= 4, `${prog.id} should have at least 4 bars`);
    for (const cid of prog.chords) {
      assert.ok(TRAVIS_CHORDS[cid], `Missing TRAVIS_CHORDS entry ${cid} in ${prog.id}`);
    }
  }
});
