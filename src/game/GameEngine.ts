import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { SoundEngine } from '../audio/SoundEngine';
import { CHAPTERS } from '../data/storyData';
import {
  AbilityCooldowns,
  AbilityId,
  ChapterId,
  DogCommand,
  DogIdlePose,
  GameSettings,
  HudSnapshot,
  LevelId,
  PlayerProgress,
} from '../types/game';
import { buildLevel, InteractiveEntity, LevelInstance } from './levels';
import { createEliasRig, createMorrowRig, EliasRig, MorrowRig } from './models';
import { createProceduralTextures, ProceduralTextureSet } from './textures';

// Zero-GC pre-allocated scratch math objects
const _vec3A = new THREE.Vector3();
const _vec3B = new THREE.Vector3();
const _camGoal = new THREE.Vector3();
const _lookGoal = new THREE.Vector3();

export interface EngineCallbacks {
  onHudUpdate: (hud: HudSnapshot) => void;
  onInteract: (actionId: string, entity: InteractiveEntity) => void;
  onAbilityTriggered: (ability: AbilityId, hitCount: number) => void;
  onCatastropheWhiteout: () => void;
}

export class GameEngine {
  private container: HTMLElement;
  private callbacks: EngineCallbacks;
  public sound: SoundEngine;

  private renderer: THREE.WebGLRenderer;
  private composer: EffectComposer | null = null;
  private bloomPass: UnrealBloomPass | null = null;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private tex: ProceduralTextureSet;
  private isSoftwareGl: boolean;

  private keyLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private rimLight: THREE.DirectionalLight;

  private elias: EliasRig;
  private morrow: MorrowRig;
  private currentLevel: LevelInstance | null = null;

  // Dynamic visual FX meshes
  private pulseSphere: THREE.Mesh;
  private pulseGroundRing: THREE.Mesh;
  private recallRingGroup: THREE.Group;
  private recallActiveTimer = 0;
  private instinctGroundRing: THREE.Mesh;
  private echoPathLine: THREE.Line | null = null;
  private pulseRadius = 0;
  private pulseActiveTimer = 0;
  private echoActiveTimer = 0;
  private instinctActiveTimer = 0;
  private instinctBeacons: THREE.Mesh[] = [];
  private particlePoints: THREE.Points;
  private particlePositions: Float32Array;
  private whiteoutFlash = 0;
  private cameraShake = 0;

  // Simulation state
  private frameId = 0;
  private lastTime = performance.now();
  private elapsed = 0;
  private isPaused = true;
  private isTitleMode = true;
  private isCutscene = false;
  private cutscenePreset: string | null = null;

  // Player physics & input
  private keys: Record<string, boolean> = {};
  private jumpBufferedTimer = 0;
  private coyoteTimer = 0;
  private playerPos = new THREE.Vector3(0, 0, 20);
  private playerVelY = 0;
  private playerYaw = 0;
  private isGrounded = true;
  private isCrouching = false;
  private walkCycle = 0;
  private stepTimer = 0;

  // Camera orbit
  private camYaw = 0;
  private camPitch = 0.28;
  private camDist = 5.4;
  private isDraggingMouse = false;
  private lastMouseX = 0;
  private lastMouseY = 0;
  private camPosSmooth = new THREE.Vector3(0, 4, 28);
  private camLookSmooth = new THREE.Vector3(0, 1.5, 20);

  // Morrow AI
  private dogPos = new THREE.Vector3(2, 0, 21);
  private dogYaw = 0;
  private dogCommand: DogCommand = 'follow';
  private dogIdlePose: DogIdlePose = 'stand';
  private dogIdleTimer = 0;
  private dogWalkCycle = 0;
  private dogPetTimer = 0;
  private dogTargetPos = new THREE.Vector3();
  private dogInteractCooldown = 0;

  // Abilities & Progress ref
  private cooldowns: AbilityCooldowns = { recall: 0, echo: 0, instinct: 0, pulse: 0 };
  private progress: PlayerProgress;
  private settings: GameSettings;
  private toastMessage: string | null = null;
  private toastTimer = 0;
  private hudEmitAccum = 0;

  constructor(
    container: HTMLElement,
    initialProgress: PlayerProgress,
    initialSettings: GameSettings,
    callbacks: EngineCallbacks
  ) {
    this.container = container;
    this.progress = initialProgress;
    this.settings = initialSettings;
    this.callbacks = callbacks;
    this.sound = new SoundEngine();

    // Probe software WebGL (SwiftShader/llvmpipe) cleanly
    this.isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setSize(w, h);
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(54, w / h, 0.1, 280);

    // Subtle GPU-only studio bloom + OutputPass for vibrant animated polish
    if (!this.isSoftwareGl) {
      this.composer = new EffectComposer(this.renderer);
      this.composer.addPass(new RenderPass(this.scene, this.camera));
      this.bloomPass = new UnrealBloomPass(new THREE.Vector2(w / 2, h / 2), 0.26, 0.55, 0.9);
      this.composer.addPass(this.bloomPass);
      this.composer.addPass(new OutputPass());
    }

    // Mandatory studio environment reflection
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.tex = createProceduralTextures(maxAniso);

    // 3-point atmospheric lighting rig
    this.hemiLight = new THREE.HemisphereLight(0x99d6ff, 0x5c4f3d, 0.88);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(0xffe2b5, 2.1);
    this.keyLight.position.set(45, 58, 32);
    this.keyLight.castShadow = true;
    this.keyLight.shadow.mapSize.set(2048, 2048);
    this.keyLight.shadow.camera.near = 5;
    this.keyLight.shadow.camera.far = 150;
    const d = 44;
    this.keyLight.shadow.camera.left = -d;
    this.keyLight.shadow.camera.right = d;
    this.keyLight.shadow.camera.top = d;
    this.keyLight.shadow.camera.bottom = -d;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.02;
    this.scene.add(this.keyLight);
    this.scene.add(this.keyLight.target);

    this.rimLight = new THREE.DirectionalLight(0x8cd9ff, 0.65);
    this.rimLight.position.set(-35, 26, -42);
    this.scene.add(this.rimLight);

    // Build stylised Elias & Morrow
    this.elias = createEliasRig(this.tex);
    this.morrow = createMorrowRig(this.tex);
    this.scene.add(this.elias.root, this.morrow.root);

    // Pulse sphere & ground wave ring FX
    this.pulseSphere = new THREE.Mesh(
      new THREE.SphereGeometry(1, 24, 18),
      new THREE.MeshBasicMaterial({
        color: 0x5ee8ff,
        transparent: true,
        opacity: 0.24,
        wireframe: true,
        depthWrite: false,
      })
    );
    this.pulseSphere.visible = false;
    this.pulseGroundRing = new THREE.Mesh(
      new THREE.RingGeometry(0.86, 1.0, 36),
      new THREE.MeshBasicMaterial({
        color: 0x62f0ff,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.68,
        depthWrite: false,
      })
    );
    this.pulseGroundRing.rotation.x = -Math.PI / 2;
    this.pulseGroundRing.visible = false;
    this.scene.add(this.pulseSphere, this.pulseGroundRing);

    // Recall rewind spiral rings FX
    this.recallRingGroup = new THREE.Group();
    const rMatA = new THREE.MeshBasicMaterial({ color: 0xffd263, transparent: true, opacity: 0.78 });
    const rMatB = new THREE.MeshBasicMaterial({ color: 0x5ce2ff, transparent: true, opacity: 0.78 });
    const ring1 = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.04, 8, 32), rMatA);
    ring1.rotation.x = Math.PI / 2.4;
    const ring2 = new THREE.Mesh(new THREE.TorusGeometry(0.82, 0.035, 8, 32), rMatB);
    ring2.rotation.x = -Math.PI / 2.8;
    this.recallRingGroup.add(ring1, ring2);
    this.recallRingGroup.visible = false;
    this.scene.add(this.recallRingGroup);

    // Instinct sonar ground halo
    this.instinctGroundRing = new THREE.Mesh(
      new THREE.RingGeometry(0.9, 1.25, 32),
      new THREE.MeshBasicMaterial({
        color: 0xffc852,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.6,
        depthWrite: false,
      })
    );
    this.instinctGroundRing.rotation.x = -Math.PI / 2;
    this.instinctGroundRing.visible = false;
    this.scene.add(this.instinctGroundRing);

    // Ambient weather / temporal particle system
    const pCount = 280;
    this.particlePositions = new Float32Array(pCount * 3);
    for (let i = 0; i < pCount; i++) {
      this.particlePositions[i * 3] = (Math.random() - 0.5) * 90;
      this.particlePositions[i * 3 + 1] = 0.5 + Math.random() * 18;
      this.particlePositions[i * 3 + 2] = (Math.random() - 0.5) * 90;
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(this.particlePositions, 3));
    const pMat = new THREE.PointsMaterial({ color: 0xffd58f, size: 0.28, transparent: true, opacity: 0.8 });
    this.particlePoints = new THREE.Points(pGeo, pMat);
    this.scene.add(this.particlePoints);

    this.loadLevel(initialProgress.levelId, initialProgress.chapter, false);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.bindEvents();
    this.startLoop();
  }

  public syncState(progress: PlayerProgress, settings: GameSettings): void {
    this.progress = progress;
    this.settings = settings;
    this.sound.applySettings(settings);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl && settings.graphicsQuality === 'high';
  }

  public setMode(opts: { titleMode?: boolean; paused?: boolean; cutscene?: boolean; cameraPreset?: string | null }): void {
    if (opts.titleMode !== undefined) this.isTitleMode = opts.titleMode;
    if (opts.paused !== undefined) this.isPaused = opts.paused;
    if (opts.cutscene !== undefined) this.isCutscene = opts.cutscene;
    if (opts.cameraPreset !== undefined) this.cutscenePreset = opts.cameraPreset;
  }

  public showToast(msg: string, seconds = 3.5): void {
    this.toastMessage = msg;
    this.toastTimer = seconds;
  }

  public triggerWhiteoutCatastrophe(): void {
    this.whiteoutFlash = 1.0;
    this.cameraShake = 0.9;
    this.sound.playUiCue('catastrophe');
    this.callbacks.onCatastropheWhiteout();
  }

  public loadLevel(levelId: LevelId, chapter: ChapterId, useSavedPos = false): void {
    if (this.currentLevel) {
      this.scene.remove(this.currentLevel.group);
    }
    this.clearInstinctBeacons();
    this.clearEchoLine();

    const lvl = buildLevel(levelId, chapter, this.tex);
    this.currentLevel = lvl;
    this.scene.add(lvl.group);

    this.scene.background = new THREE.Color(lvl.skyColor);
    this.scene.fog = new THREE.FogExp2(lvl.fogColor, lvl.fogDensity);
    this.keyLight.color.setHex(lvl.keyLightColor);
    this.keyLight.intensity = lvl.keyLightIntensity;
    this.keyLight.position.copy(lvl.keyLightPos);
    this.hemiLight.color.setHex(lvl.hemiSky);
    this.hemiLight.groundColor.setHex(lvl.hemiGround);
    this.hemiLight.intensity = lvl.hemiIntensity;

    const pMat = this.particlePoints.material as THREE.PointsMaterial;
    if (lvl.weatherType === 'lanterns') {
      pMat.color.setHex(0xffc266);
      pMat.size = 0.36;
      pMat.opacity = 0.86;
    } else if (lvl.weatherType === 'rain') {
      pMat.color.setHex(0xa3d8ff);
      pMat.size = 0.18;
      pMat.opacity = 0.65;
    } else {
      pMat.color.setHex(0x88ecff);
      pMat.size = 0.24;
      pMat.opacity = 0.72;
    }

    if (useSavedPos) {
      this.playerPos.set(this.progress.playerPos[0], this.progress.playerPos[1], this.progress.playerPos[2]);
      this.playerYaw = this.progress.playerYaw;
    } else {
      this.playerPos.copy(lvl.spawnPos);
      this.playerYaw = lvl.spawnYaw;
    }
    this.playerPos.y = lvl.getHeight(this.playerPos.x, this.playerPos.z);
    this.dogPos.set(this.playerPos.x + 1.8, this.playerPos.y, this.playerPos.z + 1.2);
    this.camYaw = this.playerYaw + Math.PI;
    this.camPosSmooth.set(this.playerPos.x, this.playerPos.y + 3, this.playerPos.z + 6);
    this.camLookSmooth.copy(this.playerPos);

    this.pulseActiveTimer = 0;
    this.echoActiveTimer = 0;
    this.instinctActiveTimer = 0;
    this.recallActiveTimer = 0;
    this.sound.setLevelMood(levelId);
  }

  public getPlayerSnapshot(): { pos: [number, number, number]; yaw: number } {
    return { pos: [this.playerPos.x, this.playerPos.y, this.playerPos.z], yaw: this.playerYaw };
  }

  public setDogCommand(cmd: DogCommand): void {
    this.dogCommand = cmd;
    this.sound.init();
    if (cmd === 'investigate') {
      this.sound.playBark(false);
      this.showToast('Morrow is sniffing out nearby points of interest.');
    } else if (cmd === 'track') {
      this.sound.playBark(false);
      this.showToast('Morrow is tracking the main temporal trail.');
    } else if (cmd === 'stay') {
      this.dogIdlePose = 'sit';
      this.showToast('Morrow sits and holds position.');
    } else if (cmd === 'follow') {
      this.showToast('Morrow falls in beside you.');
    } else if (cmd === 'interact') {
      this.triggerDogInteract();
    }
  }

  public petMorrow(): void {
    this.sound.init();
    if (this.playerPos.distanceTo(this.dogPos) < 4.5) {
      this.dogPetTimer = 2.4;
      this.sound.playBark(false);
      this.showToast('You kneel and pat Morrow’s head. His tail wags warmly.');
    } else {
      this.dogCommand = 'follow';
      this.showToast('You whistle for Morrow to come closer.');
    }
  }

  public triggerAbility(ability: AbilityId): void {
    if (this.isPaused || this.isTitleMode || this.isCutscene) return;
    if (!this.progress.unlockedAbilities.includes(ability)) {
      this.showToast('This temporal ability is not yet awakened.');
      return;
    }
    if (this.cooldowns[ability] > 0) return;
    this.sound.init();

    let hits = 0;
    const lvl = this.currentLevel;
    if (!lvl) return;

    if (ability === 'recall') {
      this.cooldowns.recall = 3.5;
      this.recallActiveTimer = 1.6;
      this.recallRingGroup.visible = true;
      this.sound.playTemporalAbility('recall');
      const range = 14 + this.progress.abilityUpgrades.recallDurationBonus;
      for (const rec of lvl.recallables) {
        const dist = rec.mesh.position.distanceTo(this.playerPos);
        if (dist <= range && !rec.isRestored) {
          rec.isRestored = true;
          hits++;
        }
      }
      this.cameraShake = 0.25;
      this.showToast(
        hits > 0
          ? 'Morrow rewinds the last seconds — broken matter restores!'
          : 'Morrow casts Temporal Recall nearby.'
      );
    } else if (ability === 'echo') {
      this.cooldowns.echo = 5.0;
      this.echoActiveTimer = 16;
      this.sound.playTemporalAbility('echo');
      for (const node of lvl.echoNodes) {
        node.mesh.visible = true;
        hits++;
      }
      this.spawnEchoLine(lvl);
      this.dogCommand = 'track';
      this.showToast('Echo Tracking active — golden timeline traces revealed.');
    } else if (ability === 'instinct') {
      this.cooldowns.instinct = 5.0;
      this.instinctActiveTimer = 12;
      this.instinctGroundRing.visible = true;
      this.sound.playTemporalAbility('instinct');
      this.spawnInstinctBeacons(lvl);
      hits = this.instinctBeacons.length;
      this.showToast('Morrow’s Instinct highlights hidden clues and secrets.');
    } else if (ability === 'pulse') {
      this.cooldowns.pulse = 4.5;
      this.pulseActiveTimer = 22 + this.progress.abilityUpgrades.recallDurationBonus;
      this.pulseRadius = 0.5;
      this.pulseSphere.visible = true;
      this.pulseGroundRing.visible = true;
      this.pulseSphere.position.copy(this.dogPos);
      this.pulseGroundRing.position.set(this.dogPos.x, this.dogPos.y + 0.12, this.dogPos.z);
      this.sound.playTemporalAbility('pulse');
      for (const pw of lvl.pulseRevealedWalkables) {
        pw.mesh.visible = true;
        hits++;
      }
      this.showToast('Temporal Pulse reveals invisible pathways across the fracture!');
    }

    this.callbacks.onAbilityTriggered(ability, hits);
  }

  private triggerDogInteract(): void {
    const lvl = this.currentLevel;
    if (!lvl) return;
    const nearest = this.findNearestInteractive(9.0, (e) => e.requiresAbility === 'dog_interact' || e.kind === 'dog');
    if (nearest) {
      this.dogTargetPos.copy(nearest.position);
      this.dogInteractCooldown = 0.9;
      this.sound.playBark(true);
      this.callbacks.onInteract(nearest.actionId, nearest);
    } else {
      this.sound.playBark(false);
      this.showToast('Morrow looks around — no dog mechanism within reach.');
    }
  }

  private spawnEchoLine(lvl: LevelInstance): void {
    this.clearEchoLine();
    if (lvl.echoNodes.length < 2) return;
    const pts = lvl.echoNodes.map((n) => new THREE.Vector3(n.position.x, n.position.y + 0.38, n.position.z));
    const geo = new THREE.BufferGeometry().setFromPoints(pts);
    const mat = new THREE.LineBasicMaterial({ color: 0xffd266, transparent: true, opacity: 0.85 });
    this.echoPathLine = new THREE.Line(geo, mat);
    this.scene.add(this.echoPathLine);
  }

  private clearEchoLine(): void {
    if (this.echoPathLine) {
      this.scene.remove(this.echoPathLine);
      this.echoPathLine.geometry.dispose();
      this.echoPathLine = null;
    }
  }

  private spawnInstinctBeacons(lvl: LevelInstance): void {
    this.clearInstinctBeacons();
    const range = 44 + this.progress.abilityUpgrades.instinctRangeBonus;
    for (const ent of lvl.interactives) {
      if (ent.completed) continue;
      if (ent.kind === 'collectible' || ent.kind === 'puzzle' || ent.kind === 'object') {
        if (ent.position.distanceTo(this.playerPos) <= range) {
          const pillar = new THREE.Mesh(
            new THREE.CylinderGeometry(0.12, 0.3, 12, 10),
            new THREE.MeshBasicMaterial({ color: 0xffcb5c, transparent: true, opacity: 0.44, depthWrite: false })
          );
          pillar.position.set(ent.position.x, ent.position.y + 6, ent.position.z);
          this.scene.add(pillar);
          this.instinctBeacons.push(pillar);
        }
      }
    }
  }

  private clearInstinctBeacons(): void {
    for (const b of this.instinctBeacons) {
      this.scene.remove(b);
      b.geometry.dispose();
    }
    this.instinctBeacons = [];
  }

  private findNearestInteractive(maxRange = 4.2, filter?: (e: InteractiveEntity) => boolean): InteractiveEntity | null {
    const lvl = this.currentLevel;
    if (!lvl) return null;
    let best: InteractiveEntity | null = null;
    let bestDist = Infinity;
    for (const ent of lvl.interactives) {
      if (ent.completed) continue;
      if (filter && !filter(ent)) continue;
      const d = Math.hypot(ent.position.x - this.playerPos.x, ent.position.z - this.playerPos.z);
      if (d <= Math.min(ent.radius, maxRange) && d < bestDist) {
        best = ent;
        bestDist = d;
      }
    }
    return best;
  }

  private bindEvents(): void {
    window.addEventListener('resize', this.onResize);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);

    const dom = this.renderer.domElement;
    dom.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    dom.addEventListener('wheel', this.onWheel, { passive: true });
  }

  private onResize = (): void => {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    if (this.composer) {
      this.composer.setSize(w, h);
    }
    if (this.bloomPass) {
      this.bloomPass.resolution.set(w / 2, h / 2);
    }
  };

  private onBlur = (): void => {
    this.keys = {};
    this.isDraggingMouse = false;
  };

  private onKeyDown = (e: KeyboardEvent): void => {
    this.keys[e.code] = true;
    if (this.isPaused || this.isTitleMode || this.isCutscene) return;

    if (e.code === 'Space') {
      this.jumpBufferedTimer = 0.14;
    } else if (e.code === 'KeyC') {
      this.isCrouching = !this.isCrouching;
    } else if (e.code === 'KeyE') {
      const prompt = this.findNearestInteractive();
      if (prompt) {
        this.sound.init();
        if (prompt.requiresAbility === 'dog_interact') {
          this.triggerDogInteract();
        } else {
          this.callbacks.onInteract(prompt.actionId, prompt);
        }
      }
    } else if (e.code === 'KeyF') {
      this.petMorrow();
    } else if (e.code === 'KeyQ') {
      this.triggerAbility('recall');
    } else if (e.code === 'KeyR') {
      this.triggerAbility('echo');
    } else if (e.code === 'KeyT') {
      this.triggerAbility('instinct');
    } else if (e.code === 'KeyG') {
      this.triggerAbility('pulse');
    } else if (e.code === 'Digit1') {
      this.setDogCommand('follow');
    } else if (e.code === 'Digit2') {
      this.setDogCommand('stay');
    } else if (e.code === 'Digit3') {
      this.setDogCommand('investigate');
    } else if (e.code === 'Digit4') {
      this.setDogCommand('track');
    } else if (e.code === 'Digit5') {
      this.setDogCommand('interact');
    }
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    this.keys[e.code] = false;
  };

  private onPointerDown = (e: PointerEvent): void => {
    if (this.isPaused || this.isTitleMode) return;
    this.sound.init();
    this.isDraggingMouse = true;
    this.lastMouseX = e.clientX;
    this.lastMouseY = e.clientY;
  };

  private onPointerMove = (e: PointerEvent): void => {
    if (!this.isDraggingMouse || this.isPaused || this.isTitleMode || this.isCutscene) return;
    const dx = e.clientX - this.lastMouseX;
    const dy = e.clientY - this.lastMouseY;
    this.lastMouseX = e.clientX;
    this.lastMouseY = e.clientY;
    const sens = 0.0045 * this.settings.cameraSensitivity;
    this.camYaw -= dx * sens;
    this.camPitch = THREE.MathUtils.clamp(
      this.camPitch + (this.settings.invertY ? -dy : dy) * sens,
      0.06,
      0.85
    );
  };

  private onPointerUp = (): void => {
    this.isDraggingMouse = false;
  };

  private onWheel = (e: WheelEvent): void => {
    if (this.isPaused || this.isTitleMode) return;
    this.camDist = THREE.MathUtils.clamp(this.camDist + e.deltaY * 0.004, 3.2, 9.5);
  };

  private startLoop(): void {
    const tick = () => {
      const now = performance.now();
      const rawDt = (now - this.lastTime) / 1000;
      this.lastTime = now;
      const dt = Math.min(rawDt, 0.05);

      this.update(dt);
      if (this.composer && !this.isSoftwareGl && this.settings.graphicsQuality === 'high') {
        this.composer.render();
      } else {
        this.renderer.render(this.scene, this.camera);
      }

      if (this.isSoftwareGl) {
        this.afterDraw(tick);
      } else {
        this.frameId = requestAnimationFrame(tick);
      }
    };

    if (this.isSoftwareGl) {
      this.afterDraw(tick);
    } else {
      this.frameId = requestAnimationFrame(tick);
    }
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private getSurfaceHeight(x: number, z: number): number {
    const lvl = this.currentLevel;
    if (!lvl) return 0;
    let h = lvl.getHeight(x, z);

    for (const r of lvl.recallables) {
      if (r.bridgeWalkable && r.rewindProgress > 0.75) {
        const b = r.bridgeWalkable;
        if (x >= b.minX && x <= b.maxX && z >= b.minZ && z <= b.maxZ) {
          h = Math.max(h, b.y);
        }
      }
    }

    if (this.pulseActiveTimer > 0) {
      for (const pb of lvl.pulseRevealedWalkables) {
        if (x >= pb.minX && x <= pb.maxX && z >= pb.minZ && z <= pb.maxZ) {
          h = Math.max(h, pb.y);
        }
      }
    }
    return h;
  }

  private resolveCollisions(pos: THREE.Vector3, radius = 0.48): void {
    const lvl = this.currentLevel;
    if (!lvl) return;

    const dist = Math.hypot(pos.x, pos.z);
    if (dist > lvl.boundsRadius) {
      const s = lvl.boundsRadius / dist;
      pos.x *= s;
      pos.z *= s;
    }

    for (const c of lvl.colliders) {
      const cx = THREE.MathUtils.clamp(pos.x, c.minX, c.maxX);
      const cz = THREE.MathUtils.clamp(pos.z, c.minZ, c.maxZ);
      const dx = pos.x - cx;
      const dz = pos.z - cz;
      const dSq = dx * dx + dz * dz;
      if (dSq < radius * radius) {
        const d = Math.sqrt(dSq) || 0.0001;
        const push = radius - d;
        pos.x += (dx / d) * push;
        pos.z += (dz / d) * push;
      }
    }

    for (const r of lvl.recallables) {
      if (r.id === 'recall_rockslide' && r.rewindProgress < 0.6) {
        if (Math.abs(pos.x) < 3.4 && pos.z < -10.5 && pos.z > -15) {
          pos.z = -10.5;
        }
      }
    }
  }

  private update(dt: number): void {
    this.elapsed += dt;
    const lvl = this.currentLevel;
    if (!lvl) return;

    for (const hook of lvl.animatedHooks) {
      hook(this.elapsed, dt);
    }

    // Subtle water shimmer
    if (lvl.waterMesh) {
      lvl.waterMesh.position.y = -0.15 + Math.sin(this.elapsed * 1.4) * 0.04;
    }

    // Update ambient weather particles
    const posAttr = this.particlePoints.geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < posAttr.count; i++) {
      let py = posAttr.getY(i);
      if (lvl.weatherType === 'rain') {
        py -= dt * 14;
        if (py < 0) py = 18;
      } else {
        py += dt * (lvl.weatherType === 'lanterns' ? 0.9 : 0.35);
        if (py > 20) py = 0.6;
      }
      posAttr.setY(i, py);
    }
    posAttr.needsUpdate = true;

    if (this.isTitleMode) {
      this.elias.root.position.set(-16.5, 0, 22);
      this.elias.root.rotation.y = 0.6;
      this.morrow.root.position.set(-15.3, 0, 21.4);
      this.morrow.root.rotation.y = 0.5;
      this.animateMorrowIdle(dt, true);

      const angle = this.elapsed * 0.14;
      _camGoal.set(Math.sin(angle) * 28, 11 + Math.sin(this.elapsed * 0.2) * 1.5, Math.cos(angle) * 28);
      this.camera.position.lerp(_camGoal, 1 - Math.exp(-3 * dt));
      this.camera.lookAt(0, 3.2, -3);
      return;
    }

    if (this.isPaused) return;

    this.cooldowns.recall = Math.max(0, this.cooldowns.recall - dt);
    this.cooldowns.echo = Math.max(0, this.cooldowns.echo - dt);
    this.cooldowns.instinct = Math.max(0, this.cooldowns.instinct - dt);
    this.cooldowns.pulse = Math.max(0, this.cooldowns.pulse - dt);

    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) this.toastMessage = null;
    }

    // Recall rewind rings FX
    if (this.recallActiveTimer > 0) {
      this.recallActiveTimer -= dt;
      this.recallRingGroup.position.set(this.playerPos.x, this.playerPos.y + 1.0, this.playerPos.z);
      this.recallRingGroup.rotation.y -= dt * 6.5;
      if (this.recallActiveTimer <= 0) {
        this.recallRingGroup.visible = false;
      }
    }

    // Animate Recallables smoothly toward target state
    for (const rec of lvl.recallables) {
      const target = rec.isRestored ? 1 : 0;
      rec.rewindProgress = THREE.MathUtils.damp(rec.rewindProgress, target, 3.5, dt);
      rec.mesh.position.lerpVectors(rec.collapsedPos, rec.restoredPos, rec.rewindProgress);
      rec.mesh.rotation.x = THREE.MathUtils.lerp(rec.collapsedRot.x, rec.restoredRot.x, rec.rewindProgress);
      rec.mesh.rotation.y = THREE.MathUtils.lerp(rec.collapsedRot.y, rec.restoredRot.y, rec.rewindProgress);
      rec.mesh.rotation.z = THREE.MathUtils.lerp(rec.collapsedRot.z, rec.restoredRot.z, rec.rewindProgress);
    }

    // Pulse sphere & ground wave FX
    if (this.pulseActiveTimer > 0) {
      this.pulseActiveTimer -= dt;
      if (this.pulseSphere.visible) {
        this.pulseRadius += dt * 28;
        this.pulseSphere.scale.setScalar(this.pulseRadius);
        this.pulseGroundRing.scale.setScalar(this.pulseRadius * 0.92);
        const maxR = 26 + this.progress.abilityUpgrades.pulseRadiusBonus;
        if (this.pulseRadius > maxR) {
          this.pulseSphere.visible = false;
          this.pulseGroundRing.visible = false;
        }
      }
      if (this.pulseActiveTimer <= 0) {
        for (const pw of lvl.pulseRevealedWalkables) pw.mesh.visible = false;
      }
    }

    if (this.echoActiveTimer > 0) {
      this.echoActiveTimer -= dt;
      if (this.echoActiveTimer <= 0) {
        for (const en of lvl.echoNodes) en.mesh.visible = false;
        this.clearEchoLine();
      }
    }

    if (this.instinctActiveTimer > 0) {
      this.instinctActiveTimer -= dt;
      this.instinctGroundRing.position.set(this.dogPos.x, this.dogPos.y + 0.08, this.dogPos.z);
      const s = 1.2 + (Math.sin(this.elapsed * 4) * 0.5 + 0.5) * 1.4;
      this.instinctGroundRing.scale.setScalar(s);
      if (this.instinctActiveTimer <= 0) {
        this.clearInstinctBeacons();
        this.instinctGroundRing.visible = false;
      }
    }

    if (this.whiteoutFlash > 0) {
      this.whiteoutFlash = Math.max(0, this.whiteoutFlash - dt * 0.45);
      this.renderer.toneMappingExposure = 1.08 + this.whiteoutFlash * 3.5;
    } else {
      this.renderer.toneMappingExposure = THREE.MathUtils.damp(this.renderer.toneMappingExposure, 1.08, 4, dt);
    }
    this.cameraShake = Math.max(0, this.cameraShake - dt * 1.4);

    if (!this.isCutscene) {
      this.updateElias(dt);
    }
    this.updateMorrow(dt);
    this.updateCamera(dt);

    this.hudEmitAccum += dt;
    if (this.hudEmitAccum >= 0.065) {
      this.hudEmitAccum = 0;
      const nearest = this.findNearestInteractive();
      const chMeta = CHAPTERS[this.progress.chapter];
      this.callbacks.onHudUpdate({
        regionName: chMeta.regionName,
        chapterTitle: chMeta.title,
        cycleClock: chMeta.cycleClock,
        loopInstability: chMeta.loopInstability,
        dogCommand: this.dogCommand,
        dogStateText:
          this.dogPetTimer > 0
            ? 'Happy · Tail Wagging'
            : this.dogCommand === 'stay'
            ? 'Sitting · Holding Spot'
            : this.dogCommand === 'investigate'
            ? 'Sniffing Area'
            : this.dogCommand === 'track'
            ? 'Tracking Echo'
            : 'Following Close',
        dogDistance: this.playerPos.distanceTo(this.dogPos),
        isCrouching: this.isCrouching,
        isSprinting: Boolean(this.keys['ShiftLeft'] || this.keys['ShiftRight']),
        activePrompt: nearest
          ? { id: nearest.id, label: nearest.label, sublabel: nearest.sublabel, kind: nearest.kind }
          : null,
        cooldowns: { ...this.cooldowns },
        activeAbility:
          this.pulseActiveTimer > 0
            ? 'pulse'
            : this.echoActiveTimer > 0
            ? 'echo'
            : this.instinctActiveTimer > 0
            ? 'instinct'
            : null,
        toastMessage: this.toastMessage,
      });
    }
  }

  private updateElias(dt: number): void {
    let inF = 0;
    let inR = 0;
    if (this.keys['KeyW'] || this.keys['ArrowUp']) inF += 1;
    if (this.keys['KeyS'] || this.keys['ArrowDown']) inF -= 1;
    if (this.keys['KeyD'] || this.keys['ArrowRight']) inR += 1;
    if (this.keys['KeyA'] || this.keys['ArrowLeft']) inR -= 1;

    if (this.keys['KeyZ']) this.camYaw += dt * 1.9;
    if (this.keys['KeyX']) this.camYaw -= dt * 1.9;

    const moving = inF !== 0 || inR !== 0;
    const sprinting = moving && !this.isCrouching && Boolean(this.keys['ShiftLeft'] || this.keys['ShiftRight']);
    const speed = this.isCrouching ? 2.6 : sprinting ? 8.2 : 4.8;

    if (moving) {
      const fx = -Math.sin(this.camYaw);
      const fz = -Math.cos(this.camYaw);
      const rx = Math.cos(this.camYaw);
      const rz = -Math.sin(this.camYaw);

      _vec3A.set(fx * inF + rx * inR, 0, fz * inF + rz * inR).normalize();
      this.playerPos.x += _vec3A.x * speed * dt;
      this.playerPos.z += _vec3A.z * speed * dt;

      const targetYaw = Math.atan2(_vec3A.x, _vec3A.z);
      let diff = targetYaw - this.playerYaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.playerYaw += diff * (1 - Math.exp(-12 * dt));

      this.walkCycle += dt * (sprinting ? 13 : 8.5);
      this.stepTimer -= dt;
      if (this.stepTimer <= 0 && this.isGrounded) {
        this.stepTimer = sprinting ? 0.31 : 0.45;
        this.sound.playFootstep(sprinting);
      }
    } else {
      this.walkCycle = 0;
    }

    this.resolveCollisions(this.playerPos, 0.48);

    const groundY = this.getSurfaceHeight(this.playerPos.x, this.playerPos.z);
    if (this.isGrounded) {
      this.coyoteTimer = 0.12;
    } else {
      this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
    }
    this.jumpBufferedTimer = Math.max(0, this.jumpBufferedTimer - dt);

    if (this.jumpBufferedTimer > 0 && this.coyoteTimer > 0) {
      this.playerVelY = 6.8;
      this.isGrounded = false;
      this.coyoteTimer = 0;
      this.jumpBufferedTimer = 0;
      this.isCrouching = false;
    }

    this.playerVelY -= 18.5 * dt;
    this.playerPos.y += this.playerVelY * dt;
    if (this.playerPos.y <= groundY) {
      this.playerPos.y = groundY;
      this.playerVelY = 0;
      this.isGrounded = true;
    }

    this.elias.root.position.copy(this.playerPos);
    this.elias.root.rotation.y = this.playerYaw;

    const crouchDip = this.isCrouching ? 0.24 : 0;
    const stride = moving ? Math.sin(this.walkCycle) * (sprinting ? 0.65 : 0.42) : 0;
    this.elias.hips.position.y =
      0.88 - crouchDip + (moving ? Math.abs(Math.cos(this.walkCycle)) * 0.045 : Math.sin(this.elapsed * 2.2) * 0.012);
    this.elias.torso.rotation.x = this.isCrouching ? 0.28 : sprinting ? 0.14 : 0.03;
    this.elias.head.rotation.y = Math.sin(this.elapsed * 0.9) * (moving ? 0.04 : 0.09);
    this.elias.leftLeg.rotation.x = stride;
    this.elias.rightLeg.rotation.x = -stride;
    this.elias.leftArm.rotation.x = -stride * 0.85;
    this.elias.rightArm.rotation.x = stride * 0.85;
    this.elias.badgeGlow.emissiveIntensity = 1.3 + Math.sin(this.elapsed * 3.5) * 0.3;
  }

  private updateMorrow(dt: number): void {
    const lvl = this.currentLevel;
    if (!lvl) return;

    if (this.dogPetTimer > 0) this.dogPetTimer -= dt;
    if (this.dogInteractCooldown > 0) this.dogInteractCooldown -= dt;

    let targetSpeed = 0;
    if (this.dogInteractCooldown > 0) {
      _vec3B.copy(this.dogTargetPos);
      targetSpeed = 7.4;
    } else if (this.dogCommand === 'stay') {
      _vec3B.copy(this.dogPos);
      targetSpeed = 0;
    } else if (this.dogCommand === 'investigate') {
      const poi = this.findNearestInteractive(28, (e) => !e.completed);
      if (poi) {
        _vec3B.set(poi.position.x + 1.1, poi.position.y, poi.position.z + 1.1);
        targetSpeed = 6.0;
      } else {
        _vec3B.set(this.playerPos.x + 1.6, this.playerPos.y, this.playerPos.z + 1.2);
        targetSpeed = 4.8;
      }
    } else if (this.dogCommand === 'track') {
      const portalOrMain = this.findNearestInteractive(60, (e) => e.kind === 'portal' || e.kind === 'puzzle');
      if (portalOrMain) {
        _vec3A.subVectors(portalOrMain.position, this.playerPos).setY(0).normalize();
        _vec3B.copy(this.playerPos).addScaledVector(_vec3A, 5.5);
        targetSpeed = 6.2;
      } else {
        _vec3B.set(this.playerPos.x + 1.6, this.playerPos.y, this.playerPos.z + 1.2);
        targetSpeed = 5.0;
      }
    } else {
      const sideX = Math.cos(this.playerYaw) * 1.45 - Math.sin(this.playerYaw) * 1.1;
      const sideZ = -Math.sin(this.playerYaw) * 1.45 - Math.cos(this.playerYaw) * 1.1;
      _vec3B.set(this.playerPos.x + sideX, this.playerPos.y, this.playerPos.z + sideZ);
      const dToTarget = Math.hypot(_vec3B.x - this.dogPos.x, _vec3B.z - this.dogPos.z);
      targetSpeed = dToTarget > 9 ? 9.4 : dToTarget > 2.2 ? 5.6 : dToTarget > 0.65 ? 3.4 : 0;
    }

    const dx = _vec3B.x - this.dogPos.x;
    const dz = _vec3B.z - this.dogPos.z;
    const dist = Math.hypot(dx, dz);

    if (dist > 0.45 && targetSpeed > 0) {
      const step = Math.min(dist, targetSpeed * dt);
      this.dogPos.x += (dx / dist) * step;
      this.dogPos.z += (dz / dist) * step;
      this.resolveCollisions(this.dogPos, 0.35);

      const desiredYaw = Math.atan2(dx, dz);
      let diff = desiredYaw - this.dogYaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.dogYaw += diff * (1 - Math.exp(-10 * dt));

      this.dogWalkCycle += dt * (targetSpeed > 6 ? 16 : 11);
      this.dogIdlePose = 'stand';
      this.dogIdleTimer = 0;

      const swing = Math.sin(this.dogWalkCycle) * 0.54;
      this.morrow.body.position.y = 0.44 + Math.abs(Math.cos(this.dogWalkCycle)) * 0.045;
      this.morrow.body.rotation.x = 0;
      this.morrow.legFL.rotation.x = swing;
      this.morrow.legBR.rotation.x = swing;
      this.morrow.legFR.rotation.x = -swing;
      this.morrow.legBL.rotation.x = -swing;
      this.morrow.tail.rotation.y = Math.sin(this.elapsed * 9) * 0.38;
      this.morrow.earL.rotation.z = Math.sin(this.dogWalkCycle) * 0.08;
      this.morrow.earR.rotation.z = -Math.sin(this.dogWalkCycle) * 0.08;
      this.morrow.head.rotation.x = 0;
    } else {
      this.animateMorrowIdle(dt, false);
    }

    this.dogPos.y = this.getSurfaceHeight(this.dogPos.x, this.dogPos.z);
    this.morrow.root.position.copy(this.dogPos);
    this.morrow.root.rotation.y = this.dogYaw;

    const instab = CHAPTERS[this.progress.chapter].loopInstability;
    this.morrow.collarGlow.emissiveIntensity = 1.2 + Math.sin(this.elapsed * (3 + instab * 8)) * 0.5;
  }

  private animateMorrowIdle(dt: number, titleOnly: boolean): void {
    this.dogIdleTimer += dt;
    if (!titleOnly && this.dogCommand !== 'stay' && this.dogIdleTimer > 4.5) {
      const poses: DogIdlePose[] = ['stand', 'sit', 'sniff', 'alert'];
      this.dogIdlePose = poses[Math.floor(this.elapsed * 0.3) % poses.length];
      this.dogIdleTimer = 0;
    }

    const wagSpeed = this.dogPetTimer > 0 ? 16 : 6;
    this.morrow.tail.rotation.y = Math.sin(this.elapsed * wagSpeed) * (this.dogPetTimer > 0 ? 0.58 : 0.3);

    if (this.dogIdlePose === 'sit' || this.dogCommand === 'stay') {
      this.morrow.body.position.y = THREE.MathUtils.damp(this.morrow.body.position.y, 0.34, 6, dt);
      this.morrow.body.rotation.x = THREE.MathUtils.damp(this.morrow.body.rotation.x, -0.28, 6, dt);
      this.morrow.legFL.rotation.x = 0.25;
      this.morrow.legFR.rotation.x = 0.25;
      this.morrow.legBL.rotation.x = -0.8;
      this.morrow.legBR.rotation.x = -0.8;
      this.morrow.head.rotation.x = 0.22;
    } else if (this.dogIdlePose === 'sniff') {
      this.morrow.body.position.y = 0.43;
      this.morrow.body.rotation.x = 0.08;
      this.morrow.head.rotation.x = 0.45 + Math.sin(this.elapsed * 8) * 0.1;
      this.morrow.legFL.rotation.x = 0;
      this.morrow.legFR.rotation.x = 0;
      this.morrow.legBL.rotation.x = 0;
      this.morrow.legBR.rotation.x = 0;
    } else {
      this.morrow.body.position.y = THREE.MathUtils.damp(this.morrow.body.position.y, 0.44, 6, dt);
      this.morrow.body.rotation.x = THREE.MathUtils.damp(this.morrow.body.rotation.x, 0, 6, dt);
      this.morrow.head.rotation.x = Math.sin(this.elapsed * 1.5) * 0.05;
      this.morrow.head.rotation.z = Math.sin(this.elapsed * 0.9) * 0.09;
      this.morrow.legFL.rotation.x = 0;
      this.morrow.legFR.rotation.x = 0;
      this.morrow.legBL.rotation.x = 0;
      this.morrow.legBR.rotation.x = 0;
    }
  }

  private updateCamera(dt: number): void {
    if (this.isCutscene && this.cutscenePreset) {
      if (this.cutscenePreset === 'closeup_morrow') {
        _camGoal.set(this.dogPos.x + 1.6, this.dogPos.y + 1.1, this.dogPos.z + 2.0);
        _lookGoal.set(this.dogPos.x, this.dogPos.y + 0.55, this.dogPos.z);
      } else if (this.cutscenePreset === 'clock_tower') {
        _camGoal.set(4, 5, 6);
        _lookGoal.set(0, 11, -10);
      } else if (this.cutscenePreset === 'hourglass_core') {
        _camGoal.set(8, 5.5, 10);
        _lookGoal.set(0, 5.5, -6);
      } else if (this.cutscenePreset === 'wide_overlook') {
        _camGoal.set(this.playerPos.x + 7, this.playerPos.y + 5.5, this.playerPos.z + 9);
        _lookGoal.set(this.playerPos.x, this.playerPos.y + 1.4, this.playerPos.z - 4);
      } else {
        _camGoal.set(this.playerPos.x + 2.1, this.playerPos.y + 1.85, this.playerPos.z + 2.8);
        _lookGoal.set(this.playerPos.x, this.playerPos.y + 1.45, this.playerPos.z);
      }
      this.camPosSmooth.lerp(_camGoal, 1 - Math.exp(-5 * dt));
      this.camLookSmooth.lerp(_lookGoal, 1 - Math.exp(-6 * dt));
      this.camera.position.copy(this.camPosSmooth);
      this.camera.lookAt(this.camLookSmooth);
      return;
    }

    const shoulderOffset = 0.65;
    const horizDist = Math.cos(this.camPitch) * this.camDist;
    const vertDist = Math.sin(this.camPitch) * this.camDist + 1.55;

    const camX =
      this.playerPos.x + Math.sin(this.camYaw) * horizDist + Math.cos(this.camYaw) * shoulderOffset;
    const camZ =
      this.playerPos.z + Math.cos(this.camYaw) * horizDist - Math.sin(this.camYaw) * shoulderOffset;
    const groundAtCam = this.getSurfaceHeight(camX, camZ);
    const camY = Math.max(groundAtCam + 0.8, this.playerPos.y + vertDist);

    _camGoal.set(camX, camY, camZ);
    _lookGoal.set(
      this.playerPos.x + Math.cos(this.camYaw) * 0.35,
      this.playerPos.y + (this.isCrouching ? 1.15 : 1.5),
      this.playerPos.z - Math.sin(this.camYaw) * 0.35
    );

    const dampFactor = 1 - Math.exp(-10 * dt);
    this.camPosSmooth.lerp(_camGoal, dampFactor);
    this.camLookSmooth.lerp(_lookGoal, dampFactor);

    this.camera.position.copy(this.camPosSmooth);
    if (this.cameraShake > 0) {
      this.camera.position.x += (Math.random() - 0.5) * this.cameraShake * 0.35;
      this.camera.position.y += (Math.random() - 0.5) * this.cameraShake * 0.35;
    }
    this.camera.lookAt(this.camLookSmooth);
  }

  public dispose(): void {
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    this.renderer.domElement.removeEventListener('pointerdown', this.onPointerDown);
    this.renderer.domElement.removeEventListener('wheel', this.onWheel);
    this.clearInstinctBeacons();
    this.clearEchoLine();
    this.tex.dispose();
    this.sound.dispose();
    if (this.composer) this.composer.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
