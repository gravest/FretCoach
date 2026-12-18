/**
 * Scoring and Practice Progress Logic
 * Pure calculations for pitch deviation, timing tolerance, streak management, and session grading.
 */

export interface PitchEvaluation {
  isCorrect: boolean;
  isCorrectPitchClass: boolean;
  octaveDifference: number; // 0 = correct octave, -1 = one octave low, +1 = one octave high
  centsDeviation: number;
  message: string;
  grade: 'perfect' | 'in_tune' | 'flat' | 'sharp' | 'wrong_octave' | 'wrong_note' | 'uncertain';
}

/**
 * Evaluates a detected pitch against an expected target pitch
 */
export function evaluatePitch(
  detectedMidi: number,
  detectedCents: number,
  targetMidi: number,
  toleranceCents: number = 25
): PitchEvaluation {
  const midiDiff = detectedMidi - targetMidi;
  const isExactMidi = midiDiff === 0;
  const isCorrectPitchClass = ((detectedMidi % 12) + 12) % 12 === ((targetMidi % 12) + 12) % 12;

  if (isExactMidi) {
    if (Math.abs(detectedCents) <= 10) {
      return {
        isCorrect: true,
        isCorrectPitchClass: true,
        octaveDifference: 0,
        centsDeviation: detectedCents,
        message: 'PERFECT PITCH',
        grade: 'perfect',
      };
    }
    if (Math.abs(detectedCents) <= toleranceCents) {
      return {
        isCorrect: true,
        isCorrectPitchClass: true,
        octaveDifference: 0,
        centsDeviation: detectedCents,
        message: 'IN TUNE',
        grade: 'in_tune',
      };
    }
    return {
      isCorrect: false,
      isCorrectPitchClass: true,
      octaveDifference: 0,
      centsDeviation: detectedCents,
      message: detectedCents > 0 ? `${detectedCents}¢ SHARP` : `${Math.abs(detectedCents)}¢ FLAT`,
      grade: detectedCents > 0 ? 'sharp' : 'flat',
    };
  }

  if (isCorrectPitchClass) {
    const octaveDiff = Math.round(midiDiff / 12);
    return {
      isCorrect: false,
      isCorrectPitchClass: true,
      octaveDifference: octaveDiff,
      centsDeviation: detectedCents,
      message: octaveDiff > 0 ? `ONE OCTAVE HIGH (+${octaveDiff})` : `ONE OCTAVE LOW (${octaveDiff})`,
      grade: 'wrong_octave',
    };
  }

  // Wrong note entirely
  const semitonesAway = midiDiff;
  const noteDiffMsg = semitonesAway > 0 ? `${semitonesAway} SEMITONES HIGH` : `${Math.abs(semitonesAway)} SEMITONES LOW`;
  return {
    isCorrect: false,
    isCorrectPitchClass: false,
    octaveDifference: Math.floor(midiDiff / 12),
    centsDeviation: detectedCents,
    message: noteDiffMsg,
    grade: 'wrong_note',
  };
}

export interface RhythmEvaluation {
  status: 'on_beat' | 'early' | 'late' | 'missed';
  timeDiffMs: number; // negative = early, positive = late
  message: string;
}

/**
 * Evaluates strum onset time relative to expected target time
 */
export function evaluateRhythmOnset(
  actualTimeMs: number,
  expectedTimeMs: number,
  toleranceMs: number = 85
): RhythmEvaluation {
  const diffMs = Math.round(actualTimeMs - expectedTimeMs);

  if (Math.abs(diffMs) <= toleranceMs) {
    return {
      status: 'on_beat',
      timeDiffMs: diffMs,
      message: Math.abs(diffMs) <= 25 ? 'ON BEAT (PERFECT)' : `ON BEAT (${diffMs > 0 ? '+' : ''}${diffMs} ms)`,
    };
  }

  if (diffMs < -toleranceMs) {
    return {
      status: 'early',
      timeDiffMs: diffMs,
      message: `EARLY (${Math.abs(diffMs)} ms)`,
    };
  }

  return {
    status: 'late',
    timeDiffMs: diffMs,
    message: `LATE (+${diffMs} ms)`,
  };
}

export interface SessionStats {
  module: 'scales' | 'fretboard' | 'chords' | 'strumming' | 'travis';
  exerciseName: string;
  totalAttempts: number;
  correctAttempts: number;
  accuracy: number; // 0 to 100 %
  currentStreak: number;
  bestStreak: number;
  durationSeconds: number;
  avgResponseTimeMs?: number;
  avgTimingDeviationMs?: number;
  mistakes: Record<string, number>; // key: note/chord/step, val: count
}

export function updateSessionStats(
  prev: SessionStats,
  isCorrect: boolean,
  mistakeKey?: string,
  responseTimeMs?: number
): SessionStats {
  const total = prev.totalAttempts + 1;
  const correct = prev.correctAttempts + (isCorrect ? 1 : 0);
  const accuracy = Math.round((correct / total) * 100);
  const currentStreak = isCorrect ? prev.currentStreak + 1 : 0;
  const bestStreak = Math.max(prev.bestStreak, currentStreak);

  const mistakes = { ...prev.mistakes };
  if (!isCorrect && mistakeKey) {
    mistakes[mistakeKey] = (mistakes[mistakeKey] || 0) + 1;
  }

  let avgResponseTimeMs = prev.avgResponseTimeMs;
  if (responseTimeMs !== undefined) {
    if (avgResponseTimeMs === undefined) {
      avgResponseTimeMs = responseTimeMs;
    } else {
      avgResponseTimeMs = Math.round((avgResponseTimeMs * prev.totalAttempts + responseTimeMs) / total);
    }
  }

  return {
    ...prev,
    totalAttempts: total,
    correctAttempts: correct,
    accuracy,
    currentStreak,
    bestStreak,
    avgResponseTimeMs,
    mistakes,
  };
}
