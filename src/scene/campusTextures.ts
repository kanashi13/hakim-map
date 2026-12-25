import * as THREE from 'three';

export interface CampusTextureSet {
  travertine: THREE.CanvasTexture;
  brick: THREE.CanvasTexture;
  modernWhite: THREE.CanvasTexture;
  slateGlass: THREE.CanvasTexture;
  terracotta: THREE.CanvasTexture;
  turquoiseTile: THREE.CanvasTexture;
  desertGround: THREE.CanvasTexture;
  plazaStone: THREE.CanvasTexture;
  turf: THREE.CanvasTexture;
  asphalt: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(w = 256, h = 256): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  maxAniso: number,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = Math.min(8, maxAniso);
  tex.needsUpdate = true;
  return tex;
}

export function createCampusTextures(maxAniso: number): CampusTextureSet {
  // 1. Travertine architectural facade with recessed window grid
  const [travC, trav] = makeCanvas(256, 256);
  trav.fillStyle = '#e5dac8';
  trav.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 8) {
    trav.fillStyle = y % 16 === 0 ? 'rgba(130,115,92,0.08)' : 'rgba(255,250,240,0.12)';
    trav.fillRect(0, y, 256, 3);
  }
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      const wx = c * 64 + 12;
      const wy = r * 64 + 14;
      trav.fillStyle = '#c9bda8';
      trav.fillRect(wx - 2, wy - 2, 44, 34);
      const grad = trav.createLinearGradient(wx, wy, wx, wy + 30);
      grad.addColorStop(0, '#2a4158');
      grad.addColorStop(1, '#4c6d8a');
      trav.fillStyle = grad;
      trav.fillRect(wx, wy, 40, 30);
      trav.fillStyle = 'rgba(255,255,255,0.16)';
      trav.fillRect(wx + 2, wy + 2, 14, 26);
      trav.fillStyle = '#8b806e';
      trav.fillRect(wx + 19, wy, 2, 30);
    }
  }
  const travertine = finalizeTexture(travC, maxAniso, 1, 1);

  // 2. Khorasan warm brick facade with arched window openings
  const [brC, br] = makeCanvas(256, 256);
  br.fillStyle = '#c48f65';
  br.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 8) {
    const off = (y / 8) % 2 === 0 ? 0 : 12;
    for (let x = -12; x < 268; x += 24) {
      const shade = ((x * 7 + y * 13) % 19) - 9;
      br.fillStyle = `rgb(${194 + shade}, ${138 + Math.round(shade * 0.7)}, ${94 + Math.round(shade * 0.5)})`;
      br.fillRect(x + off, y, 22, 6);
    }
  }
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 4; c++) {
      const cx = c * 64 + 32;
      const top = r * 85 + 22;
      br.fillStyle = '#7f5539';
      br.beginPath();
      br.arc(cx, top + 14, 17, Math.PI, 0);
      br.lineTo(cx + 17, top + 52);
      br.lineTo(cx - 17, top + 52);
      br.closePath();
      br.fill();
      br.fillStyle = '#243a4d';
      br.beginPath();
      br.arc(cx, top + 14, 13, Math.PI, 0);
      br.lineTo(cx + 13, top + 50);
      br.lineTo(cx - 13, top + 50);
      br.closePath();
      br.fill();
    }
  }
  const brick = finalizeTexture(brC, maxAniso, 1, 1);

  // 3. Modern white precast panel facade
  const [mwC, mw] = makeCanvas(256, 256);
  mw.fillStyle = '#e8edf2';
  mw.fillRect(0, 0, 256, 256);
  mw.strokeStyle = 'rgba(100,116,139,0.22)';
  mw.lineWidth = 2;
  for (let i = 0; i <= 256; i += 64) {
    mw.beginPath();
    mw.moveTo(0, i);
    mw.lineTo(256, i);
    mw.stroke();
    mw.beginPath();
    mw.moveTo(i, 0);
    mw.lineTo(i, 256);
    mw.stroke();
  }
  for (let r = 0; r < 4; r++) {
    mw.fillStyle = '#284056';
    mw.fillRect(0, r * 64 + 18, 256, 26);
    mw.fillStyle = 'rgba(148,197,225,0.22)';
    for (let x = 0; x < 256; x += 32) {
      mw.fillRect(x + 2, r * 64 + 20, 26, 22);
    }
    mw.fillStyle = '#cbd5e1';
    for (let x = 0; x < 256; x += 32) {
      mw.fillRect(x, r * 64 + 18, 3, 26);
    }
  }
  const modernWhite = finalizeTexture(mwC, maxAniso, 1, 1);

  // 4. Glazed slate curtain wall
  const [sgC, sg] = makeCanvas(256, 256);
  const sgrad = sg.createLinearGradient(0, 0, 256, 256);
  sgrad.addColorStop(0, '#1e3a4c');
  sgrad.addColorStop(0.5, '#2b546c');
  sgrad.addColorStop(1, '#1a2f3f');
  sg.fillStyle = sgrad;
  sg.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 32) {
    sg.fillStyle = 'rgba(255,255,255,0.08)';
    sg.fillRect(0, y + 3, 256, 8);
    sg.fillStyle = '#0f172a';
    sg.fillRect(0, y, 256, 3);
  }
  for (let x = 0; x < 256; x += 32) {
    sg.fillStyle = '#334155';
    sg.fillRect(x, 0, 3, 256);
  }
  const slateGlass = finalizeTexture(sgC, maxAniso, 1, 1);

  // 5. Terracotta studio louver facade
  const [tcC, tc] = makeCanvas(256, 256);
  tc.fillStyle = '#b96f4b';
  tc.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 12) {
    tc.fillStyle = x % 24 === 0 ? '#a15836' : '#c9825d';
    tc.fillRect(x, 0, 6, 256);
    tc.fillStyle = '#293e4f';
    tc.fillRect(x + 6, 20, 4, 88);
    tc.fillRect(x + 6, 140, 4, 88);
  }
  const terracotta = finalizeTexture(tcC, maxAniso, 1, 1);

  // 6. Persian turquoise dome mosaic tilework
  const [tqC, tq] = makeCanvas(256, 256);
  tq.fillStyle = '#0d9488';
  tq.fillRect(0, 0, 256, 256);
  tq.strokeStyle = 'rgba(254, 240, 138, 0.35)';
  tq.lineWidth = 2;
  for (let y = 0; y < 256; y += 32) {
    for (let x = 0; x < 256; x += 32) {
      tq.fillStyle = (x + y) % 64 === 0 ? '#0f766e' : '#14b8a6';
      tq.fillRect(x + 2, y + 2, 28, 28);
      tq.beginPath();
      tq.moveTo(x + 16, y + 4);
      tq.lineTo(x + 28, y + 16);
      tq.lineTo(x + 16, y + 28);
      tq.lineTo(x + 4, y + 16);
      tq.closePath();
      tq.stroke();
    }
  }
  const turquoiseTile = finalizeTexture(tqC, maxAniso, 3, 2);

  // 7. Sabzevar arid foothill steppe ground
  const [dgC, dg] = makeCanvas(512, 512);
  dg.fillStyle = '#d4c8b0';
  dg.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 4800; i++) {
    const x = (i * 73) % 512;
    const y = (i * 197 + Math.floor(i / 20) * 11) % 512;
    const s = (i % 5) + 2;
    dg.fillStyle =
      i % 4 === 0
        ? 'rgba(168,148,118,0.18)'
        : i % 4 === 1
          ? 'rgba(225,214,191,0.22)'
          : 'rgba(128,115,92,0.1)';
    dg.fillRect(x, y, s, s);
  }
  const desertGround = finalizeTexture(dgC, maxAniso, 16, 16);

  // 8. Courtyard travertine paving grid
  const [plC, pl] = makeCanvas(256, 256);
  pl.fillStyle = '#dfd9cc';
  pl.fillRect(0, 0, 256, 256);
  pl.strokeStyle = 'rgba(100,92,78,0.22)';
  pl.lineWidth = 2;
  for (let i = 0; i <= 256; i += 32) {
    pl.beginPath();
    pl.moveTo(i, 0);
    pl.lineTo(i, 256);
    pl.stroke();
    pl.beginPath();
    pl.moveTo(0, i);
    pl.lineTo(256, i);
    pl.stroke();
  }
  const plazaStone = finalizeTexture(plC, maxAniso, 6, 6);

  // 9. Campus lawn turf
  const [trC, tr] = makeCanvas(256, 256);
  tr.fillStyle = '#5c8452';
  tr.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2400; i++) {
    const x = (i * 59) % 256;
    const y = (i * 113) % 256;
    tr.fillStyle = i % 2 === 0 ? 'rgba(116,158,92,0.26)' : 'rgba(62,96,53,0.22)';
    tr.fillRect(x, y, 3, 3);
  }
  const turf = finalizeTexture(trC, maxAniso, 8, 8);

  // 10. Boulevard asphalt
  const [asC, as] = makeCanvas(256, 256);
  as.fillStyle = '#474f59';
  as.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1600; i++) {
    const x = (i * 41) % 256;
    const y = (i * 97) % 256;
    as.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.06)';
    as.fillRect(x, y, 2, 2);
  }
  const asphalt = finalizeTexture(asC, maxAniso, 12, 1);

  return {
    travertine,
    brick,
    modernWhite,
    slateGlass,
    terracotta,
    turquoiseTile,
    desertGround,
    plazaStone,
    turf,
    asphalt,
    dispose: () => {
      travertine.dispose();
      brick.dispose();
      modernWhite.dispose();
      slateGlass.dispose();
      terracotta.dispose();
      turquoiseTile.dispose();
      desertGround.dispose();
      plazaStone.dispose();
      turf.dispose();
      asphalt.dispose();
    },
  };
}
