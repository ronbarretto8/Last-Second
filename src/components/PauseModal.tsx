import React, { useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Circle,
  Compass,
  HardDrive,
  Home,
  MapPin,
  Play,
  Sliders,
  Sparkles,
  Users,
} from 'lucide-react';
import {
  CHAPTERS,
  CHARACTERS,
  COLLECTIBLES,
  ENDINGS,
  INITIAL_QUESTS,
  MEMORIES,
} from '../data/storyData';
import {
  ChapterId,
  EndingId,
  GameSettings,
  PlayerProgress,
  SaveSlotSummary,
} from '../types/game';

export type PauseTab = 'menu' | 'journal' | 'map' | 'save' | 'settings';

interface PauseModalProps {
  initialTab: PauseTab;
  progress: PlayerProgress;
  settings: GameSettings;
  saveSlots: SaveSlotSummary[];
  onResume: () => void;
  onSaveSlot: (slot: number) => void;
  onLoadSlot: (slot: number) => void;
  onTravelChapter: (chapter: ChapterId) => void;
  onUpdateSettings: (s: GameSettings) => void;
  onMainMenu: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  initialTab,
  progress,
  settings,
  saveSlots,
  onResume,
  onSaveSlot,
  onLoadSlot,
  onTravelChapter,
  onUpdateSettings,
  onMainMenu,
}) => {
  const [tab, setTab] = useState<PauseTab>(initialTab);
  const [journalSection, setJournalSection] = useState<'main' | 'side' | 'characters' | 'memories' | 'clues'>('main');
  const [selectedMapChapter, setSelectedMapChapter] = useState<ChapterId>(progress.chapter);

  const mainQuests = INITIAL_QUESTS.filter((q) => q.type === 'main');
  const sideQuests = INITIAL_QUESTS.filter((q) => q.type === 'side');

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-4 md:p-8"
      style={{ backgroundColor: 'rgba(7, 11, 20, 0.9)' }}
    >
      <div
        className="w-full max-w-5xl h-[86vh] border border-amber-300/40 rounded-xl flex flex-col overflow-hidden shadow-2xl"
        style={{
          background: 'linear-gradient(170deg, rgba(16, 23, 38, 0.98) 0%, rgba(10, 14, 24, 0.99) 100%)',
          boxShadow: '0 24px 60px rgba(3, 6, 14, 0.8), inset 0 1px 0 rgba(255, 224, 166, 0.16)',
        }}
      >
        {/* Header Navigation */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 border-b border-slate-700/70 bg-slate-900/55">
          <div>
            <div className="text-[11px] uppercase tracking-widest text-amber-300 font-semibold">
              {CHAPTERS[progress.chapter].title}
            </div>
            <h2 className="text-lg font-serif-display text-amber-50">
              {CHAPTERS[progress.chapter].regionName}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'menu', label: 'Pause', icon: <Play className="w-3.5 h-3.5" /> },
                { id: 'journal', label: 'Journal', icon: <BookOpen className="w-3.5 h-3.5" /> },
                { id: 'map', label: 'Map', icon: <Compass className="w-3.5 h-3.5" /> },
                { id: 'save', label: 'Save / Load', icon: <HardDrive className="w-3.5 h-3.5" /> },
                { id: 'settings', label: 'Settings', icon: <Sliders className="w-3.5 h-3.5" /> },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                onClick={() => setTab(item.id)}
                className={`px-3.5 py-1.5 rounded-md text-xs flex items-center gap-1.5 border cursor-pointer transition-colors ${
                  tab === item.id
                    ? 'bg-gradient-to-b from-amber-300 to-amber-500 text-slate-950 border-amber-200 font-bold shadow-sm'
                    : 'bg-slate-900/90 text-slate-200 border-slate-700 hover:border-amber-300/50 hover:text-amber-50'
                }`}
              >
                {item.icon}
                {item.label}
              </button>
            ))}
          </div>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-6">
          {tab === 'menu' && (
            <div className="max-w-md mx-auto py-8 flex flex-col gap-3">
              <button
                onClick={onResume}
                className="w-full py-3.5 px-5 rounded-lg bg-gradient-to-b from-amber-300 to-amber-500 hover:from-amber-200 hover:to-amber-400 text-slate-950 font-bold text-sm uppercase tracking-wider cursor-pointer shadow-lg"
              >
                Resume Game
              </button>
              <button
                onClick={() => setTab('journal')}
                className="w-full py-3 px-5 rounded-lg bg-slate-900/90 hover:bg-slate-800 border border-amber-300/25 hover:border-amber-300/60 text-amber-50 text-sm text-left cursor-pointer transition-colors"
              >
                Journal &amp; Investigation
              </button>
              <button
                onClick={() => setTab('map')}
                className="w-full py-3 px-5 rounded-lg bg-slate-900/90 hover:bg-slate-800 border border-amber-300/25 hover:border-amber-300/60 text-amber-50 text-sm text-left cursor-pointer transition-colors"
              >
                Ashbourne Valley Map &amp; Chapter Select
              </button>
              <button
                onClick={() => setTab('save')}
                className="w-full py-3 px-5 rounded-lg bg-slate-900/90 hover:bg-slate-800 border border-amber-300/25 hover:border-amber-300/60 text-amber-50 text-sm text-left cursor-pointer transition-colors"
              >
                Save / Load Progress
              </button>
              <button
                onClick={() => setTab('settings')}
                className="w-full py-3 px-5 rounded-lg bg-slate-900/90 hover:bg-slate-800 border border-amber-300/25 hover:border-amber-300/60 text-amber-50 text-sm text-left cursor-pointer transition-colors"
              >
                Audio, Graphics &amp; Controls
              </button>
              <button
                onClick={onMainMenu}
                className="w-full py-3 px-5 rounded-lg bg-slate-950/90 hover:bg-rose-950/50 border border-slate-800 text-slate-300 hover:text-rose-200 text-sm text-left flex items-center gap-2 mt-4 cursor-pointer transition-colors"
              >
                <Home className="w-4 h-4" /> Return to Main Menu
              </button>
            </div>
          )}

          {tab === 'journal' && (
            <div className="space-y-5">
              <div className="flex flex-wrap gap-2 border-b border-slate-700/70 pb-3">
                {(
                  [
                    { id: 'main', label: 'Main Story' },
                    { id: 'side', label: 'Side Quests (8)' },
                    { id: 'characters', label: 'Characters' },
                    { id: 'memories', label: 'Memories' },
                    { id: 'clues', label: 'Collectibles & Clues' },
                  ] as const
                ).map((s) => (
                  <button
                    key={s.id}
                    onClick={() => setJournalSection(s.id)}
                    className={`px-3.5 py-1.5 rounded-md text-xs cursor-pointer transition-colors ${
                      journalSection === s.id
                        ? 'bg-cyan-500/25 text-cyan-100 border border-cyan-300/70 font-medium'
                        : 'bg-slate-900/80 text-slate-300 border border-slate-700/80 hover:text-amber-100'
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>

              {(journalSection === 'main' || journalSection === 'side') && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {(journalSection === 'main' ? mainQuests : sideQuests).map((q) => {
                    const isDone = progress.completedQuests.includes(q.id);
                    const unlocked = progress.unlockedChapters.includes(q.chapter);
                    return (
                      <div
                        key={q.id}
                        className={`p-4 rounded-lg border ${
                          isDone
                            ? 'bg-emerald-950/25 border-emerald-500/45'
                            : unlocked
                            ? 'bg-slate-900/75 border-amber-300/30'
                            : 'bg-slate-950/70 border-slate-800 opacity-55'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="text-[10px] uppercase tracking-widest text-amber-300 font-semibold">
                              Ch.{q.chapter} · {q.regionName}
                            </div>
                            <h3 className="text-sm font-semibold text-amber-50 mt-0.5">{q.title}</h3>
                          </div>
                          {isDone ? (
                            <span className="text-[11px] text-emerald-300 flex items-center gap-1">
                              <CheckCircle2 className="w-3.5 h-3.5" /> Complete
                            </span>
                          ) : (
                            <span className="text-[11px] text-slate-400">
                              {unlocked ? 'Active' : 'Locked'}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-200/90 mt-2 leading-relaxed">{q.description}</p>
                        <ul className="mt-3 space-y-1.5">
                          {q.objectives.map((obj) => {
                            const objDone = isDone || progress.completedObjectives.includes(obj.id);
                            return (
                              <li key={obj.id} className="flex items-center gap-2 text-xs text-slate-200">
                                {objDone ? (
                                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                                ) : (
                                  <Circle className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                                )}
                                <span className={objDone ? 'line-through text-slate-500' : ''}>{obj.text}</span>
                              </li>
                            );
                          })}
                        </ul>
                        <div className="mt-3 pt-2 border-t border-slate-800 text-[11px] text-cyan-300">
                          Reward: {q.reward}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {journalSection === 'characters' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {CHARACTERS.map((ch) => {
                    const known = progress.chapter >= ch.unlockedAtChapter || progress.unlockedChapters.includes(ch.unlockedAtChapter);
                    return (
                      <div key={ch.id} className="p-4 rounded-lg bg-slate-900/75 border border-amber-300/25">
                        <div className="flex items-center gap-2">
                          <Users className="w-4 h-4 text-amber-300" />
                          <h3 className="text-sm font-semibold text-amber-50">
                            {known ? ch.name : 'Unknown Contact'}
                          </h3>
                        </div>
                        <div className="text-[11px] text-cyan-300 mt-0.5">{known ? ch.role : `Discovered in Chapter ${ch.unlockedAtChapter}`}</div>
                        <p className="text-xs text-slate-200 mt-2 leading-relaxed">
                          {known ? ch.summary : 'Continue exploring Ashbourne to learn more about this person.'}
                        </p>
                      </div>
                    );
                  })}
                </div>
              )}

              {journalSection === 'memories' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {Object.values(MEMORIES).map((mem) => {
                    const unlocked = progress.unlockedMemories.includes(mem.id);
                    return (
                      <div
                        key={mem.id}
                        className={`p-4 rounded-lg border ${
                          unlocked ? 'bg-slate-900/80 border-amber-400/45' : 'bg-slate-950 border-slate-800 opacity-55'
                        }`}
                      >
                        <div className="flex items-center gap-2 text-amber-300 text-xs uppercase tracking-wider">
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>{unlocked ? mem.source : `Chapter ${mem.chapter} Memory`}</span>
                        </div>
                        <h3 className="text-sm font-semibold text-amber-50 mt-1">
                          {unlocked ? mem.title : 'Locked Temporal Memory'}
                        </h3>
                        <p className="text-xs text-slate-200 mt-2 leading-relaxed">
                          {unlocked ? mem.text : 'Uncover side quests and recordings to restore this memory.'}
                        </p>
                      </div>
                    );
                  })}
                </div>
              )}

              {journalSection === 'clues' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {COLLECTIBLES.map((col) => {
                    const found = progress.collectedIds.includes(col.id);
                    return (
                      <div
                        key={col.id}
                        className={`p-3.5 rounded-lg border ${
                          found ? 'bg-slate-900/80 border-cyan-400/50' : 'bg-slate-950 border-slate-800 opacity-60'
                        }`}
                      >
                        <div className="text-[10px] uppercase tracking-widest text-cyan-300">
                          {col.category} · {col.levelId.replace('_', ' ')}
                        </div>
                        <div className="text-sm font-semibold text-amber-50 mt-0.5">
                          {found ? col.title : 'Uncollected Item'}
                        </div>
                        <div className="text-xs text-slate-300 mt-1">
                          {found ? col.description : 'Use Morrow’s Instinct (T) while exploring this region.'}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {tab === 'map' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-full">
              <div
                className="lg:col-span-2 relative rounded-xl border border-amber-300/35 min-h-[360px] overflow-hidden p-4"
                style={{ background: 'radial-gradient(circle at 55% 45%, #192b3f 0%, #0f1827 100%)' }}
              >
                <svg viewBox="0 0 100 100" className="w-full h-full">
                  {/* Topographic contour lines & lake */}
                  <ellipse cx="75" cy="68" rx="16" ry="12" fill="rgba(41, 128, 165, 0.48)" stroke="rgba(94, 219, 255, 0.45)" strokeWidth="0.5" />
                  <path d="M 10 80 Q 35 55 55 58 T 90 32" fill="none" stroke="rgba(255, 207, 119, 0.35)" strokeWidth="0.7" strokeDasharray="1.6 1.4" />
                  <path d="M 24 42 L 46 58 L 74 66" fill="none" stroke="rgba(255,255,255,0.18)" strokeWidth="0.5" />
                  <path d="M 46 58 L 64 20 L 82 34" fill="none" stroke="rgba(255,255,255,0.18)" strokeWidth="0.5" />

                  {(Object.keys(CHAPTERS).map(Number) as ChapterId[]).map((cid) => {
                    const ch = CHAPTERS[cid];
                    const unlocked = progress.unlockedChapters.includes(cid);
                    const isCurrent = progress.chapter === cid;
                    const isSelected = selectedMapChapter === cid;
                    return (
                      <g
                        key={cid}
                        onClick={() => setSelectedMapChapter(cid)}
                        className="cursor-pointer"
                      >
                        <circle
                          cx={ch.mapCoords.x}
                          cy={ch.mapCoords.y}
                          r={isSelected ? 3.4 : 2.4}
                          fill={isCurrent ? '#5edbff' : unlocked ? '#ffcf77' : '#4b5563'}
                          stroke="#0b0e15"
                          strokeWidth="0.65"
                        />
                        <text
                          x={ch.mapCoords.x}
                          y={ch.mapCoords.y - 3.8}
                          textAnchor="middle"
                          fontSize="2.7"
                          fill={unlocked ? '#fff6e8' : '#78716c'}
                        >
                          {cid}. {ch.regionName.split('—')[0].trim()}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>

              {/* Selected Region Panel */}
              <div className="bg-slate-900/80 border border-amber-300/30 rounded-xl p-5 flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-2 text-xs uppercase tracking-widest text-amber-300 font-semibold">
                    <MapPin className="w-3.5 h-3.5" />
                    <span>Chapter {selectedMapChapter}</span>
                  </div>
                  <h3 className="text-base font-serif-display text-amber-50 mt-1">
                    {CHAPTERS[selectedMapChapter].regionName}
                  </h3>
                  <div className="text-xs text-cyan-300 mt-0.5 tabular-nums">
                    Cycle Time: {CHAPTERS[selectedMapChapter].cycleClock}
                  </div>
                  <p className="text-xs text-slate-200 mt-3 leading-relaxed">
                    {CHAPTERS[selectedMapChapter].description}
                  </p>
                </div>

                <div className="pt-4 border-t border-slate-800 space-y-2">
                  {progress.unlockedChapters.includes(selectedMapChapter) ? (
                    <button
                      onClick={() => {
                        onTravelChapter(selectedMapChapter);
                        onResume();
                      }}
                      className="w-full py-2.5 px-4 rounded-lg bg-gradient-to-b from-amber-300 to-amber-500 hover:from-amber-200 hover:to-amber-400 text-slate-950 font-bold text-xs uppercase tracking-wider cursor-pointer shadow"
                    >
                      {progress.chapter === selectedMapChapter
                        ? 'Return to Region'
                        : `Travel to Chapter ${selectedMapChapter}`}
                    </button>
                  ) : (
                    <div className="text-xs text-slate-400">
                      Complete earlier story chapters to unlock this region.
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {tab === 'save' && (
            <div className="max-w-2xl mx-auto space-y-3">
              <p className="text-xs text-slate-300 mb-4">
                Your progress persists automatically across sessions. Save or load from any slot below.
              </p>
              {saveSlots.map((s) => (
                <div
                  key={s.slot}
                  className="p-4 rounded-lg bg-slate-900/85 border border-amber-300/25 flex flex-wrap items-center justify-between gap-4"
                >
                  <div>
                    <div className="text-xs uppercase tracking-wider text-amber-300 font-semibold">
                      {s.slot === 0 ? 'Auto-Save Slot' : `Manual Slot ${s.slot}`}
                    </div>
                    {s.exists ? (
                      <div className="text-xs text-slate-200 mt-1">
                        Chapter {s.chapter} · {s.regionName} ·{' '}
                        <span className="text-slate-400">
                          {new Date(s.savedAt!).toLocaleString()}
                        </span>
                      </div>
                    ) : (
                      <div className="text-xs text-slate-500 mt-1">Empty Slot</div>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    {s.slot !== 0 && (
                      <button
                        onClick={() => onSaveSlot(s.slot)}
                        className="px-3.5 py-1.5 rounded-md bg-gradient-to-b from-amber-300 to-amber-500 hover:from-amber-200 hover:to-amber-400 text-slate-950 text-xs font-bold cursor-pointer"
                      >
                        Save Here
                      </button>
                    )}
                    {s.exists && (
                      <button
                        onClick={() => onLoadSlot(s.slot)}
                        className="px-3.5 py-1.5 rounded-md bg-slate-800 hover:bg-slate-700 border border-slate-600 text-amber-50 text-xs cursor-pointer"
                      >
                        Load
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          {tab === 'settings' && (
            <div className="max-w-lg mx-auto space-y-4 text-xs">
              {(
                [
                  { key: 'masterVolume', label: 'Master Volume' },
                  { key: 'musicVolume', label: 'Music Volume' },
                  { key: 'sfxVolume', label: 'SFX Volume' },
                  { key: 'ambienceVolume', label: 'Ambience Volume' },
                ] as const
              ).map((item) => (
                <label key={item.key} className="block">
                  <div className="flex justify-between mb-1 text-amber-50/90">
                    <span>{item.label}</span>
                    <span className="tabular-nums text-amber-300">{Math.round(settings[item.key] * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={settings[item.key]}
                    onChange={(e) => onUpdateSettings({ ...settings, [item.key]: Number(e.target.value) })}
                    className="w-full accent-amber-400"
                  />
                </label>
              ))}

              <label className="block pt-2">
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

              <div className="flex items-center justify-between pt-2">
                <span className="text-amber-50/90">Subtitles &amp; Dialogue Prompts</span>
                <button
                  onClick={() => onUpdateSettings({ ...settings, showSubtitles: !settings.showSubtitles })}
                  className="px-3 py-1 rounded-md bg-slate-800 border border-amber-300/35 text-amber-50 cursor-pointer"
                >
                  {settings.showSubtitles ? 'Enabled' : 'Hidden'}
                </button>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-amber-50/90">Invert Camera Y-Axis</span>
                <button
                  onClick={() => onUpdateSettings({ ...settings, invertY: !settings.invertY })}
                  className="px-3 py-1 rounded-md bg-slate-800 border border-amber-300/35 text-amber-50 cursor-pointer"
                >
                  {settings.invertY ? 'Inverted' : 'Standard'}
                </button>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-amber-50/90">Graphics Shadows</span>
                <button
                  onClick={() =>
                    onUpdateSettings({
                      ...settings,
                      graphicsQuality: settings.graphicsQuality === 'high' ? 'medium' : 'high',
                    })
                  }
                  className="px-3 py-1 rounded-md bg-slate-800 border border-amber-300/35 text-amber-50 cursor-pointer"
                >
                  {settings.graphicsQuality === 'high' ? 'High' : 'Medium'}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

interface EndingScreenProps {
  endingId: EndingId;
  progress: PlayerProgress;
  onReplayFinale: () => void;
  onMainMenu: () => void;
}

export const EndingScreen: React.FC<EndingScreenProps> = ({
  endingId,
  progress,
  onReplayFinale,
  onMainMenu,
}) => {
  const details = ENDINGS[endingId];
  const sideCompleted = INITIAL_QUESTS.filter((q) => q.type === 'side' && progress.completedQuests.includes(q.id)).length;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-6"
      style={{ backgroundColor: 'rgba(6, 10, 18, 0.94)' }}
    >
      <div
        className="max-w-2xl w-full border border-amber-300/45 rounded-xl p-8 space-y-6 shadow-2xl"
        style={{
          background: 'linear-gradient(170deg, rgba(17, 24, 40, 0.98) 0%, rgba(10, 14, 24, 0.98) 100%)',
          boxShadow: '0 24px 60px rgba(3, 6, 14, 0.85), inset 0 1px 0 rgba(255, 224, 166, 0.18)',
        }}
      >
        <div>
          <div className="text-xs uppercase tracking-[0.25em] text-amber-300 font-semibold">The Last Second · Epilogue</div>
          <h1 className="text-2xl md:text-3xl font-serif-display text-amber-50 mt-2">{details.title}</h1>
          <div className="text-sm text-cyan-300 mt-1">{details.subtitle}</div>
        </div>

        <div className="space-y-3 text-sm text-slate-200 leading-relaxed border-y border-slate-700/70 py-5">
          {details.epilogue.map((p, i) => (
            <p key={i}>{p}</p>
          ))}
        </div>

        <div className="grid grid-cols-3 gap-3 text-center text-xs">
          <div className="p-3 rounded-lg bg-slate-900/90 border border-amber-300/25">
            <div className="text-slate-400">Side Quests</div>
            <div className="text-base font-semibold text-amber-300 tabular-nums mt-0.5">{sideCompleted} / 8</div>
          </div>
          <div className="p-3 rounded-lg bg-slate-900/90 border border-cyan-300/25">
            <div className="text-slate-400">Collectibles</div>
            <div className="text-base font-semibold text-cyan-300 tabular-nums mt-0.5">
              {progress.collectedIds.length} / {COLLECTIBLES.length}
            </div>
          </div>
          <div className="p-3 rounded-lg bg-slate-900/90 border border-emerald-300/25">
            <div className="text-slate-400">Morrow Bond</div>
            <div className="text-base font-semibold text-emerald-300 tabular-nums mt-0.5">{progress.morrowBond}%</div>
          </div>
        </div>

        <div className="flex flex-wrap gap-3 pt-2">
          <button
            onClick={onReplayFinale}
            className="px-5 py-2.5 rounded-lg bg-gradient-to-b from-amber-300 to-amber-500 hover:from-amber-200 hover:to-amber-400 text-slate-950 font-bold text-xs uppercase tracking-wider cursor-pointer shadow"
          >
            Replay Chapter VIII (Explore Other Endings)
          </button>
          <button
            onClick={onMainMenu}
            className="px-5 py-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-amber-300/35 text-amber-50 text-xs uppercase tracking-wider cursor-pointer"
          >
            Main Menu
          </button>
        </div>
      </div>
    </div>
  );
};
