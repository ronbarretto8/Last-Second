import * as THREE from 'three';

export interface ProceduralTextureSet {
  grass: THREE.CanvasTexture;
  grassBump: THREE.CanvasTexture;
  cobble: THREE.CanvasTexture;
  cobbleBump: THREE.CanvasTexture;
  marble: THREE.CanvasTexture;
  marbleBump: THREE.CanvasTexture;
  runeStone: THREE.CanvasTexture;
  wood: THREE.CanvasTexture;
  woodBump: THREE.CanvasTexture;
  bark: THREE.CanvasTexture;
  rock: THREE.CanvasTexture;
  rockBump: THREE.CanvasTexture;
  roofTile: THREE.CanvasTexture;
  metal: THREE.CanvasTexture;
  clockDial: THREE.CanvasTexture;
  waterfall: THREE.CanvasTexture;
  cloud: THREE.CanvasTexture;
  cloudSea: THREE.CanvasTexture;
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
  // 1. Rich, Crisp Painterly Meadow Grass + Deep Bump
  const [gC, gCtx] = makeCanvas(512);
  const [gbC, gbCtx] = makeCanvas(512);
  gCtx.fillStyle = '#3d6b2b';
  gCtx.fillRect(0, 0, 512, 512);
  gbCtx.fillStyle = '#6e6e6e';
  gbCtx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 200; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const r = 16 + Math.random() * 40;
    const grad = gCtx.createRadialGradient(x, y, 2, x, y, r);
    const warm = Math.random() > 0.45;
    grad.addColorStop(0, warm ? 'rgba(92, 146, 52, 0.42)' : 'rgba(34, 68, 30, 0.45)');
    grad.addColorStop(1, 'rgba(61, 107, 43, 0)');
    gCtx.fillStyle = grad;
    gCtx.beginPath();
    gCtx.arc(x, y, r, 0, Math.PI * 2);
    gCtx.fill();
  }
  for (let i = 0; i < 2600; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const h = 6 + Math.random() * 10;
    gCtx.strokeStyle = i % 3 === 0 ? '#659e40' : i % 3 === 1 ? '#294d23' : '#7cb54e';
    gCtx.lineWidth = 1.7;
    gCtx.beginPath();
    gCtx.moveTo(x, y);
    gCtx.quadraticCurveTo(x + (Math.random() - 0.5) * 4, y - h * 0.5, x + (Math.random() - 0.5) * 5, y - h);
    gCtx.stroke();

    gbCtx.strokeStyle = i % 2 === 0 ? '#bababa' : '#404040';
    gbCtx.lineWidth = 1.6;
    gbCtx.beginPath();
    gbCtx.moveTo(x, y);
    gbCtx.lineTo(x, y - h);
    gbCtx.stroke();
  }
  const grass = finalizeTexture(gC, 14, 14, maxAniso, true);
  const grassBump = finalizeTexture(gbC, 14, 14, maxAniso, false);

  // 2. Crisp Beveled Dark Slate Cobblestone + Bump
  const [cC, cCtx] = makeCanvas(512);
  const [cbC, cbCtx] = makeCanvas(512);
  cCtx.fillStyle = '#242933';
  cCtx.fillRect(0, 0, 512, 512);
  cbCtx.fillStyle = '#141414';
  cbCtx.fillRect(0, 0, 512, 512);

  const cell = 64;
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const ox = (r % 2) * (cell * 0.5);
      const x = ((c * cell + ox) % 512) + 4;
      const y = r * cell + 4;
      const w = cell - 8;
      const h = cell - 8;
      const shift = Math.floor(Math.random() * 24);
      cCtx.fillStyle = `rgb(${84 + shift},${90 + shift},${100 + shift})`;
      cCtx.beginPath();
      cCtx.roundRect(x, y, w, h, 8);
      cCtx.fill();

      cCtx.strokeStyle = 'rgba(20, 24, 30, 0.72)';
      cCtx.lineWidth = 2.5;
      cCtx.stroke();

      cCtx.fillStyle = 'rgba(220,228,238,0.16)';
      cCtx.beginPath();
      cCtx.roundRect(x + 4, y + 4, w - 8, h * 0.36, 5);
      cCtx.fill();

      if (Math.random() < 0.22) {
        cCtx.fillStyle = 'rgba(66, 108, 48, 0.55)';
        cCtx.beginPath();
        cCtx.arc(x, y, 5, 0, Math.PI * 2);
        cCtx.fill();
      }

      cbCtx.fillStyle = '#e5e5e5';
      cbCtx.beginPath();
      cbCtx.roundRect(x + 2, y + 2, w - 4, h - 4, 8);
      cbCtx.fill();
    }
  }
  const cobble = finalizeTexture(cC, 6, 6, maxAniso, true);
  const cobbleBump = finalizeTexture(cbC, 6, 6, maxAniso, false);

  // 3. Sculpted Warm Sandstone / Travertine Stonework (crisp blocks, NOT washed-out white!)
  const [mbC, mbCtx] = makeCanvas(512);
  const [mbbC, mbbCtx] = makeCanvas(512);
  mbCtx.fillStyle = '#a89c86';
  mbCtx.fillRect(0, 0, 512, 512);
  mbbCtx.fillStyle = '#303030';
  mbbCtx.fillRect(0, 0, 512, 512);

  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 4; col++) {
      const bx = col * 128 + 4;
      const by = row * 128 + 4;
      const bw = 120;
      const bh = 120;
      const tone = (row + col) % 2 === 0 ? 12 : -8;
      mbCtx.fillStyle = `rgb(${182 + tone}, ${170 + tone}, ${148 + tone})`;
      mbCtx.fillRect(bx, by, bw, bh);
      mbCtx.strokeStyle = '#6b5e4b';
      mbCtx.lineWidth = 4;
      mbCtx.strokeRect(bx, by, bw, bh);

      // Inner carved architectural border
      mbCtx.strokeStyle = 'rgba(154, 122, 66, 0.52)';
      mbCtx.lineWidth = 2;
      mbCtx.strokeRect(bx + 10, by + 10, bw - 20, bh - 20);

      mbbCtx.fillStyle = '#dcdcdc';
      mbbCtx.fillRect(bx + 2, by + 2, bw - 4, bh - 4);
      mbbCtx.strokeStyle = '#606060';
      mbbCtx.lineWidth = 3;
      mbbCtx.strokeRect(bx + 10, by + 10, bw - 20, bh - 20);
    }
  }
  for (let i = 0; i < 45; i++) {
    mbCtx.strokeStyle = i % 3 === 0 ? 'rgba(130, 102, 58, 0.25)' : 'rgba(90, 82, 70, 0.2)';
    mbCtx.lineWidth = 1.5;
    mbCtx.beginPath();
    const sy = Math.random() * 512;
    mbCtx.moveTo(0, sy);
    mbCtx.bezierCurveTo(160, sy + (Math.random() - 0.5) * 40, 340, sy + (Math.random() - 0.5) * 40, 512, sy);
    mbCtx.stroke();
  }
  const marble = finalizeTexture(mbC, 4, 4, maxAniso, true);
  const marbleBump = finalizeTexture(mbbC, 4, 4, maxAniso, false);

  // 4. Dark Mossy Slate with Crisp Engraved Cyan Runes
  const [rnC, rnCtx] = makeCanvas(512);
  rnCtx.fillStyle = '#222a33';
  rnCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 100; i++) {
    rnCtx.fillStyle = i % 3 === 0 ? 'rgba(52, 88, 56, 0.45)' : 'rgba(26, 32, 40, 0.65)';
    rnCtx.beginPath();
    rnCtx.roundRect(Math.random() * 512, Math.random() * 512, 26 + Math.random() * 48, 18 + Math.random() * 38, 6);
    rnCtx.fill();
  }
  rnCtx.strokeStyle = '#3ecbff';
  rnCtx.lineWidth = 4;
  for (let row = 0; row < 4; row++) {
    const cx = 128 + (row % 2) * 256;
    const cy = 96 + Math.floor(row / 2) * 256;
    rnCtx.beginPath();
    rnCtx.arc(cx, cy, 40, 0, Math.PI * 2);
    rnCtx.moveTo(cx, cy - 54);
    rnCtx.lineTo(cx, cy + 54);
    rnCtx.moveTo(cx - 30, cy - 16);
    rnCtx.lineTo(cx, cy - 42);
    rnCtx.lineTo(cx + 30, cy - 16);
    rnCtx.stroke();
  }
  const runeStone = finalizeTexture(rnC, 1, 1, maxAniso, true);

  // 5. Timber Planks + Bump
  const [wC, wCtx] = makeCanvas(512);
  const [wbC, wbCtx] = makeCanvas(512);
  wCtx.fillStyle = '#6b4428';
  wCtx.fillRect(0, 0, 512, 512);
  wbCtx.fillStyle = '#999999';
  wbCtx.fillRect(0, 0, 512, 512);

  for (let p = 0; p < 8; p++) {
    const y = p * 64;
    const tone = (p % 3) * 10 - 8;
    wCtx.fillStyle = `rgb(${120 + tone}, ${80 + tone}, ${50 + Math.floor(tone * 0.7)})`;
    wCtx.fillRect(0, y + 3, 512, 58);
    wCtx.fillStyle = '#2c190d';
    wCtx.fillRect(0, y, 512, 5);
    wbCtx.fillStyle = '#181818';
    wbCtx.fillRect(0, y, 512, 6);
    for (let g = 0; g < 22; g++) {
      wCtx.strokeStyle = g % 2 === 0 ? 'rgba(42, 22, 10, 0.36)' : 'rgba(175, 122, 74, 0.2)';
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

  // 6. Bark
  const [bC, bCtx] = makeCanvas(512);
  bCtx.fillStyle = '#472d1e';
  bCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 320; i++) {
    bCtx.fillStyle = i % 3 === 0 ? '#2b1a10' : i % 3 === 1 ? '#5c3c28' : '#704b33';
    bCtx.beginPath();
    bCtx.roundRect(Math.random() * 512, Math.random() * 512, 6 + Math.random() * 10, 28 + Math.random() * 48, 4);
    bCtx.fill();
  }
  const bark = finalizeTexture(bC, 2, 3, maxAniso, true);

  // 7. Crisp Faceted Cliff & Boulder Rock + Bump
  const [rC, rCtx] = makeCanvas(512);
  const [rbC, rbCtx] = makeCanvas(512);
  rCtx.fillStyle = '#434852';
  rCtx.fillRect(0, 0, 512, 512);
  rbCtx.fillStyle = '#606060';
  rbCtx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 240; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const w = 24 + Math.random() * 56;
    const h = 14 + Math.random() * 34;
    const v = 56 + Math.floor(Math.random() * 48);
    rCtx.fillStyle = `rgb(${v}, ${v + 4}, ${v + 12})`;
    rCtx.beginPath();
    rCtx.roundRect(x, y, w, h, 6);
    rCtx.fill();
    rCtx.strokeStyle = 'rgba(18, 20, 28, 0.65)';
    rCtx.lineWidth = 2.4;
    rCtx.stroke();

    const bv = 90 + Math.floor(Math.random() * 130);
    rbCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
    rbCtx.beginPath();
    rbCtx.roundRect(x, y, w, h, 6);
    rbCtx.fill();
  }
  const rock = finalizeTexture(rC, 3, 3, maxAniso, true);
  const rockBump = finalizeTexture(rbC, 3, 3, maxAniso, false);

  // 8. Shingle Roof Tiles
  const [rtC, rtCtx] = makeCanvas(512);
  rtCtx.fillStyle = '#382a30';
  rtCtx.fillRect(0, 0, 512, 512);
  for (let row = 0; row < 10; row++) {
    for (let col = 0; col < 10; col++) {
      const ox = (row % 2) * 25;
      const x = (col * 52 + ox) % 512;
      const y = row * 52;
      const v = 54 + Math.floor(Math.random() * 24);
      rtCtx.fillStyle = `rgb(${v + 16}, ${v}, ${v + 4})`;
      rtCtx.beginPath();
      rtCtx.roundRect(x + 2, y + 2, 46, 48, 6);
      rtCtx.fill();
      rtCtx.strokeStyle = 'rgba(18,12,14,0.6)';
      rtCtx.lineWidth = 2;
      rtCtx.stroke();
    }
  }
  const roofTile = finalizeTexture(rtC, 3, 3, maxAniso, true);

  // 9. Dark Riveted Metal
  const [mC, mCtx] = makeCanvas(512);
  mCtx.fillStyle = '#3e4a57';
  mCtx.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 64) {
    mCtx.fillStyle = 'rgba(255,255,255,0.07)';
    mCtx.fillRect(0, y, 512, 3);
    mCtx.fillStyle = 'rgba(10,14,20,0.45)';
    mCtx.fillRect(0, y + 59, 512, 5);
  }
  for (let i = 0; i < 16; i++) {
    mCtx.fillStyle = '#7c8d9e';
    mCtx.beginPath();
    mCtx.arc(24 + (i % 4) * 140, 24 + Math.floor(i / 4) * 128, 5, 0, Math.PI * 2);
    mCtx.fill();
  }
  const metal = finalizeTexture(mC, 2, 2, maxAniso, true);

  // 10. Ornate 11:47 Clock Dial
  const [clC, clCtx] = makeCanvas(512);
  const dialGrad = clCtx.createRadialGradient(256, 256, 30, 256, 256, 240);
  dialGrad.addColorStop(0, '#f0e2c8');
  dialGrad.addColorStop(1, '#c9b28d');
  clCtx.fillStyle = dialGrad;
  clCtx.beginPath();
  clCtx.arc(256, 256, 244, 0, Math.PI * 2);
  clCtx.fill();
  clCtx.strokeStyle = '#2b1e16';
  clCtx.lineWidth = 18;
  clCtx.stroke();
  clCtx.strokeStyle = '#a67b32';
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
    clCtx.strokeStyle = '#241a14';
    clCtx.stroke();
  }
  const hourAngle = ((11 + 47 / 60) / 12) * Math.PI * 2 - Math.PI / 2;
  const minAngle = (47 / 60) * Math.PI * 2 - Math.PI / 2;
  clCtx.lineCap = 'round';
  clCtx.strokeStyle = '#1c1410';
  clCtx.lineWidth = 14;
  clCtx.beginPath();
  clCtx.moveTo(256, 256);
  clCtx.lineTo(256 + Math.cos(hourAngle) * 115, 256 + Math.sin(hourAngle) * 115);
  clCtx.stroke();
  clCtx.strokeStyle = '#a32922';
  clCtx.lineWidth = 9;
  clCtx.beginPath();
  clCtx.moveTo(256, 256);
  clCtx.lineTo(256 + Math.cos(minAngle) * 170, 256 + Math.sin(minAngle) * 170);
  clCtx.stroke();
  clCtx.fillStyle = '#a67b32';
  clCtx.beginPath();
  clCtx.arc(256, 256, 14, 0, Math.PI * 2);
  clCtx.fill();
  const clockDial = new THREE.CanvasTexture(clC);
  clockDial.colorSpace = THREE.SRGBColorSpace;
  clockDial.anisotropy = maxAniso;

  // 11. Waterfall Cascade
  const [wfC, wfCtx] = makeCanvas(256);
  const wGrad = wfCtx.createLinearGradient(0, 0, 256, 0);
  wGrad.addColorStop(0, '#1e6999');
  wGrad.addColorStop(0.5, '#3b9cd4');
  wGrad.addColorStop(1, '#1e6999');
  wfCtx.fillStyle = wGrad;
  wfCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 140; i++) {
    wfCtx.fillStyle = i % 3 === 0 ? 'rgba(220, 244, 255, 0.5)' : 'rgba(130, 208, 245, 0.32)';
    wfCtx.fillRect(Math.random() * 250, Math.random() * 256, 3 + Math.random() * 7, 26 + Math.random() * 68);
  }
  const waterfall = finalizeTexture(wfC, 1, 2, maxAniso, true);

  // 12. Cloud Puff
  const [cdC, cdCtx] = makeCanvas(256);
  const drawPuff = (ctx: CanvasRenderingContext2D, x: number, y: number, r: number, a: number) => {
    const g = ctx.createRadialGradient(x, y, r * 0.1, x, y, r);
    g.addColorStop(0, `rgba(224, 234, 246, ${a})`);
    g.addColorStop(0.6, `rgba(198, 214, 232, ${a * 0.7})`);
    g.addColorStop(1, 'rgba(198, 214, 232, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  };
  drawPuff(cdCtx, 128, 134, 84, 0.88);
  drawPuff(cdCtx, 78, 148, 56, 0.8);
  drawPuff(cdCtx, 178, 148, 56, 0.8);
  drawPuff(cdCtx, 112, 102, 52, 0.8);
  const cloud = new THREE.CanvasTexture(cdC);
  cloud.colorSpace = THREE.SRGBColorSpace;

  // 13. Soft Sky-Tinted Sea of Clouds (No blinding white!)
  const [csC, csCtx] = makeCanvas(512);
  csCtx.fillStyle = '#9db8d4';
  csCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 65; i++) {
    drawPuff(csCtx, Math.random() * 512, Math.random() * 512, 44 + Math.random() * 72, 0.55);
  }
  const cloudSea = finalizeTexture(csC, 4, 4, maxAniso, true);

  // 14. Contact Shadow
  const [sC, sCtx] = makeCanvas(128);
  const grad = sCtx.createRadialGradient(64, 64, 4, 64, 64, 60);
  grad.addColorStop(0, 'rgba(10, 14, 22, 0.65)');
  grad.addColorStop(0.55, 'rgba(10, 14, 22, 0.28)');
  grad.addColorStop(1, 'rgba(10, 14, 22, 0)');
  sCtx.fillStyle = grad;
  sCtx.fillRect(0, 0, 128, 128);
  const contactShadow = new THREE.CanvasTexture(sC);

  return {
    grass,
    grassBump,
    cobble,
    cobbleBump,
    marble,
    marbleBump,
    runeStone,
    wood,
    woodBump,
    bark,
    rock,
    rockBump,
    roofTile,
    metal,
    clockDial,
    waterfall,
    cloud,
    cloudSea,
    contactShadow,
    dispose: () => {
      grass.dispose();
      grassBump.dispose();
      cobble.dispose();
      cobbleBump.dispose();
      marble.dispose();
      marbleBump.dispose();
      runeStone.dispose();
      wood.dispose();
      woodBump.dispose();
      bark.dispose();
      rock.dispose();
      rockBump.dispose();
      roofTile.dispose();
      metal.dispose();
      clockDial.dispose();
      waterfall.dispose();
      cloud.dispose();
      cloudSea.dispose();
      contactShadow.dispose();
    },
  };
}
