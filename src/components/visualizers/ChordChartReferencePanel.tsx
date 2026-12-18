import React, { useState, useEffect, useMemo } from 'react';
import { NOTE_NAMES, type NoteName } from '../../utils/musicTheory.ts';
import {
  CHORD_QUALITY_OPTIONS,
  filterChordCharts,
  getChordDiagramGridWindow,
  type ChordChartEntry,
  type ChordQuality,
  type ChordVoicing,
} from '../../utils/chordCharts.ts';
import { audioEngine } from '../../utils/audioEngine.ts';
import {
  Volume2,
  ChevronLeft,
  ChevronRight,
  Search,
  RotateCcw,
  Music,
  ArrowRight,
} from 'lucide-react';

export interface ChordChartReferencePanelProps {
  initialRoot?: NoteName | 'all';
  initialQuality?: ChordQuality | 'all';
  initialQuery?: string;
  onPracticeChord?: (root: NoteName) => void;
}

const STRING_LABELS = ['E', 'A', 'D', 'G', 'B', 'e'];

interface ChordDiagramCardProps {
  entry: ChordChartEntry;
  voicingIndex: number;
  onChangeVoicing: (nextIndex: number) => void;
  onPracticeChord?: (root: NoteName) => void;
}

const ChordDiagramCard: React.FC<ChordDiagramCardProps> = ({
  entry,
  voicingIndex,
  onChangeVoicing,
  onPracticeChord,
}) => {
  const [isStrumming, setIsStrumming] = useState(false);

  const safeIndex =
    voicingIndex >= 0 && voicingIndex < entry.voicings.length ? voicingIndex : 0;
  const voicing: ChordVoicing = entry.voicings[safeIndex];
  const totalVoicings = entry.voicings.length;

  const { hasNut, startFret, numFrets } = getChordDiagramGridWindow(voicing.frets);

  // SVG coordinate system
  const width = 220;
  const height = 226;
  const leftMargin = 38;
  const rightMargin = 24;
  const topMargin = 38;
  const bottomMargin = 26;
  const stringGap = (width - leftMargin - rightMargin) / 5;
  const fretGap = (height - topMargin - bottomMargin) / numFrets;

  const handleHearVoicing = () => {
    setIsStrumming(true);
    audioEngine.playFrets(voicing.frets);
    window.setTimeout(() => setIsStrumming(false), 380);
  };

  const handlePrev = () => {
    const next = (safeIndex - 1 + totalVoicings) % totalVoicings;
    onChangeVoicing(next);
  };

  const handleNext = () => {
    const next = (safeIndex + 1) % totalVoicings;
    onChangeVoicing(next);
  };

  const accentFill = voicing.isStandard ? '#0891b2' : '#d97706';
  const barreFill = voicing.isStandard ? '#0e7490' : '#b45309';

  return (
    <article
      data-testid={`chord-card-${entry.id}`}
      data-voicing-index={safeIndex}
      className={`bg-stone-900/95 border rounded-2xl p-4 flex flex-col justify-between gap-3 transition-colors ${
        voicing.isStandard
          ? 'border-stone-800 hover:border-cyan-500/50'
          : 'border-amber-500/50 shadow-lg shadow-amber-950/20'
      }`}
    >
      {/* Top Card Header: Chord Name + Hear Button */}
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-baseline gap-2 flex-wrap">
            <h3 className="text-2xl font-black text-white tracking-tight leading-none">
              {entry.symbol}
            </h3>
            <span className="text-xs font-mono text-stone-400 truncate">
              {entry.name}
            </span>
          </div>
          <div className="mt-1.5 flex items-center gap-1.5 text-[11px] font-mono text-stone-400">
            <span className="text-stone-500">Tones:</span>
            <span className="text-cyan-300 font-bold">{entry.pitchClasses.join(' · ')}</span>
          </div>
        </div>

        <button
          type="button"
          onClick={handleHearVoicing}
          aria-label={`Hear ${entry.symbol} (${voicing.label})`}
          className={`shrink-0 min-h-[40px] px-3 py-1.5 rounded-xl border text-xs font-mono font-bold flex items-center gap-1.5 transition active:scale-95 ${
            isStrumming
              ? 'bg-cyan-500 text-black border-cyan-300'
              : 'bg-stone-800 hover:bg-stone-700 text-cyan-300 border-stone-700'
          }`}
        >
          <Volume2 className="w-4 h-4" />
          <span>Hear</span>
        </button>
      </div>

      {/* Voicing Identity Row: Standard vs Alternative + Shape Label */}
      <div className="flex items-center justify-between gap-2 bg-stone-950/90 border border-stone-800/90 rounded-xl px-3 py-2 min-w-0">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <span
              className={`inline-block w-2 h-2 rounded-full shrink-0 ${
                voicing.isStandard ? 'bg-cyan-400' : 'bg-amber-400'
              }`}
            />
            <span
              className={`text-[10px] font-mono uppercase tracking-wider font-black ${
                voicing.isStandard ? 'text-cyan-300' : 'text-amber-300'
              }`}
            >
              {voicing.isStandard ? 'Standard Shape' : `Alt Shape #${safeIndex}`}
            </span>
          </div>
          <div className="text-xs font-bold text-stone-100 truncate mt-0.5" title={voicing.label}>
            {voicing.label}
          </div>
        </div>

        {voicing.cagedForm && (
          <span className="shrink-0 text-[10px] font-mono font-bold text-stone-300 bg-stone-800/90 border border-stone-700 px-2 py-1 rounded-md">
            {voicing.cagedForm}
          </span>
        )}
      </div>

      {/* SVG Fretboard Diagram */}
      <div className="w-full flex flex-col items-center bg-stone-950/70 rounded-xl py-2 px-1 border border-stone-800/60">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full max-w-[215px] h-auto select-none"
          role="img"
          aria-label={`${entry.symbol} chord diagram: ${voicing.label}, frets ${voicing.frets
            .map((f) => (f < 0 ? 'X' : f))
            .join(' ')}`}
        >
          {/* Nut bar when starting at open position */}
          {hasNut && (
            <rect
              x={leftMargin - 2}
              y={topMargin - 5}
              width={stringGap * 5 + 4}
              height={6}
              fill="#f5f5f4"
              rx={1.5}
            />
          )}

          {/* Start fret indicator when shifted up the neck */}
          {!hasNut && (
            <text
              x={leftMargin - 10}
              y={topMargin + fretGap * 0.5 + 4}
              textAnchor="end"
              fill="#fbbf24"
              fontSize={12}
              fontFamily="monospace"
              fontWeight="bold"
            >
              {startFret}fr
            </text>
          )}

          {/* Horizontal Fret Wires */}
          {Array.from({ length: numFrets + 1 }).map((_, fIdx) => {
            const y = topMargin + fIdx * fretGap;
            return (
              <line
                key={`fret-${fIdx}`}
                x1={leftMargin}
                y1={y}
                x2={leftMargin + 5 * stringGap}
                y2={y}
                stroke="#57534e"
                strokeWidth={fIdx === 0 && hasNut ? 0 : 1.75}
              />
            );
          })}

          {/* Vertical String Wires */}
          {Array.from({ length: 6 }).map((_, sIdx) => {
            const x = leftMargin + sIdx * stringGap;
            return (
              <line
                key={`wire-${sIdx}`}
                x1={x}
                y1={topMargin}
                x2={x}
                y2={topMargin + numFrets * fretGap}
                stroke={sIdx < 3 ? '#a8a29e' : '#d6d3d1'}
                strokeWidth={sIdx === 0 ? 2.6 : sIdx === 5 ? 1.2 : 1.9}
              />
            );
          })}

          {/* Horizontal Barre Bar (behind dots) */}
          {voicing.barre && (
            <rect
              x={leftMargin + (6 - voicing.barre.fromString) * stringGap - 9}
              y={topMargin + (voicing.barre.fret - startFret + 0.5) * fretGap - 7}
              width={(voicing.barre.fromString - voicing.barre.toString) * stringGap + 18}
              height={14}
              fill={barreFill}
              opacity={0.65}
              rx={7}
            />
          )}

          {/* Markers (X / O), Finger Dots, and Bottom String Labels */}
          {Array.from({ length: 6 }).map((_, sIdx) => {
            const x = leftMargin + sIdx * stringGap;
            const fretVal = voicing.frets[sIdx];
            const fingerVal = voicing.fingers[sIdx];
            const isMuted = fretVal === -1;
            const isOpen = fretVal === 0;

            return (
              <g key={`str-${sIdx}`}>
                {isMuted && (
                  <text
                    x={x}
                    y={topMargin - 10}
                    textAnchor="middle"
                    fill="#fb7185"
                    fontSize={15}
                    fontWeight="bold"
                    fontFamily="monospace"
                  >
                    ×
                  </text>
                )}
                {isOpen && (
                  <circle
                    cx={x}
                    cy={topMargin - 14}
                    r={5}
                    fill="none"
                    stroke="#34d399"
                    strokeWidth={2}
                  />
                )}
                {fretVal > 0 && (
                  <g>
                    <circle
                      cx={x}
                      cy={topMargin + (fretVal - startFret + 0.5) * fretGap}
                      r={10.5}
                      fill={accentFill}
                      stroke="#ffffff"
                      strokeWidth={1.75}
                    />
                    {fingerVal > 0 && (
                      <text
                        x={x}
                        y={topMargin + (fretVal - startFret + 0.5) * fretGap + 4}
                        textAnchor="middle"
                        fill="#ffffff"
                        fontSize={11}
                        fontWeight="bold"
                        fontFamily="system-ui"
                      >
                        {fingerVal}
                      </text>
                    )}
                  </g>
                )}

                {/* String Tuning Footer */}
                <text
                  x={x}
                  y={height - 7}
                  textAnchor="middle"
                  fill={isMuted ? '#78716c' : '#a8a29e'}
                  fontSize={10}
                  fontFamily="monospace"
                  fontWeight="bold"
                >
                  {STRING_LABELS[sIdx]}
                </text>
              </g>
            );
          })}
        </svg>

        {/* Compact Fret Notation Bar */}
        <div className="text-[11px] font-mono text-stone-400 tracking-widest pb-0.5">
          {voicing.frets.map((f) => (f < 0 ? '×' : String(f))).join(' ')}
        </div>
      </div>

      {/* Interactive Standard <-> Alternative Voicing Flipper */}
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={handlePrev}
            disabled={totalVoicings <= 1}
            aria-label={`Previous shape for ${entry.symbol}`}
            className="min-h-[44px] min-w-[44px] px-2.5 rounded-xl bg-stone-800 hover:bg-stone-700 disabled:opacity-40 text-stone-200 border border-stone-700 flex items-center justify-center transition active:scale-95"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          {/* Compact Single-Row Voicing Stepper Counter + Quick-Jump Digits */}
          <div className="flex-1 flex flex-col items-center gap-1 min-w-0">
            <div className="text-[11px] font-mono font-bold text-stone-300 leading-none">
              Shape {safeIndex + 1} of {totalVoicings}
            </div>
            <div className="flex items-center justify-center gap-1 w-full">
              {entry.voicings.map((v, idx) => {
                const active = idx === safeIndex;
                return (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => onChangeVoicing(idx)}
                    aria-label={`Select voicing ${idx + 1} (${v.label}) for ${entry.symbol}`}
                    title={v.label}
                    className={`h-7 px-2 rounded-md text-[11px] font-mono font-bold border transition ${
                      active
                        ? v.isStandard
                          ? 'bg-cyan-500 text-black border-cyan-300'
                          : 'bg-amber-500 text-black border-amber-300'
                        : 'bg-stone-950 hover:bg-stone-800 text-stone-400 border-stone-800'
                    }`}
                  >
                    {idx === 0 ? 'Std' : idx + 1}
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="button"
            onClick={handleNext}
            disabled={totalVoicings <= 1}
            aria-label={`Next shape for ${entry.symbol}`}
            className="min-h-[44px] min-w-[44px] px-2.5 rounded-xl bg-stone-800 hover:bg-stone-700 disabled:opacity-40 text-stone-200 border border-stone-700 flex items-center justify-center transition active:scale-95"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {/* Voicing Note / Ergonomic Guidance + Optional Practice Bridge */}
        <div className="flex items-center justify-between gap-2 pt-1 border-t border-stone-800/70">
          <p className="text-[11px] text-stone-400 leading-snug line-clamp-2 flex-1">
            {voicing.notes || 'Balanced guitar voicing across active strings.'}
          </p>
          {onPracticeChord && (
            <button
              type="button"
              onClick={() => onPracticeChord(entry.root)}
              title={`Practice progressions in Key of ${entry.root}`}
              aria-label={`Practice chords in Key of ${entry.root}`}
              className="shrink-0 text-[11px] font-mono font-bold text-emerald-400 hover:text-emerald-300 flex items-center gap-0.5 py-1"
            >
              <span>Drill</span>
              <ArrowRight className="w-3 h-3" />
            </button>
          )}
        </div>
      </div>
    </article>
  );
};

export const ChordChartReferencePanel: React.FC<ChordChartReferencePanelProps> = ({
  initialRoot = 'all',
  initialQuality = 'all',
  initialQuery = '',
  onPracticeChord,
}) => {
  const [rootFilter, setRootFilter] = useState<NoteName | 'all'>(initialRoot);
  const [qualityFilter, setQualityFilter] = useState<ChordQuality | 'all'>(initialQuality);
  const [searchQuery, setSearchQuery] = useState<string>(initialQuery);
  const [voicingIndices, setVoicingIndices] = useState<Record<string, number>>({});

  useEffect(() => {
    setRootFilter(initialRoot);
  }, [initialRoot]);

  useEffect(() => {
    if (initialQuality) setQualityFilter(initialQuality);
  }, [initialQuality]);

  useEffect(() => {
    if (initialQuery !== undefined) setSearchQuery(initialQuery);
  }, [initialQuery]);

  const filteredChords = useMemo(
    () =>
      filterChordCharts({
        root: rootFilter,
        quality: qualityFilter,
        query: searchQuery,
      }),
    [rootFilter, qualityFilter, searchQuery]
  );

  const alteredVoicingCount = useMemo(
    () => Object.values(voicingIndices).filter((idx) => idx > 0).length,
    [voicingIndices]
  );

  const handleResetAllVoicings = () => {
    setVoicingIndices({});
  };

  return (
    <div className="w-full flex flex-col gap-5">
      {/* Header & Filter Controls */}
      <div className="w-full bg-stone-900/90 border border-stone-800 rounded-3xl p-4 sm:p-5 flex flex-col gap-4">
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-3">
          <div className="min-w-0 max-w-3xl">
            <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-cyan-400 font-bold">
              <Music className="w-4 h-4" />
              <span>Interactive Chord Library</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-black text-white mt-0.5">
              Chord Chart Reference &amp; Alternative Shapes
            </h2>
            <p className="text-xs sm:text-sm text-stone-400 mt-1">
              Every chord opens on its <span className="text-cyan-300 font-bold">Standard</span> shape. Use the arrows or shape buttons below any diagram to flip through CAGED barres, compact triads, and alternative grips.
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap shrink-0">
            {alteredVoicingCount > 0 && (
              <button
                type="button"
                onClick={handleResetAllVoicings}
                className="min-h-[40px] px-3 py-1.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/40 text-xs font-mono font-bold flex items-center gap-1.5 transition"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset {alteredVoicingCount} to Standard</span>
              </button>
            )}
            <div className="text-xs font-mono text-stone-300 bg-stone-950 border border-stone-800 px-3 py-2 rounded-xl">
              Showing <span className="text-white font-black">{filteredChords.length}</span> chords
            </div>
          </div>
        </div>

        {/* Search + Root Note Bar */}
        <div className="flex flex-col gap-3 pt-3 border-t border-stone-800/80">
          <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
            {/* Search Input */}
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search chord (e.g. Cmaj7, Am, F#m7, barre)..."
                aria-label="Search chord charts"
                className="w-full min-h-[44px] bg-stone-950 text-white placeholder-stone-500 text-sm pl-10 pr-9 py-2 rounded-xl border border-stone-800 focus:outline-none focus:border-cyan-500"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear chord search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs font-mono text-stone-400 hover:text-white px-1.5 py-0.5"
                >
                  Clear
                </button>
              )}
            </div>

            {/* Quality Filter Buttons */}
            <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter by chord type">
              {CHORD_QUALITY_OPTIONS.map((q) => {
                const isSelected = qualityFilter === q.id;
                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => setQualityFilter(q.id)}
                    className={`min-h-[36px] px-2.5 py-1 rounded-lg text-xs font-mono font-bold border transition ${
                      isSelected
                        ? 'bg-cyan-500 text-black border-cyan-300'
                        : 'bg-stone-950 hover:bg-stone-800 text-stone-300 border-stone-800'
                    }`}
                  >
                    {q.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Root Selector Strip */}
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter by root note">
            <button
              type="button"
              onClick={() => setRootFilter('all')}
              className={`min-h-[38px] px-3 py-1 rounded-lg text-xs font-mono font-bold border transition ${
                rootFilter === 'all'
                  ? 'bg-emerald-500 text-black border-emerald-300'
                  : 'bg-stone-950 hover:bg-stone-800 text-stone-300 border-stone-800'
              }`}
            >
              All Roots
            </button>
            {NOTE_NAMES.map((note) => {
              const isSelected = rootFilter === note;
              return (
                <button
                  key={`root-filter-${note}`}
                  type="button"
                  onClick={() => setRootFilter(note)}
                  className={`min-w-[38px] min-h-[38px] px-2 py-1 rounded-lg text-xs font-mono font-bold border transition ${
                    isSelected
                      ? 'bg-emerald-500 text-black border-emerald-300'
                      : 'bg-stone-950 hover:bg-stone-800 text-stone-300 border-stone-800'
                  }`}
                >
                  {note}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Empty State or Cards Grid */}
      {filteredChords.length === 0 ? (
        <div className="w-full bg-stone-900/70 border border-stone-800 rounded-3xl p-10 text-center flex flex-col items-center gap-3">
          <p className="text-base font-bold text-stone-200">
            No chord charts matched "{searchQuery}"
          </p>
          <button
            type="button"
            onClick={() => {
              setRootFilter('all');
              setQualityFilter('all');
              setSearchQuery('');
            }}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-black text-xs font-black transition"
          >
            Show All Chord Charts
          </button>
        </div>
      ) : (
        <div className="w-full grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filteredChords.map((entry) => (
            <ChordDiagramCard
              key={entry.id}
              entry={entry}
              voicingIndex={voicingIndices[entry.id] ?? 0}
              onChangeVoicing={(nextIdx) =>
                setVoicingIndices((prev) => ({ ...prev, [entry.id]: nextIdx }))
              }
              onPracticeChord={onPracticeChord}
            />
          ))}
        </div>
      )}
    </div>
  );
};
