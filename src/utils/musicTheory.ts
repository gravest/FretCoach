/**
 * Music Theory Engine for FretCoach
 * Handles notes, frequencies, tunings, fretboard mapping, scales, chords, and rhythm.
 */

export const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'] as const;
export type NoteName = typeof NOTE_NAMES[number];

export const ENHARMONIC_EQUIVALENTS: Record<string, NoteName> = {
  'Db': 'C#',
  'Eb': 'D#',
  'Gb': 'F#',
  'Ab': 'G#',
  'Bb': 'A#',
};

export interface PitchInfo {
  frequency: number;
  noteName: NoteName;
  octave: number;
  scientificName: string; // e.g. "A2", "C4"
  midi: number;
  cents: number; // deviation from nearest semitone (-50 to +50)
}

/**
 * Standard A4 reference frequency (default 440 Hz)
 */
export function midiToFrequency(midi: number, a4: number = 440): number {
  return a4 * Math.pow(2, (midi - 69) / 12);
}

export function frequencyToPitch(freq: number, a4: number = 440): PitchInfo | null {
  if (freq <= 0 || !isFinite(freq)) return null;

  // MIDI note number 69 is A4 (440 Hz)
  const midiExact = 69 + 12 * Math.log2(freq / a4);
  const midi = Math.round(midiExact);
  const cents = Math.round((midiExact - midi) * 100);

  const noteIndex = ((midi % 12) + 12) % 12;
  const noteName = NOTE_NAMES[noteIndex];
  const octave = Math.floor(midi / 12) - 1;
  const scientificName = `${noteName}${octave}`;

  return {
    frequency: freq,
    noteName,
    octave,
    scientificName,
    midi,
    cents,
  };
}

export function noteToMidi(noteName: string, octave: number): number {
  const normalized = ENHARMONIC_EQUIVALENTS[noteName] || (noteName as NoteName);
  const index = NOTE_NAMES.indexOf(normalized as NoteName);
  if (index === -1) return -1;
  return (octave + 1) * 12 + index;
}

export function noteToFrequency(noteName: string, octave: number, a4: number = 440): number {
  const midi = noteToMidi(noteName, octave);
  return midiToFrequency(midi, a4);
}

// -------------------------------------------------------------
// GUITAR TUNINGS
// -------------------------------------------------------------

export interface GuitarStringTuning {
  stringNumber: number; // 1 (high E) to 6 (low E)
  noteName: NoteName;
  octave: number;
  midi: number;
}

export interface GuitarTuning {
  id: string;
  name: string;
  strings: GuitarStringTuning[]; // Index 0 is string 1 (high E), index 5 is string 6 (low E)
}

export const GUITAR_TUNINGS: Record<string, GuitarTuning> = {
  standard: {
    id: 'standard',
    name: 'Standard Guitar (E A D G B E)',
    strings: [
      { stringNumber: 1, noteName: 'E', octave: 4, midi: 64 }, // High E
      { stringNumber: 2, noteName: 'B', octave: 3, midi: 59 },
      { stringNumber: 3, noteName: 'G', octave: 3, midi: 55 },
      { stringNumber: 4, noteName: 'D', octave: 3, midi: 50 },
      { stringNumber: 5, noteName: 'A', octave: 2, midi: 45 },
      { stringNumber: 6, noteName: 'E', octave: 2, midi: 40 }, // Low E
    ],
  },
  ukulele: {
    id: 'ukulele',
    name: 'Standard Ukulele (G C E A)',
    strings: [
      { stringNumber: 1, noteName: 'A', octave: 4, midi: 69 }, // String 1 (A4)
      { stringNumber: 2, noteName: 'E', octave: 4, midi: 64 }, // String 2 (E4)
      { stringNumber: 3, noteName: 'C', octave: 4, midi: 60 }, // String 3 (C4)
      { stringNumber: 4, noteName: 'G', octave: 4, midi: 67 }, // String 4 (G4)
    ],
  },
  baritoneUke: {
    id: 'baritoneUke',
    name: 'Baritone Ukulele (D G B E)',
    strings: [
      { stringNumber: 1, noteName: 'E', octave: 4, midi: 64 }, // String 1 (E4)
      { stringNumber: 2, noteName: 'B', octave: 3, midi: 59 }, // String 2 (B3)
      { stringNumber: 3, noteName: 'G', octave: 3, midi: 55 }, // String 3 (G3)
      { stringNumber: 4, noteName: 'D', octave: 3, midi: 50 }, // String 4 (D3)
    ],
  },
  lowGUke: {
    id: 'lowGUke',
    name: 'Low-G Ukulele (G C E A)',
    strings: [
      { stringNumber: 1, noteName: 'A', octave: 4, midi: 69 }, // String 1 (A4)
      { stringNumber: 2, noteName: 'E', octave: 4, midi: 64 }, // String 2 (E4)
      { stringNumber: 3, noteName: 'C', octave: 4, midi: 60 }, // String 3 (C4)
      { stringNumber: 4, noteName: 'G', octave: 3, midi: 55 }, // String 4 (Low G3)
    ],
  },
  dtuningUke: {
    id: 'dtuningUke',
    name: 'D-Tuning Ukulele (A D F# B)',
    strings: [
      { stringNumber: 1, noteName: 'B', octave: 4, midi: 71 }, // String 1 (B4)
      { stringNumber: 2, noteName: 'F#', octave: 4, midi: 66 }, // String 2 (F#4)
      { stringNumber: 3, noteName: 'D', octave: 4, midi: 62 }, // String 3 (D4)
      { stringNumber: 4, noteName: 'A', octave: 4, midi: 69 }, // String 4 (A4)
    ],
  },
  dropD: {
    id: 'dropD',
    name: 'Drop D Guitar (D A D G B E)',
    strings: [
      { stringNumber: 1, noteName: 'E', octave: 4, midi: 64 },
      { stringNumber: 2, noteName: 'B', octave: 3, midi: 59 },
      { stringNumber: 3, noteName: 'G', octave: 3, midi: 55 },
      { stringNumber: 4, noteName: 'D', octave: 3, midi: 50 },
      { stringNumber: 5, noteName: 'A', octave: 2, midi: 45 },
      { stringNumber: 6, noteName: 'D', octave: 2, midi: 38 },
    ],
  },
  dadgad: {
    id: 'dadgad',
    name: 'DADGAD Guitar',
    strings: [
      { stringNumber: 1, noteName: 'D', octave: 4, midi: 62 },
      { stringNumber: 2, noteName: 'A', octave: 3, midi: 57 },
      { stringNumber: 3, noteName: 'G', octave: 3, midi: 55 },
      { stringNumber: 4, noteName: 'D', octave: 3, midi: 50 },
      { stringNumber: 5, noteName: 'A', octave: 2, midi: 45 },
      { stringNumber: 6, noteName: 'D', octave: 2, midi: 38 },
    ],
  },
  openG: {
    id: 'openG',
    name: 'Open G Guitar (D G D G B D)',
    strings: [
      { stringNumber: 1, noteName: 'D', octave: 4, midi: 62 },
      { stringNumber: 2, noteName: 'B', octave: 3, midi: 59 },
      { stringNumber: 3, noteName: 'G', octave: 3, midi: 55 },
      { stringNumber: 4, noteName: 'D', octave: 3, midi: 50 },
      { stringNumber: 5, noteName: 'G', octave: 2, midi: 43 },
      { stringNumber: 6, noteName: 'D', octave: 2, midi: 38 },
    ],
  },
};

export const INSTRUMENT_TUNINGS = GUITAR_TUNINGS;

export interface FretboardPosition {
  stringNumber: number; // 1 to 6
  fret: number; // 0 to 24
  noteName: NoteName;
  octave: number;
  scientificName: string;
  midi: number;
  frequency: number;
}

/**
 * Returns the note produced at a specific string and fret in a given tuning.
 */
export function getFretboardNote(
  stringNumber: number,
  fret: number,
  tuning: GuitarTuning = GUITAR_TUNINGS.standard,
  a4: number = 440
): FretboardPosition {
  const stringTuning = tuning.strings.find((s) => s.stringNumber === stringNumber);
  if (!stringTuning) {
    throw new Error(`Invalid string number: ${stringNumber}`);
  }
  const midi = stringTuning.midi + fret;
  const noteIndex = ((midi % 12) + 12) % 12;
  const noteName = NOTE_NAMES[noteIndex];
  const octave = Math.floor(midi / 12) - 1;
  const scientificName = `${noteName}${octave}`;
  const frequency = midiToFrequency(midi, a4);

  return {
    stringNumber,
    fret,
    noteName,
    octave,
    scientificName,
    midi,
    frequency,
  };
}

/**
 * Finds all fretboard locations for a given note name (across frets 0-24)
 */
export function findNoteLocations(
  targetNote: NoteName,
  tuning: GuitarTuning = GUITAR_TUNINGS.standard,
  maxFret: number = 24
): FretboardPosition[] {
  const results: FretboardPosition[] = [];
  tuning.strings.forEach((str) => {
    for (let f = 0; f <= maxFret; f++) {
      const pos = getFretboardNote(str.stringNumber, f, tuning);
      if (pos.noteName === targetNote) {
        results.push(pos);
      }
    }
  });
  return results;
}

// -------------------------------------------------------------
// SCALES
// -------------------------------------------------------------

export interface ScaleDefinition {
  id: string;
  name: string;
  intervals: number[]; // Semitones from root: e.g. [0, 2, 4, 5, 7, 9, 11] for major
  degreeNames: string[]; // ['1', '2', '3', '4', '5', '6', '7']
}

export const SCALES: Record<string, ScaleDefinition> = {
  major: {
    id: 'major',
    name: 'Major (Ionian)',
    intervals: [0, 2, 4, 5, 7, 9, 11],
    degreeNames: ['1', '2', '3', '4', '5', '6', '7'],
  },
  naturalMinor: {
    id: 'naturalMinor',
    name: 'Natural Minor (Aeolian)',
    intervals: [0, 2, 3, 5, 7, 8, 10],
    degreeNames: ['1', '2', 'b3', '4', '5', 'b6', 'b7'],
  },
  majorPentatonic: {
    id: 'majorPentatonic',
    name: 'Major Pentatonic',
    intervals: [0, 2, 4, 7, 9],
    degreeNames: ['1', '2', '3', '5', '6'],
  },
  minorPentatonic: {
    id: 'minorPentatonic',
    name: 'Minor Pentatonic',
    intervals: [0, 3, 5, 7, 10],
    degreeNames: ['1', 'b3', '4', '5', 'b7'],
  },
  blues: {
    id: 'blues',
    name: 'Blues Scale',
    intervals: [0, 3, 5, 6, 7, 10],
    degreeNames: ['1', 'b3', '4', 'b5', '5', 'b7'],
  },
  harmonicMinor: {
    id: 'harmonicMinor',
    name: 'Harmonic Minor',
    intervals: [0, 2, 3, 5, 7, 8, 11],
    degreeNames: ['1', '2', 'b3', '4', '5', 'b6', '7'],
  },
  melodicMinor: {
    id: 'melodicMinor',
    name: 'Melodic Minor',
    intervals: [0, 2, 3, 5, 7, 9, 11],
    degreeNames: ['1', '2', 'b3', '4', '5', '6', '7'],
  },
  dorian: {
    id: 'dorian',
    name: 'Dorian',
    intervals: [0, 2, 3, 5, 7, 9, 10],
    degreeNames: ['1', '2', 'b3', '4', '5', '6', 'b7'],
  },
  mixolydian: {
    id: 'mixolydian',
    name: 'Mixolydian',
    intervals: [0, 2, 4, 5, 7, 9, 10],
    degreeNames: ['1', '2', '3', '4', '5', '6', 'b7'],
  },
  phrygian: {
    id: 'phrygian',
    name: 'Phrygian',
    intervals: [0, 1, 3, 5, 7, 8, 10],
    degreeNames: ['1', 'b2', 'b3', '4', '5', 'b6', 'b7'],
  },
  lydian: {
    id: 'lydian',
    name: 'Lydian',
    intervals: [0, 2, 4, 6, 7, 9, 11],
    degreeNames: ['1', '2', '3', '#4', '5', '6', '7'],
  },
  locrian: {
    id: 'locrian',
    name: 'Locrian',
    intervals: [0, 1, 3, 5, 6, 8, 10],
    degreeNames: ['1', 'b2', 'b3', '4', 'b5', 'b6', 'b7'],
  },
};

export interface ScaleNote {
  noteName: NoteName;
  degreeName: string;
  interval: number;
  isRoot: boolean;
}

export function getScaleNotes(rootNote: NoteName, scaleDef: ScaleDefinition): ScaleNote[] {
  const rootIndex = NOTE_NAMES.indexOf(rootNote);
  return scaleDef.intervals.map((interval, i) => {
    const noteIndex = (rootIndex + interval) % 12;
    return {
      noteName: NOTE_NAMES[noteIndex],
      degreeName: scaleDef.degreeNames[i],
      interval,
      isRoot: i === 0,
    };
  });
}

/**
 * Scale Pattern / Position Generator for Guitar
 * Generates an ordered playable sequence of notes across the neck in a given position/box.
 */
export interface ScaleExerciseTarget {
  index: number;
  stringNumber: number;
  fret: number;
  noteName: NoteName;
  octave: number;
  scientificName: string;
  degreeName: string;
  isRoot: boolean;
}

export function generateScaleSequence(
  rootNote: NoteName,
  scaleDef: ScaleDefinition,
  positionBox: number = 1, // 1 to 5 (CAGED / pentatonic boxes)
  patternDirection: 'ascending' | 'descending' | 'both' = 'both',
  tuning: GuitarTuning = GUITAR_TUNINGS.standard
): ScaleExerciseTarget[] {
  const scaleNotes = getScaleNotes(rootNote, scaleDef);
  const scaleNoteMap = new Map<NoteName, ScaleNote>();
  scaleNotes.forEach((sn) => scaleNoteMap.set(sn.noteName, sn));

  // Determine fret window based on root note and box position for the instrument
  const sortedStrings = [...tuning.strings].sort((a, b) => b.stringNumber - a.stringNumber);
  const lowestString = sortedStrings[0] || tuning.strings[0];
  const rootIndex = NOTE_NAMES.indexOf(rootNote);
  const lowestStringRootIndex = NOTE_NAMES.indexOf(lowestString.noteName);
  const lowestStringRootFret = ((rootIndex - lowestStringRootIndex) % 12 + 12) % 12;
  
  // Calculate start fret for box 1-5
  const boxOffsets = [0, 2, 5, 7, 9];
  const startFret = Math.max(0, (lowestStringRootFret + boxOffsets[(positionBox - 1) % 5]) % 12);
  const fretMin = startFret === 0 ? 0 : Math.max(0, startFret - 1);
  const fretMax = fretMin + 4; // 4-fret or 5-fret box span

  // Collect all notes within the box from lowest string to highest
  const candidates: ScaleExerciseTarget[] = [];

  for (const str of sortedStrings) {
    const s = str.stringNumber;
    for (let f = fretMin; f <= fretMax; f++) {
      const pos = getFretboardNote(s, f, tuning);
      if (scaleNoteMap.has(pos.noteName)) {
        const info = scaleNoteMap.get(pos.noteName)!;
        candidates.push({
          index: 0,
          stringNumber: s,
          fret: f,
          noteName: pos.noteName,
          octave: pos.octave,
          scientificName: pos.scientificName,
          degreeName: info.degreeName,
          isRoot: info.isRoot,
        });
      }
    }
  }

  // Fallback if narrow box had no notes
  if (candidates.length === 0) {
    for (const str of sortedStrings) {
      const s = str.stringNumber;
      for (let f = 0; f <= 5; f++) {
        const pos = getFretboardNote(s, f, tuning);
        if (scaleNoteMap.has(pos.noteName)) {
          const info = scaleNoteMap.get(pos.noteName)!;
          candidates.push({
            index: 0,
            stringNumber: s,
            fret: f,
            noteName: pos.noteName,
            octave: pos.octave,
            scientificName: pos.scientificName,
            degreeName: info.degreeName,
            isRoot: info.isRoot,
          });
        }
      }
    }
  }

  // Sort candidates by string (descending 6 -> 1) then fret (ascending)
  candidates.sort((a, b) => {
    if (a.stringNumber !== b.stringNumber) return b.stringNumber - a.stringNumber;
    return a.fret - b.fret;
  });

  let sequence: ScaleExerciseTarget[] = [];
  if (patternDirection === 'ascending') {
    sequence = [...candidates];
  } else if (patternDirection === 'descending') {
    sequence = [...candidates].reverse();
  } else {
    // Both: ascending then descending (excluding repeating top note)
    const asc = [...candidates];
    const desc = [...candidates].reverse().slice(1);
    sequence = [...asc, ...desc];
  }

  return sequence.map((item, i) => ({ ...item, index: i }));
}

// -------------------------------------------------------------
// CHORDS
// -------------------------------------------------------------

export interface ChordShape {
  id: string;
  name: string; // e.g. "C Major", "A Minor", "G7"
  root: NoteName;
  type: string; // "Major", "Minor", "7", "maj7", "m7", "sus4", "sus2", "5"
  frets: [number, number, number, number, number, number]; // [s6, s5, s4, s3, s2, s1], -1 means muted/unplayed, 0 is open
  fingers: [number, number, number, number, number, number]; // 0=none, 1=index, 2=middle, 3=ring, 4=pinky
  barre?: { fret: number; fromString: number; toString: number };
  pitchClasses: NoteName[]; // The pitch classes that form the chord
}

export const CHORD_LIBRARY: Record<string, ChordShape> = {
  // Open Chords
  'C': {
    id: 'C',
    name: 'C Major',
    root: 'C',
    type: 'Major',
    frets: [-1, 3, 2, 0, 1, 0],
    fingers: [0, 3, 2, 0, 1, 0],
    pitchClasses: ['C', 'E', 'G'],
  },
  'G': {
    id: 'G',
    name: 'G Major',
    root: 'G',
    type: 'Major',
    frets: [3, 2, 0, 0, 0, 3],
    fingers: [2, 1, 0, 0, 0, 3],
    pitchClasses: ['G', 'B', 'D'],
  },
  'D': {
    id: 'D',
    name: 'D Major',
    root: 'D',
    type: 'Major',
    frets: [-1, -1, 0, 2, 3, 2],
    fingers: [0, 0, 0, 1, 3, 2],
    pitchClasses: ['D', 'F#', 'A'],
  },
  'A': {
    id: 'A',
    name: 'A Major',
    root: 'A',
    type: 'Major',
    frets: [-1, 0, 2, 2, 2, 0],
    fingers: [0, 0, 1, 2, 3, 0],
    pitchClasses: ['A', 'C#', 'E'],
  },
  'E': {
    id: 'E',
    name: 'E Major',
    root: 'E',
    type: 'Major',
    frets: [0, 2, 2, 1, 0, 0],
    fingers: [0, 2, 3, 1, 0, 0],
    pitchClasses: ['E', 'G#', 'B'],
  },
  'Am': {
    id: 'Am',
    name: 'A Minor',
    root: 'A',
    type: 'Minor',
    frets: [-1, 0, 2, 2, 1, 0],
    fingers: [0, 0, 2, 3, 1, 0],
    pitchClasses: ['A', 'C', 'E'],
  },
  'Em': {
    id: 'Em',
    name: 'E Minor',
    root: 'E',
    type: 'Minor',
    frets: [0, 2, 2, 0, 0, 0],
    fingers: [0, 2, 3, 0, 0, 0],
    pitchClasses: ['E', 'G', 'B'],
  },
  'Dm': {
    id: 'Dm',
    name: 'D Minor',
    root: 'D',
    type: 'Minor',
    frets: [-1, -1, 0, 2, 3, 1],
    fingers: [0, 0, 0, 2, 3, 1],
    pitchClasses: ['D', 'F', 'A'],
  },
  'F': {
    id: 'F',
    name: 'F Major (Barre)',
    root: 'F',
    type: 'Major',
    frets: [1, 3, 3, 2, 1, 1],
    fingers: [1, 3, 4, 2, 1, 1],
    barre: { fret: 1, fromString: 6, toString: 1 },
    pitchClasses: ['F', 'A', 'C'],
  },
  'Bm': {
    id: 'Bm',
    name: 'B Minor (Barre)',
    root: 'B',
    type: 'Minor',
    frets: [-1, 2, 4, 4, 3, 2],
    fingers: [0, 1, 3, 4, 2, 1],
    barre: { fret: 2, fromString: 5, toString: 1 },
    pitchClasses: ['B', 'D', 'F#'],
  },
  // 7th Chords
  'C7': {
    id: 'C7',
    name: 'C Dominant 7th',
    root: 'C',
    type: '7',
    frets: [-1, 3, 2, 3, 1, 0],
    fingers: [0, 3, 2, 4, 1, 0],
    pitchClasses: ['C', 'E', 'G', 'A#'],
  },
  'G7': {
    id: 'G7',
    name: 'G Dominant 7th',
    root: 'G',
    type: '7',
    frets: [3, 2, 0, 0, 0, 1],
    fingers: [3, 2, 0, 0, 0, 1],
    pitchClasses: ['G', 'B', 'D', 'F'],
  },
  'D7': {
    id: 'D7',
    name: 'D Dominant 7th',
    root: 'D',
    type: '7',
    frets: [-1, -1, 0, 2, 1, 2],
    fingers: [0, 0, 0, 2, 1, 3],
    pitchClasses: ['D', 'F#', 'A', 'C'],
  },
  'A7': {
    id: 'A7',
    name: 'A Dominant 7th',
    root: 'A',
    type: '7',
    frets: [-1, 0, 2, 0, 2, 0],
    fingers: [0, 0, 2, 0, 3, 0],
    pitchClasses: ['A', 'C#', 'E', 'G'],
  },
  'E7': {
    id: 'E7',
    name: 'E Dominant 7th',
    root: 'E',
    type: '7',
    frets: [0, 2, 0, 1, 0, 0],
    fingers: [0, 2, 0, 1, 0, 0],
    pitchClasses: ['E', 'G#', 'B', 'D'],
  },
  'Cmaj7': {
    id: 'Cmaj7',
    name: 'C Major 7th',
    root: 'C',
    type: 'maj7',
    frets: [-1, 3, 2, 0, 0, 0],
    fingers: [0, 3, 2, 0, 0, 0],
    pitchClasses: ['C', 'E', 'G', 'B'],
  },
  'Fmaj7': {
    id: 'Fmaj7',
    name: 'F Major 7th',
    root: 'F',
    type: 'maj7',
    frets: [-1, -1, 3, 2, 1, 0],
    fingers: [0, 0, 3, 2, 1, 0],
    pitchClasses: ['F', 'A', 'C', 'E'],
  },
};

export interface ChordProgressionDefinition {
  id: string;
  name: string;
  description: string;
  romanNumerals: string[];
  beatsPerChord: number;
  defaultKey: NoteName;
}

export const COMMON_PROGRESSIONS: ChordProgressionDefinition[] = [
  {
    id: 'pop_4_chord',
    name: 'Pop Progression (I–V–vi–IV)',
    description: 'The ubiquitous 4-chord progression found in hundreds of hits.',
    romanNumerals: ['I', 'V', 'vi', 'IV'],
    beatsPerChord: 4,
    defaultKey: 'G',
  },
  {
    id: 'folk_rock',
    name: 'Classic Folk/Rock (I–IV–V)',
    description: 'Fundamental 3-chord cadence for blues, rock, and folk.',
    romanNumerals: ['I', 'IV', 'V'],
    beatsPerChord: 4,
    defaultKey: 'C',
  },
  {
    id: 'doo_wop',
    name: '50s Doo-Wop (I–vi–IV–V)',
    description: 'Timeless progression popularized in classic ballads and soul.',
    romanNumerals: ['I', 'vi', 'IV', 'V'],
    beatsPerChord: 4,
    defaultKey: 'C',
  },
  {
    id: 'jazz_turnaround',
    name: 'Jazz Cadence (ii–V–I)',
    description: 'Essential jazz standard cadence.',
    romanNumerals: ['ii', 'V', 'I'],
    beatsPerChord: 4,
    defaultKey: 'C',
  },
  {
    id: 'emotional_minor',
    name: 'Emotional Minor (vi–IV–I–V)',
    description: 'Minor-starting modern pop and alternative ballad progression.',
    romanNumerals: ['vi', 'IV', 'I', 'V'],
    beatsPerChord: 4,
    defaultKey: 'G',
  },
  {
    id: 'twelve_bar_blues',
    name: '12-Bar Blues',
    description: 'Traditional 12-bar blues shuffle structure.',
    romanNumerals: ['I', 'I', 'I', 'I', 'IV', 'IV', 'I', 'I', 'V', 'IV', 'I', 'V'],
    beatsPerChord: 4,
    defaultKey: 'A',
  },
];

/**
 * Transpose roman numerals in a major key to chord symbols
 */
export function romanToChord(roman: string, key: NoteName): { chordId: string; shape: ChordShape } {
  const rootIndex = NOTE_NAMES.indexOf(key);
  let semitones = 0;
  let type = 'Major';

  switch (roman) {
    case 'I':
      semitones = 0;
      type = 'Major';
      break;
    case 'ii':
      semitones = 2;
      type = 'Minor';
      break;
    case 'iii':
      semitones = 4;
      type = 'Minor';
      break;
    case 'IV':
      semitones = 5;
      type = 'Major';
      break;
    case 'V':
      semitones = 7;
      type = 'Major';
      break;
    case 'vi':
      semitones = 9;
      type = 'Minor';
      break;
    case 'vii°':
      semitones = 11;
      type = 'Minor';
      break;
    default:
      semitones = 0;
  }

  const targetRoot = NOTE_NAMES[(rootIndex + semitones) % 12];
  const chordId = type === 'Minor' ? `${targetRoot}m` : targetRoot;

  // If in library, return exact shape
  if (CHORD_LIBRARY[chordId]) {
    return { chordId, shape: CHORD_LIBRARY[chordId] };
  }

  // Fallback programmatic chord shape (barre chord or triad)
  const isMinor = type === 'Minor';
  const thirdInterval = isMinor ? 3 : 4;
  const thirdRoot = NOTE_NAMES[(NOTE_NAMES.indexOf(targetRoot) + thirdInterval) % 12];
  const fifthRoot = NOTE_NAMES[(NOTE_NAMES.indexOf(targetRoot) + 7) % 12];

  // Provide a workable movable barre voicing (E-shape barre or A-shape barre)
  const rootMidi = noteToMidi(targetRoot, 2);
  const lowEFret = ((rootMidi - 40) % 12 + 12) % 12;
  const barreFrets: [number, number, number, number, number, number] = isMinor
    ? [lowEFret, lowEFret + 2, lowEFret + 2, lowEFret, lowEFret, lowEFret]
    : [lowEFret, lowEFret + 2, lowEFret + 2, lowEFret + 1, lowEFret, lowEFret];

  const generatedShape: ChordShape = {
    id: chordId,
    name: `${targetRoot} ${type}`,
    root: targetRoot,
    type,
    frets: barreFrets,
    fingers: [1, 3, 4, isMinor ? 1 : 2, 1, 1],
    barre: lowEFret > 0 ? { fret: lowEFret, fromString: 6, toString: 1 } : undefined,
    pitchClasses: [targetRoot, thirdRoot, fifthRoot],
  };

  return { chordId, shape: generatedShape };
}

// -------------------------------------------------------------
// STRUMMING PATTERNS & RHYTHM
// -------------------------------------------------------------

export type StrumStroke = 'down' | 'up' | 'rest' | 'accent';

export interface StrumEvent {
  step: number; // 0, 1, 2, ... within the measure
  beat: number; // 1, 2, 3, 4
  subdivision: string; // "1", "&", "e", "a"
  stroke: StrumStroke;
  isAccented: boolean;
  timeFraction: number; // 0.0 to 1.0 fraction of measure
}

export interface StrummingPattern {
  id: string;
  name: string;
  description: string;
  timeSignature: '4/4' | '3/4' | '6/8';
  subdivisionCount: number; // e.g. 8 for 8th notes, 16 for 16th notes
  defaultBpm: number;
  events: StrumEvent[];
}

export const STRUMMING_PATTERNS: Record<string, StrummingPattern> = {
  quarter_notes: {
    id: 'quarter_notes',
    name: 'Basic Quarter Notes',
    description: 'Steady downstrokes on every quarter beat (1 - 2 - 3 - 4).',
    timeSignature: '4/4',
    subdivisionCount: 4,
    defaultBpm: 60,
    events: [
      { step: 0, beat: 1, subdivision: '1', stroke: 'down', isAccented: true, timeFraction: 0 },
      { step: 1, beat: 2, subdivision: '2', stroke: 'down', isAccented: false, timeFraction: 0.25 },
      { step: 2, beat: 3, subdivision: '3', stroke: 'down', isAccented: false, timeFraction: 0.5 },
      { step: 3, beat: 4, subdivision: '4', stroke: 'down', isAccented: false, timeFraction: 0.75 },
    ],
  },
  alternating_8ths: {
    id: 'alternating_8ths',
    name: 'Alternating Eighth Notes',
    description: 'Continuous down-up strumming (D U D U D U D U).',
    timeSignature: '4/4',
    subdivisionCount: 8,
    defaultBpm: 70,
    events: [
      { step: 0, beat: 1, subdivision: '1', stroke: 'down', isAccented: true, timeFraction: 0 },
      { step: 1, beat: 1, subdivision: '&', stroke: 'up', isAccented: false, timeFraction: 0.125 },
      { step: 2, beat: 2, subdivision: '2', stroke: 'down', isAccented: false, timeFraction: 0.25 },
      { step: 3, beat: 2, subdivision: '&', stroke: 'up', isAccented: false, timeFraction: 0.375 },
      { step: 4, beat: 3, subdivision: '3', stroke: 'down', isAccented: false, timeFraction: 0.5 },
      { step: 5, beat: 3, subdivision: '&', stroke: 'up', isAccented: false, timeFraction: 0.625 },
      { step: 6, beat: 4, subdivision: '4', stroke: 'down', isAccented: false, timeFraction: 0.75 },
      { step: 7, beat: 4, subdivision: '&', stroke: 'up', isAccented: false, timeFraction: 0.875 },
    ],
  },
  folk_rock: {
    id: 'folk_rock',
    name: 'Common Folk / Pop Rock',
    description: 'The essential acoustic pattern: D - D U - U D U.',
    timeSignature: '4/4',
    subdivisionCount: 8,
    defaultBpm: 75,
    events: [
      { step: 0, beat: 1, subdivision: '1', stroke: 'down', isAccented: true, timeFraction: 0 },
      { step: 1, beat: 1, subdivision: '&', stroke: 'rest', isAccented: false, timeFraction: 0.125 },
      { step: 2, beat: 2, subdivision: '2', stroke: 'down', isAccented: false, timeFraction: 0.25 },
      { step: 3, beat: 2, subdivision: '&', stroke: 'up', isAccented: false, timeFraction: 0.375 },
      { step: 4, beat: 3, subdivision: '3', stroke: 'rest', isAccented: false, timeFraction: 0.5 },
      { step: 5, beat: 3, subdivision: '&', stroke: 'up', isAccented: false, timeFraction: 0.625 },
      { step: 6, beat: 4, subdivision: '4', stroke: 'down', isAccented: false, timeFraction: 0.75 },
      { step: 7, beat: 4, subdivision: '&', stroke: 'up', isAccented: false, timeFraction: 0.875 },
    ],
  },
  waltz_3_4: {
    id: 'waltz_3_4',
    name: 'Three-Quarter Waltz',
    description: 'Bass note / downstroke on 1 followed by strum accents on 2 and 3.',
    timeSignature: '3/4',
    subdivisionCount: 6,
    defaultBpm: 80,
    events: [
      { step: 0, beat: 1, subdivision: '1', stroke: 'down', isAccented: true, timeFraction: 0 },
      { step: 1, beat: 1, subdivision: '&', stroke: 'rest', isAccented: false, timeFraction: 1 / 6 },
      { step: 2, beat: 2, subdivision: '2', stroke: 'down', isAccented: false, timeFraction: 2 / 6 },
      { step: 3, beat: 2, subdivision: '&', stroke: 'up', isAccented: false, timeFraction: 3 / 6 },
      { step: 4, beat: 3, subdivision: '3', stroke: 'down', isAccented: false, timeFraction: 4 / 6 },
      { step: 5, beat: 3, subdivision: '&', stroke: 'up', isAccented: false, timeFraction: 5 / 6 },
    ],
  },
};

// -------------------------------------------------------------
// TRAVIS PICKING PATTERNS & CHORD VOICINGS
// -------------------------------------------------------------

export type PickingFinger = 'P' | 'I' | 'M' | 'A';
export type PickingRole = 'root' | 'alt_bass' | 'bass2' | 'treble_g' | 'treble_b' | 'treble_e';

export interface TravisNoteHit {
  finger: PickingFinger;
  role: PickingRole;
  isAccented?: boolean;
  isSyncopated?: boolean;
}

export interface TravisStep {
  step: number; // 0..7 (8 eighth-note subdivisions in 4/4)
  beat: number; // 1, 2, 3, 4
  subdivision: string; // '1', '&', '2', '&', '3', '&', '4', '&'
  timeFraction: number; // 0.0 .. 0.875
  hits: TravisNoteHit[]; // empty = let ring / rest
}

export interface TravisPattern {
  id: string;
  level: 1 | 2 | 3 | 4 | 5 | 6;
  levelLabel: string;
  name: string;
  subtitle: string;
  description: string;
  coachingTip: string;
  defaultBpm: number;
  steps: TravisStep[];
}

export interface TravisChordShape {
  id: string;
  name: string;
  chordId: string;
  roleStrings: {
    root: number;     // 6, 5, or 4
    alt_bass: number; // 5 or 4
    bass2: number;    // 6, 5, or 4
    treble_g: number; // 3
    treble_b: number; // 2
    treble_e: number; // 1
  };
  frets: [number, number, number, number, number, number]; // string 6 -> string 1
}

export interface TravisProgression {
  id: string;
  name: string;
  style: string;
  description: string;
  chords: string[]; // IDs in TRAVIS_CHORDS
  defaultBarsPerChord?: number;
}

export const TRAVIS_CHORDS: Record<string, TravisChordShape> = {
  C: {
    id: 'C',
    name: 'C Major',
    chordId: 'C',
    roleStrings: { root: 5, alt_bass: 4, bass2: 5, treble_g: 3, treble_b: 2, treble_e: 1 },
    frets: [-1, 3, 2, 0, 1, 0],
  },
  Cmaj7: {
    id: 'Cmaj7',
    name: 'C Major 7th',
    chordId: 'Cmaj7',
    roleStrings: { root: 5, alt_bass: 4, bass2: 5, treble_g: 3, treble_b: 2, treble_e: 1 },
    frets: [-1, 3, 2, 0, 0, 0],
  },
  C7: {
    id: 'C7',
    name: 'C7',
    chordId: 'C7',
    roleStrings: { root: 5, alt_bass: 4, bass2: 5, treble_g: 3, treble_b: 2, treble_e: 1 },
    frets: [-1, 3, 2, 3, 1, 0],
  },
  G: {
    id: 'G',
    name: 'G Major',
    chordId: 'G',
    roleStrings: { root: 6, alt_bass: 4, bass2: 5, treble_g: 3, treble_b: 2, treble_e: 1 },
    frets: [3, 2, 0, 0, 0, 3],
  },
  G7: {
    id: 'G7',
    name: 'G7',
    chordId: 'G7',
    roleStrings: { root: 6, alt_bass: 4, bass2: 5, treble_g: 3, treble_b: 2, treble_e: 1 },
    frets: [3, 2, 0, 0, 0, 1],
  },
  Am: {
    id: 'Am',
    name: 'A Minor',
    chordId: 'Am',
    roleStrings: { root: 5, alt_bass: 4, bass2: 5, treble_g: 3, treble_b: 2, treble_e: 1 },
    frets: [-1, 0, 2, 2, 1, 0],
  },
  A: {
    id: 'A',
    name: 'A Major',
    chordId: 'A',
    roleStrings: { root: 5, alt_bass: 4, bass2: 5, treble_g: 3, treble_b: 2, treble_e: 1 },
    frets: [-1, 0, 2, 2, 2, 0],
  },
  A7: {
    id: 'A7',
    name: 'A7',
    chordId: 'A7',
    roleStrings: { root: 5, alt_bass: 4, bass2: 5, treble_g: 3, treble_b: 2, treble_e: 1 },
    frets: [-1, 0, 2, 0, 2, 0],
  },
  Em: {
    id: 'Em',
    name: 'E Minor',
    chordId: 'Em',
    roleStrings: { root: 6, alt_bass: 4, bass2: 5, treble_g: 3, treble_b: 2, treble_e: 1 },
    frets: [0, 2, 2, 0, 0, 0],
  },
  E: {
    id: 'E',
    name: 'E Major',
    chordId: 'E',
    roleStrings: { root: 6, alt_bass: 4, bass2: 5, treble_g: 3, treble_b: 2, treble_e: 1 },
    frets: [0, 2, 2, 1, 0, 0],
  },
  E7: {
    id: 'E7',
    name: 'E7',
    chordId: 'E7',
    roleStrings: { root: 6, alt_bass: 4, bass2: 5, treble_g: 3, treble_b: 2, treble_e: 1 },
    frets: [0, 2, 0, 1, 0, 0],
  },
  D: {
    id: 'D',
    name: 'D Major',
    chordId: 'D',
    roleStrings: { root: 4, alt_bass: 5, bass2: 4, treble_g: 3, treble_b: 2, treble_e: 1 },
    frets: [-1, 0, 0, 2, 3, 2],
  },
  Dm: {
    id: 'Dm',
    name: 'D Minor',
    chordId: 'Dm',
    roleStrings: { root: 4, alt_bass: 5, bass2: 4, treble_g: 3, treble_b: 2, treble_e: 1 },
    frets: [-1, 0, 0, 2, 3, 1],
  },
  D7: {
    id: 'D7',
    name: 'D7',
    chordId: 'D7',
    roleStrings: { root: 4, alt_bass: 5, bass2: 4, treble_g: 3, treble_b: 2, treble_e: 1 },
    frets: [-1, 0, 0, 2, 1, 2],
  },
  F: {
    id: 'F',
    name: 'F Major',
    chordId: 'F',
    roleStrings: { root: 6, alt_bass: 4, bass2: 5, treble_g: 3, treble_b: 2, treble_e: 1 },
    frets: [1, 3, 3, 2, 1, 1],
  },
};

export const TRAVIS_PROGRESSIONS: Record<string, TravisProgression> = {
  folk_ballad: {
    id: 'folk_ballad',
    name: 'Folk Ballad (C → G → Am → Em)',
    style: 'Folk Classic',
    description: 'Classic 4-bar acoustic progression shifting smoothly between 5th-string and 6th-string bass roots.',
    chords: ['C', 'G', 'Am', 'Em'],
  },
  pop_folk_g: {
    id: 'pop_folk_g',
    name: 'Key of G Standard (G → D → Em → C)',
    style: 'Acoustic Pop',
    description: 'Essential 4-chord progression jumping across 6th, 4th, and 5th-string thumb roots.',
    chords: ['G', 'D', 'Em', 'C'],
  },
  country_roll: {
    id: 'country_roll',
    name: 'Country Boom-Chick (G → C → D7 → G)',
    style: 'Country',
    description: 'Traditional country turnaround alternating 6th, 5th, and 4th-string bass roots with a D7 resolve.',
    chords: ['G', 'C', 'D7', 'G'],
  },
  dust_classic: {
    id: 'dust_classic',
    name: 'Smooth Anchor Walk (C → Cmaj7 → Am → G)',
    style: 'Fingerstyle Classic',
    description: 'Minimal left-hand movement so you can lock in your right-hand picking flow while shifting chords.',
    chords: ['C', 'Cmaj7', 'Am', 'G'],
  },
  fifties_turnaround: {
    id: 'fifties_turnaround',
    name: '50s Turnaround (C → Am → F → G7)',
    style: 'Classic Ballad',
    description: 'Beloved I–vi–IV–V7 acoustic cadence practicing clean shifts into and out of F Major.',
    chords: ['C', 'Am', 'F', 'G7'],
  },
  piedmont_8bar: {
    id: 'piedmont_8bar',
    name: 'Freight Train 8-Bar (C → G7 → C → E7 → F → C → G7 → C)',
    style: 'Piedmont Blues',
    description: 'Iconic 8-bar Piedmont fingerpicking progression combining open C, E7, F, and G7.',
    chords: ['C', 'G7', 'C', 'E7', 'F', 'C', 'G7', 'C'],
  },
  country_blues_a: {
    id: 'country_blues_a',
    name: 'Travis Blues in A (A → D → E7 → A)',
    style: 'Country Blues',
    description: 'Classic Merle Travis / Chet Atkins boom-chick groove alternating A, D, and E7.',
    chords: ['A', 'D', 'E7', 'A'],
  },
  minor_circle: {
    id: 'minor_circle',
    name: 'Minor Folk Cycle (Am → Dm → G → C)',
    style: 'Minor Folk',
    description: 'Expressive minor acoustic cycle coordinating 5th, 4th, and 6th-string bass roots.',
    chords: ['Am', 'Dm', 'G', 'C'],
  },
  ragtime_loop: {
    id: 'ragtime_loop',
    name: 'Ragtime Turnaround (Am → C → D → E7)',
    style: 'Ragtime',
    description: 'Earthy fingerstyle progression ideal for syncopated Travis grooves.',
    chords: ['Am', 'C', 'D', 'E7'],
  },
  single: {
    id: 'single',
    name: 'Single Chord Drill (Stay Steady)',
    style: 'Right-Hand Focus',
    description: 'Focus purely on right-hand thumb & finger independence without left-hand chord changes.',
    chords: [],
  },
};

export const TRAVIS_PATTERNS: Record<string, TravisPattern> = {
  thumb_basics: {
    id: 'thumb_basics',
    level: 1,
    levelLabel: 'Level 1 • Basics',
    name: 'Alternating Thumb Motor',
    subtitle: 'Steady Quarter-Note Boom-Chick Bass',
    description: 'Build an automatic, rock-steady thumb (P) alternating between the root bass string and the 4th string on beats 1–2–3–4.',
    coachingTip: 'Keep your thumb moving like a pendulum on every quarter beat. Rest your fingers lightly on the treble strings without plucking yet.',
    defaultBpm: 60,
    steps: [
      { step: 0, beat: 1, subdivision: '1', timeFraction: 0, hits: [{ finger: 'P', role: 'root', isAccented: true }] },
      { step: 1, beat: 1, subdivision: '&', timeFraction: 0.125, hits: [] },
      { step: 2, beat: 2, subdivision: '2', timeFraction: 0.25, hits: [{ finger: 'P', role: 'alt_bass' }] },
      { step: 3, beat: 2, subdivision: '&', timeFraction: 0.375, hits: [] },
      { step: 4, beat: 3, subdivision: '3', timeFraction: 0.5, hits: [{ finger: 'P', role: 'root' }] },
      { step: 5, beat: 3, subdivision: '&', timeFraction: 0.625, hits: [] },
      { step: 6, beat: 4, subdivision: '4', timeFraction: 0.75, hits: [{ finger: 'P', role: 'alt_bass' }] },
      { step: 7, beat: 4, subdivision: '&', timeFraction: 0.875, hits: [] },
    ],
  },
  pinch_and_thumb: {
    id: 'pinch_and_thumb',
    level: 2,
    levelLabel: 'Level 2 • Foundation',
    name: 'Pinch & Alternating Thumb',
    subtitle: 'Simultaneous Bass + Treble on Beats 1 & 3',
    description: 'Add your Middle (M) and Index (I) fingers as clean simultaneous pinches on beats 1 and 3 while keeping the alternating thumb intact.',
    coachingTip: 'Pinch P + M together on Beat 1, and P + I together on Beat 3. Avoid flaming (staggering) the pinch.',
    defaultBpm: 64,
    steps: [
      { step: 0, beat: 1, subdivision: '1', timeFraction: 0, hits: [{ finger: 'P', role: 'root', isAccented: true }, { finger: 'M', role: 'treble_b', isAccented: true }] },
      { step: 1, beat: 1, subdivision: '&', timeFraction: 0.125, hits: [] },
      { step: 2, beat: 2, subdivision: '2', timeFraction: 0.25, hits: [{ finger: 'P', role: 'alt_bass' }] },
      { step: 3, beat: 2, subdivision: '&', timeFraction: 0.375, hits: [] },
      { step: 4, beat: 3, subdivision: '3', timeFraction: 0.5, hits: [{ finger: 'P', role: 'root' }, { finger: 'I', role: 'treble_g' }] },
      { step: 5, beat: 3, subdivision: '&', timeFraction: 0.625, hits: [] },
      { step: 6, beat: 4, subdivision: '4', timeFraction: 0.75, hits: [{ finger: 'P', role: 'alt_bass' }] },
      { step: 7, beat: 4, subdivision: '&', timeFraction: 0.875, hits: [] },
    ],
  },
  straight_arpeggio: {
    id: 'straight_arpeggio',
    level: 3,
    levelLabel: 'Level 3 • Independence',
    name: 'Straight Inside-Out 8ths',
    subtitle: 'Thumb on Beats, Fingers on Off-Beats (&)',
    description: 'Separate your thumb from your fingers: Thumb plays every downbeat (1, 2, 3, 4) while Index (I) and Middle (M) answer on every "&".',
    coachingTip: 'Count "1 & 2 & 3 & 4 &" aloud. Your thumb owns the numbers; your I and M fingers own the "&" upbeats.',
    defaultBpm: 68,
    steps: [
      { step: 0, beat: 1, subdivision: '1', timeFraction: 0, hits: [{ finger: 'P', role: 'root', isAccented: true }] },
      { step: 1, beat: 1, subdivision: '&', timeFraction: 0.125, hits: [{ finger: 'I', role: 'treble_g' }] },
      { step: 2, beat: 2, subdivision: '2', timeFraction: 0.25, hits: [{ finger: 'P', role: 'alt_bass' }] },
      { step: 3, beat: 2, subdivision: '&', timeFraction: 0.375, hits: [{ finger: 'M', role: 'treble_b' }] },
      { step: 4, beat: 3, subdivision: '3', timeFraction: 0.5, hits: [{ finger: 'P', role: 'bass2' }] },
      { step: 5, beat: 3, subdivision: '&', timeFraction: 0.625, hits: [{ finger: 'I', role: 'treble_g' }] },
      { step: 6, beat: 4, subdivision: '4', timeFraction: 0.75, hits: [{ finger: 'P', role: 'alt_bass' }] },
      { step: 7, beat: 4, subdivision: '&', timeFraction: 0.875, hits: [{ finger: 'M', role: 'treble_b' }] },
    ],
  },
  classic_travis: {
    id: 'classic_travis',
    level: 4,
    levelLabel: 'Level 4 • Classic Groove',
    name: 'Classic Travis Box Pattern',
    subtitle: 'Beat-1 Pinch + Breathing Space on 1&',
    description: 'The quintessential fingerpicking pattern ("Dust in the Wind" / Folk staple): start with a Beat-1 pinch, let 1& breathe, then roll P-I-P-M-P-I.',
    coachingTip: 'Do not rush past the rest on "1 &"! Letting the Beat-1 pinch ring for a full quarter-beat gives the pattern its signature lilt.',
    defaultBpm: 72,
    steps: [
      { step: 0, beat: 1, subdivision: '1', timeFraction: 0, hits: [{ finger: 'P', role: 'root', isAccented: true }, { finger: 'M', role: 'treble_b', isAccented: true }] },
      { step: 1, beat: 1, subdivision: '&', timeFraction: 0.125, hits: [] },
      { step: 2, beat: 2, subdivision: '2', timeFraction: 0.25, hits: [{ finger: 'P', role: 'alt_bass' }] },
      { step: 3, beat: 2, subdivision: '&', timeFraction: 0.375, hits: [{ finger: 'I', role: 'treble_g' }] },
      { step: 4, beat: 3, subdivision: '3', timeFraction: 0.5, hits: [{ finger: 'P', role: 'bass2' }] },
      { step: 5, beat: 3, subdivision: '&', timeFraction: 0.625, hits: [{ finger: 'M', role: 'treble_b' }] },
      { step: 6, beat: 4, subdivision: '4', timeFraction: 0.75, hits: [{ finger: 'P', role: 'alt_bass' }] },
      { step: 7, beat: 4, subdivision: '&', timeFraction: 0.875, hits: [{ finger: 'I', role: 'treble_g' }] },
    ],
  },
  syncopated_anticipation: {
    id: 'syncopated_anticipation',
    level: 5,
    levelLabel: 'Level 5 • Syncopation',
    name: 'Syncopated Melody Anticipation',
    subtitle: 'Off-Beat Accents Tied Across Beats 3 & 1',
    description: 'Introduce real syncopation: the melody leaps to the high E string (A) on "2 &" and accents "4 &", ringing over the steady thumb downbeats.',
    coachingTip: 'Lean slightly into the highlighted off-beat treble notes (2& and 4&) so the melody floats ahead of the beat while your thumb stays grounded.',
    defaultBpm: 74,
    steps: [
      { step: 0, beat: 1, subdivision: '1', timeFraction: 0, hits: [{ finger: 'P', role: 'root', isAccented: true }, { finger: 'M', role: 'treble_b' }] },
      { step: 1, beat: 1, subdivision: '&', timeFraction: 0.125, hits: [{ finger: 'I', role: 'treble_g' }] },
      { step: 2, beat: 2, subdivision: '2', timeFraction: 0.25, hits: [{ finger: 'P', role: 'alt_bass' }] },
      { step: 3, beat: 2, subdivision: '&', timeFraction: 0.375, hits: [{ finger: 'A', role: 'treble_e', isSyncopated: true, isAccented: true }] },
      { step: 4, beat: 3, subdivision: '3', timeFraction: 0.5, hits: [{ finger: 'P', role: 'bass2' }] },
      { step: 5, beat: 3, subdivision: '&', timeFraction: 0.625, hits: [{ finger: 'I', role: 'treble_g' }] },
      { step: 6, beat: 4, subdivision: '4', timeFraction: 0.75, hits: [{ finger: 'P', role: 'alt_bass' }] },
      { step: 7, beat: 4, subdivision: '&', timeFraction: 0.875, hits: [{ finger: 'M', role: 'treble_b', isSyncopated: true, isAccented: true }] },
    ],
  },
  merle_ragtime_syncopation: {
    id: 'merle_ragtime_syncopation',
    level: 6,
    levelLabel: 'Level 6 • Complex Syncopation',
    name: 'Ragtime 3-Finger Syncopation',
    subtitle: 'Walking Bass + Inner Pinch & Cross-Beat Melody',
    description: 'Full Merle Travis / Chet Atkins style independence: uses P-I-M-A, off-beat melodic pushes on 2&, 3&, and 4&, plus a mid-bar inner pinch on beat 4.',
    coachingTip: 'Keep the thumb relaxed and consistent across Root → 4th → Bass2 → 4th. Notice how the Beat-4 inner pinch (P+I) sets up the final syncopated "4 &".',
    defaultBpm: 76,
    steps: [
      { step: 0, beat: 1, subdivision: '1', timeFraction: 0, hits: [{ finger: 'P', role: 'root', isAccented: true }, { finger: 'A', role: 'treble_e', isAccented: true }] },
      { step: 1, beat: 1, subdivision: '&', timeFraction: 0.125, hits: [{ finger: 'I', role: 'treble_g' }] },
      { step: 2, beat: 2, subdivision: '2', timeFraction: 0.25, hits: [{ finger: 'P', role: 'alt_bass' }] },
      { step: 3, beat: 2, subdivision: '&', timeFraction: 0.375, hits: [{ finger: 'M', role: 'treble_b', isSyncopated: true, isAccented: true }] },
      { step: 4, beat: 3, subdivision: '3', timeFraction: 0.5, hits: [{ finger: 'P', role: 'bass2' }] },
      { step: 5, beat: 3, subdivision: '&', timeFraction: 0.625, hits: [{ finger: 'A', role: 'treble_e', isSyncopated: true }] },
      { step: 6, beat: 4, subdivision: '4', timeFraction: 0.75, hits: [{ finger: 'P', role: 'alt_bass' }, { finger: 'I', role: 'treble_g' }] },
      { step: 7, beat: 4, subdivision: '&', timeFraction: 0.875, hits: [{ finger: 'M', role: 'treble_b', isSyncopated: true, isAccented: true }] },
    ],
  },
};

export function resolveTravisHit(
  chord: TravisChordShape,
  role: PickingRole,
  tuning: GuitarTuning = GUITAR_TUNINGS.standard
): { stringNumber: number; fret: number; noteName: NoteName; octave: number; scientificName: string } {
  const stringNumber = chord.roleStrings[role];
  const fretIdx = 6 - stringNumber; // index 0 = string 6, index 5 = string 1
  const rawFret = chord.frets[fretIdx];
  const fret = rawFret >= 0 ? rawFret : 0;
  const pos = getFretboardNote(stringNumber, fret, tuning);
  return {
    stringNumber,
    fret,
    noteName: pos.noteName,
    octave: pos.octave,
    scientificName: pos.scientificName,
  };
}

