import {
  NOTE_NAMES,
  getFretboardNote,
  GUITAR_TUNINGS,
  type NoteName,
} from './musicTheory.ts';

export type ChordQuality =
  | 'Major'
  | 'Minor'
  | '7'
  | 'maj7'
  | 'm7'
  | 'sus4'
  | 'sus2'
  | 'add9'
  | '5';

export const CHORD_QUALITY_OPTIONS: Array<{ id: ChordQuality | 'all'; label: string }> = [
  { id: 'all', label: 'All Types' },
  { id: 'Major', label: 'Major' },
  { id: 'Minor', label: 'Minor' },
  { id: '7', label: 'Dom 7th' },
  { id: 'maj7', label: 'Major 7th' },
  { id: 'm7', label: 'Minor 7th' },
  { id: 'sus4', label: 'sus4' },
  { id: 'sus2', label: 'sus2' },
  { id: 'add9', label: 'add9' },
  { id: '5', label: 'Power (5)' },
];

export interface ChordVoicing {
  id: string;
  label: string;
  cagedForm?: string; // e.g. 'Open', 'E-Shape', 'A-Shape', 'C-Shape', 'D-Shape', 'G-Shape', 'Compact'
  isStandard: boolean;
  frets: [number, number, number, number, number, number]; // [s6, s5, s4, s3, s2, s1], -1 = muted, 0 = open
  fingers: [number, number, number, number, number, number]; // 0 = open/muted, 1..4 = index..pinky
  barre?: { fret: number; fromString: number; toString: number };
  notes?: string; // Brief ergonomic or harmonic tip
}

export interface ChordChartEntry {
  id: string; // e.g., 'C', 'Am', 'F#m7'
  symbol: string; // e.g., 'C', 'Am', 'G7'
  name: string; // e.g., 'C Major', 'A Minor'
  root: NoteName;
  quality: ChordQuality;
  pitchClasses: NoteName[];
  voicings: ChordVoicing[];
}

const QUALITY_INTERVALS: Record<ChordQuality, number[]> = {
  Major: [0, 4, 7],
  Minor: [0, 3, 7],
  '7': [0, 4, 7, 10],
  maj7: [0, 4, 7, 11],
  m7: [0, 3, 7, 10],
  sus4: [0, 5, 7],
  sus2: [0, 2, 7],
  add9: [0, 2, 4, 7],
  '5': [0, 7],
};

const QUALITY_SUFFIX: Record<ChordQuality, string> = {
  Major: '',
  Minor: 'm',
  '7': '7',
  maj7: 'maj7',
  m7: 'm7',
  sus4: 'sus4',
  sus2: 'sus2',
  add9: 'add9',
  '5': '5',
};

const QUALITY_FULL_NAME: Record<ChordQuality, string> = {
  Major: 'Major',
  Minor: 'Minor',
  '7': 'Dominant 7th',
  maj7: 'Major 7th',
  m7: 'Minor 7th',
  sus4: 'Suspended 4th',
  sus2: 'Suspended 2nd',
  add9: 'Add 9',
  '5': 'Power Chord',
};

function getPitchClasses(root: NoteName, quality: ChordQuality): NoteName[] {
  const rootIdx = NOTE_NAMES.indexOf(root);
  return QUALITY_INTERVALS[quality].map(
    (semi) => NOTE_NAMES[(rootIdx + semi) % 12]
  );
}

/**
 * Curated standard open shapes & beloved alternative fingerings for common guitar chords.
 * The first voicing in each array is always the canonical Standard shape.
 */
const CURATED_VOICINGS: Record<string, ChordVoicing[]> = {
  C: [
    {
      id: 'C-std',
      label: 'Standard Open',
      cagedForm: 'Open C',
      isStandard: true,
      frets: [-1, 3, 2, 0, 1, 0],
      fingers: [0, 3, 2, 0, 1, 0],
      notes: 'Classic 5-string open voicing with C in the bass.',
    },
    {
      id: 'C-bass-g',
      label: 'Full 6-String (C/G)',
      cagedForm: 'Open C',
      isStandard: false,
      frets: [3, 3, 2, 0, 1, 0],
      fingers: [3, 4, 2, 0, 1, 0],
      notes: 'Adds low G on string 6 for a thicker acoustic strum.',
    },
    {
      id: 'C-a-barre',
      label: 'A-Shape Barre (3fr)',
      cagedForm: 'A-Shape',
      isStandard: false,
      frets: [-1, 3, 5, 5, 5, 3],
      fingers: [0, 1, 2, 3, 4, 1],
      barre: { fret: 3, fromString: 5, toString: 1 },
      notes: 'Compact mid-neck barre rooted on the 5th string.',
    },
    {
      id: 'C-e-barre',
      label: 'E-Shape Barre (8fr)',
      cagedForm: 'E-Shape',
      isStandard: false,
      frets: [8, 10, 10, 9, 8, 8],
      fingers: [1, 3, 4, 2, 1, 1],
      barre: { fret: 8, fromString: 6, toString: 1 },
      notes: 'Full 6-string high barre rooted at the 8th fret.',
    },
  ],
  G: [
    {
      id: 'G-std',
      label: 'Standard Open',
      cagedForm: 'Open G',
      isStandard: true,
      frets: [3, 2, 0, 0, 0, 3],
      fingers: [2, 1, 0, 0, 0, 3],
      notes: 'Traditional 3-finger open G with bright open B string.',
    },
    {
      id: 'G-4finger',
      label: '4-Finger Folk / Rock G',
      cagedForm: 'Open G',
      isStandard: false,
      frets: [3, 2, 0, 0, 3, 3],
      fingers: [2, 1, 0, 0, 3, 4],
      notes: 'Doubles the D on string 2; pairs smoothly with Cadd9 and D.',
    },
    {
      id: 'G-e-barre',
      label: 'E-Shape Barre (3fr)',
      cagedForm: 'E-Shape',
      isStandard: false,
      frets: [3, 5, 5, 4, 3, 3],
      fingers: [1, 3, 4, 2, 1, 1],
      barre: { fret: 3, fromString: 6, toString: 1 },
      notes: 'Punchy movable barre with tight muting control.',
    },
    {
      id: 'G-a-barre',
      label: 'A-Shape Barre (10fr)',
      cagedForm: 'A-Shape',
      isStandard: false,
      frets: [-1, 10, 12, 12, 12, 10],
      fingers: [0, 1, 2, 3, 4, 1],
      barre: { fret: 10, fromString: 5, toString: 1 },
      notes: 'Bright upper-register voicing for layered guitar parts.',
    },
  ],
  D: [
    {
      id: 'D-std',
      label: 'Standard Open',
      cagedForm: 'Open D',
      isStandard: true,
      frets: [-1, -1, 0, 2, 3, 2],
      fingers: [0, 0, 0, 1, 3, 2],
      notes: 'Bright 4-string open voicing; keep strings 5 and 6 muted.',
    },
    {
      id: 'D-c-shape',
      label: 'C-Shape Movable (2fr)',
      cagedForm: 'C-Shape',
      isStandard: false,
      frets: [-1, 5, 4, 2, 3, 2],
      fingers: [0, 4, 3, 1, 2, 1],
      barre: { fret: 2, fromString: 3, toString: 1 },
      notes: 'Rich CAGED voicing bridging open D and the 5th-fret barre.',
    },
    {
      id: 'D-a-barre',
      label: 'A-Shape Barre (5fr)',
      cagedForm: 'A-Shape',
      isStandard: false,
      frets: [-1, 5, 7, 7, 7, 5],
      fingers: [0, 1, 2, 3, 4, 1],
      barre: { fret: 5, fromString: 5, toString: 1 },
      notes: 'Full 5-string mid-neck barre rooted on fret 5.',
    },
    {
      id: 'D-e-barre',
      label: 'E-Shape Barre (10fr)',
      cagedForm: 'E-Shape',
      isStandard: false,
      frets: [10, 12, 12, 11, 10, 10],
      fingers: [1, 3, 4, 2, 1, 1],
      barre: { fret: 10, fromString: 6, toString: 1 },
      notes: 'High-fret 6-string barre voicing.',
    },
  ],
  A: [
    {
      id: 'A-std',
      label: 'Standard Open (1-2-3)',
      cagedForm: 'Open A',
      isStandard: true,
      frets: [-1, 0, 2, 2, 2, 0],
      fingers: [0, 0, 1, 2, 3, 0],
      notes: 'Stacked fingers 1-2-3 along fret 2 with open A and E strings.',
    },
    {
      id: 'A-folk',
      label: 'Compact Open (2-1-3)',
      cagedForm: 'Open A',
      isStandard: false,
      frets: [-1, 0, 2, 2, 2, 0],
      fingers: [0, 0, 2, 1, 3, 0],
      notes: 'Index tucked between middle & ring; faster switch from D or E.',
    },
    {
      id: 'A-e-barre',
      label: 'E-Shape Barre (5fr)',
      cagedForm: 'E-Shape',
      isStandard: false,
      frets: [5, 7, 7, 6, 5, 5],
      fingers: [1, 3, 4, 2, 1, 1],
      barre: { fret: 5, fromString: 6, toString: 1 },
      notes: 'Classic 5th-fret full barre chord.',
    },
    {
      id: 'A-d-triad',
      label: 'D-Shape Triad (7fr)',
      cagedForm: 'D-Shape',
      isStandard: false,
      frets: [-1, -1, 7, 9, 10, 9],
      fingers: [0, 0, 1, 2, 4, 3],
      notes: 'Crisp upper-string voicing ideal for funk or second guitar.',
    },
  ],
  E: [
    {
      id: 'E-std',
      label: 'Standard Open',
      cagedForm: 'Open E',
      isStandard: true,
      frets: [0, 2, 2, 1, 0, 0],
      fingers: [0, 2, 3, 1, 0, 0],
      notes: 'Resonant 6-string open chord; basis for the movable E-barre.',
    },
    {
      id: 'E-c-shape',
      label: 'C-Shape Movable (4fr)',
      cagedForm: 'C-Shape',
      isStandard: false,
      frets: [-1, 7, 6, 4, 5, 4],
      fingers: [0, 4, 3, 1, 2, 1],
      barre: { fret: 4, fromString: 3, toString: 1 },
      notes: 'Sweet mid-neck voicing highlighting the G# major 3rd.',
    },
    {
      id: 'E-a-barre',
      label: 'A-Shape Barre (7fr)',
      cagedForm: 'A-Shape',
      isStandard: false,
      frets: [-1, 7, 9, 9, 9, 7],
      fingers: [0, 1, 2, 3, 4, 1],
      barre: { fret: 7, fromString: 5, toString: 1 },
      notes: '7th-fret A-shape barre rooted on string 5.',
    },
    {
      id: 'E-d-shape',
      label: 'D-Shape Triad (2fr)',
      cagedForm: 'D-Shape',
      isStandard: false,
      frets: [-1, -1, 2, 4, 5, 4],
      fingers: [0, 0, 1, 2, 4, 3],
      notes: 'Tight 4-string triad around frets 2–5.',
    },
  ],
  F: [
    {
      id: 'F-std',
      label: 'Standard Full Barre (1fr)',
      cagedForm: 'E-Shape',
      isStandard: true,
      frets: [1, 3, 3, 2, 1, 1],
      fingers: [1, 3, 4, 2, 1, 1],
      barre: { fret: 1, fromString: 6, toString: 1 },
      notes: 'Standard 1st-fret barre chord using E-shape geometry.',
    },
    {
      id: 'F-easy',
      label: 'Easy 4-String Shape',
      cagedForm: 'Compact',
      isStandard: false,
      frets: [-1, -1, 3, 2, 1, 1],
      fingers: [0, 0, 3, 2, 1, 1],
      barre: { fret: 1, fromString: 2, toString: 1 },
      notes: 'Mini-barre on only strings 1 & 2; lighter left-hand grip.',
    },
    {
      id: 'F-c-shape',
      label: 'C-Shape Movable (5fr)',
      cagedForm: 'C-Shape',
      isStandard: false,
      frets: [-1, 8, 7, 5, 6, 5],
      fingers: [0, 4, 3, 1, 2, 1],
      barre: { fret: 5, fromString: 3, toString: 1 },
      notes: 'Warm mid-neck C-shape voicing at the 5th–8th frets.',
    },
    {
      id: 'F-a-barre',
      label: 'A-Shape Barre (8fr)',
      cagedForm: 'A-Shape',
      isStandard: false,
      frets: [-1, 8, 10, 10, 10, 8],
      fingers: [0, 1, 2, 3, 4, 1],
      barre: { fret: 8, fromString: 5, toString: 1 },
      notes: '8th-fret barre on strings 5–1.',
    },
  ],
  Am: [
    {
      id: 'Am-std',
      label: 'Standard Open',
      cagedForm: 'Open Am',
      isStandard: true,
      frets: [-1, 0, 2, 2, 1, 0],
      fingers: [0, 0, 2, 3, 1, 0],
      notes: 'Foundational open minor chord rooted on the open A string.',
    },
    {
      id: 'Am-em-barre',
      label: 'Em-Shape Barre (5fr)',
      cagedForm: 'E-Shape',
      isStandard: false,
      frets: [5, 7, 7, 5, 5, 5],
      fingers: [1, 3, 4, 1, 1, 1],
      barre: { fret: 5, fromString: 6, toString: 1 },
      notes: 'Full 6-string minor barre at the 5th fret.',
    },
    {
      id: 'Am-dm-shape',
      label: 'Dm-Shape Triad (7fr)',
      cagedForm: 'D-Shape',
      isStandard: false,
      frets: [-1, -1, 7, 9, 10, 8],
      fingers: [0, 0, 1, 2, 4, 3],
      notes: 'High-register 4-string minor voicing.',
    },
  ],
  Em: [
    {
      id: 'Em-std',
      label: 'Standard Open',
      cagedForm: 'Open Em',
      isStandard: true,
      frets: [0, 2, 2, 0, 0, 0],
      fingers: [0, 2, 3, 0, 0, 0],
      notes: 'Full 6-string open Em using fingers 2 & 3 (easy barre prep).',
    },
    {
      id: 'Em-alt12',
      label: 'Open (1-2 Grip)',
      cagedForm: 'Open Em',
      isStandard: false,
      frets: [0, 2, 2, 0, 0, 0],
      fingers: [0, 1, 2, 0, 0, 0],
      notes: 'Index & middle grip for quick switches to G or Am.',
    },
    {
      id: 'Em-am-barre',
      label: 'Am-Shape Barre (7fr)',
      cagedForm: 'A-Shape',
      isStandard: false,
      frets: [-1, 7, 9, 9, 8, 7],
      fingers: [0, 1, 3, 4, 2, 1],
      barre: { fret: 7, fromString: 5, toString: 1 },
      notes: 'Tight mid-neck barre rooted on string 5, fret 7.',
    },
    {
      id: 'Em-dm-shape',
      label: 'Dm-Shape Triad (2fr)',
      cagedForm: 'D-Shape',
      isStandard: false,
      frets: [-1, -1, 2, 4, 5, 3],
      fingers: [0, 0, 1, 3, 4, 2],
      notes: 'Compact 4-string voicing around frets 2–5.',
    },
  ],
  Dm: [
    {
      id: 'Dm-std',
      label: 'Standard Open',
      cagedForm: 'Open Dm',
      isStandard: true,
      frets: [-1, -1, 0, 2, 3, 1],
      fingers: [0, 0, 0, 2, 3, 1],
      notes: 'Classic 4-string open Dm voicing.',
    },
    {
      id: 'Dm-pinky',
      label: 'Open (1-2-4 Grip)',
      cagedForm: 'Open Dm',
      isStandard: false,
      frets: [-1, -1, 0, 2, 3, 1],
      fingers: [0, 0, 0, 2, 4, 1],
      notes: 'Using pinky on fret 3 avoids stretching the ring finger.',
    },
    {
      id: 'Dm-am-barre',
      label: 'Am-Shape Barre (5fr)',
      cagedForm: 'A-Shape',
      isStandard: false,
      frets: [-1, 5, 7, 7, 6, 5],
      fingers: [0, 1, 3, 4, 2, 1],
      barre: { fret: 5, fromString: 5, toString: 1 },
      notes: '5th-fret barre on strings 5–1.',
    },
    {
      id: 'Dm-em-barre',
      label: 'Em-Shape Barre (10fr)',
      cagedForm: 'E-Shape',
      isStandard: false,
      frets: [10, 12, 12, 10, 10, 10],
      fingers: [1, 3, 4, 1, 1, 1],
      barre: { fret: 10, fromString: 6, toString: 1 },
      notes: 'Full 6-string high barre at fret 10.',
    },
  ],
  C7: [
    {
      id: 'C7-std',
      label: 'Standard Open',
      cagedForm: 'Open C7',
      isStandard: true,
      frets: [-1, 3, 2, 3, 1, 0],
      fingers: [0, 3, 2, 4, 1, 0],
      notes: 'Adds Bb on string 3 fret 3 to standard open C.',
    },
    {
      id: 'C7-a-barre',
      label: 'A7-Shape Barre (3fr)',
      cagedForm: 'A-Shape',
      isStandard: false,
      frets: [-1, 3, 5, 3, 5, 3],
      fingers: [0, 1, 3, 1, 4, 1],
      barre: { fret: 3, fromString: 5, toString: 1 },
      notes: 'Punchy movable dom7 barre.',
    },
    {
      id: 'C7-e-barre',
      label: 'E7-Shape Barre (8fr)',
      cagedForm: 'E-Shape',
      isStandard: false,
      frets: [8, 10, 8, 9, 8, 8],
      fingers: [1, 3, 1, 2, 1, 1],
      barre: { fret: 8, fromString: 6, toString: 1 },
      notes: '6-string blues barre at fret 8.',
    },
  ],
  G7: [
    {
      id: 'G7-std',
      label: 'Standard Open',
      cagedForm: 'Open G7',
      isStandard: true,
      frets: [3, 2, 0, 0, 0, 1],
      fingers: [3, 2, 0, 0, 0, 1],
      notes: 'Classic turnaround chord leading cleanly back to C.',
    },
    {
      id: 'G7-e-barre',
      label: 'E7-Shape Barre (3fr)',
      cagedForm: 'E-Shape',
      isStandard: false,
      frets: [3, 5, 3, 4, 3, 3],
      fingers: [1, 3, 1, 2, 1, 1],
      barre: { fret: 3, fromString: 6, toString: 1 },
      notes: 'Full 6-string 3rd-fret barre.',
    },
    {
      id: 'G7-shell',
      label: 'Compact Jazz Shell (3fr)',
      cagedForm: 'Shell',
      isStandard: false,
      frets: [3, -1, 3, 4, 3, -1],
      fingers: [1, 0, 2, 4, 3, 0],
      notes: 'Root–b7–3rd voicing without muddying the 5th.',
    },
  ],
  D7: [
    {
      id: 'D7-std',
      label: 'Standard Open',
      cagedForm: 'Open D7',
      isStandard: true,
      frets: [-1, -1, 0, 2, 1, 2],
      fingers: [0, 0, 0, 2, 1, 3],
      notes: 'Inverted triangle on strings 1–3 with open D bass.',
    },
    {
      id: 'D7-c7-shape',
      label: 'C7-Shape Movable (3fr)',
      cagedForm: 'C-Shape',
      isStandard: false,
      frets: [-1, 5, 4, 5, 3, -1],
      fingers: [0, 3, 2, 4, 1, 0],
      notes: 'Warm jazz/swing C7 shape shifted up to D.',
    },
    {
      id: 'D7-a-barre',
      label: 'A7-Shape Barre (5fr)',
      cagedForm: 'A-Shape',
      isStandard: false,
      frets: [-1, 5, 7, 5, 7, 5],
      fingers: [0, 1, 3, 1, 4, 1],
      barre: { fret: 5, fromString: 5, toString: 1 },
      notes: '5th-fret A7 barre voicing.',
    },
  ],
  A7: [
    {
      id: 'A7-std',
      label: 'Standard Open (2-3)',
      cagedForm: 'Open A7',
      isStandard: true,
      frets: [-1, 0, 2, 0, 2, 0],
      fingers: [0, 0, 2, 0, 3, 0],
      notes: 'Open G string provides the dominant b7.',
    },
    {
      id: 'A7-high-g',
      label: 'Open w/ High G (3fr)',
      cagedForm: 'Open A7',
      isStandard: false,
      frets: [-1, 0, 2, 2, 2, 3],
      fingers: [0, 0, 1, 1, 1, 2],
      barre: { fret: 2, fromString: 4, toString: 2 },
      notes: 'Places the b7 cleanly on top on string 1.',
    },
    {
      id: 'A7-e-barre',
      label: 'E7-Shape Barre (5fr)',
      cagedForm: 'E-Shape',
      isStandard: false,
      frets: [5, 7, 5, 6, 5, 5],
      fingers: [1, 3, 1, 2, 1, 1],
      barre: { fret: 5, fromString: 6, toString: 1 },
      notes: 'Full 6-string blues barre.',
    },
  ],
  E7: [
    {
      id: 'E7-std',
      label: 'Standard Open (2-Finger)',
      cagedForm: 'Open E7',
      isStandard: true,
      frets: [0, 2, 0, 1, 0, 0],
      fingers: [0, 2, 0, 1, 0, 0],
      notes: 'Open D string gives an effortless bluesy E7.',
    },
    {
      id: 'E7-4finger',
      label: '4-Finger Open (High D)',
      cagedForm: 'Open E7',
      isStandard: false,
      frets: [0, 2, 2, 1, 3, 0],
      fingers: [0, 2, 3, 1, 4, 0],
      notes: 'Richer open voicing adding the b7 on the B string.',
    },
    {
      id: 'E7-a-barre',
      label: 'A7-Shape Barre (7fr)',
      cagedForm: 'A-Shape',
      isStandard: false,
      frets: [-1, 7, 9, 7, 9, 7],
      fingers: [0, 1, 3, 1, 4, 1],
      barre: { fret: 7, fromString: 5, toString: 1 },
      notes: '7th-fret movable dom7 barre.',
    },
  ],
  Cmaj7: [
    {
      id: 'Cmaj7-std',
      label: 'Standard Open',
      cagedForm: 'Open Cmaj7',
      isStandard: true,
      frets: [-1, 3, 2, 0, 0, 0],
      fingers: [0, 3, 2, 0, 0, 0],
      notes: 'Two-finger open voicing; lift index from standard C.',
    },
    {
      id: 'Cmaj7-a-barre',
      label: 'A-Shape Barre (3fr)',
      cagedForm: 'A-Shape',
      isStandard: false,
      frets: [-1, 3, 5, 4, 5, 3],
      fingers: [0, 1, 3, 2, 4, 1],
      barre: { fret: 3, fromString: 5, toString: 1 },
      notes: 'Lush movable maj7 shape rooted on fret 3.',
    },
    {
      id: 'Cmaj7-shell',
      label: 'Jazz 4-String (8fr)',
      cagedForm: 'Shell',
      isStandard: false,
      frets: [8, -1, 9, 9, 8, -1],
      fingers: [1, 0, 3, 4, 2, 0],
      notes: 'Warm low-register jazz voicing.',
    },
  ],
  Fmaj7: [
    {
      id: 'Fmaj7-std',
      label: 'Standard Open (4-String)',
      cagedForm: 'Open Fmaj7',
      isStandard: true,
      frets: [-1, -1, 3, 2, 1, 0],
      fingers: [0, 0, 3, 2, 1, 0],
      notes: 'Shimmering open high E adds the major 7th.',
    },
    {
      id: 'Fmaj7-c-bass',
      label: '5-String Fmaj7/C',
      cagedForm: 'Open',
      isStandard: false,
      frets: [-1, 3, 3, 2, 1, 0],
      fingers: [0, 3, 4, 2, 1, 0],
      notes: 'Rich fuller voicing with C in the bass.',
    },
    {
      id: 'Fmaj7-a-barre',
      label: 'A-Shape Barre (8fr)',
      cagedForm: 'A-Shape',
      isStandard: false,
      frets: [-1, 8, 10, 9, 10, 8],
      fingers: [0, 1, 3, 2, 4, 1],
      barre: { fret: 8, fromString: 5, toString: 1 },
      notes: '8th-fret movable maj7 barre.',
    },
  ],
  Gmaj7: [
    {
      id: 'Gmaj7-std',
      label: 'Standard Open',
      cagedForm: 'Open Gmaj7',
      isStandard: true,
      frets: [3, 2, 0, 0, 0, 2],
      fingers: [3, 2, 0, 0, 0, 1],
      notes: 'F# on string 1 creates an airy dreamy resonance.',
    },
    {
      id: 'Gmaj7-jazz',
      label: 'Compact Jazz (3fr)',
      cagedForm: 'Shell',
      isStandard: false,
      frets: [3, -1, 4, 4, 3, -1],
      fingers: [1, 0, 3, 4, 2, 0],
      notes: 'Clean muted-fifth jazz grip.',
    },
  ],
  Dmaj7: [
    {
      id: 'Dmaj7-std',
      label: 'Standard Open (Mini Barre)',
      cagedForm: 'Open Dmaj7',
      isStandard: true,
      frets: [-1, -1, 0, 2, 2, 2],
      fingers: [0, 0, 0, 1, 1, 1],
      barre: { fret: 2, fromString: 3, toString: 1 },
      notes: 'Single-finger mini barre across strings 1–3 at fret 2.',
    },
    {
      id: 'Dmaj7-a-barre',
      label: 'A-Shape Barre (5fr)',
      cagedForm: 'A-Shape',
      isStandard: false,
      frets: [-1, 5, 7, 6, 7, 5],
      fingers: [0, 1, 3, 2, 4, 1],
      barre: { fret: 5, fromString: 5, toString: 1 },
      notes: '5th-fret movable maj7 voicing.',
    },
  ],
  Amaj7: [
    {
      id: 'Amaj7-std',
      label: 'Standard Open',
      cagedForm: 'Open Amaj7',
      isStandard: true,
      frets: [-1, 0, 2, 1, 2, 0],
      fingers: [0, 0, 2, 1, 3, 0],
      notes: 'G# on string 3 fret 1 adds warm maj7 color.',
    },
    {
      id: 'Amaj7-jazz',
      label: 'Compact Jazz (5fr)',
      cagedForm: 'Shell',
      isStandard: false,
      frets: [5, -1, 6, 6, 5, -1],
      fingers: [1, 0, 3, 4, 2, 0],
      notes: 'Clean 5th-fret jazz voicing.',
    },
  ],
  Am7: [
    {
      id: 'Am7-std',
      label: 'Standard Open',
      cagedForm: 'Open Am7',
      isStandard: true,
      frets: [-1, 0, 2, 0, 1, 0],
      fingers: [0, 0, 2, 0, 1, 0],
      notes: 'Two-finger open Am7; open G string rings as b7.',
    },
    {
      id: 'Am7-em7-barre',
      label: 'Em7-Shape Barre (5fr)',
      cagedForm: 'E-Shape',
      isStandard: false,
      frets: [5, 7, 5, 5, 5, 5],
      fingers: [1, 3, 1, 1, 1, 1],
      barre: { fret: 5, fromString: 6, toString: 1 },
      notes: 'Full 6-string minor 7th barre.',
    },
  ],
  Em7: [
    {
      id: 'Em7-std',
      label: 'Standard Open (1-Finger)',
      cagedForm: 'Open Em7',
      isStandard: true,
      frets: [0, 2, 0, 0, 0, 0],
      fingers: [0, 1, 0, 0, 0, 0],
      notes: 'One finger on A string fret 2 with five open strings.',
    },
    {
      id: 'Em7-oasis',
      label: '4-Finger Modern Pop Em7',
      cagedForm: 'Open Em7',
      isStandard: false,
      frets: [0, 2, 2, 0, 3, 3],
      fingers: [0, 1, 2, 0, 3, 4],
      notes: 'Anchors D & G on top strings for Wonderwall-style progressions.',
    },
    {
      id: 'Em7-am7-barre',
      label: 'Am7-Shape Barre (7fr)',
      cagedForm: 'A-Shape',
      isStandard: false,
      frets: [-1, 7, 9, 7, 8, 7],
      fingers: [0, 1, 3, 1, 2, 1],
      barre: { fret: 7, fromString: 5, toString: 1 },
      notes: '7th-fret movable m7 barre.',
    },
  ],
  Dm7: [
    {
      id: 'Dm7-std',
      label: 'Standard Open',
      cagedForm: 'Open Dm7',
      isStandard: true,
      frets: [-1, -1, 0, 2, 1, 1],
      fingers: [0, 0, 0, 2, 1, 1],
      barre: { fret: 1, fromString: 2, toString: 1 },
      notes: 'Mini-barre on strings 1–2 at fret 1 with open D.',
    },
    {
      id: 'Dm7-am7-barre',
      label: 'Am7-Shape Barre (5fr)',
      cagedForm: 'A-Shape',
      isStandard: false,
      frets: [-1, 5, 7, 5, 6, 5],
      fingers: [0, 1, 3, 1, 2, 1],
      barre: { fret: 5, fromString: 5, toString: 1 },
      notes: '5th-fret movable m7 barre.',
    },
  ],
  Dsus4: [
    {
      id: 'Dsus4-std',
      label: 'Standard Open',
      cagedForm: 'Open Dsus4',
      isStandard: true,
      frets: [-1, -1, 0, 2, 3, 3],
      fingers: [0, 0, 0, 1, 3, 4],
      notes: 'Add pinky to fret 3 of string 1 from open D.',
    },
    {
      id: 'Dsus4-a-barre',
      label: 'Asus4-Shape Barre (5fr)',
      cagedForm: 'A-Shape',
      isStandard: false,
      frets: [-1, 5, 7, 7, 8, 5],
      fingers: [0, 1, 2, 3, 4, 1],
      barre: { fret: 5, fromString: 5, toString: 1 },
      notes: '5th-fret movable sus4 barre.',
    },
  ],
  Dsus2: [
    {
      id: 'Dsus2-std',
      label: 'Standard Open',
      cagedForm: 'Open Dsus2',
      isStandard: true,
      frets: [-1, -1, 0, 2, 3, 0],
      fingers: [0, 0, 0, 1, 3, 0],
      notes: 'Lift middle finger from open D so high E rings freely.',
    },
    {
      id: 'Dsus2-a-barre',
      label: 'Asus2-Shape Barre (5fr)',
      cagedForm: 'A-Shape',
      isStandard: false,
      frets: [-1, 5, 7, 7, 5, 5],
      fingers: [0, 1, 3, 4, 1, 1],
      barre: { fret: 5, fromString: 5, toString: 1 },
      notes: '5th-fret movable sus2 barre.',
    },
  ],
  Asus4: [
    {
      id: 'Asus4-std',
      label: 'Standard Open',
      cagedForm: 'Open Asus4',
      isStandard: true,
      frets: [-1, 0, 2, 2, 3, 0],
      fingers: [0, 0, 1, 2, 4, 0],
      notes: 'Slide ring/pinky to fret 3 on string 2 from open A.',
    },
    {
      id: 'Asus4-e-barre',
      label: 'Esus4-Shape Barre (5fr)',
      cagedForm: 'E-Shape',
      isStandard: false,
      frets: [5, 7, 7, 7, 5, 5],
      fingers: [1, 2, 3, 4, 1, 1],
      barre: { fret: 5, fromString: 6, toString: 1 },
      notes: '5th-fret full 6-string sus4 barre.',
    },
  ],
  Asus2: [
    {
      id: 'Asus2-std',
      label: 'Standard Open',
      cagedForm: 'Open Asus2',
      isStandard: true,
      frets: [-1, 0, 2, 2, 0, 0],
      fingers: [0, 0, 1, 2, 0, 0],
      notes: 'Open B and high E create wide atmospheric sustain.',
    },
    {
      id: 'Asus2-d-triad',
      label: 'Stacked 5ths & Drone (7fr)',
      cagedForm: 'Open/High',
      isStandard: false,
      frets: [-1, 0, 7, 9, 0, 0],
      fingers: [0, 0, 1, 3, 0, 0],
      notes: 'Open B & E ring over high 5ths (fret 7–9) for huge sustain.',
    },
  ],
  Esus4: [
    {
      id: 'Esus4-std',
      label: 'Standard Open',
      cagedForm: 'Open Esus4',
      isStandard: true,
      frets: [0, 2, 2, 2, 0, 0],
      fingers: [0, 2, 3, 4, 0, 0],
      notes: 'Adds A on string 3 fret 2 to standard open E.',
    },
    {
      id: 'Esus4-a-barre',
      label: 'Asus4-Shape Barre (7fr)',
      cagedForm: 'A-Shape',
      isStandard: false,
      frets: [-1, 7, 9, 9, 10, 7],
      fingers: [0, 1, 2, 3, 4, 1],
      barre: { fret: 7, fromString: 5, toString: 1 },
      notes: '7th-fret movable sus4 barre.',
    },
  ],
  Cadd9: [
    {
      id: 'Cadd9-std',
      label: 'Standard Open (Folk)',
      cagedForm: 'Open Cadd9',
      isStandard: true,
      frets: [-1, 3, 2, 0, 3, 3],
      fingers: [0, 2, 1, 0, 3, 4],
      notes: 'Shares fingers 3 & 4 with 4-finger G for instant changes.',
    },
    {
      id: 'Cadd9-open-e',
      label: 'Open High E String',
      cagedForm: 'Open Cadd9',
      isStandard: false,
      frets: [-1, 3, 2, 0, 3, 0],
      fingers: [0, 2, 1, 0, 3, 0],
      notes: 'Lets open high E ring out for a brighter major 3rd top note.',
    },
  ],
  Gadd9: [
    {
      id: 'Gadd9-std',
      label: 'Standard Open',
      cagedForm: 'Open Gadd9',
      isStandard: true,
      frets: [3, 0, 0, 2, 0, 3],
      fingers: [2, 0, 0, 1, 0, 3],
      notes: 'Puts the A (9th) on string 3 fret 2.',
    },
    {
      id: 'Gadd9-spread',
      label: 'Open Chiming Gadd9',
      cagedForm: 'Open/Spread',
      isStandard: false,
      frets: [3, 2, 0, 2, 0, 3],
      fingers: [2, 1, 0, 3, 0, 4],
      notes: 'Full 6-string voicing combining B (3rd) with A (9th).',
    },
  ],
};

function eRootFret(root: NoteName): number {
  // Low E = E (index 4). Ensure movable barre starts at >= 1 if root === 'E' (use 12? or 0 open; prefer 1..12)
  const raw = (NOTE_NAMES.indexOf(root) - NOTE_NAMES.indexOf('E') + 12) % 12;
  return raw === 0 ? 12 : raw;
}

function aRootFret(root: NoteName): number {
  // A string = A (index 9)
  const raw = (NOTE_NAMES.indexOf(root) - NOTE_NAMES.indexOf('A') + 12) % 12;
  return raw === 0 ? 12 : raw;
}

function dRootFret(root: NoteName): number {
  // D string = D (index 2)
  const raw = (NOTE_NAMES.indexOf(root) - NOTE_NAMES.indexOf('D') + 12) % 12;
  return raw === 0 ? 12 : raw;
}

function buildMovableVoicings(root: NoteName, quality: ChordQuality, hasCurated: boolean): ChordVoicing[] {
  const eFret = eRootFret(root);
  const aFret = aRootFret(root);
  const dFret = dRootFret(root);
  const prefix = `${root}${QUALITY_SUFFIX[quality]}`;
  const markFirstStd = !hasCurated;

  switch (quality) {
    case 'Major':
      return [
        {
          id: `${prefix}-e-barre`,
          label: `E-Shape Barre (${eFret}fr)`,
          cagedForm: 'E-Shape',
          isStandard: markFirstStd,
          frets: [eFret, eFret + 2, eFret + 2, eFret + 1, eFret, eFret],
          fingers: [1, 3, 4, 2, 1, 1],
          barre: { fret: eFret, fromString: 6, toString: 1 },
          notes: `6-string E-shape barre rooted on string 6, fret ${eFret}.`,
        },
        {
          id: `${prefix}-a-barre`,
          label: `A-Shape Barre (${aFret}fr)`,
          cagedForm: 'A-Shape',
          isStandard: false,
          frets: [-1, aFret, aFret + 2, aFret + 2, aFret + 2, aFret],
          fingers: [0, 1, 2, 3, 4, 1],
          barre: { fret: aFret, fromString: 5, toString: 1 },
          notes: `5-string A-shape barre rooted on string 5, fret ${aFret}.`,
        },
        {
          id: `${prefix}-d-triad`,
          label: `D-Shape Triad (${dFret}fr)`,
          cagedForm: 'D-Shape',
          isStandard: false,
          frets: [-1, -1, dFret, dFret + 2, dFret + 3, dFret + 2],
          fingers: [0, 0, 1, 2, 4, 3],
          notes: `Upper 4-string triad rooted on string 4, fret ${dFret}.`,
        },
      ];

    case 'Minor':
      return [
        {
          id: `${prefix}-em-barre`,
          label: `Em-Shape Barre (${eFret}fr)`,
          cagedForm: 'E-Shape',
          isStandard: markFirstStd,
          frets: [eFret, eFret + 2, eFret + 2, eFret, eFret, eFret],
          fingers: [1, 3, 4, 1, 1, 1],
          barre: { fret: eFret, fromString: 6, toString: 1 },
          notes: `6-string minor barre rooted on string 6, fret ${eFret}.`,
        },
        {
          id: `${prefix}-am-barre`,
          label: `Am-Shape Barre (${aFret}fr)`,
          cagedForm: 'A-Shape',
          isStandard: false,
          frets: [-1, aFret, aFret + 2, aFret + 2, aFret + 1, aFret],
          fingers: [0, 1, 3, 4, 2, 1],
          barre: { fret: aFret, fromString: 5, toString: 1 },
          notes: `5-string minor barre rooted on string 5, fret ${aFret}.`,
        },
        {
          id: `${prefix}-dm-triad`,
          label: `Dm-Shape Triad (${dFret}fr)`,
          cagedForm: 'D-Shape',
          isStandard: false,
          frets: [-1, -1, dFret, dFret + 2, dFret + 3, dFret + 1],
          fingers: [0, 0, 1, 3, 4, 2],
          notes: `Compact 4-string minor shape rooted on fret ${dFret}.`,
        },
      ];

    case '7':
      return [
        {
          id: `${prefix}-e7-barre`,
          label: `E7-Shape Barre (${eFret}fr)`,
          cagedForm: 'E-Shape',
          isStandard: markFirstStd,
          frets: [eFret, eFret + 2, eFret, eFret + 1, eFret, eFret],
          fingers: [1, 3, 1, 2, 1, 1],
          barre: { fret: eFret, fromString: 6, toString: 1 },
          notes: `Full 6-string dominant 7th barre at fret ${eFret}.`,
        },
        {
          id: `${prefix}-a7-barre`,
          label: `A7-Shape Barre (${aFret}fr)`,
          cagedForm: 'A-Shape',
          isStandard: false,
          frets: [-1, aFret, aFret + 2, aFret, aFret + 2, aFret],
          fingers: [0, 1, 3, 1, 4, 1],
          barre: { fret: aFret, fromString: 5, toString: 1 },
          notes: `5-string dominant 7th barre at fret ${aFret}.`,
        },
        {
          id: `${prefix}-shell`,
          label: `Jazz Shell (${eFret}fr)`,
          cagedForm: 'Shell',
          isStandard: false,
          frets: [eFret, -1, eFret, eFret + 1, eFret, -1],
          fingers: [1, 0, 2, 4, 3, 0],
          notes: `Root–b7–3rd shell grip for clean jazz/comping.`,
        },
      ];

    case 'maj7':
      return [
        {
          id: `${prefix}-amaj7-barre`,
          label: `Amaj7-Shape Barre (${aFret}fr)`,
          cagedForm: 'A-Shape',
          isStandard: markFirstStd,
          frets: [-1, aFret, aFret + 2, aFret + 1, aFret + 2, aFret],
          fingers: [0, 1, 3, 2, 4, 1],
          barre: { fret: aFret, fromString: 5, toString: 1 },
          notes: `Rich 5-string major 7th barre rooted on fret ${aFret}.`,
        },
        {
          id: `${prefix}-emaj7-shell`,
          label: `6th-String Jazz (${eFret}fr)`,
          cagedForm: 'Shell',
          isStandard: false,
          frets: [eFret, -1, eFret + 1, eFret + 1, eFret, -1],
          fingers: [1, 0, 3, 4, 2, 0],
          notes: `Smooth jazz/neo-soul grip skipping the A and high E strings.`,
        },
        {
          id: `${prefix}-dmaj7-triad`,
          label: `Dmaj7-Shape Triad (${dFret}fr)`,
          cagedForm: 'D-Shape',
          isStandard: false,
          frets: [-1, -1, dFret, dFret + 2, dFret + 2, dFret + 2],
          fingers: [0, 0, 1, 2, 3, 4],
          notes: `Bright 4-string upper triad starting at fret ${dFret}.`,
        },
      ];

    case 'm7':
      return [
        {
          id: `${prefix}-em7-barre`,
          label: `Em7-Shape Barre (${eFret}fr)`,
          cagedForm: 'E-Shape',
          isStandard: markFirstStd,
          frets: [eFret, eFret + 2, eFret, eFret, eFret, eFret],
          fingers: [1, 3, 1, 1, 1, 1],
          barre: { fret: eFret, fromString: 6, toString: 1 },
          notes: `Full 6-string minor 7th barre at fret ${eFret}.`,
        },
        {
          id: `${prefix}-am7-barre`,
          label: `Am7-Shape Barre (${aFret}fr)`,
          cagedForm: 'A-Shape',
          isStandard: false,
          frets: [-1, aFret, aFret + 2, aFret, aFret + 1, aFret],
          fingers: [0, 1, 3, 1, 2, 1],
          barre: { fret: aFret, fromString: 5, toString: 1 },
          notes: `5-string minor 7th barre at fret ${aFret}.`,
        },
        {
          id: `${prefix}-jazz-m7`,
          label: `Compact Jazz Grip (${eFret}fr)`,
          cagedForm: 'Shell',
          isStandard: false,
          frets: [eFret, -1, eFret, eFret, eFret, -1],
          fingers: [1, 0, 2, 3, 4, 0],
          notes: `Root–b7–b3–5 compact thumb-free minor 7th grip.`,
        },
      ];

    case 'sus4':
      return [
        {
          id: `${prefix}-e-sus4`,
          label: `Esus4-Shape Barre (${eFret}fr)`,
          cagedForm: 'E-Shape',
          isStandard: markFirstStd,
          frets: [eFret, eFret + 2, eFret + 2, eFret + 2, eFret, eFret],
          fingers: [1, 2, 3, 4, 1, 1],
          barre: { fret: eFret, fromString: 6, toString: 1 },
          notes: `6-string sus4 barre; lift pinky to resolve down to major.`,
        },
        {
          id: `${prefix}-a-sus4`,
          label: `Asus4-Shape Barre (${aFret}fr)`,
          cagedForm: 'A-Shape',
          isStandard: false,
          frets: [-1, aFret, aFret + 2, aFret + 2, aFret + 3, aFret],
          fingers: [0, 1, 2, 3, 4, 1],
          barre: { fret: aFret, fromString: 5, toString: 1 },
          notes: `5-string sus4 barre rooted on fret ${aFret}.`,
        },
      ];

    case 'sus2':
      return [
        {
          id: `${prefix}-a-sus2`,
          label: `Asus2-Shape Barre (${aFret}fr)`,
          cagedForm: 'A-Shape',
          isStandard: markFirstStd,
          frets: [-1, aFret, aFret + 2, aFret + 2, aFret, aFret],
          fingers: [0, 1, 3, 4, 1, 1],
          barre: { fret: aFret, fromString: 5, toString: 1 },
          notes: `Open-sounding 5-string sus2 barre rooted on fret ${aFret}.`,
        },
        {
          id: `${prefix}-d-sus2`,
          label: `Dsus2-Shape Triad (${dFret}fr)`,
          cagedForm: 'D-Shape',
          isStandard: false,
          frets: [-1, -1, dFret, dFret + 2, dFret + 3, dFret],
          fingers: [0, 0, 1, 2, 4, 1],
          barre: { fret: dFret, fromString: 4, toString: 1 },
          notes: `High 4-string sus2 shape at fret ${dFret}.`,
        },
      ];

    case 'add9': {
      // Movable add9: 6-string spread [eFret, eFret+2, eFret+4, eFret+1, eFret, -1]
      // or compact 5-string A-shape add9: [-1, aFret, aFret+2, aFret+4, aFret+2, -1] (A E B C#)
      // Actually safer/more playable 5-string: [-1, aFret, aFret-1, aFret+1, aFret, -1] when aFret >= 2 (e.g. C: [-1, 3, 2, 5, 3, -1] -> C E G D!)
      const cAdd9Fret = (NOTE_NAMES.indexOf(root) - NOTE_NAMES.indexOf('C') + 12) % 12;
      const movable5 = cAdd9Fret >= 1
        ? {
            id: `${prefix}-c-add9`,
            label: `C-Shape add9 (${cAdd9Fret + 1}fr)`,
            cagedForm: 'C-Shape',
            isStandard: markFirstStd,
            frets: [-1, cAdd9Fret + 3, cAdd9Fret + 2, cAdd9Fret, cAdd9Fret + 3, -1] as [number, number, number, number, number, number],
            fingers: [0, 3, 2, 1, 4, 0] as [number, number, number, number, number, number],
            notes: `Lush 4-string C-shape add9 voicing.`,
          }
        : {
            id: `${prefix}-e-add9`,
            label: `5th-String Spread (${aFret}fr)`,
            cagedForm: 'A-Shape',
            isStandard: markFirstStd,
            frets: [-1, aFret, aFret + 2, aFret + 4, aFret + 2, -1] as [number, number, number, number, number, number],
            fingers: [0, 1, 2, 4, 3, 0] as [number, number, number, number, number, number],
            notes: `Wide stacked 5th + 9th add9 voicing.`,
          };

      return [
        movable5,
        {
          id: `${prefix}-e-add9-alt`,
          label: `6th-String Spread (${eFret}fr)`,
          cagedForm: 'E-Shape',
          isStandard: false,
          frets: [eFret, eFret + 2, eFret + 4, eFret + 1, -1, -1],
          fingers: [1, 2, 4, 1, 0, 0],
          barre: { fret: eFret, fromString: 6, toString: 3 },
          notes: `Police/Andy Summers style wide add9 stretch.`,
        },
      ];
    }

    case '5': {
      const e5Fret = (NOTE_NAMES.indexOf(root) - NOTE_NAMES.indexOf('E') + 12) % 12;
      const a5Fret = (NOTE_NAMES.indexOf(root) - NOTE_NAMES.indexOf('A') + 12) % 12;
      return [
        {
          id: `${prefix}-e5`,
          label: e5Fret === 0 ? '6th-String Open Power' : `6th-String Power (${e5Fret}fr)`,
          cagedForm: 'E5-Shape',
          isStandard: true,
          frets: [e5Fret, e5Fret + 2, e5Fret + 2, -1, -1, -1],
          fingers: e5Fret === 0 ? [0, 1, 2, 0, 0, 0] : [1, 3, 4, 0, 0, 0],
          notes: `Heavy 3-note Root–5th–Octave power chord on strings 6–4.`,
        },
        {
          id: `${prefix}-a5`,
          label: a5Fret === 0 ? '5th-String Open Power' : `5th-String Power (${a5Fret}fr)`,
          cagedForm: 'A5-Shape',
          isStandard: false,
          frets: [-1, a5Fret, a5Fret + 2, a5Fret + 2, -1, -1],
          fingers: a5Fret === 0 ? [0, 0, 1, 2, 0, 0] : [0, 1, 3, 4, 0, 0],
          notes: `Tight Root–5th–Octave power chord on strings 5–3.`,
        },
      ];
    }
  }
}

function mergeVoicings(curated: ChordVoicing[] | undefined, movable: ChordVoicing[]): ChordVoicing[] {
  if (!curated || curated.length === 0) return movable;
  const seenFrets = new Set(curated.map((v) => `${v.frets.join(',')}|${v.fingers.join(',')}`));
  const merged = [...curated];
  for (const m of movable) {
    const key = `${m.frets.join(',')}|${m.fingers.join(',')}`;
    if (!seenFrets.has(key)) {
      merged.push(m);
      seenFrets.add(key);
    }
  }
  return merged;
}

const ALL_QUALITIES: ChordQuality[] = [
  'Major',
  'Minor',
  '7',
  'maj7',
  'm7',
  'sus4',
  'sus2',
  'add9',
  '5',
];

export const ALL_CHORD_CHARTS: ChordChartEntry[] = NOTE_NAMES.flatMap((root) =>
  ALL_QUALITIES.map((quality) => {
    const symbol = `${root}${QUALITY_SUFFIX[quality]}`;
    const curated = CURATED_VOICINGS[symbol];
    const movable = buildMovableVoicings(root, quality, Boolean(curated && curated.length > 0));
    const voicings = mergeVoicings(curated, movable);
    return {
      id: symbol,
      symbol,
      name: `${root} ${QUALITY_FULL_NAME[quality]}`,
      root,
      quality,
      pitchClasses: getPitchClasses(root, quality),
      voicings,
    };
  })
);

/**
 * Curated priority order when viewing "All Roots" so learners immediately see
 * essential open chords first (C, G, D, A, E, F, Am, Em, Dm...) before sharps/flats.
 */
const ESSENTIAL_ROOT_ORDER: NoteName[] = ['C', 'G', 'D', 'A', 'E', 'F', 'B', 'A#', 'D#', 'G#', 'C#', 'F#'];

export function filterChordCharts(options: {
  root?: NoteName | 'all';
  quality?: ChordQuality | 'all';
  query?: string;
}): ChordChartEntry[] {
  const { root = 'all', quality = 'all', query = '' } = options;
  const q = query.trim().toLowerCase();

  const filtered = ALL_CHORD_CHARTS.filter((entry) => {
    if (root !== 'all' && entry.root !== root) return false;
    if (quality !== 'all' && entry.quality !== quality) return false;
    if (q) {
      const hay = `${entry.symbol} ${entry.name} ${entry.quality} ${entry.voicings.map((v) => v.label).join(' ')}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  return [...filtered].sort((a, b) => {
    const ra = ESSENTIAL_ROOT_ORDER.indexOf(a.root);
    const rb = ESSENTIAL_ROOT_ORDER.indexOf(b.root);
    if (ra !== rb) return ra - rb;
    return ALL_QUALITIES.indexOf(a.quality) - ALL_QUALITIES.indexOf(b.quality);
  });
}

/**
 * Computes sounded note pitch classes for a given 6-string voicing on standard tuning.
 */
export function getVoicingSoundedNotes(frets: [number, number, number, number, number, number]): NoteName[] {
  const notes: NoteName[] = [];
  for (let i = 0; i < 6; i++) {
    const fret = frets[i];
    if (fret >= 0) {
      const stringNumber = 6 - i;
      notes.push(getFretboardNote(stringNumber, fret, GUITAR_TUNINGS.standard).noteName);
    }
  }
  return notes;
}

/**
 * Computes SVG fretboard viewport window (`hasNut`, `startFret`, `numFrets`) so any
 * voicing (open or upper-neck barre) renders strictly inside the grid without clipping.
 */
export function getChordDiagramGridWindow(frets: [number, number, number, number, number, number]): {
  hasNut: boolean;
  startFret: number;
  numFrets: number;
} {
  const positive = frets.filter((f) => f > 0);
  if (positive.length === 0) {
    return { hasNut: true, startFret: 1, numFrets: 4 };
  }
  const minFret = Math.min(...positive);
  const maxFret = Math.max(...positive);
  if (maxFret <= 4) {
    return { hasNut: true, startFret: 1, numFrets: 4 };
  }
  return {
    hasNut: false,
    startFret: minFret,
    numFrets: Math.max(4, maxFret - minFret + 1),
  };
}
