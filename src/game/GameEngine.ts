import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { SoundEngine } from '../audio/SoundEngine';
import { CHAPTERS } from '../data/storyData';
import {
  AbilityCooldowns,
  AbilityId,
  BossHudState,
  BossId,
  GameSettings,
  HudSnapshot,
  LevelId,
  PlayerProgress,
  TimePhase,
  WeaponId,
} from '../types/game';
import {
  BossSpawnSpec,
  buildLevel,
  InteractiveEntity,
  LevelInstance,
  WalkablePlatform,
} from './levels';
import {
  AerenRig,
  BossRig,
  CorruptedMobRig,
  createAerenRig,
  createBossRig,
  createCorruptedMobRig,
  createLyraRig,
  LyraRig,
} from './models';
import { createProceduralTextures, ProceduralTextureSet } from './textures';

const _vec3A = new THREE.Vector3();
const _vec3B = new THREE.Vector3();
const _camGoal = new THREE.Vector3();
const _lookGoal = new THREE.Vector3();
const _dayZenith = new THREE.Color();
const _dayHorizon = new THREE.Color();
const _sunsetZenith = new THREE.Color(0x523978);
const _sunsetHorizon = new THREE.Color(0xff9b62);
const _nightZenith = new THREE.Color(0x0c1126);
const _nightHorizon = new THREE.Color(0x21294f);
const _collapseZenith = new THREE.Color(0x07050c);
const _collapseHorizon = new THREE.Color(0x63192b);

interface ActiveMob {
  id: string;
  kind: 'shadow_stalker' | 'shadow_tree' | 'hollow_wisp';
  rig: CorruptedMobRig;
  pos: THREE.Vector3;
  homePos: THREE.Vector3;
  patrolRadius: number;
  hp: number;
  maxHp: number;
  attackCd: number;
  hitFlash: number;
  dead: boolean;
  nightOnly: boolean;
}

interface ActiveProjectile {
  mesh: THREE.Mesh;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  life: number;
  damage: number;
  fromPlayer: boolean;
}

interface ActiveBoss {
  spec: BossSpawnSpec;
  rig: BossRig;
  pos: THREE.Vector3;
  hp: number;
  stagger: number;
  phase: 1 | 2;
  state: 'dormant' | 'chase' | 'windup' | 'recover' | 'staggered' | 'defeated';
  stateTimer: number;
  hitFlash: number;
  engaged: boolean;
}

export interface EngineCallbacks {
  onHudUpdate: (hud: HudSnapshot) => void;
  onInteract: (actionId: string, entity: InteractiveEntity) => void;
  onAbilityTriggered: (ability: AbilityId, hitCount: number) => void;
  onBossDefeated: (bossId: BossId) => void;
  onLoopCollapse: () => void;
}

function formatClock(minutesTotal: number): string {
  const m = Math.floor(minutesTotal) % 1440;
  const h24 = Math.floor(m / 60);
  const mins = m % 60;
  const ampm = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${String(h12).padStart(2, '0')}:${String(mins).padStart(2, '0')} ${ampm}`;
}

function getTimePhase(minutes: number): TimePhase {
  if (minutes >= 1427) return 'collapse';
  if (minutes >= 1170) return 'night';
  if (minutes >= 1005) return 'sunset';
  return 'day';
}

export class GameEngine {
  private container: HTMLElement;
  private callbacks: EngineCallbacks;
  public sound: SoundEngine;

  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private tex: ProceduralTextureSet;
  private isSoftwareGl: boolean;

  private keyLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private rimLight: THREE.DirectionalLight;
  private skyMat: THREE.ShaderMaterial;
  private skyMesh: THREE.Mesh;

  private aeren: AerenRig;
  private lyra: LyraRig;
  private currentLevel: LevelInstance | null = null;

  // Dynamic FX
  private pulseSphere: THREE.Mesh;
  private recallRingGroup: THREE.Group;
  private instinctBeacons: THREE.Mesh[] = [];
  private particlePoints: THREE.Points;
  private particlePositions: Float32Array;
  private pulseRadius = 0;
  private pulseTimer = 0;
  private recallTimer = 0;
  private instinctTimer = 0;
  private whiteoutFlash = 0;
  private cameraShake = 0;

  // Simulation
  private frameId = 0;
  private lastTime = performance.now();
  private elapsed = 0;
  private isPaused = true;
  private isTitleMode = true;
  private isCutscene = false;
  private cutscenePreset: string | null = null;

  // Day/Night/Loop Clock
  private cycleMinutes = 510;
  private loopCollapseTimer = 0;
  private bellTriggeredThisLoop = false;

  // Player Physics & Flight
  private keys: Record<string, boolean> = {};
  private playerPos = new THREE.Vector3(0, 0, 22);
  private lastSafePos = new THREE.Vector3(0, 0, 22);
  private playerVelY = 0;
  private playerYaw = Math.PI;
  private isGrounded = true;
  private isGliding = false;
  private isCrouching = false;
  private coyoteTimer = 0;
  private jumpBuffer = 0;
  private walkCycle = 0;
  private stepTimer = 0;
  private activeInteriorId: string | null = null;

  // Player Stats & Combat
  private hp = 100;
  private maxHp = 100;
  private stamina = 100;
  private maxStamina = 100;
  private comboStep = 0;
  private attackSwingTimer = 0;
  private attackCooldown = 0;
  private dodgeTimer = 0;
  private dodgeCooldown = 0;
  private dodgeDir = new THREE.Vector3();
  private invulnTimer = 0;
  private isBlocking = false;
  private parryWindowTimer = 0;

  // Lyra Companion
  private lyraPos = new THREE.Vector3(3, 0, 18);
  private lyraYaw = Math.PI;

  // Combat Entities
  private mobs: ActiveMob[] = [];
  private projectiles: ActiveProjectile[] = [];
  private activeBoss: ActiveBoss | null = null;

  // Camera
  private camYaw = Math.PI;
  private camPitch = 0.28;
  private camDist = 6.2;
  private isDraggingMouse = false;
  private dragDist = 0;
  private pointerDownTime = 0;
  private lastMouseX = 0;
  private lastMouseY = 0;
  private camPosSmooth = new THREE.Vector3(0, 4, 28);
  private camLookSmooth = new THREE.Vector3(0, 1.5, 22);

  // State
  private cooldowns: AbilityCooldowns = { spirit_sight: 0, time_recall: 0, wind_surge: 0, light_pulse: 0 };
  private progress: PlayerProgress;
  private settings: GameSettings;
  private toastMessage: string | null = null;
  private toastTimer = 0;
  private hudAccum = 0;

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
    this.renderer.toneMappingExposure = 0.9;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setSize(w, h);
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.environmentIntensity = 0.22;
    this.camera = new THREE.PerspectiveCamera(56, w / h, 0.1, 340);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    this.tex = createProceduralTextures(this.isSoftwareGl ? 1 : 4);

    // Dynamic Sky Dome Shader (Day -> Sunset -> Night -> 11:47 PM Fracture Cracks)
    this.skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        uZenith: { value: new THREE.Color(0x1f5ca8) },
        uHorizon: { value: new THREE.Color(0x6db0e3) },
        uCrack: { value: 0.0 },
        uTime: { value: 0.0 },
      },
      vertexShader: `
        varying vec3 vPos;
        void main() {
          vPos = position;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uZenith;
        uniform vec3 uHorizon;
        uniform float uCrack;
        uniform float uTime;
        varying vec3 vPos;
        void main() {
          vec3 n = normalize(vPos);
          float h = clamp(n.y * 1.15 + 0.15, 0.0, 1.0);
          vec3 col = mix(uHorizon, uZenith, pow(h, 0.72));
          if (uCrack > 0.01) {
            float bolt = abs(sin(n.x * 16.0 + n.z * 9.0 + uTime * 1.4) + sin(n.y * 22.0 - n.x * 8.0) * 0.5);
            float line = smoothstep(0.06, 0.0, bolt) * uCrack;
            col = mix(col, vec3(1.0, 0.35, 0.42), line);
          }
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    this.skyMesh = new THREE.Mesh(new THREE.SphereGeometry(250, 24, 14), this.skyMat);
    this.scene.add(this.skyMesh);

    // Crisp, balanced sunlit lighting with clear shadow contrast
    this.hemiLight = new THREE.HemisphereLight(0x8ec2eb, 0x2b3624, 0.48);
    this.keyLight = new THREE.DirectionalLight(0xfff0d4, 1.38);
    this.keyLight.castShadow = !this.isSoftwareGl;
    const shadowSize = this.isSoftwareGl ? 1024 : 2048;
    this.keyLight.shadow.mapSize.set(shadowSize, shadowSize);
    this.keyLight.shadow.camera.near = 2;
    this.keyLight.shadow.camera.far = 130;
    const d = 38;
    this.keyLight.shadow.camera.left = -d;
    this.keyLight.shadow.camera.right = d;
    this.keyLight.shadow.camera.top = d;
    this.keyLight.shadow.camera.bottom = -d;
    this.keyLight.shadow.bias = -0.0004;
    this.keyLight.shadow.normalBias = 0.025;

    this.rimLight = new THREE.DirectionalLight(0x689fd4, 0.28);
    this.rimLight.position.set(-28, 16, -24);
    this.scene.add(this.hemiLight, this.keyLight, this.keyLight.target, this.rimLight);

    // Character Rigs
    this.aeren = createAerenRig(this.tex);
    this.lyra = createLyraRig(this.tex);
    this.scene.add(this.aeren.root, this.lyra.root);

    // Ability FX Meshes
    this.pulseSphere = new THREE.Mesh(
      new THREE.SphereGeometry(1, 20, 14),
      new THREE.MeshBasicMaterial({ color: 0x6aeaff, transparent: true, opacity: 0.25, wireframe: true })
    );
    this.pulseSphere.visible = false;
    this.scene.add(this.pulseSphere);

    this.recallRingGroup = new THREE.Group();
    const rRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.5, 0.06, 8, 28),
      new THREE.MeshBasicMaterial({ color: 0xffd066, transparent: true, opacity: 0.85 })
    );
    rRing.rotation.x = Math.PI / 2;
    this.recallRingGroup.add(rRing);
    this.recallRingGroup.visible = false;
    this.scene.add(this.recallRingGroup);

    // Floating Elarion Dust & Falling Stars Particles
    const count = 160;
    this.particlePositions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      this.particlePositions[i * 3] = (Math.random() - 0.5) * 80;
      this.particlePositions[i * 3 + 1] = 1 + Math.random() * 24;
      this.particlePositions[i * 3 + 2] = (Math.random() - 0.5) * 80;
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(this.particlePositions, 3));
    this.particlePoints = new THREE.Points(
      pGeo,
      new THREE.PointsMaterial({ color: 0xe6c36c, size: 0.16, transparent: true, opacity: 0.45 })
    );
    this.scene.add(this.particlePoints);

    this.bindEvents();
    this.applySettings(initialSettings);
    this.loadLevel(initialProgress.levelId, true);
    this.startLoop();
  }

  private bindEvents(): void {
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('resize', this.handleResize);
    const dom = this.renderer.domElement;
    dom.addEventListener('pointerdown', this.handlePointerDown);
    window.addEventListener('pointermove', this.handlePointerMove);
    window.addEventListener('pointerup', this.handlePointerUp);
    dom.addEventListener('contextmenu', this.handleContextMenu);
    dom.addEventListener('wheel', this.handleWheel, { passive: true });
  }

  public dispose(): void {
    cancelAnimationFrame(this.frameId);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('resize', this.handleResize);
    const dom = this.renderer.domElement;
    dom.removeEventListener('pointerdown', this.handlePointerDown);
    window.removeEventListener('pointermove', this.handlePointerMove);
    window.removeEventListener('pointerup', this.handlePointerUp);
    dom.removeEventListener('contextmenu', this.handleContextMenu);
    dom.removeEventListener('wheel', this.handleWheel);
    this.clearLevelEntities();
    this.tex.dispose();
    this.renderer.dispose();
    this.sound.dispose();
    dom.remove();
  }

  private handleResize = (): void => {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private handleContextMenu = (e: MouseEvent): void => {
    e.preventDefault();
  };

  private handlePointerDown = (e: PointerEvent): void => {
    if (this.isPaused || this.isTitleMode || this.isCutscene) return;
    if (e.button === 2) {
      // Right click = Fire Sunbow!
      this.fireSunbow();
      return;
    }
    this.isDraggingMouse = true;
    this.dragDist = 0;
    this.pointerDownTime = performance.now();
    this.lastMouseX = e.clientX;
    this.lastMouseY = e.clientY;
    this.sound.init();
  };

  private handlePointerMove = (e: PointerEvent): void => {
    if (!this.isDraggingMouse || this.isPaused || this.isTitleMode) return;
    const dx = e.clientX - this.lastMouseX;
    const dy = e.clientY - this.lastMouseY;
    this.dragDist += Math.hypot(dx, dy);
    this.lastMouseX = e.clientX;
    this.lastMouseY = e.clientY;
    const sens = 0.005 * this.settings.cameraSensitivity;
    this.camYaw -= dx * sens;
    this.camPitch = THREE.MathUtils.clamp(
      this.camPitch + dy * sens * (this.settings.invertY ? -1 : 1),
      0.04,
      0.95
    );
  };

  private handlePointerUp = (e: PointerEvent): void => {
    if (this.isDraggingMouse && e.button === 0) {
      const dtMs = performance.now() - this.pointerDownTime;
      if (dtMs < 220 && this.dragDist < 8 && !this.isPaused && !this.isTitleMode && !this.isCutscene) {
        if (this.progress.activeWeapon === 'sunbow') {
          this.fireSunbow();
        } else {
          this.triggerLightAttack();
        }
      }
    }
    this.isDraggingMouse = false;
  };

  private handleWheel = (e: WheelEvent): void => {
    this.camDist = THREE.MathUtils.clamp(this.camDist + e.deltaY * 0.004, 3.2, 11.5);
  };

  private handleKeyDown = (e: KeyboardEvent): void => {
    const code = e.code;
    const firstPress = !this.keys[code];
    this.keys[code] = true;

    if (this.isPaused || this.isTitleMode || this.isCutscene) return;
    if (!firstPress) return;

    if (code === 'Space') {
      e.preventDefault();
      if (this.isGrounded || this.coyoteTimer > 0) {
        this.jumpBuffer = 0.16;
      } else if (!this.activeInteriorId) {
        // Double-tap / mid-air Space toggles Magical Cloak Glide!
        this.isGliding = !this.isGliding;
        if (this.isGliding) {
          this.sound.playCombatSfx('glide');
          if (this.playerVelY < -2) this.playerVelY = -1.5;
        }
      }
    } else if (code === 'KeyE') {
      this.tryInteract();
    } else if (code === 'KeyF') {
      this.triggerLightAttack();
    } else if (code === 'KeyG') {
      this.triggerHeavyAttack();
    } else if (code === 'KeyR') {
      this.fireSunbow();
    } else if (code === 'KeyC') {
      if (!this.isGliding) {
        this.isBlocking = true;
        this.parryWindowTimer = 0.32;
      }
    } else if (code === 'ShiftLeft' || code === 'ShiftRight') {
      this.triggerDodgeRoll();
    } else if (code === 'Digit1') {
      this.switchWeapon('dawnblade');
    } else if (code === 'Digit2') {
      this.switchWeapon('sunbow');
    } else if (code === 'Digit3') {
      this.switchWeapon('aegis');
    } else if (code === 'KeyT') {
      this.triggerAbility('spirit_sight');
    } else if (code === 'KeyV') {
      this.triggerAbility('time_recall');
    } else if (code === 'KeyB') {
      this.triggerAbility('wind_surge');
    } else if (code === 'KeyN') {
      this.triggerAbility('light_pulse');
    }
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    this.keys[e.code] = false;
    if (e.code === 'KeyC') {
      this.isBlocking = false;
    }
  };

  public syncProgress(progress: PlayerProgress): void {
    this.progress = progress;
    this.maxStamina = 100 + progress.abilityUpgrades.staminaMaxBonus;
    this.refreshWeaponMeshes();
    this.refreshInteractivesState();
  }

  public applySettings(settings: GameSettings): void {
    this.settings = settings;
    this.sound.applySettings(settings);
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : settings.graphicsQuality === 'high' ? Math.min(window.devicePixelRatio, 2) : 1
    );
  }

  public setTitleMode(title: boolean): void {
    this.isTitleMode = title;
    this.isPaused = title;
  }

  public setPaused(paused: boolean): void {
    this.isPaused = paused;
  }

  public setCutscene(active: boolean, preset: string | null = null): void {
    this.isCutscene = active;
    this.cutscenePreset = preset;
  }

  public getPlayerPosition(): [number, number, number] {
    return [this.playerPos.x, this.playerPos.y, this.playerPos.z];
  }

  public getPlayerYaw(): number {
    return this.playerYaw;
  }

  public showToast(msg: string, duration = 4.2): void {
    this.toastMessage = msg;
    this.toastTimer = duration;
  }

  public advanceTimeTo(minutes: number): void {
    this.cycleMinutes = minutes;
    this.bellTriggeredThisLoop = false;
  }

  public switchWeapon(w: WeaponId): void {
    if (!this.progress.unlockedWeapons.includes(w)) {
      this.showToast(`${w.toUpperCase()} not yet unlocked.`);
      return;
    }
    this.progress.activeWeapon = w;
    this.refreshWeaponMeshes();
    this.showToast(
      w === 'dawnblade' ? 'Equipped: Dawnblade' : w === 'sunbow' ? 'Equipped: Sunbow' : 'Equipped: Aegis Shield',
      2.2
    );
  }

  private refreshWeaponMeshes(): void {
    const w = this.progress.activeWeapon;
    this.aeren.dawnbladeMesh.visible = w === 'dawnblade' || w === 'aegis';
    this.aeren.sunbowMesh.visible = w === 'sunbow';
    this.aeren.aegisMesh.visible = w === 'aegis' || this.isBlocking;
  }

  public triggerWhiteout(): void {
    this.whiteoutFlash = 1.0;
    this.cameraShake = 0.6;
    this.sound.playBellToll();
  }

  private clearLevelEntities(): void {
    for (const m of this.mobs) this.scene.remove(m.rig.root);
    this.mobs = [];
    for (const p of this.projectiles) this.scene.remove(p.mesh);
    this.projectiles = [];
    if (this.activeBoss) {
      this.scene.remove(this.activeBoss.rig.root);
      this.activeBoss = null;
    }
    for (const b of this.instinctBeacons) this.scene.remove(b);
    this.instinctBeacons = [];
    if (this.currentLevel) {
      this.scene.remove(this.currentLevel.group);
      this.currentLevel = null;
    }
  }

  public loadLevel(levelId: LevelId, useProgressPos = false): void {
    this.clearLevelEntities();
    this.activeInteriorId = null;

    const lvl = buildLevel(levelId, this.tex);
    this.currentLevel = lvl;
    this.scene.add(lvl.group);

    this.scene.fog = new THREE.Fog(lvl.fogColorDay, 68, 230);
    this.cycleMinutes = CHAPTERS[lvl.chapter].startMinutes;
    this.bellTriggeredThisLoop = false;
    this.loopCollapseTimer = 0;

    if (useProgressPos && this.progress.levelId === levelId && this.progress.playerPos) {
      this.playerPos.set(...this.progress.playerPos);
      this.playerYaw = this.progress.playerYaw || lvl.spawnYaw;
    } else {
      this.playerPos.copy(lvl.spawnPos);
      this.playerYaw = lvl.spawnYaw;
    }
    this.lastSafePos.copy(this.playerPos);
    this.playerVelY = 0;
    this.isGrounded = true;
    this.isGliding = false;
    this.hp = this.maxHp;
    this.stamina = this.maxStamina;
    this.camYaw = this.playerYaw;
    this.lyraPos.copy(lvl.lyraAnchor);

    // Spawn field corrupted mobs
    for (const spec of lvl.mobSpawns) {
      const rig = createCorruptedMobRig(this.tex, spec.kind);
      rig.root.position.copy(spec.position);
      this.scene.add(rig.root);
      this.mobs.push({
        id: spec.id,
        kind: spec.kind,
        rig,
        pos: spec.position.clone(),
        homePos: spec.position.clone(),
        patrolRadius: spec.patrolRadius,
        hp: spec.maxHp,
        maxHp: spec.maxHp,
        attackCd: 1.5,
        hitFlash: 0,
        dead: false,
        nightOnly: Boolean(spec.nightOnly),
      });
    }

    // Spawn Boss Rig (if not yet defeated)
    const bs = lvl.bossSpec;
    if (!this.progress.defeatedBosses.includes(bs.id)) {
      const brig = createBossRig(bs.id, this.tex);
      brig.root.position.copy(bs.position);
      this.scene.add(brig.root);
      this.activeBoss = {
        spec: bs,
        rig: brig,
        pos: bs.position.clone(),
        hp: bs.maxHp,
        stagger: 0,
        phase: 1,
        state: 'dormant',
        stateTimer: 1.0,
        hitFlash: 0,
        engaged: false,
      };
    }

    this.sound.setLevelMood(levelId);

    this.camPosSmooth.set(this.playerPos.x, this.playerPos.y + 3.8, this.playerPos.z + 6.5);
    this.camLookSmooth.copy(this.playerPos);
    this.refreshWeaponMeshes();
    this.refreshInteractivesState();
  }

  public startBossEncounter(): void {
    if (!this.activeBoss || this.activeBoss.state === 'defeated') return;
    this.activeBoss.engaged = true;
    this.activeBoss.state = 'chase';
    this.activeBoss.stateTimer = 1.2;
    this.sound.setLevelMood('final_hour');
    this.showToast(`${this.activeBoss.spec.name} — ${this.activeBoss.spec.title}`);
  }

  public enterInterior(interiorId: string): void {
    if (!this.currentLevel) return;
    if (interiorId === 'outside') {
      if (this.activeInteriorId && this.currentLevel.interiors[this.activeInteriorId]) {
        const prev = this.currentLevel.interiors[this.activeInteriorId];
        this.playerPos.copy(prev.returnPos);
        this.playerYaw = prev.returnYaw;
      }
      this.activeInteriorId = null;
      this.isGliding = false;
      this.sound.playUiCue('click');
      return;
    }
    const zone = this.currentLevel.interiors[interiorId];
    if (!zone) return;
    this.activeInteriorId = interiorId;
    this.isGliding = false;
    this.playerPos.copy(zone.spawnPos);
    this.playerYaw = zone.spawnYaw;
    this.playerVelY = 0;
    this.sound.playUiCue('click');
  }

  private refreshInteractivesState(): void {
    if (!this.currentLevel) return;
    for (const ent of this.currentLevel.interactives) {
      if (ent.hiddenUntilPulse) ent.mesh.visible = Boolean(this.progress.flags[`pulse_${ent.id}`]);
      if (ent.hiddenUntilInstinct) ent.mesh.visible = this.instinctTimer > 0;
    }
  }

  private getSurfaceHeight(x: number, z: number): number {
    if (!this.currentLevel) return 0;
    let bestY = -999;
    for (const p of this.currentLevel.platforms) {
      if (p.active === false) continue;
      if (p.shape === 'circle') {
        const dx = x - p.cx;
        const dz = z - p.cz;
        if (dx * dx + dz * dz <= (p.radius ?? 10) ** 2) {
          if (p.y > bestY) bestY = p.y;
        }
      } else {
        const hw = (p.w ?? 6) * 0.5;
        const hd = (p.d ?? 6) * 0.5;
        if (x >= p.cx - hw && x <= p.cx + hw && z >= p.cz - hd && z <= p.cz + hd) {
          if (p.y > bestY) bestY = p.y;
        }
      }
    }
    return bestY;
  }

  // --- COMBAT & ABILITIES ---

  public triggerLightAttack(): void {
    if (this.attackCooldown > 0 || this.isPaused || this.isCutscene) return;
    this.isGliding = false;
    this.comboStep = (this.comboStep + 1) % 3;
    this.attackCooldown = 0.34;
    this.attackSwingTimer = 0.26;
    this.sound.playCombatSfx('swing');

    const dmg = 26 + this.comboStep * 8 + this.progress.abilityUpgrades.bladeDamageBonus;
    this.applyMeleeHit(3.6, dmg, 24);
  }

  public triggerHeavyAttack(): void {
    if (this.attackCooldown > 0 || this.stamina < 18 || this.isPaused || this.isCutscene) return;
    this.stamina -= 18;
    this.isGliding = false;
    this.attackCooldown = 0.62;
    this.attackSwingTimer = 0.42;
    this.sound.playCombatSfx('heavy');
    const dmg = 52 + this.progress.abilityUpgrades.bladeDamageBonus * 1.5;
    this.applyMeleeHit(4.4, dmg, 42);
  }

  public fireSunbow(): void {
    if (!this.progress.unlockedWeapons.includes('sunbow')) {
      this.showToast('Sunbow unlocks in Hollow Pines (Ch II).');
      return;
    }
    if (this.attackCooldown > 0 || this.isPaused || this.isCutscene) return;
    this.attackCooldown = 0.42;
    this.sound.playCombatSfx('bow');

    const dir = new THREE.Vector3(Math.sin(this.camYaw), 0.04, Math.cos(this.camYaw)).normalize();
    this.playerYaw = this.camYaw;

    const arrow = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.05, 0.95, 6),
      new THREE.MeshBasicMaterial({ color: 0xffe885 })
    );
    arrow.rotation.x = Math.PI / 2;
    arrow.rotation.z = -this.camYaw;
    const startPos = this.playerPos.clone().add(new THREE.Vector3(0, 1.3, 0)).addScaledVector(dir, 0.7);
    arrow.position.copy(startPos);
    this.scene.add(arrow);

    this.projectiles.push({
      mesh: arrow,
      pos: startPos,
      vel: dir.multiplyScalar(34),
      life: 1.6,
      damage: 24 + this.progress.abilityUpgrades.bowDamageBonus,
      fromPlayer: true,
    });
  }

  public triggerDodgeRoll(): void {
    if (this.dodgeCooldown > 0 || this.stamina < 16 || this.isPaused || this.isCutscene) return;
    this.stamina -= 16;
    this.dodgeCooldown = 0.72;
    this.dodgeTimer = 0.28;
    this.invulnTimer = 0.4;
    this.dodgeDir.set(Math.sin(this.playerYaw), 0, Math.cos(this.playerYaw)).normalize();
    this.sound.playCombatSfx('dodge');
  }

  private applyMeleeHit(range: number, damage: number, staggerGain: number): void {
    const fwdX = Math.sin(this.playerYaw);
    const fwdZ = Math.cos(this.playerYaw);

    // Hit corrupted mobs
    for (const mob of this.mobs) {
      if (mob.dead) continue;
      if (mob.pos.distanceTo(this.playerPos) <= range) {
        mob.hp -= damage;
        mob.hitFlash = 0.2;
        this.sound.playCombatSfx('hit');
        this.cameraShake = 0.14;
        if (mob.hp <= 0) {
          mob.dead = true;
          mob.rig.root.visible = false;
        }
      }
    }

    // Hit Boss weak points
    if (this.activeBoss && !this.activeBoss.spec.weakPoints.every((w) => w.destroyed)) {
      for (const wp of this.activeBoss.spec.weakPoints) {
        if (!wp.destroyed && wp.position.distanceTo(this.playerPos) <= range + 0.8) {
          this.destroyWeakPoint(wp);
        }
      }
    }

    // Hit Boss directly
    if (this.activeBoss && this.activeBoss.state !== 'defeated') {
      const dist = this.activeBoss.pos.distanceTo(this.playerPos);
      const toBossX = (this.activeBoss.pos.x - this.playerPos.x) / Math.max(0.1, dist);
      const toBossZ = (this.activeBoss.pos.z - this.playerPos.z) / Math.max(0.1, dist);
      if (dist <= range + 1.2 && fwdX * toBossX + fwdZ * toBossZ > -0.25) {
        this.damageBoss(damage, staggerGain);
      }
    }
  }

  private destroyWeakPoint(wp: { id: string; label: string; mesh: THREE.Mesh; destroyed: boolean }): void {
    wp.destroyed = true;
    wp.mesh.visible = false;
    this.sound.playCombatSfx('boss_hit');
    this.showToast(`Destroyed ${wp.label}!`);
    if (this.activeBoss) {
      this.damageBoss(35, 65);
    }
  }

  private damageBoss(damage: number, staggerGain: number): void {
    if (!this.activeBoss || this.activeBoss.state === 'defeated') return;
    if (!this.activeBoss.engaged) this.startBossEncounter();

    const mult = this.activeBoss.state === 'staggered' ? 1.65 : 1.0;
    this.activeBoss.hp = Math.max(0, this.activeBoss.hp - damage * mult);
    this.activeBoss.stagger += staggerGain;
    this.activeBoss.hitFlash = 0.18;
    this.cameraShake = 0.2;
    this.sound.playCombatSfx('boss_hit');

    if (this.activeBoss.phase === 1 && this.activeBoss.hp <= this.activeBoss.spec.maxHp * 0.55) {
      this.activeBoss.phase = 2;
      this.showToast(`${this.activeBoss.spec.name} enters Phase II!`);
    }

    if (this.activeBoss.stagger >= this.activeBoss.spec.maxStagger && this.activeBoss.state !== 'staggered') {
      this.activeBoss.stagger = 0;
      this.activeBoss.state = 'staggered';
      this.activeBoss.stateTimer = 2.8;
      this.showToast(`${this.activeBoss.spec.name} STAGGERED!`);
    }

    if (this.activeBoss.hp <= 0) {
      this.activeBoss.state = 'defeated';
      this.activeBoss.rig.root.visible = false;
      this.sound.playUiCue('quest');
      this.callbacks.onBossDefeated(this.activeBoss.spec.id);
    }
  }

  public triggerAbility(id: AbilityId): void {
    if (this.isPaused || this.isCutscene || !this.currentLevel) return;
    if (!this.progress.unlockedAbilities.includes(id)) {
      this.showToast(`Ability not yet unlocked.`);
      return;
    }
    if (this.cooldowns[id] > 0) return;

    this.sound.playAbility(id);
    let hits = 0;

    if (id === 'spirit_sight') {
      this.cooldowns.spirit_sight = 6.5;
      this.instinctTimer = 6.0;
      for (const b of this.instinctBeacons) this.scene.remove(b);
      this.instinctBeacons = [];
      for (const ent of this.currentLevel.interactives) {
        if (!ent.completed) {
          const beacon = new THREE.Mesh(
            new THREE.CylinderGeometry(0.14, 0.14, 14, 8),
            new THREE.MeshBasicMaterial({ color: 0xffe48a, transparent: true, opacity: 0.45 })
          );
          beacon.position.set(ent.position.x, ent.position.y + 7, ent.position.z);
          this.scene.add(beacon);
          this.instinctBeacons.push(beacon);
          hits++;
        }
      }
      this.showToast('Spirit Sight: Memories & Remnants illuminated.');
    } else if (id === 'time_recall') {
      this.cooldowns.time_recall = 4.5;
      this.recallTimer = 1.1;
      this.recallRingGroup.position.copy(this.playerPos).setY(this.playerPos.y + 0.15);
      this.recallRingGroup.visible = true;
      this.hp = Math.min(this.maxHp, this.hp + 24);

      const range = 7.5 + this.progress.abilityUpgrades.recallRangeBonus;
      for (const rec of this.currentLevel.recallables) {
        if (rec.collapsedPos.distanceTo(this.playerPos) <= range && !rec.isRestored) {
          rec.isRestored = true;
          rec.rewindProgress = 0.01;
          hits++;
          if (rec.id === 'recall_timetable') {
            this.tryInteractById('gl_timetable_recall');
          }
        }
      }
      this.showToast(hits > 0 ? 'Time Recall: Object rewound!' : 'Time Recall: Restored vitality.');
    } else if (id === 'wind_surge') {
      this.cooldowns.wind_surge = 5.0;
      this.playerVelY = 13.5;
      this.isGrounded = false;
      this.isGliding = true;
      this.stamina = Math.min(this.maxStamina, this.stamina + 35);
      this.sound.playCombatSfx('glide');
      this.showToast('Wind Surge! Cloak wings lifted into the sky.');
    } else if (id === 'light_pulse') {
      this.cooldowns.light_pulse = 4.5;
      this.pulseTimer = 1.4;
      this.pulseRadius = 0.5;
      this.pulseSphere.position.copy(this.playerPos).setY(this.playerPos.y + 1.0);
      this.pulseSphere.visible = true;

      for (const p of this.currentLevel.platforms) {
        if (p.id && !p.active) {
          p.active = true;
          hits++;
        }
      }
      for (const item of this.currentLevel.pulseRevealedMeshes) {
        item.mesh.visible = true;
        item.mesh.traverse((child) => {
          if ('material' in child) {
            const mat = (child as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined;
            if (mat && mat.transparent) {
              mat.opacity = 1;
              mat.transparent = false;
              mat.needsUpdate = true;
            }
          }
        });
        hits++;
      }
      for (const ent of this.currentLevel.interactives) {
        if (ent.hiddenUntilPulse && ent.position.distanceTo(this.playerPos) < 22) {
          ent.mesh.visible = true;
          this.progress.flags[`pulse_${ent.id}`] = true;
          hits++;
        }
      }
      if (this.activeBoss && this.activeBoss.pos.distanceTo(this.playerPos) < 12) {
        this.damageBoss(18, 35);
      }
      this.showToast('Light Pulse: Hidden bridges & echoes revealed!');
    }

    this.callbacks.onAbilityTriggered(id, hits);
  }

  private tryInteractById(id: string): void {
    const ent = this.currentLevel?.interactives.find((e) => e.id === id);
    if (ent) this.callbacks.onInteract(ent.actionId, ent);
  }

  public getNearestInteractive(): InteractiveEntity | null {
    if (!this.currentLevel) return null;
    let best: InteractiveEntity | null = null;
    let bestDist = Infinity;
    for (const ent of this.currentLevel.interactives) {
      if (ent.hiddenUntilPulse && !ent.mesh.visible) continue;
      if (ent.hiddenUntilInstinct && this.instinctTimer <= 0) continue;
      if (Math.abs(ent.position.y - this.playerPos.y) > 4.5) continue;
      const dist = Math.hypot(ent.position.x - this.playerPos.x, ent.position.z - this.playerPos.z);
      if (dist <= ent.radius && dist < bestDist) {
        best = ent;
        bestDist = dist;
      }
    }
    return best;
  }

  public tryInteract(): void {
    const ent = this.getNearestInteractive();
    if (!ent) return;
    if (ent.kind === 'door' && ent.targetInteriorId) {
      this.enterInterior(ent.targetInteriorId);
      return;
    }
    this.callbacks.onInteract(ent.actionId, ent);
  }

  // --- MAIN FRAME LOOP ---

  private startLoop(): void {
    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
      this.lastTime = now;
      this.elapsed += dt;

      if (!this.isPaused && !this.isTitleMode && !this.isCutscene) {
        this.updateClockAndAtmosphere(dt);
        this.updatePlayer(dt);
        this.updateProjectiles(dt);
        this.updateMobs(dt);
        this.updateBoss(dt);
        this.updateLyra(dt);
        this.updateAbilitiesAndFx(dt);
      } else {
        this.updateAtmosphereOnly();
      }

      if (this.currentLevel) {
        const isNight = this.cycleMinutes >= 1170;
        for (const hook of this.currentLevel.animatedHooks) {
          hook(this.elapsed, dt, isNight);
        }
      }

      this.updateCamera(dt);
      this.updateParticles(dt);

      this.renderer.render(this.scene, this.camera);

      this.hudAccum += dt;
      if (this.hudAccum >= 0.08) {
        this.hudAccum = 0;
        this.emitHudSnapshot();
      }

      if (this.isSoftwareGl) {
        setTimeout(() => {
          this.frameId = requestAnimationFrame(tick);
        }, 0);
      } else {
        this.frameId = requestAnimationFrame(tick);
      }
    };
    this.frameId = requestAnimationFrame(tick);
  }

  private updateClockAndAtmosphere(dt: number): void {
    // Pause time decay at 11:46 PM during active boss fights or Ch 8 finale
    const freezeForBoss = Boolean(this.activeBoss?.engaged && this.activeBoss.state !== 'defeated');
    if (this.cycleMinutes < 1427 && !(freezeForBoss && this.cycleMinutes >= 1426)) {
      this.cycleMinutes += dt * 3.0;
    }

    if (this.cycleMinutes >= 1427 && this.currentLevel?.levelId !== 'final_hour') {
      if (!this.bellTriggeredThisLoop) {
        this.bellTriggeredThisLoop = true;
        this.sound.playBellToll();
        this.cameraShake = 0.85;
        this.showToast('11:47 PM — The Bell Rings. The Hollow consumes Elarion...', 2.4);
      }
      this.loopCollapseTimer += dt;
      if (this.loopCollapseTimer >= 2.4) {
        this.loopCollapseTimer = 0;
        this.whiteoutFlash = 1.0;
        this.callbacks.onLoopCollapse();
      }
    }
    this.updateAtmosphereOnly();
  }

  private updateAtmosphereOnly(): void {
    if (!this.currentLevel) return;
    const lvl = this.currentLevel;
    const m = this.cycleMinutes;

    _dayZenith.setHex(lvl.skyZenithDay);
    _dayHorizon.setHex(lvl.skyHorizonDay);

    let crack = 0;
    if (m >= 1415) {
      const k = THREE.MathUtils.clamp((m - 1415) / 12, 0, 1);
      this.skyMat.uniforms.uZenith.value.lerpColors(_nightZenith, _collapseZenith, k);
      this.skyMat.uniforms.uHorizon.value.lerpColors(_nightHorizon, _collapseHorizon, k);
      crack = k;
      this.keyLight.intensity = THREE.MathUtils.lerp(0.62, 0.42, k);
      this.hemiLight.intensity = THREE.MathUtils.lerp(0.32, 0.22, k);
    } else if (m >= 1140) {
      const k = THREE.MathUtils.clamp((m - 1140) / 80, 0, 1);
      this.skyMat.uniforms.uZenith.value.lerpColors(_sunsetZenith, _nightZenith, k);
      this.skyMat.uniforms.uHorizon.value.lerpColors(_sunsetHorizon, _nightHorizon, k);
      this.keyLight.intensity = THREE.MathUtils.lerp(1.05, 0.62, k);
      this.hemiLight.intensity = THREE.MathUtils.lerp(0.4, 0.32, k);
    } else if (m >= 960) {
      const k = THREE.MathUtils.clamp((m - 960) / 150, 0, 1);
      this.skyMat.uniforms.uZenith.value.lerpColors(_dayZenith, _sunsetZenith, k);
      this.skyMat.uniforms.uHorizon.value.lerpColors(_dayHorizon, _sunsetHorizon, k);
      this.keyLight.intensity = THREE.MathUtils.lerp(1.38, 1.05, k);
      this.hemiLight.intensity = THREE.MathUtils.lerp(0.48, 0.4, k);
    } else {
      this.skyMat.uniforms.uZenith.value.copy(_dayZenith);
      this.skyMat.uniforms.uHorizon.value.copy(_dayHorizon);
      this.keyLight.intensity = 1.38;
      this.hemiLight.intensity = 0.48;
    }

    this.skyMat.uniforms.uCrack.value = crack;
    this.skyMat.uniforms.uTime.value = this.elapsed;

    if (this.scene.fog instanceof THREE.Fog) {
      this.scene.fog.color.copy(this.skyMat.uniforms.uHorizon.value).multiplyScalar(0.86);
    }
    this.keyLight.position.set(this.playerPos.x + 26, this.playerPos.y + 38, this.playerPos.z + 20);
    this.keyLight.target.position.copy(this.playerPos);
  }

  private updatePlayer(dt: number): void {
    if (!this.currentLevel) return;

    // Cooldowns & timers
    this.attackCooldown = Math.max(0, this.attackCooldown - dt);
    this.attackSwingTimer = Math.max(0, this.attackSwingTimer - dt);
    this.dodgeCooldown = Math.max(0, this.dodgeCooldown - dt);
    this.dodgeTimer = Math.max(0, this.dodgeTimer - dt);
    this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    this.parryWindowTimer = Math.max(0, this.parryWindowTimer - dt);
    this.jumpBuffer = Math.max(0, this.jumpBuffer - dt);
    this.coyoteTimer = this.isGrounded ? 0.14 : Math.max(0, this.coyoteTimer - dt);

    if (this.keys['KeyZ']) this.camYaw += 2.1 * dt;
    if (this.keys['KeyX']) this.camYaw -= 2.1 * dt;

    // Movement Input
    let moveF = 0;
    let moveR = 0;
    if (this.keys['KeyW'] || this.keys['ArrowUp']) moveF += 1;
    if (this.keys['KeyS'] || this.keys['ArrowDown']) moveF -= 1;
    if (this.keys['KeyD'] || this.keys['ArrowRight']) moveR += 1;
    if (this.keys['KeyA'] || this.keys['ArrowLeft']) moveR -= 1;

    _vec3A.set(Math.sin(this.camYaw), 0, Math.cos(this.camYaw));
    _vec3B.set(Math.cos(this.camYaw), 0, -Math.sin(this.camYaw));

    let moveX = _vec3A.x * moveF + _vec3B.x * moveR;
    let moveZ = _vec3A.z * moveF + _vec3B.z * moveR;
    const mag = Math.hypot(moveX, moveZ);
    if (mag > 0.01) {
      moveX /= mag;
      moveZ /= mag;
    }

    let speed = this.isGliding ? 13.0 : this.isBlocking ? 4.2 : 8.4;
    if (this.dodgeTimer > 0) {
      moveX = this.dodgeDir.x;
      moveZ = this.dodgeDir.z;
      speed = 16.5;
    }

    const nextX = this.playerPos.x + moveX * speed * dt;
    const nextZ = this.playerPos.z + moveZ * speed * dt;

    // Check colliders
    let blockedX = false;
    let blockedZ = false;
    for (const c of this.currentLevel.colliders) {
      if (this.playerPos.y > (c.maxY ?? 12)) continue;
      if (nextX >= c.minX - 0.45 && nextX <= c.maxX + 0.45 && this.playerPos.z >= c.minZ - 0.45 && this.playerPos.z <= c.maxZ + 0.45) {
        blockedX = true;
      }
      if (this.playerPos.x >= c.minX - 0.45 && this.playerPos.x <= c.maxX + 0.45 && nextZ >= c.minZ - 0.45 && nextZ <= c.maxZ + 0.45) {
        blockedZ = true;
      }
    }

    if (!blockedX) this.playerPos.x = nextX;
    if (!blockedZ) this.playerPos.z = nextZ;

    // Clamp inside interior walls if indoors
    if (this.activeInteriorId) {
      const zone = this.currentLevel.interiors[this.activeInteriorId];
      if (zone) {
        this.playerPos.x = THREE.MathUtils.clamp(this.playerPos.x, zone.minX, zone.maxX);
        this.playerPos.z = THREE.MathUtils.clamp(this.playerPos.z, zone.minZ, zone.maxZ);
      }
    }

    if (mag > 0.05 && this.dodgeTimer <= 0) {
      const targetYaw = Math.atan2(moveX, moveZ);
      let diff = targetYaw - this.playerYaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.playerYaw += diff * Math.min(1, dt * 11);
    }

    // Jump & Wind Updrafts & Gliding
    if (this.jumpBuffer > 0 && this.coyoteTimer > 0) {
      this.playerVelY = 9.2;
      this.isGrounded = false;
      this.coyoteTimer = 0;
      this.jumpBuffer = 0;
      this.sound.playFootstep();
    }

    let inUpdraft = false;
    if (!this.activeInteriorId) {
      for (const up of this.currentLevel.updrafts) {
        const dXZ = Math.hypot(this.playerPos.x - up.position.x, this.playerPos.z - up.position.z);
        if (dXZ <= up.radius && this.playerPos.y >= up.position.y - 2 && this.playerPos.y <= up.position.y + up.height) {
          inUpdraft = true;
          this.isGliding = true;
          this.isGrounded = false;
          this.playerVelY = Math.min(up.liftSpeed, this.playerVelY + 26 * dt);
          this.stamina = Math.min(this.maxStamina, this.stamina + 25 * dt);
        }
      }
    }

    if (!inUpdraft) {
      if (this.isGliding) {
        const diving = Boolean(this.keys['KeyC']);
        const targetFall = diving ? -11.5 : -2.3;
        this.playerVelY = THREE.MathUtils.lerp(this.playerVelY, targetFall, dt * 5);
        this.stamina = Math.max(0, this.stamina - dt * (diving ? 4 : 9));
        if (this.stamina <= 0.5) {
          this.isGliding = false;
        }
      } else {
        this.playerVelY -= 22.5 * dt;
        this.stamina = Math.min(this.maxStamina, this.stamina + dt * 24);
      }
    }

    this.playerPos.y += this.playerVelY * dt;
    const floorY = this.getSurfaceHeight(this.playerPos.x, this.playerPos.z);
    if (floorY > -500 && this.playerPos.y <= floorY && this.playerVelY <= 0) {
      this.playerPos.y = floorY;
      this.playerVelY = 0;
      this.isGrounded = true;
      this.isGliding = false;
      this.lastSafePos.copy(this.playerPos);
    } else if (floorY <= -500 || this.playerPos.y > floorY + 0.15) {
      this.isGrounded = false;
    }

    // Cloud Sea Rescue if falling off floating island!
    if (this.playerPos.y < -15 && !this.activeInteriorId) {
      this.playerPos.copy(this.lastSafePos).setY(this.lastSafePos.y + 1.2);
      this.playerVelY = 0;
      this.isGliding = false;
      this.stamina = this.maxStamina;
      this.showToast('Wind spirits carried you safely back from the clouds.');
    }

    // Trigger Boss Engagement if walking onto boss arena (for open arenas)
    if (
      this.activeBoss &&
      !this.activeBoss.engaged &&
      this.activeBoss.state === 'dormant' &&
      this.activeBoss.spec.id !== 'watcher' &&
      this.activeBoss.spec.id !== 'first_keeper'
    ) {
      if (this.playerPos.distanceTo(this.activeBoss.spec.arenaCenter) <= this.activeBoss.spec.arenaRadius * 0.78) {
        this.startBossEncounter();
      }
    }

    // Animate Aeren Rig + Magical Cloak Wings + Weapon Swing
    this.aeren.root.position.copy(this.playerPos);
    this.aeren.root.rotation.y = this.playerYaw;
    this.aeren.shadow.visible = this.isGrounded;

    const moving = mag > 0.05 && this.isGrounded;
    if (moving) {
      this.walkCycle += dt * 10;
      this.stepTimer -= dt;
      if (this.stepTimer <= 0) {
        this.stepTimer = 0.36;
        this.sound.playFootstep();
      }
    } else {
      this.walkCycle = 0;
    }

    const legSwing = moving ? Math.sin(this.walkCycle) * 0.65 : 0;
    this.aeren.leftLeg.rotation.x = legSwing;
    this.aeren.rightLeg.rotation.x = -legSwing;

    // Cloak Glide Wing Spread Animation!
    const glideSpread = this.isGliding ? 1.15 : 0.14;
    const glideFlap = this.isGliding ? Math.sin(this.elapsed * 7) * 0.14 : Math.sin(this.elapsed * 2.5) * 0.04;
    this.aeren.cloakLeftWing.rotation.z = THREE.MathUtils.lerp(
      this.aeren.cloakLeftWing.rotation.z,
      -glideSpread - glideFlap,
      dt * 9
    );
    this.aeren.cloakRightWing.rotation.z = THREE.MathUtils.lerp(
      this.aeren.cloakRightWing.rotation.z,
      glideSpread + glideFlap,
      dt * 9
    );
    this.aeren.cloakGroup.rotation.x = this.isGliding ? 0.62 : moving ? 0.25 : 0.06;

    // Combat swing & block pose
    if (this.attackSwingTimer > 0) {
      this.aeren.rightArm.rotation.x = -1.6 + Math.sin(this.attackSwingTimer * 18) * 1.1;
      this.aeren.slashArcMesh.visible = true;
      (this.aeren.slashArcMesh.material as THREE.MeshBasicMaterial).opacity = this.attackSwingTimer * 2.4;
    } else {
      this.aeren.rightArm.rotation.x = moving ? -legSwing * 0.7 : 0;
      this.aeren.slashArcMesh.visible = false;
    }
    this.aeren.leftArm.rotation.x = this.isBlocking ? -1.1 : moving ? legSwing * 0.7 : 0;
    this.aeren.aegisMesh.visible = this.isBlocking || this.progress.activeWeapon === 'aegis';
  }

  private updateProjectiles(dt: number): void {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.life -= dt;
      p.pos.addScaledVector(p.vel, dt);
      p.mesh.position.copy(p.pos);

      let remove = p.life <= 0;
      if (!remove && p.fromPlayer) {
        for (const mob of this.mobs) {
          if (!mob.dead && p.pos.distanceTo(mob.pos.clone().setY(mob.pos.y + 1.2)) < 1.35) {
            mob.hp -= p.damage;
            mob.hitFlash = 0.2;
            this.sound.playCombatSfx('hit');
            if (mob.hp <= 0) {
              mob.dead = true;
              mob.rig.root.visible = false;
            }
            remove = true;
            break;
          }
        }
        if (!remove && this.activeBoss && this.activeBoss.state !== 'defeated') {
          for (const wp of this.activeBoss.spec.weakPoints) {
            if (!wp.destroyed && p.pos.distanceTo(wp.position) < wp.radius + 0.5) {
              this.destroyWeakPoint(wp);
              remove = true;
              break;
            }
          }
          if (!remove && p.pos.distanceTo(this.activeBoss.pos.clone().setY(this.activeBoss.pos.y + 1.8)) < 1.85) {
            this.damageBoss(p.damage, 16);
            remove = true;
          }
        }
      } else if (!remove && !p.fromPlayer) {
        if (p.pos.distanceTo(this.playerPos.clone().setY(this.playerPos.y + 1.0)) < 1.15) {
          this.damagePlayer(p.damage, p.pos);
          remove = true;
        }
      }

      if (remove) {
        this.scene.remove(p.mesh);
        this.projectiles.splice(i, 1);
      }
    }
  }

  private damagePlayer(amount: number, sourcePos?: THREE.Vector3): void {
    if (this.invulnTimer > 0) return;

    // Timed Parry check!
    if (this.isBlocking && this.parryWindowTimer > 0) {
      this.sound.playCombatSfx('parry');
      this.cameraShake = 0.25;
      this.showToast('PARRY! Counter-opening created!');
      if (this.activeBoss && sourcePos && sourcePos.distanceTo(this.activeBoss.pos) < 5) {
        this.damageBoss(16, 48);
      }
      this.invulnTimer = 0.35;
      return;
    }

    const mult = this.isBlocking ? 0.25 : 1.0;
    this.hp = Math.max(0, this.hp - amount * mult);
    this.invulnTimer = 0.55;
    this.cameraShake = 0.22;
    this.sound.playCombatSfx('hit');

    if (this.hp <= 0) {
      this.hp = this.maxHp;
      this.playerPos.copy(this.lastSafePos);
      this.showToast('The light restored Aeren at the sanctuary edge.');
    }
  }

  private updateMobs(dt: number): void {
    const isNight = this.cycleMinutes >= 1005;
    for (const mob of this.mobs) {
      if (mob.dead) continue;
      if (mob.nightOnly && !isNight) {
        mob.rig.root.visible = false;
        continue;
      }
      mob.rig.root.visible = true;
      mob.attackCd = Math.max(0, mob.attackCd - dt);

      const dist = mob.pos.distanceTo(this.playerPos);
      if (dist < 14 && dist > 1.8) {
        _vec3A.subVectors(this.playerPos, mob.pos).setY(0).normalize();
        mob.pos.addScaledVector(_vec3A, (mob.kind === 'shadow_tree' ? 2.6 : 4.1) * dt);
        mob.rig.root.rotation.y = Math.atan2(_vec3A.x, _vec3A.z);
      } else if (dist <= 2.1 && mob.attackCd <= 0) {
        mob.attackCd = 1.6;
        this.damagePlayer(12, mob.pos);
      }
      mob.rig.root.position.copy(mob.pos);
      mob.rig.armL.rotation.x = Math.sin(this.elapsed * 4) * 0.35;
      mob.rig.armR.rotation.x = -Math.sin(this.elapsed * 4) * 0.35;
    }
  }

  private updateBoss(dt: number): void {
    const b = this.activeBoss;
    if (!b || b.state === 'defeated') return;

    b.rig.auraRing.rotation.z += dt * (b.phase === 2 ? 2.8 : 1.2);
    b.rig.coreMesh.rotation.y += dt * 1.8;

    if (b.state === 'dormant') return;

    b.stateTimer -= dt;
    const dist = b.pos.distanceTo(this.playerPos);
    const toPlayer = _vec3A.subVectors(this.playerPos, b.pos).setY(0);
    if (toPlayer.lengthSq() > 0.01) {
      toPlayer.normalize();
      b.rig.root.rotation.y = Math.atan2(toPlayer.x, toPlayer.z);
    }

    const teleMat = b.rig.telegraphRing.material as THREE.MeshBasicMaterial;
    if (b.state === 'staggered') {
      teleMat.opacity = 0;
      b.rig.body.position.y = Math.sin(this.elapsed * 10) * 0.08 - 0.2;
      if (b.stateTimer <= 0) {
        b.rig.body.position.y = 0;
        b.state = 'chase';
        b.stateTimer = 1.4;
      }
    } else if (b.state === 'chase') {
      teleMat.opacity = 0;
      const spd = b.phase === 2 ? 5.6 : 4.2;
      if (dist > 3.0) {
        b.pos.addScaledVector(toPlayer, spd * dt);
      }
      if (dist < 4.4 || b.stateTimer <= 0) {
        b.state = 'windup';
        b.stateTimer = b.phase === 2 ? 0.72 : 0.92;
      }
    } else if (b.state === 'windup') {
      teleMat.opacity = 0.65;
      b.rig.telegraphRing.scale.setScalar(1.3 - b.stateTimer * 0.45);
      b.rig.armR.rotation.x = -1.7;
      if (b.stateTimer <= 0) {
        teleMat.opacity = 0;
        b.rig.armR.rotation.x = 0.6;
        if (dist <= 4.8 && Math.abs(this.playerPos.y - b.pos.y) < 3.0) {
          this.damagePlayer(b.phase === 2 ? 24 : 18, b.pos);
        } else if (b.phase === 2 || b.spec.id === 'starless_sentinel' || b.spec.id === 'first_keeper') {
          // Ranged boss orb bolt!
          const orb = new THREE.Mesh(
            new THREE.SphereGeometry(0.28, 8, 8),
            new THREE.MeshBasicMaterial({ color: 0xff5a6e })
          );
          const origin = b.pos.clone().setY(b.pos.y + 1.8);
          orb.position.copy(origin);
          this.scene.add(orb);
          const dir = this.playerPos.clone().setY(this.playerPos.y + 1.0).sub(origin).normalize();
          this.projectiles.push({ mesh: orb, pos: origin, vel: dir.multiplyScalar(18), life: 2.0, damage: 16, fromPlayer: false });
        }
        b.state = 'recover';
        b.stateTimer = 0.95;
      }
    } else if (b.state === 'recover') {
      b.rig.armR.rotation.x = THREE.MathUtils.lerp(b.rig.armR.rotation.x, 0, dt * 6);
      if (b.stateTimer <= 0) {
        b.state = 'chase';
        b.stateTimer = 1.6;
      }
    }
    b.rig.root.position.copy(b.pos);
  }

  private updateLyra(dt: number): void {
    const goalX = this.playerPos.x - Math.sin(this.playerYaw + 1.1) * 2.2;
    const goalZ = this.playerPos.z - Math.cos(this.playerYaw + 1.1) * 2.2;
    const goalY = this.playerPos.y + (this.isGliding ? 0.45 : Math.sin(this.elapsed * 2.2) * 0.14);

    this.lyraPos.x = THREE.MathUtils.lerp(this.lyraPos.x, goalX, dt * 3.2);
    this.lyraPos.z = THREE.MathUtils.lerp(this.lyraPos.z, goalZ, dt * 3.2);
    this.lyraPos.y = THREE.MathUtils.lerp(this.lyraPos.y, goalY, dt * 4.5);

    const dx = this.playerPos.x - this.lyraPos.x;
    const dz = this.playerPos.z - this.lyraPos.z;
    if (dx * dx + dz * dz > 0.2) {
      this.lyraYaw = Math.atan2(dx, dz);
    }
    this.lyra.root.position.copy(this.lyraPos);
    this.lyra.root.rotation.y = this.lyraYaw;
  }

  private updateAbilitiesAndFx(dt: number): void {
    (Object.keys(this.cooldowns) as AbilityId[]).forEach((k) => {
      this.cooldowns[k] = Math.max(0, this.cooldowns[k] - dt);
    });

    if (this.pulseTimer > 0) {
      this.pulseTimer -= dt;
      this.pulseRadius += dt * 16;
      this.pulseSphere.scale.setScalar(this.pulseRadius);
      (this.pulseSphere.material as THREE.MeshBasicMaterial).opacity = Math.max(0, this.pulseTimer * 0.22);
      if (this.pulseTimer <= 0) this.pulseSphere.visible = false;
    }

    if (this.recallTimer > 0) {
      this.recallTimer -= dt;
      this.recallRingGroup.rotation.y -= dt * 4.5;
      if (this.recallTimer <= 0) this.recallRingGroup.visible = false;
    }

    if (this.instinctTimer > 0) {
      this.instinctTimer -= dt;
      if (this.instinctTimer <= 0) {
        for (const b of this.instinctBeacons) this.scene.remove(b);
        this.instinctBeacons = [];
      }
    }

    if (this.currentLevel) {
      for (const rec of this.currentLevel.recallables) {
        if (rec.isRestored && rec.rewindProgress < 1) {
          rec.rewindProgress = Math.min(1, rec.rewindProgress + dt * 1.4);
          rec.mesh.position.lerpVectors(rec.collapsedPos, rec.restoredPos, rec.rewindProgress);
          rec.mesh.rotation.x = THREE.MathUtils.lerp(rec.collapsedRot.x, rec.restoredRot.x, rec.rewindProgress);
          rec.mesh.rotation.z = THREE.MathUtils.lerp(rec.collapsedRot.z, rec.restoredRot.z, rec.rewindProgress);
        }
      }
    }

    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) this.toastMessage = null;
    }
    this.whiteoutFlash = Math.max(0, this.whiteoutFlash - dt * 0.8);
    this.cameraShake = Math.max(0, this.cameraShake - dt * 1.6);
  }

  private updateCamera(dt: number): void {
    if (this.isTitleMode) {
      const angle = this.elapsed * 0.14;
      this.camera.position.set(Math.sin(angle) * 26, 12, Math.cos(angle) * 26 + 4);
      this.camera.lookAt(0, 2, -6);
      return;
    }

    if (this.isCutscene && this.cutscenePreset) {
      if (this.cutscenePreset === 'closeup_lyra') {
        _camGoal.copy(this.lyraPos).add(new THREE.Vector3(1.4, 1.8, 2.2));
        _lookGoal.copy(this.lyraPos).setY(this.lyraPos.y + 1.3);
      } else if (this.cutscenePreset === 'heart_of_dawn') {
        _camGoal.set(0, 9, 4);
        _lookGoal.set(0, 6.5, -18);
      } else if (this.cutscenePreset === 'wide_overlook') {
        _camGoal.copy(this.playerPos).add(new THREE.Vector3(6, 5.5, 9));
        _lookGoal.copy(this.playerPos).add(new THREE.Vector3(0, 1.4, -8));
      } else {
        _camGoal.copy(this.playerPos).add(new THREE.Vector3(1.8, 2.0, 2.8));
        _lookGoal.copy(this.playerPos).setY(this.playerPos.y + 1.35);
      }
      this.camPosSmooth.lerp(_camGoal, dt * 4.5);
      this.camLookSmooth.lerp(_lookGoal, dt * 5.0);
      this.camera.position.copy(this.camPosSmooth);
      this.camera.lookAt(this.camLookSmooth);
      return;
    }

    const dist = this.activeInteriorId ? Math.min(4.6, this.camDist) : this.isGliding ? this.camDist + 1.5 : this.camDist;
    const horiz = Math.cos(this.camPitch) * dist;
    const vert = Math.sin(this.camPitch) * dist + 1.8;

    _camGoal.set(
      this.playerPos.x - Math.sin(this.camYaw) * horiz,
      this.playerPos.y + vert,
      this.playerPos.z - Math.cos(this.camYaw) * horiz
    );
    _lookGoal.set(
      this.playerPos.x + Math.sin(this.camYaw) * 2.0,
      this.playerPos.y + 1.55,
      this.playerPos.z + Math.cos(this.camYaw) * 2.0
    );

    this.camPosSmooth.lerp(_camGoal, 1 - Math.exp(-12 * dt));
    this.camLookSmooth.lerp(_lookGoal, 1 - Math.exp(-14 * dt));

    this.camera.position.copy(this.camPosSmooth);
    if (this.cameraShake > 0) {
      this.camera.position.x += (Math.random() - 0.5) * this.cameraShake * 0.5;
      this.camera.position.y += (Math.random() - 0.5) * this.cameraShake * 0.5;
    }
    this.camera.lookAt(this.camLookSmooth);
  }

  private updateParticles(dt: number): void {
    const isFallingStars = this.cycleMinutes >= 1170 || this.currentLevel?.levelId === 'summit' || this.currentLevel?.levelId === 'final_hour';
    for (let i = 0; i < this.particlePositions.length; i += 3) {
      this.particlePositions[i + 1] += (isFallingStars ? -2.2 : 0.45) * dt;
      if (this.particlePositions[i + 1] < 0) this.particlePositions[i + 1] = 24;
      if (this.particlePositions[i + 1] > 26) this.particlePositions[i + 1] = 1;
    }
    this.particlePoints.geometry.attributes.position.needsUpdate = true;
  }

  private emitHudSnapshot(): void {
    const ch = this.currentLevel?.chapter ?? 1;
    const meta = CHAPTERS[ch];
    const nearest = this.getNearestInteractive();
    const interior = this.activeInteriorId && this.currentLevel?.interiors[this.activeInteriorId]
      ? this.currentLevel.interiors[this.activeInteriorId].name
      : null;

    let bossHud: BossHudState | null = null;
    if (this.activeBoss && this.activeBoss.engaged && this.activeBoss.state !== 'defeated') {
      const remWeak = this.activeBoss.spec.weakPoints.filter((w) => !w.destroyed).length;
      bossHud = {
        id: this.activeBoss.spec.id,
        name: this.activeBoss.spec.name,
        title: this.activeBoss.spec.title,
        hp: Math.ceil(this.activeBoss.hp),
        maxHp: this.activeBoss.spec.maxHp,
        stagger: Math.ceil(this.activeBoss.stagger),
        maxStagger: this.activeBoss.spec.maxStagger,
        phase: this.activeBoss.phase,
        hint:
          remWeak > 0
            ? `Destroy ${remWeak} glowing weak-point crystal${remWeak > 1 ? 's' : ''} (Dawnblade / Sunbow)`
            : this.activeBoss.state === 'staggered'
              ? 'BOSS STAGGERED — Strike now!'
              : 'Attack (F), Fire Bow (R), or Timed Parry (C)',
      };
    }

    this.callbacks.onHudUpdate({
      regionName: meta.regionName,
      chapterTitle: meta.title,
      interiorName: interior,
      cycleClock: formatClock(this.cycleMinutes),
      cycleMinutes: this.cycleMinutes,
      timePhase: getTimePhase(this.cycleMinutes),
      loopCount: this.progress.loopCount,
      hp: Math.ceil(this.hp),
      maxHp: this.maxHp,
      stamina: Math.ceil(this.stamina),
      maxStamina: this.maxStamina,
      isGliding: this.isGliding,
      isBlocking: this.isBlocking,
      isCrouching: this.isCrouching,
      activeWeapon: this.progress.activeWeapon,
      activePrompt: nearest
        ? { id: nearest.id, label: nearest.label, sublabel: nearest.sublabel, kind: nearest.kind }
        : null,
      cooldowns: { ...this.cooldowns },
      activeAbility: null,
      boss: bossHud,
      toastMessage: this.toastMessage,
    });
  }
}
