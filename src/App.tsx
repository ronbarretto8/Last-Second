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
  BossId,
  ChapterId,
  DialogueChoice,
  DialogueLine,
  EndingId,
  GameScreen,
  GameSettings,
  HudSnapshot,
  PlayerProgress,
  WeaponId,
} from './types/game';

const INITIAL_HUD: HudSnapshot = {
  regionName: 'Ashbourne — Floating Citadel',
  chapterTitle: 'Chapter I — The Day That Never Ends',
  interiorName: null,
  cycleClock: '08:30 AM',
  cycleMinutes: 510,
  timePhase: 'day',
  loopCount: 1,
  hp: 100,
  maxHp: 100,
  stamina: 100,
  maxStamina: 100,
  isGliding: false,
  isBlocking: false,
  isCrouching: false,
  activeWeapon: 'dawnblade',
  activePrompt: null,
  cooldowns: { spirit_sight: 0, time_recall: 0, wind_surge: 0, light_pulse: 0 },
  activeAbility: null,
  boss: null,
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
  const [endingId, setEndingId] = useState<EndingId>('the_last_second');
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
      engine.setCutscene(true, lines[0]?.cameraPreset || 'closeup_aeren');
      engine.sound.playUiCue('dialogue');
    }
  }, []);

  const finishDialogue = useCallback(() => {
    setDialogueQueue([]);
    setDialogueIndex(0);
    const cb = afterDialogueAction;
    setAfterDialogueAction(null);
    engineRef.current?.setCutscene(false, null);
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
        lyraTrust: Math.min(100, prev.lyraTrust + 6),
      };
      saveToSlot(0, next);
      return next;
    });
  }, []);

  const advanceToChapter = useCallback(
    (nextChapter: ChapterId, unlockWeapons: WeaponId[] = [], unlockAbilities: AbilityId[] = []) => {
      const ch = CHAPTERS[nextChapter];
      setProgress((prev) => {
        const unlockedChapters = prev.unlockedChapters.includes(nextChapter)
          ? prev.unlockedChapters
          : ([...prev.unlockedChapters, nextChapter] as ChapterId[]);
        const mergedWeapons = Array.from(new Set([...prev.unlockedWeapons, ...unlockWeapons])) as WeaponId[];
        const mergedAbilities = Array.from(new Set([...prev.unlockedAbilities, ...unlockAbilities])) as AbilityId[];
        const next: PlayerProgress = {
          ...prev,
          chapter: nextChapter,
          levelId: ch.levelId,
          unlockedChapters,
          unlockedWeapons: mergedWeapons,
          unlockedAbilities: mergedAbilities,
        };
        saveToSlot(0, next);
        return next;
      });
      engineRef.current?.loadLevel(ch.levelId, false);
      engineRef.current?.showToast(`${ch.title} — ${ch.regionName}`, 4.5);
    },
    []
  );

  const handleBossDefeated = useCallback(
    (bossId: BossId) => {
      const engine = engineRef.current;
      setProgress((prev) => {
        if (prev.defeatedBosses.includes(bossId)) return prev;
        const defeatedBosses = [...prev.defeatedBosses, bossId];
        const unlockedChapters = [...prev.unlockedChapters];
        const unlockedWeapons = [...prev.unlockedWeapons];
        const unlockedAbilities = [...prev.unlockedAbilities];

        const unlockCh = (c: ChapterId) => {
          if (!unlockedChapters.includes(c)) unlockedChapters.push(c);
        };
        if (bossId === 'watcher') {
          unlockCh(2);
        } else if (bossId === 'rootbound') {
          unlockCh(3);
          if (!unlockedAbilities.includes('wind_surge')) unlockedAbilities.push('wind_surge');
        } else if (bossId === 'conductor') {
          unlockCh(4);
          if (!unlockedAbilities.includes('time_recall')) unlockedAbilities.push('time_recall');
        } else if (bossId === 'drowned_king') {
          unlockCh(5);
          if (!unlockedAbilities.includes('light_pulse')) unlockedAbilities.push('light_pulse');
        } else if (bossId === 'starless_sentinel') {
          unlockCh(6);
        } else if (bossId === 'hollow_experiment') {
          unlockCh(7);
        } else if (bossId === 'wanderer') {
          unlockCh(8);
        }

        const next: PlayerProgress = {
          ...prev,
          defeatedBosses,
          unlockedChapters,
          unlockedWeapons,
          unlockedAbilities,
        };
        saveToSlot(0, next);
        return next;
      });

      if (bossId === 'watcher') {
        completeObjective('mq1_boss', 'mq_1');
        startDialogue(DIALOGUES.ch1_watcher_defeated);
      } else if (bossId === 'rootbound') {
        completeObjective('mq2_boss', 'mq_2');
        engine?.showToast('The Rootbound defeated! Unlocked Wind Surge (B) & Chapter III.');
      } else if (bossId === 'conductor') {
        completeObjective('mq3_boss', 'mq_3');
        engine?.showToast('The Conductor defeated! Unlocked Time Recall (V) & Chapter IV.');
      } else if (bossId === 'drowned_king') {
        completeObjective('mq4_boss', 'mq_4');
        engine?.showToast('The Drowned King defeated! Unlocked Light Pulse (N) & Chapter V.');
      } else if (bossId === 'starless_sentinel') {
        completeObjective('mq5_boss', 'mq_5');
        setProgress((prev) => ({
          ...prev,
          abilityUpgrades: { ...prev.abilityUpgrades, staminaMaxBonus: prev.abilityUpgrades.staminaMaxBonus + 30 },
        }));
        engine?.showToast('The Starless Sentinel defeated! Flight Stamina upgraded & Chapter VI unlocked.');
      } else if (bossId === 'hollow_experiment') {
        completeObjective('mq6_boss', 'mq_6');
        engine?.showToast('The Hollow Experiment defeated! Ascend to Chapter VII — The Fracture.');
      } else if (bossId === 'wanderer') {
        completeObjective('mq7_boss', 'mq_7');
        unlockMemory('mem_wanderer_oath');
        startDialogue(DIALOGUES.ch7_wanderer_unmasked);
      } else if (bossId === 'first_keeper') {
        completeObjective('mq8_boss', 'mq_8');
        startDialogue(DIALOGUES.ch8_finale_choice);
      }
    },
    [completeObjective, startDialogue, unlockMemory]
  );

  const handleLoopCollapse = useCallback(() => {
    setWhiteoutActive(true);
    window.setTimeout(() => {
      setWhiteoutActive(false);
      setProgress((prev) => {
        const next: PlayerProgress = {
          ...prev,
          loopCount: prev.loopCount + 1,
        };
        saveToSlot(0, next);
        return next;
      });
      const current = progressRef.current;
      engineRef.current?.loadLevel(current.levelId, false);
      engineRef.current?.showToast(
        `Morning returns — Loop #${current.loopCount + 1}. Nobody remembers except Aeren.`,
        4.6
      );
    }, 1500);
  }, []);

  const handleWorldInteract = useCallback(
    (actionId: string, entity: InteractiveEntity) => {
      const p = progressRef.current;
      const engine = engineRef.current;
      if (!engine) return;

      switch (actionId) {
        // CH 1 ASHBOURNE
        case 'talk_rowan':
          completeObjective('mq1_witness', 'mq_1');
          startDialogue(p.loopCount > 1 ? DIALOGUES.npc_merchant_loop_aware : DIALOGUES.npc_merchant_repeat);
          break;

        case 'talk_fountain_girl':
          completeObjective('mq1_witness', 'mq_1');
          startDialogue(DIALOGUES.npc_girl_whisper);
          break;

        case 'talk_mira':
          completeObjective('mq1_witness', 'mq_1');
          if (p.collectedIds.includes('col_charm_kiln') && !p.completedObjectives.includes('rq1_return')) {
            completeObjective('rq1_return', 'rq_cup_echo');
            unlockMemory('mem_market_morning');
            setProgress((prev) => ({
              ...prev,
              flags: { ...prev.flags, cup_resolved: true },
              abilityUpgrades: { ...prev.abilityUpgrades, bladeDamageBonus: prev.abilityUpgrades.bladeDamageBonus + 6 },
            }));
            startDialogue([
              {
                speaker: 'Mira (Ceramicist Spirit)',
                role: 'Ashbourne Plaza',
                cameraPreset: 'closeup_npc',
                text: 'My kiln charm! For the first time since the bell rang, my hands remember yesterday. Take my blessing—strike with Dawnblade.',
              },
            ]);
          } else {
            startDialogue([
              {
                speaker: 'Mira (Ceramicist Spirit)',
                role: 'Ashbourne Plaza',
                cameraPreset: 'closeup_npc',
                text: 'Watch the porcelain cup... it shatters and reforms before I can even finish a breath. If only my kiln charm from Aeren’s Home attic survived...',
              },
            ]);
          }
          break;

        case 'collect_kiln_charm':
          unlockCollectible('col_charm_kiln');
          completeObjective('rq1_home', 'rq_cup_echo');
          entity.completed = true;
          entity.mesh.visible = false;
          engine.showToast('Found Glazed Kiln Charm! Return to Mira in the plaza.');
          break;

        case 'ash_dawn_shrine':
          entity.completed = true;
          entity.mesh.visible = false;
          setProgress((prev) => ({
            ...prev,
            abilityUpgrades: { ...prev.abilityUpgrades, staminaMaxBonus: prev.abilityUpgrades.staminaMaxBonus + 25 },
          }));
          engine.showToast('Dawn Shrine Blessing: Max Flight Stamina +25!');
          break;

        case 'meet_rooftop_figure':
          completeObjective('mq1_figure', 'mq_1');
          entity.completed = true;
          startDialogue(DIALOGUES.meet_rooftop_figure);
          break;

        case 'read_clocktower_mural':
          completeObjective('mq1_clocktower', 'mq_1');
          unlockCollectible('col_mural_clocktower');
          entity.completed = true;
          engine.enterInterior('outside');
          engine.advanceTimeTo(1424); // 11:44 PM
          startDialogue(DIALOGUES.clocktower_mural, () => {
            engine.startBossEncounter();
          });
          break;

        case 'travel_hollow_pines':
          if (!p.defeatedBosses.includes('watcher')) {
            engine.showToast('Enter the Clocktower Vault and defeat The Watcher first.');
          } else {
            advanceToChapter(2, ['dawnblade', 'aegis'], ['spirit_sight']);
          }
          break;

        // CH 2 HOLLOW PINES
        case 'talk_kaelen':
          completeObjective('mq2_kaelen', 'mq_2');
          if (!p.unlockedWeapons.includes('sunbow')) {
            setProgress((prev) => ({ ...prev, unlockedWeapons: [...prev.unlockedWeapons, 'sunbow'] }));
          }
          if (p.collectedIds.includes('col_astrolabe_kaelen') && !p.completedObjectives.includes('rq2_return')) {
            completeObjective('rq2_return', 'rq_kaelen_compass');
            unlockMemory('mem_edge_of_sky');
            setProgress((prev) => ({
              ...prev,
              flags: { ...prev.flags, kaelen_resolved: true },
              abilityUpgrades: {
                ...prev.abilityUpgrades,
                bowDamageBonus: prev.abilityUpgrades.bowDamageBonus + 5,
                staminaMaxBonus: prev.abilityUpgrades.staminaMaxBonus + 35,
              },
            }));
            engine.showToast('Restored Kaelen’s Memory! Sunbow & Stamina Upgraded.');
          } else {
            startDialogue(DIALOGUES.ch2_kaelen_meet);
          }
          break;

        case 'inspect_hp_settlement':
          completeObjective('mq2_settlement', 'mq_2');
          entity.completed = true;
          engine.showToast('Vanished settlement notes: "Do not trust the shadow trees after sunset."');
          break;

        case 'collect_astrolabe':
          unlockCollectible('col_astrolabe_kaelen');
          completeObjective('rq2_astro', 'rq_kaelen_compass');
          entity.completed = true;
          entity.mesh.visible = false;
          engine.showToast('Found Kaelen’s Brass Astrolabe! Bring it back to him.');
          break;

        case 'travel_greyline':
          if (!p.defeatedBosses.includes('rootbound')) {
            engine.showToast('Destroy the 3 Corrupted Growths and defeat The Rootbound first.');
          } else {
            advanceToChapter(3, ['dawnblade', 'sunbow', 'aegis'], ['spirit_sight', 'wind_surge', 'time_recall']);
          }
          break;

        // CH 3 GREYLINE
        case 'inspect_ghost_train':
          completeObjective('mq3_train', 'mq_3');
          entity.completed = true;
          engine.showToast('Faceless passengers sit motionless inside the sky-train.');
          break;

        case 'read_terminal_archive':
          completeObjective('mq3_terminal', 'mq_3');
          unlockCollectible('col_ledger_greyline');
          unlockMemory('mem_prior_rememberers');
          entity.completed = true;
          startDialogue(DIALOGUES.ch3_terminal_discover);
          break;

        case 'recall_greyline_plaque':
          completeObjective('rq3_plaque', 'rq_vespera_ticket');
          engine.showToast('Restored the Greyline Departure List! Speak with Vespera.');
          break;

        case 'talk_vespera':
          if (p.completedObjectives.includes('rq3_plaque')) {
            completeObjective('rq3_vespera', 'rq_vespera_ticket');
            setProgress((prev) => ({
              ...prev,
              flags: { ...prev.flags, vespera_resolved: true },
              abilityUpgrades: { ...prev.abilityUpgrades, recallRangeBonus: prev.abilityUpgrades.recallRangeBonus + 6 },
            }));
            engine.showToast('Vespera honors the 17 lost travelers. Time Recall range upgraded!');
          } else {
            startDialogue([
              {
                speaker: 'Vespera',
                role: 'Greyline Signalist',
                cameraPreset: 'closeup_npc',
                text: 'Don’t touch the shattered timetable plaque if you value your sanity... Unless you can rewind it with Time Recall (V).',
              },
            ]);
          }
          break;

        case 'travel_stillwater':
          if (!p.defeatedBosses.includes('conductor')) {
            engine.showToast('Break the Rail Anchors and defeat The Conductor first.');
          } else {
            advanceToChapter(4, ['dawnblade', 'sunbow', 'aegis'], ['spirit_sight', 'wind_surge', 'time_recall', 'light_pulse']);
          }
          break;

        // CH 4 STILLWATER
        case 'inspect_stillwater_mirror':
          completeObjective('mq4_lake', 'mq_4');
          entity.completed = true;
          startDialogue(DIALOGUES.ch4_lyra_lake);
          break;

        case 'talk_corin':
          startDialogue([
            {
              speaker: 'Corin of the Lake',
              role: 'Remnant',
              cameraPreset: 'closeup_npc',
              text: 'Elarion is peaceful, isn’t it? Why does my reflection show chains beneath the water? Cast Light Pulse (N) by the lake.',
            },
          ]);
          break;

        case 'ring_sunken_bell':
          completeObjective('rq4_bell', 'rq_corin_reflection');
          unlockMemory('mem_true_sky');
          entity.completed = true;
          setProgress((prev) => ({
            ...prev,
            flags: { ...prev.flags, corin_resolved: true },
            abilityUpgrades: { ...prev.abilityUpgrades, bladeDamageBonus: prev.abilityUpgrades.bladeDamageBonus + 8 },
          }));
          engine.sound.playBellToll();
          engine.showToast('The Sunken Bell tolls! Dawnblade Damage +8.');
          break;

        case 'collect_stillwater_shard':
          completeObjective('mq4_vault', 'mq_4');
          unlockCollectible('col_shard_stillwater');
          entity.completed = true;
          entity.mesh.visible = false;
          engine.showToast('Touched the Mirror Shard! The Drowned King awaits outside.');
          break;

        case 'travel_summit':
          if (!p.defeatedBosses.includes('drowned_king')) {
            engine.showToast('Defeat The Drowned King across Stillwater Lake first.');
          } else {
            advanceToChapter(5);
          }
          break;

        // CH 5 THE SUMMIT
        case 'read_summit_ledger':
          completeObjective('mq5_records', 'mq_5');
          entity.completed = true;
          engine.showToast('Star-Ledger: "Every falling star is a human memory dissolving into the Heart of Dawn."');
          break;

        case 'talk_wanderer_ch5':
          completeObjective('mq5_wanderer', 'mq_5');
          startDialogue(DIALOGUES.ch5_wanderer_warning);
          break;

        case 'talk_seraphina':
          if (p.collectedIds.includes('col_prism_summit')) {
            completeObjective('rq5_prism', 'rq_seraphina_stars');
            setProgress((prev) => ({
              ...prev,
              flags: { ...prev.flags, seraphina_resolved: true },
              abilityUpgrades: {
                ...prev.abilityUpgrades,
                bowDamageBonus: prev.abilityUpgrades.bowDamageBonus + 8,
                staminaMaxBonus: prev.abilityUpgrades.staminaMaxBonus + 25,
              },
            }));
            engine.showToast('Seraphina aligns the Fallen Star! Sunbow & Stamina upgraded.');
          } else {
            startDialogue([
              {
                speaker: 'Seraphina',
                role: 'Astronomer Remnant',
                cameraPreset: 'closeup_npc',
                text: 'Every falling star whispers someone’s forgotten name. Glide East on the Wind Updrafts and bring me the Fallen Memory Star.',
              },
            ]);
          }
          break;

        case 'collect_fallen_prism':
          unlockCollectible('col_prism_summit');
          completeObjective('rq5_prism', 'rq_seraphina_stars');
          entity.completed = true;
          entity.mesh.visible = false;
          engine.showToast('Claimed Fallen Memory Star!');
          break;

        case 'travel_hourglass':
          if (!p.defeatedBosses.includes('starless_sentinel')) {
            engine.showToast('Defeat The Starless Sentinel atop the Observatory sky-arena first.');
          } else {
            advanceToChapter(6);
          }
          break;

        // CH 6 THE HOURGLASS
        case 'play_keeper_audio':
          completeObjective('mq6_labs', 'mq_6');
          unlockCollectible('col_log_origin');
          entity.completed = true;
          engine.showToast('Audio Log: "Subject 00... my daughter’s heartbeat faded before sunrise."');
          break;

        case 'trigger_origin_truth':
          completeObjective('mq6_truth', 'mq_6');
          unlockMemory('mem_keeper_daughter');
          entity.completed = true;
          startDialogue(DIALOGUES.ch6_origin_truth, () => {
            engine.startBossEncounter();
          });
          break;

        case 'travel_fracture':
          if (!p.defeatedBosses.includes('hollow_experiment')) {
            engine.showToast('Defeat The Hollow Experiment first.');
          } else {
            advanceToChapter(7);
          }
          break;

        // CH 7 THE FRACTURE
        case 'talk_fracture_citizens':
          completeObjective('mq7_citizens', 'mq_7');
          startDialogue([
            {
              speaker: 'Elder Rowan',
              role: 'Remembering Citizen',
              cameraPreset: 'closeup_npc',
              text: 'The sky is splitting open... and I remember every single morning, Aeren. Please—don’t trap us in yesterday forever.',
            },
          ]);
          break;

        case 'trigger_lyra_confession':
          completeObjective('mq7_lyra', 'mq_7');
          unlockCollectible('col_ribbon_lyra');
          startDialogue(DIALOGUES.ch7_lyra_confession);
          break;

        case 'travel_final_hour':
          if (!p.defeatedBosses.includes('wanderer')) {
            engine.showToast('Overcome The Wanderer across the floating bridge first.');
          } else {
            advanceToChapter(8);
          }
          break;

        // CH 8 FINAL HOUR
        case 'confront_first_keeper':
          completeObjective('mq8_approach', 'mq_8');
          entity.completed = true;
          startDialogue(DIALOGUES.ch8_keeper_confront, () => {
            engine.startBossEncounter();
          });
          break;

        case 'choose_heart_ending':
          if (!p.defeatedBosses.includes('first_keeper')) {
            engine.showToast('Defeat The First Keeper before approaching the Heart of Dawn.');
          } else {
            startDialogue(DIALOGUES.ch8_finale_choice);
          }
          break;

        default:
          break;
      }
    },
    [advanceToChapter, completeObjective, startDialogue, unlockCollectible, unlockMemory]
  );

  const handleAbilityTriggered = useCallback(
    (ability: AbilityId, hitCount: number) => {
      if (ability === 'time_recall' && hitCount > 0 && progressRef.current.chapter === 3) {
        completeObjective('rq3_plaque', 'rq_vespera_ticket');
      }
    },
    [completeObjective]
  );

  // Mount Three.js Engine
  useEffect(() => {
    const container = canvasMountRef.current;
    if (!container) return;

    const engine = new GameEngine(container, progressRef.current, settingsRef.current, {
      onHudUpdate: (snapshot) => setHud(snapshot),
      onInteract: handleWorldInteract,
      onAbilityTriggered: handleAbilityTriggered,
      onBossDefeated: handleBossDefeated,
      onLoopCollapse: handleLoopCollapse,
    });
    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, [handleAbilityTriggered, handleBossDefeated, handleLoopCollapse, handleWorldInteract]);

  useEffect(() => {
    engineRef.current?.syncProgress(progress);
    engineRef.current?.applySettings(settings);
  }, [progress, settings]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (screenRef.current === 'title') {
        if (e.code === 'Enter') {
          e.preventDefault();
          if (latestSave) handleContinue();
          else handleNewGame();
        }
        return;
      }

      if (e.code === 'Escape') {
        if (screenRef.current === 'playing') {
          setPauseTab('menu');
          setScreen('paused');
          engineRef.current?.setPaused(true);
        } else if (screenRef.current === 'paused') {
          setScreen('playing');
          engineRef.current?.setPaused(false);
        }
      } else if (e.code === 'KeyJ' && screenRef.current === 'playing' && dialogueQueue.length === 0) {
        setPauseTab('journal');
        setScreen('paused');
        engineRef.current?.setPaused(true);
      } else if (e.code === 'KeyM' && screenRef.current === 'playing' && dialogueQueue.length === 0) {
        setPauseTab('map');
        setScreen('paused');
        engineRef.current?.setPaused(true);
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
      engine.loadLevel('ashbourne', false);
      engine.setTitleMode(false);
      engine.setPaused(false);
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
      engine.loadLevel(latest.progress.levelId, true);
      engine.setTitleMode(false);
      engine.setPaused(false);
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
      engineRef.current?.setCutscene(true, nextLine.cameraPreset || 'closeup_aeren');
    }
  };

  const handleSelectChoice = (choice: DialogueChoice) => {
    if (choice.endingChoice) {
      completeObjective('mq8_choice', 'mq_8');
      finishDialogue();
      setEndingId(choice.endingChoice);
      setProgress((prev) => {
        const next = { ...prev, endingReached: choice.endingChoice };
        saveToSlot(0, next);
        return next;
      });
      setScreen('ending');
      engineRef.current?.setPaused(true);
      return;
    }
    handleAdvanceDialogue();
  };

  const handleSaveSlot = (slot: number) => {
    const engine = engineRef.current;
    const updated: PlayerProgress = {
      ...progress,
      playerPos: engine ? engine.getPlayerPosition() : progress.playerPos,
      playerYaw: engine ? engine.getPlayerYaw() : progress.playerYaw,
    };
    setProgress(updated);
    saveToSlot(slot, updated);
    setSaveTick((t) => t + 1);
    engine?.showToast(`Saved to Slot ${slot}`);
  };

  const handleLoadSlot = (slot: number) => {
    const loaded = loadFromSlot(slot);
    if (!loaded) return;
    setProgress(loaded);
    setScreen('playing');
    engineRef.current?.loadLevel(loaded.levelId, true);
    engineRef.current?.setTitleMode(false);
    engineRef.current?.setPaused(false);
  };

  const handleTravelChapter = (chapter: ChapterId) => {
    const ch = CHAPTERS[chapter];
    const weapons: WeaponId[] = chapter >= 2 ? ['dawnblade', 'sunbow', 'aegis'] : ['dawnblade', 'aegis'];
    const abilities: AbilityId[] =
      chapter >= 5
        ? ['spirit_sight', 'wind_surge', 'time_recall', 'light_pulse']
        : chapter >= 4
          ? ['spirit_sight', 'wind_surge', 'time_recall']
          : chapter >= 3
            ? ['spirit_sight', 'wind_surge']
            : ['spirit_sight'];

    setProgress((prev) => {
      const next: PlayerProgress = {
        ...prev,
        chapter,
        levelId: ch.levelId,
        unlockedWeapons: Array.from(new Set([...prev.unlockedWeapons, ...weapons])) as WeaponId[],
        unlockedAbilities: Array.from(new Set([...prev.unlockedAbilities, ...abilities])) as AbilityId[],
      };
      saveToSlot(0, next);
      return next;
    });
    engineRef.current?.loadLevel(ch.levelId, false);
  };

  const activeMainQuest = INITIAL_QUESTS.find((q) => q.type === 'main' && q.chapter === progress.chapter);
  const currentDialogue = dialogueQueue[dialogueIndex] || null;

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#090b10]">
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
          onSwitchWeapon={(w) => engineRef.current?.switchWeapon(w)}
          onTriggerAbility={(id) => engineRef.current?.triggerAbility(id)}
          onAttackLight={() => engineRef.current?.triggerLightAttack()}
          onAttackHeavy={() => engineRef.current?.triggerHeavyAttack()}
          onFireBow={() => engineRef.current?.fireSunbow()}
          onDodge={() => engineRef.current?.triggerDodgeRoll()}
          onOpenPause={(tab) => {
            setPauseTab(tab || 'menu');
            setScreen('paused');
            engineRef.current?.setPaused(true);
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
            engineRef.current?.setPaused(false);
          }}
          onSaveSlot={handleSaveSlot}
          onLoadSlot={handleLoadSlot}
          onTravelChapter={handleTravelChapter}
          onUpdateSettings={handleUpdateSettings}
          onMainMenu={() => {
            setScreen('title');
            engineRef.current?.loadLevel('ashbourne', false);
            engineRef.current?.setTitleMode(true);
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
            engineRef.current?.setTitleMode(false);
            engineRef.current?.setPaused(false);
          }}
          onMainMenu={() => {
            setScreen('title');
            engineRef.current?.loadLevel('ashbourne', false);
            engineRef.current?.setTitleMode(true);
          }}
        />
      )}
    </div>
  );
}
