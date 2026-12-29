import * as THREE from 'three';
import { IdCarta, NombreEdificio, NombreTalisman, UnidadEnMesa } from '../types';
import { createSleepZzzSprite, createStoneTexture } from './textures';

export interface CastleJewelState {
  nombre: NombreTalisman;
  estado: 'vacia' | 'inactiva' | 'activa' | 'rota';
}

const CATEGORY_HEX: Record<string, number> = {
  campeon: 0xef4444, // rojo
  lancero: 0x22c55e, // verde
  guardian: 0x22c55e, // verde
  muralla: 0x3b82f6, // azul
  torre: 0x3b82f6, // azul
  orin: 0xa855f7, // morado
  resucitadora: 0xa855f7, // morado
  ariete: 0xa855f7, // morado
  helia: 0xa855f7, // morado
  brisol: 0xa855f7, // morado
  nyra: 0xa855f7, // morado
  lunet: 0xa855f7, // morado
};

export function colorHexPorCarta(id: IdCarta): string {
  const num = CATEGORY_HEX[id] ?? 0xe2c680;
  return `#${num.toString(16).padStart(6, '0')}`;
}

export interface SharedSceneMats {
  stoneSolar: THREE.MeshStandardMaterial;
  stoneLunar: THREE.MeshStandardMaterial;
  gold: THREE.MeshStandardMaterial;
  silver: THREE.MeshStandardMaterial;
  darkSteel: THREE.MeshStandardMaterial;
  darkWood: THREE.MeshStandardMaterial;
  roofSolar: THREE.MeshStandardMaterial;
  roofLunar: THREE.MeshStandardMaterial;
  shadowDisc: THREE.MeshBasicMaterial;
  textures: THREE.Texture[];
}

export function createSharedSceneMats(): SharedSceneMats {
  const texSol = createStoneTexture('#ccb287', '#6d5438');
  const texLun = createStoneTexture('#9ab1cc', '#3b4d6b');

  return {
    stoneSolar: new THREE.MeshStandardMaterial({ map: texSol, roughness: 0.72, metalness: 0.1 }),
    stoneLunar: new THREE.MeshStandardMaterial({ map: texLun, roughness: 0.66, metalness: 0.16 }),
    gold: new THREE.MeshStandardMaterial({
      color: 0xe6b84c,
      roughness: 0.28,
      metalness: 0.88,
      emissive: 0x3b1f00,
      emissiveIntensity: 0.16,
    }),
    silver: new THREE.MeshStandardMaterial({
      color: 0xcbdcf2,
      roughness: 0.26,
      metalness: 0.86,
      emissive: 0x0c1e3a,
      emissiveIntensity: 0.14,
    }),
    darkSteel: new THREE.MeshStandardMaterial({
      color: 0x363d4d,
      roughness: 0.4,
      metalness: 0.78,
    }),
    darkWood: new THREE.MeshStandardMaterial({ color: 0x4d331f, roughness: 0.86, metalness: 0.05 }),
    roofSolar: new THREE.MeshStandardMaterial({ color: 0xa4421f, roughness: 0.56, metalness: 0.16 }),
    roofLunar: new THREE.MeshStandardMaterial({ color: 0x21447d, roughness: 0.48, metalness: 0.24 }),
    shadowDisc: new THREE.MeshBasicMaterial({
      color: 0x050712,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
    textures: [texSol, texLun],
  };
}

function addContactShadow(group: THREE.Group, radius: number, mat: THREE.MeshBasicMaterial): void {
  const disc = new THREE.Mesh(new THREE.CircleGeometry(radius, 24), mat);
  disc.rotation.x = -Math.PI / 2;
  disc.position.y = 0.015;
  group.add(disc);
}

const JEWEL_COLORS: Record<NombreTalisman, { color: number; emissive: number }> = {
  Aries: { color: 0xff6b6b, emissive: 0xdc2626 },
  Tauro: { color: 0x4ade80, emissive: 0x16a34a },
  'Cáncer': { color: 0x60a5fa, emissive: 0x2563eb },
  Leo: { color: 0xfacc15, emissive: 0xd97706 },
};

/** Construye un Castillo Gótico imponente con arbotantes, rosetón, agujas afiladas y las 4 joyas del talismán engastadas al frente. */
export function buildCastle(
  esSolar: boolean,
  mats: SharedSceneMats,
  jewels?: CastleJewelState[]
): THREE.Group {
  const g = new THREE.Group();
  const stone = esSolar ? mats.stoneSolar : mats.stoneLunar;
  const trim = esSolar ? mats.gold : mats.silver;
  const roof = esSolar ? mats.roofSolar : mats.roofLunar;
  const darkTrim = new THREE.MeshStandardMaterial({
    color: esSolar ? 0x2b1d17 : 0x13192b,
    roughness: 0.45,
    metalness: 0.65,
  });
  const glowColor = esSolar ? 0xffd166 : 0x7dd3fc;
  const glowEmissive = esSolar ? 0xff8a1a : 0x3b82f6;

  addContactShadow(g, 2.45, mats.shadowDisc);

  // Basamento gótico escalonado con zócalo de pizarra oscura
  const plinthOuter = new THREE.Mesh(new THREE.BoxGeometry(3.45, 0.24, 2.65), darkTrim);
  plinthOuter.position.y = 0.12;
  plinthOuter.castShadow = true;
  plinthOuter.receiveShadow = true;
  g.add(plinthOuter);

  const plinthInner = new THREE.Mesh(new THREE.BoxGeometry(3.02, 0.28, 2.25), stone);
  plinthInner.position.y = 0.36;
  plinthInner.receiveShadow = true;
  g.add(plinthInner);

  // Cuerpo principal más alto y estilizado
  const keep = new THREE.Mesh(new THREE.BoxGeometry(2.12, 1.98, 1.56), stone);
  keep.position.y = 1.48;
  keep.castShadow = true;
  keep.receiveShadow = true;
  g.add(keep);

  // Arbotantes góticos laterales (flying buttresses)
  [-1, 1].forEach((side) => {
    const pier = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.55, 0.34), stone);
    pier.position.set(side * 1.42, 1.02, -0.36);
    pier.castShadow = true;
    g.add(pier);
    const pierCap = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.56, 4), darkTrim);
    pierCap.position.set(side * 1.42, 2.06, -0.36);
    pierCap.rotation.y = Math.PI / 4;
    g.add(pierCap);
    const archStrut = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.14, 0.2), stone);
    archStrut.position.set(side * 1.18, 1.66, -0.36);
    archStrut.rotation.z = side * -0.42;
    g.add(archStrut);
    const buttressShoulder = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.18, 0.44), darkTrim);
    buttressShoulder.position.set(side * 1.42, 0.52, -0.36);
    g.add(buttressShoulder);
    const buttressPlinth = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.24, 0.5), stone);
    buttressPlinth.position.set(side * 1.42, 0.18, -0.36);
    g.add(buttressPlinth);
  });

  // Molduras y cornisa con almenas puntiagudas (gabletes)
  const molding = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.12, 1.7), darkTrim);
  molding.position.y = 2.44;
  g.add(molding);

  [-0.84, -0.42, 0, 0.42, 0.84].forEach((mx) => {
    const merlon = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.24, 0.2), stone);
    merlon.position.set(mx, 2.6, 0.72);
    g.add(merlon);
    const pin = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.28, 4), darkTrim);
    pin.position.set(mx, 2.86, 0.72);
    pin.rotation.y = Math.PI / 4;
    g.add(pin);
  });

  // Portón ojival gótico con arco puntiagudo, rastrillo de hierro y puente levadizo de madera
  const winMat = new THREE.MeshStandardMaterial({
    color: glowColor,
    emissive: glowEmissive,
    emissiveIntensity: 0.78,
    roughness: 0.24,
  });

  const gateRecess = new THREE.Mesh(
    new THREE.BoxGeometry(0.76, 0.96, 0.16),
    new THREE.MeshStandardMaterial({ color: 0x0f0c18, roughness: 0.95 })
  );
  gateRecess.position.set(0, 0.92, 0.79);
  g.add(gateRecess);

  const drawbridge = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.08, 0.72), mats.darkWood);
  drawbridge.position.set(0, 0.36, 1.2);
  drawbridge.receiveShadow = true;
  g.add(drawbridge);
  [-0.32, 0, 0.32].forEach((px) => {
    const plank = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.09, 0.68), mats.darkSteel);
    plank.position.set(px, 0.365, 1.2);
    g.add(plank);
  });
  [-0.4, 0.4].forEach((cx) => {
    const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.76, 5), mats.darkSteel);
    chain.position.set(cx, 0.72, 1.18);
    chain.rotation.x = 0.56;
    g.add(chain);
  });

  const archPoint = new THREE.Mesh(new THREE.ConeGeometry(0.56, 0.52, 4), trim);
  archPoint.position.set(0, 1.56, 0.82);
  archPoint.scale.set(1.08, 1, 0.22);
  archPoint.rotation.y = Math.PI / 4;
  g.add(archPoint);

  [-0.22, 0, 0.22].forEach((bx) => {
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.86, 6), mats.darkSteel);
    bar.position.set(bx, 0.9, 0.88);
    g.add(bar);
  });
  const crossbar = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.04, 0.04), mats.darkSteel);
  crossbar.position.set(0, 0.96, 0.885);
  g.add(crossbar);

  // Ventanas lanceta góticas iluminadas
  [-0.68, 0.68].forEach((wx) => {
    const lancet = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.54, 0.08), winMat);
    lancet.position.set(wx, 1.54, 0.8);
    g.add(lancet);
    const lTop = new THREE.Mesh(new THREE.ConeGeometry(0.125, 0.22, 4), winMat);
    lTop.position.set(wx, 1.9, 0.8);
    lTop.rotation.y = Math.PI / 4;
    g.add(lTop);
  });

  // Gran Rosetón vitral sobre la puerta principal
  const roseBack = new THREE.Mesh(new THREE.CircleGeometry(0.32, 20), winMat);
  roseBack.position.set(0, 2.04, 0.8);
  g.add(roseBack);
  const roseRim = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.05, 8, 20), darkTrim);
  roseRim.position.set(0, 2.04, 0.81);
  g.add(roseRim);
  for (let i = 0; i < 6; i++) {
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.62, 0.04), darkTrim);
    spoke.position.set(0, 2.04, 0.82);
    spoke.rotation.z = (i / 6) * Math.PI;
    g.add(spoke);
  }

  // Torres laterales esbeltas con agujas góticas octogonales, pináculos y gárgolas
  [-1.22, 1.22].forEach((tx, idx) => {
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.52, 2.68, 8), stone);
    tower.position.set(tx, 1.62, 0.26);
    tower.castShadow = true;
    tower.receiveShadow = true;
    g.add(tower);

    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.46, 0.22, 8), darkTrim);
    collar.position.set(tx, 2.94, 0.26);
    g.add(collar);

    const spire = new THREE.Mesh(new THREE.ConeGeometry(0.54, 1.68, 8), roof);
    spire.position.set(tx, 3.84, 0.26);
    spire.castShadow = true;
    g.add(spire);

    // 4 mini pináculos alrededor de cada torre
    [0, 1, 2, 3].forEach((pi) => {
      const ang = (pi / 4) * Math.PI * 2 + Math.PI / 4;
      const mini = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.52, 5), darkTrim);
      mini.position.set(tx + Math.cos(ang) * 0.44, 3.24, 0.26 + Math.sin(ang) * 0.44);
      g.add(mini);
    });

    const tWinFrame = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.54, 0.06), darkTrim);
    tWinFrame.position.set(tx, 2.05, 0.65);
    g.add(tWinFrame);
    const tWin = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.46, 0.1), winMat);
    tWin.position.set(tx, 2.05, 0.68);
    g.add(tWin);

    const tRing = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.04, 6, 12), trim);
    tRing.rotation.x = Math.PI / 2;
    tRing.position.set(tx, 1.45, 0.26);
    g.add(tRing);

    // Gárgola / ménsula frontal
    const garg = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, 0.36), darkTrim);
    garg.position.set(tx, 2.86, 0.78);
    g.add(garg);

    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.72, 6), trim);
    pole.position.set(tx, 4.94, 0.26);
    g.add(pole);

    const poleBead = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), trim);
    poleBead.position.set(tx, 5.32, 0.26);
    g.add(poleBead);

    const flag = new THREE.Mesh(
      new THREE.PlaneGeometry(0.5, 0.25),
      new THREE.MeshStandardMaterial({
        color: esSolar ? 0xc22828 : 0x2255cc,
        emissive: esSolar ? 0x5c1111 : 0x13265e,
        emissiveIntensity: 0.22,
        side: THREE.DoubleSide,
      })
    );
    flag.position.set(tx + 0.26, 5.1, 0.26);
    flag.name = 'flag';
    flag.userData.phaseOffset = idx * 1.4;
    g.add(flag);
  });

  // Torreón central elevado + aguja catedralicia + cristal legendario orbital
  const crownBase = new THREE.Mesh(new THREE.BoxGeometry(1.16, 1.38, 1.12), stone);
  crownBase.position.y = 3.04;
  crownBase.castShadow = true;
  g.add(crownBase);

  const crownCornice = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.14, 1.24), darkTrim);
  crownCornice.position.y = 3.72;
  g.add(crownCornice);

  const centerRoof = new THREE.Mesh(new THREE.ConeGeometry(0.88, 1.92, 6), darkTrim);
  centerRoof.position.y = 4.64;
  centerRoof.castShadow = true;
  g.add(centerRoof);

  const orb = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.36, 0),
    new THREE.MeshStandardMaterial({
      color: esSolar ? 0xf5d473 : 0x9ad7f5,
      emissive: glowEmissive,
      emissiveIntensity: 0.88,
      roughness: 0.18,
      metalness: 0.45,
    })
  );
  orb.position.y = 5.88;
  orb.name = 'crystal_orb';
  g.add(orb);

  const orbRing = new THREE.Mesh(new THREE.TorusGeometry(0.58, 0.04, 8, 28), trim);
  orbRing.position.y = 5.88;
  orbRing.rotation.x = Math.PI / 2.6;
  orbRing.name = 'crystal_ring';
  g.add(orbRing);

  // Gran emblema Solar o Lunar sobre el torreón superior
  const crestGroup = new THREE.Group();
  crestGroup.position.set(0, 3.24, 0.64);
  crestGroup.name = 'castle_crest';
  if (esSolar) {
    const sunDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.08, 20), winMat);
    sunDisc.rotation.x = Math.PI / 2;
    crestGroup.add(sunDisc);
    const sunRing = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.045, 8, 24), trim);
    crestGroup.add(sunRing);
    for (let i = 0; i < 12; i++) {
      const ang = (i / 12) * Math.PI * 2;
      const rayLen = i % 2 === 0 ? 0.24 : 0.14;
      const ray = new THREE.Mesh(new THREE.ConeGeometry(0.05, rayLen, 4), trim);
      ray.position.set(Math.cos(ang) * (0.39 + rayLen * 0.35), Math.sin(ang) * (0.39 + rayLen * 0.35), 0);
      ray.rotation.z = ang - Math.PI / 2;
      crestGroup.add(ray);
    }
  } else {
    const crescent = new THREE.Mesh(
      new THREE.TorusGeometry(0.34, 0.095, 10, 24, Math.PI * 1.45),
      trim
    );
    crescent.rotation.z = -Math.PI * 0.35;
    crestGroup.add(crescent);
    const moonGlow = new THREE.Mesh(
      new THREE.TorusGeometry(0.34, 0.045, 8, 20, Math.PI * 1.42),
      winMat
    );
    moonGlow.position.z = 0.03;
    moonGlow.rotation.z = -Math.PI * 0.35;
    crestGroup.add(moonGlow);
    const moonStar = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), winMat);
    moonStar.position.set(0.16, 0.08, 0.06);
    crestGroup.add(moonStar);
  }
  g.add(crestGroup);

  // === LAS 4 JOYAS DEL TALISMÁN ENGASTADAS FÍSICAMENTE EN LA FACHADA DEL CASTILLO ===
  const defaultJewels: CastleJewelState[] = [
    { nombre: 'Aries', estado: 'vacia' },
    { nombre: 'Tauro', estado: 'vacia' },
    { nombre: 'Cáncer', estado: 'vacia' },
    { nombre: 'Leo', estado: 'vacia' },
  ];
  const listaJoyas = jewels && jewels.length === 4 ? jewels : defaultJewels;
  const xs = [-0.88, -0.34, 0.34, 0.88];
  const jewelBar = new THREE.Mesh(new THREE.BoxGeometry(2.34, 0.24, 0.16), darkTrim);
  jewelBar.position.set(0, 2.52, 0.86);
  g.add(jewelBar);

  listaJoyas.forEach((j, idx) => {
    const palJ = JEWEL_COLORS[j.nombre];
    const x = xs[idx];

    const bezel = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.035, 8, 12), trim);
    bezel.position.set(x, 2.52, 0.96);
    g.add(bezel);

    const isActiva = j.estado === 'activa';
    const isInactiva = j.estado === 'inactiva';
    const isRota = j.estado === 'rota';

    const gemMat = isActiva
      ? new THREE.MeshStandardMaterial({
          color: palJ.color,
          emissive: palJ.emissive,
          emissiveIntensity: 1.9,
          roughness: 0.12,
          metalness: 0.35,
        })
      : isInactiva
        ? new THREE.MeshStandardMaterial({
            color: palJ.color,
            emissive: palJ.emissive,
            emissiveIntensity: 0.55,
            roughness: 0.28,
            metalness: 0.3,
          })
        : isRota
          ? new THREE.MeshStandardMaterial({
              color: 0x334155,
              emissive: 0x0f172a,
              emissiveIntensity: 0.15,
              roughness: 0.82,
              metalness: 0.2,
            })
          : new THREE.MeshStandardMaterial({
              color: 0x1e293b,
              roughness: 0.9,
              metalness: 0.1,
            });

    const gem = new THREE.Mesh(
      new THREE.OctahedronGeometry(isActiva ? 0.14 : 0.105, 0),
      gemMat
    );
    gem.position.set(x, 2.52, isActiva ? 1.01 : 0.97);
    gem.scale.set(1, 1.18, 0.72);
    if (isActiva) {
      gem.name = 'castle_active_gem';
      const aura = new THREE.Mesh(
        new THREE.TorusGeometry(0.21, 0.022, 6, 18),
        new THREE.MeshBasicMaterial({ color: palJ.color, transparent: true, opacity: 0.85 })
      );
      aura.position.set(x, 2.52, 1.02);
      aura.name = 'castle_active_gem_ring';
      g.add(aura);
    }
    g.add(gem);
  });

  // === ELEMENTOS DEL REINO: murallas laterales, torreones, casitas, faroles y cipreses ===
  const cottageWallMat = new THREE.MeshStandardMaterial({
    color: esSolar ? 0xe7d6bd : 0xc5cfde,
    roughness: 0.88,
    metalness: 0.04,
  });
  const warmWinMat = new THREE.MeshStandardMaterial({
    color: glowColor,
    emissive: glowEmissive,
    emissiveIntensity: 1.35,
    roughness: 0.25,
  });
  const bannerMat = new THREE.MeshStandardMaterial({
    color: esSolar ? 0xd97706 : 0x2563eb,
    roughness: 0.65,
    side: THREE.DoubleSide,
  });
  const cypressMat = new THREE.MeshStandardMaterial({
    color: esSolar ? 0x2d5a3b : 0x1e3f4a,
    roughness: 0.9,
  });

  // Murallas de patio flanqueando el castillo y torreones esquineros
  [-1, 1].forEach((side) => {
    // Ala de muralla
    const curtain = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.95, 0.42), stone);
    curtain.position.set(side * 2.55, 0.48, -0.15);
    curtain.castShadow = true;
    curtain.receiveShadow = true;
    g.add(curtain);

    const curtainCap = new THREE.Mesh(new THREE.BoxGeometry(2.88, 0.12, 0.5), darkTrim);
    curtainCap.position.set(side * 2.55, 0.98, -0.15);
    g.add(curtainCap);

    // Almenas de la muralla
    [-0.9, -0.3, 0.3, 0.9].forEach((ox) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.2, 0.16), stone);
      m.position.set(side * 2.55 + ox, 1.12, 0.02);
      g.add(m);
    });

    // Torreón esquinero del reino
    const bastionX = side * 4.0;
    const bastion = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.54, 1.55, 8), stone);
    bastion.position.set(bastionX, 0.78, -0.15);
    bastion.castShadow = true;
    bastion.receiveShadow = true;
    g.add(bastion);

    const bastionRoof = new THREE.Mesh(new THREE.ConeGeometry(0.58, 1.0, 8), roof);
    bastionRoof.position.set(bastionX, 2.04, -0.15);
    bastionRoof.castShadow = true;
    g.add(bastionRoof);

    const bastionFinial = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), trim);
    bastionFinial.position.set(bastionX, 2.58, -0.15);
    g.add(bastionFinial);

    // Estandarte ondeando en el torreón
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.9, 6), darkTrim);
    pole.position.set(bastionX, 2.85, -0.15);
    g.add(pole);
    const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.52, 0.26), bannerMat);
    flag.position.set(bastionX + side * 0.26, 3.12, -0.15);
    flag.name = 'flag';
    flag.userData.phaseOffset = side * 1.1 + 0.5;
    g.add(flag);

    // Pequeñas casas del pueblo delante/al lado del castillo
    [
      { x: side * 2.15, z: 0.95, w: 0.78, h: 0.54, d: 0.62, rot: side * -0.18 },
      { x: side * 3.12, z: 0.72, w: 0.66, h: 0.48, d: 0.58, rot: side * 0.22 },
      { x: side * 5.05, z: -0.65, w: 0.72, h: 0.52, d: 0.6, rot: side * -0.35 },
    ].forEach((c, ci) => {
      const house = new THREE.Group();
      house.position.set(c.x, 0, c.z);
      house.rotation.y = c.rot;

      const walls = new THREE.Mesh(new THREE.BoxGeometry(c.w, c.h, c.d), cottageWallMat);
      walls.position.y = c.h * 0.5;
      walls.castShadow = true;
      walls.receiveShadow = true;
      house.add(walls);

      // Tejado a dos aguas / piramidal con chimenea
      const hRoof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(c.w, c.d) * 0.78, 0.48, 4), roof);
      hRoof.position.y = c.h + 0.22;
      hRoof.rotation.y = Math.PI / 4;
      hRoof.castShadow = true;
      house.add(hRoof);

      const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.34, 0.12), stone);
      chimney.position.set(c.w * 0.24, c.h + 0.32, -c.d * 0.12);
      house.add(chimney);

      // Ventanita luminosa y puerta
      const door = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.26, 0.04), darkTrim);
      door.position.set(0, 0.13, c.d * 0.5 + 0.01);
      house.add(door);

      const win = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.04), warmWinMat);
      win.position.set(side * -0.18, c.h * 0.62, c.d * 0.5 + 0.01);
      house.add(win);

      // Ciprés junto a la casa
      if (ci < 2) {
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.055, 0.24, 6), mats.darkWood);
        trunk.position.set(side * (c.w * 0.68), 0.12, 0.06);
        house.add(trunk);
        const foliage = new THREE.Mesh(new THREE.ConeGeometry(0.19, 0.92 + ci * 0.14, 7), cypressMat);
        foliage.position.set(side * (c.w * 0.68), 0.62, 0.06);
        foliage.castShadow = true;
        house.add(foliage);
      }

      g.add(house);
    });

    // Faroles de piedra frente al portón
    const lampPost = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 0.92, 6), darkTrim);
    lampPost.position.set(side * 1.12, 0.46, 1.52);
    g.add(lampPost);
    const lampGlow = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), warmWinMat);
    lampGlow.position.set(side * 1.12, 0.98, 1.52);
    g.add(lampGlow);
  });

  // Plaza empedrada frontal frente al portón del castillo
  const plaza = new THREE.Mesh(
    new THREE.BoxGeometry(2.8, 0.06, 1.45),
    stone
  );
  plaza.position.set(0, 0.03, 1.42);
  plaza.receiveShadow = true;
  g.add(plaza);

  return g;
}

/** Construye cada edificio del pueblo con detalles artesanales. */
export function buildVillageBuilding(
  edificio: NombreEdificio,
  esSolar: boolean,
  activo: boolean,
  usado: boolean,
  mats: SharedSceneMats
): THREE.Group {
  const g = new THREE.Group();
  const stone = esSolar ? mats.stoneSolar : mats.stoneLunar;
  const roof = esSolar ? mats.roofSolar : mats.roofLunar;
  const accent = esSolar ? mats.gold : mats.silver;

  addContactShadow(g, 1.0, mats.shadowDisc);

  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(0.88, 0.96, 0.18, 14),
    activo && !usado
      ? new THREE.MeshStandardMaterial({
          color: esSolar ? 0x996b33 : 0x3b5c92,
          roughness: 0.55,
          metalness: 0.3,
        })
      : new THREE.MeshStandardMaterial({ color: 0x353b4a, roughness: 0.86 })
  );
  base.position.y = 0.09;
  base.receiveShadow = true;
  g.add(base);

  if (edificio === 'Taller del Enano') {
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.78, 0.82), stone);
    body.position.y = 0.56;
    body.castShadow = true;
    g.add(body);

    const roofMesh = new THREE.Mesh(new THREE.ConeGeometry(0.88, 0.6, 4), roof);
    roofMesh.rotation.y = Math.PI / 4;
    roofMesh.position.y = 1.24;
    roofMesh.castShadow = true;
    g.add(roofMesh);

    const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.9, 0.28), stone);
    chimney.position.set(0.34, 1.2, -0.18);
    chimney.castShadow = true;
    g.add(chimney);

    // Campana de hierro sobre la fragua + humo ascendente
    const hood = new THREE.Mesh(new THREE.ConeGeometry(0.46, 0.34, 4), mats.darkSteel);
    hood.rotation.y = Math.PI / 4;
    hood.position.set(0, 0.88, 0.34);
    g.add(hood);

    const hearthFrame = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.42, 0.14), mats.darkSteel);
    hearthFrame.position.set(0, 0.42, 0.39);
    g.add(hearthFrame);

    const ember = new THREE.Mesh(
      new THREE.SphereGeometry(0.2, 10, 8),
      new THREE.MeshStandardMaterial({
        color: 0xffd166,
        emissive: 0xff5400,
        emissiveIntensity: activo && !usado ? 2.0 : 0.2,
      })
    );
    ember.position.set(0, 0.4, 0.44);
    g.add(ember);

    // Humo estilizado saliendo de la chimenea
    const smokeMat = new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      transparent: true,
      opacity: activo && !usado ? 0.55 : 0.2,
      roughness: 0.95,
    });
    [0, 1, 2].forEach((si) => {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(0.11 + si * 0.04, 7, 7), smokeMat);
      puff.position.set(0.34 + si * 0.06, 1.78 + si * 0.24, -0.18);
      g.add(puff);
    });

    // Yunque frente al taller
    const anvilBase = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.16, 0.16), mats.darkSteel);
    anvilBase.position.set(-0.36, 0.26, 0.56);
    g.add(anvilBase);
    const anvilTop = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.1, 0.14), mats.silver);
    anvilTop.position.set(-0.36, 0.37, 0.56);
    g.add(anvilTop);

    // Canal de magma fundido, fuelle y lingotes apilados
    const magmaMat = new THREE.MeshStandardMaterial({
      color: 0xffb347,
      emissive: 0xff4500,
      emissiveIntensity: activo && !usado ? 1.55 : 0.22,
      roughness: 0.25,
    });
    const trough = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.1, 0.16), mats.darkSteel);
    trough.position.set(0.32, 0.23, 0.54);
    g.add(trough);
    const magma = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.05, 0.11), magmaMat);
    magma.position.set(0.32, 0.27, 0.54);
    g.add(magma);

    const bellows = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.28, 6), mats.darkWood);
    bellows.rotation.z = Math.PI / 2;
    bellows.position.set(-0.56, 0.42, 0.12);
    g.add(bellows);

    const gear = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.045, 6, 8), accent);
    gear.position.set(0.55, 0.62, 0.08);
    gear.rotation.y = Math.PI / 2;
    g.add(gear);

    [0, 0.12].forEach((ix) => {
      const ingot = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.07, 0.18), accent);
      ingot.position.set(0.42 - ix, 0.21, 0.36);
      g.add(ingot);
    });
  } else if (edificio === 'Catedral') {
    const nave = new THREE.Mesh(new THREE.BoxGeometry(0.86, 1.12, 0.98), stone);
    nave.position.y = 0.72;
    nave.castShadow = true;
    g.add(nave);

    // Contrafuertes laterales + ventanales góticos iluminados
    const lancetMat = new THREE.MeshStandardMaterial({
      color: esSolar ? 0xffe994 : 0x99dcff,
      emissive: esSolar ? 0xffae24 : 0x3b82f6,
      emissiveIntensity: activo && !usado ? 1.35 : 0.15,
    });
    [-0.48, 0.48].forEach((bx) => {
      const butt = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.88, 0.52), stone);
      butt.position.set(bx, 0.58, 0.05);
      g.add(butt);

      const lancet = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.42, 0.14), lancetMat);
      lancet.position.set(bx < 0 ? -0.43 : 0.43, 0.76, -0.2);
      g.add(lancet);

      // Agujas gemelas frontales
      const miniTower = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.86, 6), stone);
      miniTower.position.set(bx * 0.72, 1.38, 0.34);
      g.add(miniTower);
      const miniSpire = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.44, 6), roof);
      miniSpire.position.set(bx * 0.72, 2.02, 0.34);
      g.add(miniSpire);
    });

    const bellTower = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.35, 1.56, 8), stone);
    bellTower.position.set(0, 1.32, -0.18);
    bellTower.castShadow = true;
    g.add(bellTower);

    // Campanario abierto con campana dorada
    const belfry = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.26, 8, 1, true), mats.darkSteel);
    belfry.position.set(0, 2.18, -0.18);
    g.add(belfry);
    const bell = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.2, 8), mats.gold);
    bell.position.set(0, 2.18, -0.18);
    g.add(bell);

    const spire = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.86, 8), accent);
    spire.position.set(0, 2.72, -0.18);
    spire.castShadow = true;
    g.add(spire);

    // Cruz/Estrella solar o lunar sobre el chapitel
    const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.46, 0.055), accent);
    crossV.position.set(0, 3.36, -0.18);
    g.add(crossV);
    const crossH = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.055, 0.055), accent);
    crossH.position.set(0, 3.42, -0.18);
    g.add(crossH);

    // Portal ojival luminoso y escalinata
    const portal = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.48, 0.08), lancetMat);
    portal.position.set(0, 0.44, 0.5);
    g.add(portal);
    const step = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.08, 0.24), stone);
    step.position.set(0, 0.2, 0.56);
    g.add(step);

    const rose = new THREE.Mesh(new THREE.CircleGeometry(0.25, 20), lancetMat);
    rose.position.set(0, 1.0, 0.5);
    g.add(rose);

    const roseRing = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.035, 6, 20), accent);
    roseRing.position.set(0, 1.0, 0.5);
    g.add(roseRing);
  } else {
    // Campo de entrenamiento con tienda a rayas, toldo, armero, farol, maniquí y diana
    const tent = new THREE.Mesh(new THREE.ConeGeometry(0.7, 1.04, 6), roof);
    tent.position.y = 0.68;
    tent.castShadow = true;
    g.add(tent);

    const awning = new THREE.Mesh(
      new THREE.BoxGeometry(0.78, 0.06, 0.36),
      new THREE.MeshStandardMaterial({ color: esSolar ? 0xf59e0b : 0x3b82f6, roughness: 0.6 })
    );
    awning.position.set(0, 0.72, 0.52);
    awning.rotation.x = 0.38;
    g.add(awning);

    const tentTrim = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.05, 6, 12), accent);
    tentTrim.rotation.x = Math.PI / 2;
    tentTrim.position.y = 0.2;
    g.add(tentTrim);

    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.65, 6), mats.darkWood);
    pole.position.set(0.46, 0.96, 0.16);
    g.add(pole);

    const flag = new THREE.Mesh(
      new THREE.PlaneGeometry(0.52, 0.3),
      new THREE.MeshStandardMaterial({
        color: activo && !usado ? (esSolar ? 0xf5a623 : 0x4fa6ff) : 0x5c6270,
        side: THREE.DoubleSide,
      })
    );
    flag.position.set(0.72, 1.6, 0.16);
    flag.name = 'flag';
    flag.userData.phaseOffset = 0.8;
    g.add(flag);

    // Empalizada de madera tras el campo de entrenamiento
    [-0.58, -0.34, -0.1, 0.14, 0.38, 0.6].forEach((px, idx) => {
      const stake = new THREE.Mesh(
        new THREE.CylinderGeometry(0.055, 0.07, 0.64 + (idx % 2) * 0.14, 6),
        mats.darkWood
      );
      stake.position.set(px, 0.4, -0.62);
      g.add(stake);
    });
    // Escudo colgado en el frente de la tienda
    const campShield = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.06, 8), accent);
    campShield.rotation.x = Math.PI / 2;
    campShield.position.set(0, 0.46, 0.44);
    g.add(campShield);

    // Armero lateral con espadas
    const rack = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.06, 0.12), mats.darkWood);
    rack.position.set(0.38, 0.44, 0.42);
    g.add(rack);
    [-0.1, 0, 0.1].forEach((sx) => {
      const sword = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.36, 0.02), mats.silver);
      sword.position.set(0.38 + sx, 0.34, 0.44);
      sword.rotation.z = sx * 0.6;
      g.add(sword);
    });

    // Farol cálido colgando del poste
    const lantern = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.085, 0),
      new THREE.MeshStandardMaterial({
        color: 0xffe484,
        emissive: activo && !usado ? 0xff9d2e : 0x334155,
        emissiveIntensity: activo && !usado ? 1.5 : 0.15,
      })
    );
    lantern.position.set(0.5, 1.24, 0.28);
    g.add(lantern);

    // Maniquí de entrenamiento
    const dummyPost = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.62, 6), mats.darkWood);
    dummyPost.position.set(0.06, 0.4, 0.62);
    g.add(dummyPost);
    const dummyArms = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.06, 0.06), mats.darkWood);
    dummyArms.position.set(0.06, 0.56, 0.62);
    g.add(dummyArms);
    const dummyHead = new THREE.Mesh(
      new THREE.SphereGeometry(0.09, 8, 8),
      new THREE.MeshStandardMaterial({ color: 0xc2955d, roughness: 0.85 })
    );
    dummyHead.position.set(0.06, 0.72, 0.62);
    g.add(dummyHead);

    // Diana de arquería
    const targetStand = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.56, 6), mats.darkWood);
    targetStand.position.set(-0.48, 0.34, 0.44);
    g.add(targetStand);
    const targetDisc = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.22, 0.06, 12),
      new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.7 })
    );
    targetDisc.rotation.x = Math.PI / 2;
    targetDisc.position.set(-0.48, 0.56, 0.46);
    g.add(targetDisc);
    const bullseye = new THREE.Mesh(
      new THREE.CylinderGeometry(0.09, 0.09, 0.075, 10),
      new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.5 })
    );
    bullseye.rotation.x = Math.PI / 2;
    bullseye.position.set(-0.48, 0.56, 0.465);
    g.add(bullseye);
  }

  if (!activo || usado) {
    g.scale.setScalar(0.88);
  }
  return g;
}

/** Construye una defensa en mesa (Muralla reforzada o Torre vigía) con base azul. */
export function buildDefenseMesh(
  id: IdCarta,
  esSolar: boolean,
  inutilizada: boolean,
  mats: SharedSceneMats
): THREE.Group {
  const g = new THREE.Group();
  const stone = esSolar ? mats.stoneSolar : mats.stoneLunar;
  const trim = new THREE.MeshStandardMaterial({
    color: CATEGORY_HEX[id] ?? 0x3b82f6,
    roughness: 0.36,
    metalness: 0.52,
    emissive: 0x0d2858,
    emissiveIntensity: inutilizada ? 0.04 : 0.2,
  });

  addContactShadow(g, 0.9, mats.shadowDisc);

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.88, 0.16, 14), trim);
  base.position.y = 0.08;
  g.add(base);

  if (id === 'muralla') {
    const wallH = inutilizada ? 0.46 : 1.04;
    const wall = new THREE.Mesh(new THREE.BoxGeometry(1.42, wallH, 0.58), stone);
    wall.position.y = wallH / 2 + 0.16;
    wall.castShadow = true;
    wall.receiveShadow = true;
    g.add(wall);

    // Refuerzos de acero laterales y viga horizontal remachada
    [-0.58, 0.58].forEach((rx) => {
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.16, wallH + 0.02, 0.64), mats.darkSteel);
      rib.position.set(rx, (wallH + 0.02) / 2 + 0.16, 0);
      g.add(rib);
      const capRib = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.08, 0.68), esSolar ? mats.gold : mats.silver);
      capRib.position.set(rx, wallH + 0.18, 0);
      g.add(capRib);
    });

    const ironBeam = new THREE.Mesh(new THREE.BoxGeometry(1.46, 0.08, 0.62), mats.darkSteel);
    ironBeam.position.y = inutilizada ? 0.36 : 0.68;
    g.add(ironBeam);

    if (!inutilizada) {
      [-0.48, 0, 0.48].forEach((mx) => {
        const merlon = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.26, 0.6), stone);
        merlon.position.set(mx, 1.33, 0);
        merlon.castShadow = true;
        g.add(merlon);
        const coping = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.06, 0.66), mats.darkSteel);
        coping.position.set(mx, 1.48, 0);
        g.add(coping);
      });
    }
  } else {
    // === TORRE IMPONENTE CON BASE ESCALONADA, CONTRAFUERTES, ALMENAS Y ESTANDARTES ===
    const towerH = inutilizada ? 0.85 : 2.32;
    const accentTrim = esSolar ? mats.gold : mats.silver;
    const bannerMat = new THREE.MeshStandardMaterial({
      color: esSolar ? 0xd97706 : 0x1d4ed8,
      emissive: esSolar ? 0x7c2d12 : 0x0f1f56,
      emissiveIntensity: 0.35,
      roughness: 0.65,
      side: THREE.DoubleSide,
    });

    // Zócalo octogonal ancho que da gran presencia
    const plinth = new THREE.Mesh(
      new THREE.CylinderGeometry(0.62, 0.72, 0.28, 8),
      mats.darkSteel
    );
    plinth.position.y = 0.14;
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    g.add(plinth);

    const tower = new THREE.Mesh(
      new THREE.CylinderGeometry(0.48, 0.58, towerH, 12),
      stone
    );
    tower.position.y = towerH / 2 + 0.24;
    tower.castShadow = true;
    tower.receiveShadow = true;
    g.add(tower);

    // Anillos de sillería decorativos
    const midBand = new THREE.Mesh(
      new THREE.TorusGeometry(0.54, 0.045, 6, 16),
      accentTrim
    );
    midBand.rotation.x = Math.PI / 2;
    midBand.position.y = inutilizada ? 0.62 : 1.38;
    g.add(midBand);

    // Contrafortes altos y escalonados alrededor de la torre
    [0, 1, 2, 3].forEach((bi) => {
      const ang = (bi / 4) * Math.PI * 2 + Math.PI / 4;
      const butt = new THREE.Mesh(
        new THREE.BoxGeometry(0.16, towerH * 0.62, 0.26),
        mats.darkSteel
      );
      butt.position.set(
        Math.cos(ang) * 0.52,
        0.24 + towerH * 0.31,
        Math.sin(ang) * 0.52
      );
      butt.rotation.y = -ang + Math.PI / 2;
      butt.castShadow = true;
      g.add(butt);

      const buttCap = new THREE.Mesh(
        new THREE.ConeGeometry(0.13, 0.28, 4),
        accentTrim
      );
      buttCap.position.set(
        Math.cos(ang) * 0.54,
        0.24 + towerH * 0.62 + 0.12,
        Math.sin(ang) * 0.54
      );
      buttCap.rotation.y = -ang + Math.PI / 4;
      g.add(buttCap);
    });

    if (!inutilizada) {
      // Ménsulas y parapeto saliente
      const corbel = new THREE.Mesh(
        new THREE.TorusGeometry(0.54, 0.075, 8, 16),
        mats.darkSteel
      );
      corbel.rotation.x = Math.PI / 2;
      corbel.position.y = 2.42;
      g.add(corbel);

      const collar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.66, 0.54, 0.24, 12),
        accentTrim
      );
      collar.position.y = 2.58;
      collar.castShadow = true;
      g.add(collar);

      // 8 almenas robustas del parapeto
      for (let i = 0; i < 8; i++) {
        const ang = (i / 8) * Math.PI * 2;
        const m = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.2, 0.17), stone);
        m.position.set(Math.cos(ang) * 0.6, 2.8, Math.sin(ang) * 0.6);
        m.rotation.y = -ang;
        m.castShadow = true;
        g.add(m);
      }

      // Cúpula cónica más alta y esbelta
      const cap = new THREE.Mesh(
        new THREE.ConeGeometry(0.68, 1.05, 12),
        esSolar ? mats.roofSolar : mats.roofLunar
      );
      cap.position.y = 3.22;
      cap.castShadow = true;
      g.add(cap);

      const capRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.66, 0.04, 6, 16),
        accentTrim
      );
      capRing.rotation.x = Math.PI / 2;
      capRing.position.y = 2.74;
      g.add(capRing);

      // Aguja superior con cristal rúnico brillante
      const finialPole = new THREE.Mesh(
        new THREE.CylinderGeometry(0.026, 0.042, 0.56, 8),
        accentTrim
      );
      finialPole.position.y = 3.92;
      g.add(finialPole);

      const finialOrb = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.13, 0),
        new THREE.MeshStandardMaterial({
          color: esSolar ? 0xffe58f : 0xbae6fd,
          emissive: esSolar ? 0xff9f1a : 0x38bdf8,
          emissiveIntensity: 1.5,
          metalness: 0.35,
          roughness: 0.15,
        })
      );
      finialOrb.position.y = 4.24;
      finialOrb.name = 'floating_gem';
      g.add(finialOrb);

      // Ventanales arqueados gemelos y estandartes laterales
      const winMat = new THREE.MeshStandardMaterial({
        color: esSolar ? 0xf5d473 : 0x89ccf0,
        emissive: esSolar ? 0xd97b18 : 0x2b62c4,
        emissiveIntensity: 0.95,
      });
      [1.05, 1.88].forEach((wy) => {
        const win = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.34, 0.12), winMat);
        win.position.set(0, wy, 0.51);
        g.add(win);
        const winArch = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.12, 8), winMat);
        winArch.rotation.x = Math.PI / 2;
        winArch.position.set(0, wy + 0.17, 0.51);
        g.add(winArch);
      });

      // Estandartes laterales que caen por el costado
      [-0.6, 0.6].forEach((bx) => {
        const bannerPole = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.36, 6), accentTrim);
        bannerPole.rotation.z = Math.PI / 2;
        bannerPole.position.set(bx * 0.94, 2.38, 0.2);
        g.add(bannerPole);
        const banner = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.72), bannerMat);
        banner.position.set(bx * 1.04, 2.0, 0.2);
        banner.name = 'cape';
        g.add(banner);
      });
    }
  }

  return g;
}

/** Construye una miniatura 3D estilizada (12–20 piezas) estilo Clash Royale para cada unidad. */
export function buildUnitPiece(
  unidad: UnidadEnMesa,
  esSolar: boolean,
  mats: SharedSceneMats
): THREE.Group {
  const g = new THREE.Group();
  const catColor = CATEGORY_HEX[unidad.id] ?? 0xe5b34c;
  const esHada =
    unidad.id === 'helia' ||
    unidad.id === 'brisol' ||
    unidad.id === 'nyra' ||
    unidad.id === 'lunet';

  addContactShadow(g, 0.72, mats.shadowDisc);

  // Pedestal escalonado con aro metálico de categoría
  const pedestal = new THREE.Mesh(
    new THREE.CylinderGeometry(0.58, 0.68, 0.16, 20),
    new THREE.MeshStandardMaterial({
      color: catColor,
      roughness: 0.3,
      metalness: 0.62,
      emissive: catColor,
      emissiveIntensity: 0.32,
    })
  );
  pedestal.position.y = 0.08;
  pedestal.castShadow = true;
  pedestal.receiveShadow = true;
  g.add(pedestal);

  const pedInner = new THREE.Mesh(
    new THREE.CylinderGeometry(0.5, 0.52, 0.05, 20),
    mats.darkSteel
  );
  pedInner.position.y = 0.165;
  g.add(pedInner);

  const skin = new THREE.MeshStandardMaterial({ color: 0xf4d2b4, roughness: 0.68 });
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x111827 });
  const glowEyeMat = new THREE.MeshStandardMaterial({
    color: esSolar ? 0xffe484 : 0x99e0ff,
    emissive: esSolar ? 0xffae24 : 0x3b82f6,
    emissiveIntensity: 1.5,
  });
  const teamMain = new THREE.MeshStandardMaterial({
    color: esSolar ? 0xd97706 : 0x2563eb,
    roughness: 0.45,
    metalness: 0.35,
  });
  const teamDark = new THREE.MeshStandardMaterial({
    color: esSolar ? 0x7c2d12 : 0x1e3a8a,
    roughness: 0.62,
    metalness: 0.18,
  });
  const accentMat = esSolar ? mats.gold : mats.silver;

  const fig = new THREE.Group();
  fig.position.y = 0.18;
  fig.name = 'unit_figure';

  if (esHada) {
    // === HADA CELESTIAL ALADA ===
    const dressColor = esSolar ? 0xf59e0b : 0x60a5fa;
    const dressGlow = esSolar ? 0xff6b00 : 0x3b82f6;
    const skirt = new THREE.Mesh(
      new THREE.ConeGeometry(0.32, 0.58, 12),
      new THREE.MeshStandardMaterial({
        color: dressColor,
        emissive: dressGlow,
        emissiveIntensity: 0.55,
        roughness: 0.25,
      })
    );
    skirt.position.y = 0.66;
    skirt.castShadow = true;
    fig.add(skirt);

    // Pétalos de la falda en dos capas + faja celestial
    const petalRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.24, 0.06, 6, 10),
      accentMat
    );
    petalRing.rotation.x = Math.PI / 2;
    petalRing.position.y = 0.86;
    fig.add(petalRing);

    const underSkirt = new THREE.Mesh(
      new THREE.ConeGeometry(0.39, 0.4, 12),
      new THREE.MeshStandardMaterial({
        color: esSolar ? 0xfef08a : 0xbfdbfe,
        emissive: dressGlow,
        emissiveIntensity: 0.32,
        roughness: 0.28,
        transparent: true,
        opacity: 0.78,
      })
    );
    underSkirt.position.y = 0.56;
    fig.add(underSkirt);

    // Pétalos colgantes de vestuario
    for (let pi = 0; pi < 5; pi++) {
      const pang = (pi / 5) * Math.PI * 2;
      const petal = new THREE.Mesh(
        new THREE.BoxGeometry(0.11, 0.26, 0.03),
        accentMat
      );
      petal.position.set(Math.cos(pang) * 0.22, 0.74, Math.sin(pang) * 0.22);
      petal.rotation.y = -pang + Math.PI / 2;
      petal.rotation.x = 0.35;
      fig.add(petal);
    }

    const torso = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.11, 0.28, 10),
      new THREE.MeshStandardMaterial({
        color: esSolar ? 0xfef3c7 : 0xe0f2fe,
        emissive: dressGlow,
        emissiveIntensity: 0.3,
        roughness: 0.3,
      })
    );
    torso.position.y = 0.98;
    fig.add(torso);

    // Cuello de pétalos y cinta trasera
    const collarRuff = new THREE.Mesh(
      new THREE.TorusGeometry(0.14, 0.032, 6, 12),
      new THREE.MeshStandardMaterial({
        color: esSolar ? 0xfff8dc : 0xe0f2fe,
        emissive: dressGlow,
        emissiveIntensity: 0.35,
      })
    );
    collarRuff.rotation.x = Math.PI / 2;
    collarRuff.position.y = 1.1;
    fig.add(collarRuff);

    const ribbonMat = new THREE.MeshStandardMaterial({
      color: esSolar ? 0xfbbf24 : 0x93c5fd,
      emissive: dressGlow,
      emissiveIntensity: 0.4,
      side: THREE.DoubleSide,
    });
    [-0.1, 0.1].forEach((rx) => {
      const ribbon = new THREE.Mesh(new THREE.PlaneGeometry(0.08, 0.56), ribbonMat);
      ribbon.position.set(rx, 0.62, -0.22);
      ribbon.rotation.x = 0.28;
      ribbon.rotation.z = rx < 0 ? 0.15 : -0.15;
      fig.add(ribbon);
    });

    // Cabeza con pelo luminoso, tiara y ojos expresivos
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 12), skin);
    head.position.y = 1.24;
    fig.add(head);

    const hair = new THREE.Mesh(
      new THREE.SphereGeometry(0.22, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.62),
      new THREE.MeshStandardMaterial({
        color: esSolar ? 0xfde047 : 0xc4b5fd,
        emissive: esSolar ? 0xb45309 : 0x5b21b6,
        emissiveIntensity: 0.35,
        roughness: 0.45,
      })
    );
    hair.position.set(0, 1.27, -0.02);
    fig.add(hair);

    const tiaraGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.055, 0), glowEyeMat);
    tiaraGem.position.set(0, 1.38, 0.18);
    fig.add(tiaraGem);

    // Halo astral sobre la coronilla
    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(0.22, 0.024, 6, 20),
      new THREE.MeshBasicMaterial({ color: esSolar ? 0xffe484 : 0xbae6fd })
    );
    halo.rotation.x = Math.PI / 2;
    halo.position.y = 1.54;
    fig.add(halo);

    [-0.065, 0.065].forEach((ex) => {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.026, 6, 6), eyeMat);
      eye.position.set(ex, 1.23, 0.175);
      fig.add(eye);
    });

    // Alas iridiscentes dobles (superiores e inferiores) para aleteo
    const wingMat = new THREE.MeshStandardMaterial({
      color: esSolar ? 0xfff5cc : 0xe0f7ff,
      emissive: esSolar ? 0xffbb33 : 0x60a5fa,
      emissiveIntensity: 1.05,
      transparent: true,
      opacity: 0.86,
      side: THREE.DoubleSide,
    });
    const wingL = new THREE.Group();
    wingL.position.set(-0.1, 1.04, -0.1);
    wingL.name = 'wing_l';
    const wLT = new THREE.Mesh(new THREE.CircleGeometry(0.32, 10), wingMat);
    wLT.scale.set(1.3, 0.78, 1);
    wLT.position.set(-0.32, 0.12, 0);
    wLT.rotation.z = 0.25;
    wingL.add(wLT);
    const wLB = new THREE.Mesh(new THREE.CircleGeometry(0.2, 8), wingMat);
    wLB.scale.set(1.1, 0.7, 1);
    wLB.position.set(-0.22, -0.14, 0);
    wLB.rotation.z = -0.35;
    wingL.add(wLB);
    fig.add(wingL);

    const wingR = new THREE.Group();
    wingR.position.set(0.1, 1.04, -0.1);
    wingR.name = 'wing_r';
    const wRT = new THREE.Mesh(new THREE.CircleGeometry(0.32, 10), wingMat);
    wRT.scale.set(1.3, 0.78, 1);
    wRT.position.set(0.32, 0.12, 0);
    wRT.rotation.z = -0.25;
    wingR.add(wRT);
    const wRB = new THREE.Mesh(new THREE.CircleGeometry(0.2, 8), wingMat);
    wRB.scale.set(1.1, 0.7, 1);
    wRB.position.set(0.22, -0.14, 0);
    wRB.rotation.z = 0.35;
    wingR.add(wRB);
    fig.add(wingR);

    // Varita estelar
    const wand = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.62, 6), accentMat);
    wand.position.set(0.28, 0.98, 0.16);
    wand.rotation.z = -0.45;
    fig.add(wand);
    const starTip = new THREE.Mesh(new THREE.OctahedronGeometry(0.095, 0), glowEyeMat);
    starTip.position.set(0.42, 1.24, 0.16);
    fig.add(starTip);
  } else if (unidad.id === 'campeon') {
    // === ORIÓN — CAMPEÓN LEGENDARIO ===
    // Piernas / grebas blindadas
    [-0.14, 0.14].forEach((lx) => {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.34, 8), mats.darkSteel);
      leg.position.set(lx, 0.17, 0);
      leg.castShadow = true;
      fig.add(leg);
      const boot = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.1, 0.24), accentMat);
      boot.position.set(lx, 0.05, 0.04);
      fig.add(boot);
    });

    // Capa heroica real más larga con cuello de piel
    const cape = new THREE.Mesh(
      new THREE.PlaneGeometry(0.84, 1.12),
      new THREE.MeshStandardMaterial({
        color: esSolar ? 0xb91c1c : 0x312e81,
        emissive: esSolar ? 0x450a0a : 0x1e1b4b,
        emissiveIntensity: 0.28,
        roughness: 0.62,
        side: THREE.DoubleSide,
      })
    );
    cape.position.set(0, 0.62, -0.3);
    cape.rotation.x = 0.22;
    cape.name = 'cape';
    fig.add(cape);

    const furMantle = new THREE.Mesh(
      new THREE.TorusGeometry(0.32, 0.095, 8, 16),
      new THREE.MeshStandardMaterial({ color: esSolar ? 0xfef3c7 : 0xe2e8f0, roughness: 0.9 })
    );
    furMantle.rotation.x = Math.PI / 2;
    furMantle.position.y = 0.96;
    fig.add(furMantle);

    // Coraza, banda diagonal (tahali), cinturón y escarcelas blindadas
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.23, 0.68, 10), accentMat);
    torso.position.y = 0.66;
    torso.castShadow = true;
    fig.add(torso);

    const chestPlate = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.38, 0.36), teamDark);
    chestPlate.position.set(0, 0.72, 0.06);
    fig.add(chestPlate);

    const sash = new THREE.Mesh(
      new THREE.BoxGeometry(0.11, 0.62, 0.42),
      new THREE.MeshStandardMaterial({ color: esSolar ? 0xdc2626 : 0x6366f1, roughness: 0.55 })
    );
    sash.position.set(0, 0.68, 0.05);
    sash.rotation.z = 0.65;
    fig.add(sash);

    const chestStar = new THREE.Mesh(new THREE.OctahedronGeometry(0.095, 0), glowEyeMat);
    chestStar.position.set(0, 0.72, 0.27);
    fig.add(chestStar);

    const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.11, 10), mats.darkWood);
    belt.position.y = 0.38;
    fig.add(belt);
    const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 0.08), accentMat);
    buckle.position.set(0, 0.38, 0.25);
    fig.add(buckle);

    // Faldón de guerra (escarcelas)
    [-0.18, 0, 0.18].forEach((tx) => {
      const tasset = new THREE.Mesh(
        new THREE.BoxGeometry(0.14, 0.24, 0.08),
        tx === 0 ? teamMain : accentMat
      );
      tasset.position.set(tx, 0.26, 0.21);
      tasset.rotation.x = -0.18;
      fig.add(tasset);
    });

    // Hombreras reales (pauldrons) con reborde
    [-0.36, 0.36].forEach((px) => {
      const pauldron = new THREE.Mesh(new THREE.SphereGeometry(0.19, 10, 8), accentMat);
      pauldron.position.set(px, 0.88, 0);
      pauldron.scale.set(1.12, 0.88, 1);
      pauldron.castShadow = true;
      fig.add(pauldron);
      const pTrim = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.025, 6, 12), teamDark);
      pTrim.position.set(px, 0.84, 0);
      pTrim.rotation.x = Math.PI / 2;
      fig.add(pTrim);
    });

    // Yelmo con visor brillante y cresta alada roja
    const helm = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 12), accentMat);
    helm.position.y = 1.2;
    helm.castShadow = true;
    fig.add(helm);

    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.08, 0.12), glowEyeMat);
    visor.position.set(0, 1.19, 0.2);
    fig.add(visor);

    const crest = new THREE.Mesh(
      new THREE.ConeGeometry(0.12, 0.44, 5),
      new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0x991b1b, emissiveIntensity: 0.4 })
    );
    crest.position.set(0, 1.5, -0.04);
    crest.rotation.x = -0.25;
    fig.add(crest);

    // Aletas laterales doradas en el casco
    [-0.24, 0.24].forEach((wx) => {
      const helmWing = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.22, 0.22), new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xb45309, emissiveIntensity: 0.35 }));
      helmWing.position.set(wx, 1.28, -0.02);
      helmWing.rotation.z = wx < 0 ? 0.5 : -0.5;
      fig.add(helmWing);
    });

    // Brazo + Espadón legendario articulado (para animación de tajo Persona 3)
    const weaponPivot = new THREE.Group();
    weaponPivot.position.set(0.38, 0.78, 0.06);
    weaponPivot.name = 'weapon_pivot';

    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.34, 8), mats.darkSteel);
    arm.position.set(0, -0.08, 0.1);
    arm.rotation.x = 0.7;
    weaponPivot.add(arm);

    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.32, 6), mats.darkWood);
    grip.position.set(0.06, 0.06, 0.22);
    weaponPivot.add(grip);

    const crossguard = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.07, 0.09), accentMat);
    crossguard.position.set(0.06, 0.22, 0.22);
    weaponPivot.add(crossguard);

    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.11, 1.15, 0.045), mats.silver);
    blade.position.set(0.06, 0.82, 0.22);
    blade.castShadow = true;
    weaponPivot.add(blade);

    const edgeGlow = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 1.05, 0.018),
      new THREE.MeshBasicMaterial({ color: esSolar ? 0xffd166 : 0x7dd3fc, transparent: true, opacity: 0.72 })
    );
    edgeGlow.position.set(0.06, 0.82, 0.22);
    weaponPivot.add(edgeGlow);

    weaponPivot.rotation.z = -0.22;
    weaponPivot.rotation.x = -0.15;
    fig.add(weaponPivot);
  } else if (unidad.id === 'guardian') {
    // === GUARDIÁN DEL ESCUDO ===
    [-0.13, 0.13].forEach((lx) => {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.1, 0.3, 8), mats.darkSteel);
      leg.position.set(lx, 0.15, 0);
      fig.add(leg);
    });

    // Capa corta de centinela a la espalda y faldón acorazado
    const backCloak = new THREE.Mesh(
      new THREE.PlaneGeometry(0.58, 0.78),
      new THREE.MeshStandardMaterial({
        color: esSolar ? 0x166534 : 0x1e3a8a,
        roughness: 0.75,
        side: THREE.DoubleSide,
      })
    );
    backCloak.position.set(0, 0.56, -0.27);
    backCloak.rotation.x = 0.16;
    backCloak.name = 'cape';
    fig.add(backCloak);

    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.26, 0.62, 10), teamMain);
    torso.position.y = 0.58;
    torso.castShadow = true;
    fig.add(torso);

    const tabard = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.44, 0.34), accentMat);
    tabard.position.set(0, 0.48, 0.02);
    fig.add(tabard);

    const faulds = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.34, 0.22, 10), mats.darkSteel);
    faulds.position.y = 0.32;
    fig.add(faulds);

    const gorget = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.055, 6, 12), mats.silver);
    gorget.rotation.x = Math.PI / 2;
    gorget.position.y = 0.9;
    fig.add(gorget);

    [-0.31, 0.31].forEach((px) => {
      const sh = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), mats.silver);
      sh.position.set(px, 0.8, 0);
      fig.add(sh);
      const shTrim = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.022, 6, 12), accentMat);
      shTrim.rotation.x = Math.PI / 2;
      shTrim.position.set(px, 0.76, 0);
      fig.add(shTrim);
    });

    // Cabeza articulada (head_group) para que el Guardián vigile a los lados en reposo
    const headGroup = new THREE.Group();
    headGroup.position.y = 0.94;
    headGroup.name = 'head_group';

    const helm = new THREE.Mesh(new THREE.SphereGeometry(0.21, 12, 10), mats.silver);
    helm.position.y = 0.14;
    helm.castShadow = true;
    headGroup.add(helm);

    const prestando = Boolean(unidad.prestandoEscudoUid);
    const visor = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.07, 0.1),
      unidad.cubriendoUid || prestando ? glowEyeMat : eyeMat
    );
    visor.position.set(0, 0.13, 0.18);
    headGroup.add(visor);

    const plume = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.22, 0.34),
      new THREE.MeshStandardMaterial({
        color: unidad.cubriendoUid ? 0x3b82f6 : prestando ? 0x06b6d4 : 0x22c55e,
        roughness: 0.6,
      })
    );
    plume.position.set(0, 0.38, -0.02);
    headGroup.add(plume);

    fig.add(headGroup);

    // Gran escudo torre con emblema (se proyecta al aliado cuando presta el escudo)
    if (!prestando) {
      const shieldMat = new THREE.MeshStandardMaterial({
        color: unidad.cubriendoUid ? 0x60a5fa : 0x16a34a,
        emissive: unidad.cubriendoUid ? 0x2563eb : 0x14532d,
        emissiveIntensity: unidad.cubriendoUid ? 0.95 : 0.28,
        roughness: 0.28,
        metalness: 0.72,
      });
      const shield = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.76, 0.11), shieldMat);
      shield.position.set(-0.08, 0.58, 0.34);
      shield.castShadow = true;
      fig.add(shield);

      const shieldRim = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.08, 0.13), accentMat);
      shieldRim.position.set(-0.08, 0.94, 0.34);
      fig.add(shieldRim);
      const shieldEmblem = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), accentMat);
      shieldEmblem.position.set(-0.08, 0.62, 0.41);
      fig.add(shieldEmblem);
    } else {
      // Silueta translúcida donde debería ir su escudo (indica que está indefenso pero puede atacar)
      const ghostShield = new THREE.Mesh(
        new THREE.BoxGeometry(0.52, 0.7, 0.06),
        new THREE.MeshBasicMaterial({
          color: 0x67e8f9,
          transparent: true,
          opacity: 0.16,
          wireframe: true,
        })
      );
      ghostShield.position.set(-0.08, 0.58, 0.34);
      fig.add(ghostShield);
    }

    // Alabarda articulada
    const weaponPivot = new THREE.Group();
    weaponPivot.position.set(0.36, 0.66, 0.05);
    weaponPivot.name = 'weapon_pivot';
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.28, 6), mats.darkWood);
    shaft.position.y = 0.2;
    weaponPivot.add(shaft);
    const axe = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.3, 0.05), mats.silver);
    axe.position.set(0.12, 0.72, 0);
    weaponPivot.add(axe);
    fig.add(weaponPivot);
  } else if (unidad.id === 'lancero') {
    // === ARQUERO / ARQUEROS GEMELOS ===
    const offsets = unidad.arquerosGemelos ? [-0.26, 0.26] : [0];
    if (unidad.arquerosGemelos) {
      const twinRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.52, 0.035, 8, 24),
        new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.85 })
      );
      twinRing.rotation.x = Math.PI / 2;
      twinRing.position.y = 0.05;
      fig.add(twinRing);
    }

    offsets.forEach((ox) => {
      const sub = new THREE.Group();
      sub.position.x = ox;
      if (unidad.arquerosGemelos) sub.scale.setScalar(0.86);

      // Botas y capa esmeralda
      [-0.08, 0.08].forEach((lx) => {
        const boot = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.24, 6), mats.darkWood);
        boot.position.set(lx, 0.12, 0);
        sub.add(boot);
      });

      const cloakMat = new THREE.MeshStandardMaterial({ color: esSolar ? 0x15803d : 0x0f766e, roughness: 0.65 });
      const tunic = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.21, 0.56, 8), teamDark);
      tunic.position.y = 0.48;
      sub.add(tunic);

      const body = new THREE.Mesh(new THREE.ConeGeometry(0.27, 0.66, 8), cloakMat);
      body.position.y = 0.48;
      body.castShadow = true;
      sub.add(body);

      const capelet = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.055, 6, 12), cloakMat);
      capelet.rotation.x = Math.PI / 2;
      capelet.position.y = 0.74;
      sub.add(capelet);
      const clasp = new THREE.Mesh(new THREE.OctahedronGeometry(0.045, 0), accentMat);
      clasp.position.set(0, 0.74, 0.2);
      sub.add(clasp);

      const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.2, 0.085, 8), mats.darkWood);
      belt.position.y = 0.42;
      sub.add(belt);
      const pouch = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.08), mats.darkWood);
      pouch.position.set(-0.16, 0.4, 0.1);
      sub.add(pouch);

      // Carcaj con flechas emplumadas a la espalda
      const quiver = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.065, 0.42, 8), mats.darkWood);
      quiver.position.set(-0.1, 0.72, -0.18);
      quiver.rotation.z = 0.35;
      sub.add(quiver);
      [-0.03, 0.03].forEach((fx) => {
        const fletch = new THREE.Mesh(
          new THREE.ConeGeometry(0.03, 0.12, 4),
          new THREE.MeshBasicMaterial({ color: 0xfef08a })
        );
        fletch.position.set(-0.17 + fx, 0.96, -0.18);
        sub.add(fletch);
      });

      // Cabeza y capucha puntiaguda de guardabosques con pluma dorada
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), skin);
      head.position.y = 0.92;
      sub.add(head);

      const hood = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.36, 8), cloakMat);
      hood.position.set(0, 1.07, -0.05);
      hood.rotation.x = -0.3;
      sub.add(hood);
      const feather = new THREE.Mesh(
        new THREE.ConeGeometry(0.035, 0.22, 4),
        new THREE.MeshBasicMaterial({ color: esSolar ? 0xfacc15 : 0x7dd3fc })
      );
      feather.position.set(0.14, 1.15, -0.04);
      feather.rotation.z = -0.5;
      sub.add(feather);

      [-0.05, 0.05].forEach((ex) => {
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.02, 6, 6), eyeMat);
        eye.position.set(ex, 0.91, 0.145);
        sub.add(eye);
      });

      // Arco recurvado + cuerda tensada + flecha lista
      const bowPivot = new THREE.Group();
      bowPivot.position.set(0.2, 0.62, 0.18);
      bowPivot.name = 'weapon_pivot';

      const bow = new THREE.Mesh(
        new THREE.TorusGeometry(0.29, 0.032, 6, 16, Math.PI),
        mats.darkWood
      );
      bow.rotation.z = -Math.PI / 2;
      bowPivot.add(bow);

      const string = new THREE.Mesh(
        new THREE.CylinderGeometry(0.008, 0.008, 0.58, 4),
        new THREE.MeshBasicMaterial({ color: 0xfef9c3 })
      );
      string.position.x = -0.02;
      string.name = 'bow_string';
      bowPivot.add(string);

      const arrow = new THREE.Mesh(
        new THREE.CylinderGeometry(0.016, 0.016, 0.6, 5),
        new THREE.MeshStandardMaterial({ color: 0xfde047, emissive: 0x854d0e, emissiveIntensity: 0.45 })
      );
      arrow.rotation.x = Math.PI / 2;
      arrow.position.set(0.08, 0, 0.16);
      arrow.name = 'bow_arrow';
      bowPivot.add(arrow);

      sub.add(bowPivot);
      fig.add(sub);
    });

    // Flecha cosmética reutilizable para la animación cómica de disparo al cielo
    const skyArrow = new THREE.Mesh(
      new THREE.CylinderGeometry(0.018, 0.018, 0.72, 5),
      new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xf59e0b, emissiveIntensity: 0.8 })
    );
    skyArrow.visible = false;
    skyArrow.name = 'idle_sky_arrow';
    g.add(skyArrow);
  } else if (unidad.id === 'orin') {
    // === ENANO HERRERO CON MARTILLO RÚNICO ===
    [-0.14, 0.14].forEach((lx) => {
      const boot = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.22, 8), mats.darkWood);
      boot.position.set(lx, 0.11, 0);
      fig.add(boot);
    });

    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.3, 0.54, 10), teamMain);
    body.position.y = 0.42;
    body.castShadow = true;
    fig.add(body);

    // Mandil de herrero de cuero con ribetes y capa corta de piel
    const apron = new THREE.Mesh(
      new THREE.BoxGeometry(0.34, 0.42, 0.08),
      new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.85 })
    );
    apron.position.set(0, 0.32, 0.28);
    fig.add(apron);

    const dwarfMantle = new THREE.Mesh(
      new THREE.TorusGeometry(0.28, 0.085, 8, 12),
      new THREE.MeshStandardMaterial({ color: 0x78716c, roughness: 0.92 })
    );
    dwarfMantle.rotation.x = Math.PI / 2;
    dwarfMantle.position.y = 0.68;
    fig.add(dwarfMantle);

    const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.14, 0.12), accentMat);
    buckle.position.set(0, 0.3, 0.31);
    fig.add(buckle);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.21, 12, 10), skin);
    head.position.y = 0.82;
    fig.add(head);

    // Gran barba trenzada con anillo metálico
    const beardMat = new THREE.MeshStandardMaterial({
      color: esSolar ? 0xb45309 : 0xcbd5e1,
      roughness: 0.8,
    });
    const beard = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.46, 8), beardMat);
    beard.rotation.x = Math.PI;
    beard.position.set(0, 0.6, 0.18);
    fig.add(beard);
    const beardRing = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.02, 6, 10), accentMat);
    beardRing.rotation.x = Math.PI / 2;
    beardRing.position.set(0, 0.5, 0.22);
    fig.add(beardRing);

    // Casco con cuernos
    const helm = new THREE.Mesh(
      new THREE.SphereGeometry(0.23, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.58),
      mats.darkSteel
    );
    helm.position.y = 0.86;
    fig.add(helm);

    [-0.22, 0.22].forEach((hx) => {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.26, 6), mats.silver);
      horn.position.set(hx, 1.0, 0.02);
      horn.rotation.z = hx < 0 ? 0.72 : -0.72;
      fig.add(horn);
    });

    // Martillo rúnico gigante articulado
    const weaponPivot = new THREE.Group();
    weaponPivot.position.set(0.36, 0.56, 0.1);
    weaponPivot.name = 'weapon_pivot';

    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.94, 8), mats.darkWood);
    handle.position.y = 0.22;
    weaponPivot.add(handle);

    const hammerHead = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.26, 0.26), mats.darkSteel);
    hammerHead.position.set(0, 0.64, 0);
    hammerHead.castShadow = true;
    weaponPivot.add(hammerHead);

    [-0.23, 0.23].forEach((rx) => {
      const rune = new THREE.Mesh(
        new THREE.BoxGeometry(0.04, 0.18, 0.18),
        new THREE.MeshStandardMaterial({
          color: esSolar ? 0xffb347 : 0x7dd3fc,
          emissive: esSolar ? 0xff5e00 : 0x2563eb,
          emissiveIntensity: 1.5,
        })
      );
      rune.position.set(rx, 0.64, 0);
      weaponPivot.add(rune);
    });

    weaponPivot.rotation.z = -0.35;
    fig.add(weaponPivot);
  } else {
    // === RESUCITADORA (AURELIA / SELENA) ===
    const robe = new THREE.Mesh(
      new THREE.ConeGeometry(0.34, 0.98, 12),
      new THREE.MeshStandardMaterial({
        color: 0x6b21a8,
        emissive: 0x3b0764,
        emissiveIntensity: 0.25,
        roughness: 0.54,
      })
    );
    robe.position.y = 0.5;
    robe.castShadow = true;
    fig.add(robe);

    // Estola ceremonial frontal y capa astral
    const stole = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.72, 0.04),
      new THREE.MeshStandardMaterial({
        color: esSolar ? 0xfde68a : 0xc4b5fd,
        emissive: esSolar ? 0xb45309 : 0x5b21b6,
        emissiveIntensity: 0.3,
      })
    );
    stole.position.set(0, 0.5, 0.24);
    stole.rotation.x = -0.2;
    fig.add(stole);

    const sash = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.18, 10), accentMat);
    sash.position.y = 0.62;
    fig.add(sash);

    const mantle = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.065, 8, 16), teamMain);
    mantle.rotation.x = Math.PI / 2;
    mantle.position.y = 0.94;
    fig.add(mantle);

    const backCape = new THREE.Mesh(
      new THREE.PlaneGeometry(0.62, 0.88),
      new THREE.MeshStandardMaterial({ color: 0x4c1d95, roughness: 0.6, side: THREE.DoubleSide })
    );
    backCape.position.set(0, 0.56, -0.22);
    backCape.rotation.x = 0.2;
    backCape.name = 'cape';
    fig.add(backCape);

    const pendant = new THREE.Mesh(new THREE.OctahedronGeometry(0.06, 0), glowEyeMat);
    pendant.position.set(0, 0.86, 0.22);
    fig.add(pendant);

    // Alas iridiscentes dobles de hada celestial (Aurelia solar / Selena lunar) para volar y aletear
    const resuWingMat = new THREE.MeshStandardMaterial({
      color: esSolar ? 0xfef3c7 : 0xe9d5ff,
      emissive: esSolar ? 0x10b981 : 0x8b5cf6,
      emissiveIntensity: 1.12,
      transparent: true,
      opacity: 0.84,
      side: THREE.DoubleSide,
    });
    const resuWingL = new THREE.Group();
    resuWingL.position.set(-0.12, 0.96, -0.14);
    resuWingL.name = 'wing_l';
    const rwLT = new THREE.Mesh(new THREE.CircleGeometry(0.38, 12), resuWingMat);
    rwLT.scale.set(1.42, 0.78, 1);
    rwLT.position.set(-0.38, 0.16, 0);
    rwLT.rotation.z = 0.28;
    resuWingL.add(rwLT);
    const rwLB = new THREE.Mesh(new THREE.CircleGeometry(0.24, 10), resuWingMat);
    rwLB.scale.set(1.22, 0.72, 1);
    rwLB.position.set(-0.26, -0.16, 0);
    rwLB.rotation.z = -0.34;
    resuWingL.add(rwLB);
    fig.add(resuWingL);

    const resuWingR = new THREE.Group();
    resuWingR.position.set(0.12, 0.96, -0.14);
    resuWingR.name = 'wing_r';
    const rwRT = new THREE.Mesh(new THREE.CircleGeometry(0.38, 12), resuWingMat);
    rwRT.scale.set(1.42, 0.78, 1);
    rwRT.position.set(0.38, 0.16, 0);
    rwRT.rotation.z = -0.28;
    resuWingR.add(rwRT);
    const rwRB = new THREE.Mesh(new THREE.CircleGeometry(0.24, 10), resuWingMat);
    rwRB.scale.set(1.22, 0.72, 1);
    rwRB.position.set(0.26, -0.16, 0);
    rwRB.rotation.z = 0.34;
    resuWingR.add(rwRB);
    fig.add(resuWingR);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 14, 12), skin);
    head.position.y = 1.14;
    fig.add(head);

    const veil = new THREE.Mesh(
      new THREE.ConeGeometry(0.25, 0.44, 10),
      new THREE.MeshStandardMaterial({ color: 0x581c87, roughness: 0.55 })
    );
    veil.position.set(0, 1.24, -0.05);
    veil.rotation.x = -0.22;
    fig.add(veil);

    const crown = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.025, 6, 16), accentMat);
    crown.rotation.x = Math.PI / 2.2;
    crown.position.y = 1.3;
    fig.add(crown);

    [-0.055, 0.055].forEach((ex) => {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 6), glowEyeMat);
      eye.position.set(ex, 1.13, 0.16);
      fig.add(eye);
    });

    // Báculo lunar con gema esmeralda levitante
    const weaponPivot = new THREE.Group();
    weaponPivot.position.set(0.32, 0.62, 0.12);
    weaponPivot.name = 'weapon_pivot';

    const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 1.34, 8), accentMat);
    staff.position.y = 0.1;
    weaponPivot.add(staff);

    const crescent = new THREE.Mesh(
      new THREE.TorusGeometry(0.17, 0.03, 6, 16, Math.PI * 1.45),
      accentMat
    );
    crescent.position.y = 0.84;
    crescent.rotation.z = -0.6;
    weaponPivot.add(crescent);

    const gem = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.13, 0),
      new THREE.MeshStandardMaterial({
        color: 0x6ee7b7,
        emissive: 0x10b981,
        emissiveIntensity: 1.4,
      })
    );
    gem.position.y = 0.86;
    gem.name = 'floating_gem';
    weaponPivot.add(gem);

    fig.add(weaponPivot);
  }

  // === ACENTOS CÓSMICOS (anillo orbital astral y runas sobre pedestal) ===
  const cosmicColor = esSolar ? 0xffd166 : 0x7dd3fc;
  const cosmicHalo = new THREE.Mesh(
    new THREE.TorusGeometry(0.46, 0.022, 6, 28),
    new THREE.MeshBasicMaterial({
      color: cosmicColor,
      transparent: true,
      opacity: unidad.id === 'campeon' ? 0.9 : 0.48,
    })
  );
  cosmicHalo.name = 'cosmic_ring';
  if (unidad.id === 'campeon') {
    cosmicHalo.position.set(0, 1.02, -0.18);
    cosmicHalo.scale.setScalar(1.18);
    fig.add(cosmicHalo);
  } else if (!esHada) {
    cosmicHalo.rotation.x = Math.PI / 2;
    cosmicHalo.position.set(0, 0.22, 0);
    cosmicHalo.scale.setScalar(1.15);
    g.add(cosmicHalo);
  }

  // Estrellas orbitales sutiles para dar presencia celestial
  const starDotMat = new THREE.MeshBasicMaterial({
    color: esSolar ? 0xfff3b0 : 0xdbeafe,
  });
  const numStars = unidad.id === 'campeon' ? 4 : 2;
  for (let si = 0; si < numStars; si++) {
    const ang = (si / numStars) * Math.PI * 2;
    const starDot = new THREE.Mesh(new THREE.OctahedronGeometry(0.052, 0), starDotMat);
    starDot.position.set(Math.cos(ang) * 0.62, 0.62 + (si % 2) * 0.42, Math.sin(ang) * 0.62);
    starDot.name = 'cosmic_star';
    starDot.userData.starAngle = ang;
    g.add(starDot);
  }

  g.add(fig);
  return g;
}

/**
 * Construye el modelo 3D majestuoso del Legendario celestial descansando tras su castillo:
 * - Kopos (Solar): lobo/perro celestial blanco con melena solar dorada y aureola de sol.
 * - Neevas (Lunar): lobo/perro celestial blanco con crin plateada/azul y creciente lunar.
 */
export function buildLegendaryGuardian(esSolar: boolean, mats: SharedSceneMats): THREE.Group {
  const g = new THREE.Group();
  const whiteFur = new THREE.MeshStandardMaterial({
    color: 0xebeef5,
    roughness: 0.54,
    metalness: 0.08,
    emissive: esSolar ? 0x3b2207 : 0x0c1d38,
    emissiveIntensity: 0.09,
  });
  const maneMat = new THREE.MeshStandardMaterial({
    color: esSolar ? 0xe5b13e : 0x7cb0eb,
    emissive: esSolar ? 0xb85b00 : 0x1d4db3,
    emissiveIntensity: 0.38,
    roughness: 0.36,
    metalness: 0.42,
  });
  const trim = esSolar ? mats.gold : mats.silver;
  const eyeGlow = new THREE.MeshBasicMaterial({
    color: esSolar ? 0xf5d473 : 0x9ad7f5,
  });

  // Sombra de contacto ajustada y elevada con polygonOffset para evitar Z-fighting con el altar
  addContactShadow(g, 1.84, mats.shadowDisc);

  // Cojín astral suave integrado dentro del altar griego (base en y=0.02, sin intersecar el mármol)
  const cushion = new THREE.Mesh(
    new THREE.CylinderGeometry(1.72, 1.88, 0.24, 20),
    new THREE.MeshStandardMaterial({
      color: esSolar ? 0x632818 : 0x19254c,
      roughness: 0.78,
      metalness: 0.1,
    })
  );
  cushion.position.y = 0.14;
  cushion.receiveShadow = true;
  g.add(cushion);

  const daisRing = new THREE.Mesh(new THREE.TorusGeometry(1.76, 0.06, 8, 36), trim);
  daisRing.rotation.x = Math.PI / 2;
  daisRing.position.y = 0.26;
  g.add(daisRing);

  // 4 borlas ornamentales en el perímetro del cojín
  [0, 1, 2, 3].forEach((ti) => {
    const ang = (ti / 4) * Math.PI * 2 + Math.PI / 4;
    const tassel = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.22, 6), trim);
    tassel.rotation.x = Math.PI;
    tassel.position.set(Math.cos(ang) * 1.82, 0.16, Math.sin(ang) * 1.82);
    g.add(tassel);
  });

  // Cuerpo del lobo/perro celestial DURMIENDO plácidamente sobre el altar griego
  const bodyRoot = new THREE.Group();
  bodyRoot.position.y = 0.26;
  bodyRoot.name = 'legendary_body';

  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.7, 1.38, 8, 16), whiteFur);
  torso.rotation.x = Math.PI / 2;
  torso.position.set(0, 0.52, -0.1);
  torso.scale.set(1.06, 0.9, 1.0);
  torso.castShadow = true;
  bodyRoot.add(torso);

  // Placas ornamentales de hombro y collar celestial con gema frontal
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.07, 8, 22), trim);
  collar.rotation.x = Math.PI / 2 + 0.35;
  collar.position.set(0, 0.64, 0.72);
  bodyRoot.add(collar);

  const collarGem = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.14, 0),
    new THREE.MeshStandardMaterial({
      color: esSolar ? 0xffcb47 : 0x7dd3fc,
      emissive: esSolar ? 0xd97706 : 0x2563eb,
      emissiveIntensity: 0.75,
      roughness: 0.18,
    })
  );
  collarGem.position.set(0, 0.48, 1.18);
  bodyRoot.add(collarGem);

  // Melena / collar celestial esponjoso en capas
  const mane = new THREE.Mesh(new THREE.SphereGeometry(0.86, 16, 12), maneMat);
  mane.scale.set(1.08, 0.88, 0.86);
  mane.position.set(0, 0.72, 0.52);
  mane.castShadow = true;
  bodyRoot.add(mane);

  [-0.55, 0, 0.55].forEach((mx, mi) => {
    const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.62, 6), maneMat);
    tuft.position.set(mx, 1.02 - (mi === 1 ? 0 : 0.1), 0.25);
    tuft.rotation.x = -0.65;
    tuft.rotation.z = mx * -0.45;
    bodyRoot.add(tuft);
  });

  // Patas delanteras cruzadas/apoyadas delante para descansar la cabeza
  [-0.42, 0.42].forEach((lx) => {
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.96, 6, 10), whiteFur);
    leg.rotation.x = Math.PI / 2;
    leg.rotation.z = lx < 0 ? -0.18 : 0.18;
    leg.position.set(lx, 0.19, 0.98);
    leg.castShadow = true;
    bodyRoot.add(leg);

    const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.04, 6, 12), trim);
    cuff.position.set(lx * 0.9, 0.18, 1.32);
    bodyRoot.add(cuff);

    const paw = new THREE.Mesh(new THREE.SphereGeometry(0.23, 8, 8), trim);
    paw.scale.set(1, 0.55, 1.25);
    paw.position.set(lx * 0.82, 0.12, 1.52);
    bodyRoot.add(paw);
  });

  // Patas traseras recogidas
  [-0.6, 0.6].forEach((lx) => {
    const hip = new THREE.Mesh(new THREE.SphereGeometry(0.45, 12, 10), whiteFur);
    hip.scale.set(0.86, 0.76, 1.28);
    hip.position.set(lx, 0.38, -0.68);
    bodyRoot.add(hip);
  });

  // Cabeza baja apoyada entre las patas, con ojos cerrados serenos y cejas esculpidas
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.46, 16, 12), whiteFur);
  head.position.set(0.06, 0.72, 1.08);
  head.rotation.x = 0.24;
  head.rotation.z = -0.1;
  head.castShadow = true;
  bodyRoot.add(head);

  const snout = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.22, 0.46), whiteFur);
  snout.position.set(0.1, 0.58, 1.46);
  snout.rotation.x = 0.2;
  bodyRoot.add(snout);

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), mats.darkSteel);
  nose.position.set(0.11, 0.6, 1.7);
  bodyRoot.add(nose);

  // Ojos cerrados (medias lunas oscuras) y arcos de cejas
  const closedEyeMat = new THREE.MeshBasicMaterial({ color: 0x1e293b });
  [-0.16, 0.16].forEach((ex) => {
    const lid = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.032, 0.05), closedEyeMat);
    lid.position.set(0.06 + ex, 0.78, 1.48);
    lid.rotation.z = ex < 0 ? 0.18 : -0.18;
    bodyRoot.add(lid);

    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.04, 0.06), maneMat);
    brow.position.set(0.06 + ex, 0.87, 1.45);
    brow.rotation.z = ex < 0 ? -0.16 : 0.16;
    bodyRoot.add(brow);
  });

  // Mejillas esponjosas
  [-0.36, 0.36].forEach((cx) => {
    const cheek = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.26, 5), whiteFur);
    cheek.position.set(0.06 + cx, 0.64, 1.18);
    cheek.rotation.z = cx < 0 ? 1.2 : -1.2;
    bodyRoot.add(cheek);
  });

  // Orejas relajadas hacia los lados (etiquetadas para ligero temblor al soñar)
  [-0.31, 0.31].forEach((ex, ei) => {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.42, 6), whiteFur);
    ear.position.set(0.06 + ex, 1.08, 0.96);
    ear.rotation.z = ex < 0 ? 0.52 : -0.52;
    ear.rotation.x = -0.25;
    ear.name = ei === 0 ? 'ear_l' : 'ear_r';
    ear.userData.baseRotZ = ex < 0 ? 0.52 : -0.52;
    bodyRoot.add(ear);
  });

  // Cola astral curvada abrazando el cuerpo con borla brillante
  const tail = new THREE.Group();
  tail.position.set(0.68, 0.44, -0.78);
  tail.rotation.set(0.8, 0.45, -1.15);
  tail.name = 'legendary_tail';
  const tailCore = new THREE.Mesh(new THREE.ConeGeometry(0.28, 1.38, 10), maneMat);
  tail.add(tailCore);
  const tailRing = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.035, 6, 12), trim);
  tailRing.rotation.x = Math.PI / 2;
  tailRing.position.y = -0.22;
  tail.add(tailRing);
  const tailTip = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), eyeGlow);
  tailTip.position.y = 0.72;
  tail.add(tailTip);
  bodyRoot.add(tail);

  // Aureola solar (Kopos) o creciente lunar gigante (Neevas) flotando serena sobre su lomo
  const aura = new THREE.Group();
  aura.position.set(0, 1.38, 0.25);
  aura.name = 'legendary_aura';
  if (esSolar) {
    const sunHalo = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.065, 8, 32), trim);
    aura.add(sunHalo);
    const innerRing = new THREE.Mesh(new THREE.TorusGeometry(0.66, 0.032, 6, 28), eyeGlow);
    aura.add(innerRing);
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2;
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.34, 4), maneMat);
      spike.position.set(Math.cos(ang) * 1.12, Math.sin(ang) * 1.12, 0);
      spike.rotation.z = ang - Math.PI / 2;
      aura.add(spike);
    }
  } else {
    const moonHalo = new THREE.Mesh(
      new THREE.TorusGeometry(0.92, 0.11, 8, 28, Math.PI * 1.45),
      trim
    );
    moonHalo.rotation.z = -Math.PI * 0.3;
    aura.add(moonHalo);
    const innerArc = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.03, 6, 24), eyeGlow);
    aura.add(innerArc);
    const crestStar = new THREE.Mesh(new THREE.OctahedronGeometry(0.2, 0), eyeGlow);
    crestStar.position.set(0.58, 0.52, 0);
    aura.add(crestStar);
  }
  bodyRoot.add(aura);

  // Orbes de sueño flotando y orbitando suavemente alrededor de la cabeza dormida
  const dreamColors = esSolar ? [0xf5d473, 0xe5a93c, 0xc87ad9] : [0x9ed7f5, 0xa78bfa, 0x717cf0];
  dreamColors.forEach((dc, oi) => {
    const orb = new THREE.Mesh(
      new THREE.SphereGeometry(0.11 + (oi === 0 ? 0.035 : 0), 10, 8),
      new THREE.MeshBasicMaterial({
        color: dc,
        transparent: true,
        opacity: 0.72,
      })
    );
    orb.position.set(0.2, 1.55 + oi * 0.25, 0.9);
    orb.name = 'dream_orb';
    orb.userData.orbIndex = oi;
    bodyRoot.add(orb);
  });

  // Sprites "Z" flotando sobre la cabeza del legendario dormido
  const zColor = esSolar ? '#fde68a' : '#d8b4fe';
  ['Z', 'z', 'z'].forEach((glyph, zi) => {
    const zSp = createSleepZzzSprite(glyph, zColor);
    zSp.scale.setScalar(0.62 - zi * 0.12);
    zSp.position.set(0.35 + zi * 0.28, 1.4 + zi * 0.42, 1.25);
    zSp.name = 'sleep_z';
    zSp.userData.zIndex = zi;
    zSp.userData.baseY = 1.4 + zi * 0.42;
    bodyRoot.add(zSp);
  });

  g.add(bodyRoot);
  return g;
}

/**
 * Altar monumental de estilo griego y divino integrado al costado del tablero para el Legendario durmiente.
 * Elevado en plataforma escalonada con pilastras jónicas acanaladas, arco de laurel, ánforas sagradas y anillo rúnico.
 */
export function buildGreekAltar(esSolar: boolean, mats: SharedSceneMats): THREE.Group {
  const g = new THREE.Group();

  const marble = new THREE.MeshStandardMaterial({
    color: esSolar ? 0xe5d8c3 : 0xd0dceb,
    roughness: 0.4,
    metalness: 0.08,
    emissive: esSolar ? 0x2b1806 : 0x0b162e,
    emissiveIntensity: 0.07,
  });
  const marbleDark = new THREE.MeshStandardMaterial({
    color: esSolar ? 0xc2af90 : 0x97acc7,
    roughness: 0.54,
    metalness: 0.1,
  });
  const trim = esSolar ? mats.gold : mats.silver;
  const glowMat = new THREE.MeshStandardMaterial({
    color: esSolar ? 0xf5d473 : 0x89ccf0,
    emissive: esSolar ? 0xd97514 : 0x4f52cc,
    emissiveIntensity: 0.92,
    roughness: 0.24,
  });
  const purpleSourceMat = new THREE.MeshStandardMaterial({
    color: 0xd89be8,
    emissive: 0x7e22ce,
    emissiveIntensity: 1.0,
    roughness: 0.24,
  });

  // Cimiento profundo de mármol exactamente al ras inferior del escalón 1 (top y = 0.0, sin solaparse)
  const foundation = new THREE.Mesh(new THREE.BoxGeometry(6.0, 2.35, 6.45), marbleDark);
  foundation.position.y = -1.175;
  foundation.receiveShadow = true;
  foundation.castShadow = true;
  g.add(foundation);

  // Friso ornamental en la cara lateral del pedestal (top y = -0.02, sin invadir el escalón 1)
  const plinthTrim = new THREE.Mesh(new THREE.BoxGeometry(6.14, 0.16, 6.58), trim);
  plinthTrim.position.y = -0.1;
  g.add(plinthTrim);

  // Estilóbato escalonado clásico (4 escalones para mayor altura divina; top final = 0.90)
  [
    { w: 5.75, d: 6.15, h: 0.24, y: 0.12 },
    { w: 5.3, d: 5.7, h: 0.22, y: 0.35 },
    { w: 4.85, d: 5.25, h: 0.22, y: 0.57 },
    { w: 4.45, d: 4.85, h: 0.22, y: 0.79 },
  ].forEach((step, idx) => {
    const slab = new THREE.Mesh(new THREE.BoxGeometry(step.w, step.h, step.d), marble);
    slab.position.y = step.y;
    slab.receiveShadow = true;
    slab.castShadow = true;
    g.add(slab);

    // Moldura empotrada ligeramente bajo la cara superior del escalón para evitar Z-fighting con el legendario
    if (idx === 1 || idx === 3) {
      const border = new THREE.Mesh(new THREE.BoxGeometry(step.w + 0.1, 0.05, step.d + 0.1), trim);
      border.position.y = step.y + 0.055;
      g.add(border);
    }
  });

  // Terraza-fuente que conecta el altar con el río morado cósmico
  const dock = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.42, 2.95), marbleDark);
  dock.position.set(2.82, 0.1, 0);
  dock.receiveShadow = true;
  g.add(dock);

  const spoutRim = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.78, 3.15), marble);
  spoutRim.position.set(2.45, 0.34, 0);
  g.add(spoutRim);

  // Cristal fuente cósmico violeta en la desembocadura del río
  const fountainOrb = new THREE.Mesh(new THREE.OctahedronGeometry(0.38, 1), purpleSourceMat);
  fountainOrb.position.set(2.45, 0.96, 0);
  fountainOrb.name = 'brazier_flame';
  g.add(fountainOrb);

  // === Arcada monumental de 4 columnas jónicas acanaladas (más altas y divinas) ===
  const colPositions: [number, number][] = [
    [-1.68, -2.02],
    [-1.68, -0.72],
    [-1.68, 0.72],
    [-1.68, 2.02],
  ];
  colPositions.forEach(([cx, cz]) => {
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.22, 0.72), marbleDark);
    base.position.set(cx, 1.0, cz);
    g.add(base);

    const torusBase = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.075, 8, 16), trim);
    torusBase.rotation.x = Math.PI / 2;
    torusBase.position.set(cx, 1.14, cz);
    g.add(torusBase);

    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.29, 4.15, 12), marble);
    shaft.position.set(cx, 3.22, cz);
    shaft.castShadow = true;
    shaft.receiveShadow = true;
    g.add(shaft);

    // Estrías verticales jónicas alrededor del fuste
    for (let fi = 0; fi < 6; fi++) {
      const fa = (fi / 6) * Math.PI * 2;
      const flute = new THREE.Mesh(new THREE.BoxGeometry(0.045, 3.88, 0.045), marbleDark);
      flute.position.set(cx + Math.cos(fa) * 0.255, 3.22, cz + Math.sin(fa) * 0.255);
      flute.rotation.y = -fa;
      g.add(flute);
    }

    // Anillos de oro/plata a mitad del fuste
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.265, 0.032, 6, 16), trim);
    band.rotation.x = Math.PI / 2;
    band.position.set(cx, 3.22, cz);
    g.add(band);

    // Volutas jónicas en el capitel
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.25, 0.2, 12), trim);
    neck.position.set(cx, 5.34, cz);
    g.add(neck);
    [-0.28, 0.28].forEach((vz) => {
      const volute = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.42, 10), trim);
      volute.rotation.z = Math.PI / 2;
      volute.position.set(cx, 5.42, cz + vz);
      g.add(volute);
    });

    const abacus = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.22, 0.8), marble);
    abacus.position.set(cx, 5.56, cz);
    abacus.castShadow = true;
    g.add(abacus);
  });

  // Arco dorado/plateado divino con hojas de laurel enmarcando al dios dormido
  const laurelArch = new THREE.Mesh(
    new THREE.TorusGeometry(2.05, 0.11, 10, 32, Math.PI),
    trim
  );
  laurelArch.rotation.y = Math.PI / 2;
  laurelArch.position.set(-1.12, 2.95, 0);
  g.add(laurelArch);
  for (let li = 1; li < 9; li++) {
    const lang = (li / 9) * Math.PI;
    const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.22, 4), trim);
    leaf.position.set(-1.12, 2.95 + Math.sin(lang) * 2.15, Math.cos(lang) * 2.15);
    leaf.rotation.x = Math.PI / 2 - lang;
    g.add(leaf);
  }

  // Anillo rúnico celestial girando serenamente detrás del altar
  const runeRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.78, 0.048, 8, 36),
    glowMat
  );
  runeRing.rotation.y = Math.PI / 2;
  runeRing.position.set(-1.12, 3.05, 0);
  runeRing.name = 'altar_rune_ring';
  g.add(runeRing);

  // Dos pebeteros con fuego sagrado + dos ánforas griegas flanqueando el frente
  [-2.08, 2.08].forEach((cz) => {
    const cornerBase = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.32, 0.88, 10), marbleDark);
    cornerBase.position.set(1.58, 1.32, cz);
    cornerBase.castShadow = true;
    g.add(cornerBase);

    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.2, 0.22, 12), trim);
    bowl.position.set(1.58, 1.82, cz);
    g.add(bowl);

    // Asas laterales del pebetero
    [-0.36, 0.36].forEach((hz) => {
      const handle = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.025, 6, 10), trim);
      handle.position.set(1.58, 1.84, cz + hz);
      g.add(handle);
    });

    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.72, 8), glowMat);
    flame.position.set(1.58, 2.26, cz);
    flame.name = 'brazier_flame';
    g.add(flame);

    // Ánfora clásica griega con asas junto al escalón lateral
    const urnBody = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), trim);
    urnBody.scale.set(0.88, 1.35, 0.88);
    urnBody.position.set(0.45, 1.18, cz * 0.96);
    g.add(urnBody);
    const urnNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.08, 0.22, 8), marble);
    urnNeck.position.set(0.45, 1.54, cz * 0.96);
    g.add(urnNeck);
    [-0.22, 0.22].forEach((uhz) => {
      const urnHandle = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.022, 5, 8), trim);
      urnHandle.position.set(0.45, 1.36, cz * 0.96 + uhz);
      g.add(urnHandle);
    });
  });

  // Dos obeliscos bajos decorativos en las esquinas exteriores posteriores
  [-2.62, 2.62].forEach((oz) => {
    const ob = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.28, 1.65, 4), marble);
    ob.position.set(-2.35, 1.68, oz);
    ob.rotation.y = Math.PI / 4;
    ob.castShadow = true;
    g.add(ob);
    const obTip = new THREE.Mesh(new THREE.OctahedronGeometry(0.2, 0), glowMat);
    obTip.position.set(-2.35, 2.62, oz);
    g.add(obTip);
  });

  // Entablamento / arquitrabe superior griego más ornamentado con dentículos
  const architrave = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.44, 5.15), marble);
  architrave.position.set(-1.68, 5.88, 0);
  architrave.castShadow = true;
  g.add(architrave);

  const frieze = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.3, 4.98), trim);
  frieze.position.set(-1.68, 6.24, 0);
  g.add(frieze);

  for (let di = -5; di <= 5; di++) {
    const dentil = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.14, 0.2), marbleDark);
    dentil.position.set(-1.08, 6.08, di * 0.44);
    g.add(dentil);
  }

  // Frontón triangular clásico monumental
  const pedShape = new THREE.Shape();
  pedShape.moveTo(-2.72, 0);
  pedShape.lineTo(0, 1.56);
  pedShape.lineTo(2.72, 0);
  pedShape.closePath();

  const pedGeo = new THREE.ExtrudeGeometry(pedShape, {
    depth: 0.96,
    bevelEnabled: true,
    bevelSize: 0.06,
    bevelThickness: 0.06,
    bevelSegments: 2,
  });
  pedGeo.rotateY(Math.PI / 2);
  const pediment = new THREE.Mesh(pedGeo, marble);
  pediment.position.set(-2.16, 6.38, 0);
  pediment.castShadow = true;
  g.add(pediment);

  // Emblema sagrado del frontón (Sol dorado o Luna plateada) + pináculo
  if (esSolar) {
    const sunDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.16, 18), glowMat);
    sunDisc.rotation.z = Math.PI / 2;
    sunDisc.position.set(-1.18, 7.12, 0);
    g.add(sunDisc);
  } else {
    const crescent = new THREE.Mesh(
      new THREE.TorusGeometry(0.4, 0.1, 8, 24, Math.PI * 1.42),
      glowMat
    );
    crescent.rotation.y = Math.PI / 2;
    crescent.rotation.z = -Math.PI * 0.3;
    crescent.position.set(-1.18, 7.12, 0);
    g.add(crescent);
  }
  const finial = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), trim);
  finial.position.set(-1.68, 8.22, 0);
  g.add(finial);

  return g;
}

/** Puente arqueado de piedra estilizado con balaustrada, faroles rúnicos y clave dorada/plateada sobre el río cósmico. */
export function buildOrnateBridge(esDia: boolean, mats: SharedSceneMats): THREE.Group {
  const g = new THREE.Group();
  const stone = esDia ? mats.stoneSolar : mats.stoneLunar;
  const trim = esDia ? mats.gold : mats.silver;
  const lampGlow = new THREE.MeshStandardMaterial({
    color: 0xe6b8f5,
    emissive: esDia ? 0x9333ea : 0x7c3aed,
    emissiveIntensity: 0.9,
    roughness: 0.24,
  });

  // Tablero ligeramente arqueado (3 tramos suaves)
  const centerDeck = new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.22, 1.35), stone);
  centerDeck.position.set(0, 0.18, 0);
  centerDeck.receiveShadow = true;
  centerDeck.castShadow = true;
  g.add(centerDeck);

  [-0.92, 0.92].forEach((rz) => {
    const ramp = new THREE.Mesh(new THREE.BoxGeometry(2.06, 0.18, 0.92), stone);
    ramp.position.set(0, 0.1, rz);
    ramp.rotation.x = rz < 0 ? -0.13 : 0.13;
    ramp.receiveShadow = true;
    ramp.castShadow = true;
    g.add(ramp);
  });

  // Franja rúnica dorada/plateada incrustada en el centro del puente
  const centerInlay = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.04, 0.18), trim);
  centerInlay.position.set(0, 0.295, 0);
  g.add(centerInlay);

  // Arcos laterales de piedra bajo los pasamanos + balaustradas + pilares con farol morado cósmico
  [-0.98, 0.98].forEach((rx) => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 2.58), trim);
    rail.position.set(rx, 0.44, 0);
    g.add(rail);

    const archSide = new THREE.Mesh(
      new THREE.TorusGeometry(0.92, 0.08, 6, 18, Math.PI),
      mats.darkSteel
    );
    archSide.rotation.y = Math.PI / 2;
    archSide.position.set(rx, -0.06, 0);
    g.add(archSide);

    // Clave ornamental en el centro del arco
    const keystone = new THREE.Mesh(new THREE.OctahedronGeometry(0.12, 0), trim);
    keystone.position.set(rx, 0.54, 0);
    g.add(keystone);

    // Balaustres intermedios
    [-0.65, 0, 0.65].forEach((bz) => {
      const bal = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.075, 0.24, 6), stone);
      bal.position.set(rx, 0.3, bz);
      g.add(bal);
    });

    // Pilares con farol luminoso en cada esquina del puente
    [-1.24, 1.24].forEach((pz) => {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.62, 0.28), stone);
      post.position.set(rx, 0.32, pz);
      post.castShadow = true;
      g.add(post);

      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.18, 4), trim);
      cap.rotation.y = Math.PI / 4;
      cap.position.set(rx, 0.88, pz);
      g.add(cap);

      const lamp = new THREE.Mesh(new THREE.OctahedronGeometry(0.12, 0), lampGlow);
      lamp.position.set(rx, 0.72, pz);
      g.add(lamp);
    });
  });

  return g;
}

/** Jardín real ornamental detrás del sector de edificios y castillo (setos, cipreses, faroles y flores). */
export function buildGardenProps(esDia: boolean): THREE.Group {
  const g = new THREE.Group();
  const hedgeMat = new THREE.MeshStandardMaterial({
    color: esDia ? 0x2f6e44 : 0x1d3b59,
    emissive: esDia ? 0x0b2614 : 0x08192e,
    emissiveIntensity: 0.2,
    roughness: 0.85,
  });
  const cypressMat = new THREE.MeshStandardMaterial({
    color: esDia ? 0x225a38 : 0x173252,
    roughness: 0.8,
  });
  const stoneMat = new THREE.MeshStandardMaterial({
    color: esDia ? 0xd9cdb8 : 0x8ea4c4,
    roughness: 0.65,
  });
  const lanternGlow = new THREE.MeshBasicMaterial({
    color: esDia ? 0xffe484 : 0x99e0ff,
  });
  const flowerColors = esDia
    ? [0xfde047, 0xfb7185, 0xfbbf24, 0xf8fafc]
    : [0xc4b5fd, 0x7dd3fc, 0xf0abfc, 0xe2e8f0];

  // Setos recortados laterales
  [-5.75, -2.55, 2.55, 5.75].forEach((hx) => {
    const hedge = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.56, 0.52), hedgeMat);
    hedge.position.set(hx, 0.28, 0.05);
    hedge.castShadow = true;
    hedge.receiveShadow = true;
    g.add(hedge);

    // Florecillas encima del seto
    for (let f = -1; f <= 1; f++) {
      const petal = new THREE.Mesh(
        new THREE.SphereGeometry(0.11, 7, 6),
        new THREE.MeshBasicMaterial({ color: flowerColors[(Math.abs(Math.round(hx)) + f + 3) % flowerColors.length] })
      );
      petal.position.set(hx + f * 0.58, 0.58, 0.08);
      g.add(petal);
    }
  });

  // Cipreses altos y elegantes que enmarcan el jardín
  [-6.25, -4.35, 4.35, 6.25].forEach((cx, i) => {
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.12, 0.45, 6),
      new THREE.MeshStandardMaterial({ color: 0x4b3322, roughness: 0.9 })
    );
    trunk.position.set(cx, 0.22, -0.35);
    g.add(trunk);

    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.38, 1.9 + (i % 2) * 0.45, 7), cypressMat);
    cone.position.set(cx, 1.35 + (i % 2) * 0.22, -0.35);
    cone.castShadow = true;
    g.add(cone);
  });

  // Faroles de piedra luminosos en el borde del jardín
  [-1.35, 1.35].forEach((lx) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.13, 0.95, 6), stoneMat);
    post.position.set(lx, 0.475, 0.35);
    g.add(post);

    const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 0.24), lanternGlow);
    lamp.position.set(lx, 1.05, 0.35);
    g.add(lamp);

    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.22, 4), stoneMat);
    cap.rotation.y = Math.PI / 4;
    cap.position.set(lx, 1.28, 0.35);
    g.add(cap);
  });

  return g;
}

/** Proyectil astral luminoso disparado automáticamente por una Torre vigía. */
export function buildTowerBoltProjectile(esSolar: boolean): THREE.Group {
  const g = new THREE.Group();
  const core = new THREE.Mesh(
    new THREE.CylinderGeometry(0.09, 0.09, 1.15, 8),
    new THREE.MeshBasicMaterial({ color: esSolar ? 0xfff5c0 : 0xd8f3ff })
  );
  core.rotation.x = Math.PI / 2;
  g.add(core);
  const glow = new THREE.Mesh(
    new THREE.CylinderGeometry(0.2, 0.2, 1.32, 8),
    new THREE.MeshBasicMaterial({
      color: esSolar ? 0xff9d2e : 0x3b82f6,
      transparent: true,
      opacity: 0.48,
      depthWrite: false,
    })
  );
  glow.rotation.x = Math.PI / 2;
  g.add(glow);
  return g;
}

/* ==================== DECORACIONES 3D DE LA ARENA ==================== */

export interface ForestTreePlacement {
  x: number;
  z: number;
  scale: number;
  rotY: number;
  tint: number; // -0.1 a +0.1
}

/** Árbol astral estilizado de conífera con raíces, ramas y 4 niveles de follaje. */
export function buildAstralTree(esDia: boolean, scale = 1): THREE.Group {
  const g = new THREE.Group();
  const barkMat = new THREE.MeshStandardMaterial({ color: 0x452d1d, roughness: 0.92, metalness: 0.04 });

  // Raíces acampanadas que anclan el árbol al terreno
  const rootBase = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.26, 0.22, 6), barkMat);
  rootBase.position.y = 0.09;
  g.add(rootBase);

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.145, 0.72, 7), barkMat);
  trunk.position.y = 0.36;
  trunk.castShadow = true;
  g.add(trunk);

  const branch = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.05, 0.32, 5), barkMat);
  branch.position.set(0.14, 0.56, 0.04);
  branch.rotation.z = -0.9;
  g.add(branch);

  const leafColors = esDia
    ? [0x1f4d36, 0x2b6647, 0x3a805b, 0x55a37a]
    : [0x162d4a, 0x1e4066, 0x2a5785, 0x4580b5];
  [0, 1, 2, 3].forEach((i) => {
    const cone = new THREE.Mesh(
      new THREE.ConeGeometry(0.62 - i * 0.115, 0.68 - i * 0.06, 7),
      new THREE.MeshStandardMaterial({
        color: leafColors[i],
        emissive: esDia ? 0x061b12 : 0x06142a,
        emissiveIntensity: 0.12,
        roughness: 0.82,
      })
    );
    cone.position.y = 0.72 + i * 0.34;
    cone.rotation.y = i * 0.5;
    cone.castShadow = true;
    cone.receiveShadow = true;
    g.add(cone);
  });

  g.scale.setScalar(scale);
  return g;
}

/**
 * Bosque perimetral octogonal optimizado con InstancedMesh: troncos, copas en 3 niveles y arbustos/rocas.
 * Usa variación de escala, rotación y color por instancia + computeBoundingSphere para culling limpio.
 */
export function buildOctagonalForest(
  esDia: boolean,
  placements: ForestTreePlacement[]
): THREE.Group {
  const g = new THREE.Group();
  const count = placements.length;
  if (count === 0) return g;

  const dummy = new THREE.Object3D();
  const tmpColor = new THREE.Color();

  const trunkGeo = new THREE.CylinderGeometry(0.09, 0.17, 0.82, 6);
  const trunkMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.92,
    metalness: 0.04,
  });
  const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, count);
  trunks.castShadow = true;
  trunks.receiveShadow = true;

  const tierSpecs = [
    { r: 0.66, h: 0.78, y: 0.78, dayHex: 0x1e4d36, nightHex: 0x162b46 },
    { r: 0.52, h: 0.7, y: 1.24, dayHex: 0x2a6646, nightHex: 0x1f3f63 },
    { r: 0.36, h: 0.62, y: 1.66, dayHex: 0x3b855e, nightHex: 0x2c5c8a },
  ];
  const tierMeshes = tierSpecs.map((spec) => {
    const geo = new THREE.ConeGeometry(spec.r, spec.h, 7);
    const mat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: esDia ? 0x051a10 : 0x051226,
      emissiveIntensity: 0.1,
      roughness: 0.84,
      metalness: 0.04,
    });
    const inst = new THREE.InstancedMesh(geo, mat, count);
    inst.castShadow = true;
    inst.receiveShadow = true;
    return inst;
  });

  // Pequeños arbustos/piedras musgosas entre los árboles
  const shrubGeo = new THREE.DodecahedronGeometry(0.32, 0);
  const shrubMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.9,
    metalness: 0.05,
  });
  const shrubCount = Math.ceil(count / 2);
  const shrubs = new THREE.InstancedMesh(shrubGeo, shrubMat, shrubCount);
  shrubs.receiveShadow = true;

  let shrubIdx = 0;
  for (let i = 0; i < count; i++) {
    const p = placements[i];
    const s = p.scale;

    dummy.position.set(p.x, 0.36 * s, p.z);
    dummy.rotation.set(0, p.rotY, 0);
    dummy.scale.set(s, s, s);
    dummy.updateMatrix();
    trunks.setMatrixAt(i, dummy.matrix);
    tmpColor.setHex(0x4a3120).offsetHSL(0, 0, p.tint * 0.45);
    trunks.setColorAt(i, tmpColor);

    tierSpecs.forEach((spec, ti) => {
      dummy.position.set(p.x, spec.y * s, p.z);
      dummy.rotation.set(0, p.rotY + ti * 0.6, 0);
      dummy.scale.set(s, s * (0.94 + (i % 3) * 0.05), s);
      dummy.updateMatrix();
      tierMeshes[ti].setMatrixAt(i, dummy.matrix);
      tmpColor.setHex(esDia ? spec.dayHex : spec.nightHex).offsetHSL(p.tint * 0.14, p.tint * 0.1, p.tint * 0.25);
      tierMeshes[ti].setColorAt(i, tmpColor);
    });

    if (i % 2 === 0 && shrubIdx < shrubCount) {
      const ox = Math.cos(p.rotY * 2.1) * 0.52 * s;
      const oz = Math.sin(p.rotY * 2.1) * 0.52 * s;
      const isRock = shrubIdx % 3 === 0;
      dummy.position.set(p.x + ox, 0.11 * s, p.z + oz);
      dummy.rotation.set(0.2 * shrubIdx, p.rotY, 0.15 * shrubIdx);
      dummy.scale.set(s * (isRock ? 0.95 : 1.15), s * (isRock ? 0.55 : 0.72), s * 0.92);
      dummy.updateMatrix();
      shrubs.setMatrixAt(shrubIdx, dummy.matrix);
      if (isRock) {
        tmpColor.setHex(esDia ? 0x6b6a64 : 0x4b5870).offsetHSL(0, 0, p.tint * 0.25);
      } else {
        tmpColor.setHex(esDia ? 0x2d6948 : 0x1e3f5c).offsetHSL(0, 0, p.tint * 0.2);
      }
      shrubs.setColorAt(shrubIdx, tmpColor);
      shrubIdx += 1;
    }
  }

  [trunks, ...tierMeshes, shrubs].forEach((inst) => {
    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    inst.computeBoundingSphere();
    g.add(inst);
  });

  return g;
}

/** Pilar con brasero luminoso para las esquinas y puentes. */
export function buildBrazierPillar(esDia: boolean): THREE.Group {
  const g = new THREE.Group();
  const pillar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.26, 0.96, 8),
    new THREE.MeshStandardMaterial({ color: 0x3b3f54, roughness: 0.65, metalness: 0.25 })
  );
  pillar.position.y = 0.48;
  pillar.castShadow = true;
  g.add(pillar);

  const bowl = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.16, 0.18, 10),
    new THREE.MeshStandardMaterial({ color: esDia ? 0xd9a441 : 0x94a3b8, metalness: 0.8, roughness: 0.28 })
  );
  bowl.position.y = 1.02;
  g.add(bowl);

  const flame = new THREE.Mesh(
    new THREE.ConeGeometry(0.2, 0.56, 7),
    new THREE.MeshStandardMaterial({
      color: esDia ? 0xf5c856 : 0x89ccf0,
      emissive: esDia ? 0xd96800 : 0x2b62c4,
      emissiveIntensity: 0.95,
      transparent: true,
      opacity: 0.88,
    })
  );
  flame.position.y = 1.34;
  flame.name = 'brazier_flame';
  g.add(flame);

  return g;
}

/** Isla flotante secundaria para enriquecer el horizonte cósmico. */
export function buildFloatingSkyIsland(esDia: boolean, radius = 1.8): THREE.Group {
  const g = new THREE.Group();
  const top = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius * 0.92, 0.36, 8),
    new THREE.MeshStandardMaterial({
      color: esDia ? 0x425244 : 0x1f2f4d,
      roughness: 0.86,
    })
  );
  g.add(top);

  const under = new THREE.Mesh(
    new THREE.ConeGeometry(radius * 0.94, radius * 1.45, 7),
    new THREE.MeshStandardMaterial({ color: 0x1e2238, roughness: 0.94 })
  );
  under.rotation.x = Math.PI;
  under.position.y = -radius * 0.72 - 0.16;
  g.add(under);

  const tree = buildAstralTree(esDia, radius * 0.42);
  tree.position.set(radius * 0.25, 0.18, -radius * 0.15);
  g.add(tree);

  const crystal = new THREE.Mesh(
    new THREE.OctahedronGeometry(radius * 0.22, 0),
    new THREE.MeshStandardMaterial({
      color: esDia ? 0xe6b553 : 0x6caae0,
      emissive: esDia ? 0xc26610 : 0x1f4db3,
      emissiveIntensity: 0.5,
    })
  );
  crystal.position.set(-radius * 0.32, radius * 0.45, radius * 0.18);
  g.add(crystal);

  return g;
}

/** Astrolabio gigante flotando en el cielo tras el horizonte rival. */
export function buildAstrolabeRing(esDia: boolean): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: esDia ? 0xf6c95b : 0x93c5fd,
    emissive: esDia ? 0x7c3e00 : 0x1d4ed8,
    emissiveIntensity: 0.7,
    metalness: 0.82,
    roughness: 0.22,
  });

  const outer = new THREE.Mesh(new THREE.TorusGeometry(6.8, 0.14, 10, 48), mat);
  g.add(outer);

  const inner = new THREE.Mesh(new THREE.TorusGeometry(5.1, 0.08, 8, 36), mat);
  inner.rotation.y = Math.PI / 5;
  inner.name = 'astro_inner';
  g.add(inner);

  const star = new THREE.Mesh(
    new THREE.SphereGeometry(1.15, 20, 16),
    new THREE.MeshStandardMaterial({
      color: esDia ? 0xffe484 : 0xdbeafe,
      emissive: esDia ? 0xff8c1a : 0x3b82f6,
      emissiveIntensity: 1.5,
      roughness: 0.2,
    })
  );
  g.add(star);

  return g;
}

/**
 * Decoración celestial prominente alrededor del tablero acorde a la fase actual:
 * - Día (Amanecer / Mediodía): Sol radiante con corona, 12 rayos dorados y anillos orbitales.
 * - Noche (Crepúsculo / Eclipse): Luna creciente plateada con halos astrales y estrellas suspendidas.
 */
export function buildPhaseCelestialBody(esDia: boolean): THREE.Group {
  const g = new THREE.Group();
  g.name = 'phase_celestial_body';

  if (esDia) {
    const core = new THREE.Mesh(
      new THREE.SphereGeometry(3.85, 36, 28),
      new THREE.MeshStandardMaterial({
        color: 0xfff0a6,
        emissive: 0xff8c1a,
        emissiveIntensity: 1.72,
        roughness: 0.16,
      })
    );
    g.add(core);

    const innerCorona = new THREE.Mesh(
      new THREE.SphereGeometry(4.65, 28, 22),
      new THREE.MeshBasicMaterial({
        color: 0xffc34d,
        transparent: true,
        opacity: 0.3,
        depthWrite: false,
      })
    );
    g.add(innerCorona);

    const outerCorona = new THREE.Mesh(
      new THREE.SphereGeometry(5.85, 24, 18),
      new THREE.MeshBasicMaterial({
        color: 0xff922b,
        transparent: true,
        opacity: 0.13,
        depthWrite: false,
      })
    );
    g.add(outerCorona);

    const raysGroup = new THREE.Group();
    raysGroup.name = 'celestial_rays';
    const rayMat = new THREE.MeshStandardMaterial({
      color: 0xffd166,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.28,
      metalness: 0.65,
      roughness: 0.2,
    });
    for (let i = 0; i < 16; i++) {
      const ang = (i / 16) * Math.PI * 2;
      const len = i % 2 === 0 ? 3.55 : 2.15;
      const ray = new THREE.Mesh(new THREE.ConeGeometry(i % 2 === 0 ? 0.44 : 0.26, len, 4), rayMat);
      const dist = 4.25 + len * 0.44;
      ray.position.set(Math.cos(ang) * dist, Math.sin(ang) * dist, 0);
      ray.rotation.z = ang - Math.PI / 2;
      raysGroup.add(ray);
    }
    g.add(raysGroup);

    const sunRing = new THREE.Mesh(
      new THREE.TorusGeometry(6.15, 0.14, 10, 56),
      new THREE.MeshStandardMaterial({
        color: 0xfacc15,
        emissive: 0xd97706,
        emissiveIntensity: 0.78,
        metalness: 0.86,
        roughness: 0.18,
      })
    );
    sunRing.name = 'astro_inner';
    sunRing.rotation.x = 0.24;
    g.add(sunRing);

    const outerAstrolabe = new THREE.Mesh(
      new THREE.TorusGeometry(7.65, 0.11, 8, 56),
      new THREE.MeshStandardMaterial({
        color: 0xfde68a,
        emissive: 0xb45309,
        emissiveIntensity: 0.46,
        metalness: 0.84,
        roughness: 0.22,
      })
    );
    g.add(outerAstrolabe);
  } else {
    // Luna creciente esculpida mediante superposición visual con esfera nocturna
    const moonDisc = new THREE.Mesh(
      new THREE.SphereGeometry(3.25, 32, 24),
      new THREE.MeshStandardMaterial({
        color: 0xe0f2fe,
        emissive: 0x3b82f6,
        emissiveIntensity: 1.26,
        roughness: 0.28,
        metalness: 0.22,
      })
    );
    g.add(moonDisc);

    // Esfera oscura desplazada para tallar la silueta de medialuna luminosa
    const eclipseCut = new THREE.Mesh(
      new THREE.SphereGeometry(3.02, 28, 22),
      new THREE.MeshBasicMaterial({ color: 0x0a1330 })
    );
    eclipseCut.position.set(1.32, 0.54, 1.12);
    g.add(eclipseCut);

    const moonHalo = new THREE.Mesh(
      new THREE.SphereGeometry(4.45, 24, 18),
      new THREE.MeshBasicMaterial({
        color: 0x60a5fa,
        transparent: true,
        opacity: 0.22,
        depthWrite: false,
      })
    );
    g.add(moonHalo);

    const lunarRing = new THREE.Mesh(
      new THREE.TorusGeometry(5.4, 0.11, 10, 52),
      new THREE.MeshStandardMaterial({
        color: 0xbfdbfe,
        emissive: 0x2563eb,
        emissiveIntensity: 0.72,
        metalness: 0.84,
        roughness: 0.2,
      })
    );
    lunarRing.name = 'astro_inner';
    lunarRing.rotation.x = -0.32;
    g.add(lunarRing);

    const starsGroup = new THREE.Group();
    starsGroup.name = 'celestial_rays';
    const starMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2;
      const dist = 4.9 + (i % 2) * 1.45;
      const st = new THREE.Mesh(new THREE.OctahedronGeometry(i % 2 === 0 ? 0.34 : 0.22, 0), starMat);
      st.position.set(Math.cos(ang) * dist, Math.sin(ang) * dist, (i % 2) * 0.45);
      starsGroup.add(st);
    }
    g.add(starsGroup);
  }

  return g;
}

/* ==================== PROYECTILES Y EFECTOS 3D DE COMBATE ==================== */

/** Flecha 3D brillante con punta metálica y plumas doradas. */
export function buildArrowProjectile(esSolar: boolean, esGemelos = false): THREE.Group {
  const g = new THREE.Group();
  const shaft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.032, 0.032, 1.35, 6),
    new THREE.MeshStandardMaterial({
      color: esGemelos ? 0xfef08a : 0xc2955d,
      emissive: esGemelos ? 0xd97706 : 0x000000,
      emissiveIntensity: esGemelos ? 0.6 : 0,
    })
  );
  shaft.rotation.x = Math.PI / 2;
  g.add(shaft);

  const tip = new THREE.Mesh(
    new THREE.ConeGeometry(0.095, 0.34, 6),
    new THREE.MeshStandardMaterial({
      color: esGemelos ? 0xfff8c5 : esSolar ? 0xffd166 : 0x99e0ff,
      emissive: esGemelos ? 0xffa600 : esSolar ? 0xff7b00 : 0x3b82f6,
      emissiveIntensity: 1.4,
      metalness: 0.7,
    })
  );
  tip.rotation.x = Math.PI / 2;
  tip.position.z = 0.78;
  g.add(tip);

  // Plumas traseras
  const fletchMat = new THREE.MeshBasicMaterial({
    color: esGemelos ? 0xfacc15 : 0xef4444,
    side: THREE.DoubleSide,
  });
  const f1 = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.28), fletchMat);
  f1.position.z = -0.56;
  f1.rotation.x = Math.PI / 2;
  g.add(f1);
  const f2 = f1.clone();
  f2.rotation.z = Math.PI / 2;
  g.add(f2);

  // Estela luminosa
  const trail = new THREE.Mesh(
    new THREE.ConeGeometry(0.11, 1.1, 8),
    new THREE.MeshBasicMaterial({
      color: esGemelos ? 0xffe066 : esSolar ? 0xffb347 : 0x7dd3fc,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
    })
  );
  trail.rotation.x = -Math.PI / 2;
  trail.position.z = -0.95;
  g.add(trail);

  return g;
}

/** Proyectil astral para los ataques de Hada. */
export function buildFairyBoltProjectile(esSolar: boolean): THREE.Group {
  const g = new THREE.Group();
  const core = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.24, 1),
    new THREE.MeshBasicMaterial({ color: esSolar ? 0xfff3b0 : 0xd8f3ff })
  );
  g.add(core);
  const aura = new THREE.Mesh(
    new THREE.SphereGeometry(0.36, 12, 10),
    new THREE.MeshBasicMaterial({
      color: esSolar ? 0xffa62b : 0x60a5fa,
      transparent: true,
      opacity: 0.48,
      depthWrite: false,
    })
  );
  g.add(aura);
  return g;
}

/** Arco de tajo luminoso estilo Persona 3 para ataques cuerpo a cuerpo. */
export function buildSlashArc(colorHex: number): THREE.Mesh {
  const geo = new THREE.RingGeometry(0.65, 1.48, 22, 1, -Math.PI * 0.45, Math.PI * 0.9);
  const mat = new THREE.MeshBasicMaterial({
    color: colorHex,
    transparent: true,
    opacity: 0.95,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.renderOrder = 15;
  return mesh;
}

/** Sprite flotante con número de daño (`-6`, `-3`, `KO`). */
export function buildDamageNumberSprite(texto: string, colorHex: string): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 192;
  canvas.height = 96;
  const ctx = canvas.getContext('2d')!;
  ctx.font = '900 58px "Cinzel", Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 10;
  ctx.strokeStyle = 'rgba(10, 12, 24, 0.92)';
  ctx.strokeText(texto, 96, 48);
  ctx.fillStyle = colorHex;
  ctx.fillText(texto, 96, 48);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(1.9, 0.95, 1);
  sprite.renderOrder = 30;
  return sprite;
}

/** Libera recursivamente geometrías, materiales y texturas de un Object3D. */
export function disposeObject3D(obj: THREE.Object3D): void {
  obj.traverse((child) => {
    if (child instanceof THREE.Mesh || child instanceof THREE.Sprite || child instanceof THREE.Points) {
      child.geometry?.dispose();
      const mats = Array.isArray(child.material) ? child.material : [child.material];
      mats.forEach((m) => {
        if (!m) return;
        if ('map' in m && m.map instanceof THREE.Texture) {
          m.map.dispose();
        }
        m.dispose();
      });
    }
  });
}
