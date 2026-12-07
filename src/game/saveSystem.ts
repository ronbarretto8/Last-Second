import { CHAPTERS } from '../data/storyData';
import { GameSettings, PlayerProgress, SaveSlotSummary } from '../types/game';

const SETTINGS_KEY = 'the_last_second_elarion_settings_v2';
const SLOT_PREFIX = 'the_last_second_elarion_slot_v2_';
const LAST_SLOT_KEY = 'the_last_second_elarion_last_v2';

export const DEFAULT_SETTINGS: GameSettings = {
  masterVolume: 0.75,
  musicVolume: 0.65,
  sfxVolume: 0.82,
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
    loopCount: 1,
    unlockedChapters: [1],
    unlockedWeapons: ['dawnblade', 'aegis'],
    activeWeapon: 'dawnblade',
    unlockedAbilities: ['spirit_sight'],
    abilityUpgrades: {
      bladeDamageBonus: 0,
      bowDamageBonus: 0,
      staminaMaxBonus: 0,
      recallRangeBonus: 0,
    },
    completedQuests: [],
    completedObjectives: [],
    defeatedBosses: [],
    collectedIds: [],
    unlockedMemories: [],
    flags: {},
    lyraTrust: 40,
    playerPos: [-14, 0.2, 22],
    playerYaw: 0.35,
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
    // ignore storage errors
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
      loopCount: data.loopCount || 1,
      savedAt: data.savedAt,
      playTimeSeconds: data.playTimeSeconds,
    };
  });
}
