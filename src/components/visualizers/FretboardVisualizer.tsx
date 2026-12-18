import React, { useMemo, useState } from 'react';
import {
  getFretboardNote,
  GUITAR_TUNINGS,
  type GuitarTuning,
  type NoteName,
  type ScaleExerciseTarget,
} from '../../utils/musicTheory.ts';
import { findChordVoicingNearPosition } from '../../utils/circleOfFifths.ts';
import { audioEngine } from '../../utils/audioEngine.ts';

export interface HighlightedFretPosition {
  stringNumber: number;
  fret: number;
  noteName: NoteName;
  isRoot?: boolean;
  degreeName?: string;
  finger?: number;
}

export interface FretboardVisualizerProps {
  tuning?: GuitarTuning;
  minFret?: number;
  maxFret?: number;
  currentTarget?: ScaleExerciseTarget | { stringNumber: number; fret: number; noteName?: string } | null;
  detectedNote?: { noteName: string; octave: number; isCorrect?: boolean } | null;
  highlightedNotes?: { noteName: NoteName; isRoot?: boolean; degreeName?: string; finger?: number }[];
  highlightedPositions?: HighlightedFretPosition[];
  displayMode?: 'names' | 'degrees' | 'fingers' | 'target_only';
  noteFormatter?: (noteName: NoteName) => string;
  chordOverlayNotes?: NoteName[] | null;
  chordOverlayRoot?: NoteName | null;
  chordOverlayLabel?: string | null;
  onFretClick?: (stringNum: number, fret: number) => void;
  interactive?: boolean;
}

export const FretboardVisualizer: React.FC<FretboardVisualizerProps> = ({
  tuning = GUITAR_TUNINGS.standard,
  minFret = 0,
  maxFret = 15,
  currentTarget,
  detectedNote,
  highlightedNotes = [],
  highlightedPositions,
  displayMode = 'names',
  noteFormatter,
  chordOverlayNotes,
  chordOverlayRoot,
  chordOverlayLabel,
  onFretClick,
  interactive = true,
}) => {
  const [hoveredPosition, setHoveredPosition] = useState<{
    stringNumber: number;
    fret: number;
    noteName: NoteName;
  } | null>(null);

  // Pre-calculate note map for quick lookup
  const noteMap = useMemo(() => {
    const map = new Map<NoteName, { isRoot?: boolean; degreeName?: string; finger?: number }>();
    highlightedNotes.forEach((hn) => map.set(hn.noteName, hn));
    return map;
  }, [highlightedNotes]);

  const positionMap = useMemo(() => {
    if (!highlightedPositions) return null;
    const map = new Map<string, HighlightedFretPosition>();
    highlightedPositions.forEach((hp) => map.set(`${hp.stringNumber}-${hp.fret}`, hp));
    return map;
  }, [highlightedPositions]);

  const chordOverlaySet = useMemo(() => {
    if (!chordOverlayNotes || chordOverlayNotes.length === 0) return null;
    return new Set<NoteName>(chordOverlayNotes);
  }, [chordOverlayNotes]);

  const hoveredVoicingKeySet = useMemo(() => {
    if (
      !chordOverlaySet ||
      !hoveredPosition ||
      !chordOverlayNotes ||
      chordOverlayNotes.length === 0
    ) {
      return null;
    }
    const voicing = findChordVoicingNearPosition(
      tuning,
      chordOverlayNotes,
      hoveredPosition,
      minFret,
      maxFret,
      chordOverlayRoot ?? chordOverlayNotes[0]
    );
    if (voicing.length === 0) return null;
    return new Set<string>(voicing.map((p) => `${p.stringNumber}-${p.fret}`));
  }, [chordOverlaySet, hoveredPosition, chordOverlayNotes, tuning, minFret, maxFret, chordOverlayRoot]);

  const formattedChordNotes = useMemo(() => {
    if (!chordOverlayNotes || chordOverlayNotes.length === 0) return '';
    return chordOverlayNotes
      .map((n) => (noteFormatter ? noteFormatter(n) : n))
      .join(' · ');
  }, [chordOverlayNotes, noteFormatter]);

  // Dimensions
  const totalFrets = maxFret - minFret;
  const width = 1120;
  const height = 230;
  const leftMargin = minFret === 0 ? 26 : 8;
  const nutWidth = minFret === 0 ? 20 : 0;
  const fretStartX = leftMargin + nutWidth;
  const fretWidth = (width - fretStartX - 8) / totalFrets;
  const numStrings = tuning.strings.length;
  const stringSpacing = numStrings > 1 ? (height - 40) / (numStrings - 1) : 40;
  const topPadding = 20;

  // Standard fret markers on guitar
  const singleDotFrets = [3, 5, 7, 9, 15, 17, 19, 21];
  const doubleDotFrets = [12, 24];

  // String thicknesses
  const stringThicknesses = [1.2, 1.8, 2.4, 3.2, 4.0, 5.0];

  const handleNoteAudition = (stringNum: number, fret: number, noteName: string, octave: number) => {
    audioEngine.playReferenceNote(noteName, octave, 1.2);
    if (onFretClick) {
      onFretClick(stringNum, fret);
    }
  };

  return (
    <div className="w-full overflow-x-auto bg-stone-950/90 rounded-2xl border border-stone-800 shadow-2xl p-4 select-none">
      <div className="flex flex-wrap items-center justify-between gap-2 px-2 pb-2 text-xs uppercase tracking-wider text-stone-400 font-mono">
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-emerald-400 font-semibold">{tuning.name || 'Fretboard'}</span>
          <span>Frets {minFret} – {maxFret}</span>
          {chordOverlaySet && (
            <span className={hoveredVoicingKeySet ? 'text-amber-300 font-semibold' : 'text-amber-300/80'}>
              {hoveredVoicingKeySet
                ? `${chordOverlayLabel ? `${chordOverlayLabel} ` : ''}Chord Notes: ${formattedChordNotes}`
                : `${chordOverlayLabel ? `${chordOverlayLabel} ` : ''}(${formattedChordNotes}) · Hover note`}
            </span>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block"></span> Root Note
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-cyan-500 inline-block"></span> Scale Note
          </span>
          {chordOverlaySet ? (
            <>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-400 inline-block"></span> Chord Tone
              </span>
              {hoveredVoicingKeySet && (
                <span className="flex items-center gap-1.5 text-amber-300">
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-400 ring-2 ring-white inline-block"></span> Voicing
                </span>
              )}
            </>
          ) : currentTarget !== undefined ? (
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full border-2 border-amber-400 bg-amber-400/30 inline-block"></span> Target
            </span>
          ) : null}
        </div>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height + 25}`}
        className="w-full h-auto max-h-[300px] min-w-[750px] drop-shadow-md"
        onMouseLeave={() => setHoveredPosition(null)}
      >
        {/* Fretboard wood background */}
        <rect
          x={fretStartX}
          y={topPadding - 4}
          width={width - fretStartX - 8}
          height={height - 32}
          fill="#1c1917"
          rx={4}
        />

        {/* Bone Nut */}
        {minFret === 0 && (
          <rect
            x={leftMargin}
            y={topPadding - 6}
            width={nutWidth}
            height={height - 28}
            fill="#e7e5e4"
            stroke="#a8a29e"
            strokeWidth={1.5}
            rx={2}
          />
        )}

        {/* Frets & Inlay Dots */}
        {Array.from({ length: totalFrets + 1 }).map((_, idx) => {
          const fretNum = minFret + idx;
          const x = fretStartX + idx * fretWidth;

          const isSingleDot = singleDotFrets.includes(fretNum);
          const isDoubleDot = doubleDotFrets.includes(fretNum);
          const dotCenterX = x - fretWidth / 2;

          return (
            <g key={`fret-col-${fretNum}`}>
              {/* Fret wire */}
              {idx > 0 && (
                <line
                  x1={x}
                  y1={topPadding - 4}
                  x2={x}
                  y2={height - 16}
                  stroke="#78716c"
                  strokeWidth={2.5}
                />
              )}

              {/* Fret number label */}
              {idx > 0 && (
                <text
                  x={x - fretWidth / 2}
                  y={height + 15}
                  textAnchor="middle"
                  fill="#78716c"
                  fontSize={14}
                  fontFamily="monospace"
                  fontWeight="600"
                >
                  {fretNum}
                </text>
              )}

              {/* Inlay Dots */}
              {isSingleDot && (
                <circle
                  cx={dotCenterX}
                  cy={topPadding + stringSpacing * 2.5}
                  r={6}
                  fill="#57534e"
                  opacity={0.8}
                />
              )}
              {isDoubleDot && (
                <>
                  <circle
                    cx={dotCenterX}
                    cy={topPadding + stringSpacing * 1.5}
                    r={5.5}
                    fill="#a8a29e"
                    opacity={0.8}
                  />
                  <circle
                    cx={dotCenterX}
                    cy={topPadding + stringSpacing * 3.5}
                    r={5.5}
                    fill="#a8a29e"
                    opacity={0.8}
                  />
                </>
              )}
            </g>
          );
        })}

        {/* Instrument Strings */}
        {tuning.strings.map((strTuning, strIdx) => {
          const stringNum = strTuning.stringNumber;
          const y = topPadding + strIdx * stringSpacing;
          const thickness = stringThicknesses[Math.min(strIdx, stringThicknesses.length - 1)];

          return (
            <g key={`string-${stringNum}`}>
              {/* String line */}
              <line
                x1={leftMargin}
                y1={y}
                x2={width - 8}
                y2={y}
                stroke={strIdx > 1 ? '#a8a29e' : '#e7e5e4'}
                strokeWidth={thickness}
                opacity={0.9}
              />
              {/* Open string letter on left */}
              {minFret === 0 && (
                <text
                  x={leftMargin - 6}
                  y={y + 4}
                  textAnchor="end"
                  fill="#94a3b8"
                  fontSize={12}
                  fontFamily="monospace"
                  fontWeight="bold"
                >
                  {noteFormatter ? noteFormatter(strTuning.noteName) : strTuning.noteName}
                </text>
              )}
            </g>
          );
        })}

        {/* Note Badges across Frets */}
        {tuning.strings.map((strTuning, strIdx) => {
          const stringNum = strTuning.stringNumber;
          const y = topPadding + strIdx * stringSpacing;

          return Array.from({ length: totalFrets + 1 }).map((_, idx) => {
            const fret = minFret + idx;
            const pos = getFretboardNote(stringNum, fret, tuning);
            const isTarget = currentTarget && currentTarget.stringNumber === stringNum && currentTarget.fret === fret;
            const highlight = positionMap
              ? positionMap.get(`${stringNum}-${fret}`)
              : noteMap.get(pos.noteName);
            const isScaleNote = !!highlight;
            const isChordTone = chordOverlaySet ? chordOverlaySet.has(pos.noteName) : false;
            const isChordRoot = chordOverlayRoot ? pos.noteName === chordOverlayRoot : false;
            const isRoot = highlight?.isRoot ?? false;

            // Display filters
            if (displayMode === 'target_only' && !isTarget) return null;
            if (!isScaleNote && !isTarget && !isChordTone) return null;

            // X coordinate (open fret is centered in nut, other frets centered between wires)
            const cx = fret === 0 ? leftMargin + nutWidth / 2 : fretStartX + (idx - 0.5) * fretWidth;

            // Label text
            let label: string = noteFormatter ? noteFormatter(pos.noteName) : pos.noteName;
            if (displayMode === 'degrees' && highlight?.degreeName) {
              label = highlight.degreeName;
            } else if (displayMode === 'fingers' && highlight?.finger) {
              label = String(highlight.finger);
            }

            const isInHoveredVoicing = !!(
              hoveredVoicingKeySet && hoveredVoicingKeySet.has(`${stringNum}-${fret}`)
            );
            const isHoveredAnchor = !!(
              hoveredPosition &&
              hoveredPosition.stringNumber === stringNum &&
              hoveredPosition.fret === fret
            );

            // Colors
            let bgColor = isRoot ? '#10b981' : '#06b6d4'; // Emerald for root, Cyan for scale
            let borderColor = isRoot ? '#059669' : '#0891b2';
            let textColor = '#ffffff';
            let opacity = 1;

            if (chordOverlaySet) {
              if (hoveredVoicingKeySet) {
                if (isInHoveredVoicing) {
                  bgColor = isChordRoot ? '#f59e0b' : isRoot ? '#10b981' : '#fbbf24';
                  borderColor = '#ffffff';
                  textColor = isRoot && !isChordRoot ? '#ffffff' : '#000000';
                  opacity = 1;
                } else if (isChordTone) {
                  bgColor = isChordRoot ? '#f59e0b' : isRoot ? '#10b981' : '#f59e0b';
                  borderColor = '#fde68a';
                  textColor = isRoot && !isChordRoot ? '#ffffff' : '#000000';
                  opacity = 0.65;
                } else {
                  bgColor = '#1e293b';
                  borderColor = '#334155';
                  textColor = '#94a3b8';
                  opacity = 0.16;
                }
              } else if (isChordRoot) {
                bgColor = '#f59e0b';
                borderColor = '#fbbf24';
                textColor = '#000000';
              } else if (isChordTone) {
                bgColor = isRoot ? '#10b981' : '#f59e0b';
                borderColor = '#fde68a';
                textColor = isRoot ? '#ffffff' : '#000000';
              } else {
                bgColor = '#1e293b';
                borderColor = '#334155';
                textColor = '#94a3b8';
                opacity = 0.72;
              }
            }

            if (isTarget) {
              bgColor = '#f59e0b'; // Amber for active target
              borderColor = '#fbbf24';
              textColor = '#000000';
              opacity = 1;
            }

            return (
              <g
                key={`badge-${stringNum}-${fret}`}
                data-note={pos.noteName}
                data-string={stringNum}
                data-fret={fret}
                data-voicing={isInHoveredVoicing ? 'true' : 'false'}
                className={interactive ? 'cursor-pointer group' : ''}
                style={{ opacity }}
                onMouseEnter={
                  interactive && chordOverlaySet
                    ? () => setHoveredPosition({ stringNumber: stringNum, fret, noteName: pos.noteName })
                    : undefined
                }
                onMouseLeave={
                  interactive && chordOverlaySet
                    ? () =>
                        setHoveredPosition((prev) =>
                          prev && prev.stringNumber === stringNum && prev.fret === fret ? null : prev
                        )
                    : undefined
                }
                onClick={() => handleNoteAudition(stringNum, fret, pos.noteName, pos.octave)}
              >
                {/* Invisible generous hit target for smooth hover */}
                <circle cx={cx} cy={y} r={14} fill="transparent" />

                {/* Hovered Chord Voicing Outer Glow & Ring */}
                {isInHoveredVoicing && !isTarget && (
                  <>
                    <circle
                      cx={cx}
                      cy={y}
                      r={17}
                      fill={isChordRoot ? '#fbbf24' : '#f59e0b'}
                      opacity={0.28}
                      className="pointer-events-none"
                    />
                    <circle
                      cx={cx}
                      cy={y}
                      r={14.5}
                      fill="none"
                      stroke={isHoveredAnchor ? '#ffffff' : '#fde68a'}
                      strokeWidth={isHoveredAnchor ? 2.5 : 2}
                      className="pointer-events-none"
                    />
                  </>
                )}

                {/* Target Pulsing Outer Halo */}
                {isTarget && (
                  <circle
                    cx={cx}
                    cy={y}
                    r={20}
                    fill="#f59e0b"
                    opacity={0.3}
                    className="animate-ping origin-center"
                  />
                )}

                {/* Target Border Ring */}
                {isTarget && (
                  <circle
                    cx={cx}
                    cy={y}
                    r={16}
                    fill="none"
                    stroke="#fbbf24"
                    strokeWidth={3}
                  />
                )}

                {/* Main Note Circle */}
                <circle
                  cx={cx}
                  cy={y}
                  r={isTarget ? 13 : isInHoveredVoicing ? 12 : isRoot || isChordTone ? 11 : 9.5}
                  fill={bgColor}
                  stroke={borderColor}
                  strokeWidth={isInHoveredVoicing || isChordTone ? 2 : 1.5}
                  style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
                  className="transition-transform duration-150 group-hover:scale-125"
                />

                {/* Note Label */}
                <text
                  x={cx}
                  y={y + 4}
                  textAnchor="middle"
                  fill={textColor}
                  fontSize={isTarget ? 11.5 : 9.5}
                  fontWeight="bold"
                  fontFamily="system-ui, sans-serif"
                  className="pointer-events-none"
                >
                  {label}
                </text>
              </g>
            );
          });
        })}
      </svg>
    </div>
  );
};
