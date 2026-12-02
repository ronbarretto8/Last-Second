import * as THREE from 'three';
import { ProceduralTextureSet } from './textures';

export interface EliasRig {
  root: THREE.Group;
  hips: THREE.Group;
  torso: THREE.Group;
  head: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  badgeGlow: THREE.MeshStandardMaterial;
  shadow: THREE.Mesh;
}

export interface MorrowRig {
  root: THREE.Group;
  body: THREE.Group;
  head: THREE.Group;
  earL: THREE.Group;
  earR: THREE.Group;
  tail: THREE.Group;
  legFL: THREE.Group;
  legFR: THREE.Group;
  legBL: THREE.Group;
  legBR: THREE.Group;
  collarGlow: THREE.MeshStandardMaterial;
  shadow: THREE.Mesh;
}

export interface NpcStyle {
  coatColor: number;
  pantsColor: number;
  skinColor: number;
  hairColor: number;
  scale?: number;
  hatColor?: number;
  apron?: boolean;
  scarfColor?: number;
  isGhost?: boolean;
}

function makeShadowPlane(tex: ProceduralTextureSet, radius: number): THREE.Mesh {
  const geo = new THREE.PlaneGeometry(radius * 2, radius * 2);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({
    map: tex.contactShadow,
    transparent: true,
    depthWrite: false,
    opacity: 0.72,
  });
  const m = new THREE.Mesh(geo, mat);
  m.position.y = 0.028;
  return m;
}

function addStylisedEyes(
  headGroup: THREE.Group,
  eyeY: number,
  eyeZ: number,
  eyeSpacing: number,
  irisColor: number,
  eyeScale = 1
): void {
  const scleraMat = new THREE.MeshStandardMaterial({ color: 0xfbf8f3, roughness: 0.18 });
  const irisMat = new THREE.MeshStandardMaterial({ color: irisColor, roughness: 0.25 });
  const pupilMat = new THREE.MeshStandardMaterial({ color: 0x121014, roughness: 0.12 });
  const shineMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

  for (const side of [-1, 1]) {
    const eye = new THREE.Group();
    eye.position.set(side * eyeSpacing, eyeY, eyeZ);

    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.036 * eyeScale, 12, 10), scleraMat);
    sclera.scale.set(0.95, 1.12, 0.55);

    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.025 * eyeScale, 10, 10), irisMat);
    iris.scale.set(0.95, 1.05, 0.5);
    iris.position.set(-side * 0.003, 0, 0.011 * eyeScale);

    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.014 * eyeScale, 8, 8), pupilMat);
    pupil.scale.set(1, 1, 0.45);
    pupil.position.set(-side * 0.003, 0, 0.016 * eyeScale);

    const shine = new THREE.Mesh(new THREE.SphereGeometry(0.006 * eyeScale, 6, 6), shineMat);
    shine.position.set(0.009 * eyeScale, 0.01 * eyeScale, 0.022 * eyeScale);

    eye.add(sclera, iris, pupil, shine);
    headGroup.add(eye);
  }
}

export function createEliasRig(tex: ProceduralTextureSet): EliasRig {
  const root = new THREE.Group();
  const hips = new THREE.Group();
  hips.position.y = 0.88;
  root.add(hips);

  const skinMat = new THREE.MeshStandardMaterial({ color: 0xe6b595, roughness: 0.62, metalness: 0.02 });
  const vestMat = new THREE.MeshStandardMaterial({ color: 0x353b42, roughness: 0.78, metalness: 0.06 });
  const sleeveMat = new THREE.MeshStandardMaterial({ color: 0xb85936, roughness: 0.76, metalness: 0.03 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: 0x2a2f36, roughness: 0.85 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x363d4a, roughness: 0.86, metalness: 0.02 });
  const leatherMat = new THREE.MeshStandardMaterial({ color: 0x6b3e26, roughness: 0.55, metalness: 0.08 });
  const bootMat = new THREE.MeshStandardMaterial({ color: 0xc46331, roughness: 0.5, metalness: 0.06 });
  const soleMat = new THREE.MeshStandardMaterial({ color: 0x262930, roughness: 0.78 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x3b261b, roughness: 0.68 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xdca84e, roughness: 0.28, metalness: 0.82 });
  const badgeGlow = new THREE.MeshStandardMaterial({
    color: 0x68ffb8,
    emissive: 0x38e69a,
    emissiveIntensity: 1.5,
    roughness: 0.2,
  });
  const watchGlow = new THREE.MeshStandardMaterial({
    color: 0x63ddff,
    emissive: 0x2ebfff,
    emissiveIntensity: 1.3,
    roughness: 0.2,
  });

  // Torso
  const torso = new THREE.Group();
  hips.add(torso);

  const pelvis = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.14, 6, 12), pantsMat);
  pelvis.rotation.z = Math.PI / 2;
  pelvis.position.y = 0.04;
  pelvis.castShadow = true;
  torso.add(pelvis);

  // Inner dark buttoned shirt
  const innerChest = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.34, 8, 14), shirtMat);
  innerChest.position.set(0, 0.34, 0.01);
  innerChest.scale.set(1.12, 1, 0.82);
  innerChest.castShadow = true;
  torso.add(innerChest);

  // Open mechanic vest panels (left & right sculpted lapels)
  for (const side of [-1, 1]) {
    const vestSide = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.36, 6, 10), vestMat);
    vestSide.position.set(side * 0.13, 0.35, 0.02);
    vestSide.scale.set(0.95, 1, 1.05);
    vestSide.castShadow = true;
    torso.add(vestSide);
  }

  // Puffy upturned collar
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.055, 10, 18, Math.PI * 1.4), vestMat);
  collar.rotation.x = Math.PI / 2 - 0.18;
  collar.rotation.z = -Math.PI * 0.2;
  collar.position.set(0, 0.59, -0.02);
  torso.add(collar);

  // Leather chest strap + Glowing Temporal Diagnostic Badge
  const strap = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.022, 6, 20), leatherMat);
  strap.position.set(0, 0.35, 0.01);
  strap.rotation.set(0.3, 0, -0.55);
  torso.add(strap);

  const badgeRim = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.06, 0.035, 14), vestMat);
  badgeRim.rotation.x = Math.PI / 2;
  badgeRim.position.set(0.14, 0.45, 0.17);
  const badgeCore = new THREE.Mesh(new THREE.SphereGeometry(0.038, 10, 10), badgeGlow);
  badgeCore.position.set(0.14, 0.45, 0.185);
  torso.add(badgeRim, badgeCore);

  // Belt & side pouch + wrench
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.06, 16), leatherMat);
  belt.scale.set(1.06, 1, 0.78);
  belt.position.y = 0.12;
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.06, 0.04), brassMat);
  buckle.position.set(0, 0.12, 0.165);
  const pouch = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.13, 0.09), leatherMat);
  pouch.position.set(-0.22, 0.08, 0.04);
  torso.add(belt, buckle, pouch);

  // Neck + Sculpted Animated Head
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.09, 0.14, 10), skinMat);
  neck.position.set(0, 0.61, 0);
  torso.add(neck);

  const head = new THREE.Group();
  head.position.set(0, 0.68, 0);
  torso.add(head);

  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.165, 18, 16), skinMat);
  cranium.position.y = 0.15;
  cranium.scale.set(0.96, 1.08, 0.98);
  cranium.castShadow = true;
  head.add(cranium);

  // Subtle nose & ears
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.025, 10, 10), skinMat);
  nose.scale.set(0.8, 1.1, 1.2);
  nose.position.set(0, 0.14, 0.165);
  head.add(nose);

  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), skinMat);
    ear.scale.set(0.55, 1.1, 0.75);
    ear.position.set(side * 0.155, 0.145, -0.01);
    head.add(ear);

    const brow = new THREE.Mesh(new THREE.CapsuleGeometry(0.012, 0.048, 4, 6), hairMat);
    brow.rotation.z = Math.PI / 2 - side * 0.14;
    brow.position.set(side * 0.056, 0.215, 0.145);
    head.add(brow);
  }

  // Expressive large stylized eyes
  addStylisedEyes(head, 0.17, 0.135, 0.055, 0x6b3f24, 1.08);

  // Friendly gentle mouth arc
  const mouth = new THREE.Mesh(
    new THREE.TorusGeometry(0.032, 0.007, 6, 12, Math.PI * 0.8),
    new THREE.MeshStandardMaterial({ color: 0xa66b56, roughness: 0.7 })
  );
  mouth.rotation.x = Math.PI;
  mouth.rotation.z = Math.PI * 0.1;
  mouth.position.set(0, 0.095, 0.145);
  head.add(mouth);

  // Multi-tuft spiky-swept stylized hair (inspired by reference character!)
  const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.172, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.62), hairMat);
  hairCap.position.set(0, 0.175, -0.015);
  hairCap.rotation.x = -0.18;
  head.add(hairCap);

  const tuftSpecs: Array<[number, number, number, number, number, number]> = [
    [0, 0.34, 0.05, -0.35, 0, 0.08],
    [-0.08, 0.33, 0.03, -0.25, 0.35, 0.075],
    [0.08, 0.33, 0.04, -0.3, -0.35, 0.075],
    [-0.14, 0.28, -0.02, -0.1, 0.7, 0.065],
    [0.14, 0.28, -0.02, -0.1, -0.7, 0.065],
    [0, 0.31, -0.09, -0.85, 0, 0.08],
    [-0.08, 0.27, -0.12, -1.0, 0.3, 0.07],
    [0.08, 0.27, -0.12, -1.0, -0.3, 0.07],
    [-0.05, 0.27, 0.13, 0.55, 0.25, 0.055],
    [0.06, 0.28, 0.12, 0.5, -0.3, 0.055],
  ];
  for (const [tx, ty, tz, rx, rz, rad] of tuftSpecs) {
    const tuft = new THREE.Mesh(new THREE.ConeGeometry(rad, rad * 2.5, 7), hairMat);
    tuft.position.set(tx, ty, tz);
    tuft.rotation.set(rx, 0, rz);
    tuft.castShadow = true;
    head.add(tuft);
  }

  // Arms with rolled burnt-sienna sleeves & wrist chronometer
  const buildArm = (side: number) => {
    const arm = new THREE.Group();
    arm.position.set(side * 0.27, 0.51, 0);

    const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.078, 10, 10), sleeveMat);
    shoulder.castShadow = true;
    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.062, 0.18, 6, 10), sleeveMat);
    upper.position.y = -0.13;
    upper.castShadow = true;

    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.066, 0.06, 10), vestMat);
    cuff.position.y = -0.25;

    const fore = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.16, 6, 10), skinMat);
    fore.position.y = -0.37;
    fore.castShadow = true;

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 10), skinMat);
    hand.scale.set(0.95, 1.1, 0.8);
    hand.position.y = -0.49;

    arm.add(shoulder, upper, cuff, fore, hand);

    if (side === 1) {
      // Wrist chronometer watch
      const strapW = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.062, 0.055, 12), leatherMat);
      strapW.position.y = -0.42;
      const dialW = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.02, 12), watchGlow);
      dialW.rotation.z = Math.PI / 2;
      dialW.position.set(0.055, -0.42, 0.01);
      arm.add(strapW, dialW);
    }

    torso.add(arm);
    return arm;
  };
  const leftArm = buildArm(-1);
  const rightArm = buildArm(1);

  // Legs with chunky stylised work boots
  const buildLeg = (side: number) => {
    const leg = new THREE.Group();
    leg.position.set(side * 0.115, -0.02, 0);

    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.086, 0.26, 6, 10), pantsMat);
    thigh.position.y = -0.18;
    thigh.castShadow = true;

    const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.25, 6, 10), pantsMat);
    shin.position.y = -0.5;
    shin.castShadow = true;

    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.082, 0.05, 10), leatherMat);
    cuff.position.y = -0.66;

    // Chunky stylised boot
    const bootUpper = new THREE.Mesh(new THREE.CapsuleGeometry(0.076, 0.1, 6, 10), bootMat);
    bootUpper.position.set(0, -0.74, 0);
    const bootToe = new THREE.Mesh(new THREE.SphereGeometry(0.085, 12, 10), bootMat);
    bootToe.scale.set(0.95, 0.72, 1.45);
    bootToe.position.set(0, -0.8, 0.065);
    bootToe.castShadow = true;
    const bootSole = new THREE.Mesh(new THREE.BoxGeometry(0.165, 0.045, 0.28), soleMat);
    bootSole.position.set(0, -0.855, 0.045);

    leg.add(thigh, shin, cuff, bootUpper, bootToe, bootSole);
    hips.add(leg);
    return leg;
  };
  const leftLeg = buildLeg(-1);
  const rightLeg = buildLeg(1);

  const shadow = makeShadowPlane(tex, 0.62);
  root.add(shadow);

  return { root, hips, torso, head, leftArm, rightArm, leftLeg, rightLeg, badgeGlow, shadow };
}

export function createMorrowRig(tex: ProceduralTextureSet): MorrowRig {
  const root = new THREE.Group();
  const body = new THREE.Group();
  body.position.y = 0.44;
  root.add(body);

  const blackFur = new THREE.MeshStandardMaterial({ color: 0x20242c, roughness: 0.82, metalness: 0.04 });
  const whiteFur = new THREE.MeshStandardMaterial({ color: 0xf7f2e8, roughness: 0.86, metalness: 0.02 });
  const noseMat = new THREE.MeshStandardMaterial({ color: 0x151518, roughness: 0.2, metalness: 0.18 });
  const collarMat = new THREE.MeshStandardMaterial({ color: 0x9b4b2a, roughness: 0.48, metalness: 0.12 });
  const collarGlow = new THREE.MeshStandardMaterial({
    color: 0x60e2ff,
    emissive: 0x24baff,
    emissiveIntensity: 1.65,
    roughness: 0.18,
    metalness: 0.55,
  });

  // Sleek sculpted Border Collie torso
  const torsoMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.165, 0.36, 8, 14), blackFur);
  torsoMesh.rotation.x = Math.PI / 2;
  torsoMesh.scale.set(0.95, 1, 0.95);
  torsoMesh.castShadow = true;
  body.add(torsoMesh);

  // Fluffy layered white chest ruff
  const chestMain = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), whiteFur);
  chestMain.scale.set(0.92, 1.05, 0.95);
  chestMain.position.set(0, -0.02, 0.21);
  chestMain.castShadow = true;
  body.add(chestMain);

  for (const [rx, ry, rz, r] of [
    [-0.08, 0.02, 0.24, 0.09],
    [0.08, 0.02, 0.24, 0.09],
    [0, -0.09, 0.23, 0.085],
  ]) {
    const tuft = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), whiteFur);
    tuft.position.set(rx, ry, rz);
    body.add(tuft);
  }

  // Leather collar + Glowing Hourglass Medallion Tag
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.028, 8, 18), collarMat);
  collar.rotation.x = Math.PI / 2.6;
  collar.position.set(0, 0.1, 0.25);
  body.add(collar);

  const tagRing = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.044, 0.018, 14), collarMat);
  tagRing.rotation.x = Math.PI / 2;
  tagRing.position.set(0, 0.02, 0.38);
  const tagGem = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 10), collarGlow);
  tagGem.position.set(0, 0.02, 0.39);
  body.add(tagRing, tagGem);

  // Expressive Border Collie Head
  const head = new THREE.Group();
  head.position.set(0, 0.17, 0.3);
  body.add(head);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.14, 16, 14), blackFur);
  skull.scale.set(0.98, 0.96, 1.05);
  skull.position.set(0, 0.08, 0.04);
  skull.castShadow = true;
  head.add(skull);

  // Cheek fluff
  for (const side of [-1, 1]) {
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 8), whiteFur);
    cheek.position.set(side * 0.085, 0.03, 0.06);
    head.add(cheek);
  }

  // Tapering white blaze up forehead
  const blaze = new THREE.Mesh(new THREE.CapsuleGeometry(0.022, 0.11, 6, 8), whiteFur);
  blaze.rotation.x = -0.35;
  blaze.position.set(0, 0.125, 0.155);
  head.add(blaze);

  // Expressive snout & sculpted wet nose
  const muzzle = new THREE.Mesh(new THREE.CapsuleGeometry(0.056, 0.085, 6, 10), whiteFur);
  muzzle.rotation.x = Math.PI / 2;
  muzzle.position.set(0, 0.035, 0.175);
  muzzle.castShadow = true;
  head.add(muzzle);

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.03, 10, 8), noseMat);
  nose.scale.set(1.1, 0.85, 0.9);
  nose.position.set(0, 0.065, 0.255);
  head.add(nose);

  // Large soulful amber-gold eyes with catchlights
  addStylisedEyes(head, 0.115, 0.145, 0.062, 0xb86d24, 1.15);

  // Expressive semi-floppy Border Collie ears
  const buildEar = (side: number) => {
    const ear = new THREE.Group();
    ear.position.set(side * 0.095, 0.17, 0.02);
    const base = new THREE.Mesh(new THREE.ConeGeometry(0.052, 0.13, 8), blackFur);
    base.position.set(side * 0.015, 0.055, 0);
    base.rotation.z = -side * 0.26;
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.09, 8), blackFur);
    tip.position.set(side * 0.036, 0.095, 0.042);
    tip.rotation.x = 1.05;
    tip.rotation.z = -side * 0.2;
    ear.add(base, tip);
    head.add(ear);
    return ear;
  };
  const earL = buildEar(-1);
  const earR = buildEar(1);

  // Plumed bushy Border Collie tail with white tip
  const tail = new THREE.Group();
  tail.position.set(0, 0.06, -0.26);
  const tailBase = new THREE.Mesh(new THREE.CapsuleGeometry(0.042, 0.18, 6, 10), blackFur);
  tailBase.rotation.x = Math.PI / 2 - 0.5;
  tailBase.position.set(0, 0.05, -0.11);
  const tailTip = new THREE.Mesh(new THREE.ConeGeometry(0.052, 0.16, 10), whiteFur);
  tailTip.rotation.x = -Math.PI / 2 + 0.55;
  tailTip.position.set(0, 0.13, -0.24);
  tail.add(tailBase, tailTip);
  body.add(tail);

  // 4 Articulated tapered legs with cute rounded white paws
  const buildDogLeg = (x: number, z: number) => {
    const leg = new THREE.Group();
    leg.position.set(x, -0.07, z);
    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.042, 0.14, 6, 8), blackFur);
    upper.position.y = -0.1;
    upper.castShadow = true;
    const lower = new THREE.Mesh(new THREE.CapsuleGeometry(0.033, 0.12, 6, 8), whiteFur);
    lower.position.y = -0.24;
    lower.castShadow = true;
    const paw = new THREE.Mesh(new THREE.SphereGeometry(0.046, 10, 8), whiteFur);
    paw.scale.set(1, 0.68, 1.3);
    paw.position.set(0, -0.34, 0.025);
    paw.castShadow = true;
    leg.add(upper, lower, paw);
    body.add(leg);
    return leg;
  };

  const legFL = buildDogLeg(-0.105, 0.2);
  const legFR = buildDogLeg(0.105, 0.2);
  const legBL = buildDogLeg(-0.105, -0.2);
  const legBR = buildDogLeg(0.105, -0.2);

  const shadow = makeShadowPlane(tex, 0.48);
  root.add(shadow);

  return { root, body, head, earL, earR, tail, legFL, legFR, legBL, legBR, collarGlow, shadow };
}

export function createNpcRig(tex: ProceduralTextureSet, style: NpcStyle): THREE.Group {
  const s = style.scale ?? 1;
  const group = new THREE.Group();

  const coatMat = new THREE.MeshStandardMaterial({
    color: style.coatColor,
    roughness: style.isGhost ? 0.3 : 0.78,
    transparent: Boolean(style.isGhost),
    opacity: style.isGhost ? 0.52 : 1,
    emissive: style.isGhost ? 0xffb84d : 0x000000,
    emissiveIntensity: style.isGhost ? 0.6 : 0,
  });
  const pantsMat = new THREE.MeshStandardMaterial({
    color: style.pantsColor,
    roughness: 0.85,
    transparent: Boolean(style.isGhost),
    opacity: style.isGhost ? 0.45 : 1,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: style.skinColor,
    roughness: 0.65,
    transparent: Boolean(style.isGhost),
    opacity: style.isGhost ? 0.45 : 1,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: style.hairColor,
    roughness: 0.72,
    transparent: Boolean(style.isGhost),
    opacity: style.isGhost ? 0.45 : 1,
  });

  // Sculpted legs & shoes
  for (const side of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.58, 6, 10), pantsMat);
    leg.position.set(side * 0.1, 0.41, 0);
    leg.castShadow = !style.isGhost;
    const shoe = new THREE.Mesh(
      new THREE.SphereGeometry(0.08, 10, 8),
      new THREE.MeshStandardMaterial({ color: 0x3a2920, roughness: 0.65 })
    );
    shoe.scale.set(0.95, 0.65, 1.4);
    shoe.position.set(side * 0.1, 0.05, 0.04);
    group.add(leg, shoe);
  }

  // Tapered coat torso
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.19, 0.36, 8, 12), coatMat);
  torso.position.y = 1.06;
  torso.scale.set(1.08, 1, 0.82);
  torso.castShadow = !style.isGhost;
  group.add(torso);

  if (style.apron) {
    const apron = new THREE.Mesh(
      new THREE.CylinderGeometry(0.195, 0.22, 0.56, 12, 1, false, -Math.PI * 0.35, Math.PI * 0.7),
      new THREE.MeshStandardMaterial({ color: 0xf4ede0, roughness: 0.86 })
    );
    apron.position.set(0, 0.92, 0.02);
    group.add(apron);
  }

  // Head + expressive eyes + hair
  const head = new THREE.Group();
  head.position.y = 1.46;
  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.155, 16, 14), skinMat);
  cranium.scale.set(0.96, 1.06, 0.98);
  cranium.castShadow = !style.isGhost;
  head.add(cranium);

  addStylisedEyes(head, 0.02, 0.13, 0.052, 0x3b4d5e, 0.95);

  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.165, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.58), hairMat);
  hair.position.set(0, 0.03, -0.015);
  hair.rotation.x = -0.2;
  head.add(hair);

  if (style.hatColor !== undefined) {
    const hatMat = new THREE.MeshStandardMaterial({ color: style.hatColor, roughness: 0.72 });
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.25, 0.03, 18), hatMat);
    brim.position.y = 0.13;
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.165, 0.13, 16), hatMat);
    crown.position.y = 0.21;
    head.add(brim, crown);
  }
  group.add(head);

  // Arms
  for (const side of [-1, 1]) {
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.36, 6, 8), coatMat);
    arm.position.set(side * 0.25, 1.04, 0);
    arm.rotation.z = side * 0.12;
    arm.castShadow = !style.isGhost;
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), skinMat);
    hand.position.set(side * 0.28, 0.8, 0.02);
    group.add(arm, hand);
  }

  if (!style.isGhost) {
    group.add(makeShadowPlane(tex, 0.55));
  }
  group.scale.setScalar(s);
  return group;
}

export function createHouseGroup(
  tex: ProceduralTextureSet,
  opts: { w: number; h: number; d: number; wallColor: number; roofColor: number; lit?: boolean }
): THREE.Group {
  const g = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({
    map: tex.rock,
    bumpMap: tex.rockBump,
    bumpScale: 0.08,
    color: 0x8d8982,
    roughness: 0.88,
  });
  const wallMat = new THREE.MeshStandardMaterial({
    map: tex.wood,
    bumpMap: tex.woodBump,
    bumpScale: 0.05,
    color: opts.wallColor,
    roughness: 0.78,
  });
  const roofMat = new THREE.MeshStandardMaterial({
    map: tex.roofTile,
    color: opts.roofColor,
    roughness: 0.72,
  });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0xf4ece0, roughness: 0.65 });
  const winMat = new THREE.MeshStandardMaterial({
    color: opts.lit !== false ? 0xffe09c : 0x2c3c4f,
    emissive: opts.lit !== false ? 0xffae42 : 0x000000,
    emissiveIntensity: opts.lit !== false ? 0.95 : 0,
    roughness: 0.2,
  });

  // Chunky stone foundation
  const base = new THREE.Mesh(new THREE.BoxGeometry(opts.w + 0.45, 0.68, opts.d + 0.45), stoneMat);
  base.position.y = 0.34;
  base.receiveShadow = true;
  base.castShadow = true;
  g.add(base);

  // Main cabin body + timber corner beams
  const body = new THREE.Mesh(new THREE.BoxGeometry(opts.w, opts.h, opts.d), wallMat);
  body.position.y = 0.68 + opts.h / 2;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  const beamMat = new THREE.MeshStandardMaterial({ color: 0x452d1d, roughness: 0.8 });
  for (const bx of [-opts.w / 2, opts.w / 2]) {
    for (const bz of [-opts.d / 2, opts.d / 2]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.26, opts.h + 0.1, 0.26), beamMat);
      post.position.set(bx, 0.68 + opts.h / 2, bz);
      g.add(post);
    }
  }

  // Overhanging pitched roof with fascia trim
  const roofH = Math.max(2.0, opts.w * 0.4);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(opts.w, opts.d) * 0.84, roofH, 4), roofMat);
  roof.rotation.y = Math.PI / 4;
  roof.position.y = 0.68 + opts.h + roofH / 2 - 0.15;
  roof.castShadow = true;
  g.add(roof);

  // Tapered stone chimney + cap
  const chim = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.52, roofH + 1.1, 6), stoneMat);
  chim.position.set(opts.w * 0.28, 0.68 + opts.h + roofH * 0.48, -opts.d * 0.18);
  chim.castShadow = true;
  g.add(chim);

  // Front Porch with posts, railing, steps & arched door
  const porch = new THREE.Mesh(new THREE.BoxGeometry(opts.w * 0.65, 0.32, 1.7), wallMat);
  porch.position.set(0, 0.36, opts.d / 2 + 0.85);
  porch.receiveShadow = true;
  g.add(porch);

  const porchAwning = new THREE.Mesh(new THREE.BoxGeometry(opts.w * 0.68, 0.18, 1.85), roofMat);
  porchAwning.position.set(0, 2.9, opts.d / 2 + 0.85);
  porchAwning.rotation.x = 0.18;
  porchAwning.castShadow = true;
  g.add(porchAwning);

  for (const px of [-opts.w * 0.28, opts.w * 0.28]) {
    const pPost = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 2.4, 8), trimMat);
    pPost.position.set(px, 1.65, opts.d / 2 + 1.55);
    g.add(pPost);
  }

  const door = new THREE.Mesh(
    new THREE.BoxGeometry(1.15, 2.1, 0.16),
    new THREE.MeshStandardMaterial({ color: 0x56341f, roughness: 0.65 })
  );
  door.position.set(0, 1.7, opts.d / 2 + 0.05);
  g.add(door);

  // Warm windows + flower boxes
  for (const side of [-1, 1]) {
    const wx = side * opts.w * 0.28;
    const win = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.05, 0.12), winMat);
    win.position.set(wx, 2.25, opts.d / 2 + 0.06);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.28, 1.22, 0.08), trimMat);
    frame.position.set(wx, 2.25, opts.d / 2 + 0.03);
    const flowerBox = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.24, 0.32), beamMat);
    flowerBox.position.set(wx, 1.58, opts.d / 2 + 0.18);
    const blooms = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.22, 1),
      new THREE.MeshStandardMaterial({ color: side > 0 ? 0xff7657 : 0xffcb47, roughness: 0.8 })
    );
    blooms.scale.set(2.2, 0.7, 0.8);
    blooms.position.set(wx, 1.74, opts.d / 2 + 0.2);
    g.add(frame, win, flowerBox, blooms);
  }

  return g;
}

export function createClockTowerGroup(tex: ProceduralTextureSet): THREE.Group {
  const g = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({
    map: tex.rock,
    bumpMap: tex.rockBump,
    bumpScale: 0.08,
    color: 0x8e867c,
    roughness: 0.85,
  });
  const woodMat = new THREE.MeshStandardMaterial({ map: tex.wood, color: 0x6b4b34, roughness: 0.78 });
  const copperMat = new THREE.MeshStandardMaterial({ color: 0x3b786a, roughness: 0.42, metalness: 0.35 });
  const dialMat = new THREE.MeshStandardMaterial({
    map: tex.clockDial,
    emissive: 0xffd796,
    emissiveMap: tex.clockDial,
    emissiveIntensity: 0.65,
    roughness: 0.35,
  });

  const plinth = new THREE.Mesh(new THREE.BoxGeometry(4.8, 2.2, 4.8), stoneMat);
  plinth.position.y = 1.1;
  plinth.castShadow = true;
  plinth.receiveShadow = true;

  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(2.15, 2.45, 7.6, 8), stoneMat);
  shaft.rotation.y = Math.PI / 8;
  shaft.position.y = 6.0;
  shaft.castShadow = true;

  const belfry = new THREE.Mesh(new THREE.BoxGeometry(3.8, 2.7, 3.8), woodMat);
  belfry.position.y = 11.1;
  belfry.castShadow = true;

  const spire = new THREE.Mesh(new THREE.ConeGeometry(2.9, 4.6, 4), copperMat);
  spire.rotation.y = Math.PI / 4;
  spire.position.y = 14.7;
  spire.castShadow = true;

  const finial = new THREE.Mesh(
    new THREE.SphereGeometry(0.28, 10, 10),
    new THREE.MeshStandardMaterial({ color: 0xe6b85c, metalness: 0.85, roughness: 0.2 })
  );
  finial.position.y = 17.1;

  g.add(plinth, shaft, belfry, spire, finial);

  const dirs: Array<[number, number, number]> = [
    [0, 1.94, 0],
    [0, -1.94, Math.PI],
    [1.94, 0, Math.PI / 2],
    [-1.94, 0, -Math.PI / 2],
  ];
  for (const [dx, dz, ry] of dirs) {
    const face = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, 0.12, 24), dialMat);
    face.rotation.x = Math.PI / 2;
    face.rotation.z = ry;
    face.position.set(dx, 11.1, dz);
    if (dx !== 0) face.rotation.set(0, 0, Math.PI / 2);
    g.add(face);
  }

  return g;
}

export function createGarageGroup(tex: ProceduralTextureSet): THREE.Group {
  const g = new THREE.Group();
  const wallMat = new THREE.MeshStandardMaterial({ map: tex.wood, color: 0x826c58, roughness: 0.82 });
  const roofMat = new THREE.MeshStandardMaterial({ map: tex.roofTile, color: 0x3b4959, roughness: 0.62 });

  const back = new THREE.Mesh(new THREE.BoxGeometry(9.2, 4.3, 6.6), wallMat);
  back.position.set(0, 2.15, -0.5);
  back.castShadow = true;
  back.receiveShadow = true;
  g.add(back);

  const roof = new THREE.Mesh(new THREE.BoxGeometry(10.2, 0.4, 8.2), roofMat);
  roof.position.set(0, 4.45, 0);
  roof.rotation.x = 0.08;
  roof.castShadow = true;
  g.add(roof);

  const sign = new THREE.Mesh(
    new THREE.BoxGeometry(4.6, 0.95, 0.2),
    new THREE.MeshStandardMaterial({ color: 0xc95238, roughness: 0.45 })
  );
  sign.position.set(0, 5.05, 3.35);
  g.add(sign);

  // Stylised Vintage Curved Pickup Truck
  const truck = new THREE.Group();
  truck.position.set(-4.8, 0, 5.2);
  truck.rotation.y = 0.35;
  const paint = new THREE.MeshStandardMaterial({ color: 0x3b7391, roughness: 0.34, metalness: 0.35 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x202329, roughness: 0.85 });
  const chrome = new THREE.MeshStandardMaterial({ color: 0xe6edf5, roughness: 0.18, metalness: 0.9 });
  const headlightMat = new THREE.MeshStandardMaterial({ color: 0xfff0be, emissive: 0xffd066, emissiveIntensity: 1.2 });

  const bed = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.72, 4.5), paint);
  bed.position.y = 0.82;
  bed.castShadow = true;
  const hood = new THREE.Mesh(new THREE.CapsuleGeometry(0.9, 1.1, 6, 12), paint);
  hood.rotation.x = Math.PI / 2;
  hood.scale.set(1.12, 0.55, 1);
  hood.position.set(0, 1.05, 1.35);
  const cab = new THREE.Mesh(new THREE.CapsuleGeometry(0.88, 0.7, 6, 12), paint);
  cab.scale.set(1.05, 0.8, 1.05);
  cab.position.set(0, 1.5, 0.25);
  cab.castShadow = true;
  const glass = new THREE.Mesh(
    new THREE.BoxGeometry(1.72, 0.55, 1.15),
    new THREE.MeshStandardMaterial({ color: 0x99d2eb, roughness: 0.12, metalness: 0.65 })
  );
  glass.position.set(0, 1.56, 0.35);
  const bumper = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 2.0, 4, 8), chrome);
  bumper.rotation.z = Math.PI / 2;
  bumper.position.set(0, 0.52, 2.38);
  truck.add(bed, hood, cab, glass, bumper);

  for (const sx of [-0.72, 0.72]) {
    const hl = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), headlightMat);
    hl.position.set(sx, 0.92, 2.32);
    truck.add(hl);
  }

  const wheelGeo = new THREE.CylinderGeometry(0.44, 0.44, 0.3, 16);
  wheelGeo.rotateZ(Math.PI / 2);
  for (const [wx, wz] of [
    [-1.06, 1.45],
    [1.06, 1.45],
    [-1.06, -1.45],
    [1.06, -1.45],
  ]) {
    const w = new THREE.Mesh(wheelGeo, tireMat);
    w.position.set(wx, 0.44, wz);
    w.castShadow = true;
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.32, 10), chrome);
    hub.rotation.z = Math.PI / 2;
    hub.position.copy(w.position);
    truck.add(w, hub);
  }
  g.add(truck);

  return g;
}

// Organic Lush Stylised Evergreen Pine Tree (No flat primitive cone triangles!)
export function createPineTree(tex: ProceduralTextureSet, scale = 1, tint = 0x3b7849): THREE.Group {
  const g = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({ map: tex.bark, color: 0x6b452f, roughness: 0.9 });
  const baseCol = new THREE.Color(tint);
  const brightCol = baseCol.clone().offsetHSL(-0.02, 0.08, 0.1);
  const leafMatA = new THREE.MeshStandardMaterial({ color: baseCol, roughness: 0.78 });
  const leafMatB = new THREE.MeshStandardMaterial({ color: brightCol, roughness: 0.75 });

  // Tapered organic trunk with root flare
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.44, 3.6, 8), trunkMat);
  trunk.position.y = 1.8;
  trunk.castShadow = true;
  g.add(trunk);

  // Layered sculpted foliage puff clusters
  const layers = [
    { y: 2.9, r: 1.55, count: 5, rad: 1.15 },
    { y: 4.5, r: 1.15, count: 4, rad: 0.98 },
    { y: 6.0, r: 0.65, count: 3, rad: 0.78 },
  ];
  for (const layer of layers) {
    for (let i = 0; i < layer.count; i++) {
      const a = (i / layer.count) * Math.PI * 2 + layer.y;
      const puff = new THREE.Mesh(
        new THREE.DodecahedronGeometry(layer.rad, 1),
        i % 2 === 0 ? leafMatA : leafMatB
      );
      puff.scale.set(1.1, 0.78, 1.1);
      puff.position.set(Math.cos(a) * layer.r, layer.y, Math.sin(a) * layer.r);
      puff.castShadow = true;
      g.add(puff);
    }
  }
  const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(0.75, 1), leafMatB);
  crown.scale.set(0.95, 1.35, 0.95);
  crown.position.y = 7.25;
  crown.castShadow = true;
  g.add(crown);

  g.scale.setScalar(scale);
  return g;
}

// Rounded Stylised Broadleaf / Oak Tree for Town & Forest Variety
export function createBroadleafTree(tex: ProceduralTextureSet, scale = 1, tint = 0x5a9145): THREE.Group {
  const g = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({ map: tex.bark, color: 0x6a4932, roughness: 0.9 });
  const leafMat = new THREE.MeshStandardMaterial({ color: tint, roughness: 0.76 });

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.42, 3.0, 8), trunkMat);
  trunk.position.y = 1.5;
  trunk.castShadow = true;
  g.add(trunk);

  const puffs: Array<[number, number, number, number]> = [
    [0, 4.1, 0, 1.65],
    [-1.15, 3.6, 0.5, 1.2],
    [1.15, 3.65, -0.4, 1.2],
    [0.3, 3.7, 1.1, 1.15],
    [-0.4, 4.8, -0.4, 1.1],
  ];
  for (const [px, py, pz, r] of puffs) {
    const p = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), leafMat);
    p.scale.set(1.1, 0.88, 1.1);
    p.position.set(px, py, pz);
    p.castShadow = true;
    g.add(p);
  }
  g.scale.setScalar(scale);
  return g;
}

// Chunky Bevelled Cliff Rock with Mossy Cap (Inspired by reference environment!)
export function createStylisedRock(tex: ProceduralTextureSet, scale = 1, mossy = true): THREE.Group {
  const g = new THREE.Group();
  const rockMat = new THREE.MeshStandardMaterial({
    map: tex.rock,
    bumpMap: tex.rockBump,
    bumpScale: 0.08,
    color: 0x767a84,
    roughness: 0.86,
  });
  const main = new THREE.Mesh(new THREE.DodecahedronGeometry(1.15, 0), rockMat);
  main.scale.set(1.3, 0.85, 1.1);
  main.position.y = 0.65;
  main.castShadow = true;
  main.receiveShadow = true;
  g.add(main);

  if (mossy) {
    const moss = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.95, 1),
      new THREE.MeshStandardMaterial({ color: 0x629642, roughness: 0.85 })
    );
    moss.scale.set(1.25, 0.34, 1.05);
    moss.position.y = 1.25;
    g.add(moss);
  }
  g.scale.setScalar(scale);
  return g;
}

// Colourful Wildflower & Fern Botanical Cluster
export function createWildflowerCluster(variant = 0): THREE.Group {
  const g = new THREE.Group();
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x4b823c, roughness: 0.8 });
  const colors = [0xff6b57, 0xffcb47, 0xb57cff, 0x5cc4ff];
  const flowerMat = new THREE.MeshStandardMaterial({
    color: colors[variant % colors.length],
    emissive: colors[variant % colors.length],
    emissiveIntensity: 0.12,
    roughness: 0.65,
  });

  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.45, 5), leafMat);
    leaf.position.set(Math.cos(a) * 0.16, 0.18, Math.sin(a) * 0.16);
    leaf.rotation.set(Math.sin(a) * 0.6, 0, -Math.cos(a) * 0.6);
    g.add(leaf);
  }
  for (let i = 0; i < 3; i++) {
    const a = i * 2.1;
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.025, 0.42, 5), leafMat);
    stem.position.set(Math.cos(a) * 0.12, 0.21, Math.sin(a) * 0.12);
    const bloom = new THREE.Mesh(new THREE.SphereGeometry(0.11, 7, 6), flowerMat);
    bloom.scale.set(1.2, 0.65, 1.2);
    bloom.position.set(Math.cos(a) * 0.12, 0.44, Math.sin(a) * 0.12);
    g.add(stem, bloom);
  }
  return g;
}

export function createLighthouseGroup(tex: ProceduralTextureSet): { group: THREE.Group; beam: THREE.Group } {
  const group = new THREE.Group();
  const baseMat = new THREE.MeshStandardMaterial({ map: tex.rock, color: 0x6f757e, roughness: 0.88 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf4efe6, roughness: 0.65 });
  const redMat = new THREE.MeshStandardMaterial({ color: 0xb83c32, roughness: 0.6 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0xffeaa8,
    emissive: 0xffc85a,
    emissiveIntensity: 1.6,
    roughness: 0.15,
  });

  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(3.3, 4.0, 2.5, 14), baseMat);
  plinth.position.y = 1.25;
  plinth.castShadow = true;
  const tower1 = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 3.0, 6.6, 16), whiteMat);
  tower1.position.y = 5.7;
  tower1.castShadow = true;
  const band = new THREE.Mesh(new THREE.CylinderGeometry(2.05, 2.3, 3.5, 16), redMat);
  band.position.y = 10.7;
  const deck = new THREE.Mesh(new THREE.CylinderGeometry(2.75, 2.45, 0.55, 16), baseMat);
  deck.position.y = 12.7;
  const lantern = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 2.1, 12), glassMat);
  lantern.position.y = 13.9;
  const cap = new THREE.Mesh(new THREE.ConeGeometry(2.0, 1.9, 12), redMat);
  cap.position.y = 15.85;

  const beam = new THREE.Group();
  beam.position.y = 13.9;
  const beamCone = new THREE.Mesh(
    new THREE.ConeGeometry(3.8, 24, 16, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0xffe8a3,
      transparent: true,
      opacity: 0.18,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  beamCone.rotation.x = Math.PI / 2;
  beamCone.position.z = 12;
  beam.add(beamCone);

  group.add(plinth, tower1, band, deck, lantern, cap, beam);
  return { group, beam };
}

export function createObservatoryGroup(tex: ProceduralTextureSet): THREE.Group {
  const g = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({ map: tex.rock, color: 0x6c727d, roughness: 0.84 });
  const domeMat = new THREE.MeshStandardMaterial({ map: tex.metal, color: 0x8ea1b5, roughness: 0.28, metalness: 0.72 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xdca84e, roughness: 0.26, metalness: 0.82 });

  const drum = new THREE.Mesh(new THREE.CylinderGeometry(6.3, 6.8, 5.2, 22), stoneMat);
  drum.position.y = 2.6;
  drum.castShadow = true;
  drum.receiveShadow = true;

  const trim = new THREE.Mesh(new THREE.TorusGeometry(6.35, 0.22, 8, 28), brassMat);
  trim.rotation.x = Math.PI / 2;
  trim.position.y = 5.15;

  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(6.15, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.52),
    domeMat
  );
  dome.position.y = 5.1;
  dome.castShadow = true;

  const telescope = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.9, 6.2, 14), brassMat);
  telescope.rotation.x = Math.PI / 4;
  telescope.position.set(0, 8.3, 3.6);
  g.add(drum, trim, dome, telescope);
  return g;
}

export function createHourglassCoreGroup(): {
  group: THREE.Group;
  ringA: THREE.Mesh;
  ringB: THREE.Mesh;
  crystal: THREE.Mesh;
} {
  const group = new THREE.Group();
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x45566b, roughness: 0.24, metalness: 0.86 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xe6b55c, roughness: 0.25, metalness: 0.85 });
  const glowMat = new THREE.MeshStandardMaterial({
    color: 0x6aeaff,
    emissive: 0x2ec8ff,
    emissiveIntensity: 1.75,
    roughness: 0.14,
    metalness: 0.25,
  });

  const dais = new THREE.Mesh(new THREE.CylinderGeometry(7.2, 8.4, 1.4, 24), frameMat);
  dais.position.y = 0.7;
  dais.receiveShadow = true;

  const trim = new THREE.Mesh(new THREE.TorusGeometry(7.25, 0.18, 8, 32), brassMat);
  trim.rotation.x = Math.PI / 2;
  trim.position.y = 1.4;

  const ringA = new THREE.Mesh(new THREE.TorusGeometry(4.8, 0.26, 14, 48), brassMat);
  ringA.position.y = 6.2;

  const ringB = new THREE.Mesh(new THREE.TorusGeometry(3.5, 0.2, 14, 48), glowMat);
  ringB.position.y = 6.2;

  const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(1.75, 0), glowMat);
  crystal.position.y = 6.2;

  group.add(dais, trim, ringA, ringB, crystal);
  return { group, ringA, ringB, crystal };
}

export function createLanternPost(warm = true): THREE.Group {
  const g = new THREE.Group();
  const iron = new THREE.MeshStandardMaterial({ color: 0x252b34, roughness: 0.45, metalness: 0.72 });
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.13, 4.3, 10), iron);
  pole.position.y = 2.15;
  pole.castShadow = true;
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.08, 0.08), iron);
  arm.position.set(0.24, 4.15, 0);
  const lamp = new THREE.Mesh(
    new THREE.SphereGeometry(0.28, 10, 10),
    new THREE.MeshStandardMaterial({
      color: warm ? 0xffe4b2 : 0x9ef0ff,
      emissive: warm ? 0xffa83e : 0x3acbff,
      emissiveIntensity: 1.55,
      roughness: 0.18,
    })
  );
  lamp.position.set(0.45, 3.92, 0);
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.28, 8), iron);
  cap.position.set(0.45, 4.2, 0);
  g.add(pole, arm, lamp, cap);
  return g;
}

export function createFreightCarGroup(tex: ProceduralTextureSet, color = 0x8a3d32): THREE.Group {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ map: tex.wood, color, roughness: 0.68 });
  const ironMat = new THREE.MeshStandardMaterial({ map: tex.metal, color: 0x30363e, roughness: 0.48, metalness: 0.65 });

  const bed = new THREE.Mesh(new THREE.BoxGeometry(3.3, 0.42, 9.4), ironMat);
  bed.position.y = 0.85;
  const car = new THREE.Mesh(new THREE.BoxGeometry(3.15, 2.95, 8.9), bodyMat);
  car.position.y = 2.52;
  car.castShadow = true;
  car.receiveShadow = true;
  const roof = new THREE.Mesh(new THREE.CylinderGeometry(1.65, 1.65, 9.0, 12, 1, false, 0, Math.PI), ironMat);
  roof.rotation.z = Math.PI / 2;
  roof.rotation.y = Math.PI / 2;
  roof.scale.set(0.35, 1, 1);
  roof.position.y = 4.0;
  g.add(bed, car, roof);

  const wGeo = new THREE.CylinderGeometry(0.44, 0.44, 0.22, 14);
  wGeo.rotateZ(Math.PI / 2);
  for (const wz of [-3.4, -2.3, 2.3, 3.4]) {
    for (const wx of [-1.2, 1.2]) {
      const w = new THREE.Mesh(wGeo, ironMat);
      w.position.set(wx, 0.44, wz);
      g.add(w);
    }
  }
  return g;
}
