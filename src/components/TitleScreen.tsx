import React, { useState } from 'react';
import { CHAPTERS } from '../data/storyData';
import { GameSettings, PlayerProgress } from '../types/game';

interface TitleScreenProps {
  latestSave: { slot: number; progress: PlayerProgress } | null;
  settings: GameSettings;
  onNewGame: () => void;
  onContinue: () => void;
  onUpdateSettings: (s: GameSettings) => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  latestSave,
  settings,
  onNewGame,
  onContinue,
  onUpdateSettings,
}) => {
  const [subPanel, setSubPanel] = useState<'none' | 'settings' | 'credits'>('none');

  return (
    <div className="fixed inset-0 z-20 flex flex-col justify-between pointer-events-none">
      {/* Subtle left-side warm-indigo gradient scrim for crisp legibility over bright stylised Ashbourne */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'linear-gradient(92deg, rgba(10, 15, 28, 0.88) 0%, rgba(12, 18, 32, 0.56) 44%, rgba(12, 18, 32, 0.08) 100%)',
        }}
      />

      <div className="relative z-10 flex-1 flex items-center px-8 md:px-16">
        <div className="max-w-lg pointer-events-auto">
          {/* Bespoke SVG Title Lockup */}
          <div className="mb-8">
            <svg viewBox="0 0 430 124" className="w-80 md:w-[420px] h-auto" aria-label="The Last Second">
              <defs>
                <linearGradient id="clockGrad" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#ffcf77" />
                  <stop offset="55%" stopColor="#f59e0b" />
                  <stop offset="100%" stopColor="#5eead4" />
                </linearGradient>
              </defs>
              {/* Fractured Chronometer Emblem */}
              <circle cx="42" cy="60" r="30" fill="rgba(14, 21, 36, 0.72)" stroke="url(#clockGrad)" strokeWidth="2.6" strokeDasharray="146 14" />
              <circle cx="42" cy="60" r="22" fill="none" stroke="rgba(255, 224, 166, 0.28)" strokeWidth="1.2" />
              {/* Hands fixed at 11:47 */}
              <line x1="42" y1="60" x2="36" y2="42" stroke="#fff7e8" strokeWidth="2.6" strokeLinecap="round" />
              <line x1="42" y1="60" x2="23" y2="55" stroke="#5edbff" strokeWidth="2.4" strokeLinecap="round" />
              <circle cx="42" cy="60" r="3.4" fill="#ffcf77" />

              <text
                x="88"
                y="42"
                fill="#fcd38d"
                fontSize="12"
                fontWeight="600"
                letterSpacing="5"
                fontFamily="ui-sans-serif, system-ui, sans-serif"
              >
                ASHBOURNE · 11:47 PM
              </text>
              <text
                x="86"
                y="78"
                fill="#fff9ef"
                fontSize="35"
                fontWeight="700"
                letterSpacing="3"
                fontFamily="Georgia, Times New Roman, serif"
              >
                THE LAST SECOND
              </text>
              <line x1="88" y1="92" x2="404" y2="92" stroke="url(#clockGrad)" strokeWidth="1.2" strokeOpacity="0.55" />
            </svg>
            <p className="mt-2.5 text-sm text-amber-50/90 max-w-md leading-relaxed">
              Every day in Ashbourne ends in white fire at 11:47 PM. Everyone forgets when morning returns—except Morrow.
            </p>
          </div>

          {subPanel === 'none' && (
            <div className="flex flex-col gap-3 w-76">
              {latestSave && (
                <button
                  onClick={onContinue}
                  className="w-full text-left px-5 py-3.5 rounded-lg bg-gradient-to-b from-amber-300 to-amber-500 hover:from-amber-200 hover:to-amber-400 text-slate-950 font-bold transition-colors cursor-pointer shadow-xl border border-amber-200/70"
                >
                  <div className="text-sm uppercase tracking-wider">Continue Journey</div>
                  <div className="text-xs text-slate-900/85 font-medium mt-0.5">
                    {CHAPTERS[latestSave.progress.chapter]?.title}
                  </div>
                </button>
              )}

              <button
                onClick={onNewGame}
                className={`w-full text-left px-5 py-3.5 rounded-lg font-semibold transition-colors cursor-pointer border shadow-lg ${
                  latestSave
                    ? 'bg-slate-900/90 hover:bg-slate-800 text-amber-50 border-amber-300/35 hover:border-amber-300/70'
                    : 'bg-gradient-to-b from-amber-300 to-amber-500 hover:from-amber-200 hover:to-amber-400 text-slate-950 border-amber-200/70 font-bold'
                }`}
              >
                <span className="text-sm uppercase tracking-wider">New Game</span>
              </button>

              <button
                onClick={() => setSubPanel('settings')}
                className="w-full text-left px-5 py-3 rounded-lg bg-slate-900/88 hover:bg-slate-800 text-amber-50/90 border border-amber-300/25 hover:border-amber-300/60 text-sm uppercase tracking-wider transition-colors cursor-pointer"
              >
                Settings
              </button>

              <button
                onClick={() => setSubPanel('credits')}
                className="w-full text-left px-5 py-3 rounded-lg bg-slate-900/88 hover:bg-slate-800 text-amber-50/90 border border-amber-300/25 hover:border-amber-300/60 text-sm uppercase tracking-wider transition-colors cursor-pointer"
              >
                Credits
              </button>
            </div>
          )}

          {subPanel === 'settings' && (
            <div
              className="border border-amber-300/40 rounded-xl p-5 w-80 md:w-96 space-y-4 shadow-2xl"
              style={{ background: 'linear-gradient(170deg, rgba(16, 23, 38, 0.96) 0%, rgba(10, 15, 26, 0.96) 100%)' }}
            >
              <div className="flex items-center justify-between border-b border-slate-700/70 pb-2.5">
                <h2 className="text-sm uppercase tracking-widest text-amber-300 font-semibold">Settings</h2>
                <button
                  onClick={() => setSubPanel('none')}
                  className="text-xs text-slate-300 hover:text-amber-200 cursor-pointer"
                >
                  Back
                </button>
              </div>
              <div className="space-y-3 text-xs">
                <label className="block">
                  <div className="flex justify-between mb-1 text-amber-50/90">
                    <span>Master Volume</span>
                    <span className="tabular-nums text-amber-300">{Math.round(settings.masterVolume * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={settings.masterVolume}
                    onChange={(e) => onUpdateSettings({ ...settings, masterVolume: Number(e.target.value) })}
                    className="w-full accent-amber-400"
                  />
                </label>
                <label className="block">
                  <div className="flex justify-between mb-1 text-amber-50/90">
                    <span>Music Volume</span>
                    <span className="tabular-nums text-amber-300">{Math.round(settings.musicVolume * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={settings.musicVolume}
                    onChange={(e) => onUpdateSettings({ ...settings, musicVolume: Number(e.target.value) })}
                    className="w-full accent-amber-400"
                  />
                </label>
                <label className="block">
                  <div className="flex justify-between mb-1 text-amber-50/90">
                    <span>Camera Sensitivity</span>
                    <span className="tabular-nums text-amber-300">{settings.cameraSensitivity.toFixed(1)}x</span>
                  </div>
                  <input
                    type="range"
                    min={0.4}
                    max={2}
                    step={0.1}
                    value={settings.cameraSensitivity}
                    onChange={(e) => onUpdateSettings({ ...settings, cameraSensitivity: Number(e.target.value) })}
                    className="w-full accent-amber-400"
                  />
                </label>
                <div className="flex items-center justify-between pt-1">
                  <span className="text-amber-50/90">Graphics Shadows</span>
                  <button
                    onClick={() =>
                      onUpdateSettings({
                        ...settings,
                        graphicsQuality: settings.graphicsQuality === 'high' ? 'medium' : 'high',
                      })
                    }
                    className="px-3 py-1 rounded-md bg-slate-800 border border-amber-300/35 text-amber-100 cursor-pointer"
                  >
                    {settings.graphicsQuality === 'high' ? 'High' : 'Medium'}
                  </button>
                </div>
              </div>
            </div>
          )}

          {subPanel === 'credits' && (
            <div
              className="border border-amber-300/40 rounded-xl p-5 w-80 md:w-96 space-y-3 text-xs text-slate-200 shadow-2xl"
              style={{ background: 'linear-gradient(170deg, rgba(16, 23, 38, 0.96) 0%, rgba(10, 15, 26, 0.96) 100%)' }}
            >
              <div className="flex items-center justify-between border-b border-slate-700/70 pb-2.5">
                <h2 className="text-sm uppercase tracking-widest text-amber-300 font-semibold">Credits</h2>
                <button
                  onClick={() => setSubPanel('none')}
                  className="text-xs text-slate-300 hover:text-amber-200 cursor-pointer"
                >
                  Back
                </button>
              </div>
              <p className="font-serif-display text-sm text-amber-50">THE LAST SECOND</p>
              <p>An Original Cinematic 3D Adventure built with Three.js, React, and Procedural Web Audio.</p>
              <p className="text-slate-300/85">
                Starring Elias Vane &amp; Morrow. Eight interconnected chapters, eight narrative side quests, and three branching endings.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Single flat control-hint line */}
      <div className="relative z-10 px-8 md:px-16 pb-6 text-xs tracking-wider text-amber-100/80">
        WASD Move · Mouse Drag Look · Space Jump · Shift Sprint · C Crouch · E Interact · Q/R/T/G Temporal Abilities · 1–5 Morrow · Esc Menu
      </div>
    </div>
  );
};
