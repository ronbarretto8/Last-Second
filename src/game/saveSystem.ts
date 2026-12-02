import { CHAPTERS } from '../data/storyData';
import { GameSettings, PlayerProgress, SaveSlotSummary } from '../types/game';

const SETTINGS_KEY = 'the_last_second_settings_v1';
const SLOT_PREFIX = 'the_last_second_slot_v1_';
const LAST_SLOT_KEY = 'the_last_second_last_slot_v1';

export const DEFAULT_SETTINGS: GameSettings = {
  masterVolume: 0.75,
  musicVolume: 0.65,
  sfxVolume: 0.8,
  ambienceVolume: 0.6,
  cameraSensitivity: 1.0,
  graphicsQuality: 'high',
  showSubtitles: true,
  invertY: false,
};

export function createInitialProgress(): PlayerProgress {
  return {
    chapter: 1,
    levelId: 'ashbourne',
    unlockedChapters: [1],
    unlockedAbilities: [],
    abilityUpgrades: {
      recallDurationBonus: 0,
      pulseRadiusBonus: 0,
      instinctRangeBonus: 0,
      echoClarityLevel: 1,
    },
    completedQuests: [],
    activeSideQuests: ['sq_missing_photo', 'sq_broken_clock'],
    completedObjectives: [],
    collectedIds: [],
    unlockedMemories: [],
    flags: {},
    morrowBond: 65,
    morrowMemoryIntegrity: 100,
    playerPos: [-18, 0, 22],
    playerYaw: 0.4,
    savedAt: new Date().toISOString(),
    playTimeSeconds: 0,
  };
}

export function loadSettings(): GameSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(settings: GameSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // ignore storage quota errors
  }
}

export function saveToSlot(slot: number, progress: PlayerProgress): void {
  try {
    const payload: PlayerProgress = {
      ...progress,
      savedAt: new Date().toISOString(),
    };
    localStorage.setItem(`${SLOT_PREFIX}${slot}`, JSON.stringify(payload));
    localStorage.setItem(LAST_SLOT_KEY, String(slot));
  } catch {
    // ignore
  }
}

export function loadFromSlot(slot: number): PlayerProgress | null {
  try {
    const raw = localStorage.getItem(`${SLOT_PREFIX}${slot}`);
    if (!raw) return null;
    return JSON.parse(raw) as PlayerProgress;
  } catch {
    return null;
  }
}

export function getLatestSave(): { slot: number; progress: PlayerProgress } | null {
  try {
    const last = Number(localStorage.getItem(LAST_SLOT_KEY) || '0');
    if (last >= 0) {
      const p = loadFromSlot(last);
      if (p) return { slot: last, progress: p };
    }
    for (const s of [0, 1, 2, 3]) {
      const p = loadFromSlot(s);
      if (p) return { slot: s, progress: p };
    }
  } catch {
    // ignore
  }
  return null;
}

export function getSaveSlotSummaries(): SaveSlotSummary[] {
  return [0, 1, 2, 3].map((slot) => {
    const data = loadFromSlot(slot);
    if (!data) return { slot, exists: false };
    return {
      slot,
      exists: true,
      chapter: data.chapter,
      regionName: CHAPTERS[data.chapter]?.regionName || 'Ashbourne',
      savedAt: data.savedAt,
      playTimeSeconds: data.playTimeSeconds,
    };
  });
}
