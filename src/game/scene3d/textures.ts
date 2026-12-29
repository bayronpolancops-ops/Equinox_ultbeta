import * as THREE from 'three';

function hash2d(x: number, y: number): number {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

export interface ArenaFloorMaps {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
}

/**
 * Genera mapas PBR realistas (color, relieve y rugosidad) para el campo de 3 carriles:
 * pradera/tierra natural, senderos adoquinados desgastados, riberas arenosas y río con cáusticas.
 */
export function createArenaFloorMaps(faseOrEsDia: number | boolean): ArenaFloorMaps {
  const fase = typeof faseOrEsDia === 'boolean' ? (faseOrEsDia ? 0 : 1) : ((faseOrEsDia % 4) + 4) % 4;
  const esDia = fase === 0 || fase === 2;
  const size = 1024;
  const colCanvas = document.createElement('canvas');
  colCanvas.width = size;
  colCanvas.height = size;
  const ctx = colCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d')!;

  // Paleta específica para cada una de las 4 fases (río siempre morado cósmico)
  const pal =
    fase === 0
      ? {
          bg: ['#2e4252', '#44594a', '#705a3c', '#5a733f', '#425930'],
          patchN: ['rgba(130, 160, 178, 0.09)', 'rgba(26, 36, 52, 0.12)'],
          patchS: ['rgba(196, 178, 92, 0.12)', 'rgba(64, 72, 32, 0.12)'],
          grassN: 'rgba(138, 166, 188, 0.2)',
          grassS: 'rgba(202, 198, 114, 0.24)',
          roadN: [152, 148, 164],
          roadS: [192, 162, 122],
          bank: 'rgba(136, 98, 168, 0.72)',
          water: ['#1f0a42', '#5b21b6', '#a855f7', '#5b21b6', '#180736'],
          rim: 'rgba(232, 188, 102, 0.9)',
          mosaic: 'rgba(240, 198, 255, 0.9)',
          caustic: 'rgba(245, 208, 254, 0.56)',
        }
      : fase === 1
        ? {
            bg: ['#221f45', '#2c2757', '#2f2d61', '#262552', '#19193b'],
            patchN: ['rgba(167, 139, 250, 0.09)', 'rgba(18, 12, 42, 0.16)'],
            patchS: ['rgba(129, 140, 248, 0.08)', 'rgba(20, 16, 48, 0.16)'],
            grassN: 'rgba(196, 181, 253, 0.18)',
            grassS: 'rgba(165, 180, 252, 0.16)',
            roadN: [128, 120, 168],
            roadS: [138, 126, 174],
            bank: 'rgba(116, 82, 164, 0.72)',
            water: ['#1b083b', '#4c1d95', '#c084fc', '#4c1d95', '#150630'],
            rim: 'rgba(204, 178, 255, 0.88)',
            mosaic: 'rgba(233, 213, 255, 0.9)',
            caustic: 'rgba(245, 208, 254, 0.55)',
          }
        : fase === 2
          ? {
              bg: ['#244c4f', '#326352', '#6e653d', '#4f7a38', '#335c2c'],
              patchN: ['rgba(106, 188, 178, 0.1)', 'rgba(18, 48, 42, 0.12)'],
              patchS: ['rgba(232, 208, 96, 0.12)', 'rgba(38, 78, 26, 0.14)'],
              grassN: 'rgba(126, 208, 184, 0.2)',
              grassS: 'rgba(206, 224, 114, 0.26)',
              roadN: [158, 166, 158],
              roadS: [204, 186, 138],
              bank: 'rgba(148, 108, 182, 0.72)',
              water: ['#260d4f', '#6d28d9', '#d946ef', '#6d28d9', '#1e0940'],
              rim: 'rgba(252, 216, 98, 0.94)',
              mosaic: 'rgba(255, 240, 186, 0.92)',
              caustic: 'rgba(250, 224, 255, 0.58)',
            }
          : {
              bg: ['#0d182e', '#132442', '#172e54', '#122240', '#0b1429'],
              patchN: ['rgba(103, 232, 249, 0.08)', 'rgba(6, 12, 28, 0.22)'],
              patchS: ['rgba(96, 165, 250, 0.08)', 'rgba(6, 12, 28, 0.22)'],
              grassN: 'rgba(125, 211, 252, 0.18)',
              grassS: 'rgba(147, 197, 253, 0.16)',
              roadN: [108, 128, 168],
              roadS: [116, 136, 178],
              bank: 'rgba(92, 66, 154, 0.72)',
              water: ['#160638', '#4c1d95', '#9333ea', '#3b0764', '#100429'],
              rim: 'rgba(165, 196, 255, 0.9)',
              mosaic: 'rgba(216, 180, 254, 0.94)',
              caustic: 'rgba(233, 213, 255, 0.6)',
            };

  // Base rugosa mate (tierra/hierba)
  bCtx.fillStyle = '#606060';
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#d4d4d4';
  rCtx.fillRect(0, 0, size, size);

  // Fondo de pradera natural dividido en territorio Solar (sur) / Lunar (norte)
  const bg = ctx.createLinearGradient(0, 0, 0, size);
  bg.addColorStop(0, pal.bg[0]);
  bg.addColorStop(0.42, pal.bg[1]);
  bg.addColorStop(0.5, pal.bg[2]);
  bg.addColorStop(0.58, pal.bg[3]);
  bg.addColorStop(1, pal.bg[4]);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, size, size);

  // Parches orgánicos de musgo, hierba y tierra desgastada
  for (let i = 0; i < 420; i++) {
    const px = hash2d(i, 1) * size;
    const py = hash2d(i, 2) * size;
    const rad = 18 + hash2d(i, 3) * 58;
    const north = py < size * 0.48;
    const light = hash2d(i, 4) > 0.45;
    ctx.fillStyle = north
      ? light
        ? pal.patchN[0]
        : pal.patchN[1]
      : light
        ? pal.patchS[0]
        : pal.patchS[1];
    ctx.beginPath();
    ctx.ellipse(px, py, rad, rad * 0.72, hash2d(i, 5) * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }

  // Briznas sutiles y textura orgánica
  for (let i = 0; i < 1600; i++) {
    const bx = hash2d(i, 11) * size;
    const by = hash2d(i, 12) * size;
    const h = 4 + hash2d(i, 13) * 8;
    ctx.strokeStyle = by < size * 0.48 ? pal.grassN : pal.grassS;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.lineTo(bx + (hash2d(i, 14) - 0.5) * 4, by - h);
    ctx.stroke();

    bCtx.fillStyle = hash2d(i, 15) > 0.5 ? '#7c7c7c' : '#4a4a4a';
    bCtx.fillRect(bx, by, 3, 3);
  }

  // === 3 CARRILES CENTRALES CON ADOQUÍN DE PIEDRA (entre río y plazas del pueblo) ===
  const lanesX = [size * 0.276, size * 0.5, size * 0.724];
  const laneWidth = 108;

  // Sector de plaza adoquinada del pueblo (EXCLUSIVAMENTE en la franja de edificios)
  const drawVillagePlaza = (topY: number, botY: number, isNorth: boolean) => {
    const px = size * 0.12;
    const pw = size * 0.76;
    const ph = botY - topY;
    const plazaGrad = ctx.createLinearGradient(0, topY, 0, botY);
    if (isNorth) {
      plazaGrad.addColorStop(0, esDia ? 'rgba(130, 128, 138, 0.92)' : 'rgba(92, 96, 138, 0.9)');
      plazaGrad.addColorStop(1, esDia ? 'rgba(116, 114, 126, 0.88)' : 'rgba(76, 80, 122, 0.86)');
    } else {
      plazaGrad.addColorStop(0, esDia ? 'rgba(164, 138, 104, 0.9)' : 'rgba(96, 100, 146, 0.88)');
      plazaGrad.addColorStop(1, esDia ? 'rgba(148, 122, 90, 0.94)' : 'rgba(84, 88, 130, 0.92)');
    }
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(px, topY, pw, ph, 22);
    ctx.clip();
    ctx.fillStyle = plazaGrad;
    ctx.fillRect(px, topY, pw, ph);

    // Adoquinado fino exclusivo del pueblo
    const rows = 5;
    const cols = 16;
    const rh = ph / rows;
    const cw = pw / cols;
    const base = isNorth ? pal.roadN : pal.roadS;
    for (let r = 0; r < rows; r++) {
      const off = r % 2 === 0 ? 0 : cw * 0.48;
      for (let c = -1; c <= cols; c++) {
        const sx = px + c * cw + off;
        const sy = topY + r * rh;
        const n = hash2d(r * 31 + (isNorth ? 7 : 19), c * 17);
        const sh = 0.82 + n * 0.3;
        ctx.fillStyle = `rgba(${Math.round(base[0] * sh)},${Math.round(base[1] * sh)},${Math.round(base[2] * sh)},0.82)`;
        ctx.beginPath();
        ctx.roundRect(sx + 2, sy + 2, cw - 4, rh - 4, 4);
        ctx.fill();

        const bVal = Math.round(148 + n * 52);
        bCtx.fillStyle = `rgb(${bVal},${bVal},${bVal})`;
        bCtx.fillRect(sx + 2, sy + 2, cw - 4, rh - 4);
        rCtx.fillStyle = '#9a9a9a';
        rCtx.fillRect(sx + 2, sy + 2, cw - 4, rh - 4);
      }
    }
    ctx.restore();

    // Borde de piedra labrada alrededor de la plaza del pueblo
    ctx.strokeStyle = isNorth
      ? (esDia ? 'rgba(205, 198, 188, 0.55)' : 'rgba(165, 180, 232, 0.55)')
      : (esDia ? 'rgba(232, 196, 128, 0.65)' : 'rgba(165, 180, 232, 0.55)');
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(px, topY, pw, ph, 22);
    ctx.stroke();
  };

  // === JARDINES REALES DETRÁS DE LOS EDIFICIOS Y CASTILLOS ===
  const drawGardenSector = (topY: number, botY: number, isNorth: boolean) => {
    const h = botY - topY;
    const gGrad = ctx.createLinearGradient(0, topY, 0, botY);
    if (fase === 0 || fase === 2) {
      gGrad.addColorStop(0, isNorth ? '#255442' : '#2f6a3e');
      gGrad.addColorStop(1, isNorth ? '#356b4d' : '#408245');
    } else if (fase === 1) {
      gGrad.addColorStop(0, '#1e274f');
      gGrad.addColorStop(1, '#2a3566');
    } else {
      gGrad.addColorStop(0, '#0f2540');
      gGrad.addColorStop(1, '#193b5e');
    }
    ctx.fillStyle = gGrad;
    ctx.fillRect(0, topY, size, h);

    // Franjas de césped cuidado de jardín
    const stripes = 16;
    const sw = size / stripes;
    for (let i = 0; i < stripes; i++) {
      if (i % 2 === 0) {
        ctx.fillStyle = esDia ? 'rgba(255,255,220,0.05)' : 'rgba(165,205,255,0.055)';
        ctx.fillRect(i * sw, topY, sw, h);
      }
    }

    // Parterres de flores y senderos de losas suaves hacia el centro
    const midY = (topY + botY) / 2;
    ctx.strokeStyle = esDia ? 'rgba(220, 206, 174, 0.55)' : 'rgba(180, 202, 238, 0.45)';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(size * 0.5, isNorth ? botY : topY);
    ctx.lineTo(size * 0.5, midY);
    ctx.stroke();

    // Canteros florales simétricos
    const flowerPalette = esDia
      ? ['#fde047', '#fb7185', '#f8fafc', '#fbbf24']
      : ['#c4b5fd', '#7dd3fc', '#f0abfc', '#e2e8f0'];
    for (let i = 0; i < 62; i++) {
      const side = i % 2 === 0 ? 1 : -1;
      const fx = size * 0.5 + side * (95 + hash2d(i, 71) * (size * 0.36));
      const fy = topY + 12 + hash2d(i, 72) * (h - 24);
      ctx.fillStyle = flowerPalette[i % flowerPalette.length];
      ctx.beginPath();
      ctx.arc(fx, fy, 3.2 + hash2d(i, 73) * 2.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Borde verde oscuro de seto
    ctx.fillStyle = esDia ? 'rgba(24, 62, 38, 0.48)' : 'rgba(15, 28, 56, 0.5)';
    ctx.fillRect(0, isNorth ? botY - 8 : topY, size, 8);
    rCtx.fillStyle = '#e0e0e0';
    rCtx.fillRect(0, topY, size, h);
  };

  // Dibujar jardines traseros antes que los adoquines
  drawGardenSector(0, size * 0.11, true);
  drawGardenSector(size * 0.89, size, false);

  // Dibujar las plazas de pueblo SOLO en la franja de edificios
  drawVillagePlaza(size * 0.11, size * 0.225, true);
  drawVillagePlaza(size * 0.775, size * 0.89, false);

  lanesX.forEach((lx, laneIdx) => {
    const edgeGrad = ctx.createLinearGradient(lx - laneWidth * 0.7, 0, lx + laneWidth * 0.7, 0);
    edgeGrad.addColorStop(0, 'rgba(30,22,14,0)');
    edgeGrad.addColorStop(0.22, 'rgba(18,14,12,0.44)');
    edgeGrad.addColorStop(0.5, esDia ? 'rgba(226,204,158,0.22)' : 'rgba(182,196,238,0.18)');
    edgeGrad.addColorStop(0.78, 'rgba(18,14,12,0.44)');
    edgeGrad.addColorStop(1, 'rgba(30,22,14,0)');
    ctx.fillStyle = edgeGrad;
    ctx.fillRect(lx - laneWidth * 0.7, size * 0.22, laneWidth * 1.4, size * 0.56);

    // Bordillos dorados/plateados estilizados con doble moldura en cada carril
    ctx.fillStyle = esDia ? 'rgba(244, 204, 124, 0.62)' : 'rgba(196, 181, 253, 0.56)';
    ctx.fillRect(lx - laneWidth / 2 - 6, size * 0.225, 6, size * 0.223);
    ctx.fillRect(lx + laneWidth / 2, size * 0.225, 6, size * 0.223);
    ctx.fillRect(lx - laneWidth / 2 - 6, size * 0.552, 6, size * 0.223);
    ctx.fillRect(lx + laneWidth / 2, size * 0.552, 6, size * 0.223);

    const rows = 18;
    const cols = 4;
    const laneStart = size * 0.225;
    const laneLen = size * 0.55;
    const rh = laneLen / rows;
    const cw = laneWidth / cols;
    for (let r = 0; r < rows; r++) {
      const y = laneStart + r * rh;
      if (y > size * 0.435 && y < size * 0.56) continue;
      const offset = r % 2 === 0 ? 0 : cw * 0.42;
      for (let c = 0; c < cols; c++) {
        const x = lx - laneWidth / 2 + c * cw + offset - cw * 0.18;
        const w = cw - 5;
        const h = rh - 5;
        const n = hash2d(r * 13 + laneIdx * 97, c * 7);
        const shade = 0.87 + n * 0.24;
        const base = y < size * 0.5 ? pal.roadN : pal.roadS;
        const R = Math.round(base[0] * shade);
        const G = Math.round(base[1] * shade);
        const B = Math.round(base[2] * shade);
        ctx.fillStyle = `rgba(${R},${G},${B},0.92)`;
        ctx.beginPath();
        ctx.roundRect(x + 2, y + 2, w, h, 4);
        ctx.fill();

        const bVal = Math.round(145 + n * 55);
        bCtx.fillStyle = `rgb(${bVal},${bVal},${bVal})`;
        bCtx.beginPath();
        bCtx.roundRect(x + 2, y + 2, w, h, 4);
        bCtx.fill();

        rCtx.fillStyle = '#999999';
        rCtx.beginPath();
        rCtx.roundRect(x + 2, y + 2, w, h, 4);
        rCtx.fill();
      }
    }

    // Inlay central astral y pequeños rombos dorados/violetas a lo largo del camino
    const stripColor = esDia ? 'rgba(255, 226, 146, 0.36)' : 'rgba(216, 180, 254, 0.38)';
    ctx.fillStyle = stripColor;
    ctx.fillRect(lx - 2, size * 0.23, 4, size * 0.212);
    ctx.fillRect(lx - 2, size * 0.558, 4, size * 0.212);
    [0.29, 0.37, 0.63, 0.71].forEach((ry) => {
      const cy = size * ry;
      ctx.save();
      ctx.translate(lx, cy);
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = esDia ? 'rgba(255, 224, 130, 0.72)' : 'rgba(216, 180, 254, 0.74)';
      ctx.fillRect(-7, -7, 14, 14);
      ctx.strokeStyle = esDia ? 'rgba(120, 62, 16, 0.65)' : 'rgba(76, 29, 149, 0.75)';
      ctx.lineWidth = 2;
      ctx.strokeRect(-7, -7, 14, 14);
      ctx.restore();
    });
  });

  // === RIBERAS ARENOSAS Y LECHO DEL RÍO MÁGICO ===
  const riverTop = size * 0.448;
  const riverBot = size * 0.552;
  const bankGrad = ctx.createLinearGradient(0, riverTop - 22, 0, riverBot + 22);
  bankGrad.addColorStop(0, 'rgba(138, 118, 86, 0)');
  bankGrad.addColorStop(0.14, pal.bank);
  bankGrad.addColorStop(0.86, pal.bank);
  bankGrad.addColorStop(1, 'rgba(138, 118, 86, 0)');
  ctx.fillStyle = bankGrad;
  ctx.fillRect(0, riverTop - 22, size, riverBot - riverTop + 44);

  const waterGrad = ctx.createLinearGradient(0, riverTop, 0, riverBot);
  waterGrad.addColorStop(0, pal.water[0]);
  waterGrad.addColorStop(0.28, pal.water[1]);
  waterGrad.addColorStop(0.5, pal.water[2]);
  waterGrad.addColorStop(0.72, pal.water[3]);
  waterGrad.addColorStop(1, pal.water[4]);
  ctx.fillStyle = waterGrad;
  ctx.fillRect(0, riverTop, size, riverBot - riverTop);

  // Cáusticas / ondas suaves de lecho
  for (let i = 0; i < 64; i++) {
    const rx = hash2d(i, 41) * size;
    const ry = riverTop + 10 + hash2d(i, 42) * (riverBot - riverTop - 20);
    const rw = 26 + hash2d(i, 43) * 58;
    ctx.strokeStyle = pal.caustic;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(rx, ry);
    ctx.quadraticCurveTo(rx + rw * 0.5, ry - 4, rx + rw, ry);
    ctx.stroke();
  }
  rCtx.fillStyle = '#222222';
  rCtx.fillRect(0, riverTop, size, riverBot - riverTop);
  bCtx.fillStyle = '#2e2e2e';
  bCtx.fillRect(0, riverTop, size, riverBot - riverTop);

  // Borde de piedra tallada perimetral
  ctx.strokeStyle = pal.rim;
  ctx.lineWidth = 12;
  ctx.strokeRect(8, 8, size - 16, size - 16);

  // Mosaico astral sutil en el puente central (varía según fase)
  ctx.save();
  ctx.translate(size / 2, size / 2);
  ctx.strokeStyle = pal.mosaic;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, 0, 68, 0, Math.PI * 2);
  ctx.stroke();
  if (fase === 2 || fase === 3) {
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 88, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();

  const map = new THREE.CanvasTexture(colCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.anisotropy = 4;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.anisotropy = 4;

  return { map, bumpMap, roughnessMap };
}

/** Compatibilidad directa si algún módulo pide solo la textura difusa. */
export function createArenaFloorTexture(faseOrEsDia: number | boolean): THREE.CanvasTexture {
  return createArenaFloorMaps(faseOrEsDia).map;
}

/** Textura sutil de sillería de piedra para castillos, murallas y torres. */
export function createStoneTexture(baseHex: string, mortarHex: string): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = mortarHex;
  ctx.fillRect(0, 0, size, size);

  const rows = 8;
  const cols = 4;
  const rh = size / rows;
  const cw = size / cols;

  for (let r = 0; r < rows; r++) {
    const offset = r % 2 === 0 ? 0 : cw / 2;
    for (let c = -1; c <= cols; c++) {
      ctx.fillStyle = baseHex;
      ctx.fillRect(c * cw + offset + 3, r * rh + 3, cw - 6, rh - 6);
      ctx.fillStyle = (r * 7 + c * 3) % 2 === 0 ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.09)';
      ctx.fillRect(c * cw + offset + 3, r * rh + 3, cw - 6, rh - 6);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export interface BadgeOptions {
  titulo: string;
  atq?: number;
  pv: number;
  pvMax?: number;
  escudo?: number;
  escudoPrestado?: number;
  borderColor: string;
  tag?: string;
  esRival?: boolean;
  dormido?: boolean;
}

/** Crea un sprite 2D nítido y de alto contraste flotando sobre cada pieza o castillo 3D. */
export function createUnitBadgeSprite(opts: BadgeOptions): THREE.Sprite {
  const w = 420;
  const h = opts.pvMax && opts.pvMax > 0 ? 162 : 138;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const pad = 7;
  const rad = 22;

  // Fondo principal sólido oscuro de máximo contraste
  ctx.fillStyle = opts.esRival ? 'rgba(28, 8, 18, 0.98)' : 'rgba(9, 18, 38, 0.97)';
  ctx.beginPath();
  ctx.roundRect(pad, pad, w - pad * 2, h - pad * 2, rad);
  ctx.fill();

  // Franja superior de equipo (Azul para Tú, Carmesí intenso para Rival)
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(pad, pad, w - pad * 2, 50, [rad, rad, 0, 0]);
  ctx.clip();
  const hdrGrad = ctx.createLinearGradient(pad, pad, pad, pad + 50);
  if (opts.esRival) {
    hdrGrad.addColorStop(0, '#be123c');
    hdrGrad.addColorStop(1, '#7f1d1d');
  } else {
    hdrGrad.addColorStop(0, '#2563eb');
    hdrGrad.addColorStop(1, '#1e3a8a');
  }
  ctx.fillStyle = hdrGrad;
  ctx.fillRect(pad, pad, w - pad * 2, 50);
  ctx.restore();

  // Borde doble grueso para destacar claramente contra la arena oscura
  ctx.strokeStyle = opts.esRival ? '#fda4af' : opts.borderColor;
  ctx.lineWidth = opts.esRival ? 9 : 7;
  ctx.beginPath();
  ctx.roundRect(pad, pad, w - pad * 2, h - pad * 2, rad);
  ctx.stroke();

  if (opts.esRival) {
    ctx.strokeStyle = opts.borderColor;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(pad + 5, pad + 5, w - (pad + 5) * 2, h - (pad + 5) * 2, rad - 4);
    ctx.stroke();
  }

  // Etiqueta opcional arriba a la derecha o título centrado
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 4;
  ctx.strokeStyle = 'rgba(0,0,0,0.75)';
  if (opts.tag) {
    ctx.fillStyle = '#fff9eb';
    ctx.font = 'bold 31px "Cinzel", Georgia, serif';
    ctx.textAlign = 'left';
    const tituloCorto = opts.titulo.slice(0, 11);
    ctx.strokeText(tituloCorto, pad + 18, 33);
    ctx.fillText(tituloCorto, pad + 18, 33);

    ctx.fillStyle = opts.tag.includes('CUBRE') || opts.tag.includes('ESC') ? '#7dd3fc' : '#fef08a';
    ctx.font = '800 22px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.strokeText(opts.tag, w - pad - 16, 33);
    ctx.fillText(opts.tag, w - pad - 16, 33);
  } else {
    ctx.fillStyle = '#fff9eb';
    ctx.font = 'bold 33px "Cinzel", Georgia, serif';
    ctx.textAlign = 'center';
    const tituloCentrado = opts.titulo.slice(0, 14);
    ctx.strokeText(tituloCentrado, w / 2, 33);
    ctx.fillText(tituloCentrado, w / 2, 33);
  }

  // Barra de vida gruesa y muy legible con PV escrito en el centro
  if (opts.pvMax && opts.pvMax > 0) {
    const barX = pad + 18;
    const barY = 64;
    const barW = w - (pad + 18) * 2;
    const barH = 30;
    const pct = Math.max(0, Math.min(1, opts.pv / opts.pvMax));

    ctx.fillStyle = 'rgba(0, 0, 0, 0.85)';
    ctx.beginPath();
    ctx.roundRect(barX, barY, barW, barH, 12);
    ctx.fill();

    if (pct > 0) {
      const fillGrad = ctx.createLinearGradient(barX, barY, barX, barY + barH);
      if (opts.esRival) {
        if (pct > 0.5) {
          fillGrad.addColorStop(0, '#ff6b8b');
          fillGrad.addColorStop(1, '#e11d48');
        } else if (pct > 0.25) {
          fillGrad.addColorStop(0, '#fcd34d');
          fillGrad.addColorStop(1, '#d97706');
        } else {
          fillGrad.addColorStop(0, '#ff5f5f');
          fillGrad.addColorStop(1, '#991b1b');
        }
      } else {
        if (pct > 0.5) {
          fillGrad.addColorStop(0, '#6ee7b7');
          fillGrad.addColorStop(1, '#16a34a');
        } else if (pct > 0.25) {
          fillGrad.addColorStop(0, '#fef08a');
          fillGrad.addColorStop(1, '#ca8a04');
        } else {
          fillGrad.addColorStop(0, '#f87171');
          fillGrad.addColorStop(1, '#b91c1c');
        }
      }
      ctx.fillStyle = fillGrad;
      ctx.beginPath();
      ctx.roundRect(barX + 2, barY + 2, Math.max(14, (barW - 4) * pct), barH - 4, 10);
      ctx.fill();
    }

    // Borde fino de la barra
    ctx.strokeStyle = opts.esRival ? 'rgba(255,228,230,0.65)' : 'rgba(226,232,240,0.55)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(barX, barY, barW, barH, 12);
    ctx.stroke();

    // PV numérico centrado sobre la barra con contorno nítido
    const pvTexto = `${opts.pv} / ${opts.pvMax} PV`;
    ctx.font = '900 22px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 5;
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.9)';
    ctx.strokeText(pvTexto, w / 2, barY + barH / 2 + 1);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(pvTexto, w / 2, barY + barH / 2 + 1);
  }

  // Fila inferior de estadísticas grandes y nítidas
  const statsY = opts.pvMax && opts.pvMax > 0 ? 124 : 96;
  ctx.font = '900 33px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.lineWidth = 5;
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.85)';

  const items: { text: string; color: string }[] = [];
  if (opts.atq !== undefined) {
    items.push({ text: `⚔${opts.atq}`, color: '#ffd166' });
  }
  if (opts.pvMax === undefined || opts.pvMax <= 0) {
    items.push({
      text: `♥${opts.pv}`,
      color: opts.esRival ? '#fda4af' : '#86efac',
    });
  }
  const esc = opts.escudo ?? 0;
  const escP = opts.escudoPrestado ?? 0;
  if (esc > 0) {
    items.push({ text: `🛡${esc}`, color: '#93c5fd' });
  }
  if (escP > 0) {
    items.push({ text: `✧+${escP}`, color: '#67e8f9' });
  }
  if (opts.dormido) {
    items.push({ text: 'Zz', color: '#e2e8f0' });
  }

  if (items.length > 0) {
    const totalW = w - pad * 2 - 20;
    const step = totalW / items.length;
    items.forEach((it, idx) => {
      const cx = pad + 10 + step * idx + step / 2;
      ctx.strokeText(it.text, cx, statsY);
      ctx.fillStyle = it.color;
      ctx.fillText(it.text, cx, statsY);
    });
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearFilter;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(2.55, opts.pvMax && opts.pvMax > 0 ? 0.98 : 0.84, 1);
  sprite.renderOrder = 24;
  return sprite;
}

/** Sprite flotante con letra "Z" para los guardianes legendarios durmiendo a los costados. */
export function createSleepZzzSprite(label: string, colorHex: string): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 96;
  canvas.height = 96;
  const ctx = canvas.getContext('2d')!;
  ctx.font = '900 58px "Cinzel", Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 8;
  ctx.strokeStyle = 'rgba(10, 12, 24, 0.85)';
  ctx.strokeText(label, 48, 50);
  ctx.fillStyle = colorHex;
  ctx.fillText(label, 48, 50);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({
    map: tex,
    transparent: true,
    opacity: 0.9,
    depthWrite: false,
  });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(0.65, 0.65, 1);
  sprite.renderOrder = 12;
  return sprite;
}

/** Textura horizontal continua para el río mágico que fluye entre los dos altares griegos. */
export function createMagicalRiverTexture(faseNorm: number): THREE.CanvasTexture {
  const w = 512;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Río morado cósmico brillante con matices propios en cada fase
  const palettes = [
    {
      base: ['#200845', '#5b21b6', '#a855f7', '#5b21b6', '#180636'],
      ribbon: 'rgba(245, 208, 254, 0.56)',
      ribbon2: 'rgba(192, 132, 252, 0.45)',
      spark: '#fef08a',
      spark2: '#f5d0fe',
    },
    {
      base: ['#190538', '#4c1d95', '#c084fc', '#4c1d95', '#14042e'],
      ribbon: 'rgba(233, 213, 255, 0.6)',
      ribbon2: 'rgba(168, 85, 247, 0.48)',
      spark: '#f0abfc',
      spark2: '#ffffff',
    },
    {
      base: ['#2a0b54', '#6d28d9', '#e879f9', '#6d28d9', '#210845'],
      ribbon: 'rgba(253, 224, 255, 0.6)',
      ribbon2: 'rgba(217, 70, 239, 0.42)',
      spark: '#fde68a',
      spark2: '#f5d0fe',
    },
    {
      base: ['#12032d', '#3b0764', '#9333ea', '#3b0764', '#0e0224'],
      ribbon: 'rgba(221, 214, 254, 0.6)',
      ribbon2: 'rgba(139, 92, 246, 0.5)',
      spark: '#bae6fd',
      spark2: '#e879f9',
    },
  ];
  const pal = palettes[((faseNorm % 4) + 4) % 4];

  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, pal.base[0]);
  grad.addColorStop(0.22, pal.base[1]);
  grad.addColorStop(0.5, pal.base[2]);
  grad.addColorStop(0.78, pal.base[3]);
  grad.addColorStop(1, pal.base[4]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Vetas de nebulosa púrpura cósmica sin costura horizontal
  for (let n = 0; n < 7; n++) {
    const ny = 28 + hash2d(n, 33) * (h - 56);
    const nr = 32 + hash2d(n, 34) * 44;
    const ng = ctx.createRadialGradient(
      ((n * 82) % w),
      ny,
      4,
      ((n * 82) % w),
      ny,
      nr
    );
    ng.addColorStop(0, 'rgba(232, 121, 249, 0.28)');
    ng.addColorStop(1, 'rgba(126, 34, 206, 0)');
    ctx.fillStyle = ng;
    ctx.fillRect(0, 0, w, h);
  }

  // Corrientes onduladas mágicas que repiten sin costura (wrap horizontal)
  for (let lane = 0; lane < 10; lane++) {
    const baseY = 20 + lane * 23;
    const amp = 7 + (lane % 3) * 4;
    const phase = lane * 1.15;
    ctx.strokeStyle = lane % 2 === 0 ? pal.ribbon : pal.ribbon2;
    ctx.lineWidth = lane === 4 || lane === 5 ? 6.5 : 2.8 + (lane % 2) * 1.8;
    ctx.beginPath();
    for (let x = 0; x <= w; x += 8) {
      const y = baseY + Math.sin((x / w) * Math.PI * 2 * (lane % 2 === 0 ? 2 : 3) + phase) * amp;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  // Espuma luminosa lavanda en ambas orillas
  const topFoam = ctx.createLinearGradient(0, 0, 0, 36);
  topFoam.addColorStop(0, 'rgba(233, 213, 255, 0.78)');
  topFoam.addColorStop(1, 'rgba(168, 85, 247, 0)');
  ctx.fillStyle = topFoam;
  ctx.fillRect(0, 0, w, 36);

  const botFoam = ctx.createLinearGradient(0, h, 0, h - 36);
  botFoam.addColorStop(0, 'rgba(233, 213, 255, 0.78)');
  botFoam.addColorStop(1, 'rgba(168, 85, 247, 0)');
  ctx.fillStyle = botFoam;
  ctx.fillRect(0, h - 36, w, 36);

  // Polvo de estrellas y destellos cósmicos arrastrados por la corriente
  for (let i = 0; i < 64; i++) {
    const sx = hash2d(i, 91) * w;
    const sy = 16 + hash2d(i, 92) * (h - 32);
    const r = 1.4 + hash2d(i, 93) * 2.9;
    ctx.fillStyle = i % 3 === 0 ? pal.spark : pal.spark2;
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(2.2, 1);
  return tex;
}

export type StatusSignKind = 'atq' | 'escudo' | 'prestado' | 'manto' | 'trasciende' | 'inmune';

/** Signo compacto 3D flotando sobre una unidad potenciada, escudada o protegida. */
export function createStatusIconSprite(kind: StatusSignKind, text: string): THREE.Sprite {
  const palette: Record<StatusSignKind, { bg: string; border: string; ink: string; glyph: string }> = {
    atq: { bg: '#451208', border: '#fbbf24', ink: '#fef08a', glyph: '▲' },
    escudo: { bg: '#0c2748', border: '#60a5fa', ink: '#dbeafe', glyph: '⛨' },
    prestado: { bg: '#083344', border: '#22d3ee', ink: '#cffafe', glyph: '◈' },
    manto: { bg: '#2e1065', border: '#c084fc', ink: '#f3e8ff', glyph: '✦' },
    trasciende: { bg: '#3b2406', border: '#fde047', ink: '#fef9c3', glyph: '★' },
    inmune: { bg: '#0f292b', border: '#5eead4', ink: '#ccfbf1', glyph: '◎' },
  };
  const p = palette[kind];
  const canvas = document.createElement('canvas');
  canvas.width = 160;
  canvas.height = 68;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = p.bg;
  ctx.beginPath();
  ctx.roundRect(6, 6, 148, 56, 26);
  ctx.fill();

  ctx.strokeStyle = p.border;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.roundRect(6, 6, 148, 56, 26);
  ctx.stroke();

  ctx.fillStyle = p.ink;
  ctx.font = '800 32px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${p.glyph} ${text}`, 80, 35);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearFilter;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(0.86, 0.37, 1);
  sprite.renderOrder = 22;
  return sprite;
}
