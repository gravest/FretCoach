import React, { useState, useMemo, useEffect } from 'react';
import {
  GUITAR_TUNINGS,
  SCALES,
  getScaleNotes,
  generateScaleSequence,
  getFretboardNote,
  noteToMidi,
  NOTE_NAMES,
  type NoteName,
} from '../../utils/musicTheory.ts';
import {
  CIRCLE_OF_FIFTHS_KEYS,
  formatNoteForKey,
  getDiatonicChordsForKey,
  getKeyNeighborhood,
  getIntervalDetail,
  type DiatonicChordInfo,
} from '../../utils/circleOfFifths.ts';
import { audioEngine } from '../../utils/audioEngine.ts';
import { CircleOfFifthsVisualizer } from '../visualizers/CircleOfFifthsVisualizer.tsx';
import { FretboardVisualizer } from '../visualizers/FretboardVisualizer.tsx';
import { TheoryGuidePanel } from '../visualizers/TheoryGuidePanel.tsx';
import { ChordChartReferencePanel } from '../visualizers/ChordChartReferencePanel.tsx';
import {
  Compass,
  Grid,
  BookOpen,
  Volume2,
  ArrowRight,
  Layers,
  Music,
  X,
  LayoutGrid,
} from 'lucide-react';

export interface TheoryCircleModuleProps {
  initialConfig?: {
    tab?: 'circle' | 'fretboard' | 'chords' | 'guide';
    position?: number;
    tonality?: 'major' | 'minor';
    chordRoot?: NoteName | 'all';
    chordQuery?: string;
  };
  onBackToHome: () => void;
  onLaunchScalePractice?: (config: { root: NoteName; scaleId: string; box?: number }) => void;
  onLaunchChordPractice?: (config: { key: NoteName; progressionId?: string }) => void;
}

export const TheoryCircleModule: React.FC<TheoryCircleModuleProps> = ({
  initialConfig,
  onLaunchScalePractice,
  onLaunchChordPractice,
}) => {
  const [activeTab, setActiveTab] = useState<'circle' | 'fretboard' | 'chords' | 'guide'>(
    initialConfig?.tab || 'circle'
  );
  const [chordRootFilter, setChordRootFilter] = useState<NoteName | 'all'>(
    initialConfig?.chordRoot || 'all'
  );
  const [chordQueryFilter, setChordQueryFilter] = useState<string>(initialConfig?.chordQuery || '');

  useEffect(() => {
    if (initialConfig?.tab) setActiveTab(initialConfig.tab);
    if (initialConfig?.chordRoot) setChordRootFilter(initialConfig.chordRoot);
    if (initialConfig?.chordQuery !== undefined) setChordQueryFilter(initialConfig.chordQuery);
  }, [initialConfig]);
  const [selectedPosition, setSelectedPosition] = useState<number>(initialConfig?.position ?? 0);
  const [tonality, setTonality] = useState<'major' | 'minor'>(initialConfig?.tonality || 'major');
  const [scaleId, setScaleId] = useState<string>(
    initialConfig?.tonality === 'minor' ? 'naturalMinor' : 'major'
  );
  const [instrumentTuning, setInstrumentTuning] = useState<string>(
    audioEngine.settings.instrumentTuning || 'standard'
  );
  const [displayMode, setDisplayMode] = useState<'names' | 'degrees'>('names');
  const [selectedBox, setSelectedBox] = useState<number>(0); // 0 = Full Neck
  const [fretSpan, setFretSpan] = useState<15 | 22>(15);
  const [chordDisplayType, setChordDisplayType] = useState<'triad' | 'seventh'>('triad');
  const [selectedChordIdx, setSelectedChordIdx] = useState<number | null>(null);
  const [showRomanOverlay, setShowRomanOverlay] = useState<boolean>(true);
  const [inspectedFret, setInspectedFret] = useState<{ stringNumber: number; fret: number } | null>(null);

  const keyEntry = CIRCLE_OF_FIFTHS_KEYS[selectedPosition] || CIRCLE_OF_FIFTHS_KEYS[0];
  const neighborhood = useMemo(() => getKeyNeighborhood(selectedPosition), [selectedPosition]);
  const currentTuning = GUITAR_TUNINGS[instrumentTuning] || GUITAR_TUNINGS.standard;

  const activeRoot: NoteName = tonality === 'major' ? keyEntry.majorRoot : keyEntry.minorRoot;
  const activeKeyLabel =
    tonality === 'major' ? `${keyEntry.majorLabel} Major` : `${keyEntry.minorLabel} (Minor)`;

  const diatonicChords = useMemo(
    () => getDiatonicChordsForKey(selectedPosition, tonality),
    [selectedPosition, tonality]
  );

  const selectedChord: DiatonicChordInfo | null =
    selectedChordIdx !== null ? diatonicChords[selectedChordIdx] || null : null;

  const activeScaleDef = SCALES[scaleId] || SCALES.major;
  const scaleNotes = useMemo(
    () => getScaleNotes(activeRoot, activeScaleDef),
    [activeRoot, activeScaleDef]
  );

  const boxPositions = useMemo(() => {
    if (selectedBox === 0) return undefined;
    return generateScaleSequence(activeRoot, activeScaleDef, selectedBox, 'ascending', currentTuning).map(
      (t) => ({
        stringNumber: t.stringNumber,
        fret: t.fret,
        noteName: t.noteName,
        isRoot: t.isRoot,
        degreeName: t.degreeName,
      })
    );
  }, [activeRoot, activeScaleDef, selectedBox, currentTuning]);

  const noteFormatter = (noteName: NoteName) => formatNoteForKey(noteName, keyEntry.prefersFlats);

  const handleSelectCirclePosition = (pos: number, nextTonality?: 'major' | 'minor') => {
    const resolvedTonality = nextTonality || tonality;
    setSelectedPosition(pos);
    setTonality(resolvedTonality);
    setSelectedChordIdx(null);
    if (resolvedTonality === 'major' && scaleId === 'naturalMinor') {
      setScaleId('major');
    } else if (resolvedTonality === 'minor' && scaleId === 'major') {
      setScaleId('naturalMinor');
    }
  };

  const handleSelectDiatonicChord = (chord: DiatonicChordInfo, idx: number) => {
    audioEngine.playChordTones(chord.playbackTones);
    setSelectedChordIdx((prev) => (prev === idx ? null : idx));
  };

  const handleHearKeyScale = () => {
    const startMidi = noteToMidi(activeRoot, 3);
    const seq = activeScaleDef.intervals.map((interval) => {
      const m = startMidi + interval;
      return {
        noteName: NOTE_NAMES[((m % 12) + 12) % 12],
        octave: Math.floor(m / 12) - 1,
      };
    });
    const octaveTop = startMidi + 12;
    seq.push({
      noteName: NOTE_NAMES[((octaveTop % 12) + 12) % 12],
      octave: Math.floor(octaveTop / 12) - 1,
    });
    audioEngine.playScaleTones(seq, 0.24, 0.55);
  };

  const handleHearCadence = (indices: number[]) => {
    const chords = indices.map((i) => diatonicChords[i]).filter(Boolean);
    chords.forEach((ch, stepIdx) => {
      window.setTimeout(() => {
        audioEngine.playChordTones(ch.playbackTones, 0.03, 0.95);
      }, stepIdx * 720);
    });
  };

  const inspectedNoteInfo = useMemo(() => {
    if (!inspectedFret) return null;
    try {
      const pos = getFretboardNote(inspectedFret.stringNumber, inspectedFret.fret, currentTuning);
      const interval = getIntervalDetail(activeRoot, pos.noteName);
      return {
        ...pos,
        spelledName: formatNoteForKey(pos.noteName, keyEntry.prefersFlats),
        interval,
      };
    } catch {
      return null;
    }
  }, [inspectedFret, currentTuning, activeRoot, keyEntry.prefersFlats]);

  const chordOverlayNotes = selectedChord
    ? chordDisplayType === 'seventh'
      ? selectedChord.seventhNoteNames
      : selectedChord.noteNames
    : null;

  return (
    <div className="w-full flex flex-col gap-5">
      {/* Top Sub-Navigation & Practice Launchers */}
      <div className="w-full bg-stone-900/90 border border-stone-800 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1.5 bg-stone-950 p-1 rounded-xl border border-stone-800">
          <button
            type="button"
            onClick={() => setActiveTab('circle')}
            className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-bold flex items-center gap-2 transition ${
              activeTab === 'circle'
                ? 'bg-cyan-500 text-black'
                : 'text-stone-300 hover:text-white hover:bg-stone-800'
            }`}
          >
            <Compass className="w-4 h-4" />
            <span>Circle of 5ths</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('fretboard')}
            className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-bold flex items-center gap-2 transition ${
              activeTab === 'fretboard'
                ? 'bg-cyan-500 text-black'
                : 'text-stone-300 hover:text-white hover:bg-stone-800'
            }`}
          >
            <Grid className="w-4 h-4" />
            <span>Fretboard Explorer</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('chords')}
            className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-bold flex items-center gap-2 transition ${
              activeTab === 'chords'
                ? 'bg-cyan-500 text-black'
                : 'text-stone-300 hover:text-white hover:bg-stone-800'
            }`}
          >
            <LayoutGrid className="w-4 h-4" />
            <span>Chord Charts</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('guide')}
            className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-bold flex items-center gap-2 transition ${
              activeTab === 'guide'
                ? 'bg-cyan-500 text-black'
                : 'text-stone-300 hover:text-white hover:bg-stone-800'
            }`}
          >
            <BookOpen className="w-4 h-4" />
            <span>Theory Guide</span>
          </button>
        </div>

        {/* Cross-Module Practice Bridges */}
        <div className="flex flex-wrap items-center gap-2">
          {onLaunchScalePractice && (
            <button
              type="button"
              onClick={() =>
                onLaunchScalePractice({
                  root: activeRoot,
                  scaleId: activeScaleDef.id,
                  box: selectedBox > 0 ? selectedBox : 1,
                })
              }
              className="px-3.5 py-2 rounded-xl bg-stone-800 hover:bg-cyan-500 hover:text-black text-cyan-300 border border-stone-700 text-xs font-mono font-bold flex items-center gap-1.5 transition"
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Practice {noteFormatter(activeRoot)} {activeScaleDef.name.replace(/\s*\(.*?\)/g, '')}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
          {onLaunchChordPractice && (
            <button
              type="button"
              onClick={() =>
                onLaunchChordPractice({
                  key: keyEntry.majorRoot,
                  progressionId: 'pop_4_chord',
                })
              }
              className="px-3.5 py-2 rounded-xl bg-stone-800 hover:bg-emerald-500 hover:text-black text-emerald-300 border border-stone-700 text-xs font-mono font-bold flex items-center gap-1.5 transition"
            >
              <Music className="w-3.5 h-3.5" />
              <span>Practice Chords in {keyEntry.majorLabel}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* TAB 1: CIRCLE OF 5THS + KEY INSPECTOR + CONNECTED FRETBOARD */}
      {activeTab === 'circle' && (
        <div className="w-full flex flex-col gap-5">
          <div className="w-full grid grid-cols-1 lg:grid-cols-[440px_1fr] gap-5 items-start">
            {/* Left Column: Radial Circle + Mode Toggles */}
            <div className="w-full flex flex-col gap-3">
              <CircleOfFifthsVisualizer
                selectedPosition={selectedPosition}
                tonality={tonality}
                onSelectPosition={handleSelectCirclePosition}
                showRomanOverlay={showRomanOverlay}
              />

              {/* Quick Key & Tonality Strip */}
              <div className="bg-stone-900/90 border border-stone-800 rounded-2xl p-3 flex flex-col gap-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex rounded-xl bg-stone-950 p-0.5 border border-stone-800 text-xs">
                    <button
                      type="button"
                      onClick={() => handleSelectCirclePosition(selectedPosition, 'major')}
                      className={`px-3 py-1.5 rounded-lg font-bold transition ${
                        tonality === 'major' ? 'bg-cyan-500 text-black' : 'text-stone-300 hover:text-white'
                      }`}
                    >
                      Major Key
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSelectCirclePosition(selectedPosition, 'minor')}
                      className={`px-3 py-1.5 rounded-lg font-bold transition ${
                        tonality === 'minor' ? 'bg-emerald-500 text-black' : 'text-stone-300 hover:text-white'
                      }`}
                    >
                      Relative Minor
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => setShowRomanOverlay((r) => !r)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-mono font-bold border transition ${
                      showRomanOverlay
                        ? 'bg-amber-500/15 border-amber-500/50 text-amber-300'
                        : 'bg-stone-800 border-stone-700 text-stone-400'
                    }`}
                  >
                    Roman Numerals: {showRomanOverlay ? 'ON' : 'OFF'}
                  </button>
                </div>

                <div className="grid grid-cols-6 gap-1.5">
                  {CIRCLE_OF_FIFTHS_KEYS.map((k) => {
                    const isSel = k.position === selectedPosition;
                    return (
                      <button
                        key={`key-btn-${k.position}`}
                        type="button"
                        onClick={() => handleSelectCirclePosition(k.position)}
                        className={`py-1.5 px-1 rounded-lg font-mono text-xs font-bold border transition ${
                          isSel
                            ? 'bg-cyan-500 text-black border-cyan-300'
                            : 'bg-stone-950 hover:bg-stone-800 text-stone-300 border-stone-800'
                        }`}
                      >
                        {tonality === 'major' ? k.majorLabel : k.minorLabel}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Right Column: Key Signature, Harmonic Neighbors, Diatonic Chords */}
            <div className="w-full flex flex-col gap-4">
              {/* Key Summary & Progression Audition */}
              <div className="bg-stone-900/90 border border-stone-800 rounded-3xl p-5 flex flex-col gap-4">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="text-xs font-mono text-stone-400 uppercase tracking-wider">
                      Selected Tonal Center · Relative {tonality === 'major' ? keyEntry.minorLabel : `${keyEntry.majorLabel} Major`}
                    </div>
                    <h2 className="text-3xl font-black text-white mt-0.5">{activeKeyLabel}</h2>
                    <div className="text-sm font-mono text-cyan-300 mt-1">
                      Key Signature: {keyEntry.signatureLabel}
                    </div>
                    {keyEntry.enharmonicNote && (
                      <div className="text-xs font-mono text-stone-400 mt-1">
                        {keyEntry.enharmonicNote}
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={handleHearKeyScale}
                      className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-black text-xs font-black flex items-center gap-1.5 transition"
                    >
                      <Volume2 className="w-4 h-4" />
                      <span>Hear Scale</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleHearCadence([0, 3, 4, 0])}
                      className="px-3.5 py-2 rounded-xl bg-stone-800 hover:bg-stone-700 text-amber-300 border border-stone-700 text-xs font-mono font-bold flex items-center gap-1.5 transition"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                      <span>{tonality === 'major' ? 'Play I–IV–V–I' : 'Play i–iv–v–i'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleHearCadence(tonality === 'major' ? [1, 4, 0] : [5, 6, 0])}
                      className="px-3.5 py-2 rounded-xl bg-stone-800 hover:bg-stone-700 text-stone-200 border border-stone-700 text-xs font-mono font-bold flex items-center gap-1.5 transition"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                      <span>{tonality === 'major' ? 'Play ii–V–I' : 'Play VI–VII–i'}</span>
                    </button>
                  </div>
                </div>

                {/* Key Notes & Harmonic Neighbors */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-3 border-t border-stone-800/80">
                  <div className="bg-stone-950/80 border border-stone-800 rounded-2xl p-3.5">
                    <div className="text-[11px] font-mono uppercase text-stone-400 mb-2">
                      Scale Notes ({activeScaleDef.name})
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {scaleNotes.map((sn) => (
                        <button
                          key={`scale-pill-${sn.noteName}`}
                          type="button"
                          onClick={() => audioEngine.playReferenceNote(sn.noteName, 4, 0.9)}
                          className={`px-2.5 py-1.5 rounded-lg font-mono text-xs font-bold border transition ${
                            sn.isRoot
                              ? 'bg-emerald-500 text-black border-emerald-300'
                              : 'bg-stone-900 hover:bg-stone-800 text-cyan-300 border-stone-700'
                          }`}
                        >
                          {noteFormatter(sn.noteName)}{' '}
                          <span className="opacity-70 text-[10px]">({sn.degreeName})</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="bg-stone-950/80 border border-stone-800 rounded-2xl p-3.5">
                    <div className="text-[11px] font-mono uppercase text-stone-400 mb-2">
                      Circle Neighbors (Rotate Key)
                    </div>
                    <div className="grid grid-cols-3 gap-2 text-center font-mono">
                      <button
                        type="button"
                        onClick={() => handleSelectCirclePosition(neighborhood.subdominant.position)}
                        className="p-2 rounded-xl bg-stone-900 hover:bg-stone-800 border border-amber-500/30 text-amber-300 transition"
                      >
                        <div className="text-[10px] text-stone-400">CCW (-1 / IV)</div>
                        <div className="text-sm font-black">
                          {tonality === 'major'
                            ? neighborhood.subdominant.majorLabel
                            : neighborhood.subdominant.minorLabel}
                        </div>
                      </button>
                      <div className="p-2 rounded-xl bg-cyan-950/40 border border-cyan-500/50 text-cyan-200">
                        <div className="text-[10px] text-cyan-400">Tonic (I)</div>
                        <div className="text-sm font-black">
                          {tonality === 'major' ? keyEntry.majorLabel : keyEntry.minorLabel}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleSelectCirclePosition(neighborhood.dominant.position)}
                        className="p-2 rounded-xl bg-stone-900 hover:bg-stone-800 border border-amber-500/30 text-amber-300 transition"
                      >
                        <div className="text-[10px] text-stone-400">CW (+1 / V)</div>
                        <div className="text-sm font-black">
                          {tonality === 'major'
                            ? neighborhood.dominant.majorLabel
                            : neighborhood.dominant.minorLabel}
                        </div>
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* 7 Diatonic Chords Grid */}
              <div className="bg-stone-900/90 border border-stone-800 rounded-3xl p-5 flex flex-col gap-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-lg font-black text-white">
                      Diatonic Chords in {activeKeyLabel}
                    </h3>
                    <p className="text-xs text-stone-400 font-mono">
                      Click any chord to hear it and highlight its chord tones on the fretboard below
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    {selectedChord && (
                      <button
                        type="button"
                        onClick={() => setSelectedChordIdx(null)}
                        className="px-2.5 py-1.5 rounded-xl bg-amber-500/20 text-amber-300 border border-amber-500/40 text-xs font-mono font-bold flex items-center gap-1"
                      >
                        <X className="w-3.5 h-3.5" />
                        Clear Overlay
                      </button>
                    )}
                    <div className="flex rounded-xl bg-stone-950 p-0.5 border border-stone-800 text-xs">
                      <button
                        type="button"
                        onClick={() => setChordDisplayType('triad')}
                        className={`px-3 py-1.5 rounded-lg font-bold transition ${
                          chordDisplayType === 'triad' ? 'bg-amber-500 text-black' : 'text-stone-300'
                        }`}
                      >
                        Triads
                      </button>
                      <button
                        type="button"
                        onClick={() => setChordDisplayType('seventh')}
                        className={`px-3 py-1.5 rounded-lg font-bold transition ${
                          chordDisplayType === 'seventh' ? 'bg-amber-500 text-black' : 'text-stone-300'
                        }`}
                      >
                        7th Chords
                      </button>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-7 gap-2.5">
                  {diatonicChords.map((ch, idx) => {
                    const isSelected = selectedChordIdx === idx;
                    const chordName =
                      chordDisplayType === 'seventh' ? ch.seventhSymbol : ch.triadSymbol;
                    return (
                      <button
                        key={`diatonic-${ch.roman}-${idx}`}
                        type="button"
                        onClick={() => handleSelectDiatonicChord(ch, idx)}
                        className={`p-3 rounded-2xl border text-left transition flex flex-col justify-between gap-2 ${
                          isSelected
                            ? 'bg-amber-500 text-black border-amber-300 shadow-lg shadow-amber-500/20'
                            : 'bg-stone-950/80 hover:bg-stone-800 text-stone-100 border-stone-800'
                        }`}
                      >
                        <div className="flex items-center justify-between w-full">
                          <span
                            className={`text-xs font-mono font-black ${
                              isSelected
                                ? 'text-stone-900'
                                : ch.quality === 'Major'
                                ? 'text-cyan-400'
                                : ch.quality === 'Minor'
                                ? 'text-emerald-400'
                                : 'text-rose-400'
                            }`}
                          >
                            {ch.roman}
                          </span>
                          <Volume2 className={`w-3.5 h-3.5 ${isSelected ? 'text-black' : 'text-stone-500'}`} />
                        </div>

                        <div>
                          <div className="text-lg font-black leading-tight">{chordName}</div>
                          <div
                            className={`text-[10px] font-mono mt-0.5 ${
                              isSelected ? 'text-stone-900' : 'text-stone-400'
                            }`}
                          >
                            {ch.displayNotes.join(' · ')}
                          </div>
                        </div>

                        <div
                          className={`text-[10px] font-mono leading-tight ${
                            isSelected ? 'text-stone-900 font-bold' : 'text-stone-500'
                          }`}
                        >
                          {ch.harmonicFunction}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* Connected Fretboard Preview in Circle Tab */}
          <div className="w-full flex flex-col gap-3">
            <div className="bg-stone-900/80 border border-stone-800 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-3">
                <span className="text-sm font-black text-white">
                  Fretboard View: {noteFormatter(activeRoot)} {activeScaleDef.name}
                  {selectedChord ? ` · Highlighting ${chordDisplayType === 'seventh' ? selectedChord.seventhSymbol : selectedChord.triadSymbol}` : ''}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={instrumentTuning}
                  onChange={(e) => setInstrumentTuning(e.target.value)}
                  aria-label="Instrument tuning"
                  className="bg-stone-800 text-white text-xs font-bold px-3 py-2 rounded-xl border border-stone-700"
                >
                  {Object.values(GUITAR_TUNINGS).map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>

                <select
                  value={scaleId}
                  onChange={(e) => setScaleId(e.target.value)}
                  aria-label="Scale or mode"
                  className="bg-stone-800 text-white text-xs font-bold px-3 py-2 rounded-xl border border-stone-700"
                >
                  {Object.values(SCALES).map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>

                <div className="flex rounded-xl bg-stone-950 p-0.5 border border-stone-800 text-xs">
                  <button
                    type="button"
                    onClick={() => setDisplayMode('names')}
                    className={`px-3 py-1.5 rounded-lg font-bold transition ${
                      displayMode === 'names' ? 'bg-cyan-500 text-black' : 'text-stone-300'
                    }`}
                  >
                    Notes
                  </button>
                  <button
                    type="button"
                    onClick={() => setDisplayMode('degrees')}
                    className={`px-3 py-1.5 rounded-lg font-bold transition ${
                      displayMode === 'degrees' ? 'bg-cyan-500 text-black' : 'text-stone-300'
                    }`}
                  >
                    Degrees
                  </button>
                </div>
              </div>
            </div>

            <FretboardVisualizer
              tuning={currentTuning}
              minFret={0}
              maxFret={15}
              highlightedNotes={scaleNotes}
              highlightedPositions={boxPositions}
              displayMode={displayMode}
              noteFormatter={noteFormatter}
              chordOverlayNotes={chordOverlayNotes}
              chordOverlayRoot={selectedChord ? selectedChord.rootNote : null}
              chordOverlayLabel={
                selectedChord
                  ? chordDisplayType === 'seventh'
                    ? selectedChord.seventhSymbol
                    : selectedChord.triadSymbol
                  : null
              }
              onFretClick={(s, f) => setInspectedFret({ stringNumber: s, fret: f })}
            />

            {inspectedNoteInfo && (
              <div className="bg-stone-900/90 border border-stone-800 rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs font-mono">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="text-white font-black text-sm">
                    {inspectedNoteInfo.spelledName}
                    {inspectedNoteInfo.octave}
                  </span>
                  <span className="text-stone-400">
                    String {inspectedNoteInfo.stringNumber} · Fret {inspectedNoteInfo.fret}
                  </span>
                  <span className="text-cyan-300 font-bold">
                    Interval from {noteFormatter(activeRoot)}: {inspectedNoteInfo.interval.shortLabel} ({inspectedNoteInfo.interval.fullName})
                  </span>
                  <span className="text-stone-400">
                    {inspectedNoteInfo.frequency.toFixed(1)} Hz
                  </span>
                </div>
                <span className="text-stone-400">{inspectedNoteInfo.interval.character}</span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: FULL FRETBOARD EXPLORER */}
      {activeTab === 'fretboard' && (
        <div className="w-full flex flex-col gap-5">
          {/* Controls Panel */}
          <div className="w-full bg-stone-900/90 border border-stone-800 rounded-2xl p-5 flex flex-wrap items-end justify-between gap-4">
            <div className="flex flex-wrap items-end gap-3">
              <div>
                <label className="text-[11px] uppercase font-mono text-stone-400 block mb-1">
                  Key / Root
                </label>
                <select
                  value={selectedPosition}
                  onChange={(e) => handleSelectCirclePosition(Number(e.target.value))}
                  aria-label="Key root"
                  className="bg-stone-800 text-white font-bold px-3 py-2 rounded-xl border border-stone-700 text-sm"
                >
                  {CIRCLE_OF_FIFTHS_KEYS.map((k) => (
                    <option key={`exp-key-${k.position}`} value={k.position}>
                      {tonality === 'major' ? `${k.majorLabel} Major` : `${k.minorLabel} (Minor)`}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-[11px] uppercase font-mono text-stone-400 block mb-1">
                  Scale / Mode
                </label>
                <select
                  value={scaleId}
                  onChange={(e) => setScaleId(e.target.value)}
                  aria-label="Scale or mode selector"
                  className="bg-stone-800 text-white font-bold px-3 py-2 rounded-xl border border-stone-700 text-sm"
                >
                  {Object.values(SCALES).map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-[11px] uppercase font-mono text-stone-400 block mb-1">
                  Instrument & Tuning
                </label>
                <select
                  value={instrumentTuning}
                  onChange={(e) => setInstrumentTuning(e.target.value)}
                  aria-label="Instrument tuning selector"
                  className="bg-stone-800 text-white font-bold px-3 py-2 rounded-xl border border-stone-700 text-sm"
                >
                  {Object.values(GUITAR_TUNINGS).map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-[11px] uppercase font-mono text-stone-400 block mb-1">
                  Position Box
                </label>
                <select
                  value={selectedBox}
                  onChange={(e) => setSelectedBox(Number(e.target.value))}
                  aria-label="Fretboard box filter"
                  className="bg-stone-800 text-white font-bold px-3 py-2 rounded-xl border border-stone-700 text-sm"
                >
                  <option value={0}>Full Neck</option>
                  <option value={1}>Box 1 (CAGED Root)</option>
                  <option value={2}>Box 2</option>
                  <option value={3}>Box 3</option>
                  <option value={4}>Box 4</option>
                  <option value={5}>Box 5</option>
                </select>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex rounded-xl bg-stone-950 p-0.5 border border-stone-800 text-xs">
                <button
                  type="button"
                  onClick={() => setDisplayMode('names')}
                  className={`px-3 py-2 rounded-lg font-bold transition ${
                    displayMode === 'names' ? 'bg-cyan-500 text-black' : 'text-stone-300'
                  }`}
                >
                  Note Names
                </button>
                <button
                  type="button"
                  onClick={() => setDisplayMode('degrees')}
                  className={`px-3 py-2 rounded-lg font-bold transition ${
                    displayMode === 'degrees' ? 'bg-cyan-500 text-black' : 'text-stone-300'
                  }`}
                >
                  Intervals / Degrees
                </button>
              </div>

              <div className="flex rounded-xl bg-stone-950 p-0.5 border border-stone-800 text-xs">
                <button
                  type="button"
                  onClick={() => setFretSpan(15)}
                  className={`px-3 py-2 rounded-lg font-mono font-bold transition ${
                    fretSpan === 15 ? 'bg-stone-700 text-white' : 'text-stone-400'
                  }`}
                >
                  0–15 Frets
                </button>
                <button
                  type="button"
                  onClick={() => setFretSpan(22)}
                  className={`px-3 py-2 rounded-lg font-mono font-bold transition ${
                    fretSpan === 22 ? 'bg-stone-700 text-white' : 'text-stone-400'
                  }`}
                >
                  0–22 Frets
                </button>
              </div>

              <button
                type="button"
                onClick={handleHearKeyScale}
                className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-black text-xs flex items-center gap-1.5 transition"
              >
                <Volume2 className="w-4 h-4" />
                <span>Play Scale</span>
              </button>
            </div>
          </div>

          {/* Diatonic Chord Tone Overlay Bar */}
          <div className="bg-stone-900/70 border border-stone-800 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs font-mono uppercase text-stone-400 font-bold">
              Highlight Chord Tones on Neck:
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setSelectedChordIdx(null)}
                className={`px-3 py-1.5 rounded-xl text-xs font-mono font-bold border transition ${
                  selectedChordIdx === null
                    ? 'bg-cyan-500 text-black border-cyan-300'
                    : 'bg-stone-950 text-stone-300 border-stone-800'
                }`}
              >
                All Scale Notes
              </button>
              {diatonicChords.map((ch, idx) => (
                <button
                  key={`exp-chord-${idx}`}
                  type="button"
                  onClick={() => handleSelectDiatonicChord(ch, idx)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-mono font-bold border transition ${
                    selectedChordIdx === idx
                      ? 'bg-amber-500 text-black border-amber-300'
                      : 'bg-stone-950 hover:bg-stone-800 text-stone-200 border-stone-800'
                  }`}
                >
                  {ch.roman}: {chordDisplayType === 'seventh' ? ch.seventhSymbol : ch.triadSymbol}
                </button>
              ))}
            </div>
          </div>

          <FretboardVisualizer
            tuning={currentTuning}
            minFret={0}
            maxFret={fretSpan}
            highlightedNotes={scaleNotes}
            highlightedPositions={boxPositions}
            displayMode={displayMode}
            noteFormatter={noteFormatter}
            chordOverlayNotes={chordOverlayNotes}
            chordOverlayRoot={selectedChord ? selectedChord.rootNote : null}
            chordOverlayLabel={
              selectedChord
                ? chordDisplayType === 'seventh'
                  ? selectedChord.seventhSymbol
                  : selectedChord.triadSymbol
                : null
            }
            onFretClick={(s, f) => setInspectedFret({ stringNumber: s, fret: f })}
          />

          {/* Selected Fret Detail Card */}
          <div className="bg-stone-900/80 border border-stone-800 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-4">
            {inspectedNoteInfo ? (
              <>
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-2xl bg-cyan-500/20 border border-cyan-500/40 text-cyan-300 font-black text-xl flex items-center justify-center">
                    {inspectedNoteInfo.spelledName}
                  </div>
                  <div>
                    <div className="text-base font-black text-white">
                      {inspectedNoteInfo.spelledName}
                      {inspectedNoteInfo.octave} · {inspectedNoteInfo.interval.fullName}
                    </div>
                    <div className="text-xs font-mono text-stone-400">
                      String {inspectedNoteInfo.stringNumber} · Fret {inspectedNoteInfo.fret} ·{' '}
                      {inspectedNoteInfo.frequency.toFixed(2)} Hz · MIDI {inspectedNoteInfo.midi}
                    </div>
                  </div>
                </div>
                <div className="text-xs font-mono text-amber-300 bg-amber-950/30 border border-amber-900/40 px-3 py-2 rounded-xl">
                  {inspectedNoteInfo.interval.character}
                </div>
              </>
            ) : (
              <div className="text-xs font-mono text-stone-400">
                Click any note on the fretboard diagram to hear its pitch and inspect its interval from {noteFormatter(activeRoot)}.
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: CHORD CHART REFERENCE & ALTERNATIVE VOICINGS */}
      {activeTab === 'chords' && (
        <ChordChartReferencePanel
          initialRoot={chordRootFilter}
          initialQuery={chordQueryFilter}
          onPracticeChord={
            onLaunchChordPractice
              ? (root) =>
                  onLaunchChordPractice({
                    key: root,
                    progressionId: 'pop_4_chord',
                  })
              : undefined
          }
        />
      )}

      {/* TAB 4: COMPREHENSIVE MUSIC THEORY GUIDE */}
      {activeTab === 'guide' && (
        <TheoryGuidePanel
          onApplyPresetToFretboard={(preset) => {
            setScaleId(preset.scaleId);
            setDisplayMode(preset.displayMode);
            setSelectedBox(preset.box ?? 0);
            setActiveTab('fretboard');
          }}
        />
      )}
    </div>
  );
};
