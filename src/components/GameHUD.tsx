import React, { useState } from 'react';
import {
  BookOpen,
  Clock,
  Compass,
  Dog,
  Eye,
  Heart,
  Map as MapIcon,
  Pause,
  RotateCcw,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  AbilityId,
  DialogueChoice,
  DialogueLine,
  DogCommand,
  HudSnapshot,
  PlayerProgress,
  QuestDefinition,
} from '../types/game';

interface GameHUDProps {
  hud: HudSnapshot;
  progress: PlayerProgress;
  activeMainQuest: QuestDefinition | undefined;
  activeDialogue: DialogueLine | null;
  showSubtitles: boolean;
  isMuted: boolean;
  whiteoutActive: boolean;
  onAdvanceDialogue: () => void;
  onSelectChoice: (choice: DialogueChoice) => void;
  onSkipDialogue: () => void;
  onTriggerAbility: (id: AbilityId) => void;
  onDogCommand: (cmd: DogCommand) => void;
  onPetMorrow: () => void;
  onOpenPause: (tab?: 'journal' | 'map' | 'settings') => void;
  onToggleMute: () => void;
}

export const GameHUD: React.FC<GameHUDProps> = ({
  hud,
  progress,
  activeMainQuest,
  activeDialogue,
  showSubtitles,
  isMuted,
  whiteoutActive,
  onAdvanceDialogue,
  onSelectChoice,
  onSkipDialogue,
  onTriggerAbility,
  onDogCommand,
  onPetMorrow,
  onOpenPause,
  onToggleMute,
}) => {
  const [dockCollapsed, setDockCollapsed] = useState(false);

  const abilities: Array<{
    id: AbilityId;
    keyLabel: string;
    name: string;
    accent: string;
    icon: React.ReactNode;
  }> = [
    { id: 'recall', keyLabel: 'Q', name: 'Recall', accent: 'text-amber-300 border-amber-400/55', icon: <RotateCcw className="w-4 h-4" /> },
    { id: 'echo', keyLabel: 'R', name: 'Echo', accent: 'text-amber-200 border-amber-300/50', icon: <Compass className="w-4 h-4" /> },
    { id: 'instinct', keyLabel: 'T', name: 'Instinct', accent: 'text-cyan-300 border-cyan-400/55', icon: <Eye className="w-4 h-4" /> },
    { id: 'pulse', keyLabel: 'G', name: 'Pulse', accent: 'text-emerald-300 border-emerald-400/55', icon: <Sparkles className="w-4 h-4" /> },
  ];

  const commands: Array<{ id: DogCommand; key: string; label: string }> = [
    { id: 'follow', key: '1', label: 'Follow' },
    { id: 'stay', key: '2', label: 'Stay' },
    { id: 'investigate', key: '3', label: 'Sniff' },
    { id: 'track', key: '4', label: 'Track' },
    { id: 'interact', key: '5', label: 'Act' },
  ];

  const nextObjective = activeMainQuest?.objectives.find((o) => !progress.completedObjectives.includes(o.id));

  return (
    <div className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between p-4 md:p-6">
      {/* 11:47 PM Whiteout Flash Overlay */}
      <div
        className="fixed inset-0 bg-white pointer-events-none transition-opacity duration-700"
        style={{ opacity: whiteoutActive ? 0.96 : 0 }}
      />

      {/* TOP BAR: Compact Objective Card (Left) & Region + Utility Controls (Right) */}
      <div className="flex items-start justify-between gap-4">
        <div
          className="pointer-events-auto rounded-lg px-4 py-3 border border-amber-300/35 max-w-xs shadow-lg"
          style={{
            background: 'linear-gradient(165deg, rgba(19, 27, 44, 0.92) 0%, rgba(12, 17, 29, 0.9) 100%)',
            boxShadow: '0 10px 26px rgba(4, 8, 16, 0.45), inset 0 1px 0 rgba(255, 224, 166, 0.16)',
          }}
        >
          <div className="flex items-center gap-2 text-xs uppercase tracking-widest font-semibold">
            <span className="inline-flex items-center gap-1.5 text-amber-300">
              <Clock className="w-3.5 h-3.5 text-amber-400" />
              <span className="tabular-nums">{hud.cycleClock}</span>
            </span>
            <span className="text-slate-500">·</span>
            <span className="inline-flex items-center gap-1 text-cyan-300 tabular-nums">
              <Heart className="w-3 h-3 text-cyan-300" />
              Bond {progress.morrowBond}%
            </span>
          </div>
          {activeMainQuest && (
            <div className="mt-1.5 pt-1.5 border-t border-slate-700/60">
              <div className="text-xs font-semibold text-amber-50 tracking-wide">{activeMainQuest.title}</div>
              <div className="text-xs text-slate-200/90 mt-0.5 leading-snug">
                {nextObjective ? nextObjective.text : 'Proceed to the next chapter marker'}
              </div>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2 pointer-events-auto">
          <div
            className="hidden sm:block rounded-lg px-3.5 py-2 border border-amber-300/30 text-right shadow-md"
            style={{
              background: 'linear-gradient(165deg, rgba(19, 27, 44, 0.9) 0%, rgba(12, 17, 29, 0.88) 100%)',
              boxShadow: 'inset 0 1px 0 rgba(255, 224, 166, 0.12)',
            }}
          >
            <div className="text-xs font-serif-display text-amber-50 tracking-wide">{hud.regionName}</div>
            <div className="text-[11px] text-amber-200/75">{hud.chapterTitle}</div>
          </div>

          <button
            onClick={() => onOpenPause('journal')}
            title="Journal (J)"
            className="p-2.5 rounded-lg border border-amber-300/30 text-amber-50 hover:text-amber-300 hover:border-amber-300/70 transition-colors cursor-pointer shadow-md"
            style={{ backgroundColor: 'rgba(15, 22, 36, 0.9)' }}
          >
            <BookOpen className="w-4 h-4" />
          </button>
          <button
            onClick={() => onOpenPause('map')}
            title="Region Map (M)"
            className="p-2.5 rounded-lg border border-amber-300/30 text-amber-50 hover:text-amber-300 hover:border-amber-300/70 transition-colors cursor-pointer shadow-md"
            style={{ backgroundColor: 'rgba(15, 22, 36, 0.9)' }}
          >
            <MapIcon className="w-4 h-4" />
          </button>
          <button
            onClick={onToggleMute}
            title="Toggle Audio"
            className="p-2.5 rounded-lg border border-amber-300/30 text-amber-50 hover:text-amber-300 hover:border-amber-300/70 transition-colors cursor-pointer shadow-md"
            style={{ backgroundColor: 'rgba(15, 22, 36, 0.9)' }}
          >
            {isMuted ? <VolumeX className="w-4 h-4 text-rose-300" /> : <Volume2 className="w-4 h-4" />}
          </button>
          <button
            onClick={() => onOpenPause()}
            title="Pause Menu (Esc)"
            className="p-2.5 rounded-lg border border-amber-300/30 text-amber-50 hover:text-amber-300 hover:border-amber-300/70 transition-colors cursor-pointer shadow-md"
            style={{ backgroundColor: 'rgba(15, 22, 36, 0.9)' }}
          >
            <Pause className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* CENTER-BOTTOM TOAST / INTERACT PROMPT / DIALOGUE */}
      <div className="flex flex-col items-center gap-3 mt-auto mb-1">
        {hud.toastMessage && !activeDialogue && (
          <div
            className="px-4 py-2 rounded-lg border border-cyan-300/50 text-xs font-medium text-cyan-50 tracking-wide shadow-lg"
            style={{
              background: 'linear-gradient(180deg, rgba(16, 32, 48, 0.94) 0%, rgba(11, 21, 34, 0.94) 100%)',
              boxShadow: '0 8px 20px rgba(4, 10, 20, 0.5)',
            }}
          >
            {hud.toastMessage}
          </div>
        )}

        {hud.activePrompt && !activeDialogue && (
          <div
            className="px-4 py-2.5 rounded-lg border border-amber-400/65 flex items-center gap-3 shadow-xl"
            style={{
              background: 'linear-gradient(180deg, rgba(24, 31, 48, 0.94) 0%, rgba(14, 19, 30, 0.94) 100%)',
              boxShadow: '0 10px 24px rgba(5, 8, 16, 0.55), inset 0 1px 0 rgba(255, 224, 155, 0.2)',
            }}
          >
            <span className="px-2.5 py-0.5 rounded bg-gradient-to-b from-amber-300 to-amber-500 text-slate-950 font-bold text-xs shadow-sm">
              {hud.activePrompt.kind === 'dog' ? '5 / E' : 'E'}
            </span>
            <div>
              <div className="text-xs font-semibold text-amber-50">{hud.activePrompt.label}</div>
              {hud.activePrompt.sublabel && (
                <div className="text-[11px] text-amber-200/85">{hud.activePrompt.sublabel}</div>
              )}
            </div>
          </div>
        )}

        {/* Cinematic Dialogue & Choices */}
        {activeDialogue && showSubtitles && (
          <div
            className="pointer-events-auto w-full max-w-2xl rounded-xl border border-amber-300/45 p-5 shadow-2xl"
            style={{
              background: 'linear-gradient(170deg, rgba(17, 24, 40, 0.95) 0%, rgba(10, 14, 24, 0.96) 100%)',
              boxShadow: '0 18px 42px rgba(3, 6, 14, 0.72), inset 0 1px 0 rgba(255, 223, 168, 0.18)',
            }}
          >
            <div className="flex items-center justify-between mb-2 pb-1.5 border-b border-slate-700/55">
              <div className="flex items-center gap-2">
                <span className="text-xs uppercase tracking-widest font-bold text-amber-300">
                  {activeDialogue.speaker}
                </span>
                {activeDialogue.role && (
                  <span className="text-[11px] text-cyan-200/80">· {activeDialogue.role}</span>
                )}
              </div>
              <button
                onClick={onSkipDialogue}
                className="text-[11px] text-slate-400 hover:text-amber-200 uppercase tracking-wider cursor-pointer"
              >
                Skip
              </button>
            </div>

            <p className="text-sm text-amber-50/95 leading-relaxed">{activeDialogue.text}</p>

            {activeDialogue.choices && activeDialogue.choices.length > 0 ? (
              <div className="mt-3.5 flex flex-col gap-2">
                {activeDialogue.choices.map((ch, idx) => (
                  <button
                    key={idx}
                    onClick={() => onSelectChoice(ch)}
                    className="text-left px-4 py-2.5 rounded-lg border border-amber-300/45 bg-slate-900/90 hover:bg-amber-400/20 hover:border-amber-300 text-xs text-amber-50 transition-colors cursor-pointer"
                  >
                    {ch.label}
                  </button>
                ))}
              </div>
            ) : (
              <div className="mt-3.5 flex justify-end">
                <button
                  onClick={onAdvanceDialogue}
                  className="px-4 py-1.5 rounded-md bg-gradient-to-b from-amber-300 to-amber-500 hover:from-amber-200 hover:to-amber-400 text-slate-950 text-xs font-bold shadow cursor-pointer"
                >
                  Continue (Enter / Click)
                </button>
              </div>
            )}
          </div>
        )}

        {/* COLLAPSIBLE BOTTOM COMPANION & TEMPORAL ABILITY DOCK */}
        {!activeDialogue && (
          <div className="pointer-events-auto flex flex-col items-center">
            <button
              onClick={() => setDockCollapsed((v) => !v)}
              className="px-3.5 py-0.5 rounded-t-md border border-b-0 border-amber-300/35 text-[10px] uppercase tracking-widest text-amber-100/80 hover:text-amber-200 cursor-pointer"
              style={{ backgroundColor: 'rgba(15, 22, 36, 0.9)' }}
            >
              {dockCollapsed ? '▴ Show Companion & Abilities' : '▾ Hide HUD'}
            </button>

            {!dockCollapsed && (
              <div
                className="rounded-xl border border-amber-300/35 px-3.5 py-2.5 flex flex-wrap items-center justify-center gap-3 md:gap-5 shadow-xl"
                style={{
                  background: 'linear-gradient(175deg, rgba(18, 26, 42, 0.93) 0%, rgba(11, 16, 28, 0.93) 100%)',
                  boxShadow: '0 12px 30px rgba(4, 7, 15, 0.58), inset 0 1px 0 rgba(255, 226, 170, 0.16)',
                }}
              >
                {/* Morrow Status + Commands */}
                <div className="flex items-center gap-2.5 pr-3 border-r border-slate-700/75">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-md bg-cyan-500/15 border border-cyan-300/40 flex items-center justify-center">
                      <Dog className="w-4 h-4 text-cyan-300" />
                    </div>
                    <div className="text-[11px] leading-tight">
                      <div className="font-semibold text-amber-50">Morrow</div>
                      <div className="text-cyan-300 text-[10px]">{hud.dogStateText}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 ml-1">
                    {commands.map((c) => {
                      const active = hud.dogCommand === c.id;
                      return (
                        <button
                          key={c.id}
                          onClick={() => onDogCommand(c.id)}
                          className={`px-2 py-1 rounded-md text-[11px] border cursor-pointer transition-colors ${
                            active
                              ? 'bg-cyan-500/25 border-cyan-300 text-cyan-100 font-medium'
                              : 'bg-slate-900/85 border-slate-700/80 text-slate-300 hover:border-amber-300/50 hover:text-amber-50'
                          }`}
                        >
                          <span className="text-amber-300/85 font-semibold mr-1">{c.key}</span>
                          {c.label}
                        </button>
                      );
                    })}
                    <button
                      onClick={onPetMorrow}
                      title="Pet Morrow (F)"
                      className="px-2 py-1 rounded-md text-[11px] border border-amber-400/45 bg-slate-900/85 text-amber-300 hover:border-amber-300 hover:bg-amber-400/15 flex items-center gap-1 cursor-pointer transition-colors"
                    >
                      <Heart className="w-3 h-3" /> F
                    </button>
                  </div>
                </div>

                {/* 4 Temporal Abilities */}
                <div className="flex items-center gap-1.5">
                  {abilities.map((ab) => {
                    const unlocked = progress.unlockedAbilities.includes(ab.id);
                    const cd = hud.cooldowns[ab.id];
                    const active = hud.activeAbility === ab.id;
                    return (
                      <button
                        key={ab.id}
                        disabled={!unlocked || cd > 0}
                        onClick={() => onTriggerAbility(ab.id)}
                        className={`px-2.5 py-1.5 rounded-md border text-xs flex items-center gap-1.5 transition-colors ${
                          !unlocked
                            ? 'bg-slate-950/65 border-slate-800 text-slate-600 cursor-not-allowed'
                            : active
                            ? 'bg-cyan-500/30 border-cyan-300 text-cyan-50 cursor-pointer shadow-sm'
                            : cd > 0
                            ? 'bg-slate-900 border-slate-700 text-slate-400 cursor-wait'
                            : `bg-slate-900/90 hover:bg-slate-800 ${ab.accent} cursor-pointer`
                        }`}
                      >
                        <span className="text-amber-300 font-bold">{ab.keyLabel}</span>
                        {ab.icon}
                        <span className="text-amber-50">{ab.name}</span>
                        {cd > 0 && <span className="tabular-nums text-[10px] text-cyan-300">{cd.toFixed(0)}s</span>}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
