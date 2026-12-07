export type GameScreen = 'title' | 'playing' | 'paused' | 'ending';

export type ChapterId = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;

export type LevelId =
  | 'ashbourne'
  | 'hollow_pines'
  | 'greyline'
  | 'stillwater'
  | 'summit'
  | 'hourglass'
  | 'fracture'
  | 'final_hour';

export type WeaponId = 'dawnblade' | 'sunbow' | 'aegis';

export type AbilityId = 'spirit_sight' | 'time_recall' | 'wind_surge' | 'light_pulse';

export type EndingId = 'the_last_second' | 'the_perfect_morning' | 'the_empty_sky';

export type TimePhase = 'day' | 'sunset' | 'night' | 'collapse';

export type BossId =
  | 'watcher'
  | 'rootbound'
  | 'conductor'
  | 'drowned_king'
  | 'starless_sentinel'
  | 'hollow_experiment'
  | 'wanderer'
  | 'first_keeper';

export interface DialogueChoice {
  label: string;
  nextIndex?: number;
  setFlag?: string;
  endingChoice?: EndingId;
  rewardMemory?: string;
  advanceCycleMinutes?: number;
}

export interface DialogueLine {
  speaker: string;
  role?: string;
  text: string;
  cameraPreset?:
    | 'closeup_npc'
    | 'closeup_aeren'
    | 'closeup_lyra'
    | 'wide_overlook'
    | 'clock_tower'
    | 'heart_of_dawn'
    | 'boss_intro';
  choices?: DialogueChoice[];
}

export interface QuestObjective {
  id: string;
  text: string;
  completed: boolean;
}

export interface QuestDefinition {
  id: string;
  title: string;
  type: 'main' | 'remnant';
  chapter: ChapterId;
  regionName: string;
  remnantName?: string;
  description: string;
  reward: string;
  affectsLoop?: boolean;
  objectives: QuestObjective[];
}

export interface CharacterEntry {
  id: string;
  name: string;
  role: string;
  unlockedAtChapter: ChapterId;
  summary: string;
}

export interface MemoryEntry {
  id: string;
  title: string;
  source: string;
  chapter: ChapterId;
  text: string;
}

export interface CollectibleItem {
  id: string;
  title: string;
  category: 'mural' | 'memory_shard' | 'keeper_log' | 'relic';
  levelId: LevelId;
  description: string;
}

export interface GameSettings {
  masterVolume: number;
  musicVolume: number;
  sfxVolume: number;
  ambienceVolume: number;
  cameraSensitivity: number;
  graphicsQuality: 'high' | 'medium';
  showSubtitles: boolean;
  invertY: boolean;
}

export interface AbilityUpgrades {
  bladeDamageBonus: number;
  bowDamageBonus: number;
  staminaMaxBonus: number;
  recallRangeBonus: number;
}

export interface PlayerProgress {
  chapter: ChapterId;
  levelId: LevelId;
  loopCount: number;
  unlockedChapters: ChapterId[];
  unlockedWeapons: WeaponId[];
  activeWeapon: WeaponId;
  unlockedAbilities: AbilityId[];
  abilityUpgrades: AbilityUpgrades;
  completedQuests: string[];
  completedObjectives: string[];
  defeatedBosses: BossId[];
  collectedIds: string[];
  unlockedMemories: string[];
  flags: Record<string, boolean>;
  lyraTrust: number; // 0-100
  playerPos: [number, number, number];
  playerYaw: number;
  savedAt: string;
  playTimeSeconds: number;
  endingReached?: EndingId;
}

export interface SaveSlotSummary {
  slot: number;
  exists: boolean;
  chapter?: ChapterId;
  regionName?: string;
  loopCount?: number;
  savedAt?: string;
  playTimeSeconds?: number;
}

export interface InteractPrompt {
  id: string;
  label: string;
  sublabel?: string;
  kind: 'npc' | 'remnant' | 'door' | 'object' | 'puzzle' | 'collectible' | 'portal' | 'shrine';
}

export interface AbilityCooldowns {
  spirit_sight: number;
  time_recall: number;
  wind_surge: number;
  light_pulse: number;
}

export interface BossHudState {
  id: BossId;
  name: string;
  title: string;
  hp: number;
  maxHp: number;
  stagger: number;
  maxStagger: number;
  phase: number;
  hint: string;
}

export interface HudSnapshot {
  regionName: string;
  chapterTitle: string;
  interiorName: string | null;
  cycleClock: string;
  cycleMinutes: number; // 480 (8:00 AM) to 1427 (11:47 PM)
  timePhase: TimePhase;
  loopCount: number;
  hp: number;
  maxHp: number;
  stamina: number;
  maxStamina: number;
  isGliding: boolean;
  isBlocking: boolean;
  isCrouching: boolean;
  activeWeapon: WeaponId;
  activePrompt: InteractPrompt | null;
  cooldowns: AbilityCooldowns;
  activeAbility: AbilityId | null;
  boss: BossHudState | null;
  toastMessage: string | null;
}
