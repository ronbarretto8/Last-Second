export type GameScreen = 'title' | 'playing' | 'paused' | 'ending';

export type ChapterId = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;

export type LevelId =
  | 'ashbourne'
  | 'greyline'
  | 'hollow_pines'
  | 'stillwater'
  | 'summit'
  | 'fracture'
  | 'ashbourne_dawn'
  | 'hourglass';

export type DogCommand = 'follow' | 'stay' | 'investigate' | 'track' | 'interact';

export type DogIdlePose = 'stand' | 'sit' | 'lie' | 'sniff' | 'alert';

export type AbilityId = 'recall' | 'echo' | 'instinct' | 'pulse';

export type EndingId = 'world_without_yesterday' | 'perfect_loop' | 'last_memory';

export interface DialogueChoice {
  label: string;
  nextIndex?: number;
  setFlag?: string;
  endingChoice?: EndingId;
  rewardMemory?: string;
}

export interface DialogueLine {
  speaker: string;
  role?: string;
  text: string;
  cameraPreset?: 'closeup_npc' | 'closeup_elias' | 'closeup_morrow' | 'wide_overlook' | 'clock_tower' | 'hourglass_core';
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
  type: 'main' | 'side';
  chapter: ChapterId;
  regionName: string;
  description: string;
  reward: string;
  affectsEnding?: boolean;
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
  category: 'photograph' | 'recording' | 'shard';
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
  recallDurationBonus: number; // +seconds
  pulseRadiusBonus: number;
  instinctRangeBonus: number;
  echoClarityLevel: number;
}

export interface PlayerProgress {
  chapter: ChapterId;
  levelId: LevelId;
  unlockedChapters: ChapterId[];
  unlockedAbilities: AbilityId[];
  abilityUpgrades: AbilityUpgrades;
  completedQuests: string[];
  activeSideQuests: string[];
  completedObjectives: string[];
  collectedIds: string[];
  unlockedMemories: string[];
  flags: Record<string, boolean>;
  morrowBond: number; // 0-100
  morrowMemoryIntegrity: number; // Drops as story unfolds, meaningful in Ch7-8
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
  savedAt?: string;
  playTimeSeconds?: number;
}

export interface InteractPrompt {
  id: string;
  label: string;
  sublabel?: string;
  kind: 'npc' | 'object' | 'puzzle' | 'collectible' | 'portal' | 'dog';
}

export interface AbilityCooldowns {
  recall: number;
  echo: number;
  instinct: number;
  pulse: number;
}

export interface HudSnapshot {
  regionName: string;
  chapterTitle: string;
  cycleClock: string;
  loopInstability: number; // 0 to 1
  dogCommand: DogCommand;
  dogStateText: string;
  dogDistance: number;
  isCrouching: boolean;
  isSprinting: boolean;
  activePrompt: InteractPrompt | null;
  cooldowns: AbilityCooldowns;
  activeAbility: AbilityId | null;
  toastMessage: string | null;
}
