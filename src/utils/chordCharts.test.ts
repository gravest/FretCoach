import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ALL_CHORD_CHARTS,
  filterChordCharts,
  getVoicingSoundedNotes,
  getChordDiagramGridWindow,
} from './chordCharts.ts';

test('ALL_CHORD_CHARTS covers all 12 roots x 9 qualities with valid voicings', () => {
  assert.equal(ALL_CHORD_CHARTS.length, 12 * 9);

  for (const entry of ALL_CHORD_CHARTS) {
    assert.ok(entry.voicings.length >= 2, `${entry.symbol} must have at least 2 voicings (standard + alternative)`);
    assert.equal(entry.voicings[0].isStandard, true, `${entry.symbol} first voicing must be Standard`);

    const allowedNotes = new Set(entry.pitchClasses);
    // Essential pitch classes: root must always be present; for triads/7ths check core chord tones
    for (const voicing of entry.voicings) {
      assert.equal(voicing.frets.length, 6, `${entry.symbol} ${voicing.id} frets length`);
      assert.equal(voicing.fingers.length, 6, `${entry.symbol} ${voicing.id} fingers length`);

      for (let i = 0; i < 6; i++) {
        const fret = voicing.frets[i];
        const finger = voicing.fingers[i];
        assert.ok(fret === -1 || (fret >= 0 && fret <= 18), `${entry.symbol} ${voicing.id} fret out of bounds: ${fret}`);
        assert.ok(finger >= 0 && finger <= 4, `${entry.symbol} ${voicing.id} finger out of bounds: ${finger}`);
        if (fret <= 0) {
          assert.equal(finger, 0, `${entry.symbol} ${voicing.id} open/muted string should have finger 0`);
        }
      }

      const sounded = getVoicingSoundedNotes(voicing.frets);
      assert.ok(sounded.length >= 3, `${entry.symbol} ${voicing.id} should sound at least 3 strings`);
      for (const note of sounded) {
        assert.ok(
          allowedNotes.has(note),
          `${entry.symbol} ${voicing.id} sounded unexpected note ${note}; expected subset of [${entry.pitchClasses.join(', ')}]`
        );
      }

      assert.ok(
        sounded.includes(entry.root),
        `${entry.symbol} ${voicing.id} must include root note ${entry.root}`
      );

      // Ensure essential characteristic chord tones are present
      if (entry.quality === 'sus2' || entry.quality === 'sus4' || entry.quality === 'add9') {
        const colorTone = entry.pitchClasses[1];
        assert.ok(
          sounded.includes(colorTone),
          `${entry.symbol} ${voicing.id} must include color tone ${colorTone} (got ${sounded.join(', ')})`
        );
      }
      if (
        entry.quality === 'Major' ||
        entry.quality === 'Minor' ||
        entry.quality === '7' ||
        entry.quality === 'maj7' ||
        entry.quality === 'm7'
      ) {
        const third = entry.pitchClasses[1];
        assert.ok(
          sounded.includes(third),
          `${entry.symbol} ${voicing.id} must include 3rd ${third} (got ${sounded.join(', ')})`
        );
      }
      if (entry.quality === '7' || entry.quality === 'maj7' || entry.quality === 'm7') {
        const seventh = entry.pitchClasses[3];
        assert.ok(
          sounded.includes(seventh),
          `${entry.symbol} ${voicing.id} must include 7th ${seventh} (got ${sounded.join(', ')})`
        );
      }
      if (entry.quality === '5') {
        assert.ok(sounded.includes(entry.pitchClasses[1]), `${entry.symbol} must include 5th`);
      }
    }
  }
});

test('filterChordCharts filters by root, quality, and search text', () => {
  const onlyC = filterChordCharts({ root: 'C' });
  assert.equal(onlyC.length, 9);
  assert.ok(onlyC.every((c) => c.root === 'C'));

  const onlyMinor = filterChordCharts({ quality: 'Minor' });
  assert.equal(onlyMinor.length, 12);
  assert.ok(onlyMinor.every((c) => c.quality === 'Minor'));

  const maj7Search = filterChordCharts({ query: 'Fmaj7' });
  assert.equal(maj7Search.length, 1);
  assert.equal(maj7Search[0].symbol, 'Fmaj7');
  assert.ok(maj7Search[0].voicings.length >= 2);
});

test('getChordDiagramGridWindow frames open and upper-neck barre chords without clipping', () => {
  // Open C chord
  assert.deepEqual(getChordDiagramGridWindow([-1, 3, 2, 0, 1, 0]), {
    hasNut: true,
    startFret: 1,
    numFrets: 4,
  });

  // D-shape movable triad at fret 2..5 (spans frets 2 to 5 -> should start at 2 with 4 frets, not clip fret 5)
  const dShapeLow = getChordDiagramGridWindow([-1, -1, 2, 4, 5, 4]);
  assert.equal(dShapeLow.hasNut, false);
  assert.equal(dShapeLow.startFret, 2);
  assert.equal(dShapeLow.numFrets, 4);

  // High barre at fret 8..10
  const highBarre = getChordDiagramGridWindow([8, 10, 10, 9, 8, 8]);
  assert.equal(highBarre.hasNut, false);
  assert.equal(highBarre.startFret, 8);
  assert.equal(highBarre.numFrets, 4);

  // Wide stretch add9 at fret 8..12
  const wideAdd9 = getChordDiagramGridWindow([8, 10, 12, 9, -1, -1]);
  assert.equal(wideAdd9.hasNut, false);
  assert.equal(wideAdd9.startFret, 8);
  assert.equal(wideAdd9.numFrets, 5);
});
