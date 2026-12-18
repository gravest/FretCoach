import React, { useState, useEffect } from 'react';
import {
  Maximize2,
  Minimize2,
  Mic,
  MicOff,
  Sliders,
  Award,
  Sparkles,
  Guitar,
  Home,
  Bell,
  BellOff,
  Compass,
  Menu,
  X,
  ChevronLeft,
  Layers,
  MapPin,
  Music,
  Activity,
  Hand,
  Gauge,
} from 'lucide-react';
import { audioEngine, type MicStatus } from '../utils/audioEngine.ts';

export type AppModuleId =
  | 'home'
  | 'tuner'
  | 'scales'
  | 'fretboard'
  | 'chords'
  | 'strumming'
  | 'travis'
  | 'theory';

const MODULE_META: Record<AppModuleId, { label: string; shortLabel: string }> = {
  home: { label: 'Dashboard', shortLabel: 'Dashboard' },
  tuner: { label: 'Pro Tuner', shortLabel: 'Tuner' },
  scales: { label: 'Scale Practice', shortLabel: 'Scales' },
  fretboard: { label: 'Fretboard & Notes', shortLabel: 'Fretboard' },
  chords: { label: 'Chord Progressions', shortLabel: 'Chords' },
  strumming: { label: 'Strumming & Rhythm', shortLabel: 'Rhythm' },
  travis: { label: 'Travis Picking', shortLabel: 'Travis' },
  theory: { label: 'Circle of 5ths & Theory', shortLabel: 'Theory & 5ths' },
};

export interface NavigationProps {
  currentModule: AppModuleId;
  onNavigate: (module: AppModuleId) => void;
  onOpenTuner: () => void;
  onOpenSettings: () => void;
  onOpenHistory: () => void;
  onOpenRoutines: () => void;
}

export const Navigation: React.FC<NavigationProps> = ({
  currentModule,
  onNavigate,
  onOpenTuner,
  onOpenSettings,
  onOpenHistory,
  onOpenRoutines,
}) => {
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [micStatus, setMicStatus] = useState<MicStatus>(audioEngine.micStatus);
  const [isMetronomeMuted, setIsMetronomeMuted] = useState(audioEngine.isMetronomeMuted());
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  // Poll mic and metronome status periodically
  useEffect(() => {
    const interval = setInterval(() => {
      setMicStatus(audioEngine.micStatus);
      setIsMetronomeMuted(audioEngine.isMetronomeMuted());
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  // Close mobile menu when route changes
  useEffect(() => {
    setIsMobileMenuOpen(false);
  }, [currentModule]);

  const toggleMetronome = () => {
    const nextMuted = audioEngine.toggleMetronomeMuted();
    setIsMetronomeMuted(nextMuted);
  };

  const toggleFullscreen = async () => {
    if (!document.fullscreenElement) {
      try {
        await document.documentElement.requestFullscreen();
      } catch (err) {
        console.warn('Fullscreen request failed:', err);
      }
    } else {
      try {
        await document.exitFullscreen();
      } catch (err) {
        console.warn('Exit fullscreen failed:', err);
      }
    }
  };

  const toggleMicrophone = async () => {
    if (audioEngine.micStatus === 'active') {
      audioEngine.stopMicrophone();
      setMicStatus('uninitialized');
    } else {
      await audioEngine.startMicrophone();
      setMicStatus(audioEngine.micStatus);
    }
  };

  // Keyboard shortcuts: F for fullscreen, T for tuner, M for metronome, Escape closes menu
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isMobileMenuOpen) {
        e.stopPropagation();
        setIsMobileMenuOpen(false);
        return;
      }
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return;
      if (e.key === 'f' || e.key === 'F') {
        toggleFullscreen();
      } else if (e.key === 't' || e.key === 'T') {
        onOpenTuner();
      } else if (e.key === 'm' || e.key === 'M') {
        toggleMetronome();
      }
    };
    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [onOpenTuner, isMobileMenuOpen]);

  const handleMobileSelectModule = (mod: AppModuleId) => {
    setIsMobileMenuOpen(false);
    if (mod === 'tuner') {
      onOpenTuner();
    } else {
      onNavigate(mod);
    }
  };

  const handleMobileAction = (action: () => void) => {
    setIsMobileMenuOpen(false);
    action();
  };

  const mobileNavItems: Array<{
    id: AppModuleId;
    label: string;
    icon: React.ReactNode;
    accentClass: string;
  }> = [
    { id: 'home', label: 'Dashboard', icon: <Home className="w-4 h-4" />, accentClass: 'text-stone-200' },
    { id: 'tuner', label: 'Pro Tuner', icon: <Gauge className="w-4 h-4" />, accentClass: 'text-emerald-400' },
    { id: 'theory', label: 'Theory & Circle of 5ths', icon: <Compass className="w-4 h-4" />, accentClass: 'text-cyan-400' },
    { id: 'scales', label: 'Scale Practice', icon: <Layers className="w-4 h-4" />, accentClass: 'text-cyan-300' },
    { id: 'fretboard', label: 'Fretboard & Notes', icon: <MapPin className="w-4 h-4" />, accentClass: 'text-purple-300' },
    { id: 'chords', label: 'Chord Progressions', icon: <Music className="w-4 h-4" />, accentClass: 'text-emerald-300' },
    { id: 'strumming', label: 'Strumming & Rhythm', icon: <Activity className="w-4 h-4" />, accentClass: 'text-amber-300' },
    { id: 'travis', label: 'Travis Picking', icon: <Hand className="w-4 h-4" />, accentClass: 'text-orange-300' },
  ];

  return (
    <header className="w-full bg-stone-950/95 border-b border-stone-800/80 sticky top-0 z-40 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-3 sm:px-4 py-2.5 lg:py-3 flex items-center justify-between gap-2 sm:gap-4">
        {/* Left: Brand & Contextual Back */}
        <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1 overflow-hidden">
          {currentModule !== 'home' && (
            <button
              type="button"
              onClick={() => {
                setIsMobileMenuOpen(false);
                onNavigate('home');
              }}
              className="lg:hidden min-h-[44px] min-w-[44px] px-2 bg-stone-900 hover:bg-stone-800 text-stone-200 rounded-xl text-xs font-mono font-semibold flex items-center justify-center border border-stone-800 transition shrink-0"
              aria-label="Back to home dashboard"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
          )}

          {/* Mobile inside-module title (< lg) */}
          {currentModule !== 'home' && (
            <div className="lg:hidden min-w-0 flex-1">
              <div className="font-bold text-base text-white tracking-tight truncate">
                {MODULE_META[currentModule].label}
              </div>
              <div className="text-[11px] font-mono text-stone-400 truncate">
                FretCoach Pro
              </div>
            </div>
          )}

          {/* Brand wordmark (always shown on Home, and always shown on Desktop >= lg) */}
          <button
            onClick={() => {
              setIsMobileMenuOpen(false);
              onNavigate('home');
            }}
            className={`${currentModule !== 'home' ? 'hidden lg:flex' : 'flex'} items-center gap-2.5 sm:gap-3 text-left group min-w-0 min-h-[44px]`}
            aria-label="Return to home screen"
          >
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl sm:rounded-2xl bg-gradient-to-br from-emerald-500 to-cyan-500 p-0.5 shadow-lg group-hover:scale-105 transition shrink-0">
              <div className="w-full h-full bg-stone-950 rounded-[10px] sm:rounded-[14px] flex items-center justify-center text-emerald-400">
                <Guitar className="w-4 h-4 sm:w-5 sm:h-5" />
              </div>
            </div>
            <div className="min-w-0">
              <div className="font-black text-lg sm:text-xl text-white tracking-tight flex items-center gap-1.5 whitespace-nowrap">
                <span>FretCoach</span>
                <span className="text-[10px] font-mono font-bold uppercase px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                  PRO
                </span>
              </div>
              <div className="text-[11px] font-mono text-stone-400 hidden xl:block whitespace-nowrap">
                Interactive Guitar Practice Instrument Panel
              </div>
            </div>
          </button>

          {currentModule !== 'home' && (
            <button
              onClick={() => onNavigate('home')}
              className="hidden lg:flex ml-2 px-3 py-1.5 bg-stone-900 hover:bg-stone-800 text-stone-300 rounded-xl text-xs font-mono font-semibold items-center gap-1.5 border border-stone-800 transition whitespace-nowrap shrink-0"
              aria-label="Back to home dashboard"
            >
              <Home className="w-3.5 h-3.5" />
              <span>Dashboard</span>
            </button>
          )}
        </div>

        {/* Desktop Action Bar (>= lg) */}
        <div className="hidden lg:flex items-center gap-2.5 shrink-0">
          {/* Metronome Global Mute/Unmute Toggle */}
          <button
            onClick={toggleMetronome}
            className={`px-3 py-1.5 rounded-xl text-xs font-mono font-bold flex items-center gap-1.5 border transition active:scale-95 whitespace-nowrap shrink-0 ${
              !isMetronomeMuted
                ? 'bg-amber-950/40 text-amber-300 border-amber-800/60 shadow-sm'
                : 'bg-stone-900 text-stone-400 border-stone-800 hover:text-stone-200'
            }`}
            title="Toggle Metronome Audio On/Off (M)"
            aria-label={!isMetronomeMuted ? 'Mute Metronome (M)' : 'Unmute Metronome (M)'}
          >
            {!isMetronomeMuted ? (
              <>
                <Bell className="w-3.5 h-3.5 text-amber-400 fill-current" />
                <span>METRONOME ON (M)</span>
              </>
            ) : (
              <>
                <BellOff className="w-3.5 h-3.5 text-stone-500" />
                <span>METRONOME OFF (M)</span>
              </>
            )}
          </button>

          {/* Microphone Live Indicator / Toggle */}
          <button
            onClick={toggleMicrophone}
            className={`px-3 py-1.5 rounded-xl text-xs font-mono font-bold flex items-center gap-2 border transition whitespace-nowrap shrink-0 ${
              micStatus === 'active'
                ? 'bg-emerald-950/40 text-emerald-400 border-emerald-800/60'
                : 'bg-stone-900 text-stone-400 border-stone-800 hover:text-white'
            }`}
            title="Click to toggle microphone"
            aria-label="Microphone status toggle"
          >
            {micStatus === 'active' ? (
              <>
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
                <Mic className="w-4 h-4" />
                <span>MIC LISTENING</span>
              </>
            ) : (
              <>
                <MicOff className="w-4 h-4 text-stone-500" />
                <span>MIC OFF</span>
              </>
            )}
          </button>

          {/* Theory & Circle of 5ths Shortcut */}
          <button
            onClick={() => onNavigate('theory')}
            className={`px-3 py-1.5 rounded-xl text-xs font-mono font-bold flex items-center gap-1.5 border transition active:scale-95 whitespace-nowrap shrink-0 ${
              currentModule === 'theory'
                ? 'bg-cyan-500 text-black border-cyan-400'
                : 'bg-stone-900 hover:bg-stone-800 text-cyan-300 border-stone-800'
            }`}
            title="Circle of 5ths, Fretboard Diagram & Theory Guide"
            aria-label="Open Circle of 5ths & Theory Lab"
          >
            <Compass className="w-3.5 h-3.5" />
            <span>Theory &amp; 5ths</span>
          </button>

          {/* Tuner Shortcut */}
          <button
            onClick={onOpenTuner}
            className={`px-3 py-1.5 rounded-xl text-xs font-mono font-bold flex items-center gap-1.5 border transition active:scale-95 whitespace-nowrap shrink-0 ${
              currentModule === 'tuner'
                ? 'bg-emerald-500 text-black border-emerald-400'
                : 'bg-stone-900 hover:bg-stone-800 text-emerald-300 border-stone-800'
            }`}
            title="Open Pro Tuner (T)"
            aria-label="Open Tuner"
          >
            <span>Tuner (T)</span>
          </button>

          {/* Smart Routines */}
          <button
            onClick={onOpenRoutines}
            className="px-3 py-1.5 bg-stone-900 hover:bg-stone-800 text-indigo-300 rounded-xl text-xs font-mono font-bold flex items-center gap-1.5 border border-stone-800 transition active:scale-95 whitespace-nowrap shrink-0"
            title="Custom Routines & Intelligent Drills"
            aria-label="Open Routines"
          >
            <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
            <span>Routines</span>
          </button>

          {/* History */}
          <button
            onClick={onOpenHistory}
            className="p-2 bg-stone-900 hover:bg-stone-800 text-stone-300 rounded-xl border border-stone-800 transition active:scale-95 shrink-0"
            title="Practice History & Stats"
            aria-label="Open History"
          >
            <Award className="w-4 h-4 text-amber-400" />
          </button>

          {/* Settings */}
          <button
            onClick={onOpenSettings}
            className="p-2 bg-stone-900 hover:bg-stone-800 text-stone-300 rounded-xl border border-stone-800 transition active:scale-95 shrink-0"
            title="Settings & Tolerances"
            aria-label="Open Settings"
          >
            <Sliders className="w-4 h-4 text-stone-400 hover:text-white" />
          </button>

          {/* Fullscreen Toggle */}
          <button
            onClick={toggleFullscreen}
            className="p-2 bg-stone-900 hover:bg-stone-800 text-stone-300 rounded-xl border border-stone-800 transition active:scale-95 shrink-0"
            title="Toggle Fullscreen (F)"
            aria-label={isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4 text-emerald-400" /> : <Maximize2 className="w-4 h-4" />}
          </button>
        </div>

        {/* Mobile / Compact Action Controls (< lg) */}
        <div className="flex lg:hidden items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={toggleMetronome}
            className={`min-h-[44px] min-w-[44px] px-2.5 rounded-xl text-xs font-mono font-bold flex items-center justify-center border transition active:scale-95 ${
              !isMetronomeMuted
                ? 'bg-amber-950/40 text-amber-300 border-amber-800/60'
                : 'bg-stone-900 text-stone-400 border-stone-800'
            }`}
            aria-label={!isMetronomeMuted ? 'Mute Metronome' : 'Unmute Metronome'}
          >
            {!isMetronomeMuted ? (
              <Bell className="w-4 h-4 text-amber-400 fill-current" />
            ) : (
              <BellOff className="w-4 h-4 text-stone-500" />
            )}
          </button>

          <button
            type="button"
            onClick={toggleMicrophone}
            className={`min-h-[44px] min-w-[44px] px-2.5 rounded-xl text-xs font-mono font-bold flex items-center justify-center border transition active:scale-95 ${
              micStatus === 'active'
                ? 'bg-emerald-950/40 text-emerald-400 border-emerald-800/60'
                : 'bg-stone-900 text-stone-400 border-stone-800'
            }`}
            aria-label="Toggle microphone"
          >
            {micStatus === 'active' ? <Mic className="w-4 h-4" /> : <MicOff className="w-4 h-4 text-stone-500" />}
          </button>

          <button
            type="button"
            onClick={() => setIsMobileMenuOpen((prev) => !prev)}
            aria-expanded={isMobileMenuOpen}
            aria-controls="mobile-navigation-drawer"
            aria-label={isMobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className={`min-h-[44px] min-w-[44px] px-3 rounded-xl text-xs font-mono font-bold flex items-center justify-center gap-1.5 border transition active:scale-95 ${
              isMobileMenuOpen
                ? 'bg-emerald-500 text-black border-emerald-400'
                : 'bg-stone-900 hover:bg-stone-800 text-stone-100 border-stone-700'
            }`}
          >
            {isMobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            <span>Menu</span>
          </button>
        </div>
      </div>

      {/* Mobile / Compact Slide-Down Menu Drawer */}
      {isMobileMenuOpen && (
        <>
          <div
            className="lg:hidden fixed inset-x-0 bottom-0 top-[65px] bg-black/70 backdrop-blur-sm z-30"
            onClick={() => setIsMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <nav
            id="mobile-navigation-drawer"
            aria-label="Mobile practice navigation"
            className="lg:hidden absolute left-0 right-0 top-full bg-stone-950 border-b border-stone-800 shadow-2xl z-40 max-h-[calc(100vh-70px)] overflow-y-auto px-4 py-4 flex flex-col gap-4"
          >
            {/* Practice Modules */}
            <div>
              <div className="text-[11px] font-mono uppercase tracking-wider text-stone-400 mb-2">
                Practice Modules
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {mobileNavItems.map((item) => {
                  const isActive = currentModule === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleMobileSelectModule(item.id)}
                      className={`min-h-[46px] px-3.5 py-2.5 rounded-xl text-sm font-semibold flex items-center gap-3 border text-left transition ${
                        isActive
                          ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/60'
                          : 'bg-stone-900/90 hover:bg-stone-800 text-stone-200 border-stone-800'
                      }`}
                    >
                      <span className={isActive ? 'text-emerald-300' : item.accentClass}>
                        {item.icon}
                      </span>
                      <span className="truncate">{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Tools & Settings */}
            <div className="pt-3 border-t border-stone-800/80">
              <div className="text-[11px] font-mono uppercase tracking-wider text-stone-400 mb-2">
                Tools &amp; Preferences
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => handleMobileAction(onOpenRoutines)}
                  className="min-h-[46px] px-3.5 py-2.5 bg-stone-900 hover:bg-stone-800 text-indigo-300 rounded-xl text-sm font-semibold flex items-center gap-3 border border-stone-800 text-left transition"
                >
                  <Sparkles className="w-4 h-4 text-indigo-400 shrink-0" />
                  <span>Custom Routines</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleMobileAction(onOpenHistory)}
                  className="min-h-[46px] px-3.5 py-2.5 bg-stone-900 hover:bg-stone-800 text-amber-300 rounded-xl text-sm font-semibold flex items-center gap-3 border border-stone-800 text-left transition"
                >
                  <Award className="w-4 h-4 text-amber-400 shrink-0" />
                  <span>Practice History &amp; Stats</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleMobileAction(onOpenSettings)}
                  className="min-h-[46px] px-3.5 py-2.5 bg-stone-900 hover:bg-stone-800 text-stone-200 rounded-xl text-sm font-semibold flex items-center gap-3 border border-stone-800 text-left transition"
                >
                  <Sliders className="w-4 h-4 text-stone-400 shrink-0" />
                  <span>Audio &amp; Tolerance Settings</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleMobileAction(toggleMetronome)}
                  className="min-h-[46px] px-3.5 py-2.5 bg-stone-900 hover:bg-stone-800 text-stone-200 rounded-xl text-sm font-semibold flex items-center justify-between border border-stone-800 text-left transition"
                >
                  <span className="flex items-center gap-3">
                    {!isMetronomeMuted ? (
                      <Bell className="w-4 h-4 text-amber-400 shrink-0" />
                    ) : (
                      <BellOff className="w-4 h-4 text-stone-500 shrink-0" />
                    )}
                    <span>Metronome Audio</span>
                  </span>
                  <span className={`text-xs font-mono font-bold ${!isMetronomeMuted ? 'text-amber-400' : 'text-stone-500'}`}>
                    {!isMetronomeMuted ? 'ON' : 'OFF'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => handleMobileAction(toggleMicrophone)}
                  className="min-h-[46px] px-3.5 py-2.5 bg-stone-900 hover:bg-stone-800 text-stone-200 rounded-xl text-sm font-semibold flex items-center justify-between border border-stone-800 text-left transition"
                >
                  <span className="flex items-center gap-3">
                    {micStatus === 'active' ? (
                      <Mic className="w-4 h-4 text-emerald-400 shrink-0" />
                    ) : (
                      <MicOff className="w-4 h-4 text-stone-500 shrink-0" />
                    )}
                    <span>Microphone Input</span>
                  </span>
                  <span className={`text-xs font-mono font-bold ${micStatus === 'active' ? 'text-emerald-400' : 'text-stone-500'}`}>
                    {micStatus === 'active' ? 'LISTENING' : 'OFF'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => handleMobileAction(toggleFullscreen)}
                  className="min-h-[46px] px-3.5 py-2.5 bg-stone-900 hover:bg-stone-800 text-stone-200 rounded-xl text-sm font-semibold flex items-center gap-3 border border-stone-800 text-left transition"
                >
                  {isFullscreen ? (
                    <Minimize2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  ) : (
                    <Maximize2 className="w-4 h-4 text-stone-400 shrink-0" />
                  )}
                  <span>{isFullscreen ? 'Exit Fullscreen' : 'Fullscreen Mode'}</span>
                </button>
              </div>
            </div>
          </nav>
        </>
      )}
    </header>
  );
};
