/**
 * Practice Storage & Intelligent Recommendation Engine for FretCoach
 * Stores session history, weak spots, custom routines, and generates personalized recommendations.
 */

import { type SessionStats } from './scoring.ts';
import { DEFAULT_SETTINGS, type AudioEngineSettings } from './audioEngine.ts';

export interface PracticeHistoryEntry {
  id: string;
  timestamp: number;
  dateStr: string;
  module: 'scales' | 'fretboard' | 'chords' | 'strumming' | 'travis';
  exerciseName: string;
  mode: 'learn' | 'guided' | 'challenge';
  durationSeconds: number;
  totalAttempts: number;
  correctAttempts: number;
  accuracy: number;
  bestStreak: number;
  bpm?: number;
  mistakes: Record<string, number>;
}

export interface CustomRoutineItem {
  id: string;
  module: 'scales' | 'fretboard' | 'chords' | 'strumming' | 'travis';
  exerciseName: string;
  targetMinutes: number;
  config: Record<string, unknown>;
}

export interface CustomRoutine {
  id: string;
  name: string;
  items: CustomRoutineItem[];
}

export interface PracticeRecommendation {
  id: string;
  title: string;
  reason: string;
  module: 'scales' | 'fretboard' | 'chords' | 'strumming' | 'travis';
  exerciseConfig: Record<string, unknown>;
  priority: 'high' | 'medium' | 'low';
}

const STORAGE_KEY_HISTORY = 'fretcoach_history_v1';
const STORAGE_KEY_SETTINGS = 'fretcoach_settings_v1';
const STORAGE_KEY_ROUTINES = 'fretcoach_routines_v1';

export const DEFAULT_ROUTINES: CustomRoutine[] = [
  {
    id: 'daily_warmup',
    name: 'Daily 20-Min Core Routine',
    items: [
      {
        id: 'w1',
        module: 'fretboard',
        exerciseName: 'Natural Notes Drill',
        targetMinutes: 5,
        config: { subType: 'natural_notes', difficulty: 'beginner' },
      },
      {
        id: 'w2',
        module: 'scales',
        exerciseName: 'A Minor Pentatonic Box 1',
        targetMinutes: 5,
        config: { root: 'A', scaleId: 'minorPentatonic', box: 1, direction: 'both' },
      },
      {
        id: 'w3',
        module: 'chords',
        exerciseName: 'Pop 4-Chord (G - D - Em - C)',
        targetMinutes: 5,
        config: { progressionId: 'pop_4_chord', key: 'G' },
      },
      {
        id: 'w4',
        module: 'strumming',
        exerciseName: 'Common Folk Pattern',
        targetMinutes: 5,
        config: { patternId: 'folk_rock', bpm: 75 },
      },
    ],
  },
];

export function getStoredSettings(): AudioEngineSettings {
  if (typeof window === 'undefined') return DEFAULT_SETTINGS;
  try {
    const raw = localStorage.getItem(STORAGE_KEY_SETTINGS);
    return raw ? { ...DEFAULT_SETTINGS, ...JSON.parse(raw) } : DEFAULT_SETTINGS;
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveStoredSettings(settings: AudioEngineSettings): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY_SETTINGS, JSON.stringify(settings));
  } catch (e) {
    console.error('Failed to save settings:', e);
  }
}

export function getPracticeHistory(): PracticeHistoryEntry[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY_HISTORY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function savePracticeSession(
  stats: SessionStats,
  mode: 'learn' | 'guided' | 'challenge',
  bpm?: number
): PracticeHistoryEntry {
  const history = getPracticeHistory();
  const entry: PracticeHistoryEntry = {
    id: `session_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
    timestamp: Date.now(),
    dateStr: new Date().toLocaleDateString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }),
    module: stats.module,
    exerciseName: stats.exerciseName,
    mode,
    durationSeconds: stats.durationSeconds,
    totalAttempts: stats.totalAttempts,
    correctAttempts: stats.correctAttempts,
    accuracy: stats.accuracy,
    bestStreak: stats.bestStreak,
    bpm,
    mistakes: stats.mistakes,
  };

  history.unshift(entry);
  // Keep up to 100 entries
  if (history.length > 100) history.pop();

  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(STORAGE_KEY_HISTORY, JSON.stringify(history));
    } catch (e) {
      console.error('Failed to save practice history:', e);
    }
  }

  return entry;
}

export function clearPracticeHistory(): void {
  if (typeof window !== 'undefined') {
    localStorage.removeItem(STORAGE_KEY_HISTORY);
  }
}

export function getCustomRoutines(): CustomRoutine[] {
  if (typeof window === 'undefined') return DEFAULT_ROUTINES;
  try {
    const raw = localStorage.getItem(STORAGE_KEY_ROUTINES);
    return raw ? JSON.parse(raw) : DEFAULT_ROUTINES;
  } catch {
    return DEFAULT_ROUTINES;
  }
}

export function saveCustomRoutines(routines: CustomRoutine[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY_ROUTINES, JSON.stringify(routines));
  } catch (e) {
    console.error('Failed to save custom routines:', e);
  }
}

/**
 * Intelligent Recommendation Generator based on historical performance
 */
export function generateRecommendations(): PracticeRecommendation[] {
  const history = getPracticeHistory();
  const recommendations: PracticeRecommendation[] = [];

  // Aggregate mistake tallies
  const mistakeCounts: Record<string, number> = {};
  let totalScaleSessions = 0;
  let totalChordSessions = 0;
  let totalRhythmSessions = 0;
  let totalFretboardSessions = 0;

  history.forEach((h) => {
    if (h.module === 'scales') totalScaleSessions++;
    if (h.module === 'chords') totalChordSessions++;
    if (h.module === 'strumming') totalRhythmSessions++;
    if (h.module === 'fretboard') totalFretboardSessions++;

    Object.entries(h.mistakes || {}).forEach(([key, count]) => {
      mistakeCounts[key] = (mistakeCounts[key] || 0) + count;
    });
  });

  // Find most frequent mistake note
  const sortedMistakes = Object.entries(mistakeCounts).sort((a, b) => b[1] - a[1]);
  if (sortedMistakes.length > 0 && sortedMistakes[0][1] >= 2) {
    const [troubleNote, count] = sortedMistakes[0];
    recommendations.push({
      id: `rec_note_${troubleNote}`,
      title: `Targeted Drill: Focus on ${troubleNote}`,
      reason: `You've missed ${troubleNote} ${count} times across recent sessions. Practice locating it across all strings.`,
      module: 'fretboard',
      exerciseConfig: { targetNote: troubleNote, subType: 'specific_note' },
      priority: 'high',
    });
  }

  // Check scale practice frequency or speed
  const lowAccScale = history.find((h) => h.module === 'scales' && h.accuracy < 75);
  if (lowAccScale) {
    recommendations.push({
      id: `rec_scale_tempo`,
      title: `Slow Down: ${lowAccScale.exerciseName}`,
      reason: `Accuracy was ${lowAccScale.accuracy}% on this scale. Try guided practice at 50-60 BPM before increasing tempo.`,
      module: 'scales',
      exerciseConfig: { exerciseName: lowAccScale.exerciseName, bpm: 55 },
      priority: 'high',
    });
  }

  // Check chord progression transitions
  const chordMistake = history.find((h) => h.module === 'chords' && h.accuracy < 80);
  if (chordMistake) {
    recommendations.push({
      id: `rec_chord_clean`,
      title: `Chord Transition Practice: Two-Chord Switch`,
      reason: `Clean chord transitions require muscle memory. Practice switching between two shapes in time.`,
      module: 'chords',
      exerciseConfig: { subType: 'two_chord_transitions' },
      priority: 'medium',
    });
  }

  // Default balanced recommendations if history is empty or small
  if (recommendations.length < 3) {
    recommendations.push({
      id: 'rec_pentatonic_box1',
      title: 'A Minor Pentatonic Box 1',
      reason: 'The single most versatile lead guitar scale. Master ascending and descending flow.',
      module: 'scales',
      exerciseConfig: { root: 'A', scaleId: 'minorPentatonic', box: 1 },
      priority: 'medium',
    });
  }

  if (recommendations.length < 3) {
    recommendations.push({
      id: 'rec_rhythm_folk',
      title: 'Folk / Pop Rock Strumming Pattern',
      reason: 'Solidify your internal clock with the essential D - D U - U D U groove.',
      module: 'strumming',
      exerciseConfig: { patternId: 'folk_rock', bpm: 70 },
      priority: 'medium',
    });
  }

  return recommendations;
}
