import * as THREE from 'three';
import { AbilityId, BossId, ChapterId, LevelId } from '../types/game';
import {
  createBroadleafTree,
  createClockTowerGroup,
  createFloatingIsland,
  createFreightCarGroup,
  createHeartOfDawnGroup,
  createHourglassCoreGroup,
  createHouseGroup,
  createLanternPost,
  createNpcRig,
  createObservatoryGroup,
  createPineTree,
  createRuneMonolith,
  createSanctuarySpire,
  createStylisedRock,
  createTempleColonnade,
  createWaterfallMesh,
  createWildflowerCluster,
  createWindUpdraftColumn,
} from './models';
import { ProceduralTextureSet } from './textures';

export interface ColliderBox {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  maxY?: number;
}

export interface WalkablePlatform {
  shape: 'circle' | 'box';
  cx: number;
  cz: number;
  radius?: number;
  w?: number;
  d?: number;
  y: number;
  active?: boolean;
  id?: string;
}

export interface WindUpdraft {
  id: string;
  position: THREE.Vector3;
  radius: number;
  height: number;
  liftSpeed: number;
  mesh: THREE.Group;
}

export interface InteractiveEntity {
  id: string;
  label: string;
  sublabel?: string;
  kind: 'npc' | 'remnant' | 'door' | 'object' | 'puzzle' | 'collectible' | 'portal' | 'shrine';
  position: THREE.Vector3;
  radius: number;
  mesh: THREE.Object3D;
  requiresAbility?: AbilityId;
  hiddenUntilPulse?: boolean;
  hiddenUntilInstinct?: boolean;
  actionId: string;
  targetInteriorId?: string;
  completed?: boolean;
}

export interface RecallableObject {
  id: string;
  mesh: THREE.Object3D;
  collapsedPos: THREE.Vector3;
  collapsedRot: THREE.Euler;
  restoredPos: THREE.Vector3;
  restoredRot: THREE.Euler;
  isRestored: boolean;
  rewindProgress: number;
  platformId?: string;
}

export interface MobSpawnSpec {
  id: string;
  kind: 'shadow_stalker' | 'shadow_tree' | 'hollow_wisp';
  position: THREE.Vector3;
  patrolRadius: number;
  maxHp: number;
  nightOnly?: boolean;
}

export interface ArenaWeakPointSpec {
  id: string;
  label: string;
  position: THREE.Vector3;
  radius: number;
  mesh: THREE.Mesh;
  destroyed: boolean;
}

export interface BossSpawnSpec {
  id: BossId;
  name: string;
  title: string;
  position: THREE.Vector3;
  arenaCenter: THREE.Vector3;
  arenaRadius: number;
  maxHp: number;
  maxStagger: number;
  weakPoints: ArenaWeakPointSpec[];
}

export interface InteriorZone {
  id: string;
  name: string;
  spawnPos: THREE.Vector3;
  spawnYaw: number;
  returnPos: THREE.Vector3;
  returnYaw: number;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  floorY: number;
}

export interface LevelInstance {
  levelId: LevelId;
  chapter: ChapterId;
  group: THREE.Group;
  spawnPos: THREE.Vector3;
  spawnYaw: number;
  lyraAnchor: THREE.Vector3;
  skyZenithDay: number;
  skyHorizonDay: number;
  fogColorDay: number;
  fogDensity: number;
  platforms: WalkablePlatform[];
  updrafts: WindUpdraft[];
  colliders: ColliderBox[];
  interactives: InteractiveEntity[];
  recallables: RecallableObject[];
  echoNodes: Array<{ position: THREE.Vector3; mesh: THREE.Object3D }>;
  pulseRevealedMeshes: Array<{ platformId?: string; mesh: THREE.Object3D }>;
  mobSpawns: MobSpawnSpec[];
  bossSpec: BossSpawnSpec;
  interiors: Record<string, InteriorZone>;
  waterMesh?: THREE.Mesh;
  cloudSeaMesh?: THREE.Mesh;
  animatedHooks: Array<(elapsed: number, dt: number, isNight: boolean) => void>;
}

function addBoxCollider(colliders: ColliderBox[], cx: number, cz: number, w: number, d: number, maxY = 12): void {
  colliders.push({
    minX: cx - w / 2,
    maxX: cx + w / 2,
    minZ: cz - d / 2,
    maxZ: cz + d / 2,
    maxY,
  });
}

function addCloudSeaAndBirds(
  group: THREE.Group,
  tex: ProceduralTextureSet,
  hooks: Array<(t: number, dt: number, isNight: boolean) => void>,
  tint = 0xffffff
): THREE.Mesh {
  const cloudTint = tint === 0xffffff ? 0xb8cde0 : tint;
  // Endless sea of clouds well below the floating islands so it frames rather than washes out terrain
  const seaMat = new THREE.MeshBasicMaterial({
    map: tex.cloudSea,
    color: cloudTint,
    transparent: true,
    opacity: 0.82,
  });
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(560, 560), seaMat);
  sea.rotation.x = -Math.PI / 2;
  sea.position.y = -34;
  group.add(sea);

  // Volumetric puffy cloud banks pushed out to the far horizon
  const cloudMat = new THREE.MeshStandardMaterial({
    color: tint === 0xffffff ? 0xc2d5e8 : tint,
    roughness: 0.92,
    metalness: 0.0,
  });
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2;
    const dist = 96 + (i % 4) * 24;
    const cluster = new THREE.Group();
    cluster.position.set(Math.cos(a) * dist, -24 + (i % 3) * 4, Math.sin(a) * dist);
    for (let k = 0; k < 3; k++) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(7.5 + k * 2.2, 10, 8), cloudMat);
      puff.scale.set(1.5, 0.56, 1.15);
      puff.position.set((k - 1) * 5.2, k % 2, (k - 1) * 2.1);
      cluster.add(puff);
    }
    group.add(cluster);
    hooks.push((t) => {
      cluster.position.y += Math.sin(t * 0.4 + i) * 0.004;
    });
  }

  // Distant floating spire islands (echoing reference image 2)
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.4;
    const d = 104 + (i % 2) * 24;
    const distant = createFloatingIsland(tex, { radius: 9 + (i % 3) * 3, depth: 20, surface: 'grass' });
    distant.position.set(Math.cos(a) * d, -4 + (i % 3) * 6, Math.sin(a) * d);
    const spire = createSanctuarySpire(tex, 0.78);
    distant.add(spire);
    group.add(distant);
  }

  // Soaring sky birds
  const birdMat = new THREE.MeshBasicMaterial({ color: 0xeaf2fa, side: THREE.DoubleSide });
  for (let i = 0; i < 8; i++) {
    const bird = new THREE.Group();
    const wingL = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.03, 0.22), birdMat);
    wingL.position.x = -0.3;
    const wingR = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.03, 0.22), birdMat);
    wingR.position.x = 0.3;
    bird.add(wingL, wingR);
    group.add(bird);
    const baseAngle = i * 0.8;
    const radius = 20 + (i % 4) * 9;
    const alt = 14 + (i % 3) * 4;
    hooks.push((t) => {
      const ang = baseAngle + t * (0.22 + (i % 3) * 0.04);
      bird.position.set(Math.cos(ang) * radius, alt + Math.sin(t * 1.4 + i) * 1.2, Math.sin(ang) * radius);
      bird.rotation.y = -ang;
      const flap = Math.sin(t * 7 + i * 2) * 0.45;
      wingL.rotation.z = flap;
      wingR.rotation.z = -flap;
    });
  }
  return sea;
}

function makePortalGate(label: string, color = 0x3eb8e0): THREE.Group {
  const g = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0x3b4454,
    roughness: 0.72,
    metalness: 0.2,
  });
  const runeMat = new THREE.MeshStandardMaterial({
    color,
    emissive: color,
    emissiveIntensity: 0.38,
    roughness: 0.3,
    metalness: 0.45,
  });
  const arch = new THREE.Mesh(new THREE.TorusGeometry(2.05, 0.24, 10, 24, Math.PI), stoneMat);
  arch.position.y = 2.1;
  const trim = new THREE.Mesh(new THREE.TorusGeometry(1.85, 0.08, 8, 24, Math.PI), runeMat);
  trim.position.y = 2.1;
  const pillarL = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.32, 2.2, 10), stoneMat);
  pillarL.position.set(-2.05, 1.1, 0);
  const pillarR = pillarL.clone();
  pillarR.position.x = 2.05;
  const veil = new THREE.Mesh(
    new THREE.CircleGeometry(1.82, 20),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.22, side: THREE.DoubleSide })
  );
  veil.position.y = 2.1;
  g.name = label;
  g.add(arch, trim, pillarL, pillarR, veil);
  return g;
}

function makeDoorMarker(color = 0xc99442): THREE.Group {
  const g = new THREE.Group();
  const frame = new THREE.Mesh(
    new THREE.BoxGeometry(1.65, 2.5, 0.26),
    new THREE.MeshStandardMaterial({ color: 0x3b2618, roughness: 0.75 })
  );
  frame.position.y = 1.25;
  const glow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.25, 2.15),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.36, side: THREE.DoubleSide })
  );
  glow.position.set(0, 1.25, 0.14);
  g.add(frame, glow);
  return g;
}

function makeGlowingOrb(color = 0x3eb8e0, size = 0.32): THREE.Group {
  const g = new THREE.Group();
  const gem = new THREE.Mesh(
    new THREE.OctahedronGeometry(size * 0.85, 0),
    new THREE.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: 0.38,
      roughness: 0.25,
      metalness: 0.35,
    })
  );
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(size * 1.25, size * 0.12, 8, 20),
    new THREE.MeshStandardMaterial({ color: 0x3c4352, roughness: 0.45, metalness: 0.72 })
  );
  ring.rotation.x = 0.55;
  g.add(gem, ring);
  return g;
}

function makeWeakCrystal(position: THREE.Vector3, color = 0xd93b52): THREE.Mesh {
  const m = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.66, 0),
    new THREE.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: 0.48,
      roughness: 0.22,
      metalness: 0.35,
    })
  );
  const collar = new THREE.Mesh(
    new THREE.TorusGeometry(0.55, 0.08, 8, 16),
    new THREE.MeshStandardMaterial({ color: 0x262b36, roughness: 0.5, metalness: 0.8 })
  );
  collar.rotation.x = Math.PI / 2;
  m.add(collar);
  m.position.copy(position);
  return m;
}

function makeSkyBridge(
  tex: ProceduralTextureSet,
  cx: number,
  cz: number,
  w: number,
  d: number,
  y: number,
  visible = true
): THREE.Group {
  const g = new THREE.Group();
  const deck = new THREE.Mesh(
    new THREE.BoxGeometry(w, 0.65, d),
    new THREE.MeshStandardMaterial({
      map: tex.marble,
      color: 0xc4baa6,
      roughness: 0.72,
      transparent: !visible,
      opacity: visible ? 1 : 0.18,
    })
  );
  deck.receiveShadow = true;
  g.add(deck);

  if (visible) {
    const curbMat = new THREE.MeshStandardMaterial({ color: 0x565d6b, roughness: 0.8 });
    for (const side of [-1, 1]) {
      const curb = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.36, d), curbMat);
      curb.position.set(side * (w * 0.5 - 0.16), 0.42, 0);
      curb.castShadow = true;
      curb.receiveShadow = true;
      g.add(curb);
    }
  }
  g.position.set(cx, y - 0.325, cz);
  return g;
}

function buildInteriorRoom(
  group: THREE.Group,
  tex: ProceduralTextureSet,
  platforms: WalkablePlatform[],
  colliders: ColliderBox[],
  opts: {
    id: string;
    name: string;
    cx: number;
    cz: number;
    w: number;
    d: number;
    h: number;
    floorY: number;
    wallColor: number;
    returnPos: THREE.Vector3;
    returnYaw: number;
    exitActionId: string;
    interactives: InteractiveEntity[];
  }
): InteriorZone {
  const { cx, cz, w, d, h, floorY } = opts;
  const floor = new THREE.Mesh(
    new THREE.BoxGeometry(w, 0.6, d),
    new THREE.MeshStandardMaterial({ map: tex.wood, color: 0x876246, roughness: 0.78 })
  );
  floor.position.set(cx, floorY - 0.3, cz);
  floor.receiveShadow = true;
  group.add(floor);

  const wallMat = new THREE.MeshStandardMaterial({
    map: tex.marble,
    color: opts.wallColor,
    roughness: 0.75,
  });
  const halfW = w / 2;
  const halfD = d / 2;
  const wallSpecs: Array<[number, number, number, number]> = [
    [cx, cz - halfD, w, 0.5],
    [cx, cz + halfD, w, 0.5],
    [cx - halfW, cz, 0.5, d],
    [cx + halfW, cz, 0.5, d],
  ];
  for (const [wx, wz, ww, wd] of wallSpecs) {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(ww, h, wd), wallMat);
    wall.position.set(wx, floorY + h / 2, wz);
    group.add(wall);
    addBoxCollider(colliders, wx, wz, ww, wd, floorY + h);
  }

  // Warm interior chandelier lamp
  const lamp = new THREE.PointLight(0xffcf88, 12, 24);
  lamp.position.set(cx, floorY + h - 0.8, cz);
  group.add(lamp);

  platforms.push({
    shape: 'box',
    cx,
    cz,
    w,
    d,
    y: floorY,
    active: true,
    id: `int_floor_${opts.id}`,
  });

  // Exit door at South wall
  const exitPos = new THREE.Vector3(cx, floorY, cz + halfD - 1.1);
  const exitDoor = makeDoorMarker(0x6aeaff);
  exitDoor.position.copy(exitPos);
  exitDoor.rotation.y = Math.PI;
  group.add(exitDoor);

  opts.interactives.push({
    id: `${opts.id}_exit`,
    label: `Exit ${opts.name}`,
    sublabel: 'Return Outside',
    kind: 'door',
    position: exitPos,
    radius: 2.8,
    mesh: exitDoor,
    actionId: opts.exitActionId,
    targetInteriorId: 'outside',
  });

  return {
    id: opts.id,
    name: opts.name,
    spawnPos: new THREE.Vector3(cx, floorY, cz + halfD - 2.6),
    spawnYaw: Math.PI,
    returnPos: opts.returnPos,
    returnYaw: opts.returnYaw,
    minX: cx - halfW + 0.6,
    maxX: cx + halfW - 0.6,
    minZ: cz - halfD + 0.6,
    maxZ: cz + halfD - 0.6,
    floorY,
  };
}

export function buildLevel(levelId: LevelId, tex: ProceduralTextureSet): LevelInstance {
  const group = new THREE.Group();
  const platforms: WalkablePlatform[] = [];
  const updrafts: WindUpdraft[] = [];
  const colliders: ColliderBox[] = [];
  const interactives: InteractiveEntity[] = [];
  const recallables: RecallableObject[] = [];
  const echoNodes: Array<{ position: THREE.Vector3; mesh: THREE.Object3D }> = [];
  const pulseRevealedMeshes: Array<{ platformId?: string; mesh: THREE.Object3D }> = [];
  const mobSpawns: MobSpawnSpec[] = [];
  const interiors: Record<string, InteriorZone> = {};
  const animatedHooks: Array<(elapsed: number, dt: number, isNight: boolean) => void> = [];

  const cloudSeaMesh = addCloudSeaAndBirds(
    group,
    tex,
    animatedHooks,
    levelId === 'fracture' || levelId === 'final_hour' ? 0x626b85 : 0xffffff
  );

  let chapter: ChapterId = 1;
  let spawnPos = new THREE.Vector3(0, 0.2, 22);
  let spawnYaw = Math.PI;
  let lyraAnchor = new THREE.Vector3(3, 0.2, 16);
  let skyZenithDay = 0x1f5ca8;
  let skyHorizonDay = 0x72b3e3;
  let fogColorDay = 0x88bde6;
  let fogDensity = 0.0022;
  let waterMesh: THREE.Mesh | undefined;
  let bossSpec: BossSpawnSpec = {
    id: 'watcher',
    name: 'The Watcher',
    title: 'Sentinel of 11:47',
    position: new THREE.Vector3(0, 0, -18),
    arenaCenter: new THREE.Vector3(0, 0, -14),
    arenaRadius: 15,
    maxHp: 220,
    maxStagger: 100,
    weakPoints: [],
  };

  if (levelId === 'ashbourne') {
    chapter = 1;
    // Main Floating Citadel Island
    const mainIsland = createFloatingIsland(tex, { radius: 34, depth: 36, surface: 'grass', goldRim: true });
    group.add(mainIsland);
    platforms.push({ shape: 'circle', cx: 0, cz: 0, radius: 33.5, y: 0, active: true });

    // Sculpted Cobblestone Plaza & North Path + Stone Rim Parapet Pillars
    const cobbleMat = new THREE.MeshStandardMaterial({ map: tex.cobble, color: 0xa2a9b5, roughness: 0.85 });
    const plazaDisc = new THREE.Mesh(new THREE.CylinderGeometry(11.5, 11.8, 0.08, 32), cobbleMat);
    plazaDisc.position.set(0, 0.04, 0);
    plazaDisc.receiveShadow = true;
    const northPath = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.08, 17), cobbleMat);
    northPath.position.set(0, 0.04, -17);
    northPath.receiveShadow = true;
    const southPath = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.08, 14), cobbleMat);
    southPath.position.set(0, 0.04, 17);
    southPath.receiveShadow = true;
    group.add(plazaDisc, northPath, southPath);

    const pillarMat = new THREE.MeshStandardMaterial({ map: tex.marble, color: 0x9e9584, roughness: 0.72 });
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const px = Math.cos(a) * 32.2;
      const pz = Math.sin(a) * 32.2;
      if (Math.abs(px) < 4.5 && pz < -22) continue;
      const bollard = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.44, 1.35, 8), pillarMat);
      bollard.position.set(px, 0.675, pz);
      bollard.castShadow = true;
      group.add(bollard);
    }

    // Outer Floating Clocktower Sanctuary Island (North-West, connected by bridge + updraft)
    const towerIsland = createFloatingIsland(tex, { radius: 17, depth: 24, surface: 'marble', goldRim: true });
    towerIsland.position.set(0, 2.5, -52);
    group.add(towerIsland);
    platforms.push({ shape: 'circle', cx: 0, cz: -52, radius: 16.5, y: 2.5, active: true });

    // Sky-Bridge connecting Main Island -> Clocktower Island
    const bridge = makeSkyBridge(tex, 0, -34, 7.2, 18, 1.2, true);
    group.add(bridge);
    platforms.push({ shape: 'box', cx: 0, cz: -34, w: 7.4, d: 19, y: 1.2, active: true });

    // Outer East Shrine Island (Glide across!)
    const shrineIsland = createFloatingIsland(tex, { radius: 10.5, depth: 18, surface: 'marble', goldRim: true });
    shrineIsland.position.set(42, 3.2, 0);
    group.add(shrineIsland);
    platforms.push({ shape: 'circle', cx: 42, cz: 0, radius: 10.2, y: 3.2, active: true });
    const colonnade = createTempleColonnade(tex, { radius: 5.5, pillars: 8, height: 4.8 });
    colonnade.position.set(42, 3.2, 0);
    group.add(colonnade);

    // Wind Updraft back to main island & up to roof/shrine
    const updraftMesh = createWindUpdraftColumn(3.2, 16);
    updraftMesh.position.set(28, -1, 0);
    group.add(updraftMesh);
    updrafts.push({
      id: 'ash_updraft_east',
      position: new THREE.Vector3(28, -1, 0),
      radius: 3.6,
      height: 16,
      liftSpeed: 15,
      mesh: updraftMesh,
    });

    // Dramatic Waterfall cascading off West Cliff into the cloud sea
    const wf = createWaterfallMesh(tex, 5.2, 26);
    wf.position.set(-32.5, 0, 4);
    wf.rotation.y = Math.PI / 2;
    group.add(wf);
    animatedHooks.push((t) => {
      tex.waterfall.offset.y = -t * 0.85;
    });

    // Marble plaza & Greco-celestial temple colonnade in Ashbourne Plaza
    const plazaCol = createTempleColonnade(tex, { radius: 6.2, pillars: 10, height: 5.2 });
    plazaCol.position.set(0, 0, 0);
    group.add(plazaCol);

    // Fountain Pool in Plaza Center
    const fountainBase = new THREE.Mesh(
      new THREE.CylinderGeometry(3.4, 3.8, 0.7, 20),
      new THREE.MeshStandardMaterial({ map: tex.marble, roughness: 0.55 })
    );
    fountainBase.position.set(0, 0.35, 0);
    const fountainWater = new THREE.Mesh(
      new THREE.CylinderGeometry(2.9, 2.9, 0.78, 20),
      new THREE.MeshStandardMaterial({ color: 0x267ba3, roughness: 0.18, emissive: 0x0f3b52, emissiveIntensity: 0.08 })
    );
    fountainWater.position.set(0, 0.38, 0);
    group.add(fountainBase, fountainWater);
    addBoxCollider(colliders, 0, 0, 7.2, 7.2, 3);

    // Aeren's Home (Enterable!)
    const home = createHouseGroup(tex, { w: 7, h: 4.1, d: 6, wallColor: 0xe6d4bc, roofColor: 0xc96c45 });
    home.position.set(-16, 0, 8);
    home.rotation.y = 0.5;
    group.add(home);
    addBoxCollider(colliders, -16, 8, 7.2, 6.2, 6);

    const homeDoor = makeDoorMarker(0xffd275);
    homeDoor.position.set(-13.8, 0, 10.6);
    homeDoor.rotation.y = 0.5;
    group.add(homeDoor);
    interactives.push({
      id: 'door_ash_home',
      label: "Enter Aeren's Home",
      sublabel: 'Building Interior',
      kind: 'door',
      position: new THREE.Vector3(-13.8, 0, 10.6),
      radius: 3.0,
      mesh: homeDoor,
      actionId: 'enter_interior_home',
      targetInteriorId: 'ash_home',
    });

    // Curio Stall & Nearby Houses
    const shopHouse = createHouseGroup(tex, { w: 6.4, h: 3.8, d: 5.8, wallColor: 0xd9c2a3, roofColor: 0x3b6e78 });
    shopHouse.position.set(16, 0, 9);
    shopHouse.rotation.y = -0.55;
    group.add(shopHouse);
    addBoxCollider(colliders, 16, 9, 6.6, 6.0, 6);

    // Abandoned Building where the glowing Rooftop Figure (Lyra) first appears!
    const ruinHouse = createHouseGroup(tex, { w: 6.2, h: 3.6, d: 5.5, wallColor: 0x9aa2b0, roofColor: 0x3a434f, lit: false });
    ruinHouse.position.set(15, 0, -10);
    ruinHouse.rotation.y = -2.3;
    group.add(ruinHouse);
    addBoxCollider(colliders, 15, -10, 6.4, 5.8, 6);

    // Clocktower on North Island
    const tower = createClockTowerGroup(tex);
    tower.position.set(0, 2.5, -56);
    group.add(tower);
    addBoxCollider(colliders, 0, -56, 5.4, 5.4, 18);

    const towerDoor = makeDoorMarker(0x6aeaff);
    towerDoor.position.set(0, 2.5, -52.8);
    group.add(towerDoor);
    interactives.push({
      id: 'door_clocktower',
      label: 'Enter Clocktower Vault',
      sublabel: 'Beneath the Tower',
      kind: 'door',
      position: new THREE.Vector3(0, 2.5, -52.8),
      radius: 3.2,
      mesh: towerDoor,
      actionId: 'enter_interior_clocktower',
      targetInteriorId: 'ash_clocktower',
    });

    // Villagers & Remnants
    const merchant = createNpcRig(tex, { coatColor: 0x944b32, pantsColor: 0x3a3532, skinColor: 0xe3b18f, hairColor: 0xd8cfc4, apron: true });
    merchant.position.set(11.5, 0, 8.5);
    merchant.rotation.y = -0.7;
    group.add(merchant);
    interactives.push({
      id: 'npc_rowan',
      label: 'Speak with Elder Rowan',
      kind: 'npc',
      position: new THREE.Vector3(11.5, 0, 8.5),
      radius: 3.0,
      mesh: merchant,
      actionId: 'talk_rowan',
    });

    const girl = createNpcRig(tex, { coatColor: 0x4f84a3, pantsColor: 0x344354, skinColor: 0xebc2a6, hairColor: 0x6b3e24, scale: 0.72 });
    girl.position.set(-4.2, 0, 2.2);
    girl.rotation.y = 0.6;
    group.add(girl);
    interactives.push({
      id: 'npc_fountain_girl',
      label: 'Speak with Little Girl',
      kind: 'npc',
      position: new THREE.Vector3(-4.2, 0, 2.2),
      radius: 2.8,
      mesh: girl,
      actionId: 'talk_fountain_girl',
    });

    // Ceramicist Mira (Remnant whose cup drops and reforms every loop!)
    const mira = createNpcRig(tex, { coatColor: 0xffe49e, pantsColor: 0x667788, skinColor: 0xf2d4bc, hairColor: 0x5c3721, isRemnant: true });
    mira.position.set(-9, 0, -2.5);
    mira.rotation.y = 0.8;
    group.add(mira);

    const cupProp = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.1, 0.22, 10),
      new THREE.MeshStandardMaterial({ color: 0x8be2ff, roughness: 0.2 })
    );
    cupProp.position.set(-8.3, 1.0, -2.0);
    group.add(cupProp);
    animatedHooks.push((t) => {
      const cycle = t % 5.5;
      if (cycle < 1.2) {
        cupProp.position.y = 1.05 - cycle * 0.8;
        cupProp.rotation.z = cycle * 1.4;
      } else if (cycle < 3.6) {
        cupProp.position.y = 0.1;
        cupProp.rotation.z = 1.6;
      } else {
        // Reforms upward in time!
        cupProp.position.y = THREE.MathUtils.lerp(0.1, 1.05, (cycle - 3.6) / 1.9);
        cupProp.rotation.z = THREE.MathUtils.lerp(1.6, 0, (cycle - 3.6) / 1.9);
      }
    });

    interactives.push({
      id: 'rem_mira_cup',
      label: 'Speak with Mira (Ceramicist)',
      sublabel: 'Remnant Quest',
      kind: 'remnant',
      position: new THREE.Vector3(-9, 0, -2.5),
      radius: 3.1,
      mesh: mira,
      actionId: 'talk_mira',
    });

    // Glowing Figure / Lyra encounter near abandoned building
    const rooftopBeacon = makeGlowingOrb(0xfff0b3, 0.48);
    rooftopBeacon.position.set(11.5, 1.4, -7.8);
    group.add(rooftopBeacon);
    animatedHooks.push((t) => {
      rooftopBeacon.position.y = 1.4 + Math.sin(t * 2.5) * 0.28;
      rooftopBeacon.rotation.y = t * 1.4;
    });
    interactives.push({
      id: 'act_rooftop_lyra',
      label: 'Approach the Glowing Figure',
      sublabel: '"You’re late."',
      kind: 'remnant',
      position: new THREE.Vector3(11.5, 0, -7.8),
      radius: 3.4,
      mesh: rooftopBeacon,
      actionId: 'meet_rooftop_figure',
    });

    // East Shrine Relic
    const sunCharmOrb = makeGlowingOrb(0xffb84d, 0.36);
    sunCharmOrb.position.set(42, 4.4, 0);
    group.add(sunCharmOrb);
    interactives.push({
      id: 'ash_east_shrine',
      label: 'Commune with Dawn Shrine',
      sublabel: 'Glide Reward (+Max Stamina)',
      kind: 'shrine',
      position: new THREE.Vector3(42, 3.2, 0),
      radius: 3.2,
      mesh: sunCharmOrb,
      actionId: 'ash_dawn_shrine',
    });

    // Flora & rocks
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const r = 24 + (i % 3) * 3.5;
      if (Math.abs(Math.cos(a) * r) < 6 && Math.sin(a) * r < -15) continue;
      const tree = i % 2 === 0 ? createBroadleafTree(tex, 0.9 + (i % 3) * 0.2) : createPineTree(tex, 0.9);
      tree.position.set(Math.cos(a) * r, 0, Math.sin(a) * r);
      group.add(tree);
      if (i % 3 === 0) {
        const rock = createStylisedRock(tex, 0.85, true);
        rock.position.set(Math.cos(a + 0.15) * (r - 2), 0, Math.sin(a + 0.15) * (r - 2));
        group.add(rock);
      }
      const flower = createWildflowerCluster(i, true);
      flower.position.set(Math.cos(a) * (r - 4), 0, Math.sin(a) * (r - 4));
      group.add(flower);
    }

    // Interiors: Aeren's Home + Clocktower Vault
    interiors.ash_home = buildInteriorRoom(group, tex, platforms, colliders, {
      id: 'ash_home',
      name: "Aeren's Home",
      cx: 180,
      cz: 0,
      w: 13,
      d: 11,
      h: 4.5,
      floorY: 0,
      wallColor: 0xebd9c3,
      returnPos: new THREE.Vector3(-12.5, 0, 12.2),
      returnYaw: -0.4,
      exitActionId: 'exit_interior',
      interactives,
    });
    const kilnCharm = makeGlowingOrb(0x6aeaff, 0.34);
    kilnCharm.position.set(183.5, 1.1, -3.5);
    group.add(kilnCharm);
    interactives.push({
      id: 'ash_home_charm',
      label: 'Take Glazed Kiln Charm',
      sublabel: 'Mira Quest Item',
      kind: 'collectible',
      position: new THREE.Vector3(183.5, 0, -3.5),
      radius: 2.6,
      mesh: kilnCharm,
      actionId: 'collect_kiln_charm',
    });

    interiors.ash_clocktower = buildInteriorRoom(group, tex, platforms, colliders, {
      id: 'ash_clocktower',
      name: 'Clocktower Vault',
      cx: 215,
      cz: 0,
      w: 14,
      d: 14,
      h: 6.5,
      floorY: 0,
      wallColor: 0x454d59,
      returnPos: new THREE.Vector3(0, 2.5, -50.2),
      returnYaw: 0,
      exitActionId: 'exit_interior',
      interactives,
    });
    const muralWall = new THREE.Mesh(
      new THREE.BoxGeometry(5.8, 3.2, 0.25),
      new THREE.MeshStandardMaterial({ map: tex.runeStone, emissive: 0xb0384e, emissiveIntensity: 0.18 })
    );
    muralWall.position.set(215, 2.0, -6.5);
    group.add(muralWall);
    interactives.push({
      id: 'clocktower_mural_read',
      label: 'Inspect Carved Wall',
      sublabel: 'Read the Warning & Face 11:47',
      kind: 'puzzle',
      position: new THREE.Vector3(215, 0, -5.2),
      radius: 3.2,
      mesh: muralWall,
      actionId: 'read_clocktower_mural',
    });

    // Portal to Ch II (unlocked after Watcher defeated)
    const portal2 = makePortalGate('Portal to Hollow Pines', 0x5effa8);
    portal2.position.set(0, 2.5, -64);
    group.add(portal2);
    interactives.push({
      id: 'portal_ch2',
      label: 'Glide to Chapter II — Hollow Pines',
      sublabel: 'Defeat The Watcher first',
      kind: 'portal',
      position: new THREE.Vector3(0, 2.5, -64),
      radius: 3.5,
      mesh: portal2,
      actionId: 'travel_hollow_pines',
    });

    bossSpec = {
      id: 'watcher',
      name: 'The Watcher',
      title: 'Herald of 11:47 PM',
      position: new THREE.Vector3(0, 2.5, -45),
      arenaCenter: new THREE.Vector3(0, 2.5, -52),
      arenaRadius: 16,
      maxHp: 220,
      maxStagger: 100,
      weakPoints: [],
    };
    mobSpawns.push(
      { id: 'ash_wisp_1', kind: 'hollow_wisp', position: new THREE.Vector3(-12, 0, -14), patrolRadius: 5, maxHp: 45, nightOnly: true }
    );
    spawnPos = new THREE.Vector3(0, 0, 22);
    spawnYaw = Math.PI;
    lyraAnchor = new THREE.Vector3(3.5, 0, 17);
  } else if (levelId === 'hollow_pines') {
    chapter = 2;
    skyZenithDay = 0x1b4b63;
    skyHorizonDay = 0x5c9c92;
    fogColorDay = 0x5e968d;
    fogDensity = 0.0025;

    const mainIsland = createFloatingIsland(tex, { radius: 36, depth: 36, surface: 'grass' });
    group.add(mainIsland);
    platforms.push({ shape: 'circle', cx: 0, cz: 0, radius: 35.5, y: 0, active: true });

    // Outer Cliff Astrolabe Island
    const cliffIsland = createFloatingIsland(tex, { radius: 11, depth: 20, surface: 'rock' });
    cliffIsland.position.set(44, 2.8, -14);
    group.add(cliffIsland);
    platforms.push({ shape: 'circle', cx: 44, cz: -14, radius: 10.6, y: 2.8, active: true });

    const up = createWindUpdraftColumn(3.4, 15);
    up.position.set(31, -1, -9);
    group.add(up);
    updrafts.push({ id: 'hp_up', position: new THREE.Vector3(31, -1, -9), radius: 3.6, height: 15, liftSpeed: 15, mesh: up });

    // Glowing Cyan Rune Monoliths (inspired by image_0a39486c.png!)
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const mono = createRuneMonolith(tex, 0x5be8ff);
      mono.position.set(Math.cos(a) * 14, 0, Math.sin(a) * 14);
      mono.rotation.y = -a;
      group.add(mono);
    }

    // Forest Trees & Glowing Flowers
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2 + 0.2;
      const r = 18 + (i % 4) * 4.2;
      const p = createPineTree(tex, 1.0 + (i % 3) * 0.22, i % 2 === 0 ? 0x295944 : 0x357054);
      p.position.set(Math.cos(a) * r, 0, Math.sin(a) * r);
      group.add(p);
      const fl = createWildflowerCluster(i, true);
      fl.position.set(Math.cos(a + 0.1) * (r - 2.5), 0, Math.sin(a + 0.1) * (r - 2.5));
      group.add(fl);
    }

    // Abandoned Forest Settlement Cabin
    const cabin = createHouseGroup(tex, { w: 6.2, h: 3.5, d: 5.5, wallColor: 0x5e5045, roofColor: 0x2c4239, lit: false });
    cabin.position.set(-14, 0, -6);
    cabin.rotation.y = 0.7;
    group.add(cabin);
    addBoxCollider(colliders, -14, -6, 6.4, 5.8, 5);

    const journalOrb = makeGlowingOrb(0x5be8ff, 0.36);
    journalOrb.position.set(-11, 1.1, -3);
    group.add(journalOrb);
    interactives.push({
      id: 'hp_settlement_records',
      label: 'Search Abandoned Settlement',
      sublabel: 'Main Quest Clue',
      kind: 'object',
      position: new THREE.Vector3(-11, 0, -3),
      radius: 3.1,
      mesh: journalOrb,
      actionId: 'inspect_hp_settlement',
    });

    // Kaelen the Explorer Remnant
    const kaelen = createNpcRig(tex, { coatColor: 0x5be8ff, pantsColor: 0x36424d, skinColor: 0xe6c8b0, hairColor: 0x734a2e, isRemnant: true });
    kaelen.position.set(4, 0, 12);
    kaelen.rotation.y = -0.3;
    group.add(kaelen);
    interactives.push({
      id: 'rem_kaelen',
      label: 'Speak with Kaelen (Explorer)',
      sublabel: 'Receive Sunbow & Quest',
      kind: 'remnant',
      position: new THREE.Vector3(4, 0, 12),
      radius: 3.2,
      mesh: kaelen,
      actionId: 'talk_kaelen',
    });

    // Astrolabe on Outer Cliff Island
    const astrolabe = makeGlowingOrb(0xffd066, 0.38);
    astrolabe.position.set(44, 4.0, -14);
    group.add(astrolabe);
    interactives.push({
      id: 'hp_astrolabe',
      label: "Recover Kaelen's Astrolabe",
      sublabel: 'Glide across Wind Updraft',
      kind: 'collectible',
      position: new THREE.Vector3(44, 2.8, -14),
      radius: 3.0,
      mesh: astrolabe,
      actionId: 'collect_astrolabe',
    });

    const portal3 = makePortalGate('Portal to Greyline', 0x6aeaff);
    portal3.position.set(0, 0, -31);
    group.add(portal3);
    interactives.push({
      id: 'portal_ch3',
      label: 'Journey to Chapter III — Greyline',
      kind: 'portal',
      position: new THREE.Vector3(0, 0, -31),
      radius: 3.5,
      mesh: portal3,
      actionId: 'travel_greyline',
    });

    // Rootbound Boss + 3 Corrupted Growths around North Clearing
    const growthPositions = [
      new THREE.Vector3(-9, 1.1, -18),
      new THREE.Vector3(9, 1.1, -18),
      new THREE.Vector3(0, 1.1, -26),
    ];
    const weakPoints: ArenaWeakPointSpec[] = growthPositions.map((pos, idx) => {
      const m = makeWeakCrystal(pos, 0xff5a45);
      group.add(m);
      return { id: `rb_growth_${idx}`, label: `Corrupted Growth ${idx + 1}`, position: pos, radius: 1.4, mesh: m, destroyed: false };
    });

    bossSpec = {
      id: 'rootbound',
      name: 'The Rootbound',
      title: 'Ancient Guardian of Hollow Pines',
      position: new THREE.Vector3(0, 0, -18),
      arenaCenter: new THREE.Vector3(0, 0, -18),
      arenaRadius: 16,
      maxHp: 280,
      maxStagger: 120,
      weakPoints,
    };

    mobSpawns.push(
      { id: 'hp_tree_1', kind: 'shadow_tree', position: new THREE.Vector3(-12, 0, 8), patrolRadius: 6, maxHp: 70, nightOnly: true },
      { id: 'hp_stalker_1', kind: 'shadow_stalker', position: new THREE.Vector3(12, 0, 2), patrolRadius: 7, maxHp: 55 }
    );

    spawnPos = new THREE.Vector3(0, 0, 25);
    lyraAnchor = new THREE.Vector3(-3, 0, 20);
  } else if (levelId === 'greyline') {
    chapter = 3;
    skyZenithDay = 0x264e73;
    skyHorizonDay = 0x799cb5;
    fogColorDay = 0x7898b0;
    fogDensity = 0.0024;

    const mainIsland = createFloatingIsland(tex, { radius: 34, depth: 34, surface: 'marble', goldRim: true });
    group.add(mainIsland);
    platforms.push({ shape: 'circle', cx: 0, cz: 0, radius: 33.5, y: 0, active: true });

    // Ghost Train Viaduct Bridge North
    const railBridge = makeSkyBridge(tex, 0, -34, 9.5, 44, 0.8, true);
    group.add(railBridge);
    platforms.push({ shape: 'box', cx: 0, cz: -34, w: 9.5, d: 44, y: 0.8, active: true });

    // Suspended Rail Tracks + Ghost Train Carriages
    const railMat = new THREE.MeshStandardMaterial({ map: tex.metal, color: 0x384352, metalness: 0.8, roughness: 0.35 });
    for (const rx of [-1.45, 1.45]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.22, 68), railMat);
      rail.position.set(rx, 0.88, -22);
      group.add(rail);
    }
    const car1 = createFreightCarGroup(tex, 0x3b4d63);
    car1.position.set(0, 0.88, -14);
    const car2 = createFreightCarGroup(tex, 0x2f3c4d);
    car2.position.set(0, 0.88, -26);
    group.add(car1, car2);
    addBoxCollider(colliders, 0, -14, 3.4, 9.2, 5);
    addBoxCollider(colliders, 0, -26, 3.4, 9.2, 5);

    // Faceless Ghost Train Passengers standing on platform
    for (let i = 0; i < 3; i++) {
      const p = createNpcRig(tex, { coatColor: 0x5c6878, pantsColor: 0x2e3540, skinColor: 0xd9d4cc, hairColor: 0x3a3a42, isFaceless: true });
      p.position.set(-4.2, 0.8, -10 - i * 4.5);
      p.rotation.y = Math.PI / 2;
      group.add(p);
    }

    interactives.push({
      id: 'gl_ghost_train',
      label: 'Inspect Faceless Ghost Train',
      kind: 'object',
      position: new THREE.Vector3(-3.8, 0.8, -14),
      radius: 3.4,
      mesh: car1,
      actionId: 'inspect_ghost_train',
    });

    // Vespera the Signalist Remnant + Shattered Timetable (Time Recall!)
    const vespera = createNpcRig(tex, { coatColor: 0x9cf2ff, pantsColor: 0x364454, skinColor: 0xedd6c4, hairColor: 0x2a2f3d, isRemnant: true });
    vespera.position.set(10, 0, 8);
    vespera.rotation.y = -0.6;
    group.add(vespera);
    interactives.push({
      id: 'rem_vespera',
      label: 'Speak with Vespera (Signalist)',
      kind: 'remnant',
      position: new THREE.Vector3(10, 0, 8),
      radius: 3.1,
      mesh: vespera,
      actionId: 'talk_vespera',
    });

    const plaqueMesh = new THREE.Mesh(
      new THREE.BoxGeometry(2.6, 1.8, 0.35),
      new THREE.MeshStandardMaterial({ map: tex.runeStone, emissive: 0x309cb3, emissiveIntensity: 0.22 })
    );
    plaqueMesh.position.set(-9, 0.9, 6);
    plaqueMesh.rotation.set(0.75, 0.3, 0.4);
    group.add(plaqueMesh);
    recallables.push({
      id: 'recall_timetable',
      mesh: plaqueMesh,
      collapsedPos: new THREE.Vector3(-9, 0.5, 6),
      collapsedRot: new THREE.Euler(0.75, 0.3, 0.4),
      restoredPos: new THREE.Vector3(-9, 1.3, 6),
      restoredRot: new THREE.Euler(0, 0.3, 0),
      isRestored: false,
      rewindProgress: 0,
    });
    interactives.push({
      id: 'gl_timetable_recall',
      label: 'Restore Greyline Timetable',
      sublabel: 'Press Time Recall (V)',
      kind: 'puzzle',
      requiresAbility: 'time_recall',
      position: new THREE.Vector3(-9, 0, 6),
      radius: 3.6,
      mesh: plaqueMesh,
      actionId: 'recall_greyline_plaque',
    });

    // Enterable Underground Terminal
    const termHouse = createSanctuarySpire(tex, 0.9);
    termHouse.position.set(-14, 0, -4);
    group.add(termHouse);
    addBoxCollider(colliders, -14, -4, 5.4, 5.4, 8);
    const termDoor = makeDoorMarker(0x5be8ff);
    termDoor.position.set(-14, 0, -1.1);
    group.add(termDoor);
    interactives.push({
      id: 'door_terminal',
      label: 'Enter Underground Terminal',
      sublabel: 'Loop Archive',
      kind: 'door',
      position: new THREE.Vector3(-14, 0, -1.1),
      radius: 3.2,
      mesh: termDoor,
      actionId: 'enter_interior_terminal',
      targetInteriorId: 'gl_terminal',
    });

    interiors.gl_terminal = buildInteriorRoom(group, tex, platforms, colliders, {
      id: 'gl_terminal',
      name: 'Greyline Underground Terminal',
      cx: 195,
      cz: 0,
      w: 15,
      d: 14,
      h: 5.2,
      floorY: 0,
      wallColor: 0x3b4857,
      returnPos: new THREE.Vector3(-14, 0, 1.8),
      returnYaw: 0,
      exitActionId: 'exit_interior',
      interactives,
    });
    const archiveDesk = makeGlowingOrb(0xffd066, 0.42);
    archiveDesk.position.set(195, 1.1, -4.5);
    group.add(archiveDesk);
    interactives.push({
      id: 'gl_archive_read',
      label: 'Read Terminal Loop Records',
      sublabel: '17 Prior Rememberers',
      kind: 'collectible',
      position: new THREE.Vector3(195, 0, -4.5),
      radius: 3.2,
      mesh: archiveDesk,
      actionId: 'read_terminal_archive',
    });

    const portal4 = makePortalGate('Portal to Stillwater', 0x5ce1ff);
    portal4.position.set(0, 0.8, -53);
    group.add(portal4);
    interactives.push({
      id: 'portal_ch4',
      label: 'Journey to Chapter IV — Stillwater',
      kind: 'portal',
      position: new THREE.Vector3(0, 0.8, -53),
      radius: 3.5,
      mesh: portal4,
      actionId: 'travel_stillwater',
    });

    // Conductor Boss + 2 Rail Anchors
    const anchorPositions = [new THREE.Vector3(-4.2, 1.6, -34), new THREE.Vector3(4.2, 1.6, -42)];
    bossSpec = {
      id: 'conductor',
      name: 'The Conductor',
      title: 'Warden of the Last Platform',
      position: new THREE.Vector3(0, 0.8, -42),
      arenaCenter: new THREE.Vector3(0, 0.8, -38),
      arenaRadius: 15,
      maxHp: 320,
      maxStagger: 120,
      weakPoints: anchorPositions.map((pos, idx) => {
        const m = makeWeakCrystal(pos, 0x5ce1ff);
        group.add(m);
        return { id: `gl_anchor_${idx}`, label: `Rail Anchor ${idx + 1}`, position: pos, radius: 1.5, mesh: m, destroyed: false };
      }),
    };
    mobSpawns.push(
      { id: 'gl_wisp_1', kind: 'hollow_wisp', position: new THREE.Vector3(12, 0, -6), patrolRadius: 6, maxHp: 60 },
      { id: 'gl_stalker_1', kind: 'shadow_stalker', position: new THREE.Vector3(-8, 0, -18), patrolRadius: 5, maxHp: 75 }
    );
    spawnPos = new THREE.Vector3(0, 0, 22);
    lyraAnchor = new THREE.Vector3(-3, 0, 18);
  } else if (levelId === 'stillwater') {
    chapter = 4;
    skyZenithDay = 0x2a4178;
    skyHorizonDay = 0xd6855c;
    fogColorDay = 0xb5765c;
    fogDensity = 0.0022;

    const mainIsland = createFloatingIsland(tex, { radius: 36, depth: 34, surface: 'grass', goldRim: true });
    group.add(mainIsland);
    platforms.push({ shape: 'circle', cx: 0, cz: 0, radius: 35.5, y: 0, active: true });

    // Mirror Basin Lake (Central glowing reflective disc!)
    const mirrorLake = new THREE.Mesh(
      new THREE.CircleGeometry(18.5, 36),
      new THREE.MeshStandardMaterial({
        color: 0x26638f,
        emissive: 0x0d2b45,
        emissiveIntensity: 0.22,
        roughness: 0.14,
        metalness: 0.68,
      })
    );
    mirrorLake.rotation.x = -Math.PI / 2;
    mirrorLake.position.set(0, 0.06, -4);
    group.add(mirrorLake);
    waterMesh = mirrorLake;

    // Hidden Sunken Light Bridge revealed by Light Pulse (N)!
    const sunkenBridge = makeSkyBridge(tex, 0, -4, 4.4, 24, 0.25, false);
    group.add(sunkenBridge);
    platforms.push({ shape: 'box', cx: 0, cz: -4, w: 4.5, d: 24, y: 0.25, active: false, id: 'sw_pulse_bridge' });
    pulseRevealedMeshes.push({ platformId: 'sw_pulse_bridge', mesh: sunkenBridge });

    // Lyra Warning & Lake Inspection
    const shoreMarker = makeGlowingOrb(0xfff0b3, 0.36);
    shoreMarker.position.set(-4, 1.1, 13);
    group.add(shoreMarker);
    interactives.push({
      id: 'sw_mirror_shore',
      label: 'Gaze into Mirror Shore with Lyra',
      kind: 'object',
      position: new THREE.Vector3(-4, 0, 13),
      radius: 3.2,
      mesh: shoreMarker,
      actionId: 'inspect_stillwater_mirror',
    });

    // Corin Remnant + Sunken Bell (Pulse)
    const corin = createNpcRig(tex, { coatColor: 0x6aeaff, pantsColor: 0x2d4354, skinColor: 0xebd0ba, hairColor: 0x3b2c25, isRemnant: true });
    corin.position.set(13, 0, 8);
    group.add(corin);
    interactives.push({
      id: 'rem_corin',
      label: 'Speak with Corin of the Lake',
      kind: 'remnant',
      position: new THREE.Vector3(13, 0, 8),
      radius: 3.1,
      mesh: corin,
      actionId: 'talk_corin',
    });

    const sunkenBell = new THREE.Mesh(
      new THREE.ConeGeometry(0.95, 1.4, 12),
      new THREE.MeshStandardMaterial({ color: 0xc99c38, emissive: 0x99691b, emissiveIntensity: 0.25, metalness: 0.82 })
    );
    sunkenBell.position.set(0, 1.4, -4);
    sunkenBell.visible = false;
    group.add(sunkenBell);
    pulseRevealedMeshes.push({ mesh: sunkenBell });
    interactives.push({
      id: 'sw_sunken_bell',
      label: 'Ring the Sunken Bell',
      sublabel: 'Requires Light Pulse (N)',
      kind: 'puzzle',
      requiresAbility: 'light_pulse',
      hiddenUntilPulse: true,
      position: new THREE.Vector3(0, 0.25, -4),
      radius: 3.5,
      mesh: sunkenBell,
      actionId: 'ring_sunken_bell',
    });

    // Enterable Sunken Memory Vault Sanctuary
    const vaultSpire = createSanctuarySpire(tex, 1.0);
    vaultSpire.position.set(-20, 0, -4);
    group.add(vaultSpire);
    addBoxCollider(colliders, -20, -4, 5.8, 5.8, 8);
    const vDoor = makeDoorMarker(0x5be8ff);
    vDoor.position.set(-20, 0, -0.8);
    group.add(vDoor);
    interactives.push({
      id: 'door_sw_vault',
      label: 'Enter Sunken Memory Vault',
      kind: 'door',
      position: new THREE.Vector3(-20, 0, -0.8),
      radius: 3.2,
      mesh: vDoor,
      actionId: 'enter_interior_sunken',
      targetInteriorId: 'sw_vault',
    });

    interiors.sw_vault = buildInteriorRoom(group, tex, platforms, colliders, {
      id: 'sw_vault',
      name: 'Sunken Memory Vault',
      cx: 210,
      cz: 0,
      w: 15,
      d: 14,
      h: 5.5,
      floorY: 0,
      wallColor: 0x31526b,
      returnPos: new THREE.Vector3(-20, 0, 2.2),
      returnYaw: 0,
      exitActionId: 'exit_interior',
      interactives,
    });
    const mirrorShard = makeGlowingOrb(0x6aeaff, 0.45);
    mirrorShard.position.set(210, 1.2, -4.5);
    group.add(mirrorShard);
    interactives.push({
      id: 'sw_vault_shard',
      label: 'Touch Memory Shard of the Beginning',
      kind: 'collectible',
      position: new THREE.Vector3(210, 0, -4.5),
      radius: 3.2,
      mesh: mirrorShard,
      actionId: 'collect_stillwater_shard',
    });

    const portal5 = makePortalGate('Portal to The Summit', 0xffd066);
    portal5.position.set(0, 0, -31);
    group.add(portal5);
    interactives.push({
      id: 'portal_ch5',
      label: 'Ascend to Chapter V — The Summit',
      kind: 'portal',
      position: new THREE.Vector3(0, 0, -31),
      radius: 3.5,
      mesh: portal5,
      actionId: 'travel_summit',
    });

    // Drowned King + 2 Light Pylons
    const pylonPositions = [new THREE.Vector3(-12, 1.3, -18), new THREE.Vector3(12, 1.3, -18)];
    bossSpec = {
      id: 'drowned_king',
      name: 'The Drowned King',
      title: 'Sovereign Beneath the Mirror',
      position: new THREE.Vector3(0, 0, -21),
      arenaCenter: new THREE.Vector3(0, 0, -18),
      arenaRadius: 17,
      maxHp: 350,
      maxStagger: 130,
      weakPoints: pylonPositions.map((pos, idx) => {
        const m = makeWeakCrystal(pos, 0x4df5ff);
        group.add(m);
        return { id: `sw_pylon_${idx}`, label: `Light Pylon ${idx + 1}`, position: pos, radius: 1.5, mesh: m, destroyed: false };
      }),
    };
    spawnPos = new THREE.Vector3(0, 0, 24);
    lyraAnchor = new THREE.Vector3(-4, 0, 19);
  } else if (levelId === 'summit') {
    chapter = 5;
    skyZenithDay = 0x1e2c59;
    skyHorizonDay = 0x7363a3;
    fogColorDay = 0x675b91;
    fogDensity = 0.002;

    const mainIsland = createFloatingIsland(tex, { radius: 28, depth: 32, surface: 'marble', goldRim: true });
    group.add(mainIsland);
    platforms.push({ shape: 'circle', cx: 0, cz: 0, radius: 27.5, y: 0, active: true });

    // Celestial Observatory
    const obs = createObservatoryGroup(tex);
    obs.position.set(0, 0, -16);
    group.add(obs);
    addBoxCollider(colliders, 0, -16, 13, 13, 12);

    // High Floating Star-Bridge & Arena Platform (Reachable via Wind Updrafts!)
    const arenaIsland = createFloatingIsland(tex, { radius: 19, depth: 26, surface: 'marble', goldRim: true });
    arenaIsland.position.set(0, 8, -54);
    group.add(arenaIsland);
    platforms.push({ shape: 'circle', cx: 0, cz: -54, radius: 18.5, y: 8, active: true });

    // East Fallen Star Prism Island
    const prismIsland = createFloatingIsland(tex, { radius: 9.5, depth: 16, surface: 'rock', goldRim: true });
    prismIsland.position.set(36, 9.5, -24);
    group.add(prismIsland);
    platforms.push({ shape: 'circle', cx: 36, cz: -24, radius: 9.2, y: 9.5, active: true });

    // Multiple Wind Updrafts for aerial flight & Sentinel battle!
    const draftSpecs: Array<[string, number, number, number, number]> = [
      ['sum_up_main', 0, -32, 4.2, 22],
      ['sum_up_east', 22, -16, 3.8, 22],
      ['sum_up_arena_l', -12, -54, 3.6, 20],
      ['sum_up_arena_r', 12, -54, 3.6, 20],
    ];
    for (const [id, ux, uz, r, h] of draftSpecs) {
      const m = createWindUpdraftColumn(r, h);
      m.position.set(ux, 0, uz);
      group.add(m);
      updrafts.push({ id, position: new THREE.Vector3(ux, 0, uz), radius: r, height: h, liftSpeed: 16, mesh: m });
    }

    // Star Ledger at Observatory entrance
    const ledgerOrb = makeGlowingOrb(0xffd066, 0.4);
    ledgerOrb.position.set(0, 1.2, -7.5);
    group.add(ledgerOrb);
    interactives.push({
      id: 'sum_ledger',
      label: 'Read Celestial Star-Ledger',
      kind: 'object',
      position: new THREE.Vector3(0, 0, -7.5),
      radius: 3.4,
      mesh: ledgerOrb,
      actionId: 'read_summit_ledger',
    });

    // Seraphina Remnant
    const seraphina = createNpcRig(tex, { coatColor: 0xd980ff, pantsColor: 0x3b3554, skinColor: 0xedd5c4, hairColor: 0x262138, isRemnant: true });
    seraphina.position.set(11, 0, 8);
    group.add(seraphina);
    interactives.push({
      id: 'rem_seraphina',
      label: 'Speak with Seraphina (Astronomer)',
      kind: 'remnant',
      position: new THREE.Vector3(11, 0, 8),
      radius: 3.1,
      mesh: seraphina,
      actionId: 'talk_seraphina',
    });

    // Fallen Star Prism on East Floating Spire
    const prismOrb = makeGlowingOrb(0xffe08a, 0.45);
    prismOrb.position.set(36, 10.7, -24);
    group.add(prismOrb);
    interactives.push({
      id: 'sum_fallen_prism',
      label: 'Claim Fallen Memory Star',
      kind: 'collectible',
      position: new THREE.Vector3(36, 9.5, -24),
      radius: 3.2,
      mesh: prismOrb,
      actionId: 'collect_fallen_prism',
    });

    // Masked Wanderer warning before bridge
    const wanderer = createNpcRig(tex, { coatColor: 0x313a4a, pantsColor: 0x222834, skinColor: 0xe6c0a0, hairColor: 0x3a261c, cloakColor: 0x5c3724, isMaskedWanderer: true });
    wanderer.position.set(-5, 0, -24);
    group.add(wanderer);
    interactives.push({
      id: 'sum_wanderer_npc',
      label: 'Confront the Masked Wanderer',
      kind: 'npc',
      position: new THREE.Vector3(-5, 0, -24),
      radius: 3.2,
      mesh: wanderer,
      actionId: 'talk_wanderer_ch5',
    });

    const portal6 = makePortalGate('Descend into The Hourglass', 0xd980ff);
    portal6.position.set(0, 8, -70);
    group.add(portal6);
    interactives.push({
      id: 'portal_ch6',
      label: 'Descend to Chapter VI — The Hourglass',
      kind: 'portal',
      position: new THREE.Vector3(0, 8, -70),
      radius: 3.5,
      mesh: portal6,
      actionId: 'travel_hourglass',
    });

    bossSpec = {
      id: 'starless_sentinel',
      name: 'The Starless Sentinel',
      title: 'Guardian of the Falling Sky',
      position: new THREE.Vector3(0, 9.5, -54),
      arenaCenter: new THREE.Vector3(0, 8, -54),
      arenaRadius: 18,
      maxHp: 390,
      maxStagger: 140,
      weakPoints: [],
    };
    spawnPos = new THREE.Vector3(0, 0, 21);
    lyraAnchor = new THREE.Vector3(-3, 0, 16);
  } else if (levelId === 'hourglass') {
    chapter = 6;
    skyZenithDay = 0x181f38;
    skyHorizonDay = 0x35446b;
    fogColorDay = 0x222a45;
    fogDensity = 0.0062;

    const mainIsland = createFloatingIsland(tex, { radius: 34, depth: 36, surface: 'marble', goldRim: true });
    group.add(mainIsland);
    platforms.push({ shape: 'circle', cx: 0, cz: 0, radius: 33.5, y: 0, active: true });

    const core = createHourglassCoreGroup();
    core.group.position.set(0, 0, 0);
    group.add(core.group);
    animatedHooks.push((t) => {
      core.ringA.rotation.y = t * 0.4;
      core.ringA.rotation.x = Math.sin(t * 0.5) * 0.35;
      core.ringB.rotation.z = -t * 0.65;
      core.crystal.rotation.y = t * 0.9;
    });

    // Shifting Laboratory Pillars that move when player isn't looking / periodically!
    const shiftPillars: THREE.Mesh[] = [];
    for (let i = 0; i < 6; i++) {
      const p = new THREE.Mesh(
        new THREE.BoxGeometry(2.2, 5.5, 2.2),
        new THREE.MeshStandardMaterial({ map: tex.runeStone, emissive: 0x2e8da3, emissiveIntensity: 0.18 })
      );
      const a = (i / 6) * Math.PI * 2;
      p.position.set(Math.cos(a) * 14, 2.75, Math.sin(a) * 14);
      group.add(p);
      shiftPillars.push(p);
    }
    animatedHooks.push((t) => {
      shiftPillars.forEach((p, idx) => {
        const a = (idx / 6) * Math.PI * 2 + Math.floor(t / 7) * 0.52;
        const targetX = Math.cos(a) * (13 + (idx % 2) * 3);
        const targetZ = Math.sin(a) * (13 + (idx % 2) * 3);
        p.position.x = THREE.MathUtils.lerp(p.position.x, targetX, 0.05);
        p.position.z = THREE.MathUtils.lerp(p.position.z, targetZ, 0.05);
      });
    });

    // East Lab Audio Crystal
    const audioCrystal = makeGlowingOrb(0x6aeaff, 0.42);
    audioCrystal.position.set(17, 1.3, 0);
    group.add(audioCrystal);
    interactives.push({
      id: 'hg_audio_crystal',
      label: "Activate Keeper's Audio Crystal",
      sublabel: 'Shifting East Lab',
      kind: 'collectible',
      position: new THREE.Vector3(17, 0, 0),
      radius: 3.2,
      mesh: audioCrystal,
      actionId: 'play_keeper_audio',
    });

    // Chamber of Origin (North Altar revealing Lyra is the First Keeper's daughter!)
    const originOrb = makeGlowingOrb(0xffe08a, 0.52);
    originOrb.position.set(0, 1.4, -22);
    group.add(originOrb);
    interactives.push({
      id: 'hg_origin_chamber',
      label: 'Enter Chamber of Origin',
      sublabel: 'Uncover the Truth of Lyra',
      kind: 'puzzle',
      position: new THREE.Vector3(0, 0, -22),
      radius: 3.5,
      mesh: originOrb,
      actionId: 'trigger_origin_truth',
    });

    const portal7 = makePortalGate('Ascend to The Fracture', 0xff627d);
    portal7.position.set(0, 0, -31);
    group.add(portal7);
    interactives.push({
      id: 'portal_ch7',
      label: 'Step into Chapter VII — The Fracture',
      kind: 'portal',
      position: new THREE.Vector3(0, 0, -31),
      radius: 3.5,
      mesh: portal7,
      actionId: 'travel_fracture',
    });

    bossSpec = {
      id: 'hollow_experiment',
      name: 'The Hollow Experiment',
      title: 'Failed Vessel of Memory',
      position: new THREE.Vector3(0, 0, -14),
      arenaCenter: new THREE.Vector3(0, 0, -14),
      arenaRadius: 16,
      maxHp: 420,
      maxStagger: 150,
      weakPoints: [],
    };
    mobSpawns.push(
      { id: 'hg_wisp_1', kind: 'hollow_wisp', position: new THREE.Vector3(-14, 0, 4), patrolRadius: 5, maxHp: 75 },
      { id: 'hg_stalker_1', kind: 'shadow_stalker', position: new THREE.Vector3(12, 0, -12), patrolRadius: 6, maxHp: 85 }
    );
    spawnPos = new THREE.Vector3(0, 0, 22);
    lyraAnchor = new THREE.Vector3(-3, 0, 17);
  } else if (levelId === 'fracture') {
    chapter = 7;
    skyZenithDay = 0x0c0b16;
    skyHorizonDay = 0x3b2238;
    fogColorDay = 0x261a2e;
    fogDensity = 0.0052;

    // Shattered Ashbourne floating fragments across a black sky!
    const shardA = createFloatingIsland(tex, { radius: 20, depth: 24, surface: 'marble', goldRim: true });
    group.add(shardA);
    platforms.push({ shape: 'circle', cx: 0, cz: 0, radius: 19.5, y: 0, active: true });

    const shardB = createFloatingIsland(tex, { radius: 16, depth: 22, surface: 'grass' });
    shardB.position.set(0, 3.5, -36);
    group.add(shardB);
    platforms.push({ shape: 'circle', cx: 0, cz: -36, radius: 15.5, y: 3.5, active: true });

    const bridge = makeSkyBridge(tex, 0, -19, 6.2, 16, 1.8, true);
    group.add(bridge);
    platforms.push({ shape: 'box', cx: 0, cz: -19, w: 6.4, d: 17, y: 1.8, active: true });

    // Inverted floating ruins in background sky!
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const inv = createHouseGroup(tex, { w: 4.5, h: 3, d: 4.5, wallColor: 0x7a7488, roofColor: 0x322b3d, lit: false });
      inv.rotation.z = Math.PI + 0.25;
      inv.position.set(Math.cos(a) * 32, 11 + (i % 3) * 4, Math.sin(a) * 32 - 14);
      group.add(inv);
      animatedHooks.push((t) => {
        inv.position.y += Math.sin(t * 0.8 + i) * 0.006;
      });
    }

    // Remembering Citizen
    const citizen = createNpcRig(tex, { coatColor: 0x944b32, pantsColor: 0x3a3532, skinColor: 0xe3b18f, hairColor: 0xd8cfc4 });
    citizen.position.set(-7, 0, 5);
    group.add(citizen);
    interactives.push({
      id: 'fr_citizens',
      label: 'Speak with Remembering Citizens',
      kind: 'npc',
      position: new THREE.Vector3(-7, 0, 5),
      radius: 3.2,
      mesh: citizen,
      actionId: 'talk_fracture_citizens',
    });

    // Lyra Confession + White Cloak Thread
    const lyraBeacon = makeGlowingOrb(0xffffff, 0.45);
    lyraBeacon.position.set(6, 1.2, 0);
    group.add(lyraBeacon);
    interactives.push({
      id: 'fr_lyra_talk',
      label: 'Listen to Lyra',
      sublabel: '"I don’t want another morning."',
      kind: 'remnant',
      position: new THREE.Vector3(6, 0, 0),
      radius: 3.4,
      mesh: lyraBeacon,
      actionId: 'trigger_lyra_confession',
    });

    const portal8 = makePortalGate('Enter The Heart of Dawn', 0xffd066);
    portal8.position.set(0, 3.5, -49);
    group.add(portal8);
    interactives.push({
      id: 'portal_ch8',
      label: 'Enter Chapter VIII — One Last Morning',
      kind: 'portal',
      position: new THREE.Vector3(0, 3.5, -49),
      radius: 3.5,
      mesh: portal8,
      actionId: 'travel_final_hour',
    });

    bossSpec = {
      id: 'wanderer',
      name: 'The Wanderer',
      title: 'Aeren of an Earlier Loop',
      position: new THREE.Vector3(0, 3.5, -36),
      arenaCenter: new THREE.Vector3(0, 3.5, -36),
      arenaRadius: 15,
      maxHp: 460,
      maxStagger: 160,
      weakPoints: [],
    };
    spawnPos = new THREE.Vector3(0, 0, 14);
    lyraAnchor = new THREE.Vector3(4, 0, 10);
  } else {
    // Chapter 8: final_hour — The Heart of Dawn
    chapter = 8;
    skyZenithDay = 0x160f24;
    skyHorizonDay = 0x8a3d3b;
    fogColorDay = 0x422436;
    fogDensity = 0.0038;

    const mainIsland = createFloatingIsland(tex, { radius: 28, depth: 36, surface: 'marble', goldRim: true });
    group.add(mainIsland);
    platforms.push({ shape: 'circle', cx: 0, cz: 0, radius: 27.5, y: 0, active: true });

    const heart = createHeartOfDawnGroup();
    heart.group.position.set(0, 0, -18);
    group.add(heart.group);
    animatedHooks.push((t) => {
      heart.ringA.rotation.y = t * 0.55;
      heart.ringB.rotation.x = t * 0.7;
      heart.crystal.rotation.y = -t * 1.1;
    });

    const draftL = createWindUpdraftColumn(3.2, 16);
    draftL.position.set(-14, 0, -8);
    const draftR = createWindUpdraftColumn(3.2, 16);
    draftR.position.set(14, 0, -8);
    group.add(draftL, draftR);
    updrafts.push(
      { id: 'fh_up_l', position: new THREE.Vector3(-14, 0, -8), radius: 3.4, height: 16, liftSpeed: 15, mesh: draftL },
      { id: 'fh_up_r', position: new THREE.Vector3(14, 0, -8), radius: 3.4, height: 16, liftSpeed: 15, mesh: draftR }
    );

    const approachBeacon = makeGlowingOrb(0xfff0b3, 0.5);
    approachBeacon.position.set(0, 1.3, 6);
    group.add(approachBeacon);
    interactives.push({
      id: 'fh_approach_heart',
      label: 'Face The First Keeper',
      kind: 'object',
      position: new THREE.Vector3(0, 0, 6),
      radius: 3.4,
      mesh: approachBeacon,
      actionId: 'confront_first_keeper',
    });

    const heartChoiceBeacon = makeGlowingOrb(0xffb84d, 0.65);
    heartChoiceBeacon.position.set(0, 1.5, -18);
    group.add(heartChoiceBeacon);
    interactives.push({
      id: 'fh_heart_choice',
      label: 'Decide the Fate of the Heart of Dawn',
      sublabel: 'Final Choice · 3 Endings',
      kind: 'shrine',
      position: new THREE.Vector3(0, 0, -18),
      radius: 4.5,
      mesh: heartChoiceBeacon,
      actionId: 'choose_heart_ending',
    });

    bossSpec = {
      id: 'first_keeper',
      name: 'The First Keeper',
      title: 'Architect of Elarion',
      position: new THREE.Vector3(0, 0, -10),
      arenaCenter: new THREE.Vector3(0, 0, -8),
      arenaRadius: 19,
      maxHp: 560,
      maxStagger: 180,
      weakPoints: [],
    };
    spawnPos = new THREE.Vector3(0, 0, 20);
    lyraAnchor = new THREE.Vector3(-4, 0, 15);
  }

  return {
    levelId,
    chapter,
    group,
    spawnPos,
    spawnYaw,
    lyraAnchor,
    skyZenithDay,
    skyHorizonDay,
    fogColorDay,
    fogDensity,
    platforms,
    updrafts,
    colliders,
    interactives,
    recallables,
    echoNodes,
    pulseRevealedMeshes,
    mobSpawns,
    bossSpec,
    interiors,
    waterMesh,
    cloudSeaMesh,
    animatedHooks,
  };
}
