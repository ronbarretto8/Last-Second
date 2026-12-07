import * as THREE from 'three';
import { BossId } from '../types/game';
import { ProceduralTextureSet } from './textures';

export interface AerenRig {
  root: THREE.Group;
  hips: THREE.Group;
  torso: THREE.Group;
  head: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  cloakGroup: THREE.Group;
  cloakLeftWing: THREE.Mesh;
  cloakRightWing: THREE.Mesh;
  cloakCenter: THREE.Mesh;
  cloakGlowMat: THREE.MeshStandardMaterial;
  dawnbladeMesh: THREE.Group;
  sunbowMesh: THREE.Group;
  aegisMesh: THREE.Group;
  slashArcMesh: THREE.Mesh;
  shadow: THREE.Mesh;
}

export interface LyraRig {
  root: THREE.Group;
  body: THREE.Group;
  head: THREE.Group;
  cloakHem: THREE.Mesh;
  auraMat: THREE.MeshStandardMaterial;
  shadow: THREE.Mesh;
}

export interface BossRig {
  root: THREE.Group;
  body: THREE.Group;
  head: THREE.Group;
  armL: THREE.Group;
  armR: THREE.Group;
  coreMesh: THREE.Mesh;
  auraRing: THREE.Mesh;
  telegraphRing: THREE.Mesh;
  coreMat: THREE.MeshStandardMaterial;
  shadow: THREE.Mesh;
}

export interface CorruptedMobRig {
  root: THREE.Group;
  body: THREE.Group;
  armL: THREE.Group;
  armR: THREE.Group;
  eyeMat: THREE.MeshStandardMaterial;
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
  cloakColor?: number;
  isRemnant?: boolean;
  isFaceless?: boolean;
  isMaskedWanderer?: boolean;
}

function makeShadowPlane(tex: ProceduralTextureSet, radius: number): THREE.Mesh {
  const geo = new THREE.PlaneGeometry(radius * 2, radius * 2);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({
    map: tex.contactShadow,
    transparent: true,
    depthWrite: false,
    opacity: 0.78,
  });
  const m = new THREE.Mesh(geo, mat);
  m.position.y = 0.03;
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
  const scleraMat = new THREE.MeshStandardMaterial({ color: 0xf4f0e8, roughness: 0.25 });
  const irisMat = new THREE.MeshStandardMaterial({ color: irisColor, roughness: 0.3 });
  const pupilMat = new THREE.MeshStandardMaterial({ color: 0x100e14, roughness: 0.15 });
  const shineMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

  for (const side of [-1, 1]) {
    const eye = new THREE.Group();
    eye.position.set(side * eyeSpacing, eyeY, eyeZ);

    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.035 * eyeScale, 12, 10), scleraMat);
    sclera.scale.set(0.95, 1.12, 0.55);

    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.024 * eyeScale, 10, 10), irisMat);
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

export function createAerenRig(tex: ProceduralTextureSet): AerenRig {
  const root = new THREE.Group();
  const hips = new THREE.Group();
  hips.position.y = 0.86;
  root.add(hips);

  const skinMat = new THREE.MeshStandardMaterial({ color: 0xdfb08c, roughness: 0.68 });
  const tunicMat = new THREE.MeshStandardMaterial({ color: 0xd8d0c1, roughness: 0.78 });
  const sashMat = new THREE.MeshStandardMaterial({ color: 0x1e4c66, roughness: 0.72 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xc99238, roughness: 0.32, metalness: 0.78 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x262d38, roughness: 0.88 });
  const bootMat = new THREE.MeshStandardMaterial({ color: 0x5c341d, roughness: 0.65 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x472918, roughness: 0.7 });
  const cloakMat = new THREE.MeshStandardMaterial({
    color: 0xb85220,
    roughness: 0.74,
    side: THREE.DoubleSide,
  });
  const cloakGlowMat = new THREE.MeshStandardMaterial({
    color: 0xdea142,
    emissive: 0x8f5616,
    emissiveIntensity: 0.18,
    roughness: 0.35,
    side: THREE.DoubleSide,
  });

  const torso = new THREE.Group();
  hips.add(torso);

  const pelvis = new THREE.Mesh(new THREE.CapsuleGeometry(0.15, 0.14, 6, 12), pantsMat);
  pelvis.rotation.z = Math.PI / 2;
  pelvis.position.y = 0.04;
  pelvis.castShadow = true;
  torso.add(pelvis);

  const chest = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.34, 8, 14), tunicMat);
  chest.position.set(0, 0.34, 0.01);
  chest.scale.set(1.08, 1, 0.82);
  chest.castShadow = true;
  torso.add(chest);

  const sash = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.028, 8, 20), sashMat);
  sash.position.set(0, 0.36, 0.01);
  sash.rotation.set(0.32, 0, -0.58);
  torso.add(sash);

  const pauldron = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), goldMat);
  pauldron.scale.set(1.15, 0.85, 1.05);
  pauldron.position.set(-0.26, 0.55, 0);
  pauldron.castShadow = true;
  torso.add(pauldron);

  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.205, 0.21, 0.06, 16), bootMat);
  belt.scale.set(1.06, 1, 0.78);
  belt.position.y = 0.12;
  const buckle = new THREE.Mesh(new THREE.OctahedronGeometry(0.045, 0), goldMat);
  buckle.position.set(0, 0.12, 0.17);
  torso.add(belt, buckle);

  // Articulated Magical Cloak
  const cloakGroup = new THREE.Group();
  cloakGroup.position.set(0, 0.56, -0.14);
  torso.add(cloakGroup);

  const cloakCenter = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.92, 0.04), cloakMat);
  cloakCenter.position.set(0, -0.45, -0.04);
  cloakCenter.castShadow = true;
  const hemTrim = new THREE.Mesh(new THREE.BoxGeometry(0.47, 0.08, 0.045), cloakGlowMat);
  hemTrim.position.set(0, -0.43, 0);
  cloakCenter.add(hemTrim);

  const cloakLeftWing = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.78, 0.035), cloakMat);
  cloakLeftWing.position.set(-0.26, -0.38, -0.03);
  const wingGlowL = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.07, 0.04), cloakGlowMat);
  wingGlowL.position.y = -0.36;
  cloakLeftWing.add(wingGlowL);

  const cloakRightWing = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.78, 0.035), cloakMat);
  cloakRightWing.position.set(0.26, -0.38, -0.03);
  const wingGlowR = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.07, 0.04), cloakGlowMat);
  wingGlowR.position.y = -0.36;
  cloakRightWing.add(wingGlowR);

  cloakGroup.add(cloakCenter, cloakLeftWing, cloakRightWing);

  // Head & hair
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.086, 0.13, 10), skinMat);
  neck.position.set(0, 0.6, 0);
  torso.add(neck);

  const head = new THREE.Group();
  head.position.set(0, 0.67, 0);
  torso.add(head);

  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 14), skinMat);
  cranium.position.y = 0.15;
  cranium.scale.set(0.96, 1.06, 0.98);
  cranium.castShadow = true;
  head.add(cranium);

  addStylisedEyes(head, 0.165, 0.132, 0.052, 0x256785, 1.05);

  const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.168, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.64), hairMat);
  hairCap.position.set(0, 0.172, -0.015);
  hairCap.rotation.x = -0.2;
  head.add(hairCap);

  const tufts: Array<[number, number, number, number, number, number]> = [
    [0, 0.33, 0.05, -0.35, 0, 0.075],
    [-0.08, 0.31, 0.04, -0.25, 0.38, 0.07],
    [0.08, 0.31, 0.04, -0.3, -0.38, 0.07],
    [-0.14, 0.25, -0.01, -0.1, 0.68, 0.06],
    [0.14, 0.25, -0.01, -0.1, -0.68, 0.06],
    [0, 0.29, -0.09, -0.85, 0, 0.075],
  ];
  for (const [tx, ty, tz, rx, rz, rad] of tufts) {
    const tuft = new THREE.Mesh(new THREE.ConeGeometry(rad, rad * 2.4, 7), hairMat);
    tuft.position.set(tx, ty, tz);
    tuft.rotation.set(rx, 0, rz);
    head.add(tuft);
  }

  // Arms
  const buildArm = (side: number) => {
    const arm = new THREE.Group();
    arm.position.set(side * 0.26, 0.5, 0);
    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.058, 0.18, 6, 10), tunicMat);
    upper.position.y = -0.13;
    upper.castShadow = true;
    const bracer = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.055, 0.14, 10), goldMat);
    bracer.position.y = -0.34;
    const fore = new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.15, 6, 10), skinMat);
    fore.position.y = -0.36;
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.052, 8, 8), skinMat);
    hand.position.y = -0.47;
    arm.add(upper, fore, bracer, hand);
    torso.add(arm);
    return arm;
  };
  const leftArm = buildArm(-1);
  const rightArm = buildArm(1);

  // Dawnblade (Crisp metallic steel + subtle azure edge)
  const dawnbladeMesh = new THREE.Group();
  dawnbladeMesh.position.set(0, -0.47, 0.05);
  dawnbladeMesh.rotation.x = Math.PI / 2 - 0.12;
  const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 0.24, 8), goldMat);
  const guard = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.04, 0.06), goldMat);
  guard.position.y = 0.12;
  const bladeMat = new THREE.MeshStandardMaterial({
    color: 0x8ad9ed,
    emissive: 0x1b6d85,
    emissiveIntensity: 0.35,
    roughness: 0.2,
    metalness: 0.72,
  });
  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.95, 0.025), bladeMat);
  blade.position.y = 0.62;
  const bladeTip = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.18, 4), bladeMat);
  bladeTip.position.y = 1.18;
  bladeTip.rotation.y = Math.PI / 4;
  dawnbladeMesh.add(hilt, guard, blade, bladeTip);
  rightArm.add(dawnbladeMesh);

  // Sunbow
  const sunbowMesh = new THREE.Group();
  sunbowMesh.position.set(-0.04, -0.46, 0.06);
  const bowArc = new THREE.Mesh(
    new THREE.TorusGeometry(0.42, 0.026, 8, 22, Math.PI * 1.08),
    goldMat
  );
  bowArc.rotation.z = -Math.PI * 0.54;
  const bowString = new THREE.Mesh(
    new THREE.CylinderGeometry(0.006, 0.006, 0.82, 4),
    new THREE.MeshBasicMaterial({ color: 0xf0dcab })
  );
  bowString.position.z = -0.02;
  sunbowMesh.add(bowArc, bowString);
  sunbowMesh.visible = false;
  leftArm.add(sunbowMesh);

  // Aegis Shield
  const aegisMesh = new THREE.Group();
  aegisMesh.position.set(-0.09, -0.35, 0.07);
  aegisMesh.rotation.y = -Math.PI / 2;
  const shieldRim = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.04, 14), goldMat);
  shieldRim.rotation.x = Math.PI / 2;
  const shieldCore = new THREE.Mesh(
    new THREE.CylinderGeometry(0.25, 0.25, 0.05, 14),
    new THREE.MeshStandardMaterial({ color: 0x3b86a8, roughness: 0.3, metalness: 0.55 })
  );
  shieldCore.rotation.x = Math.PI / 2;
  aegisMesh.add(shieldRim, shieldCore);
  aegisMesh.visible = false;
  leftArm.add(aegisMesh);

  const slashArcMesh = new THREE.Mesh(
    new THREE.RingGeometry(0.9, 1.55, 22, 1, -Math.PI * 0.4, Math.PI * 0.8),
    new THREE.MeshBasicMaterial({
      color: 0x5cd8ff,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  slashArcMesh.rotation.x = -Math.PI / 2;
  slashArcMesh.position.set(0, 1.05, 0.45);
  root.add(slashArcMesh);

  const buildLeg = (side: number) => {
    const leg = new THREE.Group();
    leg.position.set(side * 0.11, -0.02, 0);
    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.26, 6, 10), pantsMat);
    thigh.position.y = -0.18;
    thigh.castShadow = true;
    const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.24, 6, 10), pantsMat);
    shin.position.y = -0.49;
    const bootUpper = new THREE.Mesh(new THREE.CapsuleGeometry(0.072, 0.11, 6, 10), bootMat);
    bootUpper.position.y = -0.72;
    const bootToe = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), bootMat);
    bootToe.scale.set(0.95, 0.72, 1.4);
    bootToe.position.set(0, -0.78, 0.06);
    leg.add(thigh, shin, bootUpper, bootToe);
    hips.add(leg);
    return leg;
  };
  const leftLeg = buildLeg(-1);
  const rightLeg = buildLeg(1);

  const shadow = makeShadowPlane(tex, 0.6);
  root.add(shadow);

  return {
    root,
    hips,
    torso,
    head,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    cloakGroup,
    cloakLeftWing,
    cloakRightWing,
    cloakCenter,
    cloakGlowMat,
    dawnbladeMesh,
    sunbowMesh,
    aegisMesh,
    slashArcMesh,
    shadow,
  };
}

export function createLyraRig(tex: ProceduralTextureSet): LyraRig {
  const root = new THREE.Group();
  const body = new THREE.Group();
  body.position.y = 0.05;
  root.add(body);

  const auraMat = new THREE.MeshStandardMaterial({
    color: 0xe3dfd5,
    emissive: 0x453a28,
    emissiveIntensity: 0.12,
    roughness: 0.65,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0xc99638,
    roughness: 0.3,
    metalness: 0.75,
  });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xe8c3a6, roughness: 0.62 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0xdcc394, roughness: 0.65 });

  const cloakHem = new THREE.Mesh(new THREE.ConeGeometry(0.46, 1.32, 16, 1, true), auraMat);
  cloakHem.position.y = 0.72;
  cloakHem.castShadow = true;
  body.add(cloakHem);

  const goldTrim = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.022, 8, 24), trimMat);
  goldTrim.rotation.x = Math.PI / 2;
  goldTrim.position.y = 0.08;
  body.add(goldTrim);

  const shoulders = new THREE.Mesh(new THREE.SphereGeometry(0.26, 14, 10), auraMat);
  shoulders.scale.set(1.1, 0.75, 0.95);
  shoulders.position.y = 1.24;
  body.add(shoulders);

  const head = new THREE.Group();
  head.position.y = 1.48;
  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.155, 16, 14), skinMat);
  cranium.scale.set(0.95, 1.05, 0.96);
  head.add(cranium);
  addStylisedEyes(head, 0.015, 0.13, 0.05, 0x3b8bb8, 1.05);

  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.168, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.68), hairMat);
  hair.position.set(0, 0.025, -0.02);
  head.add(hair);

  const hood = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.34, 14), auraMat);
  hood.rotation.x = -0.35;
  hood.position.set(0, 0.1, -0.1);
  head.add(hood);

  body.add(head);
  root.add(makeShadowPlane(tex, 0.52));

  return { root, body, head, cloakHem, auraMat, shadow: root.children[1] as THREE.Mesh };
}

export function createNpcRig(tex: ProceduralTextureSet, style: NpcStyle): THREE.Group {
  const s = style.scale ?? 1;
  const group = new THREE.Group();
  const isRem = Boolean(style.isRemnant);

  const coatMat = new THREE.MeshStandardMaterial({
    color: style.coatColor,
    roughness: isRem ? 0.42 : 0.8,
    transparent: isRem,
    opacity: isRem ? 0.82 : 1,
    emissive: isRem ? style.coatColor : 0x000000,
    emissiveIntensity: isRem ? 0.28 : 0,
  });
  const pantsMat = new THREE.MeshStandardMaterial({
    color: style.pantsColor,
    roughness: 0.85,
    transparent: isRem,
    opacity: isRem ? 0.78 : 1,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: style.skinColor,
    roughness: 0.66,
    transparent: isRem,
    opacity: isRem ? 0.85 : 1,
  });
  const hairMat = new THREE.MeshStandardMaterial({ color: style.hairColor, roughness: 0.72 });

  for (const side of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.56, 6, 10), pantsMat);
    leg.position.set(side * 0.1, 0.4, 0);
    leg.castShadow = !isRem;
    const shoe = new THREE.Mesh(
      new THREE.SphereGeometry(0.078, 8, 8),
      new THREE.MeshStandardMaterial({ color: 0x302119, roughness: 0.7 })
    );
    shoe.scale.set(0.95, 0.65, 1.38);
    shoe.position.set(side * 0.1, 0.05, 0.04);
    group.add(leg, shoe);
  }

  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.19, 0.36, 8, 12), coatMat);
  torso.position.y = 1.06;
  torso.scale.set(1.08, 1, 0.82);
  torso.castShadow = !isRem;
  group.add(torso);

  if (style.cloakColor !== undefined) {
    const cape = new THREE.Mesh(
      new THREE.ConeGeometry(0.32, 0.95, 10),
      new THREE.MeshStandardMaterial({ color: style.cloakColor, roughness: 0.72 })
    );
    cape.position.set(0, 0.92, -0.1);
    group.add(cape);
  }

  if (style.apron) {
    const apron = new THREE.Mesh(
      new THREE.CylinderGeometry(0.195, 0.22, 0.56, 12, 1, false, -Math.PI * 0.35, Math.PI * 0.7),
      new THREE.MeshStandardMaterial({ color: 0xd9d0c1, roughness: 0.86 })
    );
    apron.position.set(0, 0.92, 0.02);
    group.add(apron);
  }

  const head = new THREE.Group();
  head.position.y = 1.46;
  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.155, 16, 14), skinMat);
  cranium.scale.set(0.96, 1.06, 0.98);
  head.add(cranium);

  if (style.isMaskedWanderer) {
    const mask = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.28, 0.08),
      new THREE.MeshStandardMaterial({ color: 0xcfc7b6, roughness: 0.45, metalness: 0.25 })
    );
    mask.position.set(0, 0, 0.13);
    const eyeSlit = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 0.035, 0.09),
      new THREE.MeshStandardMaterial({ color: 0x3ec8ff, emissive: 0x1a82b8, emissiveIntensity: 0.7 })
    );
    eyeSlit.position.set(0, 0.02, 0.135);
    head.add(mask, eyeSlit);
  } else if (!style.isFaceless) {
    addStylisedEyes(head, 0.02, 0.13, 0.052, 0x3b4d5e, 0.95);
  }

  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.165, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.58), hairMat);
  hair.position.set(0, 0.03, -0.015);
  hair.rotation.x = -0.2;
  head.add(hair);

  if (style.hatColor !== undefined) {
    const hatMat = new THREE.MeshStandardMaterial({ color: style.hatColor, roughness: 0.72 });
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.25, 0.03, 16), hatMat);
    brim.position.y = 0.13;
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.165, 0.13, 14), hatMat);
    crown.position.y = 0.21;
    head.add(brim, crown);
  }
  group.add(head);

  for (const side of [-1, 1]) {
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.36, 6, 8), coatMat);
    arm.position.set(side * 0.25, 1.04, 0);
    arm.rotation.z = side * 0.12;
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), skinMat);
    hand.position.set(side * 0.28, 0.8, 0.02);
    group.add(arm, hand);
  }

  if (!isRem) {
    group.add(makeShadowPlane(tex, 0.52));
  }
  group.scale.setScalar(s);
  return group;
}

export function createCorruptedMobRig(
  tex: ProceduralTextureSet,
  kind: 'shadow_stalker' | 'shadow_tree' | 'hollow_wisp'
): CorruptedMobRig {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const darkMat = new THREE.MeshStandardMaterial({
    color: kind === 'shadow_tree' ? 0x221a20 : 0x161420,
    roughness: 0.78,
    metalness: 0.2,
  });
  const eyeMat = new THREE.MeshStandardMaterial({
    color: 0xe6405b,
    emissive: 0xa81c36,
    emissiveIntensity: 0.75,
  });

  const armL = new THREE.Group();
  const armR = new THREE.Group();

  if (kind === 'shadow_tree') {
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.58, 2.8, 8), darkMat);
    trunk.position.y = 1.4;
    trunk.castShadow = true;
    const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(1.15, 1), darkMat);
    crown.position.y = 3.1;
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), eyeMat);
    eye.position.set(0, 1.9, 0.42);
    body.add(trunk, crown, eye);

    for (const [side, grp] of [
      [-1, armL],
      [1, armR],
    ] as const) {
      grp.position.set(side * 0.52, 2.1, 0);
      const branch = new THREE.Mesh(new THREE.ConeGeometry(0.16, 1.45, 6), darkMat);
      branch.rotation.z = side * 0.9;
      branch.position.x = side * 0.55;
      grp.add(branch);
      body.add(grp);
    }
  } else if (kind === 'hollow_wisp') {
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 1), darkMat);
    core.position.y = 1.45;
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 10), eyeMat);
    eye.position.set(0, 1.45, 0.34);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.05, 6, 16), eyeMat);
    ring.position.y = 1.45;
    body.add(core, eye, ring, armL, armR);
  } else {
    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 0.72, 6, 10), darkMat);
    torso.position.y = 1.08;
    torso.castShadow = true;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 10), darkMat);
    head.position.y = 1.72;
    const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.045, 6, 6), eyeMat);
    eyeL.position.set(-0.08, 1.74, 0.19);
    const eyeR = eyeL.clone();
    eyeR.position.x = 0.08;
    body.add(torso, head, eyeL, eyeR);

    for (const [side, grp] of [
      [-1, armL],
      [1, armR],
    ] as const) {
      grp.position.set(side * 0.36, 1.4, 0);
      const claw = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.78, 6), darkMat);
      claw.rotation.x = Math.PI;
      claw.position.y = -0.35;
      grp.add(claw);
      body.add(grp);
    }
  }

  const shadow = makeShadowPlane(tex, 0.72);
  root.add(shadow);
  return { root, body, armL, armR, eyeMat, shadow };
}

export function createBossRig(bossId: BossId, tex: ProceduralTextureSet): BossRig {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const paletteMap: Record<BossId, { armor: number; accent: number; core: number; scale: number }> = {
    watcher: { armor: 0x262533, accent: 0x9c7c44, core: 0xd63850, scale: 1.25 },
    rootbound: { armor: 0x263022, accent: 0x5c3e26, core: 0xd94e34, scale: 1.4 },
    conductor: { armor: 0x222a36, accent: 0xb08036, core: 0x3ba8d6, scale: 1.3 },
    drowned_king: { armor: 0x182b3b, accent: 0x5f8fa3, core: 0x32bad6, scale: 1.42 },
    starless_sentinel: { armor: 0x241f38, accent: 0xc29842, core: 0x9b52cc, scale: 1.45 },
    hollow_experiment: { armor: 0x1c1926, accent: 0x8995ab, core: 0xd62e60, scale: 1.2 },
    wanderer: { armor: 0x2a3242, accent: 0xcfc7b6, core: 0x45b4d6, scale: 1.12 },
    first_keeper: { armor: 0x30261e, accent: 0xc99638, core: 0xd99e36, scale: 1.35 },
  };
  const pal = paletteMap[bossId];

  const armorMat = new THREE.MeshStandardMaterial({ map: tex.metal, color: pal.armor, roughness: 0.5, metalness: 0.55 });
  const accentMat = new THREE.MeshStandardMaterial({ color: pal.accent, roughness: 0.35, metalness: 0.72 });
  const coreMat = new THREE.MeshStandardMaterial({
    color: pal.core,
    emissive: pal.core,
    emissiveIntensity: 0.55,
    roughness: 0.25,
  });

  // Layered armored breastplate, waist tassets & legs
  for (const side of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.7, 6, 10), armorMat);
    leg.position.set(side * 0.28, 0.55, 0);
    leg.castShadow = true;
    body.add(leg);
  }

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.44, 1.5, 8), armorMat);
  torso.position.y = 1.7;
  torso.castShadow = true;
  const breastTrim = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.07, 6, 12), accentMat);
  breastTrim.rotation.x = Math.PI / 2;
  breastTrim.position.y = 2.05;
  body.add(torso, breastTrim);

  const coreMesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), coreMat);
  coreMesh.position.set(0, 1.78, 0.56);
  body.add(coreMesh);

  const head = new THREE.Group();
  head.position.set(0, 2.75, 0);
  const helm = new THREE.Mesh(new THREE.DodecahedronGeometry(0.38, 0), armorMat);
  head.add(helm);

  if (bossId === 'watcher') {
    const clockFace = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.52, 0.14, 18), accentMat);
    clockFace.rotation.x = Math.PI / 2;
    const dial = new THREE.Mesh(
      new THREE.CylinderGeometry(0.44, 0.44, 0.16, 18),
      new THREE.MeshStandardMaterial({ map: tex.clockDial, roughness: 0.5 })
    );
    dial.rotation.x = Math.PI / 2;
    head.add(clockFace, dial);
  } else if (bossId === 'drowned_king' || bossId === 'first_keeper') {
    const crown = new THREE.Mesh(new THREE.ConeGeometry(0.44, 0.55, 6), accentMat);
    crown.position.y = 0.46;
    head.add(crown);
  } else if (bossId === 'wanderer') {
    const mask = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.5, 0.12), accentMat);
    mask.position.z = 0.34;
    const slit = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.08, 0.14), coreMat);
    slit.position.set(0, 0.04, 0.36);
    head.add(mask, slit);
  } else if (bossId === 'starless_sentinel') {
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.06, 8, 22), accentMat);
    halo.position.z = -0.15;
    head.add(halo);
  }
  body.add(head);

  const armL = new THREE.Group();
  armL.position.set(-0.92, 2.2, 0);
  const armR = new THREE.Group();
  armR.position.set(0.92, 2.2, 0);

  for (const [side, grp] of [
    [-1, armL],
    [1, armR],
  ] as const) {
    const shoulder = new THREE.Mesh(new THREE.DodecahedronGeometry(0.28, 0), accentMat);
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.15, 0.9, 6, 8), armorMat);
    arm.position.y = -0.52;
    arm.castShadow = true;
    grp.add(shoulder, arm);
    if (side === 1) {
      const wep = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.85, 0.08), accentMat);
      wep.position.set(0, -1.3, 0.38);
      wep.rotation.x = Math.PI / 2.6;
      const edge = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.65, 0.1), coreMat);
      edge.position.copy(wep.position);
      edge.rotation.copy(wep.rotation);
      grp.add(wep, edge);
    }
    body.add(grp);
  }

  const auraRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.45, 0.04, 8, 36),
    new THREE.MeshBasicMaterial({ color: pal.core, transparent: true, opacity: 0.35 })
  );
  auraRing.rotation.x = Math.PI / 2;
  auraRing.position.y = 0.25;
  body.add(auraRing);

  const telegraphRing = new THREE.Mesh(
    new THREE.RingGeometry(2.6, 3.15, 36),
    new THREE.MeshBasicMaterial({
      color: 0xe6354a,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  telegraphRing.rotation.x = -Math.PI / 2;
  telegraphRing.position.y = 0.06;
  root.add(telegraphRing);

  body.scale.setScalar(pal.scale);
  const shadow = makeShadowPlane(tex, 1.45);
  root.add(shadow);

  return { root, body, head, armL, armR, coreMesh, auraRing, telegraphRing, coreMat, shadow };
}

export function createFloatingIsland(
  tex: ProceduralTextureSet,
  opts: {
    radius: number;
    depth: number;
    surface?: 'grass' | 'marble' | 'rock';
    goldRim?: boolean;
  }
): THREE.Group {
  const g = new THREE.Group();
  const topMat =
    opts.surface === 'marble'
      ? new THREE.MeshStandardMaterial({
          map: tex.marble,
          bumpMap: tex.marbleBump,
          bumpScale: 0.07,
          color: 0xcfc4ae,
          roughness: 0.78,
        })
      : opts.surface === 'rock'
        ? new THREE.MeshStandardMaterial({
            map: tex.rock,
            bumpMap: tex.rockBump,
            bumpScale: 0.1,
            color: 0x565c69,
            roughness: 0.9,
          })
        : new THREE.MeshStandardMaterial({
            map: tex.grass,
            bumpMap: tex.grassBump,
            bumpScale: 0.08,
            roughness: 0.9,
          });

  const cliffMat = new THREE.MeshStandardMaterial({
    map: tex.rock,
    bumpMap: tex.rockBump,
    bumpScale: 0.12,
    color: 0x5c626e,
    roughness: 0.92,
  });

  // Top walkable cap
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(opts.radius, opts.radius * 0.96, 1.4, 28), topMat);
  cap.position.y = -0.7;
  cap.receiveShadow = true;
  g.add(cap);

  // Dark carved cliff rim collar for sharp edge readability
  const rimCollar = new THREE.Mesh(
    new THREE.TorusGeometry(opts.radius, 0.26, 8, 36),
    opts.goldRim
      ? new THREE.MeshStandardMaterial({ color: 0xb88b3a, roughness: 0.4, metalness: 0.65 })
      : cliffMat
  );
  rimCollar.rotation.x = Math.PI / 2;
  rimCollar.position.y = -0.1;
  g.add(rimCollar);

  // Tapered rocky under-cone
  const spire = new THREE.Mesh(new THREE.ConeGeometry(opts.radius * 0.94, opts.depth, 14), cliffMat);
  spire.rotation.x = Math.PI;
  spire.position.y = -1.4 - opts.depth * 0.5;
  g.add(spire);

  // Chunky rock outcrops around rim
  const rockCount = Math.max(6, Math.floor(opts.radius * 0.6));
  for (let i = 0; i < rockCount; i++) {
    const a = (i / rockCount) * Math.PI * 2;
    const chunk = new THREE.Mesh(new THREE.DodecahedronGeometry(opts.radius * 0.18, 0), cliffMat);
    chunk.position.set(
      Math.cos(a) * opts.radius * 0.84,
      -1.8 - (i % 3) * (opts.depth * 0.14),
      Math.sin(a) * opts.radius * 0.84
    );
    chunk.scale.set(1.1, 1.4, 0.9);
    g.add(chunk);
  }

  return g;
}

export function createTempleColonnade(
  tex: ProceduralTextureSet,
  opts: { radius?: number; pillars?: number; height?: number; ivy?: boolean } = {}
): THREE.Group {
  const g = new THREE.Group();
  const r = opts.radius ?? 5.5;
  const count = opts.pillars ?? 10;
  const h = opts.height ?? 5.6;

  const marbleMat = new THREE.MeshStandardMaterial({
    map: tex.marble,
    bumpMap: tex.marbleBump,
    bumpScale: 0.06,
    color: 0xd1c5b0,
    roughness: 0.72,
  });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xc29138, roughness: 0.32, metalness: 0.75 });
  const ivyMat = new THREE.MeshStandardMaterial({ color: 0x3b6e2c, roughness: 0.85 });

  const floor = new THREE.Mesh(new THREE.CylinderGeometry(r + 0.8, r + 1.2, 0.7, 22), marbleMat);
  floor.position.y = 0.35;
  floor.receiveShadow = true;
  g.add(floor);

  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    const px = Math.cos(a) * r;
    const pz = Math.sin(a) * r;

    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.44, 0.85, 10), goldMat);
    base.position.set(px, 1.05, pz);
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, h, 10), marbleMat);
    col.position.set(px, 1.45 + h * 0.5, pz);
    col.castShadow = true;
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.3, 0.42, 10), goldMat);
    cap.position.set(px, 1.45 + h + 0.2, pz);
    g.add(base, col, cap);
  }

  const ringRoof = new THREE.Mesh(new THREE.CylinderGeometry(r + 0.65, r + 0.65, 0.65, 22), marbleMat);
  ringRoof.position.y = 1.9 + h;
  ringRoof.castShadow = true;
  const ringTrim = new THREE.Mesh(new THREE.TorusGeometry(r + 0.68, 0.14, 8, 28), goldMat);
  ringTrim.rotation.x = Math.PI / 2;
  ringTrim.position.y = 1.9 + h;
  g.add(ringRoof, ringTrim);

  if (opts.ivy !== false) {
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + 0.2;
      const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(0.65, 1), ivyMat);
      bush.scale.set(1.2, 0.65, 0.8);
      bush.position.set(Math.cos(a) * (r + 0.5), 1.95 + h, Math.sin(a) * (r + 0.5));
      g.add(bush);
    }
  }
  return g;
}

export function createSanctuarySpire(tex: ProceduralTextureSet, scale = 1): THREE.Group {
  const g = new THREE.Group();
  const slateMat = new THREE.MeshStandardMaterial({ map: tex.rock, color: 0x35404f, roughness: 0.8 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xc9963a, roughness: 0.3, metalness: 0.78 });

  const tier1 = new THREE.Mesh(new THREE.BoxGeometry(5.8, 3.2, 5.8), slateMat);
  tier1.position.y = 1.6;
  tier1.castShadow = true;
  tier1.receiveShadow = true;
  const tier2 = new THREE.Mesh(new THREE.BoxGeometry(4.1, 2.4, 4.1), slateMat);
  tier2.position.y = 4.4;
  tier2.castShadow = true;
  const trim = new THREE.Mesh(new THREE.BoxGeometry(4.35, 0.26, 4.35), goldMat);
  trim.position.y = 5.65;
  const spire = new THREE.Mesh(new THREE.ConeGeometry(1.6, 3.4, 4), goldMat);
  spire.rotation.y = Math.PI / 4;
  spire.position.y = 7.45;
  const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(1.65, 2.35, 0.24), goldMat);
  doorFrame.position.set(0, 1.18, 2.86);
  const doorGlow = new THREE.Mesh(
    new THREE.BoxGeometry(1.3, 2.0, 0.28),
    new THREE.MeshStandardMaterial({ color: 0x382a1e, roughness: 0.7 })
  );
  doorGlow.position.set(0, 1.15, 2.9);
  g.add(tier1, tier2, trim, spire, doorFrame, doorGlow);
  g.scale.setScalar(scale);
  return g;
}

export function createRuneMonolith(tex: ProceduralTextureSet, glowColor = 0x3ecbff): THREE.Group {
  const g = new THREE.Group();
  const slab = new THREE.Mesh(
    new THREE.BoxGeometry(1.15, 3.3, 0.72),
    new THREE.MeshStandardMaterial({
      map: tex.runeStone,
      emissive: glowColor,
      emissiveMap: tex.runeStone,
      emissiveIntensity: 0.25,
      roughness: 0.8,
    })
  );
  slab.position.y = 1.65;
  slab.rotation.z = 0.05;
  slab.castShadow = true;

  const band = new THREE.Mesh(
    new THREE.BoxGeometry(1.22, 0.22, 0.78),
    new THREE.MeshStandardMaterial({ color: glowColor, emissive: glowColor, emissiveIntensity: 0.45 })
  );
  band.position.y = 2.3;
  band.rotation.z = 0.05;
  g.add(slab, band);
  return g;
}

export function createWaterfallMesh(tex: ProceduralTextureSet, width = 4, height = 22): THREE.Group {
  const g = new THREE.Group();
  const stream = new THREE.Mesh(
    new THREE.PlaneGeometry(width, height),
    new THREE.MeshStandardMaterial({
      map: tex.waterfall,
      color: 0x5cc4eb,
      transparent: true,
      opacity: 0.86,
      side: THREE.DoubleSide,
    })
  );
  stream.position.y = -height * 0.5;
  const mist = new THREE.Mesh(
    new THREE.SphereGeometry(width * 0.8, 10, 8),
    new THREE.MeshBasicMaterial({ color: 0xc2e2f2, transparent: true, opacity: 0.45 })
  );
  mist.scale.set(1.2, 0.45, 0.9);
  mist.position.y = -height;
  g.add(stream, mist);
  return g;
}

export function createWindUpdraftColumn(radius: number, height: number): THREE.Group {
  const g = new THREE.Group();
  const colMat = new THREE.MeshBasicMaterial({
    color: 0x52c8e8,
    transparent: true,
    opacity: 0.14,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const col = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.95, radius * 0.68, height, 16, 1, true), colMat);
  col.position.y = height * 0.5;
  g.add(col);

  for (let i = 0; i < 4; i++) {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(radius * 0.72, 0.05, 6, 20),
      new THREE.MeshBasicMaterial({ color: 0x8be4fa, transparent: true, opacity: 0.42 })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = (i / 4) * height + 1.5;
    ring.userData.baseY = ring.position.y;
    ring.userData.maxH = height;
    g.add(ring);
  }
  return g;
}

export function createHeartOfDawnGroup(): {
  group: THREE.Group;
  ringA: THREE.Mesh;
  ringB: THREE.Mesh;
  crystal: THREE.Mesh;
} {
  const group = new THREE.Group();
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xc99238, roughness: 0.28, metalness: 0.85 });
  const coreMat = new THREE.MeshStandardMaterial({
    color: 0xf5c85b,
    emissive: 0xc97b1e,
    emissiveIntensity: 0.65,
    roughness: 0.18,
  });

  const ringA = new THREE.Mesh(new THREE.TorusGeometry(6.2, 0.32, 12, 48), goldMat);
  ringA.position.y = 7.4;
  const ringB = new THREE.Mesh(new THREE.TorusGeometry(4.4, 0.24, 12, 48), goldMat);
  ringB.position.y = 7.4;
  const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(2.4, 1), coreMat);
  crystal.position.y = 7.4;

  group.add(ringA, ringB, crystal);
  return { group, ringA, ringB, crystal };
}

export function createHouseGroup(
  tex: ProceduralTextureSet,
  opts: { w: number; h: number; d: number; wallColor: number; roofColor: number; lit?: boolean }
): THREE.Group {
  const g = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({
    map: tex.marble,
    bumpMap: tex.marbleBump,
    bumpScale: 0.06,
    color: 0xada28e,
    roughness: 0.82,
  });
  const wallMat = new THREE.MeshStandardMaterial({
    map: tex.wood,
    bumpMap: tex.woodBump,
    bumpScale: 0.05,
    color: opts.wallColor,
    roughness: 0.82,
  });
  const roofMat = new THREE.MeshStandardMaterial({ map: tex.roofTile, color: opts.roofColor, roughness: 0.76 });
  const beamMat = new THREE.MeshStandardMaterial({ color: 0x3b2517, roughness: 0.85 });
  const winMat = new THREE.MeshStandardMaterial({
    color: opts.lit !== false ? 0xe8b566 : 0x263242,
    emissive: opts.lit !== false ? 0x8c5619 : 0x000000,
    emissiveIntensity: opts.lit !== false ? 0.35 : 0,
  });

  const base = new THREE.Mesh(new THREE.BoxGeometry(opts.w + 0.45, 0.65, opts.d + 0.45), stoneMat);
  base.position.y = 0.32;
  base.receiveShadow = true;
  g.add(base);

  const body = new THREE.Mesh(new THREE.BoxGeometry(opts.w, opts.h, opts.d), wallMat);
  body.position.y = 0.65 + opts.h / 2;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  // Timber corner beams for crisp silhouette definition
  for (const bx of [-opts.w / 2, opts.w / 2]) {
    for (const bz of [-opts.d / 2, opts.d / 2]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.26, opts.h + 0.1, 0.26), beamMat);
      post.position.set(bx, 0.65 + opts.h / 2, bz);
      g.add(post);
    }
  }

  const roofH = Math.max(2.0, opts.w * 0.4);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(opts.w, opts.d) * 0.84, roofH, 4), roofMat);
  roof.rotation.y = Math.PI / 4;
  roof.position.y = 0.65 + opts.h + roofH / 2 - 0.15;
  roof.castShadow = true;
  g.add(roof);

  const door = new THREE.Mesh(new THREE.BoxGeometry(1.2, 2.2, 0.16), beamMat);
  door.position.set(0, 1.72, opts.d / 2 + 0.05);
  g.add(door);

  for (const side of [-1, 1]) {
    const win = new THREE.Mesh(new THREE.BoxGeometry(1.05, 1.0, 0.12), winMat);
    win.position.set(side * opts.w * 0.28, 2.25, opts.d / 2 + 0.06);
    g.add(win);
  }
  return g;
}

export function createClockTowerGroup(tex: ProceduralTextureSet): THREE.Group {
  const g = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({
    map: tex.marble,
    bumpMap: tex.marbleBump,
    bumpScale: 0.07,
    color: 0xbcb09b,
    roughness: 0.78,
  });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x453b31, roughness: 0.75 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xb88935, roughness: 0.3, metalness: 0.78 });
  const copperMat = new THREE.MeshStandardMaterial({ color: 0x2d6156, roughness: 0.48, metalness: 0.35 });
  const dialMat = new THREE.MeshStandardMaterial({
    map: tex.clockDial,
    emissive: 0x5c4422,
    emissiveMap: tex.clockDial,
    emissiveIntensity: 0.22,
    roughness: 0.45,
  });

  const plinth = new THREE.Mesh(new THREE.BoxGeometry(5.2, 2.4, 5.2), stoneMat);
  plinth.position.y = 1.2;
  plinth.castShadow = true;
  const plinthTrim = new THREE.Mesh(new THREE.BoxGeometry(5.5, 0.35, 5.5), trimMat);
  plinthTrim.position.y = 2.45;
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.55, 8.2, 8), stoneMat);
  shaft.rotation.y = Math.PI / 8;
  shaft.position.y = 6.4;
  shaft.castShadow = true;
  const belfry = new THREE.Mesh(new THREE.BoxGeometry(3.8, 2.8, 3.8), stoneMat);
  belfry.position.y = 11.8;
  const spire = new THREE.Mesh(new THREE.ConeGeometry(2.9, 4.8, 4), copperMat);
  spire.rotation.y = Math.PI / 4;
  spire.position.y = 15.6;
  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 10), goldMat);
  finial.position.y = 18.1;
  g.add(plinth, plinthTrim, shaft, belfry, spire, finial);

  const dirs: Array<[number, number, number]> = [
    [0, 1.94, 0],
    [0, -1.94, Math.PI],
    [1.94, 0, Math.PI / 2],
    [-1.94, 0, -Math.PI / 2],
  ];
  for (const [dx, dz, ry] of dirs) {
    const face = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.18, 0.12, 24), dialMat);
    face.rotation.x = Math.PI / 2;
    face.rotation.z = ry;
    face.position.set(dx, 11.8, dz);
    if (dx !== 0) face.rotation.set(0, 0, Math.PI / 2);
    g.add(face);
  }
  return g;
}

export function createPineTree(tex: ProceduralTextureSet, scale = 1, tint = 0x2e613a): THREE.Group {
  const g = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({ map: tex.bark, color: 0x573623, roughness: 0.92 });
  const baseCol = new THREE.Color(tint);
  const brightCol = baseCol.clone().offsetHSL(-0.02, 0.08, 0.08);
  const leafMatA = new THREE.MeshStandardMaterial({ color: baseCol, roughness: 0.82 });
  const leafMatB = new THREE.MeshStandardMaterial({ color: brightCol, roughness: 0.78 });

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.44, 3.6, 8), trunkMat);
  trunk.position.y = 1.8;
  trunk.castShadow = true;
  g.add(trunk);

  const layers = [
    { y: 2.9, r: 1.55, count: 5, rad: 1.15 },
    { y: 4.5, r: 1.15, count: 4, rad: 0.98 },
    { y: 6.0, r: 0.65, count: 3, rad: 0.78 },
  ];
  for (const layer of layers) {
    for (let i = 0; i < layer.count; i++) {
      const a = (i / layer.count) * Math.PI * 2 + layer.y;
      const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(layer.rad, 1), i % 2 === 0 ? leafMatA : leafMatB);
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

export function createBroadleafTree(tex: ProceduralTextureSet, scale = 1, tint = 0x457834): THREE.Group {
  const g = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({ map: tex.bark, color: 0x573824, roughness: 0.92 });
  const leafMat = new THREE.MeshStandardMaterial({ color: tint, roughness: 0.8 });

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

export function createStylisedRock(tex: ProceduralTextureSet, scale = 1, mossy = true): THREE.Group {
  const g = new THREE.Group();
  const rockMat = new THREE.MeshStandardMaterial({
    map: tex.rock,
    bumpMap: tex.rockBump,
    bumpScale: 0.1,
    color: 0x555b66,
    roughness: 0.88,
  });
  const main = new THREE.Mesh(new THREE.DodecahedronGeometry(1.15, 0), rockMat);
  main.scale.set(1.3, 0.85, 1.1);
  main.position.y = 0.65;
  main.castShadow = true;
  g.add(main);

  if (mossy) {
    const moss = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.95, 1),
      new THREE.MeshStandardMaterial({ color: 0x487530, roughness: 0.88 })
    );
    moss.scale.set(1.25, 0.34, 1.05);
    moss.position.y = 1.25;
    g.add(moss);
  }
  g.scale.setScalar(scale);
  return g;
}

export function createWildflowerCluster(variant = 0, glow = false): THREE.Group {
  const g = new THREE.Group();
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x3b692e, roughness: 0.84 });
  const colors = [0xd65340, 0xd6a636, 0x45b0cc, 0x9b66cc];
  const col = colors[variant % colors.length];
  const flowerMat = new THREE.MeshStandardMaterial({
    color: col,
    emissive: col,
    emissiveIntensity: glow ? 0.22 : 0.04,
    roughness: 0.6,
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

export function createObservatoryGroup(tex: ProceduralTextureSet): THREE.Group {
  const g = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({
    map: tex.marble,
    bumpMap: tex.marbleBump,
    bumpScale: 0.06,
    color: 0xbcb3a2,
    roughness: 0.76,
  });
  const domeMat = new THREE.MeshStandardMaterial({ map: tex.metal, color: 0x5c6d80, roughness: 0.34, metalness: 0.7 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xc29138, roughness: 0.28, metalness: 0.8 });

  const drum = new THREE.Mesh(new THREE.CylinderGeometry(6.3, 6.8, 5.2, 22), stoneMat);
  drum.position.y = 2.6;
  drum.castShadow = true;
  drum.receiveShadow = true;

  const trim = new THREE.Mesh(new THREE.TorusGeometry(6.35, 0.22, 8, 28), brassMat);
  trim.rotation.x = Math.PI / 2;
  trim.position.y = 5.15;

  const dome = new THREE.Mesh(new THREE.SphereGeometry(6.15, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.52), domeMat);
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
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x354354, roughness: 0.28, metalness: 0.84 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xc9963a, roughness: 0.28, metalness: 0.84 });
  const glowMat = new THREE.MeshStandardMaterial({
    color: 0x45c8ed,
    emissive: 0x1b7fa3,
    emissiveIntensity: 0.65,
    roughness: 0.2,
  });

  const dais = new THREE.Mesh(new THREE.CylinderGeometry(6.2, 7.4, 1.2, 24), frameMat);
  dais.position.y = 0.6;
  const ringA = new THREE.Mesh(new THREE.TorusGeometry(4.2, 0.24, 12, 40), brassMat);
  ringA.position.y = 5.4;
  const ringB = new THREE.Mesh(new THREE.TorusGeometry(3.0, 0.18, 12, 40), glowMat);
  ringB.position.y = 5.4;
  const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(1.5, 0), glowMat);
  crystal.position.y = 5.4;
  group.add(dais, ringA, ringB, crystal);
  return { group, ringA, ringB, crystal };
}

export function createLanternPost(warm = true): THREE.Group {
  const g = new THREE.Group();
  const iron = new THREE.MeshStandardMaterial({ color: 0x20252e, roughness: 0.45, metalness: 0.72 });
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.13, 4.3, 10), iron);
  pole.position.y = 2.15;
  pole.castShadow = true;
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.08, 0.08), iron);
  arm.position.set(0.24, 4.15, 0);
  const lamp = new THREE.Mesh(
    new THREE.SphereGeometry(0.24, 10, 10),
    new THREE.MeshStandardMaterial({
      color: warm ? 0xf2c574 : 0x6ecbe8,
      emissive: warm ? 0xbd751a : 0x1a789e,
      emissiveIntensity: 0.6,
      roughness: 0.22,
    })
  );
  lamp.position.set(0.45, 3.92, 0);
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.28, 8), iron);
  cap.position.set(0.45, 4.2, 0);
  g.add(pole, arm, lamp, cap);
  return g;
}

export function createFreightCarGroup(tex: ProceduralTextureSet, color = 0x3b4959): THREE.Group {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ map: tex.wood, color, roughness: 0.72 });
  const ironMat = new THREE.MeshStandardMaterial({ map: tex.metal, color: 0x242930, roughness: 0.48, metalness: 0.68 });
  const winMat = new THREE.MeshStandardMaterial({ color: 0x67b8d6, emissive: 0x1a5b75, emissiveIntensity: 0.35 });

  const bed = new THREE.Mesh(new THREE.BoxGeometry(3.3, 0.42, 9.4), ironMat);
  bed.position.y = 0.85;
  const car = new THREE.Mesh(new THREE.BoxGeometry(3.15, 2.95, 8.9), bodyMat);
  car.position.y = 2.52;
  car.castShadow = true;
  const roof = new THREE.Mesh(new THREE.CylinderGeometry(1.65, 1.65, 9.0, 12, 1, false, 0, Math.PI), ironMat);
  roof.rotation.z = Math.PI / 2;
  roof.rotation.y = Math.PI / 2;
  roof.scale.set(0.35, 1, 1);
  roof.position.y = 4.0;
  g.add(bed, car, roof);

  for (const wz of [-2.6, 0, 2.6]) {
    for (const wx of [-1.59, 1.59]) {
      const win = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.9, 1.3), winMat);
      win.position.set(wx, 2.8, wz);
      g.add(win);
    }
  }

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
