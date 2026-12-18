import React from 'react';
import { type ChordShape } from '../../utils/musicTheory.ts';
import { getChordDiagramGridWindow } from '../../utils/chordCharts.ts';
import { audioEngine } from '../../utils/audioEngine.ts';
import { Volume2 } from 'lucide-react';

export interface ChordDiagramVisualizerProps {
  currentChord: ChordShape;
  nextChord?: ChordShape | null;
  detectedChordName?: string | null;
  isCorrect?: boolean;
  confidence?: number;
  onPlayPreview?: () => void;
}

export const ChordDiagramVisualizer: React.FC<ChordDiagramVisualizerProps> = ({
  currentChord,
  nextChord,
  detectedChordName,
  isCorrect,
  confidence,
  onPlayPreview,
}) => {
  const handleAudition = (chordId: string) => {
    audioEngine.playChordShape(chordId);
    if (onPlayPreview) onPlayPreview();
  };

  const renderSingleDiagram = (shape: ChordShape, isCurrent: boolean) => {
    const { hasNut, startFret, numFrets } = getChordDiagramGridWindow(shape.frets);

    const width = 280;
    const height = 320;
    const leftMargin = 45;
    const topMargin = 55;
    const stringGap = (width - leftMargin - 35) / 5;
    const fretGap = (height - topMargin - 30) / numFrets;

    return (
      <div className={`relative flex flex-col items-center bg-stone-900/95 rounded-3xl p-6 border-2 transition-all ${
        isCurrent
          ? isCorrect
            ? 'border-emerald-500 shadow-emerald-950/50 shadow-2xl ring-4 ring-emerald-500/20'
            : isCorrect === false
            ? 'border-rose-500 shadow-rose-950/50 shadow-2xl'
            : 'border-cyan-500 shadow-cyan-950/50 shadow-2xl'
          : 'border-stone-800 opacity-80 hover:opacity-100'
      }`}>
        {/* Top Header */}
        <div className="w-full flex items-center justify-between mb-2">
          <div className="flex flex-col">
            <span className="text-xs uppercase tracking-widest font-mono text-stone-400">
              {isCurrent ? 'Current Chord' : 'Upcoming Next'}
            </span>
            <span className={`text-4xl md:text-5xl font-black tracking-tight ${
              isCurrent ? 'text-white' : 'text-stone-300'
            }`}>
              {shape.name}
            </span>
          </div>
          <button
            onClick={() => handleAudition(shape.id)}
            className="p-3 bg-stone-800 hover:bg-stone-700 text-cyan-400 rounded-2xl border border-stone-700 transition active:scale-95 flex items-center gap-1.5"
            title="Hear chord audio"
            aria-label={`Play audio for ${shape.name}`}
          >
            <Volume2 className="w-5 h-5" />
            <span className="text-xs font-mono font-semibold">Strum</span>
          </button>
        </div>

        {/* SVG Chord Grid */}
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full max-w-[280px] h-auto drop-shadow-md select-none">
          {/* Nut bar if near open frets */}
          {hasNut && (
            <rect
              x={leftMargin - 2}
              y={topMargin - 6}
              width={stringGap * 5 + 4}
              height={8}
              fill="#f5f5f4"
              rx={2}
            />
          )}

          {/* Fret position label if barre chord high up */}
          {!hasNut && (
            <text
              x={leftMargin - 15}
              y={topMargin + fretGap / 2 + 5}
              textAnchor="end"
              fill="#38bdf8"
              fontSize={16}
              fontFamily="monospace"
              fontWeight="bold"
            >
              {startFret}fr
            </text>
          )}

          {/* Horizontal Frets (behind dots) */}
          {Array.from({ length: numFrets + 1 }).map((_, fIdx) => {
            const y = topMargin + fIdx * fretGap;
            return (
              <line
                key={`fret-wire-${fIdx}`}
                x1={leftMargin}
                y1={y}
                x2={leftMargin + 5 * stringGap}
                y2={y}
                stroke="#64748b"
                strokeWidth={fIdx === 0 && hasNut ? 0 : 2}
              />
            );
          })}

          {/* Vertical String wires (behind dots) */}
          {Array.from({ length: 6 }).map((_, sIdx) => {
            const x = leftMargin + sIdx * stringGap;
            return (
              <line
                key={`string-wire-${sIdx}`}
                x1={x}
                y1={topMargin}
                x2={x}
                y2={topMargin + numFrets * fretGap}
                stroke={sIdx < 3 ? '#a8a29e' : '#e2e8f0'}
                strokeWidth={sIdx === 0 ? 3.5 : sIdx === 5 ? 1.5 : 2.5}
              />
            );
          })}

          {/* Barre shape visualization rendered behind finger dots */}
          {shape.barre && (
            <rect
              x={leftMargin + (6 - shape.barre.fromString) * stringGap - 10}
              y={topMargin + (shape.barre.fret - startFret + 0.5) * fretGap - 8}
              width={(shape.barre.fromString - shape.barre.toString) * stringGap + 20}
              height={16}
              fill={isCurrent ? '#0284c7' : '#047857'}
              opacity={0.55}
              rx={8}
            />
          )}

          {/* Top markers & finger dots */}
          {Array.from({ length: 6 }).map((_, sIdx) => {
            const x = leftMargin + sIdx * stringGap;
            const fretVal = shape.frets[sIdx];
            const fingerVal = shape.fingers[sIdx];
            const isMuted = fretVal === -1;
            const isOpen = fretVal === 0;

            return (
              <g key={`string-col-${sIdx}`}>
                {isMuted && (
                  <text
                    x={x}
                    y={topMargin - 12}
                    textAnchor="middle"
                    fill="#f43f5e"
                    fontSize={20}
                    fontWeight="bold"
                    fontFamily="monospace"
                  >
                    ×
                  </text>
                )}
                {isOpen && (
                  <circle
                    cx={x}
                    cy={topMargin - 16}
                    r={6}
                    fill="none"
                    stroke="#10b981"
                    strokeWidth={2.5}
                  />
                )}
                {fretVal > 0 && (
                  <g>
                    <circle
                      cx={x}
                      cy={topMargin + (fretVal - startFret + 0.5) * fretGap}
                      r={14}
                      fill={isCurrent ? '#0284c7' : '#047857'}
                      stroke="#ffffff"
                      strokeWidth={2}
                    />
                    {fingerVal > 0 && (
                      <text
                        x={x}
                        y={topMargin + (fretVal - startFret + 0.5) * fretGap + 5}
                        textAnchor="middle"
                        fill="#ffffff"
                        fontSize={14}
                        fontWeight="bold"
                        fontFamily="system-ui"
                      >
                        {fingerVal}
                      </text>
                    )}
                  </g>
                )}
              </g>
            );
          })}
        </svg>

        {/* Chord Tones List */}
        <div className="mt-4 flex items-center gap-2">
          <span className="text-xs text-stone-400 font-mono">Tones:</span>
          {shape.pitchClasses.map((pc) => (
            <span
              key={pc}
              className="px-2.5 py-1 bg-stone-800 text-cyan-300 font-bold rounded-lg text-sm border border-stone-700"
            >
              {pc}
            </span>
          ))}
        </div>
      </div>
    );
  };

  return (
    <div className="w-full flex flex-col md:flex-row items-center justify-center gap-6">
      {/* Current Active Chord */}
      <div className="w-full max-w-sm">
        {renderSingleDiagram(currentChord, true)}
      </div>

      {/* Next Upcoming Chord (if available) */}
      {nextChord && (
        <div className="w-full max-w-sm">
          {renderSingleDiagram(nextChord, false)}
        </div>
      )}

      {/* Real-time Chord Detection Feedback Pill */}
      {detectedChordName && (
        <div className="w-full max-w-xs flex flex-col items-center justify-center bg-stone-900 border border-stone-800 rounded-2xl p-4 text-center">
          <span className="text-xs font-mono uppercase text-stone-400 tracking-wider">Detected Audio</span>
          <span className={`text-2xl font-bold mt-1 ${isCorrect ? 'text-emerald-400' : 'text-amber-400'}`}>
            {detectedChordName}
          </span>
          {confidence !== undefined && (
            <div className="w-full mt-2">
              <div className="flex justify-between text-xs text-stone-400 mb-1">
                <span>Chroma Match</span>
                <span>{Math.round(confidence * 100)}%</span>
              </div>
              <div className="w-full h-2 bg-stone-800 rounded-full overflow-hidden">
                <div
                  className={`h-full transition-all duration-200 ${
                    isCorrect ? 'bg-emerald-500' : 'bg-amber-500'
                  }`}
                  style={{ width: `${Math.round(confidence * 100)}%` }}
                />
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
