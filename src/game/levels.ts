import * as THREE from 'three';
import { ChapterId, LevelId } from '../types/game';
import {
  createBroadleafTree,
  createClockTowerGroup,
  createFreightCarGroup,
  createGarageGroup,
  createHourglassCoreGroup,
  createHouseGroup,
  createLanternPost,
  createLighthouseGroup,
  createNpcRig,
  createObservatoryGroup,
  createPineTree,
  createStylisedRock,
  createWildflowerCluster,
} from './models';
import { ProceduralTextureSet } from './textures';

export interface ColliderBox {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  maxY?: number;
}

export interface InteractiveEntity {
  id: string;
  label: string;
  sublabel?: string;
  kind: 'npc' | 'object' | 'puzzle' | 'collectible' | 'portal' | 'dog';
  position: THREE.Vector3;
  radius: number;
  mesh: THREE.Object3D;
  requiresAbility?: 'recall' | 'pulse' | 'instinct' | 'echo' | 'dog_interact';
  hiddenUntilPulse?: boolean;
  hiddenUntilInstinct?: boolean;
  actionId: string;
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
  bridgeWalkable?: { minX: number; maxX: number; minZ: number; maxZ: number; y: number };
}

export interface EchoTrailNode {
  position: THREE.Vector3;
  mesh: THREE.Object3D;
}

export interface LevelInstance {
  levelId: LevelId;
  chapter: ChapterId;
  group: THREE.Group;
  spawnPos: THREE.Vector3;
  spawnYaw: number;
  skyColor: number;
  fogColor: number;
  fogDensity: number;
  keyLightColor: number;
  keyLightIntensity: number;
  keyLightPos: THREE.Vector3;
  hemiSky: number;
  hemiGround: number;
  hemiIntensity: number;
  getHeight: (x: number, z: number) => number;
  colliders: ColliderBox[];
  interactives: InteractiveEntity[];
  recallables: RecallableObject[];
  echoNodes: EchoTrailNode[];
  pulseRevealedWalkables: Array<{ minX: number; maxX: number; minZ: number; maxZ: number; y: number; mesh: THREE.Object3D }>;
  boundsRadius: number;
  waterMesh?: THREE.Mesh;
  weatherType: 'none' | 'lanterns' | 'mist' | 'rain' | 'temporal_motes';
  animatedHooks: Array<(elapsed: number, dt: number) => void>;
}

function addBoxCollider(colliders: ColliderBox[], cx: number, cz: number, w: number, d: number, maxY = 10): void {
  colliders.push({
    minX: cx - w / 2,
    maxX: cx + w / 2,
    minZ: cz - d / 2,
    maxZ: cz + d / 2,
    maxY,
  });
}

function createTerrainMesh(
  size: number,
  segments: number,
  getHeight: (x: number, z: number) => number,
  material: THREE.Material
): THREE.Mesh {
  const geo = new THREE.PlaneGeometry(size, size, segments, segments);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    pos.setY(i, getHeight(x, z));
  }
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, material);
  mesh.receiveShadow = true;
  return mesh;
}

function addSkyAndBackdrop(
  group: THREE.Group,
  tex: ProceduralTextureSet,
  zenithHex: number,
  horizonHex: number,
  mountainHex: number,
  clouds: boolean,
  animatedHooks: LevelInstance['animatedHooks']
): void {
  // Gradient Sky Dome
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      topColor: { value: new THREE.Color(zenithHex) },
      bottomColor: { value: new THREE.Color(horizonHex) },
    },
    vertexShader: `
      varying vec3 vWorldPosition;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPosition = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 bottomColor;
      varying vec3 vWorldPosition;
      void main() {
        float h = normalize(vWorldPosition).y;
        float t = pow(clamp(h * 1.15 + 0.08, 0.0, 1.0), 0.72);
        gl_FragColor = vec4(mix(bottomColor, topColor, t), 1.0);
      }
    `,
  });
  const skyDome = new THREE.Mesh(new THREE.SphereGeometry(195, 24, 16), skyMat);
  group.add(skyDome);

  // Layered Distant Mountain Peaks Ring
  const peakMat = new THREE.MeshStandardMaterial({
    color: mountainHex,
    roughness: 0.92,
    flatShading: true,
  });
  for (let i = 0; i < 22; i++) {
    const a = (i / 22) * Math.PI * 2;
    const dist = 86 + (i % 3) * 14;
    const h = 24 + (i % 5) * 9;
    const rad = 14 + (i % 4) * 4;
    const peak = new THREE.Mesh(new THREE.ConeGeometry(rad, h, 6), peakMat);
    peak.position.set(Math.cos(a) * dist, h * 0.42, Math.sin(a) * dist);
    peak.rotation.y = i * 0.6;
    group.add(peak);
  }

  // Soft Stylized Fluffy Cloud Ring
  if (clouds) {
    const cloudGroup = new THREE.Group();
    const spriteMat = new THREE.SpriteMaterial({
      map: tex.cloud,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
    });
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const sp = new THREE.Sprite(spriteMat);
      const dist = 92 + (i % 3) * 18;
      sp.position.set(Math.cos(a) * dist, 28 + (i % 4) * 5, Math.sin(a) * dist);
      sp.scale.set(28 + (i % 3) * 8, 13 + (i % 2) * 4, 1);
      cloudGroup.add(sp);
    }
    group.add(cloudGroup);
    animatedHooks.push((_, dt) => {
      cloudGroup.rotation.y += dt * 0.008;
    });
  }
}

function addVolumetricSunbeam(group: THREE.Group, x: number, y: number, z: number, color = 0xffe4a8): void {
  const beam = new THREE.Mesh(
    new THREE.ConeGeometry(7.5, 28, 16, 1, true),
    new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.075,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  beam.position.set(x, y, z);
  beam.rotation.z = -0.32;
  beam.rotation.x = 0.2;
  group.add(beam);
}

function addPerimeterScenery(
  group: THREE.Group,
  tex: ProceduralTextureSet,
  getHeight: (x: number, z: number) => number,
  innerRadius: number,
  outerRadius: number,
  count: number,
  pineTint = 0x3b7849,
  oakTint = 0x5c9644,
  animatedHooks?: LevelInstance['animatedHooks']
): void {
  const swayTargets: THREE.Object3D[] = [];
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2 + (i % 3) * 0.14;
    const dist = innerRadius + (((i * 37) % 100) / 100) * (outerRadius - innerRadius);
    const x = Math.cos(angle) * dist;
    const z = Math.sin(angle) * dist;
    const y = getHeight(x, z);
    const tree =
      i % 4 === 0
        ? createBroadleafTree(tex, 0.9 + ((i * 13) % 35) / 100, oakTint)
        : createPineTree(tex, 0.85 + ((i * 19) % 45) / 100, pineTint);
    tree.position.set(x, y - 0.12, z);
    tree.rotation.y = i * 1.1;
    group.add(tree);
    if (i % 3 === 0) swayTargets.push(tree);
  }

  // Mossy boulders & wildflowers scattered near inner perimeter
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2 + 0.2;
    const dist = innerRadius - 4 + (i % 5) * 2.5;
    const x = Math.cos(a) * dist;
    const z = Math.sin(a) * dist;
    const y = getHeight(x, z);
    if (i % 2 === 0) {
      const rock = createStylisedRock(tex, 0.7 + (i % 3) * 0.35, true);
      rock.position.set(x, y - 0.1, z);
      rock.rotation.y = i * 0.8;
      group.add(rock);
    } else {
      const fl = createWildflowerCluster(i);
      fl.position.set(x, y, z);
      group.add(fl);
      swayTargets.push(fl);
    }
  }

  if (animatedHooks && swayTargets.length > 0) {
    animatedHooks.push((elapsed) => {
      for (let i = 0; i < swayTargets.length; i++) {
        swayTargets[i].rotation.z = Math.sin(elapsed * 1.6 + i) * 0.025;
      }
    });
  }
}

function makeCollectibleMesh(kind: 'photograph' | 'recording' | 'shard'): THREE.Group {
  const g = new THREE.Group();
  const color = kind === 'shard' ? 0x5ee6ff : kind === 'recording' ? 0xffb347 : 0xfff0c8;
  const mat = new THREE.MeshStandardMaterial({
    color,
    emissive: color,
    emissiveIntensity: 1.1,
    roughness: 0.2,
    metalness: 0.4,
  });
  const body = new THREE.Mesh(
    kind === 'shard' ? new THREE.OctahedronGeometry(0.3, 0) : new THREE.BoxGeometry(0.4, 0.26, 0.14),
    mat
  );
  body.position.y = 0.48;
  const halo = new THREE.Mesh(
    new THREE.RingGeometry(0.34, 0.46, 24),
    new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, transparent: true, opacity: 0.65 })
  );
  halo.rotation.x = -Math.PI / 2;
  halo.position.y = 0.05;
  g.add(body, halo);
  return g;
}

function makeEchoNodeMesh(): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ color: 0xffcd63, transparent: true, opacity: 0.88 });
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.3, 0.5, 22), mat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.06;
  const orb = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 12), mat);
  orb.position.y = 0.58;
  g.add(ring, orb);
  g.visible = false;
  return g;
}

function makePortalMarker(color = 0x5ee4ff): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color,
    emissive: color,
    emissiveIntensity: 1.5,
    roughness: 0.2,
  });
  const archL = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 3.2, 12), mat);
  archL.position.set(-1.35, 1.6, 0);
  const archR = archL.clone();
  archR.position.x = 1.35;
  const lintel = new THREE.Mesh(new THREE.CapsuleGeometry(0.14, 2.7, 6, 10), mat);
  lintel.rotation.z = Math.PI / 2;
  lintel.position.set(0, 3.25, 0);
  const pad = new THREE.Mesh(
    new THREE.RingGeometry(1.15, 1.55, 28),
    new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, transparent: true, opacity: 0.72 })
  );
  pad.rotation.x = -Math.PI / 2;
  pad.position.y = 0.06;
  g.add(archL, archR, lintel, pad);
  return g;
}

export function buildLevel(
  levelId: LevelId,
  chapter: ChapterId,
  tex: ProceduralTextureSet
): LevelInstance {
  const group = new THREE.Group();
  const colliders: ColliderBox[] = [];
  const interactives: InteractiveEntity[] = [];
  const recallables: RecallableObject[] = [];
  const echoNodes: EchoTrailNode[] = [];
  const pulseRevealedWalkables: LevelInstance['pulseRevealedWalkables'] = [];
  const animatedHooks: LevelInstance['animatedHooks'] = [];

  let spawnPos = new THREE.Vector3(0, 0, 26);
  let spawnYaw = Math.PI;
  let skyColor = 0x8cc7ec;
  let fogColor = 0xdde8f2;
  let fogDensity = 0.008;
  let keyLightColor = 0xffe2b5;
  let keyLightIntensity = 2.1;
  const keyLightPos = new THREE.Vector3(45, 58, 32);
  let hemiSky = 0x99d6ff;
  let hemiGround = 0x5c4f3d;
  let hemiIntensity = 0.88;
  let boundsRadius = 62;
  let weatherType: LevelInstance['weatherType'] = 'none';
  let waterMesh: THREE.Mesh | undefined;

  let getHeight = (x: number, z: number): number => {
    const r = Math.hypot(x, z);
    const rim = Math.max(0, r - 48) * 0.28;
    return Math.sin(x * 0.06) * Math.cos(z * 0.06) * 0.45 + rim;
  };

  if (levelId === 'ashbourne' || levelId === 'ashbourne_dawn') {
    const isDawn = levelId === 'ashbourne_dawn';
    skyColor = isDawn ? 0x7da2c7 : 0x6cb8eb;
    fogColor = isDawn ? 0xf2ccb2 : 0xe8d5b8;
    fogDensity = 0.0078;
    keyLightColor = isDawn ? 0xffd5b0 : 0xffe1a8;
    keyLightIntensity = isDawn ? 1.85 : 2.25;
    hemiSky = isDawn ? 0xa3c2e6 : 0x8bd1ff;
    hemiGround = 0x625742;
    hemiIntensity = 0.92;
    weatherType = isDawn ? 'temporal_motes' : 'lanterns';
    spawnPos = new THREE.Vector3(-18, 0, 22);
    spawnYaw = 0.4;

    addSkyAndBackdrop(
      group,
      tex,
      isDawn ? 0x4c6e9c : 0x3b91d6,
      isDawn ? 0xffcfa6 : 0xffe4bd,
      isDawn ? 0x576985 : 0x5d7a94,
      true,
      animatedHooks
    );
    addVolumetricSunbeam(group, 14, 14, -6, 0xffdf9e);

    getHeight = (x, z) => {
      const distSq = x * x + z * z;
      if (distSq < 34 * 34) return 0;
      const r = Math.sqrt(distSq);
      return Math.max(0, r - 34) * 0.26 + Math.sin(x * 0.08) * 0.5;
    };

    const grassMat = new THREE.MeshStandardMaterial({
      map: tex.grass,
      bumpMap: tex.grassBump,
      bumpScale: 0.04,
      color: isDawn ? 0x769963 : 0x86ab58,
      roughness: 0.88,
    });
    group.add(createTerrainMesh(175, 56, getHeight, grassMat));

    // Cobblestone Plaza & Roads
    const roadMat = new THREE.MeshStandardMaterial({
      map: tex.cobble,
      bumpMap: tex.cobbleBump,
      bumpScale: 0.06,
      color: 0xa2a5ad,
      roughness: 0.8,
    });
    const plaza = new THREE.Mesh(new THREE.CylinderGeometry(16.5, 16.5, 0.09, 36), roadMat);
    plaza.position.set(0, 0.02, 0);
    plaza.receiveShadow = true;
    const roadA = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.08, 56), roadMat);
    roadA.position.set(0, 0.02, 4);
    roadA.receiveShadow = true;
    const roadB = new THREE.Mesh(new THREE.BoxGeometry(48, 0.08, 5.8), roadMat);
    roadB.position.set(-2, 0.02, 16);
    roadB.receiveShadow = true;
    group.add(plaza, roadA, roadB);

    const clockTower = createClockTowerGroup(tex);
    clockTower.position.set(0, 0, -10);
    group.add(clockTower);
    addBoxCollider(colliders, 0, -10, 4.8, 4.8, 15);

    const vaneHouse = createHouseGroup(tex, { w: 7, h: 3.4, d: 6, wallColor: 0xa87d56, roofColor: 0x5c372d });
    vaneHouse.position.set(-20, 0, 26);
    vaneHouse.rotation.y = Math.PI * 0.82;
    group.add(vaneHouse);
    addBoxCollider(colliders, -20, 26, 7.2, 6.2, 6);

    const bowl = new THREE.Mesh(
      new THREE.CylinderGeometry(0.34, 0.38, 0.16, 16),
      new THREE.MeshStandardMaterial({ color: 0xd4523b, roughness: 0.35 })
    );
    bowl.position.set(-16.2, 0.08, 23.2);
    group.add(bowl);

    const garage = createGarageGroup(tex);
    garage.position.set(-21, 0, 4);
    garage.rotation.y = Math.PI / 2;
    group.add(garage);
    addBoxCollider(colliders, -21, 4, 7.5, 9.5, 6);

    const cafe = createHouseGroup(tex, { w: 8, h: 3.8, d: 6.5, wallColor: 0xc26c47, roofColor: 0x354454 });
    cafe.position.set(19, 0, 4);
    cafe.rotation.y = -Math.PI / 2;
    group.add(cafe);
    addBoxCollider(colliders, 19, 4, 7.2, 8.2, 6);

    const chapel = createHouseGroup(tex, { w: 6.5, h: 4.5, d: 9, wallColor: 0xded4c3, roofColor: 0x3d4d5e });
    chapel.position.set(17, 0, -17);
    chapel.rotation.y = -0.35;
    group.add(chapel);
    addBoxCollider(colliders, 17, -17, 7.5, 9.5, 8);

    const hall = createHouseGroup(tex, { w: 9, h: 4.2, d: 7, wallColor: 0x99866f, roofColor: 0x523c34 });
    hall.position.set(-18, 0, -17);
    hall.rotation.y = 0.4;
    group.add(hall);
    addBoxCollider(colliders, -18, -17, 9, 7, 7);

    // Lakeside Pier & Reflective Water
    const pier = new THREE.Mesh(
      new THREE.BoxGeometry(4.6, 0.32, 12),
      new THREE.MeshStandardMaterial({ map: tex.wood, bumpMap: tex.woodBump, bumpScale: 0.05, color: 0x855a3a, roughness: 0.8 })
    );
    pier.position.set(18, 0.2, 24);
    group.add(pier);
    waterMesh = new THREE.Mesh(
      new THREE.CircleGeometry(24, 32),
      new THREE.MeshStandardMaterial({ color: 0x2a6e8f, roughness: 0.1, metalness: 0.48 })
    );
    waterMesh.rotation.x = -Math.PI / 2;
    waterMesh.position.set(24, 0.04, 30);
    group.add(waterMesh);

    // Wildflower accents inside town borders
    for (const [fx, fz, fv] of [
      [-14, 21, 0],
      [-12, 25, 1],
      [13, 10, 2],
      [13, -2, 3],
      [-7, -10, 1],
      [7, -10, 0],
      [13, -15, 2],
      [-12, 8, 3],
    ] as Array<[number, number, number]>) {
      const fl = createWildflowerCluster(fv);
      fl.position.set(fx, 0, fz);
      group.add(fl);
    }

    for (const [lx, lz] of [
      [-6, 8],
      [6, 8],
      [-6, -6],
      [6, -6],
      [15, 19],
      [-14, 19],
    ]) {
      const lp = createLanternPost(true);
      lp.position.set(lx, 0, lz);
      group.add(lp);
    }

    addPerimeterScenery(
      group,
      tex,
      getHeight,
      36,
      68,
      64,
      isDawn ? 0x356947 : 0x3c7d48,
      isDawn ? 0x628f4d : 0x6da649,
      animatedHooks
    );

    const mara = createNpcRig(tex, { coatColor: 0x7c5c82, pantsColor: 0x393c44, skinColor: 0xe6be9f, hairColor: 0xd9dde0 });
    mara.position.set(4.2, 0, -5.5);
    mara.rotation.y = -0.5;
    group.add(mara);

    const clara = createNpcRig(tex, { coatColor: 0xb35642, pantsColor: 0x333742, skinColor: 0xe8b899, hairColor: 0x5c3624, apron: true });
    clara.position.set(13.5, 0, 5.2);
    clara.rotation.y = -Math.PI / 2;
    group.add(clara);

    const hollis = createNpcRig(tex, { coatColor: 0x364a66, pantsColor: 0x2a2e38, skinColor: 0xe2af90, hairColor: 0x999ca3, hatColor: 0x2c3340 });
    hollis.position.set(-5.2, 0, 1.5);
    hollis.rotation.y = 0.8;
    group.add(hollis);

    const leo = createNpcRig(tex, { coatColor: 0xd98a3b, pantsColor: 0x3c5373, skinColor: 0xe8be9e, hairColor: 0x452d20, scale: 0.72 });
    leo.position.set(-10.5, 0, 14.5);
    leo.rotation.y = 0.6;
    group.add(leo);

    interactives.push(
      { id: 'int_mara', label: 'Talk to Mara Whitlock', sublabel: 'Town Archivist', kind: 'npc', position: mara.position.clone(), radius: 3.2, mesh: mara, actionId: isDawn ? 'mara_ch7' : 'mara_ch1' },
      { id: 'int_clara', label: 'Talk to Clara Mercer', sublabel: 'Timberline Cafe', kind: 'npc', position: clara.position.clone(), radius: 3.2, mesh: clara, actionId: isDawn ? 'clara_ch7' : 'clara_ch1' },
      { id: 'int_hollis', label: 'Talk to Mayor Hollis', sublabel: 'Town Square', kind: 'npc', position: hollis.position.clone(), radius: 3.2, mesh: hollis, actionId: 'hollis_ch1' },
      { id: 'int_leo', label: 'Talk to Leo Finch', sublabel: 'Neighborhood', kind: 'npc', position: leo.position.clone(), radius: 3.0, mesh: leo, actionId: 'leo_ch1' },
      { id: 'int_clock', label: 'Inspect Square Clock Panel', sublabel: 'Stuck at 11:47', kind: 'puzzle', position: new THREE.Vector3(0, 1, -7.2), radius: 3.2, mesh: clockTower, actionId: 'inspect_clock' }
    );

    if (!isDawn) {
      const photoMesh = makeCollectibleMesh('photograph');
      photoMesh.position.set(22, 0, -21);
      group.add(photoMesh);

      const lanternMarker = makePortalMarker(0xffb44d);
      lanternMarker.position.set(18, 0.25, 28);
      group.add(lanternMarker);

      interactives.push(
        { id: 'int_bowl', label: 'Feed Morrow', sublabel: 'Vane House Porch', kind: 'object', position: bowl.position.clone(), radius: 3.0, mesh: bowl, actionId: 'feed_morrow' },
        { id: 'int_garage_bay', label: 'Check Garage Workbay', sublabel: 'Vane’s Garage', kind: 'object', position: new THREE.Vector3(-16.2, 1, 4), radius: 3.6, mesh: garage, actionId: 'check_garage' },
        { id: 'int_photo_1998', label: 'Pick up 1998 Photograph', sublabel: 'Behind the Chapel', kind: 'collectible', position: photoMesh.position.clone(), radius: 3.0, mesh: photoMesh, actionId: 'collect_photo_1998' },
        { id: 'int_lantern_pier', label: 'Begin Lantern Festival', sublabel: 'Advances to 11:47 PM', kind: 'portal', position: lanternMarker.position.clone(), radius: 3.5, mesh: lanternMarker, actionId: 'trigger_lantern_festival' }
      );
    } else {
      const tapeMesh = makeCollectibleMesh('recording');
      tapeMesh.position.set(-16.2, 0.6, 4);
      group.add(tapeMesh);

      const benchPos = new THREE.Vector3(16, 0.3, 21);
      const bench = new THREE.Mesh(
        new THREE.BoxGeometry(2.3, 0.72, 0.85),
        new THREE.MeshStandardMaterial({ map: tex.wood, color: 0x7d573b, roughness: 0.8 })
      );
      bench.position.copy(benchPos);
      group.add(bench);

      const hourGate = makePortalMarker(0x5ae2ff);
      hourGate.position.set(20, 0, -25);
      group.add(hourGate);

      interactives.push(
        { id: 'int_ch7_tape', label: 'Play Daniel’s Final Recording', sublabel: 'Vane’s Garage', kind: 'collectible', position: tapeMesh.position.clone(), radius: 3.5, mesh: tapeMesh, actionId: 'play_daniel_final' },
        { id: 'int_ch7_bench', label: 'Place Clara’s Last Letter', sublabel: 'Lakeside Memorial Bench', kind: 'object', position: benchPos, radius: 3.2, mesh: bench, actionId: 'place_clara_letter' },
        { id: 'int_ch7_porch', label: 'Rest on Vane Porch with Morrow', sublabel: 'Before We Forget', kind: 'dog', position: new THREE.Vector3(-17, 0.5, 23), radius: 3.4, mesh: vaneHouse, actionId: 'before_we_forget' },
        { id: 'int_ch7_gate', label: 'Enter The Hourglass Facility', sublabel: 'Chapter VIII — 11:47', kind: 'portal', position: hourGate.position.clone(), radius: 3.8, mesh: hourGate, actionId: 'enter_chapter_8' }
      );
    }
  } else if (levelId === 'greyline') {
    skyColor = 0x7393b0;
    fogColor = 0xa9c1d4;
    fogDensity = 0.011;
    keyLightColor = 0xffe4c4;
    keyLightIntensity = 1.78;
    hemiSky = 0x9ec0de;
    hemiGround = 0x4b4a4d;
    hemiIntensity = 0.85;
    weatherType = 'mist';
    spawnPos = new THREE.Vector3(0, 0, 32);
    spawnYaw = 0;

    addSkyAndBackdrop(group, tex, 0x4b7096, 0xc3d8e8, 0x4e6478, true, animatedHooks);

    getHeight = (x, z) => {
      const canyon = Math.max(0, Math.abs(x) - 14) * 0.65;
      const hill = z < -18 ? 0 : Math.sin(z * 0.05) * 0.25;
      return canyon + hill;
    };

    const groundMat = new THREE.MeshStandardMaterial({
      map: tex.rock,
      bumpMap: tex.rockBump,
      bumpScale: 0.08,
      color: 0x788087,
      roughness: 0.88,
    });
    group.add(createTerrainMesh(165, 52, getHeight, groundMat));

    // Gravel rail ballast strip
    const ballast = new THREE.Mesh(
      new THREE.BoxGeometry(5.2, 0.08, 94),
      new THREE.MeshStandardMaterial({ map: tex.cobble, color: 0x6f6c68, roughness: 0.92 })
    );
    ballast.position.set(0, 0.02, -4);
    ballast.receiveShadow = true;
    group.add(ballast);

    const railMat = new THREE.MeshStandardMaterial({ color: 0x6e7882, roughness: 0.3, metalness: 0.85 });
    const tieMat = new THREE.MeshStandardMaterial({ map: tex.wood, bumpMap: tex.woodBump, bumpScale: 0.05, color: 0x5c412d, roughness: 0.85 });
    for (const rx of [-1.05, 1.05]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.16, 92), railMat);
      rail.position.set(rx, 0.14, -4);
      group.add(rail);
    }
    for (let z = -44; z <= 36; z += 1.35) {
      const tie = new THREE.Mesh(new THREE.BoxGeometry(3.3, 0.12, 0.36), tieMat);
      tie.position.set(0, 0.06, z);
      group.add(tie);
    }

    const station = createHouseGroup(tex, { w: 7, h: 3.5, d: 5.5, wallColor: 0x876952, roofColor: 0x3b4552 });
    station.position.set(-8.5, 0, 18);
    station.rotation.y = Math.PI / 2;
    group.add(station);
    addBoxCollider(colliders, -8.5, 18, 6.2, 7.5, 6);

    const car1 = createFreightCarGroup(tex, 0x8f3f33);
    car1.position.set(5.5, 0, 10);
    const car2 = createFreightCarGroup(tex, 0x3e5c70);
    car2.position.set(5.5, 0, -1);
    group.add(car1, car2);
    addBoxCollider(colliders, 5.5, 10, 3.3, 9.2, 4);
    addBoxCollider(colliders, 5.5, -1, 3.3, 9.2, 4);

    // North Tunnel Arch with stone piers
    const tunnelArch = new THREE.Mesh(
      new THREE.TorusGeometry(4.4, 1.35, 12, 22, Math.PI),
      new THREE.MeshStandardMaterial({ map: tex.rock, bumpMap: tex.rockBump, bumpScale: 0.08, color: 0x5e626b, roughness: 0.9 })
    );
    tunnelArch.position.set(0, 0.3, -12);
    group.add(tunnelArch);

    // Recallable boulder barrier
    const rockslideGroup = new THREE.Group();
    for (let i = 0; i < 6; i++) {
      const r = createStylisedRock(tex, 0.85 + (i % 3) * 0.25, i % 2 === 0);
      r.position.set((i - 2.5) * 1.15, (i % 2) * 0.65, (i % 2) * 0.5);
      rockslideGroup.add(r);
    }
    rockslideGroup.position.set(0, 0, -13);
    group.add(rockslideGroup);
    recallables.push({
      id: 'recall_rockslide',
      mesh: rockslideGroup,
      collapsedPos: new THREE.Vector3(0, 0, -13),
      collapsedRot: new THREE.Euler(0, 0, 0),
      restoredPos: new THREE.Vector3(0, 7.5, -13),
      restoredRot: new THREE.Euler(0.3, 0.5, 0.2),
      isRestored: false,
      rewindProgress: 0,
    });

    // Chasm + Recallable Wooden Trestle Bridge
    const chasm = new THREE.Mesh(
      new THREE.PlaneGeometry(18, 9),
      new THREE.MeshStandardMaterial({ color: 0x1e2a36, roughness: 1 })
    );
    chasm.rotation.x = -Math.PI / 2;
    chasm.position.set(0, 0.03, -26.5);
    group.add(chasm);

    const bridgeGroup = new THREE.Group();
    const bridgeDeck = new THREE.Mesh(
      new THREE.BoxGeometry(3.8, 0.36, 9.2),
      new THREE.MeshStandardMaterial({ map: tex.wood, bumpMap: tex.woodBump, bumpScale: 0.05, color: 0x8f6644, roughness: 0.82 })
    );
    bridgeGroup.add(bridgeDeck);
    for (const rx of [-1.75, 1.75]) {
      const railBar = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 9.2), tieMat);
      railBar.position.set(rx, 0.72, 0);
      bridgeGroup.add(railBar);
    }
    bridgeGroup.position.set(0, -1.8, -26.5);
    bridgeGroup.rotation.x = 0.45;
    group.add(bridgeGroup);

    recallables.push({
      id: 'recall_trestle',
      mesh: bridgeGroup,
      collapsedPos: new THREE.Vector3(0, -1.8, -26.5),
      collapsedRot: new THREE.Euler(0.45, 0, 0),
      restoredPos: new THREE.Vector3(0, 0.2, -26.5),
      restoredRot: new THREE.Euler(0, 0, 0),
      isRestored: false,
      rewindProgress: 0,
      bridgeWalkable: { minX: -2.0, maxX: 2.0, minZ: -31.2, maxZ: -21.8, y: 0.38 },
    });

    const mast = new THREE.Mesh(
      new THREE.CylinderGeometry(0.2, 0.44, 9.5, 10),
      new THREE.MeshStandardMaterial({ map: tex.metal, color: 0x8ea0b2, roughness: 0.38, metalness: 0.65 })
    );
    mast.position.set(11.5, 4.75, 22);
    group.add(mast);

    const shard = makeCollectibleMesh('shard');
    shard.position.set(-4.5, 0, -17);
    group.add(shard);

    const portal = makePortalMarker(0x70d6ff);
    portal.position.set(0, 0, -37);
    group.add(portal);

    addPerimeterScenery(group, tex, getHeight, 18, 46, 54, 0x345c4c, 0x527a57, animatedHooks);

    interactives.push(
      { id: 'int_ticket', label: 'Inspect Ticket Office Desk', sublabel: 'Greyline Station', kind: 'object', position: new THREE.Vector3(-4.5, 0.5, 18), radius: 3.4, mesh: station, actionId: 'greyline_station' },
      { id: 'int_tunnel_trap', label: 'Examine Rockslide', sublabel: 'North Tunnel', kind: 'puzzle', position: new THREE.Vector3(0, 0.8, -10), radius: 3.8, mesh: rockslideGroup, actionId: 'greyline_rockslide' },
      { id: 'int_trestle', label: 'Inspect Collapsed Trestle', sublabel: 'Use Temporal Recall (Q)', kind: 'puzzle', position: new THREE.Vector3(0, 0.5, -20.8), radius: 3.5, mesh: bridgeGroup, requiresAbility: 'recall', actionId: 'greyline_trestle' },
      { id: 'int_relay_mast', label: 'Tune Emergency Radio Mast', sublabel: 'Side Quest: The Forgotten Signal', kind: 'object', position: new THREE.Vector3(11.5, 0.5, 22), radius: 3.5, mesh: mast, actionId: 'sq_forgotten_signal' },
      { id: 'int_greyline_shard', label: 'Collect Temporal Shard', sublabel: 'North Tunnel Resonance', kind: 'collectible', position: shard.position.clone(), radius: 3.0, mesh: shard, actionId: 'collect_shard_greyline' },
      { id: 'int_to_ch3', label: 'Follow Trail to Hollow Pines', sublabel: 'Chapter III', kind: 'portal', position: portal.position.clone(), radius: 3.6, mesh: portal, actionId: 'enter_chapter_3' }
    );
  } else if (levelId === 'hollow_pines') {
    skyColor = 0x5a8c76;
    fogColor = 0x8cc2aa;
    fogDensity = 0.012;
    keyLightColor = 0xebffd2;
    keyLightIntensity = 1.95;
    hemiSky = 0xa8e8c8;
    hemiGround = 0x3f4c36;
    hemiIntensity = 0.9;
    weatherType = 'temporal_motes';
    spawnPos = new THREE.Vector3(0, 0, 34);
    spawnYaw = 0;

    addSkyAndBackdrop(group, tex, 0x3b7862, 0xb8e6c8, 0x3b5c4d, true, animatedHooks);
    addVolumetricSunbeam(group, -6, 14, 4, 0xe8ffb5);
    addVolumetricSunbeam(group, 10, 14, -12, 0xe8ffb5);

    getHeight = (x, z) => {
      const r = Math.hypot(x, z);
      const rim = Math.max(0, r - 44) * 0.35;
      return Math.sin(x * 0.09) * Math.cos(z * 0.09) * 0.65 + rim;
    };

    const forestMat = new THREE.MeshStandardMaterial({
      map: tex.grass,
      bumpMap: tex.grassBump,
      bumpScale: 0.05,
      color: 0x5d8c4a,
      roughness: 0.9,
    });
    group.add(createTerrainMesh(170, 56, getHeight, forestMat));

    for (let i = 0; i < 64; i++) {
      const a = i * 2.39996;
      const rad = 8 + Math.sqrt(i) * 5.2;
      const tx = Math.cos(a) * rad;
      const tz = Math.sin(a) * rad;
      if (Math.abs(tx) < 4.8 && tz > -25 && tz < 36) continue;
      if (Math.hypot(tx - 18, tz + 8) < 6.5) continue;
      if (Math.hypot(tx + 18, tz - 6) < 6.5) continue;
      const tree =
        i % 3 === 0
          ? createBroadleafTree(tex, 0.9 + (i % 3) * 0.18, 0x5c9c48)
          : createPineTree(tex, 0.95 + (i % 4) * 0.2, i % 2 === 0 ? 0x326e42 : 0x41824a);
      tree.position.set(tx, getHeight(tx, tz) - 0.12, tz);
      group.add(tree);
      addBoxCollider(colliders, tx, tz, 1.1, 1.1, 8);
    }

    for (let i = 0; i < 20; i++) {
      const fx = Math.sin(i * 1.9) * 26;
      const fz = Math.cos(i * 1.3) * 26;
      const fl = createWildflowerCluster(i);
      fl.position.set(fx, getHeight(fx, fz), fz);
      group.add(fl);
    }

    const trailPts = [
      new THREE.Vector3(0, 0, 24),
      new THREE.Vector3(-4, 0, 14),
      new THREE.Vector3(-2, 0, 2),
      new THREE.Vector3(4, 0, -10),
      new THREE.Vector3(0, 0, -22),
    ];
    for (const p of trailPts) {
      p.y = getHeight(p.x, p.z);
      const em = makeEchoNodeMesh();
      em.position.copy(p);
      group.add(em);
      echoNodes.push({ position: p, mesh: em });
    }

    const totemGroup = new THREE.Group();
    totemGroup.position.set(16, getHeight(16, -6), -6);
    for (let i = 0; i < 3; i++) {
      const stone = createStylisedRock(tex, 0.9, true);
      stone.position.set((i - 1) * 2.6, 0, 0);
      const rune = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.32, 0),
        new THREE.MeshStandardMaterial({ color: 0xffcd57, emissive: 0xffa82b, emissiveIntensity: 1.6 })
      );
      rune.position.set((i - 1) * 2.6, 1.9, 0.55);
      totemGroup.add(stone, rune);
    }
    group.add(totemGroup);

    const bunker = new THREE.Mesh(
      new THREE.BoxGeometry(4.5, 1.4, 4.5),
      new THREE.MeshStandardMaterial({ map: tex.metal, color: 0x5c6a78, roughness: 0.45, metalness: 0.6 })
    );
    bunker.position.set(0, getHeight(0, -26) + 0.6, -26);
    bunker.castShadow = true;
    group.add(bunker);

    const cabin = createHouseGroup(tex, { w: 5.5, h: 3, d: 4.5, wallColor: 0x73533a, roofColor: 0x3b352d, lit: false });
    cabin.position.set(-20, getHeight(-20, 6), 6);
    cabin.rotation.y = 0.7;
    group.add(cabin);
    addBoxCollider(colliders, -20, 6, 5.8, 4.8, 5);

    const reel = makeCollectibleMesh('recording');
    reel.position.set(0, getHeight(0, -26) + 1.45, -26);
    group.add(reel);

    const portal = makePortalMarker(0x6ad6ff);
    portal.position.set(0, getHeight(0, -36), -36);
    group.add(portal);

    interactives.push(
      { id: 'int_totems', label: 'Attune Forest Totem Stones', sublabel: 'Use Instinct (T) first or Inspect', kind: 'puzzle', position: totemGroup.position.clone(), radius: 4.2, mesh: totemGroup, actionId: 'pines_totems' },
      { id: 'int_bunker', label: 'Open Survey Bunker & Take Reel #07', sublabel: 'Main Objective', kind: 'collectible', position: bunker.position.clone(), radius: 4.0, mesh: bunker, actionId: 'pines_bunker' },
      { id: 'int_cabin_tag', label: 'Recover Rescue Collar Tag', sublabel: 'Side Quest: Footprints in the Pines', kind: 'object', position: new THREE.Vector3(-17.5, getHeight(-17.5, 9), 9), radius: 3.6, mesh: cabin, actionId: 'sq_footprints_pines' },
      { id: 'int_to_ch4', label: 'Descend to Stillwater Lake', sublabel: 'Chapter IV', kind: 'portal', position: portal.position.clone(), radius: 3.8, mesh: portal, actionId: 'enter_chapter_4' }
    );
  } else if (levelId === 'stillwater') {
    skyColor = 0x5c94bd;
    fogColor = 0xb8d9ed;
    fogDensity = 0.0088;
    keyLightColor = 0xffe4bd;
    keyLightIntensity = 2.05;
    hemiSky = 0x99d6ff;
    hemiGround = 0x455e57;
    hemiIntensity = 0.9;
    weatherType = 'mist';
    spawnPos = new THREE.Vector3(-22, 0.5, 22);
    spawnYaw = 0.8;

    addSkyAndBackdrop(group, tex, 0x3b7cb3, 0xc4e2f5, 0x4a708c, true, animatedHooks);

    getHeight = (x, z) => {
      const shoreLine = x * 0.6 - z * 0.4;
      if (shoreLine > 6) return -1.3;
      const r = Math.hypot(x, z);
      const rim = Math.max(0, r - 48) * 0.35;
      return Math.max(0, (6 - shoreLine) * 0.08) + rim;
    };

    const shoreMat = new THREE.MeshStandardMaterial({
      map: tex.grass,
      bumpMap: tex.grassBump,
      bumpScale: 0.04,
      color: 0x6c9c5e,
      roughness: 0.88,
    });
    group.add(createTerrainMesh(170, 56, getHeight, shoreMat));

    waterMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(160, 160, 24, 24),
      new THREE.MeshStandardMaterial({ color: 0x267599, roughness: 0.08, metalness: 0.52, transparent: true, opacity: 0.86 })
    );
    waterMesh.rotation.x = -Math.PI / 2;
    waterMesh.position.y = -0.15;
    group.add(waterMesh);

    const dock = new THREE.Mesh(
      new THREE.BoxGeometry(10, 0.35, 3.8),
      new THREE.MeshStandardMaterial({ map: tex.wood, bumpMap: tex.woodBump, bumpScale: 0.05, color: 0x875f3f, roughness: 0.82 })
    );
    dock.position.set(2, 0.35, 10);
    group.add(dock);

    const boathouse = createHouseGroup(tex, { w: 6.5, h: 3.4, d: 6, wallColor: 0x678399, roofColor: 0x364452 });
    boathouse.position.set(-14, getHeight(-14, 10), 10);
    boathouse.rotation.y = 0.5;
    group.add(boathouse);
    addBoxCollider(colliders, -14, 10, 6.8, 6.4, 6);

    const island = new THREE.Mesh(
      new THREE.CylinderGeometry(8.5, 11.2, 2.2, 20),
      new THREE.MeshStandardMaterial({ map: tex.rock, bumpMap: tex.rockBump, bumpScale: 0.08, color: 0x737980, roughness: 0.88 })
    );
    island.position.set(24, -0.5, -10);
    group.add(island);

    const { group: lighthouse, beam } = createLighthouseGroup(tex);
    lighthouse.position.set(24, 0.6, -10);
    group.add(lighthouse);
    animatedHooks.push((_, dt) => {
      beam.rotation.y += dt * 0.75;
    });

    const pulseBridgeMat = new THREE.MeshStandardMaterial({
      color: 0x5ee6ff,
      emissive: 0x24baff,
      emissiveIntensity: 1.05,
      transparent: true,
      opacity: 0.78,
    });
    const pulseBridge = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.3, 21), pulseBridgeMat);
    pulseBridge.position.set(13, 0.35, 1);
    pulseBridge.rotation.y = -0.56;
    pulseBridge.visible = false;
    group.add(pulseBridge);
    pulseRevealedWalkables.push({
      minX: 4,
      maxX: 22,
      minZ: -10,
      maxZ: 12,
      y: 0.52,
      mesh: pulseBridge,
    });

    const turbineSwitch = new THREE.Mesh(
      new THREE.BoxGeometry(0.9, 1.4, 0.9),
      new THREE.MeshStandardMaterial({ color: 0xdca040, emissive: 0x663d08, roughness: 0.35, metalness: 0.6 })
    );
    turbineSwitch.position.set(20, 1.2, -7);
    group.add(turbineSwitch);

    const tape = makeCollectibleMesh('recording');
    tape.position.set(-10, getHeight(-10, 12) + 0.2, 12);
    group.add(tape);

    const keeperChest = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, 0.7, 0.8),
      new THREE.MeshStandardMaterial({ map: tex.wood, color: 0x825634, roughness: 0.75 })
    );
    keeperChest.position.set(25, 0.95, -4);
    group.add(keeperChest);

    const portal = makePortalMarker(0x6ad6ff);
    portal.position.set(-18, getHeight(-18, -24), -24);
    group.add(portal);

    addPerimeterScenery(group, tex, getHeight, 38, 62, 42, 0x326952, 0x58914f, animatedHooks);

    interactives.push(
      { id: 'int_dock_pulse', label: 'Scan Sunken Boardwalk', sublabel: 'Press G for Temporal Pulse', kind: 'puzzle', position: new THREE.Vector3(6, 0.6, 10), radius: 4.0, mesh: dock, requiresAbility: 'pulse', actionId: 'stillwater_pulse' },
      { id: 'int_lighthouse_switch', label: 'Command Morrow: Activate Turbine', sublabel: 'Press 5 (Dog Interact) or E', kind: 'dog', position: turbineSwitch.position.clone(), radius: 4.2, mesh: turbineSwitch, requiresAbility: 'dog_interact', actionId: 'stillwater_lighthouse' },
      { id: 'int_daniel_tape', label: 'Listen to Daniel Vane’s Tape', sublabel: 'Stillwater Boathouse', kind: 'collectible', position: tape.position.clone(), radius: 3.4, mesh: tape, actionId: 'stillwater_tape' },
      { id: 'int_keeper_journal', label: 'Read Keeper Vance’s Journal', sublabel: 'Side Quest: The Lighthouse Keeper', kind: 'object', position: keeperChest.position.clone(), radius: 3.4, mesh: keeperChest, actionId: 'sq_lighthouse_keeper' },
      { id: 'int_to_ch5', label: 'Ascend Mountain Road to Summit', sublabel: 'Chapter V', kind: 'portal', position: portal.position.clone(), radius: 3.8, mesh: portal, actionId: 'enter_chapter_5' }
    );
  } else if (levelId === 'summit') {
    skyColor = 0x3b507d;
    fogColor = 0x736c8c;
    fogDensity = 0.0098;
    keyLightColor = 0xffc694;
    keyLightIntensity = 1.9;
    hemiSky = 0x8ea6e6;
    hemiGround = 0x453b42;
    hemiIntensity = 0.85;
    weatherType = 'temporal_motes';
    spawnPos = new THREE.Vector3(0, 0, 32);
    spawnYaw = 0;

    addSkyAndBackdrop(group, tex, 0x26396b, 0xf29f79, 0x3b4463, true, animatedHooks);

    getHeight = (x, z) => {
      const r = Math.hypot(x, z);
      if (r < 26) return Math.max(0, (10 - z) * 0.05);
      return Math.max(0, r - 26) * 0.22;
    };

    const rockMat = new THREE.MeshStandardMaterial({
      map: tex.rock,
      bumpMap: tex.rockBump,
      bumpScale: 0.08,
      color: 0x6b707c,
      roughness: 0.86,
    });
    group.add(createTerrainMesh(160, 52, getHeight, rockMat));

    const observatory = createObservatoryGroup(tex);
    observatory.position.set(0, getHeight(0, -16), -16);
    group.add(observatory);
    addBoxCollider(colliders, 0, -16, 12, 12, 12);

    const workshop = createHouseGroup(tex, { w: 6.5, h: 3.3, d: 5.5, wallColor: 0x806955, roofColor: 0x37404d });
    workshop.position.set(-16, getHeight(-16, 6), 6);
    workshop.rotation.y = 0.9;
    group.add(workshop);
    addBoxCollider(colliders, -16, 6, 6.8, 5.8, 6);

    const tower = new THREE.Mesh(
      new THREE.CylinderGeometry(0.25, 0.72, 15, 10),
      new THREE.MeshStandardMaterial({ map: tex.metal, color: 0x8594a3, roughness: 0.35, metalness: 0.7 })
    );
    tower.position.set(16, getHeight(16, 4) + 7.5, 4);
    group.add(tower);

    const pylon = new THREE.Mesh(
      new THREE.BoxGeometry(4.8, 2.8, 1.4),
      new THREE.MeshStandardMaterial({ map: tex.metal, color: 0x526b82, roughness: 0.36, metalness: 0.65 })
    );
    pylon.position.set(0, getHeight(0, -5) + 1.4, -5);
    group.add(pylon);
    recallables.push({
      id: 'recall_summit_gate',
      mesh: pylon,
      collapsedPos: new THREE.Vector3(0, getHeight(0, -5) + 1.4, -5),
      collapsedRot: new THREE.Euler(0, 0, 0),
      restoredPos: new THREE.Vector3(4.8, getHeight(0, -5) + 1.4, -5),
      restoredRot: new THREE.Euler(0, 0.2, 0),
      isRestored: false,
      rewindProgress: 0,
    });

    const wren = createNpcRig(tex, { coatColor: 0xebe8df, pantsColor: 0x2a2f3a, skinColor: 0xe2b699, hairColor: 0xb0b7bf });
    wren.position.set(0, getHeight(0, -8.8), -8.8);
    group.add(wren);

    const blueprint = makeCollectibleMesh('photograph');
    blueprint.position.set(-12.5, getHeight(-12.5, 8) + 0.2, 8);
    group.add(blueprint);

    const portal = makePortalMarker(0x5ee0ff);
    portal.position.set(16, getHeight(16, -20), -20);
    group.add(portal);

    addPerimeterScenery(group, tex, getHeight, 28, 54, 38, 0x2c4b44, 0x4b7054, animatedHooks);

    interactives.push(
      { id: 'int_workshop', label: 'Search Daniel’s Summit Workshop', sublabel: 'Side Quest: A Father’s Workshop', kind: 'collectible', position: blueprint.position.clone(), radius: 3.6, mesh: blueprint, actionId: 'summit_workshop' },
      { id: 'int_conduit', label: 'Reset Observatory Conduit Gate', sublabel: 'Use Temporal Recall (Q)', kind: 'puzzle', position: new THREE.Vector3(0, getHeight(0, -3) + 0.8, -3), radius: 3.8, mesh: pylon, requiresAbility: 'recall', actionId: 'summit_conduit' },
      { id: 'int_wren', label: 'Confront Dr. Silas Wren', sublabel: 'Observatory Entrance', kind: 'npc', position: wren.position.clone(), radius: 3.6, mesh: wren, actionId: 'confront_wren' },
      { id: 'int_to_ch6', label: 'Step Into the Fracturing Valley', sublabel: 'Chapter VI — The Fracture', kind: 'portal', position: portal.position.clone(), radius: 3.8, mesh: portal, actionId: 'enter_chapter_6' }
    );
  } else if (levelId === 'fracture') {
    skyColor = 0x352c5e;
    fogColor = 0x4b427a;
    fogDensity = 0.0125;
    keyLightColor = 0xa8ecff;
    keyLightIntensity = 1.7;
    hemiSky = 0x7bc2ff;
    hemiGround = 0x3b2c4f;
    hemiIntensity = 0.85;
    weatherType = 'rain';
    spawnPos = new THREE.Vector3(-18, 1.5, 22);
    spawnYaw = 0.4;

    addSkyAndBackdrop(group, tex, 0x291e52, 0x4dbde0, 0x382e63, false, animatedHooks);

    getHeight = (x, z) => {
      const r = Math.hypot(x, z);
      if (r < 34) return -0.8;
      return Math.max(0, r - 34) * 0.28;
    };

    const basinMat = new THREE.MeshStandardMaterial({ map: tex.cobble, color: 0x4e5c73, roughness: 0.7 });
    group.add(createTerrainMesh(160, 48, getHeight, basinMat));

    waterMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(140, 140),
      new THREE.MeshStandardMaterial({ color: 0x1d4d6b, roughness: 0.08, metalness: 0.62, transparent: true, opacity: 0.88 })
    );
    waterMesh.rotation.x = -Math.PI / 2;
    waterMesh.position.y = -0.15;
    group.add(waterMesh);

    const padA = new THREE.Mesh(new THREE.BoxGeometry(9, 2.2, 9), new THREE.MeshStandardMaterial({ map: tex.cobble, color: 0x768294 }));
    padA.position.set(-18, 0.2, 22);
    const padB = padA.clone();
    padB.position.set(0, 0.2, 8);
    const padC = padA.clone();
    padC.position.set(0, 0.2, -12);
    group.add(padA, padB, padC);

    const floaters: THREE.Mesh[] = [];
    for (let i = 0; i < 8; i++) {
      const f = new THREE.Mesh(
        new THREE.BoxGeometry(1.5, 2.5, 0.65),
        new THREE.MeshStandardMaterial({ map: tex.wood, color: 0x876f63, emissive: 0x255373, roughness: 0.55 })
      );
      const a = (i / 8) * Math.PI * 2;
      f.position.set(Math.cos(a) * 20, 6 + (i % 3) * 2.5, Math.sin(a) * 20);
      f.rotation.set(i * 0.4, i * 0.7, 0.2);
      group.add(f);
      floaters.push(f);
    }
    animatedHooks.push((elapsed) => {
      floaters.forEach((m, idx) => {
        m.position.y += Math.sin(elapsed * 1.4 + idx) * 0.008;
        m.rotation.y += 0.004;
      });
    });

    const bellTower = createClockTowerGroup(tex);
    bellTower.position.set(0, -0.5, -14);
    bellTower.rotation.z = 0.22;
    group.add(bellTower);
    recallables.push({
      id: 'recall_fracture_bell',
      mesh: bellTower,
      collapsedPos: new THREE.Vector3(0, -0.5, -14),
      collapsedRot: new THREE.Euler(0, 0, 0.22),
      restoredPos: new THREE.Vector3(0, 0.8, -14),
      restoredRot: new THREE.Euler(0, 0, 0),
      isRestored: false,
      rewindProgress: 0,
    });

    const pMat = new THREE.MeshStandardMaterial({ color: 0x6aeaff, emissive: 0x28c4ff, emissiveIntensity: 1.15, transparent: true, opacity: 0.8 });
    const pb1 = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.3, 18), pMat);
    pb1.position.set(-9, 1.15, 15);
    pb1.rotation.y = -0.68;
    pb1.visible = false;
    const pb2 = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.3, 14), pMat);
    pb2.position.set(0, 1.15, -2);
    pb2.visible = false;
    group.add(pb1, pb2);
    pulseRevealedWalkables.push(
      { minX: -18, maxX: 4, minZ: 4, maxZ: 24, y: 1.32, mesh: pb1 },
      { minX: -4, maxX: 4, minZ: -14, maxZ: 10, y: 1.32, mesh: pb2 }
    );

    const shard = makeCollectibleMesh('shard');
    shard.position.set(2, 1.4, 8);
    group.add(shard);

    const rift = makePortalMarker(0xffc966);
    rift.position.set(0, 1.3, -10);
    group.add(rift);

    interactives.push(
      { id: 'int_frac_pulse', label: 'Manifest Phase-Bridges', sublabel: 'Press G for Temporal Pulse', kind: 'puzzle', position: new THREE.Vector3(-15, 1.5, 19), radius: 4.5, mesh: padA, requiresAbility: 'pulse', actionId: 'fracture_pulse' },
      { id: 'int_frac_bell', label: 'Stabilize Fractured Clocktower', sublabel: 'Use Temporal Recall (Q)', kind: 'puzzle', position: new THREE.Vector3(0, 1.5, -9), radius: 4.5, mesh: bellTower, requiresAbility: 'recall', actionId: 'fracture_bell' },
      { id: 'int_frac_shard', label: 'Collect Submerged Square Shard', sublabel: 'Temporal Fragment', kind: 'collectible', position: shard.position.clone(), radius: 3.2, mesh: shard, actionId: 'collect_shard_fracture' },
      { id: 'int_to_ch7', label: 'Step Through Stabilizing Rift', sublabel: 'Chapter VII — The Last Good Morning', kind: 'portal', position: rift.position.clone(), radius: 3.8, mesh: rift, actionId: 'enter_chapter_7' }
    );
  } else {
    skyColor = 0x152236;
    fogColor = 0x1a2d45;
    fogDensity = 0.0125;
    keyLightColor = 0x99e4ff;
    keyLightIntensity = 1.9;
    hemiSky = 0x6fc2eb;
    hemiGround = 0x263140;
    hemiIntensity = 0.85;
    weatherType = 'temporal_motes';
    spawnPos = new THREE.Vector3(0, 0.5, 32);
    spawnYaw = 0;

    addSkyAndBackdrop(group, tex, 0x0b1424, 0x244c6b, 0x1b2b40, false, animatedHooks);

    getHeight = (x, z) => {
      const r = Math.hypot(x, z);
      if (r < 42) return 0;
      return Math.max(0, r - 42) * 0.4;
    };

    const floorMat = new THREE.MeshStandardMaterial({ map: tex.metal, color: 0x334052, roughness: 0.4, metalness: 0.62 });
    group.add(createTerrainMesh(140, 40, getHeight, floorMat));

    const entryPlat = new THREE.Mesh(new THREE.BoxGeometry(14, 0.6, 18), floorMat);
    entryPlat.position.set(0, 0.25, 25);
    const corePlat = new THREE.Mesh(new THREE.CylinderGeometry(13, 13, 0.8, 28), floorMat);
    corePlat.position.set(0, 0.2, -6);
    group.add(entryPlat, corePlat);

    const { group: coreGroup, ringA, ringB, crystal } = createHourglassCoreGroup();
    coreGroup.position.set(0, 0.6, -6);
    group.add(coreGroup);
    animatedHooks.push((elapsed, dt) => {
      ringA.rotation.y += dt * 0.55;
      ringA.rotation.x = Math.sin(elapsed * 0.6) * 0.25;
      ringB.rotation.z -= dt * 0.9;
      crystal.rotation.y += dt * 1.1;
      crystal.position.y = 6.2 + Math.sin(elapsed * 2) * 0.25;
    });

    const rod = new THREE.Mesh(
      new THREE.CylinderGeometry(0.45, 0.45, 5.5, 14),
      new THREE.MeshStandardMaterial({ color: 0xffb44d, emissive: 0xff8019, emissiveIntensity: 1.0, metalness: 0.6, roughness: 0.28 })
    );
    rod.position.set(-5.5, 0.8, 20);
    rod.rotation.z = Math.PI / 2;
    group.add(rod);
    recallables.push({
      id: 'recall_hourglass_rod',
      mesh: rod,
      collapsedPos: new THREE.Vector3(-5.5, 0.8, 20),
      collapsedRot: new THREE.Euler(0, 0, Math.PI / 2),
      restoredPos: new THREE.Vector3(-5.5, 3.1, 20),
      restoredRot: new THREE.Euler(0, 0, 0),
      isRestored: false,
      rewindProgress: 0,
    });

    const catwalk = new THREE.Mesh(
      new THREE.BoxGeometry(4.4, 0.35, 16),
      new THREE.MeshStandardMaterial({ color: 0x6aeaff, emissive: 0x24bfff, emissiveIntensity: 1.15, transparent: true, opacity: 0.8 })
    );
    catwalk.position.set(0, 0.38, 10);
    catwalk.visible = false;
    group.add(catwalk);
    pulseRevealedWalkables.push({
      minX: -2.4,
      maxX: 2.4,
      minZ: 2,
      maxZ: 18,
      y: 0.55,
      mesh: catwalk,
    });

    const anchorPedestal = new THREE.Mesh(
      new THREE.CylinderGeometry(0.7, 0.95, 1.4, 14),
      new THREE.MeshStandardMaterial({ color: 0x5ae6ff, emissive: 0x22baff, emissiveIntensity: 1.2, roughness: 0.22 })
    );
    anchorPedestal.position.set(0, 1.3, 1.5);
    group.add(anchorPedestal);

    const wren = createNpcRig(tex, { coatColor: 0xe6e3da, pantsColor: 0x242833, skinColor: 0xe0b396, hairColor: 0xb2b8bf });
    wren.position.set(3.2, 0.6, -1.5);
    wren.rotation.y = -0.5;
    group.add(wren);

    const locket = makeCollectibleMesh('shard');
    locket.position.set(6, 0.6, -4);
    group.add(locket);

    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const pil = new THREE.Mesh(
        new THREE.BoxGeometry(2.2, 14, 2.2),
        new THREE.MeshStandardMaterial({ map: tex.metal, color: 0x3b4859, roughness: 0.45, metalness: 0.7 })
      );
      pil.position.set(Math.cos(a) * 34, 7, Math.sin(a) * 34);
      group.add(pil);
      const lamp = createLanternPost(false);
      lamp.position.set(Math.cos(a) * 28, 0, Math.sin(a) * 28);
      group.add(lamp);
    }

    interactives.push(
      { id: 'int_hg_rod', label: 'Restore Containment Stabilizer', sublabel: 'Use Temporal Recall (Q)', kind: 'puzzle', position: new THREE.Vector3(-4, 0.8, 20), radius: 4.0, mesh: rod, requiresAbility: 'recall', actionId: 'hg_rod' },
      { id: 'int_hg_catwalk', label: 'Materialize Core Catwalk', sublabel: 'Press G for Temporal Pulse', kind: 'puzzle', position: new THREE.Vector3(0, 0.6, 17), radius: 4.0, mesh: entryPlat, requiresAbility: 'pulse', actionId: 'hg_catwalk' },
      { id: 'int_hg_anchor', label: 'Command Morrow: Release Temporal Anchor', sublabel: 'Press 5 (Dog Interact) or E', kind: 'dog', position: anchorPedestal.position.clone(), radius: 4.0, mesh: anchorPedestal, requiresAbility: 'dog_interact', actionId: 'hg_anchor' },
      { id: 'int_hg_locket', label: 'Pick up Claire’s Brass Locket', sublabel: 'Stopped at 11:47 PM', kind: 'collectible', position: locket.position.clone(), radius: 3.2, mesh: locket, actionId: 'collect_locket' },
      { id: 'int_hg_wren', label: 'Decide the Fate of 11:47', sublabel: 'Final Confrontation with Wren', kind: 'npc', position: wren.position.clone(), radius: 4.2, mesh: wren, actionId: 'hg_finale' }
    );
  }

  return {
    levelId,
    chapter,
    group,
    spawnPos,
    spawnYaw,
    skyColor,
    fogColor,
    fogDensity,
    keyLightColor,
    keyLightIntensity,
    keyLightPos,
    hemiSky,
    hemiGround,
    hemiIntensity,
    getHeight,
    colliders,
    interactives,
    recallables,
    echoNodes,
    pulseRevealedWalkables,
    boundsRadius,
    waterMesh,
    weatherType,
    animatedHooks,
  };
}
