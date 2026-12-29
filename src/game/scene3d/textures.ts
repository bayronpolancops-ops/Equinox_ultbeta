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
  bCtx.fillStyle = '#5c5c5c';
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#dedede';
  rCtx.fillRect(0, 0, size, size);

  // Fondo de pradera natural dividido en territorio Solar (sur) / Lunar (norte)
  const bg = ctx.createLinearGradient(0, 0, 0, size);
  bg.addColorStop(0, pal.bg[0]);
  bg.addColorStop(0.38, pal.bg[1]);
  bg.addColorStop(0.5, pal.bg[2]);
  bg.addColorStop(0.62, pal.bg[3]);
  bg.addColorStop(1, pal.bg[4]);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, size, size);

  // Variación tonal fBm por bloques grandes y medios (suelo orgánico y sombreado realista)
  for (let i = 0; i < 640; i++) {
    const px = hash2d(i, 1) * size;
    const py = hash2d(i, 2) * size;
    const rad = 14 + hash2d(i, 3) * 72;
    const north = py < size * 0.48;
    const light = hash2d(i, 4) > 0.48;
    const col = north
      ? light
        ? pal.patchN[0]
        : pal.patchN[1]
      : light
        ? pal.patchS[0]
        : pal.patchS[1];
    const g = ctx.createRadialGradient(px, py, rad * 0.1, px, py, rad);
    g.addColorStop(0, col);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(px, py, rad, rad * (0.64 + hash2d(i, 6) * 0.36), hash2d(i, 5) * Math.PI, 0, Math.PI * 2);
    ctx.fill();

    // Relieve orgánico suave en bumpMap
    const bv = light ? 112 : 76;
    bCtx.fillStyle = `rgba(${bv},${bv},${bv},0.16)`;
    bCtx.beginPath();
    bCtx.ellipse(px, py, rad * 0.8, rad * 0.65, hash2d(i, 5) * Math.PI, 0, Math.PI * 2);
    bCtx.fill();
  }

  // Guijarros, motas minerales y micro-relieve de tierra natural
  for (let i = 0; i < 2400; i++) {
    const px = hash2d(i, 21) * size;
    const py = hash2d(i, 22) * size;
    const rr = 0.8 + hash2d(i, 23) * 2.4;
    const bright = hash2d(i, 24) > 0.5;
    ctx.fillStyle = bright
      ? esDia ? 'rgba(218, 200, 152, 0.22)' : 'rgba(176, 194, 230, 0.18)'
      : 'rgba(18, 16, 14, 0.24)';
    ctx.beginPath();
    ctx.arc(px, py, rr, 0, Math.PI * 2);
    ctx.fill();

    const br = bright ? 168 : 66;
    bCtx.fillStyle = `rgb(${br},${br},${br})`;
    bCtx.fillRect(px, py, Math.max(1.5, rr), Math.max(1.5, rr));
  }

  // Briznas sutiles en capas de luz y sombra (hierba natural)
  for (let i = 0; i < 2600; i++) {
    const bx = hash2d(i, 11) * size;
    const by = hash2d(i, 12) * size;
    if (by > size * 0.435 && by < size * 0.565) continue;
    const h = 4 + hash2d(i, 13) * 10;
    const lean = (hash2d(i, 14) - 0.5) * 5;
    ctx.strokeStyle = i % 3 === 0 ? 'rgba(12, 22, 12, 0.22)' : by < size * 0.48 ? pal.grassN : pal.grassS;
    ctx.lineWidth = i % 4 === 0 ? 1.5 : 1.05;
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.lineTo(bx + lean, by - h);
    ctx.stroke();

    bCtx.fillStyle = hash2d(i, 15) > 0.5 ? '#888888' : '#4a4a4a';
    bCtx.fillRect(bx, by, 2.5, 2.5);
  }

  // === 3 CARRILES CENTRALES CON ADOQUÍN DE PIEDRA (entre río y plazas del pueblo) ===
  const lanesX = [size * 0.276, size * 0.5, size * 0.724];
  const laneWidth = 112;

  // Helper para dibujar una losa de piedra realista con bisel, veta y grieta ocasional
  const drawRealisticStone = (
    x: number,
    y: number,
    w: number,
    h: number,
    base: number[],
    seedA: number,
    seedB: number,
    alpha = 0.94
  ) => {
    const n = hash2d(seedA, seedB);
    const shade = 0.78 + n * 0.34;
    const R = Math.min(255, Math.round(base[0] * shade));
    const G = Math.min(255, Math.round(base[1] * shade));
    const B = Math.min(255, Math.round(base[2] * shade));

    // Sombra de mortero profunda
    ctx.fillStyle = 'rgba(12, 10, 14, 0.58)';
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 4);
    ctx.fill();

    // Superficie biselada con gradiente sutil
    const sg = ctx.createLinearGradient(x, y, x + w, y + h);
    sg.addColorStop(0, `rgba(${Math.min(255, R + 22)},${Math.min(255, G + 20)},${Math.min(255, B + 18)},${alpha})`);
    sg.addColorStop(0.55, `rgba(${R},${G},${B},${alpha})`);
    sg.addColorStop(1, `rgba(${Math.max(0, R - 26)},${Math.max(0, G - 26)},${Math.max(0, B - 22)},${alpha})`);
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.roundRect(x + 1.5, y + 1.5, w - 3, h - 3, 3.5);
    ctx.fill();

    // Veta mineral / desgaste superficial
    if (n > 0.35) {
      ctx.fillStyle = n > 0.68 ? 'rgba(255,250,235,0.09)' : 'rgba(16,14,18,0.11)';
      ctx.beginPath();
      ctx.ellipse(x + w * (0.25 + n * 0.5), y + h * 0.5, w * 0.28, h * 0.2, n * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }

    // Grieta capilar ocasional
    if (n > 0.8) {
      ctx.strokeStyle = 'rgba(18, 16, 20, 0.42)';
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.moveTo(x + w * 0.2, y + h * 0.25);
      ctx.lineTo(x + w * 0.48, y + h * 0.52);
      ctx.lineTo(x + w * 0.72, y + h * 0.44);
      ctx.stroke();

      bCtx.strokeStyle = '#383838';
      bCtx.lineWidth = 1.2;
      bCtx.beginPath();
      bCtx.moveTo(x + w * 0.2, y + h * 0.25);
      bCtx.lineTo(x + w * 0.48, y + h * 0.52);
      bCtx.stroke();
    }

    // Musgo discreto en juntas exteriores
    if (n < 0.22) {
      ctx.fillStyle = esDia ? 'rgba(66, 98, 48, 0.42)' : 'rgba(42, 68, 92, 0.36)';
      ctx.beginPath();
      ctx.arc(x + 3, y + h - 3, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Bump & roughness contrastados (piedra lisa elevada vs mortero mate hundido)
    bCtx.fillStyle = '#343434';
    bCtx.fillRect(x - 0.5, y - 0.5, w + 1, h + 1);
    const bVal = Math.round(158 + n * 68);
    bCtx.fillStyle = `rgb(${bVal},${bVal},${bVal})`;
    bCtx.beginPath();
    bCtx.roundRect(x + 1.5, y + 1.5, w - 3, h - 3, 3.5);
    bCtx.fill();

    rCtx.fillStyle = '#efefef';
    rCtx.fillRect(x, y, w, h);
    const rVal = Math.round(122 + (1 - n) * 58);
    rCtx.fillStyle = `rgb(${rVal},${rVal},${rVal})`;
    rCtx.beginPath();
    rCtx.roundRect(x + 1.5, y + 1.5, w - 3, h - 3, 3.5);
    rCtx.fill();
  };

  // Sector de plaza adoquinada del pueblo (EXCLUSIVAMENTE en la franja de edificios)
  const drawVillagePlaza = (topY: number, botY: number, isNorth: boolean) => {
    const px = size * 0.12;
    const pw = size * 0.76;
    const ph = botY - topY;
    const plazaGrad = ctx.createLinearGradient(0, topY, 0, botY);
    if (isNorth) {
      plazaGrad.addColorStop(0, esDia ? 'rgba(98, 98, 108, 0.94)' : 'rgba(64, 68, 104, 0.92)');
      plazaGrad.addColorStop(1, esDia ? 'rgba(84, 84, 94, 0.92)' : 'rgba(52, 56, 92, 0.9)');
    } else {
      plazaGrad.addColorStop(0, esDia ? 'rgba(132, 108, 78, 0.94)' : 'rgba(70, 74, 114, 0.92)');
      plazaGrad.addColorStop(1, esDia ? 'rgba(116, 92, 66, 0.96)' : 'rgba(58, 62, 100, 0.94)');
    }
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(px, topY, pw, ph, 20);
    ctx.clip();
    ctx.fillStyle = plazaGrad;
    ctx.fillRect(px, topY, pw, ph);

    const rows = 5;
    const cols = 16;
    const rh = ph / rows;
    const cw = pw / cols;
    const base = isNorth ? pal.roadN : pal.roadS;
    for (let r = 0; r < rows; r++) {
      const off = r % 2 === 0 ? 0 : cw * 0.48;
      for (let c = -1; c <= cols; c++) {
        drawRealisticStone(
          px + c * cw + off + 1.5,
          topY + r * rh + 1.5,
          cw - 3,
          rh - 3,
          base,
          r * 31 + (isNorth ? 7 : 19),
          c * 17,
          0.9
        );
      }
    }
    ctx.restore();

    // Bordillo doble metálico/piedra labrada alrededor de la plaza
    ctx.strokeStyle = isNorth
      ? (esDia ? 'rgba(210, 202, 192, 0.65)' : 'rgba(176, 190, 240, 0.62)')
      : (esDia ? 'rgba(232, 192, 118, 0.72)' : 'rgba(176, 190, 240, 0.62)');
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.roundRect(px, topY, pw, ph, 20);
    ctx.stroke();

    rCtx.strokeStyle = '#626262';
    rCtx.lineWidth = 5;
    rCtx.beginPath();
    rCtx.roundRect(px, topY, pw, ph, 20);
    rCtx.stroke();
  };

  // === JARDINES REALES DETRÁS DE LOS EDIFICIOS Y CASTILLOS ===
  const drawGardenSector = (topY: number, botY: number, isNorth: boolean) => {
    const h = botY - topY;
    const gGrad = ctx.createLinearGradient(0, topY, 0, botY);
    if (fase === 0 || fase === 2) {
      gGrad.addColorStop(0, isNorth ? '#204b3a' : '#285e36');
      gGrad.addColorStop(1, isNorth ? '#2f6145' : '#38743c');
    } else if (fase === 1) {
      gGrad.addColorStop(0, '#1a2348');
      gGrad.addColorStop(1, '#25305e');
    } else {
      gGrad.addColorStop(0, '#0d2038');
      gGrad.addColorStop(1, '#163354');
    }
    ctx.fillStyle = gGrad;
    ctx.fillRect(0, topY, size, h);

    // Franjas de césped cuidado de jardín
    const stripes = 18;
    const sw = size / stripes;
    for (let i = 0; i < stripes; i++) {
      if (i % 2 === 0) {
        ctx.fillStyle = esDia ? 'rgba(255,255,220,0.055)' : 'rgba(165,205,255,0.06)';
        ctx.fillRect(i * sw, topY, sw, h);
      }
    }

    // Sendero central de losas hacia el castillo
    const midY = (topY + botY) / 2;
    ctx.strokeStyle = esDia ? 'rgba(220, 206, 174, 0.58)' : 'rgba(180, 202, 238, 0.48)';
    ctx.lineWidth = 11;
    ctx.beginPath();
    ctx.moveTo(size * 0.5, isNorth ? botY : topY);
    ctx.lineTo(size * 0.5, midY);
    ctx.stroke();

    // Canteros florales simétricos
    const flowerPalette = esDia
      ? ['#fde047', '#fb7185', '#f8fafc', '#fbbf24']
      : ['#c4b5fd', '#7dd3fc', '#f0abfc', '#e2e8f0'];
    for (let i = 0; i < 68; i++) {
      const side = i % 2 === 0 ? 1 : -1;
      const fx = size * 0.5 + side * (95 + hash2d(i, 71) * (size * 0.36));
      const fy = topY + 12 + hash2d(i, 72) * (h - 24);
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.beginPath();
      ctx.arc(fx + 1.2, fy + 1.4, 3.6 + hash2d(i, 73) * 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = flowerPalette[i % flowerPalette.length];
      ctx.beginPath();
      ctx.arc(fx, fy, 3.0 + hash2d(i, 73) * 2.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Borde verde oscuro de seto
    ctx.fillStyle = esDia ? 'rgba(20, 54, 32, 0.55)' : 'rgba(12, 24, 50, 0.56)';
    ctx.fillRect(0, isNorth ? botY - 9 : topY, size, 9);
    rCtx.fillStyle = '#e5e5e5';
    rCtx.fillRect(0, topY, size, h);
  };

  // Dibujar jardines traseros antes que los adoquines
  drawGardenSector(0, size * 0.11, true);
  drawGardenSector(size * 0.89, size, false);

  // Dibujar las plazas de pueblo SOLO en la franja de edificios
  drawVillagePlaza(size * 0.11, size * 0.225, true);
  drawVillagePlaza(size * 0.775, size * 0.89, false);

  lanesX.forEach((lx, laneIdx) => {
    // Sombra de desgaste lateral + camino apisonado bajo las losas
    const edgeGrad = ctx.createLinearGradient(lx - laneWidth * 0.78, 0, lx + laneWidth * 0.78, 0);
    edgeGrad.addColorStop(0, 'rgba(22,16,10,0)');
    edgeGrad.addColorStop(0.2, 'rgba(16,12,10,0.52)');
    edgeGrad.addColorStop(0.5, esDia ? 'rgba(222,198,150,0.28)' : 'rgba(176,190,236,0.22)');
    edgeGrad.addColorStop(0.8, 'rgba(16,12,10,0.52)');
    edgeGrad.addColorStop(1, 'rgba(22,16,10,0)');
    ctx.fillStyle = edgeGrad;
    ctx.fillRect(lx - laneWidth * 0.78, size * 0.22, laneWidth * 1.56, size * 0.56);

    // Bordillos metálicos bronce/plata con doble moldura biselada
    const kerbCol = esDia ? 'rgba(232, 188, 102, 0.78)' : 'rgba(186, 174, 242, 0.68)';
    const kerbDark = esDia ? 'rgba(92, 58, 18, 0.72)' : 'rgba(46, 36, 98, 0.75)';
    [
      [lx - laneWidth / 2 - 7, size * 0.225, size * 0.223],
      [lx + laneWidth / 2, size * 0.225, size * 0.223],
      [lx - laneWidth / 2 - 7, size * 0.552, size * 0.223],
      [lx + laneWidth / 2, size * 0.552, size * 0.223],
    ].forEach(([kx, ky, kh]) => {
      ctx.fillStyle = kerbDark;
      ctx.fillRect(kx - 1, ky, 9, kh);
      ctx.fillStyle = kerbCol;
      ctx.fillRect(kx + 1, ky, 5, kh);
      rCtx.fillStyle = '#4e4e4e';
      rCtx.fillRect(kx, ky, 7, kh);
      bCtx.fillStyle = '#e0e0e0';
      bCtx.fillRect(kx, ky, 7, kh);
    });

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
        const base = y < size * 0.5 ? pal.roadN : pal.roadS;
        drawRealisticStone(
          x + 1.5,
          y + 1.5,
          cw - 4,
          rh - 4,
          base,
          r * 13 + laneIdx * 97,
          c * 7,
          0.95
        );
      }
    }

    // Inlay central astral bronceado/violeta pulido (baja rugosidad)
    const stripColor = esDia ? 'rgba(246, 206, 118, 0.52)' : 'rgba(210, 178, 252, 0.52)';
    ctx.fillStyle = stripColor;
    ctx.fillRect(lx - 2.5, size * 0.23, 5, size * 0.212);
    ctx.fillRect(lx - 2.5, size * 0.558, 5, size * 0.212);
    rCtx.fillStyle = '#404040';
    rCtx.fillRect(lx - 2.5, size * 0.23, 5, size * 0.212);
    rCtx.fillRect(lx - 2.5, size * 0.558, 5, size * 0.212);

    [0.29, 0.37, 0.63, 0.71].forEach((ry) => {
      const cy = size * ry;
      ctx.save();
      ctx.translate(lx, cy);
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = esDia ? 'rgba(255, 224, 130, 0.86)' : 'rgba(216, 180, 254, 0.86)';
      ctx.fillRect(-7.5, -7.5, 15, 15);
      ctx.strokeStyle = esDia ? 'rgba(110, 56, 12, 0.78)' : 'rgba(68, 24, 138, 0.82)';
      ctx.lineWidth = 2;
      ctx.strokeRect(-7.5, -7.5, 15, 15);
      ctx.restore();
    });
  });

  // === RIBERAS HÚMEDAS OSCURECIDAS Y LECHO DEL RÍO MÁGICO ===
  const riverTop = size * 0.448;
  const riverBot = size * 0.552;
  const bankGrad = ctx.createLinearGradient(0, riverTop - 30, 0, riverBot + 30);
  bankGrad.addColorStop(0, 'rgba(30, 22, 18, 0)');
  bankGrad.addColorStop(0.14, 'rgba(22, 18, 28, 0.42)');
  bankGrad.addColorStop(0.24, pal.bank);
  bankGrad.addColorStop(0.76, pal.bank);
  bankGrad.addColorStop(0.86, 'rgba(22, 18, 28, 0.42)');
  bankGrad.addColorStop(1, 'rgba(30, 22, 18, 0)');
  ctx.fillStyle = bankGrad;
  ctx.fillRect(0, riverTop - 30, size, riverBot - riverTop + 60);

  // Zona húmeda más brillante en roughnessMap en las riberas
  rCtx.fillStyle = '#6b6b6b';
  rCtx.fillRect(0, riverTop - 16, size, 18);
  rCtx.fillRect(0, riverBot - 2, size, 18);

  // Guijarros redondeados húmedos en ambas orillas
  for (let i = 0; i < 140; i++) {
    const px = hash2d(i, 81) * size;
    const isTop = i % 2 === 0;
    const py = isTop
      ? riverTop - 12 + hash2d(i, 82) * 18
      : riverBot - 6 + hash2d(i, 82) * 18;
    const rx = 2.5 + hash2d(i, 83) * 5.2;
    const ry = 2.0 + hash2d(i, 84) * 3.6;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(130, 122, 146, 0.65)' : 'rgba(64, 58, 78, 0.72)';
    ctx.beginPath();
    ctx.ellipse(px, py, rx, ry, hash2d(i, 85) * Math.PI, 0, Math.PI * 2);
    ctx.fill();
    bCtx.fillStyle = '#b4b4b4';
    bCtx.beginPath();
    bCtx.ellipse(px, py, rx, ry, hash2d(i, 85) * Math.PI, 0, Math.PI * 2);
    bCtx.fill();
  }

  const waterGrad = ctx.createLinearGradient(0, riverTop, 0, riverBot);
  waterGrad.addColorStop(0, pal.water[0]);
  waterGrad.addColorStop(0.28, pal.water[1]);
  waterGrad.addColorStop(0.5, pal.water[2]);
  waterGrad.addColorStop(0.72, pal.water[3]);
  waterGrad.addColorStop(1, pal.water[4]);
  ctx.fillStyle = waterGrad;
  ctx.fillRect(0, riverTop, size, riverBot - riverTop);

  // Cáusticas / ondas suaves en doble capa para profundidad real
  for (let i = 0; i < 92; i++) {
    const rx = hash2d(i, 41) * size;
    const ry = riverTop + 8 + hash2d(i, 42) * (riverBot - riverTop - 16);
    const rw = 22 + hash2d(i, 43) * 74;
    ctx.strokeStyle = pal.caustic;
    ctx.lineWidth = i % 3 === 0 ? 2.8 : 1.6;
    ctx.beginPath();
    ctx.moveTo(rx, ry);
    ctx.quadraticCurveTo(rx + rw * 0.5, ry - 4.5, rx + rw, ry);
    ctx.stroke();
  }
  rCtx.fillStyle = '#202020';
  rCtx.fillRect(0, riverTop, size, riverBot - riverTop);
  bCtx.fillStyle = '#282828';
  bCtx.fillRect(0, riverTop, size, riverBot - riverTop);

  // Borde de piedra tallada perimetral doble con bisel dorado/plateado
  ctx.strokeStyle = 'rgba(18, 14, 22, 0.72)';
  ctx.lineWidth = 18;
  ctx.strokeRect(9, 9, size - 18, size - 18);
  ctx.strokeStyle = pal.rim;
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, size - 16, size - 16);
  rCtx.strokeStyle = '#484848';
  rCtx.lineWidth = 12;
  rCtx.strokeRect(8, 8, size - 16, size - 16);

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
  map.anisotropy = 8;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.colorSpace = THREE.NoColorSpace;
  bumpMap.anisotropy = 8;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.colorSpace = THREE.NoColorSpace;
  roughnessMap.anisotropy = 8;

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
  titulo?: string;
  atq?: number;
  pv: number;
  pvMax?: number;
  escudo?: number;
  escudoPrestado?: number;
  borderColor: string;
  tag?: string;
  esRival?: boolean;
  dormido?: boolean;
  esCritico?: boolean;
}

/** Crea una barra de vida delgada y nítida (sin nombre) flotando sobre cada pieza o defensa 3D. */
export function createUnitBadgeSprite(opts: BadgeOptions): THREE.Sprite {
  const w = 256;
  const h = 56;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const padX = 10;
  const barH = 28;
  const barY = (h - barH) / 2;
  const barW = w - padX * 2;
  const rad = 12;
  const pvMax = opts.pvMax && opts.pvMax > 0 ? opts.pvMax : Math.max(1, opts.pv);
  const pct = Math.max(0, Math.min(1, opts.pv / pvMax));
  const critico = Boolean(opts.esCritico) || opts.pv === 1;
  const escudoTotal = (opts.escudo ?? 0) + (opts.escudoPrestado ?? 0);

  // Halo exterior fuerte para destacar claramente sobre el campo 3D
  ctx.fillStyle = critico ? 'rgba(220, 38, 38, 0.72)' : 'rgba(0, 0, 0, 0.72)';
  ctx.beginPath();
  ctx.roundRect(padX - 4, barY - 4, barW + 8, barH + 8, rad + 3);
  ctx.fill();

  // Canal oscuro de alto contraste
  ctx.fillStyle = 'rgba(6, 8, 16, 0.96)';
  ctx.beginPath();
  ctx.roundRect(padX, barY, barW, barH, rad);
  ctx.fill();

  // Relleno degradado intenso y saturado de vida
  if (pct > 0) {
    const fillGrad = ctx.createLinearGradient(padX, barY, padX, barY + barH);
    if (critico) {
      fillGrad.addColorStop(0, '#ff3b5c');
      fillGrad.addColorStop(0.5, '#ef4444');
      fillGrad.addColorStop(1, '#991b1b');
    } else if (opts.esRival) {
      fillGrad.addColorStop(0, '#ff5c8a');
      fillGrad.addColorStop(0.45, '#f43f5e');
      fillGrad.addColorStop(1, '#9f1239');
    } else if (pct > 0.5) {
      fillGrad.addColorStop(0, '#4ade80');
      fillGrad.addColorStop(0.45, '#10b981');
      fillGrad.addColorStop(1, '#047857');
    } else {
      fillGrad.addColorStop(0, '#fef08a');
      fillGrad.addColorStop(0.48, '#f59e0b');
      fillGrad.addColorStop(1, '#b45309');
    }
    ctx.fillStyle = fillGrad;
    ctx.beginPath();
    ctx.roundRect(padX + 2, barY + 2, Math.max(14, (barW - 4) * pct), barH - 4, rad - 2);
    ctx.fill();

    // Brillo especular nítido superior
    ctx.fillStyle = 'rgba(255, 255, 255, 0.36)';
    ctx.beginPath();
    ctx.roundRect(padX + 5, barY + 4, Math.max(10, (barW - 10) * pct), 6, 3);
    ctx.fill();
  }

  // Segmentos discretos por cada punto de vida (si pvMax <= 12)
  if (pvMax > 1 && pvMax <= 12) {
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.58)';
    ctx.lineWidth = 3;
    for (let i = 1; i < pvMax; i++) {
      const sx = padX + (barW * i) / pvMax;
      ctx.beginPath();
      ctx.moveTo(sx, barY + 2);
      ctx.lineTo(sx, barY + barH - 2);
      ctx.stroke();
    }
  }

  // Contorno nítido (cian vivo si posee escudo activo, rojo intenso si 1 PV)
  ctx.strokeStyle = critico
    ? '#ff9aa8'
    : escudoTotal > 0
      ? '#22d3ee'
      : opts.esRival
        ? '#fda4af'
        : '#f8fafc';
  ctx.lineWidth = critico || escudoTotal > 0 ? 4 : 3;
  ctx.beginPath();
  ctx.roundRect(padX, barY, barW, barH, rad);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearFilter;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(1.62, 0.35, 1);
  sprite.renderOrder = 24;
  return sprite;
}

/** Etiqueta compacta flotante de vista previa de daño / derribo ("KO -4" o "-2") sobre objetivos enemigos. */
export function createLethalTagSprite(texto: string, esLetal: boolean): THREE.Sprite {
  const w = 188;
  const h = 58;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = esLetal ? 'rgba(153, 27, 27, 0.96)' : 'rgba(15, 23, 42, 0.92)';
  ctx.beginPath();
  ctx.roundRect(8, 6, w - 16, h - 12, 14);
  ctx.fill();

  ctx.strokeStyle = esLetal ? '#fef08a' : '#fb923c';
  ctx.lineWidth = esLetal ? 4 : 3;
  ctx.beginPath();
  ctx.roundRect(8, 6, w - 16, h - 12, 14);
  ctx.stroke();

  ctx.font = '900 30px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 5;
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.85)';
  ctx.strokeText(texto, w / 2, h / 2 + 1);
  ctx.fillStyle = esLetal ? '#fef08a' : '#fed7aa';
  ctx.fillText(texto, w / 2, h / 2 + 1);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearFilter;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(esLetal ? 1.48 : 1.16, esLetal ? 0.46 : 0.36, 1);
  sprite.renderOrder = 27;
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
