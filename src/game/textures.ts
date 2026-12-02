import * as THREE from 'three';

export interface ProceduralTextureSet {
  grass: THREE.CanvasTexture;
  grassBump: THREE.CanvasTexture;
  cobble: THREE.CanvasTexture;
  cobbleBump: THREE.CanvasTexture;
  wood: THREE.CanvasTexture;
  woodBump: THREE.CanvasTexture;
  bark: THREE.CanvasTexture;
  rock: THREE.CanvasTexture;
  rockBump: THREE.CanvasTexture;
  roofTile: THREE.CanvasTexture;
  metal: THREE.CanvasTexture;
  clockDial: THREE.CanvasTexture;
  cloud: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(size = 512): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  repeatX: number,
  repeatY: number,
  maxAniso: number,
  isColor = true
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.anisotropy = maxAniso;
  tex.needsUpdate = true;
  return tex;
}

export function createProceduralTextures(maxAniso = 4): ProceduralTextureSet {
  // 1. Painterly Stylised Meadow Grass + Bump
  const [gC, gCtx] = makeCanvas(512);
  const [gbC, gbCtx] = makeCanvas(512);
  gCtx.fillStyle = '#5f8b3e';
  gCtx.fillRect(0, 0, 512, 512);
  gbCtx.fillStyle = '#777777';
  gbCtx.fillRect(0, 0, 512, 512);

  // Soft painterly patches
  for (let i = 0; i < 180; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const r = 18 + Math.random() * 44;
    const grad = gCtx.createRadialGradient(x, y, 2, x, y, r);
    const warm = Math.random() > 0.45;
    grad.addColorStop(0, warm ? 'rgba(130, 178, 68, 0.35)' : 'rgba(54, 96, 52, 0.35)');
    grad.addColorStop(1, 'rgba(95, 139, 62, 0)');
    gCtx.fillStyle = grad;
    gCtx.beginPath();
    gCtx.arc(x, y, r, 0, Math.PI * 2);
    gCtx.fill();
  }
  // Brushstroke grass blades
  for (let i = 0; i < 2400; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const h = 5 + Math.random() * 9;
    gCtx.strokeStyle = i % 3 === 0 ? '#7fb34c' : i % 3 === 1 ? '#4d7738' : '#96c45a';
    gCtx.lineWidth = 1.6;
    gCtx.beginPath();
    gCtx.moveTo(x, y);
    gCtx.quadraticCurveTo(x + (Math.random() - 0.5) * 4, y - h * 0.5, x + (Math.random() - 0.5) * 5, y - h);
    gCtx.stroke();

    gbCtx.strokeStyle = i % 2 === 0 ? '#9c9c9c' : '#5c5c5c';
    gbCtx.lineWidth = 1.5;
    gbCtx.beginPath();
    gbCtx.moveTo(x, y);
    gbCtx.lineTo(x, y - h);
    gbCtx.stroke();
  }
  const grass = finalizeTexture(gC, 22, 22, maxAniso, true);
  const grassBump = finalizeTexture(gbC, 22, 22, maxAniso, false);

  // 2. Hand-Painted Beveled Cobblestone + Bump
  const [cC, cCtx] = makeCanvas(512);
  const [cbC, cbCtx] = makeCanvas(512);
  cCtx.fillStyle = '#474c54';
  cCtx.fillRect(0, 0, 512, 512);
  cbCtx.fillStyle = '#252525';
  cbCtx.fillRect(0, 0, 512, 512);

  const rows = 8;
  const cols = 8;
  const cell = 512 / rows;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const ox = (r % 2) * (cell * 0.5);
      const x = ((c * cell + ox) % 512) + 4;
      const y = r * cell + 4;
      const w = cell - 8;
      const h = cell - 8;
      const hueShift = Math.floor(Math.random() * 26);
      const baseR = 112 + hueShift;
      const baseG = 114 + hueShift;
      const baseB = 122 + hueShift;

      cCtx.fillStyle = `rgb(${baseR},${baseG},${baseB})`;
      cCtx.beginPath();
      cCtx.roundRect(x, y, w, h, 10);
      cCtx.fill();

      // Painterly top highlight & bottom shadow
      cCtx.fillStyle = 'rgba(255,245,225,0.22)';
      cCtx.beginPath();
      cCtx.roundRect(x + 3, y + 3, w - 6, h * 0.42, 7);
      cCtx.fill();

      // Subtle moss accent in seams
      if (Math.random() < 0.25) {
        cCtx.fillStyle = 'rgba(88, 128, 62, 0.45)';
        cCtx.beginPath();
        cCtx.arc(x, y, 5, 0, Math.PI * 2);
        cCtx.fill();
      }

      cbCtx.fillStyle = '#dadada';
      cbCtx.beginPath();
      cbCtx.roundRect(x + 2, y + 2, w - 4, h - 4, 10);
      cbCtx.fill();
    }
  }
  const cobble = finalizeTexture(cC, 8, 8, maxAniso, true);
  const cobbleBump = finalizeTexture(cbC, 8, 8, maxAniso, false);

  // 3. Stylised Hand-Painted Timber Planks + Bump
  const [wC, wCtx] = makeCanvas(512);
  const [wbC, wbCtx] = makeCanvas(512);
  wCtx.fillStyle = '#7e5536';
  wCtx.fillRect(0, 0, 512, 512);
  wbCtx.fillStyle = '#999999';
  wbCtx.fillRect(0, 0, 512, 512);

  for (let p = 0; p < 8; p++) {
    const y = p * 64;
    const tone = (p % 3) * 10 - 8;
    wCtx.fillStyle = `rgb(${144 + tone}, ${101 + tone}, ${66 + Math.floor(tone * 0.7)})`;
    wCtx.fillRect(0, y + 2, 512, 60);

    // Warm highlight strip
    wCtx.fillStyle = 'rgba(255, 224, 178, 0.16)';
    wCtx.fillRect(0, y + 4, 512, 14);

    // Dark bevel seam
    wCtx.fillStyle = '#3b2415';
    wCtx.fillRect(0, y, 512, 4);
    wbCtx.fillStyle = '#242424';
    wbCtx.fillRect(0, y, 512, 5);

    // Painterly wood grain & knots
    for (let g = 0; g < 24; g++) {
      wCtx.strokeStyle = g % 2 === 0 ? 'rgba(62, 34, 16, 0.25)' : 'rgba(205, 152, 104, 0.18)';
      wCtx.lineWidth = 2;
      const gy = y + 8 + Math.random() * 48;
      wCtx.beginPath();
      wCtx.moveTo(0, gy);
      wCtx.bezierCurveTo(170, gy + (Math.random() - 0.5) * 10, 340, gy + (Math.random() - 0.5) * 10, 512, gy);
      wCtx.stroke();
    }
  }
  const wood = finalizeTexture(wC, 2, 2, maxAniso, true);
  const woodBump = finalizeTexture(wbC, 2, 2, maxAniso, false);

  // 4. Stylised Pine / Oak Bark
  const [bC, bCtx] = makeCanvas(512);
  bCtx.fillStyle = '#593b2a';
  bCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 320; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    bCtx.fillStyle = i % 3 === 0 ? '#3f281b' : i % 3 === 1 ? '#724d38' : '#855c43';
    bCtx.beginPath();
    bCtx.roundRect(x, y, 6 + Math.random() * 10, 28 + Math.random() * 48, 4);
    bCtx.fill();
  }
  const bark = finalizeTexture(bC, 2, 3, maxAniso, true);

  // 5. Stylised Cliff & Boulder Rock + Bump
  const [rC, rCtx] = makeCanvas(512);
  const [rbC, rbCtx] = makeCanvas(512);
  rCtx.fillStyle = '#6c707a';
  rCtx.fillRect(0, 0, 512, 512);
  rbCtx.fillStyle = '#808080';
  rbCtx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 240; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const w = 24 + Math.random() * 56;
    const h = 14 + Math.random() * 34;
    const v = 90 + Math.floor(Math.random() * 55);
    rCtx.fillStyle = `rgb(${v}, ${v + 4}, ${v + 12})`;
    rCtx.beginPath();
    rCtx.roundRect(x, y, w, h, 8);
    rCtx.fill();

    rCtx.strokeStyle = 'rgba(32, 36, 48, 0.35)';
    rCtx.lineWidth = 2;
    rCtx.stroke();

    const bv = 100 + Math.floor(Math.random() * 110);
    rbCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
    rbCtx.beginPath();
    rbCtx.roundRect(x, y, w, h, 8);
    rbCtx.fill();
  }
  const rock = finalizeTexture(rC, 3, 3, maxAniso, true);
  const rockBump = finalizeTexture(rbC, 3, 3, maxAniso, false);

  // 6. Hand-Painted Shingle Roof Tiles
  const [rtC, rtCtx] = makeCanvas(512);
  rtCtx.fillStyle = '#4a3a40';
  rtCtx.fillRect(0, 0, 512, 512);
  for (let row = 0; row < 10; row++) {
    for (let col = 0; col < 10; col++) {
      const ox = (row % 2) * 25;
      const x = (col * 52 + ox) % 512;
      const y = row * 52;
      const v = 64 + Math.floor(Math.random() * 24);
      rtCtx.fillStyle = `rgb(${v + 18}, ${v}, ${v + 6})`;
      rtCtx.beginPath();
      rtCtx.roundRect(x + 2, y + 2, 46, 48, 8);
      rtCtx.fill();
      rtCtx.fillStyle = 'rgba(255,220,190,0.12)';
      rtCtx.fillRect(x + 6, y + 4, 38, 8);
    }
  }
  const roofTile = finalizeTexture(rtC, 3, 3, maxAniso, true);

  // 7. Stylised Painted Industrial Metal
  const [mC, mCtx] = makeCanvas(512);
  mCtx.fillStyle = '#536270';
  mCtx.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 64) {
    mCtx.fillStyle = 'rgba(255,255,255,0.06)';
    mCtx.fillRect(0, y, 512, 3);
    mCtx.fillStyle = 'rgba(15,22,30,0.28)';
    mCtx.fillRect(0, y + 60, 512, 4);
  }
  for (let i = 0; i < 16; i++) {
    mCtx.fillStyle = '#8fa0b0';
    mCtx.beginPath();
    mCtx.arc(24 + (i % 4) * 140, 24 + Math.floor(i / 4) * 128, 5, 0, Math.PI * 2);
    mCtx.fill();
  }
  const metal = finalizeTexture(mC, 2, 2, maxAniso, true);

  // 8. Ornate 11:47 Clock Tower Dial
  const [clC, clCtx] = makeCanvas(512);
  const dialGrad = clCtx.createRadialGradient(256, 256, 30, 256, 256, 240);
  dialGrad.addColorStop(0, '#fff8ea');
  dialGrad.addColorStop(1, '#e8d7b9');
  clCtx.fillStyle = dialGrad;
  clCtx.beginPath();
  clCtx.arc(256, 256, 244, 0, Math.PI * 2);
  clCtx.fill();
  clCtx.strokeStyle = '#382a20';
  clCtx.lineWidth = 18;
  clCtx.stroke();
  clCtx.strokeStyle = '#c89b4b';
  clCtx.lineWidth = 5;
  clCtx.beginPath();
  clCtx.arc(256, 256, 215, 0, Math.PI * 2);
  clCtx.stroke();

  for (let h = 0; h < 12; h++) {
    const a = (h / 12) * Math.PI * 2 - Math.PI / 2;
    clCtx.beginPath();
    clCtx.moveTo(256 + Math.cos(a) * 172, 256 + Math.sin(a) * 172);
    clCtx.lineTo(256 + Math.cos(a) * 204, 256 + Math.sin(a) * 204);
    clCtx.lineWidth = h % 3 === 0 ? 10 : 5;
    clCtx.strokeStyle = '#2d221c';
    clCtx.stroke();
  }
  const hourAngle = ((11 + 47 / 60) / 12) * Math.PI * 2 - Math.PI / 2;
  const minAngle = (47 / 60) * Math.PI * 2 - Math.PI / 2;
  clCtx.lineCap = 'round';
  clCtx.strokeStyle = '#241c18';
  clCtx.lineWidth = 14;
  clCtx.beginPath();
  clCtx.moveTo(256, 256);
  clCtx.lineTo(256 + Math.cos(hourAngle) * 115, 256 + Math.sin(hourAngle) * 115);
  clCtx.stroke();
  clCtx.strokeStyle = '#b43a32';
  clCtx.lineWidth = 9;
  clCtx.beginPath();
  clCtx.moveTo(256, 256);
  clCtx.lineTo(256 + Math.cos(minAngle) * 170, 256 + Math.sin(minAngle) * 170);
  clCtx.stroke();
  clCtx.fillStyle = '#c89b4b';
  clCtx.beginPath();
  clCtx.arc(256, 256, 14, 0, Math.PI * 2);
  clCtx.fill();
  const clockDial = new THREE.CanvasTexture(clC);
  clockDial.colorSpace = THREE.SRGBColorSpace;
  clockDial.anisotropy = maxAniso;

  // 9. Fluffy Stylized Cloud Puff Texture
  const [cdC, cdCtx] = makeCanvas(256);
  const drawPuff = (x: number, y: number, r: number, a: number) => {
    const g = cdCtx.createRadialGradient(x, y, r * 0.1, x, y, r);
    g.addColorStop(0, `rgba(255, 252, 245, ${a})`);
    g.addColorStop(0.6, `rgba(245, 248, 255, ${a * 0.7})`);
    g.addColorStop(1, 'rgba(245, 248, 255, 0)');
    cdCtx.fillStyle = g;
    cdCtx.beginPath();
    cdCtx.arc(x, y, r, 0, Math.PI * 2);
    cdCtx.fill();
  };
  drawPuff(128, 134, 84, 0.92);
  drawPuff(78, 148, 56, 0.85);
  drawPuff(178, 148, 56, 0.85);
  drawPuff(112, 102, 52, 0.85);
  const cloud = new THREE.CanvasTexture(cdC);
  cloud.colorSpace = THREE.SRGBColorSpace;

  // 10. Soft Radial Contact Shadow
  const [sC, sCtx] = makeCanvas(128);
  const grad = sCtx.createRadialGradient(64, 64, 4, 64, 64, 60);
  grad.addColorStop(0, 'rgba(14, 18, 28, 0.58)');
  grad.addColorStop(0.55, 'rgba(14, 18, 28, 0.24)');
  grad.addColorStop(1, 'rgba(14, 18, 28, 0)');
  sCtx.fillStyle = grad;
  sCtx.fillRect(0, 0, 128, 128);
  const contactShadow = new THREE.CanvasTexture(sC);

  return {
    grass,
    grassBump,
    cobble,
    cobbleBump,
    wood,
    woodBump,
    bark,
    rock,
    rockBump,
    roofTile,
    metal,
    clockDial,
    cloud,
    contactShadow,
    dispose: () => {
      grass.dispose();
      grassBump.dispose();
      cobble.dispose();
      cobbleBump.dispose();
      wood.dispose();
      woodBump.dispose();
      bark.dispose();
      rock.dispose();
      rockBump.dispose();
      roofTile.dispose();
      metal.dispose();
      clockDial.dispose();
      cloud.dispose();
      contactShadow.dispose();
    },
  };
}
