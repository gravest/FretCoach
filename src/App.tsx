/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Navigation } from './components/Navigation.tsx';
import { HomeScreen } from './components/HomeScreen.tsx';
import { ScalePracticeModule } from './components/modules/ScalePracticeModule.tsx';
import { FretboardMasteryModule } from './components/modules/FretboardMasteryModule.tsx';
import { ChordProgressionModule } from './components/modules/ChordProgressionModule.tsx';
import { StrummingRhythmModule } from './components/modules/StrummingRhythmModule.tsx';
import { TravisPickingModule } from './components/modules/TravisPickingModule.tsx';
import { TheoryCircleModule } from './components/modules/TheoryCircleModule.tsx';
import { ProTunerModule } from './components/modules/ProTunerModule.tsx';
import { TunerCalibrationModal } from './components/modals/TunerCalibrationModal.tsx';
import { SettingsModal } from './components/modals/SettingsModal.tsx';
import { HistoryModal } from './components/modals/HistoryModal.tsx';
import { RoutinesModal } from './components/modals/RoutinesModal.tsx';
import { audioEngine } from './utils/audioEngine.ts';
import { getStoredSettings } from './utils/practiceStorage.ts';

export default function App() {
  const [currentModule, setCurrentModule] = useState<'home' | 'tuner' | 'scales' | 'fretboard' | 'chords' | 'strumming' | 'travis' | 'theory'>('home');
  const [moduleConfig, setModuleConfig] = useState<Record<string, unknown> | undefined>(undefined);

  // Modals state
  const [isTunerOpen, setIsTunerOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [isRoutinesOpen, setIsRoutinesOpen] = useState(false);

  // Initialize stored settings on mount
  useEffect(() => {
    const saved = getStoredSettings();
    audioEngine.settings = { ...saved };
  }, []);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [currentModule]);

  // Global Escape key handler
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (isTunerOpen) setIsTunerOpen(false);
        else if (isSettingsOpen) setIsSettingsOpen(false);
        else if (isHistoryOpen) setIsHistoryOpen(false);
        else if (isRoutinesOpen) setIsRoutinesOpen(false);
        else if (currentModule !== 'home') setCurrentModule('home');
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isTunerOpen, isSettingsOpen, isHistoryOpen, isRoutinesOpen, currentModule]);

  const handleSelectModule = (
    module: 'tuner' | 'scales' | 'fretboard' | 'chords' | 'strumming' | 'travis' | 'theory',
    config?: Record<string, unknown>
  ) => {
    setModuleConfig(config);
    setCurrentModule(module);
  };

  return (
    <div className="min-h-screen bg-stone-950 text-stone-100 flex flex-col font-sans selection:bg-cyan-500 selection:text-black overflow-x-hidden">
      {/* Navigation Header */}
      <Navigation
        currentModule={currentModule}
        onNavigate={(mod) => {
          setModuleConfig(undefined);
          setCurrentModule(mod);
        }}
        onOpenTuner={() => setCurrentModule('tuner')}
        onOpenSettings={() => setIsSettingsOpen(true)}
        onOpenHistory={() => setIsHistoryOpen(true)}
        onOpenRoutines={() => setIsRoutinesOpen(true)}
      />

      {/* Main Practice Workspace */}
      <main className="flex-1 max-w-7xl w-full min-w-0 mx-auto p-3 sm:p-4 md:p-6 lg:p-8 flex flex-col items-center">
        {currentModule === 'home' && (
          <HomeScreen
            onSelectModule={handleSelectModule}
            onOpenTuner={() => setCurrentModule('tuner')}
            onOpenHistory={() => setIsHistoryOpen(true)}
            onOpenRoutines={() => setIsRoutinesOpen(true)}
          />
        )}

        {currentModule === 'tuner' && (
          <ProTunerModule
            onBackToHome={() => setCurrentModule('home')}
            onOpenCalibration={() => setIsTunerOpen(true)}
          />
        )}

        {currentModule === 'scales' && (
          <ScalePracticeModule
            initialConfig={moduleConfig as any}
            onBackToHome={() => setCurrentModule('home')}
          />
        )}

        {currentModule === 'fretboard' && (
          <FretboardMasteryModule
            initialConfig={moduleConfig as any}
            onBackToHome={() => setCurrentModule('home')}
          />
        )}

        {currentModule === 'chords' && (
          <ChordProgressionModule
            initialConfig={moduleConfig as any}
            onBackToHome={() => setCurrentModule('home')}
            onOpenChordCharts={(root) =>
              handleSelectModule('theory', { tab: 'chords', chordRoot: root })
            }
          />
        )}

        {currentModule === 'strumming' && (
          <StrummingRhythmModule
            initialConfig={moduleConfig as any}
            onBackToHome={() => setCurrentModule('home')}
          />
        )}

        {currentModule === 'travis' && (
          <TravisPickingModule
            initialConfig={moduleConfig as any}
            onBackToHome={() => setCurrentModule('home')}
          />
        )}

        {currentModule === 'theory' && (
          <TheoryCircleModule
            initialConfig={moduleConfig as any}
            onBackToHome={() => setCurrentModule('home')}
            onLaunchScalePractice={(cfg) => handleSelectModule('scales', cfg)}
            onLaunchChordPractice={(cfg) => handleSelectModule('chords', cfg)}
          />
        )}
      </main>

      {/* Footer Info */}
      <footer className="w-full border-t border-stone-800/60 py-4 px-4 sm:px-6 text-center text-xs font-mono text-stone-400">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-2">
          <span>FretCoach Pro • Interactive Guitar Practice Instrument Panel</span>
          <div className="hidden sm:flex flex-wrap items-center justify-center gap-x-4 gap-y-1">
            <span>[Space] Play/Pause</span>
            <span>[M] Metronome</span>
            <span>[R] Restart</span>
            <span>[N] Next</span>
            <span>[F] Fullscreen</span>
            <span>[T] Tuner</span>
          </div>
        </div>
      </footer>

      {/* Modals */}
      <TunerCalibrationModal
        isOpen={isTunerOpen}
        onClose={() => setIsTunerOpen(false)}
      />

      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
      />

      <HistoryModal
        isOpen={isHistoryOpen}
        onClose={() => setIsHistoryOpen(false)}
      />

      <RoutinesModal
        isOpen={isRoutinesOpen}
        onClose={() => setIsRoutinesOpen(false)}
        onStartExercise={(mod, cfg) => {
          handleSelectModule(mod, cfg);
        }}
      />
    </div>
  );
}
