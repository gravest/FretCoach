/**
 * Circle of Fifths, Enharmonic Spelling, Diatonic Harmony & Theory Reference Data
 */

import {
  NOTE_NAMES,
  noteToMidi,
  getFretboardNote,
  type GuitarTuning,
  type NoteName,
} from './musicTheory.ts';

export interface CircleKeyEntry {
  position: number; // 0 (12 o'clock = C) .. 11 (11 o'clock = F)
  majorLabel: string;
  minorLabel: string;
  majorRoot: NoteName; // Canonical sharp-based NoteName for fretboard lookup
  minorRoot: NoteName;
  prefersFlats: boolean;
  accidentalCount: number; // positive = sharps, negative = flats, 0 = natural
  accidentals: string[]; // e.g. ['F#', 'C#'] or ['Bb', 'Eb']
  signatureLabel: string;
  enharmonicNote?: string;
}

export const CIRCLE_OF_FIFTHS_KEYS: CircleKeyEntry[] = [
  {
    position: 0,
    majorLabel: 'C',
    minorLabel: 'Am',
    majorRoot: 'C',
    minorRoot: 'A',
    prefersFlats: false,
    accidentalCount: 0,
    accidentals: [],
    signatureLabel: '0 Sharps / 0 Flats',
  },
  {
    position: 1,
    majorLabel: 'G',
    minorLabel: 'Em',
    majorRoot: 'G',
    minorRoot: 'E',
    prefersFlats: false,
    accidentalCount: 1,
    accidentals: ['F#'],
    signatureLabel: '1 Sharp (F#)',
  },
  {
    position: 2,
    majorLabel: 'D',
    minorLabel: 'Bm',
    majorRoot: 'D',
    minorRoot: 'B',
    prefersFlats: false,
    accidentalCount: 2,
    accidentals: ['F#', 'C#'],
    signatureLabel: '2 Sharps (F#, C#)',
  },
  {
    position: 3,
    majorLabel: 'A',
    minorLabel: 'F#m',
    majorRoot: 'A',
    minorRoot: 'F#',
    prefersFlats: false,
    accidentalCount: 3,
    accidentals: ['F#', 'C#', 'G#'],
    signatureLabel: '3 Sharps (F#, C#, G#)',
  },
  {
    position: 4,
    majorLabel: 'E',
    minorLabel: 'C#m',
    majorRoot: 'E',
    minorRoot: 'C#',
    prefersFlats: false,
    accidentalCount: 4,
    accidentals: ['F#', 'C#', 'G#', 'D#'],
    signatureLabel: '4 Sharps (F#, C#, G#, D#)',
  },
  {
    position: 5,
    majorLabel: 'B',
    minorLabel: 'G#m',
    majorRoot: 'B',
    minorRoot: 'G#',
    prefersFlats: false,
    accidentalCount: 5,
    accidentals: ['F#', 'C#', 'G#', 'D#', 'A#'],
    signatureLabel: '5 Sharps (F#, C#, G#, D#, A#)',
    enharmonicNote: 'Enharmonic: Cb Major / Abm (7b)',
  },
  {
    position: 6,
    majorLabel: 'F#/Gb',
    minorLabel: 'D#m/Ebm',
    majorRoot: 'F#',
    minorRoot: 'D#',
    prefersFlats: false,
    accidentalCount: 6,
    accidentals: ['F#', 'C#', 'G#', 'D#', 'A#', 'E#'],
    signatureLabel: '6 Sharps / 6 Flats',
    enharmonicNote: 'Tritone pole — 6 sharps (F#) or 6 flats (Gb)',
  },
  {
    position: 7,
    majorLabel: 'Db',
    minorLabel: 'Bbm',
    majorRoot: 'C#',
    minorRoot: 'A#',
    prefersFlats: true,
    accidentalCount: -5,
    accidentals: ['Bb', 'Eb', 'Ab', 'Db', 'Gb'],
    signatureLabel: '5 Flats (Bb, Eb, Ab, Db, Gb)',
    enharmonicNote: 'Enharmonic: C# Major / A#m (7#)',
  },
  {
    position: 8,
    majorLabel: 'Ab',
    minorLabel: 'Fm',
    majorRoot: 'G#',
    minorRoot: 'F',
    prefersFlats: true,
    accidentalCount: -4,
    accidentals: ['Bb', 'Eb', 'Ab', 'Db'],
    signatureLabel: '4 Flats (Bb, Eb, Ab, Db)',
  },
  {
    position: 9,
    majorLabel: 'Eb',
    minorLabel: 'Cm',
    majorRoot: 'D#',
    minorRoot: 'C',
    prefersFlats: true,
    accidentalCount: -3,
    accidentals: ['Bb', 'Eb', 'Ab'],
    signatureLabel: '3 Flats (Bb, Eb, Ab)',
  },
  {
    position: 10,
    majorLabel: 'Bb',
    minorLabel: 'Gm',
    majorRoot: 'A#',
    minorRoot: 'G',
    prefersFlats: true,
    accidentalCount: -2,
    accidentals: ['Bb', 'Eb'],
    signatureLabel: '2 Flats (Bb, Eb)',
  },
  {
    position: 11,
    majorLabel: 'F',
    minorLabel: 'Dm',
    majorRoot: 'F',
    minorRoot: 'D',
    prefersFlats: true,
    accidentalCount: -1,
    accidentals: ['Bb'],
    signatureLabel: '1 Flat (Bb)',
  },
];

const FLAT_SPELLING: Record<NoteName, string> = {
  'C': 'C',
  'C#': 'Db',
  'D': 'D',
  'D#': 'Eb',
  'E': 'E',
  'F': 'F',
  'F#': 'Gb',
  'G': 'G',
  'G#': 'Ab',
  'A': 'A',
  'A#': 'Bb',
  'B': 'B',
};

export function formatNoteForKey(noteName: NoteName, prefersFlats: boolean): string {
  if (!prefersFlats) return noteName;
  return FLAT_SPELLING[noteName] || noteName;
}

export type ChordQuality = 'Major' | 'Minor' | 'Diminished';

export interface DiatonicChordInfo {
  degreeIndex: number; // 0..6
  roman: string;
  triadSymbol: string;
  seventhSymbol: string;
  quality: ChordQuality;
  harmonicFunction: string;
  rootNote: NoteName;
  noteNames: NoteName[]; // Canonical NoteNames for fretboard matching
  displayNotes: string[]; // Properly spelled note labels (e.g. Bb, Eb)
  seventhNoteNames: NoteName[];
  playbackTones: Array<{ noteName: string; octave: number }>;
  libraryChordId: string | null;
}

const MAJOR_DEGREES: Array<{
  semitones: number;
  roman: string;
  quality: ChordQuality;
  seventhSuffix: string;
  harmonicFunction: string;
}> = [
  { semitones: 0, roman: 'I', quality: 'Major', seventhSuffix: 'maj7', harmonicFunction: 'Tonic (Home)' },
  { semitones: 2, roman: 'ii', quality: 'Minor', seventhSuffix: 'm7', harmonicFunction: 'Supertonic (Pre-Dom)' },
  { semitones: 4, roman: 'iii', quality: 'Minor', seventhSuffix: 'm7', harmonicFunction: 'Mediant (Tonic color)' },
  { semitones: 5, roman: 'IV', quality: 'Major', seventhSuffix: 'maj7', harmonicFunction: 'Subdominant (Lift)' },
  { semitones: 7, roman: 'V', quality: 'Major', seventhSuffix: '7', harmonicFunction: 'Dominant (Tension)' },
  { semitones: 9, roman: 'vi', quality: 'Minor', seventhSuffix: 'm7', harmonicFunction: 'Relative Minor' },
  { semitones: 11, roman: 'vii°', quality: 'Diminished', seventhSuffix: 'm7b5', harmonicFunction: 'Leading Tone' },
];

const MINOR_DEGREES: Array<{
  semitones: number;
  roman: string;
  quality: ChordQuality;
  seventhSuffix: string;
  harmonicFunction: string;
}> = [
  { semitones: 0, roman: 'i', quality: 'Minor', seventhSuffix: 'm7', harmonicFunction: 'Tonic Minor' },
  { semitones: 2, roman: 'ii°', quality: 'Diminished', seventhSuffix: 'm7b5', harmonicFunction: 'Supertonic' },
  { semitones: 3, roman: 'III', quality: 'Major', seventhSuffix: 'maj7', harmonicFunction: 'Relative Major' },
  { semitones: 5, roman: 'iv', quality: 'Minor', seventhSuffix: 'm7', harmonicFunction: 'Subdominant' },
  { semitones: 7, roman: 'v', quality: 'Minor', seventhSuffix: 'm7', harmonicFunction: 'Minor Dominant' },
  { semitones: 8, roman: 'VI', quality: 'Major', seventhSuffix: 'maj7', harmonicFunction: 'Submediant' },
  { semitones: 10, roman: 'VII', quality: 'Major', seventhSuffix: '7', harmonicFunction: 'Subtonic' },
];

function triadOffsets(quality: ChordQuality): [number, number, number] {
  if (quality === 'Major') return [0, 4, 7];
  if (quality === 'Minor') return [0, 3, 7];
  return [0, 3, 6];
}

function seventhInterval(seventhSuffix: string): number {
  return seventhSuffix === 'maj7' ? 11 : 10;
}

const KNOWN_CHORD_IDS = new Set([
  'C', 'G', 'D', 'A', 'E', 'Am', 'Em', 'Dm', 'F', 'Bm',
  'C7', 'G7', 'D7', 'A7', 'E7', 'Cmaj7', 'Fmaj7',
]);

export function getDiatonicChordsForKey(
  positionIndex: number,
  mode: 'major' | 'minor' = 'major'
): DiatonicChordInfo[] {
  const entry = CIRCLE_OF_FIFTHS_KEYS[((positionIndex % 12) + 12) % 12];
  const tonicRoot = mode === 'major' ? entry.majorRoot : entry.minorRoot;
  const tonicIndex = NOTE_NAMES.indexOf(tonicRoot);
  const degrees = mode === 'major' ? MAJOR_DEGREES : MINOR_DEGREES;

  return degrees.map((deg, idx) => {
    const chordRootIdx = (tonicIndex + deg.semitones) % 12;
    const chordRoot = NOTE_NAMES[chordRootIdx];
    const spelledRoot = formatNoteForKey(chordRoot, entry.prefersFlats);

    const triadSuffix = deg.quality === 'Minor' ? 'm' : deg.quality === 'Diminished' ? 'dim' : '';
    const triadSymbol = `${spelledRoot}${triadSuffix}`;
    const seventhSymbol = `${spelledRoot}${deg.seventhSuffix}`;

    const offsets = triadOffsets(deg.quality);
    const noteNames = offsets.map((o) => NOTE_NAMES[(chordRootIdx + o) % 12]);
    const displayNotes = noteNames.map((n) => formatNoteForKey(n, entry.prefersFlats));

    const seventhOffset = seventhInterval(deg.seventhSuffix);
    const seventhNoteNames = [...noteNames, NOTE_NAMES[(chordRootIdx + seventhOffset) % 12]];

    // Build playable guitar-register voicing (around octave 3–4)
    const baseMidi = noteToMidi(chordRoot, chordRootIdx >= 7 ? 2 : 3); // G2..B2 or C3..F#3
    const playbackTones = [
      { noteName: chordRoot, octave: Math.floor(baseMidi / 12) - 1 },
      ...offsets.map((off) => {
        const midi = baseMidi + 12 + off;
        return {
          noteName: NOTE_NAMES[((midi % 12) + 12) % 12],
          octave: Math.floor(midi / 12) - 1,
        };
      }),
    ];

    const canonicalTriadId = `${chordRoot}${triadSuffix}`;
    const libraryChordId = KNOWN_CHORD_IDS.has(canonicalTriadId) ? canonicalTriadId : null;

    return {
      degreeIndex: idx,
      roman: deg.roman,
      triadSymbol,
      seventhSymbol,
      quality: deg.quality,
      harmonicFunction: deg.harmonicFunction,
      rootNote: chordRoot,
      noteNames,
      displayNotes,
      seventhNoteNames,
      playbackTones,
      libraryChordId,
    };
  });
}

export interface KeyNeighborhood {
  center: CircleKeyEntry;
  subdominant: CircleKeyEntry; // Counter-clockwise (-1) = IV
  dominant: CircleKeyEntry; // Clockwise (+1) = V
  primaryChordClusterIndices: number[]; // indices in CIRCLE_OF_FIFTHS_KEYS that form I, IV, V, ii, iii, vi
}

export function getKeyNeighborhood(positionIndex: number): KeyNeighborhood {
  const norm = ((positionIndex % 12) + 12) % 12;
  const ccw = (norm + 11) % 12;
  const cw = (norm + 1) % 12;
  return {
    center: CIRCLE_OF_FIFTHS_KEYS[norm],
    subdominant: CIRCLE_OF_FIFTHS_KEYS[ccw],
    dominant: CIRCLE_OF_FIFTHS_KEYS[cw],
    primaryChordClusterIndices: [ccw, norm, cw],
  };
}

export interface IntervalDetail {
  semitones: number;
  shortLabel: string;
  fullName: string;
  character: string;
}

const INTERVAL_CATALOG: IntervalDetail[] = [
  { semitones: 0, shortLabel: 'R', fullName: 'Unison / Octave', character: 'Pure tonal anchor (Root)' },
  { semitones: 1, shortLabel: 'm2', fullName: 'Minor 2nd', character: 'Half-step tension, Phrygian color' },
  { semitones: 2, shortLabel: 'M2', fullName: 'Major 2nd', character: 'Whole-step open lift, sus2 sound' },
  { semitones: 3, shortLabel: 'm3', fullName: 'Minor 3rd', character: 'Defines minor chords & blues feel' },
  { semitones: 4, shortLabel: 'M3', fullName: 'Major 3rd', character: 'Defines bright major chords' },
  { semitones: 5, shortLabel: 'P4', fullName: 'Perfect 4th', character: 'Suspended energy, fourths harmony' },
  { semitones: 6, shortLabel: 'b5', fullName: 'Tritone (Aug 4 / Dim 5)', character: 'Maximum tension, blues note' },
  { semitones: 7, shortLabel: 'P5', fullName: 'Perfect 5th', character: 'Power chord backbone, rock stability' },
  { semitones: 8, shortLabel: 'm6', fullName: 'Minor 6th', character: 'Melancholic minor color' },
  { semitones: 9, shortLabel: 'M6', fullName: 'Major 6th', character: 'Sweet Dorian / country sparkle' },
  { semitones: 10, shortLabel: 'm7', fullName: 'Minor 7th', character: 'Dominant 7th & minor 7th warmth' },
  { semitones: 11, shortLabel: 'M7', fullName: 'Major 7th', character: 'Lush jazz / dreamy resolution' },
];

export function getIntervalDetail(root: NoteName, target: NoteName): IntervalDetail {
  const rIdx = NOTE_NAMES.indexOf(root);
  const tIdx = NOTE_NAMES.indexOf(target);
  const diff = ((tIdx - rIdx) % 12 + 12) % 12;
  return INTERVAL_CATALOG[diff] || INTERVAL_CATALOG[0];
}

export interface TheoryGuideTopic {
  id: 'circle' | 'intervals' | 'chords' | 'modes' | 'caged';
  title: string;
  summary: string;
  cards: Array<{
    heading: string;
    formula?: string;
    explanation: string;
    guitarTip: string;
    audioDemo?: {
      label: string;
      type: 'chord' | 'scale';
      notes: Array<{ noteName: string; octave: number }>;
    };
    fretboardPreset?: {
      label: string;
      scaleId: string;
      displayMode: 'names' | 'degrees';
      box?: number;
    };
  }>;
}

export const THEORY_GUIDE_TOPICS: TheoryGuideTopic[] = [
  {
    id: 'circle',
    title: 'Circle of 5ths & Key Signatures',
    summary: 'Use the Circle like a musician’s compass: clockwise moves in Perfect 5ths (adding sharps), counter-clockwise moves in Perfect 4ths (adding flats).',
    cards: [
      {
        heading: 'Why Neighbors Sound Great Together (I – IV – V)',
        formula: 'CCW Neighbor = IV  |  Center = I  |  CW Neighbor = V',
        explanation: 'Pick any key on the outer ring. Its immediate counter-clockwise neighbor is the IV chord, and its clockwise neighbor is the V chord. Look directly inward on those same 3 wedges and you get ii, vi, and iii—all 6 primary chords of the key live in one pie slice.',
        guitarTip: 'In C Major (12 o’clock): F (11 o’clock) is IV, G (1 o’clock) is V, and the inner ring gives Dm (ii), Am (vi), Em (iii).',
        audioDemo: {
          label: 'Hear C → F → G → C Cadence',
          type: 'scale',
          notes: [
            { noteName: 'C', octave: 3 },
            { noteName: 'F', octave: 3 },
            { noteName: 'G', octave: 3 },
            { noteName: 'C', octave: 4 },
          ],
        },
      },
      {
        heading: 'Order of Sharps & Flats',
        formula: 'Sharps: F–C–G–D–A–E–B  |  Flats: B–E–A–D–G–C–F',
        explanation: 'Moving clockwise adds one sharp per step in fifths (starting with F# in G Major). Moving counter-clockwise adds one flat per step (starting with Bb in F Major). The order of flats is the exact reverse of the order of sharps.',
        guitarTip: 'Mnemonic for sharps: Father Charles Goes Down And Ends Battle. Read backwards for flats!',
      },
      {
        heading: 'Relative Major & Minor Pairs',
        formula: 'Minor Root = Major 6th (3 frets down on the same string)',
        explanation: 'Every wedge pairs a Major key on the outer ring with its Relative Minor on the inner ring (e.g. C Major & A Minor). They contain the exact same 7 notes and key signature—only the tonal center (home note) shifts.',
        guitarTip: 'Find any Major root on the 6th or 5th string and drop down 3 frets: that is its Relative Minor root.',
        fretboardPreset: {
          label: 'View Major / Relative Minor on Neck',
          scaleId: 'major',
          displayMode: 'degrees',
        },
      },
    ],
  },
  {
    id: 'intervals',
    title: 'Intervals & Fretboard Geometry',
    summary: 'Intervals are musical distances in semitones (1 fret = 1 semitone). Recognizing shapes on the neck lets you play scales and chords in any key instantly.',
    cards: [
      {
        heading: 'Power Chord (Root + Perfect 5th)',
        formula: '1 – 5  (7 semitones)',
        explanation: 'The Perfect 5th is the most stable harmonic interval after the octave. Because it omits the 3rd, a 5 chord works over both major and minor songs.',
        guitarTip: 'From strings 6, 5, or 4: go 1 string higher in pitch and 2 frets toward the body. (Shift 3 frets when crossing from G to B string.)',
        audioDemo: {
          label: 'Hear Power Chord (C5)',
          type: 'chord',
          notes: [
            { noteName: 'C', octave: 3 },
            { noteName: 'G', octave: 3 },
            { noteName: 'C', octave: 4 },
          ],
        },
      },
      {
        heading: 'The 3rd: Major vs. Minor Emotion',
        formula: 'Major 3rd = 4 frets  |  Minor 3rd = 3 frets',
        explanation: 'A single fret changes a bright, resolved Major chord into a moody Minor chord. On adjacent strings (except G→B), a Major 3rd sits 1 fret toward the nut; a Minor 3rd sits 2 frets toward the nut.',
        guitarTip: 'Play any root on the A string (e.g. C at fret 3). Fret 2 on D is the Major 3rd (E); fret 1 on D is the Minor 3rd (Eb).',
        audioDemo: {
          label: 'Hear Major vs Minor 3rd',
          type: 'scale',
          notes: [
            { noteName: 'C', octave: 4 },
            { noteName: 'E', octave: 4 },
            { noteName: 'C', octave: 4 },
            { noteName: 'D#', octave: 4 },
          ],
        },
      },
      {
        heading: 'The B-String Offset Rule',
        formula: 'Strings 6→5→4→3 = P4 (5 frets)  |  3→2 (G→B) = M3 (4 frets)',
        explanation: 'Guitar strings are tuned in Perfect 4ths except between the 3rd (G) and 2nd (B) strings, which is a Major 3rd. Any shape crossing from G onto the B or high E string shifts 1 fret toward the bridge.',
        guitarTip: 'Remember: whenever a pattern crosses onto the B string, nudge your fingers +1 fret up the neck.',
      },
    ],
  },
  {
    id: 'chords',
    title: 'Chords, Triads & Diatonic Harmony',
    summary: 'Chords are built by stacking alternate notes (1–3–5) from a parent scale. Doing this on every degree of the Major scale gives the 7 Diatonic Chords.',
    cards: [
      {
        heading: 'Major Scale Harmonization Formula',
        formula: 'I  –  ii  –  iii  –  IV  –  V  –  vi  –  vii°',
        explanation: 'Stacking thirds inside a Major scale always produces Major chords on I, IV, V; Minor chords on ii, iii, vi; and a Diminished chord on vii°. Adding the next third creates 7th chords: Imaj7, iim7, iiim7, IVmaj7, V7, vim7, viim7b5.',
        guitarTip: 'Try strumming V7 → I (e.g. G7 → C). The tritone between the 3rd and b7th of V7 pulls strongly back to I.',
        audioDemo: {
          label: 'Hear Dominant V7 → I Resolution',
          type: 'chord',
          notes: [
            { noteName: 'G', octave: 2 },
            { noteName: 'B', octave: 2 },
            { noteName: 'D', octave: 3 },
            { noteName: 'F', octave: 3 },
          ],
        },
      },
      {
        heading: 'Essential Chord Formulas (From Root)',
        formula: 'Maj: 1-3-5  |  Min: 1-b3-5  |  Dom7: 1-3-5-b7  |  Maj7: 1-3-5-7',
        explanation: 'Sus2 (1–2–5) and Sus4 (1–4–5) replace the 3rd with a neighbor note, creating open, floating folk/acoustic movement when resolving back to a Major triad.',
        guitarTip: 'Lift or add one finger on open D, A, or C chords to toggle between Major, sus2, sus4, and maj7.',
        audioDemo: {
          label: 'Hear Lush Maj7 Voicing',
          type: 'chord',
          notes: [
            { noteName: 'C', octave: 3 },
            { noteName: 'E', octave: 3 },
            { noteName: 'G', octave: 3 },
            { noteName: 'B', octave: 3 },
          ],
        },
      },
      {
        heading: 'Minor & Diminished Tension',
        formula: 'Minor: 1–b3–5  |  Diminished: 1–b3–b5  |  Half-Dim: 1–b3–b5–b7',
        explanation: 'The vii° chord acts like a rootless V7 chord, creating crisp voice leading up half a step to the I chord or passing between IV and V.',
        guitarTip: 'Use the Chord Overlay pills on the Fretboard tab to see how triads stack inside the full scale.',
        fretboardPreset: {
          label: 'Explore Minor Pentatonic Degrees',
          scaleId: 'minorPentatonic',
          displayMode: 'degrees',
        },
      },
    ],
  },
  {
    id: 'modes',
    title: 'Scales & Modes (Bright → Dark)',
    summary: 'Modes take the same 7 notes of a parent Major scale and start on different degrees—shifting the tonal gravity from bright and dreamy to dark and exotic.',
    cards: [
      {
        heading: 'Lydian (IV) & Ionian (I) — Bright Modes',
        formula: 'Lydian: 1 2 3 #4 5 6 7  |  Ionian: 1 2 3 4 5 6 7',
        explanation: 'Lydian raises the 4th degree by one fret (#4), giving film scores and Steve Vai-style guitar melodies a soaring, weightless glow. Ionian is the classic Major scale.',
        guitarTip: 'To hear Lydian immediately, highlight G Major notes while pedaling an open C bass note.',
        audioDemo: {
          label: 'Hear C Lydian (#4)',
          type: 'scale',
          notes: [
            { noteName: 'C', octave: 4 },
            { noteName: 'D', octave: 4 },
            { noteName: 'E', octave: 4 },
            { noteName: 'F#', octave: 4 },
            { noteName: 'G', octave: 4 },
            { noteName: 'A', octave: 4 },
            { noteName: 'B', octave: 4 },
            { noteName: 'C', octave: 5 },
          ],
        },
        fretboardPreset: {
          label: 'Load Lydian on Fretboard',
          scaleId: 'lydian',
          displayMode: 'degrees',
        },
      },
      {
        heading: 'Mixolydian (V) & Dorian (ii) — Groove & Soul',
        formula: 'Mixolydian: 1 2 3 4 5 6 b7  |  Dorian: 1 2 b3 4 5 6 b7',
        explanation: 'Mixolydian (Major with a b7) is the bedrock of classic rock, country, and blues-rock jams. Dorian (Minor with a natural 6) brings Santana, funk, and Celtic warmth.',
        guitarTip: 'Mixolydian = Major Pentatonic + 4 and b7. Dorian = Minor Pentatonic + 2 and natural 6.',
        audioDemo: {
          label: 'Hear Dorian Scale',
          type: 'scale',
          notes: [
            { noteName: 'D', octave: 4 },
            { noteName: 'E', octave: 4 },
            { noteName: 'F', octave: 4 },
            { noteName: 'G', octave: 4 },
            { noteName: 'A', octave: 4 },
            { noteName: 'B', octave: 4 },
            { noteName: 'C', octave: 5 },
            { noteName: 'D', octave: 5 },
          ],
        },
        fretboardPreset: {
          label: 'Load Dorian on Fretboard',
          scaleId: 'dorian',
          displayMode: 'degrees',
        },
      },
      {
        heading: 'Aeolian (vi), Phrygian (iii) & Locrian (vii°) — Dark Modes',
        formula: 'Phrygian: 1 b2 b3 4 5 b6 b7  |  Locrian: 1 b2 b3 4 b5 b6 b7',
        explanation: 'Aeolian is the Natural Minor scale. Phrygian lowers the 2nd (b2) for Spanish flamenco and metal riffs. Locrian flattens the 5th (b5) for unstable half-diminished tension.',
        guitarTip: 'Play open low E string as a drone and walk frets 0–1–3–5–7–8–10–12 to feel E Phrygian instantly.',
        fretboardPreset: {
          label: 'Load Phrygian on Fretboard',
          scaleId: 'phrygian',
          displayMode: 'degrees',
        },
      },
    ],
  },
  {
    id: 'caged',
    title: 'CAGED System & Progressions',
    summary: 'Five open-chord shapes (C, A, G, E, D) connect edge-to-edge up the entire fretboard so you never lose track of chord tones while soloing.',
    cards: [
      {
        heading: 'How the 5 Shapes Connect Up the Neck',
        formula: 'C → A → G → E → D → (repeats at fret 12)',
        explanation: 'The top notes of each open shape become the bottom notes of the next CAGED shape up the neck. Every Major scale box wraps directly around one of these 5 chord skeletons.',
        guitarTip: 'Switch the Fretboard Explorer between "All Neck" and "Box 1–5" while viewing "Degrees" to spot the R–3–5 chord anchors inside every box.',
        fretboardPreset: {
          label: 'View Box 1 Chord Anchors',
          scaleId: 'majorPentatonic',
          displayMode: 'degrees',
          box: 1,
        },
      },
      {
        heading: 'Essential Progressions by Style',
        formula: 'Pop: I–V–vi–IV  |  Jazz: ii–V–I  |  Folk: I–IV–V  |  50s: I–vi–IV–V',
        explanation: 'Because all 6 primary chords sit side-by-side on the Circle of Fifths, transposing any song to fit your vocal range just means rotating that same cluster around the wheel.',
        guitarTip: 'Use the Diatonic Chords strip on the Circle of Fifths tab to click and audition progressions in all 12 keys.',
      },
    ],
  },
];

export interface ChordVoicingPosition {
  stringNumber: number;
  fret: number;
  noteName: NoteName;
}

/**
 * Finds the most playable local chord voicing on the fretboard anchored around
 * a hovered (stringNumber, fret) position that covers the notes comprising a chord.
 */
export function findChordVoicingNearPosition(
  tuning: GuitarTuning,
  chordNotes: NoteName[],
  anchor: { stringNumber: number; fret: number },
  minFret: number = 0,
  maxFret: number = 15,
  chordRoot?: NoteName | null
): ChordVoicingPosition[] {
  if (!chordNotes || chordNotes.length === 0 || !tuning?.strings?.length) {
    return [];
  }

  const chordSet = new Set<NoteName>(chordNotes);
  const resolvedRoot = chordRoot ?? chordNotes[0];

  let anchorNote: NoteName | null = null;
  try {
    anchorNote = getFretboardNote(anchor.stringNumber, anchor.fret, tuning).noteName;
  } catch {
    return [];
  }
  const isAnchorChordTone = chordSet.has(anchorNote);

  // Build candidate fret windows [winStart, winEnd] centered around anchor.fret
  const windows: Array<[number, number]> = [];
  const seenWindows = new Set<string>();
  const addWindow = (ws: number, we: number) => {
    const clampedWs = Math.max(minFret, ws);
    const clampedWe = Math.min(maxFret, we);
    if (clampedWe < clampedWs) return;
    const key = `${clampedWs}-${clampedWe}`;
    if (!seenWindows.has(key)) {
      seenWindows.add(key);
      windows.push([clampedWs, clampedWe]);
    }
  };

  if (minFret === 0 && anchor.fret <= 4) {
    addWindow(0, 3);
    addWindow(0, 4);
    addWindow(1, 3);
    addWindow(1, 4);
  }

  for (const span of [2, 3, 4]) {
    for (let ws = Math.max(minFret, anchor.fret - span); ws <= anchor.fret; ws++) {
      addWindow(ws, ws + span);
    }
  }

  const strings = tuning.strings; // Ordered 1 (highest pitch) .. N (lowest bass pitch)
  let bestScore = -Infinity;
  let bestVoicing: ChordVoicingPosition[] = [];

  for (const [ws, we] of windows) {
    const allowOpen = minFret === 0 && ws <= 1 && we <= 4;
    let windowInvalidForAnchor = false;

    const perStringOptions: Array<Array<ChordVoicingPosition | null>> = strings.map((str) => {
      if (isAnchorChordTone && str.stringNumber === anchor.stringNumber) {
        const anchorFits =
          (anchor.fret >= ws && anchor.fret <= we) || (allowOpen && anchor.fret === 0);
        if (!anchorFits) {
          windowInvalidForAnchor = true;
          return [];
        }
        return [
          {
            stringNumber: str.stringNumber,
            fret: anchor.fret,
            noteName: anchorNote!,
          },
        ];
      }

      const opts: Array<ChordVoicingPosition | null> = [];
      for (let f = minFret; f <= maxFret; f++) {
        const inWindow = (f >= ws && f <= we) || (allowOpen && f === 0);
        if (!inWindow) continue;
        const pos = getFretboardNote(str.stringNumber, f, tuning);
        if (chordSet.has(pos.noteName)) {
          opts.push({
            stringNumber: str.stringNumber,
            fret: f,
            noteName: pos.noteName,
          });
        }
      }
      opts.push(null); // Omitting string option
      return opts;
    });

    if (windowInvalidForAnchor) continue;

    const current: Array<ChordVoicingPosition | null> = new Array(strings.length).fill(null);

    const search = (idx: number) => {
      if (idx === strings.length) {
        const picks: ChordVoicingPosition[] = [];
        let firstActive = -1;
        let lastActive = -1;
        for (let i = 0; i < current.length; i++) {
          const item = current[i];
          if (item) {
            if (firstActive === -1) firstActive = i;
            lastActive = i;
            picks.push(item);
          }
        }
        if (picks.length === 0) return;

        const covered = new Set<NoteName>();
        let minFretted = Infinity;
        let maxFretted = -Infinity;
        let totalFretDist = 0;

        for (const p of picks) {
          covered.add(p.noteName);
          if (p.fret > 0) {
            if (p.fret < minFretted) minFretted = p.fret;
            if (p.fret > maxFretted) maxFretted = p.fret;
          }
          totalFretDist += Math.abs(p.fret - anchor.fret);
        }

        let internalGaps = 0;
        for (let i = firstActive + 1; i < lastActive; i++) {
          if (!current[i]) internalGaps++;
        }

        const frettedSpread =
          minFretted === Infinity ? 0 : Math.max(0, maxFretted - minFretted);
        const avgDist = totalFretDist / picks.length;
        const lowestBassPick = current[lastActive]!;
        const rootInBass = lowestBassPick.noteName === resolvedRoot ? 1 : 0;

        const score =
          covered.size * 1000 -
          internalGaps * 120 -
          frettedSpread * 22 -
          avgDist * 6 +
          rootInBass * 45 +
          picks.length * 14;

        if (score > bestScore) {
          bestScore = score;
          bestVoicing = picks;
        }
        return;
      }

      const options = perStringOptions[idx];
      for (const opt of options) {
        current[idx] = opt;
        search(idx + 1);
      }
    };

    search(0);
  }

  return bestVoicing;
}

