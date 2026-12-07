import React, { useState } from 'react';
import {
  BookOpen,
  Clock,
  Eye,
  Feather,
  Heart,
  Map as MapIcon,
  Pause,
  RotateCcw,
  Shield,
  Sparkles,
  Sun,
  Sword,
  Target,
  Volume2,
  VolumeX,
  Wind,
} from 'lucide-react';
import {
  AbilityId,
  DialogueChoice,
  DialogueLine,
  HudSnapshot,
  PlayerProgress,
  QuestDefinition,
  WeaponId,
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
  onSwitchWeapon: (w: WeaponId) => void;
  onTriggerAbility: (id: AbilityId) => void;
  onAttackLight: () => void;
  onAttackHeavy: () => void;
  onFireBow: () => void;
  onDodge: () => void;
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
  onSwitchWeapon,
  onTriggerAbility,
  onAttackLight,
  onAttackHeavy,
  onFireBow,
  onDodge,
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
    { id: 'spirit_sight', keyLabel: 'T', name: 'Sight', accent: 'text-amber-300 border-amber-400/55', icon: <Eye className="w-3.5 h-3.5" /> },
    { id: 'time_recall', keyLabel: 'V', name: 'Recall', accent: 'text-cyan-300 border-cyan-400/55', icon: <RotateCcw className="w-3.5 h-3.5" /> },
    { id: 'wind_surge', keyLabel: 'B', name: 'Wind', accent: 'text-emerald-300 border-emerald-400/55', icon: <Wind className="w-3.5 h-3.5" /> },
    { id: 'light_pulse', keyLabel: 'N', name: 'Pulse', accent: 'text-sky-200 border-sky-300/55', icon: <Sun className="w-3.5 h-3.5" /> },
  ];

  const weapons: Array<{ id: WeaponId; keyLabel: string; name: string; icon: React.ReactNode }> = [
    { id: 'dawnblade', keyLabel: '1', name: 'Dawnblade', icon: <Sword className="w-3.5 h-3.5" /> },
    { id: 'sunbow', keyLabel: '2', name: 'Sunbow', icon: <Target className="w-3.5 h-3.5" /> },
    { id: 'aegis', keyLabel: '3', name: 'Aegis', icon: <Shield className="w-3.5 h-3.5" /> },
  ];

  const nextObjective = activeMainQuest?.objectives.find((o) => !progress.completedObjectives.includes(o.id));
  const phaseLabel =
    hud.timePhase === 'collapse'
      ? '11:47 COLLAPSE'
      : hud.timePhase === 'night'
        ? 'Night'
        : hud.timePhase === 'sunset'
          ? 'Sunset'
          : 'Daylight';

  return (
    <div className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between p-4 md:p-6">
      {/* 11:47 PM Collapse / Reset Flash */}
      <div
        className="fixed inset-0 bg-white pointer-events-none transition-opacity duration-700"
        style={{ opacity: whiteoutActive ? 0.96 : 0 }}
      />

      {/* TOP ROW */}
      <div className="flex items-start justify-between gap-4">
        {/* Left: Loop Clock, Vitals & Quest */}
        <div
          className="pointer-events-auto rounded-lg px-4 py-3 border border-amber-300/35 max-w-xs shadow-lg"
          style={{
            background: 'linear-gradient(165deg, rgba(16, 23, 40, 0.92) 0%, rgba(10, 15, 28, 0.92) 100%)',
          }}
        >
          <div className="flex items-center justify-between gap-3 text-xs uppercase tracking-wider font-semibold">
            <span className="inline-flex items-center gap-1.5 text-amber-300">
              <Clock className="w-3.5 h-3.5 text-amber-400" />
              <span className="tabular-nums">{hud.cycleClock}</span>
            </span>
            <span className="text-[11px] text-cyan-200/85">
              {phaseLabel} · Loop #{hud.loopCount}
            </span>
          </div>

          {/* HP & Flight Stamina */}
          <div className="mt-2 space-y-1.5">
            <div className="flex items-center gap-2 text-[10px]">
              <Heart className="w-3 h-3 text-rose-400 shrink-0" />
              <div className="flex-1 h-2 rounded bg-slate-900 overflow-hidden border border-slate-700">
                <div
                  className="h-full bg-gradient-to-r from-rose-500 to-amber-400 transition-all"
                  style={{ width: `${Math.max(0, Math.min(100, (hud.hp / hud.maxHp) * 100))}%` }}
                />
              </div>
              <span className="tabular-nums text-slate-300 w-9 text-right">{hud.hp}</span>
            </div>
            <div className="flex items-center gap-2 text-[10px]">
              <Feather className="w-3 h-3 text-cyan-300 shrink-0" />
              <div className="flex-1 h-1.5 rounded bg-slate-900 overflow-hidden border border-slate-700">
                <div
                  className="h-full bg-gradient-to-r from-cyan-400 to-emerald-300 transition-all"
                  style={{ width: `${Math.max(0, Math.min(100, (hud.stamina / hud.maxStamina) * 100))}%` }}
                />
              </div>
              <span className="text-[10px] text-cyan-200 w-9 text-right">
                {hud.isGliding ? 'GLIDE' : hud.stamina}
              </span>
            </div>
          </div>

          {activeMainQuest && (
            <div className="mt-2 pt-2 border-t border-slate-700/60">
              <div className="text-xs font-semibold text-amber-50">{activeMainQuest.title}</div>
              <div className="text-[11px] text-slate-200/90 mt-0.5 leading-snug">
                {nextObjective ? nextObjective.text : 'Proceed to the next island portal'}
              </div>
            </div>
          )}
        </div>

        {/* Center: Active Boss Bar */}
        {hud.boss && (
          <div
            className="hidden md:flex flex-col items-center rounded-xl px-5 py-2.5 border border-rose-400/55 min-w-[340px] shadow-2xl"
            style={{ background: 'linear-gradient(175deg, rgba(28, 14, 24, 0.94) 0%, rgba(14, 10, 18, 0.94) 100%)' }}
          >
            <div className="flex items-center justify-between w-full text-xs">
              <span className="font-serif-display text-amber-50 font-semibold tracking-wide">
                {hud.boss.name} <span className="text-rose-300/85 font-sans text-[11px]">· {hud.boss.title}</span>
              </span>
              <span className="text-[10px] uppercase tracking-widest text-amber-300 font-bold">
                Phase {hud.boss.phase === 2 ? 'II' : 'I'}
              </span>
            </div>
            <div className="w-full h-2.5 rounded bg-slate-900 mt-1.5 overflow-hidden border border-rose-400/35">
              <div
                className="h-full bg-gradient-to-r from-rose-600 via-rose-400 to-amber-300 transition-all"
                style={{ width: `${Math.max(0, (hud.boss.hp / hud.boss.maxHp) * 100)}%` }}
              />
            </div>
            <div className="w-full h-1 rounded bg-slate-900 mt-1 overflow-hidden">
              <div
                className="h-full bg-cyan-300 transition-all"
                style={{ width: `${Math.min(100, (hud.boss.stagger / hud.boss.maxStagger) * 100)}%` }}
              />
            </div>
            <div className="text-[10px] text-amber-200/85 mt-1">{hud.boss.hint}</div>
          </div>
        )}

        {/* Right: Region & Controls */}
        <div className="flex items-center gap-2 pointer-events-auto">
          <div
            className="hidden sm:block rounded-lg px-3.5 py-2 border border-amber-300/30 text-right shadow-md"
            style={{ background: 'linear-gradient(165deg, rgba(16, 23, 40, 0.9) 0%, rgba(10, 15, 28, 0.9) 100%)' }}
          >
            <div className="text-xs font-serif-display text-amber-50 tracking-wide">
              {hud.interiorName ? `${hud.interiorName}` : hud.regionName}
            </div>
            <div className="text-[11px] text-amber-200/75">{hud.chapterTitle}</div>
          </div>

          <button
            onClick={() => onOpenPause('journal')}
            title="Journal (J)"
            className="p-2.5 rounded-lg border border-amber-300/30 text-amber-50 hover:text-amber-300 cursor-pointer"
            style={{ backgroundColor: 'rgba(14, 21, 36, 0.9)' }}
          >
            <BookOpen className="w-4 h-4" />
          </button>
          <button
            onClick={() => onOpenPause('map')}
            title="Elarion Map (M)"
            className="p-2.5 rounded-lg border border-amber-300/30 text-amber-50 hover:text-amber-300 cursor-pointer"
            style={{ backgroundColor: 'rgba(14, 21, 36, 0.9)' }}
          >
            <MapIcon className="w-4 h-4" />
          </button>
          <button
            onClick={onToggleMute}
            title="Mute Audio"
            className="p-2.5 rounded-lg border border-amber-300/30 text-amber-50 hover:text-amber-300 cursor-pointer"
            style={{ backgroundColor: 'rgba(14, 21, 36, 0.9)' }}
          >
            {isMuted ? <VolumeX className="w-4 h-4 text-rose-300" /> : <Volume2 className="w-4 h-4" />}
          </button>
          <button
            onClick={() => onOpenPause()}
            title="Menu (Esc)"
            className="p-2.5 rounded-lg border border-amber-300/30 text-amber-50 hover:text-amber-300 cursor-pointer"
            style={{ backgroundColor: 'rgba(14, 21, 36, 0.9)' }}
          >
            <Pause className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* BOTTOM REGION */}
      <div className="flex flex-col items-center gap-3 mt-auto">
        {hud.toastMessage && !activeDialogue && (
          <div
            className="px-4 py-2 rounded-lg border border-cyan-300/50 text-xs font-medium text-cyan-50 shadow-lg"
            style={{ background: 'rgba(12, 24, 38, 0.94)' }}
          >
            {hud.toastMessage}
          </div>
        )}

        {hud.activePrompt && !activeDialogue && (
          <div
            className="px-4 py-2.5 rounded-lg border border-amber-400/65 flex items-center gap-3 shadow-xl"
            style={{ background: 'rgba(18, 24, 38, 0.94)' }}
          >
            <span className="px-2.5 py-0.5 rounded bg-gradient-to-b from-amber-300 to-amber-500 text-slate-950 font-bold text-xs">
              E
            </span>
            <div>
              <div className="text-xs font-semibold text-amber-50">{hud.activePrompt.label}</div>
              {hud.activePrompt.sublabel && (
                <div className="text-[11px] text-amber-200/85">{hud.activePrompt.sublabel}</div>
              )}
            </div>
          </div>
        )}

        {activeDialogue && showSubtitles && (
          <div
            className="pointer-events-auto w-full max-w-2xl rounded-xl border border-amber-300/45 p-5 shadow-2xl"
            style={{ background: 'linear-gradient(170deg, rgba(16, 22, 38, 0.96) 0%, rgba(10, 14, 24, 0.97) 100%)' }}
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
                    className="text-left px-4 py-2.5 rounded-lg border border-amber-300/45 bg-slate-900/90 hover:bg-amber-400/20 text-xs text-amber-50 cursor-pointer"
                  >
                    {ch.label}
                  </button>
                ))}
              </div>
            ) : (
              <div className="mt-3.5 flex justify-end">
                <button
                  onClick={onAdvanceDialogue}
                  className="px-4 py-1.5 rounded-md bg-gradient-to-b from-amber-300 to-amber-500 text-slate-950 text-xs font-bold cursor-pointer"
                >
                  Continue (Enter)
                </button>
              </div>
            )}
          </div>
        )}

        {/* COLLAPSIBLE WEAPON, COMBAT & ABILITY DOCK */}
        {!activeDialogue && (
          <div className="pointer-events-auto flex flex-col items-center">
            <button
              onClick={() => setDockCollapsed((v) => !v)}
              className="px-3.5 py-0.5 rounded-t-md border border-b-0 border-amber-300/35 text-[10px] uppercase tracking-widest text-amber-100/80 cursor-pointer"
              style={{ backgroundColor: 'rgba(14, 21, 36, 0.9)' }}
            >
              {dockCollapsed ? '▴ Show Weapons & Abilities' : '▾ Hide Bar'}
            </button>

            {!dockCollapsed && (
              <div
                className="rounded-xl border border-amber-300/35 px-3.5 py-2 flex flex-wrap items-center justify-center gap-3 shadow-xl"
                style={{ background: 'linear-gradient(175deg, rgba(16, 23, 40, 0.94) 0%, rgba(10, 14, 24, 0.94) 100%)' }}
              >
                {/* Weapons 1/2/3 */}
                <div className="flex items-center gap-1.5 pr-2.5 border-r border-slate-700/75">
                  {weapons.map((w) => {
                    const unlocked = progress.unlockedWeapons.includes(w.id);
                    const active = hud.activeWeapon === w.id;
                    return (
                      <button
                        key={w.id}
                        disabled={!unlocked}
                        onClick={() => onSwitchWeapon(w.id)}
                        className={`px-2.5 py-1.5 rounded-md border text-xs flex items-center gap-1.5 ${
                          !unlocked
                            ? 'bg-slate-950/60 border-slate-800 text-slate-600 cursor-not-allowed'
                            : active
                              ? 'bg-amber-400/25 border-amber-300 text-amber-100 font-semibold cursor-pointer'
                              : 'bg-slate-900/90 border-slate-700 text-slate-300 hover:border-amber-300/50 cursor-pointer'
                        }`}
                      >
                        <span className="text-amber-300 font-bold">{w.keyLabel}</span>
                        {w.icon}
                        <span className="hidden sm:inline">{w.name}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Combat Quick Actions */}
                <div className="flex items-center gap-1.5 pr-2.5 border-r border-slate-700/75 text-[11px]">
                  <button
                    onClick={onAttackLight}
                    className="px-2 py-1 rounded bg-slate-900 border border-slate-700 hover:border-amber-300/60 text-amber-50 cursor-pointer"
                  >
                    <span className="text-amber-300 font-bold mr-1">F</span>Strike
                  </button>
                  <button
                    onClick={onAttackHeavy}
                    className="px-2 py-1 rounded bg-slate-900 border border-slate-700 hover:border-amber-300/60 text-amber-50 cursor-pointer"
                  >
                    <span className="text-amber-300 font-bold mr-1">G</span>Heavy
                  </button>
                  <button
                    onClick={onFireBow}
                    className="px-2 py-1 rounded bg-slate-900 border border-slate-700 hover:border-amber-300/60 text-amber-50 cursor-pointer"
                  >
                    <span className="text-amber-300 font-bold mr-1">R</span>Bow
                  </button>
                  <button
                    onClick={onDodge}
                    className="px-2 py-1 rounded bg-slate-900 border border-slate-700 hover:border-amber-300/60 text-amber-50 cursor-pointer"
                  >
                    <span className="text-amber-300 font-bold mr-1">Shift</span>Dodge
                  </button>
                  <span className="px-2 py-1 rounded bg-slate-950/70 border border-slate-800 text-cyan-200/85">
                    C Parry · 2×Space Glide
                  </span>
                </div>

                {/* Spirit & Cloak Abilities */}
                <div className="flex items-center gap-1.5">
                  {abilities.map((ab) => {
                    const unlocked = progress.unlockedAbilities.includes(ab.id);
                    const cd = hud.cooldowns[ab.id];
                    return (
                      <button
                        key={ab.id}
                        disabled={!unlocked || cd > 0}
                        onClick={() => onTriggerAbility(ab.id)}
                        className={`px-2.5 py-1.5 rounded-md border text-xs flex items-center gap-1 ${
                          !unlocked
                            ? 'bg-slate-950/60 border-slate-800 text-slate-600 cursor-not-allowed'
                            : cd > 0
                              ? 'bg-slate-900 border-slate-700 text-slate-400 cursor-wait'
                              : `bg-slate-900/90 hover:bg-slate-800 ${ab.accent} cursor-pointer`
                        }`}
                      >
                        <span className="text-amber-300 font-bold">{ab.keyLabel}</span>
                        {ab.icon}
                        <span>{ab.name}</span>
                        {cd > 0 && <span className="tabular-nums text-[10px]">{cd.toFixed(0)}s</span>}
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
