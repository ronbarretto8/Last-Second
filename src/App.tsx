import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { GameHUD } from './components/GameHUD';
import { EndingScreen, PauseModal, PauseTab } from './components/PauseModal';
import { TitleScreen } from './components/TitleScreen';
import { CHAPTERS, DIALOGUES, INITIAL_QUESTS } from './data/storyData';
import { GameEngine } from './game/GameEngine';
import { InteractiveEntity } from './game/levels';
import {
  createInitialProgress,
  getLatestSave,
  getSaveSlotSummaries,
  loadFromSlot,
  loadSettings,
  saveSettings,
  saveToSlot,
} from './game/saveSystem';
import {
  AbilityId,
  ChapterId,
  DialogueChoice,
  DialogueLine,
  DogCommand,
  EndingId,
  GameScreen,
  GameSettings,
  HudSnapshot,
  PlayerProgress,
} from './types/game';

const INITIAL_HUD: HudSnapshot = {
  regionName: 'Ashbourne — The Hometown',
  chapterTitle: 'Chapter I — A Normal Day',
  cycleClock: '08:15 AM',
  loopInstability: 0.05,
  dogCommand: 'follow',
  dogStateText: 'Following Close',
  dogDistance: 2.0,
  isCrouching: false,
  isSprinting: false,
  activePrompt: null,
  cooldowns: { recall: 0, echo: 0, instinct: 0, pulse: 0 },
  activeAbility: null,
  toastMessage: null,
};

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);

  const [screen, setScreen] = useState<GameScreen>('title');
  const [pauseTab, setPauseTab] = useState<PauseTab>('menu');
  const [settings, setSettings] = useState<GameSettings>(() => loadSettings());
  const [progress, setProgress] = useState<PlayerProgress>(() => createInitialProgress());
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [dialogueQueue, setDialogueQueue] = useState<DialogueLine[]>([]);
  const [dialogueIndex, setDialogueIndex] = useState(0);
  const [afterDialogueAction, setAfterDialogueAction] = useState<(() => void) | null>(null);
  const [whiteoutActive, setWhiteoutActive] = useState(false);
  const [endingId, setEndingId] = useState<EndingId>('world_without_yesterday');
  const [saveTick, setSaveTick] = useState(0);

  const progressRef = useRef(progress);
  progressRef.current = progress;
  const settingsRef = useRef(settings);
  settingsRef.current = settings;
  const screenRef = useRef(screen);
  screenRef.current = screen;

  const latestSave = useMemo(() => getLatestSave(), [saveTick, screen]);
  const saveSlots = useMemo(() => getSaveSlotSummaries(), [saveTick, screen]);

  const startDialogue = useCallback((lines: DialogueLine[], onComplete?: () => void) => {
    setDialogueQueue(lines);
    setDialogueIndex(0);
    setAfterDialogueAction(() => onComplete || null);
    const engine = engineRef.current;
    if (engine) {
      engine.setMode({
        cutscene: true,
        cameraPreset: lines[0]?.cameraPreset || 'closeup_elias',
      });
      engine.sound.playUiCue('dialogue');
    }
  }, []);

  const finishDialogue = useCallback(() => {
    setDialogueQueue([]);
    setDialogueIndex(0);
    const cb = afterDialogueAction;
    setAfterDialogueAction(null);
    engineRef.current?.setMode({ cutscene: false, cameraPreset: null });
    if (cb) cb();
  }, [afterDialogueAction]);

  const completeObjective = useCallback((objId: string, questId?: string) => {
    setProgress((prev) => {
      if (prev.completedObjectives.includes(objId)) return prev;
      const completedObjectives = [...prev.completedObjectives, objId];
      const completedQuests = [...prev.completedQuests];
      if (questId) {
        const qDef = INITIAL_QUESTS.find((q) => q.id === questId);
        if (qDef && qDef.objectives.every((o) => completedObjectives.includes(o.id))) {
          if (!completedQuests.includes(questId)) {
            completedQuests.push(questId);
            engineRef.current?.sound.playUiCue('quest');
            engineRef.current?.showToast(`Quest Completed: ${qDef.title}`);
          }
        }
      }
      const next = { ...prev, completedObjectives, completedQuests };
      saveToSlot(0, next);
      return next;
    });
  }, []);

  const unlockMemory = useCallback((memId: string) => {
    setProgress((prev) => {
      if (prev.unlockedMemories.includes(memId)) return prev;
      const next = { ...prev, unlockedMemories: [...prev.unlockedMemories, memId] };
      saveToSlot(0, next);
      return next;
    });
  }, []);

  const unlockCollectible = useCallback((colId: string) => {
    setProgress((prev) => {
      if (prev.collectedIds.includes(colId)) return prev;
      const next = {
        ...prev,
        collectedIds: [...prev.collectedIds, colId],
        morrowBond: Math.min(100, prev.morrowBond + 5),
      };
      saveToSlot(0, next);
      return next;
    });
  }, []);

  const advanceToChapter = useCallback((nextChapter: ChapterId, unlockAbilities: AbilityId[] = []) => {
    const ch = CHAPTERS[nextChapter];
    setProgress((prev) => {
      const unlockedChapters = prev.unlockedChapters.includes(nextChapter)
        ? prev.unlockedChapters
        : ([...prev.unlockedChapters, nextChapter] as ChapterId[]);
      const mergedAbilities = Array.from(new Set([...prev.unlockedAbilities, ...unlockAbilities])) as AbilityId[];
      const next: PlayerProgress = {
        ...prev,
        chapter: nextChapter,
        levelId: ch.levelId,
        unlockedChapters,
        unlockedAbilities: mergedAbilities,
      };
      saveToSlot(0, next);
      return next;
    });
    engineRef.current?.loadLevel(ch.levelId, nextChapter, false);
    engineRef.current?.showToast(`${ch.title} — ${ch.regionName}`, 4.5);
  }, []);

  // Handle every interactive object, NPC, puzzle, and chapter transition
  const handleWorldInteract = useCallback(
    (actionId: string, entity: InteractiveEntity) => {
      const p = progressRef.current;
      const engine = engineRef.current;
      if (!engine) return;

      switch (actionId) {
        case 'feed_morrow':
          completeObjective('mq1_feed', 'mq_1');
          entity.completed = true;
          engine.sound.playBark(false);
          setProgress((prev) => ({ ...prev, morrowBond: Math.min(100, prev.morrowBond + 5) }));
          engine.showToast('You fill Morrow’s bowl. He eats happily and nudges your hand.');
          break;

        case 'check_garage':
          completeObjective('mq1_garage', 'mq_1');
          entity.completed = true;
          startDialogue([
            {
              speaker: 'Elias Vane',
              role: 'Vane’s Garage',
              cameraPreset: 'closeup_elias',
              text: 'Tools are right where Dad left them... Wait—the digital timing gauge on the lift is frozen at 11:47 too.',
            },
          ]);
          break;

        case 'mara_ch1':
          completeObjective('mq1_square', 'mq_1');
          if (p.collectedIds.includes('col_photo_1998') && !p.completedObjectives.includes('sq1_return')) {
            completeObjective('sq1_return', 'sq_missing_photo');
            unlockMemory('mem_1998_photo');
            setProgress((prev) => ({ ...prev, morrowBond: Math.min(100, prev.morrowBond + 10) }));
            startDialogue([
              {
                speaker: 'Mara Whitlock',
                role: 'Town Archivist',
                cameraPreset: 'closeup_npc',
                text: 'You found it! Look closely behind the lamp post, Elias. That’s Morrow—taken in 1998, long before you ever met him.',
              },
            ]);
          } else {
            startDialogue(DIALOGUES.npc_mara_ch1);
          }
          break;

        case 'clara_ch1':
          startDialogue(DIALOGUES.npc_clara_ch1);
          break;

        case 'hollis_ch1':
          if (p.completedObjectives.includes('sq5_inspect') && !p.completedObjectives.includes('sq5_report')) {
            completeObjective('sq5_report', 'sq_broken_clock');
            setProgress((prev) => ({ ...prev, morrowBond: Math.min(100, prev.morrowBond + 8) }));
            startDialogue([
              {
                speaker: 'Mayor Hollis',
                role: 'Mayor of Ashbourne',
                cameraPreset: 'closeup_npc',
                text: 'The escapement isn’t even jammed—it’s magnetized? Oddest thing I’ve heard, Elias. Thank you for checking it.',
              },
            ]);
          } else {
            startDialogue(DIALOGUES.npc_hollis_ch1);
          }
          break;

        case 'leo_ch1':
          startDialogue(DIALOGUES.npc_leo_ch1);
          break;

        case 'inspect_clock':
          completeObjective('sq5_inspect', 'sq_broken_clock');
          engine.showToast('The clock gears hum violently, pinned magnetically at 11:47.');
          break;

        case 'collect_photo_1998':
          unlockCollectible('col_photo_1998');
          completeObjective('sq1_find', 'sq_missing_photo');
          entity.completed = true;
          entity.mesh.visible = false;
          engine.showToast('Found 1998 Photograph behind the Chapel! Return to Mara.');
          break;

        case 'trigger_lantern_festival':
          completeObjective('mq1_lantern', 'mq_1');
          startDialogue(DIALOGUES.festival_1147, () => {
            setWhiteoutActive(true);
            engine.triggerWhiteoutCatastrophe();
            window.setTimeout(() => {
              setWhiteoutActive(false);
              advanceToChapter(2);
              startDialogue(DIALOGUES.ch2_wake_reset);
            }, 1900);
          });
          break;

        // CHAPTER 2 — GREYLINE
        case 'greyline_station':
          completeObjective('mq2_station', 'mq_2');
          entity.completed = true;
          engine.showToast('Dispatch ledger dated yesterday—crossed out and stamped 11:47.');
          break;

        case 'greyline_rockslide':
          if (!p.unlockedAbilities.includes('recall')) {
            startDialogue(DIALOGUES.ch2_rockslide_saved, () => {
              setProgress((prev) => {
                const unlockedAbilities = prev.unlockedAbilities.includes('recall')
                  ? prev.unlockedAbilities
                  : ([...prev.unlockedAbilities, 'recall'] as AbilityId[]);
                const next = { ...prev, unlockedAbilities };
                saveToSlot(0, next);
                return next;
              });
              completeObjective('mq2_tunnel', 'mq_2');
              engine.triggerAbility('recall');
            });
          } else {
            engine.showToast('Press Q near the boulders to rewind the rockslide!');
          }
          break;

        case 'greyline_trestle':
          engine.triggerAbility('recall');
          completeObjective('mq2_bridge', 'mq_2');
          entity.completed = true;
          break;

        case 'sq_forgotten_signal':
          completeObjective('sq3_mast', 'sq_forgotten_signal');
          unlockMemory('mem_evac_signal');
          entity.completed = true;
          setProgress((prev) => ({ ...prev, morrowBond: Math.min(100, prev.morrowBond + 10) }));
          engine.showToast('Side Quest Complete: The Forgotten Signal!');
          break;

        case 'collect_shard_greyline':
          unlockCollectible('col_shard_greyline');
          entity.completed = true;
          entity.mesh.visible = false;
          engine.showToast('Collected Temporal Shard: North Tunnel.');
          break;

        case 'enter_chapter_3':
          advanceToChapter(3, ['recall', 'echo', 'instinct']);
          startDialogue(DIALOGUES.ch3_mara_archive);
          break;

        // CHAPTER 3 — HOLLOW PINES
        case 'pines_totems':
          completeObjective('mq3_echo', 'mq_3');
          completeObjective('mq3_totem', 'mq_3');
          entity.completed = true;
          engine.triggerAbility('instinct');
          engine.showToast('Totem symbols aligned! The Survey Bunker hatch unlocks.');
          break;

        case 'pines_bunker':
          completeObjective('mq3_bunker', 'mq_3');
          unlockCollectible('col_rec_bunker');
          entity.completed = true;
          engine.showToast('Recovered Archive Reel #07 from the Survey Bunker.');
          break;

        case 'sq_footprints_pines':
          completeObjective('sq2_cabin', 'sq_footprints_pines');
          entity.completed = true;
          setProgress((prev) => ({
            ...prev,
            morrowBond: Math.min(100, prev.morrowBond + 12),
            abilityUpgrades: { ...prev.abilityUpgrades, instinctRangeBonus: 20 },
          }));
          engine.showToast('Side Quest Complete: Footprints in the Pines! (Instinct Range Upgraded)');
          break;

        case 'enter_chapter_4':
          advanceToChapter(4, ['recall', 'echo', 'instinct', 'pulse']);
          break;

        // CHAPTER 4 — STILLWATER
        case 'stillwater_pulse':
          engine.triggerAbility('pulse');
          completeObjective('mq4_pulse', 'mq_4');
          break;

        case 'stillwater_lighthouse':
          completeObjective('mq4_lighthouse', 'mq_4');
          entity.completed = true;
          engine.sound.playUiCue('quest');
          engine.showToast('Morrow flips the Lighthouse turbine! The beacon sweeps across Stillwater.');
          break;

        case 'stillwater_tape':
          completeObjective('mq4_tape', 'mq_4');
          unlockCollectible('col_rec_lake');
          unlockMemory('mem_daniel_tape');
          entity.completed = true;
          entity.mesh.visible = false;
          startDialogue(DIALOGUES.ch4_daniel_tape);
          break;

        case 'sq_lighthouse_keeper':
          completeObjective('sq7_journal', 'sq_lighthouse_keeper');
          entity.completed = true;
          setProgress((prev) => ({ ...prev, morrowBond: Math.min(100, prev.morrowBond + 10) }));
          engine.showToast('Side Quest Complete: The Lighthouse Keeper!');
          break;

        case 'enter_chapter_5':
          advanceToChapter(5, ['recall', 'echo', 'instinct', 'pulse']);
          break;

        // CHAPTER 5 — THE SUMMIT
        case 'summit_workshop':
          completeObjective('mq5_workshop', 'mq_5');
          completeObjective('sq4_toolbox', 'sq_fathers_workshop');
          unlockCollectible('col_photo_workshop');
          entity.completed = true;
          entity.mesh.visible = false;
          setProgress((prev) => ({
            ...prev,
            morrowBond: Math.min(100, prev.morrowBond + 15),
            abilityUpgrades: { ...prev.abilityUpgrades, recallDurationBonus: 6 },
          }));
          engine.showToast('Found Daniel’s Workshop Notes & Blueprint! (Recall Upgraded)');
          break;

        case 'summit_conduit':
          engine.triggerAbility('recall');
          completeObjective('mq5_conduit', 'mq_5');
          entity.completed = true;
          break;

        case 'confront_wren':
          completeObjective('mq5_wren', 'mq_5');
          unlockMemory('mem_wren_grief');
          startDialogue(DIALOGUES.ch5_wren_confront);
          break;

        case 'enter_chapter_6':
          advanceToChapter(6, ['recall', 'echo', 'instinct', 'pulse']);
          break;

        // CHAPTER 6 — THE FRACTURE
        case 'fracture_pulse':
          engine.triggerAbility('pulse');
          completeObjective('mq6_bridges', 'mq_6');
          break;

        case 'fracture_bell':
          engine.triggerAbility('recall');
          completeObjective('mq6_bell', 'mq_6');
          entity.completed = true;
          break;

        case 'collect_shard_fracture':
          unlockCollectible('col_shard_fracture');
          entity.completed = true;
          entity.mesh.visible = false;
          engine.showToast('Collected Submerged Square Temporal Shard.');
          break;

        case 'enter_chapter_7':
          completeObjective('mq6_rift', 'mq_6');
          advanceToChapter(7, ['recall', 'echo', 'instinct', 'pulse']);
          break;

        // CHAPTER 7 — THE LAST GOOD MORNING
        case 'mara_ch7':
          startDialogue([
            {
              speaker: 'Mara Whitlock',
              role: 'Town Archivist',
              cameraPreset: 'closeup_npc',
              text: 'Whatever happens beneath the mountain tonight, Elias... thank you for not leaving Ashbourne trapped in yesterday.',
            },
          ]);
          break;

        case 'clara_ch7':
          completeObjective('sq6_get', 'sq_last_letter');
          startDialogue([
            {
              speaker: 'Clara Mercer',
              role: 'Timberline Cafe',
              cameraPreset: 'closeup_npc',
              text: 'Elias, if you walk down by the lake before you go... could you leave this letter on the memorial bench for my brother? I finally wrote what I couldn’t say.',
            },
          ]);
          break;

        case 'place_clara_letter':
          if (p.completedObjectives.includes('sq6_get')) {
            completeObjective('sq6_place', 'sq_last_letter');
            unlockMemory('mem_clara_letter');
            entity.completed = true;
            setProgress((prev) => ({ ...prev, morrowBond: Math.min(100, prev.morrowBond + 12) }));
            engine.showToast('Side Quest Complete: The Last Letter.');
          } else {
            engine.showToast('Speak with Clara at Timberline Cafe first.');
          }
          break;

        case 'before_we_forget':
          completeObjective('mq7_walk', 'mq_7');
          completeObjective('sq8_porch', 'sq_before_we_forget');
          entity.completed = true;
          engine.petMorrow();
          setProgress((prev) => ({ ...prev, morrowBond: Math.min(100, prev.morrowBond + 20) }));
          engine.showToast('Side Quest Complete: Before We Forget. Morrow rests his head on your knee.');
          break;

        case 'play_daniel_final':
          completeObjective('mq7_tape', 'mq_7');
          unlockCollectible('col_rec_final');
          unlockMemory('mem_morrow_sacrifice');
          entity.completed = true;
          entity.mesh.visible = false;
          startDialogue(DIALOGUES.ch7_daniel_final);
          break;

        case 'enter_chapter_8':
          completeObjective('mq7_gate', 'mq_7');
          advanceToChapter(8, ['recall', 'echo', 'instinct', 'pulse']);
          break;

        // CHAPTER 8 — THE HOURGLASS FINALE
        case 'hg_rod':
          engine.triggerAbility('recall');
          completeObjective('mq8_rods', 'mq_8');
          entity.completed = true;
          break;

        case 'hg_catwalk':
          engine.triggerAbility('pulse');
          completeObjective('mq8_catwalk', 'mq_8');
          break;

        case 'hg_anchor':
          completeObjective('mq8_anchor', 'mq_8');
          entity.completed = true;
          engine.sound.playUiCue('quest');
          engine.showToast('Morrow places his collar tag against the Anchor Pedestal! Speak with Silas Wren.');
          break;

        case 'collect_locket':
          unlockCollectible('col_shard_core');
          entity.completed = true;
          entity.mesh.visible = false;
          engine.showToast('Collected Claire’s Brass Locket — stopped at 11:47 PM.');
          break;

        case 'hg_finale':
          startDialogue(DIALOGUES.ch8_finale_choice);
          break;

        default:
          break;
      }
    },
    [advanceToChapter, completeObjective, startDialogue, unlockCollectible, unlockMemory]
  );

  const handleAbilityTriggered = useCallback(
    (ability: AbilityId, hitCount: number) => {
      if (ability === 'echo') {
        completeObjective('mq3_echo', 'mq_3');
      } else if (ability === 'instinct' && hitCount > 0) {
        completeObjective('mq3_totem', 'mq_3');
      } else if (ability === 'pulse') {
        if (progressRef.current.chapter === 4) completeObjective('mq4_pulse', 'mq_4');
        if (progressRef.current.chapter === 6) completeObjective('mq6_bridges', 'mq_6');
        if (progressRef.current.chapter === 8) completeObjective('mq8_catwalk', 'mq_8');
      } else if (ability === 'recall' && hitCount > 0) {
        if (progressRef.current.chapter === 2) completeObjective('mq2_bridge', 'mq_2');
        if (progressRef.current.chapter === 5) completeObjective('mq5_conduit', 'mq_5');
        if (progressRef.current.chapter === 6) completeObjective('mq6_bell', 'mq_6');
        if (progressRef.current.chapter === 8) completeObjective('mq8_rods', 'mq_8');
      }
    },
    [completeObjective]
  );

  // Mount Three.js engine ONCE
  useEffect(() => {
    const container = canvasMountRef.current;
    if (!container) return;

    const engine = new GameEngine(container, progressRef.current, settingsRef.current, {
      onHudUpdate: (snapshot) => setHud(snapshot),
      onInteract: handleWorldInteract,
      onAbilityTriggered: handleAbilityTriggered,
      onCatastropheWhiteout: () => {},
    });
    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, [handleAbilityTriggered, handleWorldInteract]);

  // Sync progress & settings to engine whenever React state updates
  useEffect(() => {
    engineRef.current?.syncState(progress, settings);
  }, [progress, settings]);

  // Global keyboard controls for UI & dialogue
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (screenRef.current === 'title') {
        if (e.code === 'Enter' || e.code === 'Space') {
          e.preventDefault();
          if (latestSave) {
            handleContinue();
          } else {
            handleNewGame();
          }
        }
        return;
      }

      if (e.code === 'Escape') {
        if (screenRef.current === 'playing') {
          setPauseTab('menu');
          setScreen('paused');
          engineRef.current?.setMode({ paused: true });
        } else if (screenRef.current === 'paused') {
          setScreen('playing');
          engineRef.current?.setMode({ paused: false });
        }
      } else if (e.code === 'KeyJ' && screenRef.current === 'playing' && dialogueQueue.length === 0) {
        setPauseTab('journal');
        setScreen('paused');
        engineRef.current?.setMode({ paused: true });
      } else if (e.code === 'KeyM' && screenRef.current === 'playing' && dialogueQueue.length === 0) {
        setPauseTab('map');
        setScreen('paused');
        engineRef.current?.setMode({ paused: true });
      } else if (e.code === 'Enter' && dialogueQueue.length > 0) {
        const line = dialogueQueue[dialogueIndex];
        if (line && (!line.choices || line.choices.length === 0)) {
          handleAdvanceDialogue();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const handleNewGame = () => {
    const fresh = createInitialProgress();
    setProgress(fresh);
    saveToSlot(0, fresh);
    setSaveTick((t) => t + 1);
    setScreen('playing');
    const engine = engineRef.current;
    if (engine) {
      engine.sound.init();
      engine.loadLevel('ashbourne', 1, false);
      engine.setMode({ titleMode: false, paused: false });
      startDialogue(DIALOGUES.intro_wake);
    }
  };

  const handleContinue = () => {
    const latest = getLatestSave();
    if (!latest) return;
    setProgress(latest.progress);
    setScreen('playing');
    const engine = engineRef.current;
    if (engine) {
      engine.sound.init();
      engine.loadLevel(latest.progress.levelId, latest.progress.chapter, true);
      engine.setMode({ titleMode: false, paused: false });
    }
  };

  const handleUpdateSettings = (next: GameSettings) => {
    setSettings(next);
    saveSettings(next);
  };

  const handleAdvanceDialogue = () => {
    const nextIdx = dialogueIndex + 1;
    if (nextIdx >= dialogueQueue.length) {
      finishDialogue();
    } else {
      setDialogueIndex(nextIdx);
      const nextLine = dialogueQueue[nextIdx];
      engineRef.current?.sound.playUiCue('dialogue');
      engineRef.current?.setMode({
        cutscene: true,
        cameraPreset: nextLine.cameraPreset || 'closeup_elias',
      });
    }
  };

  const handleSelectChoice = (choice: DialogueChoice) => {
    if (choice.endingChoice) {
      finishDialogue();
      setEndingId(choice.endingChoice);
      setProgress((prev) => {
        const next = { ...prev, endingReached: choice.endingChoice };
        saveToSlot(0, next);
        return next;
      });
      setScreen('ending');
      engineRef.current?.setMode({ paused: true });
      return;
    }
    handleAdvanceDialogue();
  };

  const handleSaveSlot = (slot: number) => {
    const snap = engineRef.current?.getPlayerSnapshot();
    const updated: PlayerProgress = {
      ...progress,
      playerPos: snap ? snap.pos : progress.playerPos,
      playerYaw: snap ? snap.yaw : progress.playerYaw,
    };
    setProgress(updated);
    saveToSlot(slot, updated);
    setSaveTick((t) => t + 1);
    engineRef.current?.showToast(`Saved to Slot ${slot}`);
  };

  const handleLoadSlot = (slot: number) => {
    const loaded = loadFromSlot(slot);
    if (!loaded) return;
    setProgress(loaded);
    setScreen('playing');
    engineRef.current?.loadLevel(loaded.levelId, loaded.chapter, true);
    engineRef.current?.setMode({ titleMode: false, paused: false });
  };

  const handleTravelChapter = (chapter: ChapterId) => {
    const ch = CHAPTERS[chapter];
    const abilities: AbilityId[] =
      chapter >= 4
        ? ['recall', 'echo', 'instinct', 'pulse']
        : chapter >= 3
        ? ['recall', 'echo', 'instinct']
        : chapter >= 2
        ? ['recall']
        : [];
    setProgress((prev) => {
      const next: PlayerProgress = {
        ...prev,
        chapter,
        levelId: ch.levelId,
        unlockedAbilities: Array.from(new Set([...prev.unlockedAbilities, ...abilities])) as AbilityId[],
      };
      saveToSlot(0, next);
      return next;
    });
    engineRef.current?.loadLevel(ch.levelId, chapter, false);
  };

  const activeMainQuest = INITIAL_QUESTS.find((q) => q.type === 'main' && q.chapter === progress.chapter);
  const currentDialogue = dialogueQueue[dialogueIndex] || null;

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#090b10]">
      {/* Isolated WebGL container */}
      <div ref={canvasMountRef} className="fixed inset-0 w-full h-full" />

      {screen === 'title' && (
        <TitleScreen
          latestSave={latestSave}
          settings={settings}
          onNewGame={handleNewGame}
          onContinue={handleContinue}
          onUpdateSettings={handleUpdateSettings}
        />
      )}

      {screen === 'playing' && (
        <GameHUD
          hud={hud}
          progress={progress}
          activeMainQuest={activeMainQuest}
          activeDialogue={currentDialogue}
          showSubtitles={settings.showSubtitles}
          isMuted={settings.masterVolume === 0}
          whiteoutActive={whiteoutActive}
          onAdvanceDialogue={handleAdvanceDialogue}
          onSelectChoice={handleSelectChoice}
          onSkipDialogue={finishDialogue}
          onTriggerAbility={(id) => engineRef.current?.triggerAbility(id)}
          onDogCommand={(cmd: DogCommand) => engineRef.current?.setDogCommand(cmd)}
          onPetMorrow={() => {
            engineRef.current?.petMorrow();
            setProgress((prev) => ({ ...prev, morrowBond: Math.min(100, prev.morrowBond + 2) }));
          }}
          onOpenPause={(tab) => {
            setPauseTab(tab || 'menu');
            setScreen('paused');
            engineRef.current?.setMode({ paused: true });
          }}
          onToggleMute={() =>
            handleUpdateSettings({ ...settings, masterVolume: settings.masterVolume > 0 ? 0 : 0.75 })
          }
        />
      )}

      {screen === 'paused' && (
        <PauseModal
          initialTab={pauseTab}
          progress={progress}
          settings={settings}
          saveSlots={saveSlots}
          onResume={() => {
            setScreen('playing');
            engineRef.current?.setMode({ paused: false });
          }}
          onSaveSlot={handleSaveSlot}
          onLoadSlot={handleLoadSlot}
          onTravelChapter={handleTravelChapter}
          onUpdateSettings={handleUpdateSettings}
          onMainMenu={() => {
            setScreen('title');
            engineRef.current?.loadLevel('ashbourne', 1, false);
            engineRef.current?.setMode({ titleMode: true, paused: true });
          }}
        />
      )}

      {screen === 'ending' && (
        <EndingScreen
          endingId={endingId}
          progress={progress}
          onReplayFinale={() => {
            setScreen('playing');
            handleTravelChapter(8);
            engineRef.current?.setMode({ titleMode: false, paused: false });
          }}
          onMainMenu={() => {
            setScreen('title');
            engineRef.current?.loadLevel('ashbourne', 1, false);
            engineRef.current?.setMode({ titleMode: true, paused: true });
          }}
        />
      )}
    </div>
  );
}
