import React, { useState } from 'react';
import { THEORY_GUIDE_TOPICS, type TheoryGuideTopic } from '../../utils/circleOfFifths.ts';
import { audioEngine } from '../../utils/audioEngine.ts';
import { BookOpen, Volume2, Layers, Search } from 'lucide-react';

export interface TheoryGuidePanelProps {
  onApplyPresetToFretboard: (preset: {
    scaleId: string;
    displayMode: 'names' | 'degrees';
    box?: number;
  }) => void;
}

const SHORT_TAB_LABELS: Record<TheoryGuideTopic['id'], string> = {
  circle: 'Circle of 5ths',
  intervals: 'Intervals & Neck',
  chords: 'Chords & Harmony',
  modes: 'Scales & Modes',
  caged: 'CAGED & Songs',
};

export const TheoryGuidePanel: React.FC<TheoryGuidePanelProps> = ({
  onApplyPresetToFretboard,
}) => {
  const [activeTopicId, setActiveTopicId] = useState<TheoryGuideTopic['id']>('circle');
  const [searchQuery, setSearchQuery] = useState('');

  const trimmedQuery = searchQuery.trim().toLowerCase();

  const visibleTopics = trimmedQuery
    ? THEORY_GUIDE_TOPICS.map((topic) => ({
        ...topic,
        cards: topic.cards.filter(
          (c) =>
            c.heading.toLowerCase().includes(trimmedQuery) ||
            c.explanation.toLowerCase().includes(trimmedQuery) ||
            c.guitarTip.toLowerCase().includes(trimmedQuery) ||
            (c.formula && c.formula.toLowerCase().includes(trimmedQuery))
        ),
      })).filter((t) => t.cards.length > 0 || t.title.toLowerCase().includes(trimmedQuery))
    : THEORY_GUIDE_TOPICS.filter((t) => t.id === activeTopicId);

  const handlePlayAudioDemo = (demo: NonNullable<TheoryGuideTopic['cards'][number]['audioDemo']>) => {
    if (demo.type === 'chord') {
      audioEngine.playChordTones(demo.notes);
    } else {
      audioEngine.playScaleTones(demo.notes);
    }
  };

  return (
    <div className="w-full flex flex-col gap-5">
      {/* Guide Navigation & Search */}
      <div className="w-full bg-stone-900/90 border border-stone-800 rounded-2xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1.5">
          {THEORY_GUIDE_TOPICS.map((topic) => {
            const isActive = !trimmedQuery && topic.id === activeTopicId;
            return (
              <button
                key={topic.id}
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setActiveTopicId(topic.id);
                }}
                aria-label={topic.title}
                className={`px-3 py-2 rounded-xl text-xs font-bold transition ${
                  isActive
                    ? 'bg-cyan-500 text-black'
                    : 'bg-stone-800 hover:bg-stone-700 text-stone-300'
                }`}
              >
                {SHORT_TAB_LABELS[topic.id]}
              </button>
            );
          })}
        </div>

        <div className="relative min-w-[230px]">
          <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search intervals, modes, CAGED..."
            aria-label="Search music theory guide"
            className="w-full bg-stone-950 border border-stone-700 rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder:text-stone-500 focus:outline-none focus:ring-2 focus:ring-cyan-500"
          />
        </div>
      </div>

      {/* Topic Sections */}
      {visibleTopics.length === 0 ? (
        <div className="w-full bg-stone-900/60 border border-stone-800 rounded-2xl p-8 text-center text-sm text-stone-400 font-mono">
          No theory guide topics match "{searchQuery}". Clear the search to browse all sections.
        </div>
      ) : (
        visibleTopics.map((topic) => (
          <section key={topic.id} className="w-full flex flex-col gap-4">
            <div className="bg-stone-900/80 border border-stone-800 rounded-2xl p-5">
              <div className="flex items-center gap-2.5 text-cyan-300 mb-1">
                <BookOpen className="w-5 h-5" />
                <h2 className="text-xl font-black text-white">{topic.title}</h2>
              </div>
              <p className="text-sm text-stone-300 leading-relaxed">{topic.summary}</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {topic.cards.map((card, idx) => (
                <article
                  key={`${topic.id}-card-${idx}`}
                  className="bg-stone-950/90 border border-stone-800 rounded-2xl p-5 flex flex-col justify-between gap-4"
                >
                  <div className="flex flex-col gap-2.5">
                    <h3 className="text-base font-black text-white leading-snug">
                      {card.heading}
                    </h3>
                    {card.formula && (
                      <div className="px-3 py-2 rounded-xl bg-stone-900 border border-stone-800 font-mono text-xs text-amber-300 font-bold">
                        {card.formula}
                      </div>
                    )}
                    <p className="text-xs sm:text-sm text-stone-300 leading-relaxed">
                      {card.explanation}
                    </p>
                    <div className="text-xs text-emerald-300/90 bg-emerald-950/25 border border-emerald-900/40 rounded-xl px-3 py-2">
                      Guitar Tip: {card.guitarTip}
                    </div>
                  </div>

                  {(card.audioDemo || card.fretboardPreset) && (
                    <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-stone-800/80">
                      {card.audioDemo && (
                        <button
                          type="button"
                          onClick={() => handlePlayAudioDemo(card.audioDemo!)}
                          className="px-3 py-2 rounded-xl bg-stone-800 hover:bg-stone-700 text-amber-300 text-xs font-mono font-bold flex items-center gap-1.5 border border-stone-700 transition"
                        >
                          <Volume2 className="w-3.5 h-3.5" />
                          <span>{card.audioDemo.label}</span>
                        </button>
                      )}
                      {card.fretboardPreset && (
                        <button
                          type="button"
                          onClick={() => onApplyPresetToFretboard(card.fretboardPreset!)}
                          className="px-3 py-2 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-300 text-xs font-mono font-bold flex items-center gap-1.5 border border-cyan-500/40 transition"
                        >
                          <Layers className="w-3.5 h-3.5" />
                          <span>{card.fretboardPreset.label}</span>
                        </button>
                      )}
                    </div>
                  )}
                </article>
              ))}
            </div>
          </section>
        ))
      )}
    </div>
  );
};
