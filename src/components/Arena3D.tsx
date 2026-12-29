import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  Camera,
  Castle,
  Flame,
  Hammer,
  Shield,
  Skull,
  Sparkles,
  Swords,
  Users,
  X,
} from 'lucide-react';
import { CardArt } from './CardArt';
import {
  AccionPueblo,
  BrilloEscena,
  CARTAS,
  Carril,
  ClaveJoya,
  EstadoJugador,
  EstadoPartida,
  IdCarta,
  ModoInteraccion,
  NATURALEZA_LIDER,
  NombreEdificio,
  NombreTalisman,
  REGLAS,
  ataqueEfectivoDe,
  bonoFaseDeLider,
  calcularDanioAUnidad,
  contarEnCarrilPorTipo,
  cupoLibreEnCarril,
  esDia,
  esVoladora,
  joyasRecuperables,
  nombreCarta,
  nombreCarril,
  objetivosRivalesHada,
  obtenerProtectorDe,
  puedeAtacar,
  puedeAtacarObjetivoPorCarril,
  puedeCubrir,
  puedeFusionarArqueroDesdeMano,
  puedeUnirArqueros,
  puedeUsarEdificio,
  pvMaxEfectivos,
  sinDefensasOperativas,
  soldadosEnDescarte,
  tipoCoberturaPermitida,
  tipoJoyaActual,
} from '../game';
import {
  CastleJewelState,
  ForestTreePlacement,
  SharedSceneMats,
  buildArrowProjectile,
  buildBrazierPillar,
  buildCastle,
  buildDamageNumberSprite,
  buildDefenseMesh,
  buildFairyBoltProjectile,
  buildFloatingSkyIsland,
  buildGardenProps,
  buildGreekAltar,
  buildLegendaryGuardian,
  buildOctagonalForest,
  buildOrnateBridge,
  buildPhaseCelestialBody,
  buildSlashArc,
  buildTowerBoltProjectile,
  buildUnitPiece,
  buildVillageBuilding,
  colorHexPorCarta,
  createSharedSceneMats,
  disposeObject3D,
} from '../game/scene3d/models';
import {
  StatusSignKind,
  createArenaFloorMaps,
  createLethalTagSprite,
  createMagicalRiverTexture,
  createStatusIconSprite,
  createUnitBadgeSprite,
} from '../game/scene3d/textures';

export interface Arena3DProps {
  estado: EstadoPartida;
  modo: ModoInteraccion;
  textoGuia: string;
  puedeAtacarPueblo: boolean;
  danioAlPueblo: number;
  orinDisponible: boolean;
  resucitadoraDisponible: boolean;
  puedeUsarMartillo: boolean;
  puedeUsarResucitadora: boolean;
  puedeSacrificarSeleccionado: boolean;
  puedeCubrirSeleccionado: boolean;
  puedeUnirGemelosSeleccionado: boolean;
  puedeDividirGemelosSeleccionado: boolean;
  puedeInvocarHadaSeleccionado?: boolean;
  puedeCurarHadaSeleccionado?: boolean;
  onSacrificarSeleccionado: () => void;
  onIniciarCubrirSeleccionado: () => void;
  onDejarDeCubrir: (uid: string) => void;
  onIniciarUnirGemelosSeleccionado: () => void;
  onIniciarDividirGemelosSeleccionado: () => void;
  onIniciarLluviaFlechas?: () => void;
  onLluviaFlechasEnCarril?: (carril: Carril) => void;
  onInvocarHadaCampeon?: () => void;
  onIniciarCurarHada?: () => void;
  onIniciarHadaSoporEnemigo?: () => void;
  onIniciarHadaSoporAliado?: () => void;
  onAvisoAccion?: (texto: string) => void;
  onCambiarModoHada?: (modoAtaque: 'uno' | 'dos') => void;
  onHadaSinAtacar?: () => void;
  onToggleGuardianEntrarCubriendo?: () => void;
  onCambiarCarril: (uid: string, nuevoCarril: Carril) => void;
  onCruzarPuente: (uid: string) => void;
  onClickMartillo: () => void;
  onClickResucitadora: () => void;
  onClickUnidad: (jugadorIndice: 0 | 1, uid: string, esDefensa: boolean) => void;
  onLongPressUnidad: (jugadorIndice: 0 | 1, uid: string, esDefensa: boolean) => void;
  onClickPuebloRival: () => void;
  onIniciarEdificio: (accion: AccionPueblo) => void;
  onRevivirEnEdificio: (idCarta: IdCarta) => void;
  onRecuperarJoyaEnEdificio: (claveJoya: ClaveJoya) => void;
  onSeleccionarTributo: (indiceMano: number) => void;
  onDesplegarEnCarril?: (carril: Carril) => void;
  onAjustarBonoPreDespliegue?: (tipo: 'aumento' | 'proteccion', delta: number) => void;
  onCancelarModo: () => void;
  onPasarTurno: () => void;
  particulasActivas?: boolean;
  reducirAnimaciones?: boolean;
  brilloEscena?: BrilloEscena;
  barajaAbierta?: boolean;
  camaraDinamica?: boolean;
  pausado?: boolean;
  onToggleCamaraDinamica?: () => void;
}

const EXPOSICION_POR_BRILLO: Record<BrilloEscena, { exposure: number; lightScale: number }> = {
  bajo: { exposure: 0.72, lightScale: 0.72 },
  medio: { exposure: 0.88, lightScale: 0.82 },
  alto: { exposure: 1.06, lightScale: 1.0 },
};

/** Genera posiciones deterministas para el bosque octogonal evitando carriles, castillos, altares y visual frontal sur. */
function generarPosicionesBosqueOctogonal(): ForestTreePlacement[] {
  const out: ForestTreePlacement[] = [];
  let seed = 42197;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  // Ecuación exacta de octógono regular rotado π/8 (apotema = R * cos(π/8))
  const radioOct = 15.2;
  const apotema = radioOct * Math.cos(Math.PI / 8) - 0.75; // margen para que las copas no floten fuera
  const dentroOctogono = (x: number, z: number) => {
    const ax = Math.abs(x);
    const az = Math.abs(z);
    if (ax > apotema || az > apotema) return false;
    return (ax + az) * Math.SQRT1_2 <= apotema;
  };

  const zonaLibre = (x: number, z: number) => {
    // Rectángulo central de combate + castillos + edificios + jardines
    if (Math.abs(x) < 7.45 && Math.abs(z) < 10.6) return true;
    // Dos altares monumentales griegos (con margen alrededor de mármol y columnas)
    if (Math.abs(x - -10.55) < 3.45 && Math.abs(z) < 3.85) return true;
    if (Math.abs(x - 10.55) < 3.45 && Math.abs(z) < 3.85) return true;
    // Desembocadura del río morado
    if (Math.abs(z) < 1.65 && Math.abs(x) < 8.4) return true;
    // Despeje frontal sur (+Z) para que la cámara nunca quede tapada por copas altas
    if (z > 8.6 && Math.abs(x) < 6.4) return true;
    return false;
  };

  // Cuadrícula perturbada densa sobre el octógono
  const step = 1.52;
  for (let gx = -13.6; gx <= 13.6; gx += step) {
    for (let gz = -13.6; gz <= 13.6; gz += step) {
      const x = gx + (rand() - 0.5) * 0.85;
      const z = gz + (rand() - 0.5) * 0.85;
      if (!dentroOctogono(x, z)) continue;
      if (zonaLibre(x, z)) continue;
      // Árboles más bajos cerca del borde sur para preservar la vista táctica
      const esSurBorde = z > 5.5 && Math.abs(x) < 9.5;
      const baseScale = esSurBorde ? 0.62 + rand() * 0.22 : 0.78 + rand() * 0.36;
      out.push({
        x,
        z,
        scale: baseScale,
        rotY: rand() * Math.PI * 2,
        tint: (rand() - 0.5) * 0.18,
      });
    }
  }

  return out;
}

const BOSQUE_OCTOGONAL_PLACEMENTS = generarPosicionesBosqueOctogonal();

type PresetCamara = 'tactica' | 'cercana' | 'baja';

const PRESETS_CAMARA: Record<
  PresetCamara,
  { pos: [number, number, number]; target: [number, number, number] }
> = {
  tactica: { pos: [0, 18.6, 12.2], target: [0, 0.2, 0.7] },
  cercana: { pos: [-5.4, 5.8, 4.8], target: [0, 0.6, 0.0] },
  baja: { pos: [9.2, 6.4, 8.8], target: [0, 0.85, -0.3] },
};

const CAMARA_CARRILES_PROPIOS = {
  pos: [0, 15.8, 8.8] as [number, number, number],
  target: [0, 0.25, 2.5] as [number, number, number],
};

const CAMARA_CARRILES_RIVAL = {
  pos: [0, 13.6, 6.2] as [number, number, number],
  target: [0, 0.3, -2.2] as [number, number, number],
};

/** Garantiza que el castillo del jugador (0, 0..5.9, 7.45) nunca quede entre la cámara y la acción. */
function evitarCastilloJugador(
  pos: THREE.Vector3,
  target: THREE.Vector3,
  sideSign: number
): THREE.Vector3 {
  const out = pos.clone();
  const castilloZ = 7.45;
  const castilloHalfW = 3.1;
  const castilloMaxY = 6.9;

  // 1. Evitar que la cámara quede dentro o pegada detrás del castillo
  if (Math.abs(out.x) < castilloHalfW + 0.3 && out.z > 5.3 && out.z < 10.8 && out.y < castilloMaxY + 0.4) {
    out.x = sideSign * 5.4;
    out.y = Math.max(out.y, 5.8);
  }

  // 2. Evitar que la línea de visión atraviese la silueta del castillo
  const dz = out.z - target.z;
  if (Math.abs(dz) > 0.01) {
    const t = (out.z - castilloZ) / dz;
    if (t > 0 && t < 1) {
      const rayX = THREE.MathUtils.lerp(out.x, target.x, t);
      const rayY = THREE.MathUtils.lerp(out.y, target.y, t);
      if (Math.abs(rayX) < castilloHalfW && rayY < castilloMaxY) {
        out.x = sideSign * Math.max(5.6, Math.abs(out.x));
        out.y = Math.max(out.y, 6.6);
      }
    }
  }

  return out;
}

const LANES_X: Record<Carril, number> = {
  0: -3.4,
  1: 0,
  2: 3.4,
};

const EDIFICIOS_POS: Record<NombreEdificio, number> = {
  'Taller del Enano': -4.1,
  Catedral: -2.05,
  'Campo de entrenamiento': 3.75,
};

function laneFormationOffsets(
  count: number,
  signoZ: number,
  tieneGuardiaAlFrente: boolean
): { x: number; z: number }[] {
  if (count <= 1) return [{ x: 0, z: 0 }];
  if (count === 2) {
    if (tieneGuardiaAlFrente) {
      return [
        { x: 0, z: -signoZ * 0.92 },
        { x: 0, z: signoZ * 0.46 },
      ];
    }
    return [
      { x: -0.84, z: 0 },
      { x: 0.84, z: 0 },
    ];
  }
  if (count === 3) {
    // Formación en triángulo: vértice frontal mirando al río/rival (Guardián cubriendo ocupa el vértice)
    return [
      { x: 0, z: -signoZ * 0.96 },
      { x: -1.04, z: signoZ * 0.56 },
      { x: 1.04, z: signoZ * 0.56 },
    ];
  }
  const rowXs = spreadOffsets(count, 1.02);
  return rowXs.map((x, i) => ({
    x,
    z: i % 2 === 0 ? -signoZ * 0.62 : signoZ * 0.58,
  }));
}

function crearAnilloSeleccion(colorHex: number, radio: number, opacidad = 0.92): THREE.Mesh {
  const mat = new THREE.MeshBasicMaterial({
    color: colorHex,
    transparent: true,
    opacity: opacidad,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const mesh = new THREE.Mesh(new THREE.RingGeometry(radio * 0.78, radio, 28), mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.045;
  mesh.userData.pulse = true;
  return mesh;
}

function spreadOffsets(count: number, step = 0.88): number[] {
  if (count <= 1) return [0];
  const start = -((count - 1) * step) / 2;
  return Array.from({ length: count }, (_, i) => start + i * step);
}

interface HitMeta {
  kind: 'unit' | 'castle' | 'building' | 'lane';
  jugadorIndice: 0 | 1;
  uid?: string;
  esDefensa?: boolean;
  edificio?: NombreEdificio;
  carril?: Carril;
}

function buscarHitMeta(obj: THREE.Object3D | null): HitMeta | null {
  let curr: THREE.Object3D | null = obj;
  while (curr) {
    if (curr.userData && curr.userData.hitMeta) {
      return curr.userData.hitMeta as HitMeta;
    }
    curr = curr.parent;
  }
  return null;
}

function crearCieloEstrellado(): THREE.Points {
  const count = 640;
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(Math.random() * 0.9 + 0.1);
    const r = 46 + Math.random() * 24;
    positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    positions[i * 3 + 1] = Math.abs(r * Math.cos(phi)) - 2;
    positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const mat = new THREE.PointsMaterial({
    color: 0xf0f6ff,
    size: 0.36,
    transparent: true,
    opacity: 0.88,
    sizeAttenuation: true,
  });
  return new THREE.Points(geo, mat);
}

function crearParticulasRio(_esDiaActual: boolean): THREE.Points {
  const count = 64;
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 19.8;
    positions[i * 3 + 1] = 0.14 + Math.random() * 2.05;
    positions[i * 3 + 2] = (Math.random() - 0.5) * 2.15;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const mat = new THREE.PointsMaterial({
    color: 0xd8b4fe,
    size: 0.25,
    transparent: true,
    opacity: 0.9,
  });
  return new THREE.Points(geo, mat);
}

function crearCristalesFlotantes(esDiaActual: boolean): THREE.InstancedMesh {
  const count = 22;
  const geo = new THREE.OctahedronGeometry(0.62, 0);
  const mat = new THREE.MeshStandardMaterial({
    color: esDiaActual ? 0xffcb66 : 0x7bc5ff,
    emissive: esDiaActual ? 0xff8a1a : 0x2c6dff,
    emissiveIntensity: 0.52,
    roughness: 0.24,
    metalness: 0.58,
  });
  const inst = new THREE.InstancedMesh(geo, mat, count);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2 + 0.15;
    const radius = 12.6 + (i % 3) * 1.65;
    const y = -1.8 + (i % 4) * 1.05;
    dummy.position.set(Math.cos(angle) * radius, y, Math.sin(angle) * (radius * 0.86));
    dummy.rotation.set(i * 0.7, i * 1.1, i * 0.3);
    const s = 0.52 + (i % 3) * 0.3;
    dummy.scale.set(s * 0.7, s * 1.7, s * 0.7);
    dummy.updateMatrix();
    inst.setMatrixAt(i, dummy.matrix);
  }
  inst.instanceMatrix.needsUpdate = true;
  return inst;
}

/* ==================== TIPOS DE ANIMACIÓN 3D DE COMBATE ==================== */

interface MeleeDashAnim {
  attackerUid: string;
  attackerId: IdCarta;
  targetUid: string | null;
  from: THREE.Vector3;
  to: THREE.Vector3;
  baseRotY: number;
  attackRotY: number;
  startedAt: number;
  durationMs: number;
  impactFired: boolean;
  danio: number;
  esMuerte: boolean;
  esSolar: boolean;
}

interface ProjectileAnim {
  mesh: THREE.Object3D;
  from: THREE.Vector3;
  to: THREE.Vector3;
  startedAt: number;
  durationMs: number;
  arcHeight: number;
  targetUid: string | null;
  danio: number;
  esMuerte: boolean;
  colorHex: number;
  esHada: boolean;
  esTorreAuto?: boolean;
  isEmpower?: boolean;
  empowerText?: string;
  empowerColorStr?: string;
}

interface ImpactEffect {
  kind: 'ring' | 'slash' | 'spark' | 'text' | 'flash' | 'pillar' | 'beam' | 'shard' | 'rubble' | 'dust';
  mesh: THREE.Object3D;
  velocity?: THREE.Vector3;
  startedAt: number;
  durationMs: number;
  baseScale?: number;
}

interface UnitMetaInfo {
  nombre: string;
  idCarta: IdCarta;
  esRival: boolean;
}

interface KillFeedEntry {
  uid: number;
  atacanteId: IdCarta;
  atacanteNombre: string;
  atacanteEsRival: boolean;
  victimaId: IdCarta | null;
  victimaNombre: string;
  victimaEsRival: boolean;
  danio: number;
  esTorreAuto?: boolean;
}

interface ShakeAnim {
  uid: string;
  startedAt: number;
  durationMs: number;
}

interface CastAnim {
  attackerUid: string;
  attackerId: IdCarta;
  baseRotY: number;
  attackRotY: number;
  startedAt: number;
  durationMs: number;
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

function easeInOutQuad(t: number): number {
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
}

/** Interpolación angular suave por el camino más corto (evita cortes o giros bruscos). */
function lerpAngle(a: number, b: number, t: number): number {
  let diff = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return a + diff * t;
}

/** Clona materiales estándar de una pieza para permitir parpadeo rojo individual sin afectar otras unidades. */
function habilitarParpadeoRojo(root: THREE.Object3D): void {
  const blinkMats: { mat: THREE.MeshStandardMaterial; baseColor: number; baseIntensity: number }[] = [];
  root.traverse((ch) => {
    if (!(ch instanceof THREE.Mesh)) return;
    if (ch.name === 'cover_dome' || ch.name === 'idle_sky_arrow') return;
    if (ch.material instanceof THREE.MeshStandardMaterial) {
      const cloned = ch.material.clone();
      ch.material = cloned;
      blinkMats.push({
        mat: cloned,
        baseColor: cloned.emissive.getHex(),
        baseIntensity: cloned.emissiveIntensity,
      });
    }
  });
  root.userData.unitLowHp = true;
  root.userData.blinkMats = blinkMats;
}

const _camRetPos = new THREE.Vector3();
const _camRetTarget = new THREE.Vector3();

export const Arena3D: React.FC<Arena3DProps> = (props) => {
  const {
    estado,
    modo,
    textoGuia,
    puedeAtacarPueblo,
    danioAlPueblo,
    orinDisponible,
    resucitadoraDisponible,
    puedeUsarMartillo,
    puedeUsarResucitadora,
    puedeSacrificarSeleccionado,
    puedeCubrirSeleccionado,
    puedeUnirGemelosSeleccionado,
    puedeDividirGemelosSeleccionado,
    puedeInvocarHadaSeleccionado = false,
    puedeCurarHadaSeleccionado = false,
    onSacrificarSeleccionado,
    onIniciarCubrirSeleccionado,
    onDejarDeCubrir,
    onIniciarUnirGemelosSeleccionado,
    onIniciarDividirGemelosSeleccionado,
    onIniciarLluviaFlechas,
    onInvocarHadaCampeon,
    onIniciarCurarHada,
    onIniciarHadaSoporEnemigo,
    onIniciarHadaSoporAliado,
    onCambiarModoHada,
    onHadaSinAtacar,
    onToggleGuardianEntrarCubriendo,
    onCambiarCarril,
    onCruzarPuente,
    onClickMartillo,
    onClickResucitadora,
    onIniciarEdificio,
    onRevivirEnEdificio,
    onRecuperarJoyaEnEdificio,
    onSeleccionarTributo,
    onDesplegarEnCarril,
    onAjustarBonoPreDespliegue,
    onCancelarModo,
    onPasarTurno,
    particulasActivas = true,
    reducirAnimaciones = false,
    brilloEscena = 'medio',
    barajaAbierta = false,
    camaraDinamica = true,
    pausado = false,
    onToggleCamaraDinamica,
  } = props;

  const mountRef = useRef<HTMLDivElement | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const floorMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const outerGroundMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const starsRef = useRef<THREE.Points | null>(null);
  const keyLightRef = useRef<THREE.DirectionalLight | null>(null);
  const hemiLightRef = useRef<THREE.HemisphereLight | null>(null);
  const rimLightRef = useRef<THREE.DirectionalLight | null>(null);
  const riverLightRef = useRef<THREE.PointLight | null>(null);
  const altarLeftLightRef = useRef<THREE.PointLight | null>(null);
  const altarRightLightRef = useRef<THREE.PointLight | null>(null);
  const baseLightIntsRef = useRef({
    key: 1.85,
    hemi: 0.78,
    rim: 0.85,
    river: 4.2,
    altar: 3.4,
  });
  const boardGroupRef = useRef<THREE.Group | null>(null);
  const decorGroupRef = useRef<THREE.Group | null>(null);
  const vfxGroupRef = useRef<THREE.Group | null>(null);
  const crystalsRef = useRef<THREE.InstancedMesh | null>(null);
  const riverMotesRef = useRef<THREE.Points | null>(null);
  const riverMatRef = useRef<THREE.MeshBasicMaterial | null>(null);
  const matsRef = useRef<SharedSceneMats | null>(null);
  const settingsRef = useRef({
    particulasActivas,
    reducirAnimaciones,
    brilloEscena,
    camaraDinamica,
    pausado,
  });
  settingsRef.current = {
    particulasActivas,
    reducirAnimaciones,
    brilloEscena,
    camaraDinamica,
    pausado,
  };

  // Registro de posiciones exactas y metadatos para animaciones (sobrevive incluso si la unidad muere)
  const unitPositionsRef = useRef<Map<string, THREE.Vector3>>(new Map());
  const unitMetaRef = useRef<Map<string, UnitMetaInfo>>(new Map());
  const meleeAnimRef = useRef<MeleeDashAnim | null>(null);
  const castAnimRef = useRef<CastAnim | null>(null);
  const attackQueueRef = useRef<NonNullable<EstadoPartida['ataqueDirecto']>[]>([]);
  const playAttackRef = useRef<((ad: NonNullable<EstadoPartida['ataqueDirecto']>) => void) | null>(null);
  const spawnAnimsRef = useRef<Map<string, { startedAt: number; durationMs: number; esAerea: boolean; esDefensa: boolean }>>(new Map());
  const projectilesRef = useRef<ProjectileAnim[]>([]);
  const effectsRef = useRef<ImpactEffect[]>([]);
  const shakesRef = useRef<ShakeAnim[]>([]);
  const cameraPunchRef = useRef<{ startedAt: number; strength: number } | null>(null);
  const castlesRef = useRef<Partial<Record<0 | 1, THREE.Group>>>({});
  const castleCrumbleRef = useRef<{ idx: 0 | 1; startedAt: number; durationMs: number; baseY: number; baseRotZ: number } | null>(null);
  const slowMoUntilMsRef = useRef<number>(0);
  const combatClockMsRef = useRef<number>(0);
  const lastAttackUidRef = useRef<number | null>(null);
  const prevCoversRef = useRef<Map<string, string>>(new Map());
  const prevLentRef = useRef<Map<string, string>>(new Map());
  const prevBonusesRef = useRef<Map<string, { atq: number; esc: number; jugadorIndice: 0 | 1 }> | null>(null);
  const timerKillFeedRef = useRef<number | null>(null);
  const [ultimoKO, setUltimoKO] = useState<KillFeedEntry | null>(null);

  const camTransitionRef = useRef<{
    goalPos: THREE.Vector3;
    goalTarget: THREE.Vector3;
    active: boolean;
    allowFreeAzimuth?: boolean;
  }>({
    goalPos: new THREE.Vector3(...PRESETS_CAMARA.tactica.pos),
    goalTarget: new THREE.Vector3(...PRESETS_CAMARA.tactica.target),
    active: false,
    allowFreeAzimuth: false,
  });
  const actionFocusRef = useRef<{
    goalPos: THREE.Vector3;
    goalTarget: THREE.Vector3;
    holdUntilMs: number;
    returning: boolean;
    priority: 'summon' | 'combat';
  } | null>(null);
  const knownUnitUidsRef = useRef<Set<string> | null>(null);
  const presetRef = useRef<PresetCamara>('tactica');
  const modeCameraActiveRef = useRef(false);

  const callbacksRef = useRef(props);
  callbacksRef.current = props;

  const [preset, setPreset] = useState<PresetCamara>('tactica');
  presetRef.current = preset;
  const [edificioAbierto, setEdificioAbierto] = useState<NombreEdificio | null>(null);
  const [menuCarrilAbierto, setMenuCarrilAbierto] = useState(false);
  const [menuCamaraAbierto, setMenuCamaraAbierto] = useState(false);
  const [sinWebGL, setSinWebGL] = useState(false);

  const humano = estado.jugadores[0];
  const rival = estado.jugadores[1];
  const diaActual = esDia(estado);
  const esMiTurno = estado.subfase === 'JUGANDO' && estado.activo === 0;
  const hayModo = modo.tipo !== 'NINGUNO';

  const uidUnidadSeleccionada =
    modo.tipo === 'ATACAR' || modo.tipo === 'DIVIDIR_GEMELOS'
      ? modo.uidAtacante
      : modo.tipo === 'CUBRIR'
        ? modo.uidProtector
        : modo.tipo === 'UNIR_GEMELOS'
          ? modo.uidOrigen
          : modo.tipo === 'MARTILLO'
            ? modo.uidOrin
            : null;

  // Cerrar el submenú de cambio de carril al cambiar de modo o unidad
  useEffect(() => {
    setMenuCarrilAbierto(false);
  }, [modo]);

  // Al seleccionar unidad en el campo, encuadrar la cámara detrás de ella con buen margen; al usar carta, mostrar carriles
  useEffect(() => {
    if (uidUnidadSeleccionada) {
      const unidad = estado.jugadores[0].soldados.find((s) => s.uid === uidUnidadSeleccionada);
      const posRef = unitPositionsRef.current.get(uidUnidadSeleccionada);
      const ux = posRef ? posRef.x : unidad ? LANES_X[unidad.carril] : 0;
      const uz = posRef ? posRef.z : unidad?.avanzado ? -1.4 : 2.6;
      const sideSign = ux >= 0 ? 1 : -1;

      // Encuadre más amplio y elevado para acercarse al personaje sin perder de vista a todos los enemigos
      const goalTarget = new THREE.Vector3(
        THREE.MathUtils.clamp(ux * 0.25, -2.2, 2.2),
        0.72,
        THREE.MathUtils.clamp(uz - 3.8, -3.4, 1.2)
      );
      const rawPos = new THREE.Vector3(
        THREE.MathUtils.clamp(ux * 0.42 + sideSign * 0.65, -4.8, 4.8),
        9.6,
        THREE.MathUtils.clamp(uz + 11.4, 9.4, 16.2)
      );
      const goalPos = evitarCastilloJugador(rawPos, goalTarget, sideSign);

      modeCameraActiveRef.current = true;
      if (!actionFocusRef.current || actionFocusRef.current.priority !== 'combat' || actionFocusRef.current.returning) {
        actionFocusRef.current = null;
        camTransitionRef.current = {
          goalPos,
          goalTarget,
          active: true,
          allowFreeAzimuth: true,
        };
      }
      return;
    }

    const modoCarrilesPropios =
      modo.tipo === 'DESPLEGAR' ||
      modo.tipo === 'HADA' ||
      modo.tipo === 'TRIBUTO' ||
      modo.tipo === 'TRASCENDER_CARTA' ||
      modo.tipo === 'JOYA' ||
      modo.tipo === 'PRESTADA';
    const modoCarrilesRival = modo.tipo === 'ARIETE' || modo.tipo === 'SOPOR';

    if (modoCarrilesPropios || modoCarrilesRival) {
      const targetPreset = modoCarrilesRival ? CAMARA_CARRILES_RIVAL : CAMARA_CARRILES_PROPIOS;
      modeCameraActiveRef.current = true;
      if (!actionFocusRef.current || actionFocusRef.current.priority !== 'combat' || actionFocusRef.current.returning) {
        actionFocusRef.current = null;
        camTransitionRef.current = {
          goalPos: new THREE.Vector3(...targetPreset.pos),
          goalTarget: new THREE.Vector3(...targetPreset.target),
          active: true,
          allowFreeAzimuth: false,
        };
      }
      return;
    }

    if (modeCameraActiveRef.current && modo.tipo === 'NINGUNO') {
      modeCameraActiveRef.current = false;
      if (!actionFocusRef.current) {
        const base = PRESETS_CAMARA[presetRef.current];
        camTransitionRef.current = {
          goalPos: new THREE.Vector3(...base.pos),
          goalTarget: new THREE.Vector3(...base.target),
          active: true,
          allowFreeAzimuth: false,
        };
      }
    }
  }, [modo.tipo, uidUnidadSeleccionada]);

  const tributosAtaque = useMemo(
    () =>
      humano.mano
        .map((id, indice) => ({ id, indice }))
        .filter((x) => x.id === 'aumento'),
    [humano.mano]
  );
  const tributosDefensa = useMemo(
    () =>
      humano.mano
        .map((id, indice) => ({ id, indice }))
        .filter((x) => x.id === 'proteccion'),
    [humano.mano]
  );

  useEffect(() => {
    if (!esMiTurno && edificioAbierto) {
      setEdificioAbierto(null);
    }
  }, [esMiTurno, edificioAbierto]);

  // Spawner de efectos de impacto (anillo expansivo, chispas, arco de tajo, texto `-X`)
  const spawnImpactBurst = (
    pos: THREE.Vector3,
    colorHex: number,
    danio: number,
    esMuerte: boolean,
    withSlash: boolean,
    slashAngleY = 0
  ) => {
    const vfx = vfxGroupRef.current;
    if (!vfx) return;
    const now = performance.now();

    // Esfera de destello de impacto (hit-flash dramático)
    const flash = new THREE.Mesh(
      new THREE.SphereGeometry(esMuerte ? 0.85 : 0.56, 12, 10),
      new THREE.MeshBasicMaterial({
        color: esMuerte ? 0xff9e9e : 0xfff8d6,
        transparent: true,
        opacity: 0.92,
        depthWrite: false,
      })
    );
    flash.position.set(pos.x, 1.05, pos.z);
    vfx.add(flash);
    effectsRef.current.push({
      kind: 'flash',
      mesh: flash,
      startedAt: now,
      durationMs: esMuerte ? 240 : 165,
      baseScale: esMuerte ? 2.6 : 1.75,
    });

    // Doble anillo expansivo en el suelo (onda rápida + onda amplia)
    [0, 1].forEach((ri) => {
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.24, ri === 0 ? 0.58 : 0.42, 28),
        new THREE.MeshBasicMaterial({
          color: ri === 0 ? (esMuerte ? 0xff4d4d : colorHex) : 0xf5d0fe,
          transparent: true,
          opacity: ri === 0 ? 0.96 : 0.78,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(pos.x, 0.14 + ri * 0.06, pos.z);
      vfx.add(ring);
      effectsRef.current.push({
        kind: 'ring',
        mesh: ring,
        startedAt: now + ri * 55,
        durationMs: esMuerte ? 560 + ri * 90 : 400 + ri * 70,
        baseScale: esMuerte ? 3.5 + ri * 0.9 : 2.3 + ri * 0.7,
      });
    });

    // Doble arco de tajo cruzado (estilo Persona 3 dramático)
    if (withSlash) {
      [0, 1].forEach((si) => {
        const slash = buildSlashArc(si === 0 ? (esMuerte ? 0xff4757 : colorHex) : 0xfff8d6);
        slash.position.set(pos.x, 1.08 + si * 0.12, pos.z);
        slash.rotation.set(si === 0 ? 0.25 : -0.35, slashAngleY + si * 0.6, si === 0 ? -0.45 : 0.85);
        vfx.add(slash);
        effectsRef.current.push({
          kind: 'slash',
          mesh: slash,
          startedAt: now + si * 40,
          durationMs: 320,
          baseScale: esMuerte ? 1.85 : 1.5,
        });
      });
    }

    // Chispas volando en 3D
    const sparkCount = esMuerte ? 16 : 10;
    const sparkGeo = new THREE.OctahedronGeometry(0.115, 0);
    for (let i = 0; i < sparkCount; i++) {
      const sparkMat = new THREE.MeshBasicMaterial({
        color: i % 3 === 0 ? 0xfff5c0 : i % 3 === 1 ? colorHex : 0xe879f9,
        transparent: true,
        opacity: 1,
      });
      const spark = new THREE.Mesh(sparkGeo.clone(), sparkMat);
      spark.position.set(pos.x, 1.05, pos.z);
      const angle = (i / sparkCount) * Math.PI * 2 + Math.random() * 0.35;
      const spd = 2.9 + Math.random() * 3.4;
      vfx.add(spark);
      effectsRef.current.push({
        kind: 'spark',
        mesh: spark,
        velocity: new THREE.Vector3(
          Math.cos(angle) * spd,
          3.2 + Math.random() * 2.8,
          Math.sin(angle) * spd
        ),
        startedAt: now,
        durationMs: 460 + Math.random() * 200,
      });
    }

    // Número flotante de daño (`-6`, `-3`, `KO`) con rebote pop
    const label = esMuerte ? `☠ -${danio} KO` : danio > 0 ? `-${danio}` : 'BLOQ';
    const textSprite = buildDamageNumberSprite(
      label,
      esMuerte ? '#ff4d6d' : danio > 0 ? '#ffe066' : '#93c5fd'
    );
    textSprite.position.set(pos.x, 2.7, pos.z);
    vfx.add(textSprite);
    effectsRef.current.push({
      kind: 'text',
      mesh: textSprite,
      startedAt: now,
      durationMs: esMuerte ? 1350 : 900,
      baseScale: esMuerte ? 1.4 : 1.05,
    });

    // Secuencia dramática de muerte: pilar de alma, fragmentos cayendo y estallido espectral
    if (esMuerte) {
      const deathColor = colorHex === 0xff4d6d ? 0xff3355 : 0xff6b81;
      const pillar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.92, 6.2, 16, 1, true),
        new THREE.MeshBasicMaterial({
          color: deathColor,
          transparent: true,
          opacity: 0.72,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      pillar.position.set(pos.x, 3.1, pos.z);
      vfx.add(pillar);
      effectsRef.current.push({
        kind: 'pillar',
        mesh: pillar,
        startedAt: now,
        durationMs: 1150,
        baseScale: 1,
      });

      const shardGeo = new THREE.OctahedronGeometry(0.24, 0);
      for (let si = 0; si < 12; si++) {
        const shardMat = new THREE.MeshBasicMaterial({
          color: si % 3 === 0 ? 0xffffff : si % 3 === 1 ? deathColor : 0x991b1b,
          transparent: true,
          opacity: 0.95,
          depthWrite: false,
        });
        const shard = new THREE.Mesh(shardGeo.clone(), shardMat);
        shard.position.set(
          pos.x + (Math.random() - 0.5) * 0.55,
          0.7 + Math.random() * 1.1,
          pos.z + (Math.random() - 0.5) * 0.55
        );
        const ang = (si / 12) * Math.PI * 2 + Math.random() * 0.4;
        const spd = 1.6 + Math.random() * 2.4;
        vfx.add(shard);
        effectsRef.current.push({
          kind: 'shard',
          mesh: shard,
          velocity: new THREE.Vector3(
            Math.cos(ang) * spd,
            4.2 + Math.random() * 3.1,
            Math.sin(ang) * spd
          ),
          startedAt: now,
          durationMs: 1050 + Math.random() * 250,
        });
      }
    }
  };

  /** Dibuja un rayo/rastro luminoso claro conectando al atacante con la carta caída y resalta al atacante. */
  const spawnKillerLink = (
    fromPos: THREE.Vector3,
    toPos: THREE.Vector3,
    atacanteEsRival: boolean
  ) => {
    const vfx = vfxGroupRef.current;
    if (!vfx) return;
    const now = performance.now();
    const beamColor = atacanteEsRival ? 0xff4d6d : 0xfacc15;
    const mid = new THREE.Vector3().lerpVectors(fromPos, toPos, 0.5);
    mid.y += 2.35;
    const curve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(fromPos.x, 1.35, fromPos.z),
      mid,
      new THREE.Vector3(toPos.x, 1.15, toPos.z)
    );
    const beam = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 22, 0.095, 8, false),
      new THREE.MeshBasicMaterial({
        color: beamColor,
        transparent: true,
        opacity: 0.95,
        depthWrite: false,
      })
    );
    beam.renderOrder = 25;
    vfx.add(beam);
    effectsRef.current.push({
      kind: 'beam',
      mesh: beam,
      startedAt: now,
      durationMs: 1650,
    });

    // Anillo pulsante brillante alrededor del atacante para identificarlo de un vistazo
    const killerRing = new THREE.Mesh(
      new THREE.RingGeometry(0.75, 1.12, 32),
      new THREE.MeshBasicMaterial({
        color: beamColor,
        transparent: true,
        opacity: 0.95,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    killerRing.rotation.x = -Math.PI / 2;
    killerRing.position.set(fromPos.x, 0.14, fromPos.z);
    vfx.add(killerRing);
    effectsRef.current.push({
      kind: 'ring',
      mesh: killerRing,
      startedAt: now,
      durationMs: 1650,
      baseScale: 1.55,
    });
  };

  /** Efecto de derrumbe parcial del castillo al recibir daño: sacudida, hundimiento y escombros/polvo. */
  const triggerCastleCrumble = (defensorIdx: 0 | 1, danio: number) => {
    const vfx = vfxGroupRef.current;
    const castle = castlesRef.current[defensorIdx];
    const now = performance.now();
    const castleZ = defensorIdx === 0 ? 7.45 : -7.45;
    castleCrumbleRef.current = {
      idx: defensorIdx,
      startedAt: now,
      durationMs: 2450,
      baseY: castle ? castle.position.y : 0,
      baseRotZ: castle ? castle.rotation.z : 0,
    };
    if (!vfx) return;
    const rubbleCount = Math.min(20, 12 + Math.max(0, danio) * 2);
    const stoneColors = [0x9ca3af, 0x6b7280, 0x78716c, 0xd6d3d1];
    for (let i = 0; i < rubbleCount; i++) {
      const sz = 0.14 + Math.random() * 0.22;
      const chunk = new THREE.Mesh(
        new THREE.BoxGeometry(sz * (0.8 + Math.random() * 0.5), sz * 0.72, sz * (0.7 + Math.random() * 0.5)),
        new THREE.MeshStandardMaterial({
          color: stoneColors[i % stoneColors.length],
          roughness: 0.92,
          metalness: 0.05,
          transparent: true,
          opacity: 1,
        })
      );
      chunk.position.set(
        (Math.random() - 0.5) * 2.8,
        1.4 + Math.random() * 2.9,
        castleZ + (defensorIdx === 0 ? -0.9 : 0.9) + (Math.random() - 0.5) * 0.7
      );
      vfx.add(chunk);
      const dirZ = defensorIdx === 0 ? -1 : 1;
      effectsRef.current.push({
        kind: 'rubble',
        mesh: chunk,
        velocity: new THREE.Vector3(
          (Math.random() - 0.5) * 3.8,
          2.1 + Math.random() * 3.1,
          dirZ * (1.2 + Math.random() * 2.4)
        ),
        startedAt: now + Math.random() * 160,
        durationMs: 1450 + Math.random() * 520,
      });
    }
    if (settingsRef.current.particulasActivas) {
      for (let d = 0; d < 8; d++) {
        const puff = new THREE.Mesh(
          new THREE.SphereGeometry(0.45 + Math.random() * 0.35, 10, 8),
          new THREE.MeshBasicMaterial({
            color: d % 2 === 0 ? 0xd6d3d1 : 0xa8a29e,
            transparent: true,
            opacity: 0.58,
            depthWrite: false,
          })
        );
        puff.position.set(
          (Math.random() - 0.5) * 2.9,
          0.4 + Math.random() * 1.1,
          castleZ + (defensorIdx === 0 ? -0.8 : 0.8)
        );
        vfx.add(puff);
        effectsRef.current.push({
          kind: 'dust',
          mesh: puff,
          velocity: new THREE.Vector3((Math.random() - 0.5) * 0.9, 0.75 + Math.random() * 0.85, (Math.random() - 0.5) * 0.6),
          startedAt: now + d * 45,
          durationMs: 1400 + Math.random() * 450,
          baseScale: 2.3,
        });
      }
    }
  };

  // Dispara animación de combate 3D con cola (sin cortar nunca una animación en curso)
  useEffect(() => {
    const playAttack = (ad: NonNullable<EstadoPartida['ataqueDirecto']>) => {
      const vfx = vfxGroupRef.current;
      if (!vfx) return;

      const esSolarAtq = !ad.esRival
        ? NATURALEZA_LIDER[humano.lider] === 'Día'
        : NATURALEZA_LIDER[rival.lider] === 'Día';
      const castleFallbackZ = ad.defensorIndice === 1 ? -7.45 : 7.45;
      const attackerFallbackZ = ad.esRival ? -2.25 : 2.25;

      const fromPos = (
        unitPositionsRef.current.get(ad.atacanteUid) ??
        new THREE.Vector3(0, 0, attackerFallbackZ)
      ).clone();

      const resolverDestino = (uid: string | null): THREE.Vector3 => {
        if (!uid) return new THREE.Vector3(0, 0, castleFallbackZ);
        return (
          unitPositionsRef.current.get(uid) ?? new THREE.Vector3(0, 0, castleFallbackZ)
        ).clone();
      };

      const now = performance.now();
      const esHada =
        ad.atacanteId === 'helia' ||
        ad.atacanteId === 'brisol' ||
        ad.atacanteId === 'nyra' ||
        ad.atacanteId === 'lunet';

      const aliveNow = new Set<string>();
      humano.soldados.forEach((s) => aliveNow.add(s.uid));
      humano.defensas.forEach((d) => {
        if (d.pv > 0) aliveNow.add(d.uid);
      });
      rival.soldados.forEach((s) => aliveNow.add(s.uid));
      rival.defensas.forEach((d) => {
        if (d.pv > 0) aliveNow.add(d.uid);
      });

      const primaryDied = Boolean(
        ad.objetivoUid && (!aliveNow.has(ad.objetivoUid) || (ad.esMuerte && ad.objetivoSecundarioUid === undefined))
      );
      const secondaryDied = Boolean(
        ad.objetivoSecundarioUid && !aliveNow.has(ad.objetivoSecundarioUid)
      );
      const anyDeath = primaryDied || secondaryDied || ad.esMuerte;

      // Mostrar vínculo visual atacante -> víctima y banner claro de eliminación cuando muere una carta
      if (anyDeath && (ad.objetivoUid || ad.objetivoSecundarioUid)) {
        const deadUid = primaryDied ? ad.objetivoUid : secondaryDied ? ad.objetivoSecundarioUid ?? null : ad.objetivoUid;
        if (deadUid) {
          const deadMeta = unitMetaRef.current.get(deadUid);
          const killerMeta = unitMetaRef.current.get(ad.atacanteUid);
          const natAtq = ad.esRival ? NATURALEZA_LIDER[rival.lider] : NATURALEZA_LIDER[humano.lider];
          const killerName = ad.esTorreAuto
            ? 'Torre vigía'
            : killerMeta?.nombre ?? nombreCarta(ad.atacanteId, natAtq);
          const deadName = deadMeta?.nombre ?? 'Unidad';
          const deadDmg = deadUid === ad.objetivoSecundarioUid ? (ad.danioSecundario ?? ad.danio) : ad.danio;
          const deadPos = resolverDestino(deadUid);

          spawnKillerLink(fromPos, deadPos, ad.esRival);
          if (primaryDied && secondaryDied && ad.objetivoSecundarioUid) {
            spawnKillerLink(fromPos, resolverDestino(ad.objetivoSecundarioUid), ad.esRival);
          }

          const entry: KillFeedEntry = {
            uid: ad.uid,
            atacanteId: ad.atacanteId,
            atacanteNombre: killerName,
            atacanteEsRival: ad.esRival,
            victimaId: deadMeta?.idCarta ?? null,
            victimaNombre: deadName,
            victimaEsRival: ad.defensorIndice === 1,
            danio: deadDmg,
            esTorreAuto: ad.esTorreAuto,
          };
          setUltimoKO(entry);
          if (timerKillFeedRef.current !== null) {
            window.clearTimeout(timerKillFeedRef.current);
          }
          timerKillFeedRef.current = window.setTimeout(() => {
            setUltimoKO((curr) => (curr && curr.uid === entry.uid ? null : curr));
          }, 3800);
        }
      }

      const esResucitadora = ad.atacanteId === 'resucitadora';
      const esRango = Boolean(
        ad.esTorreAuto || ad.esProyectil || ad.atacanteId === 'lancero' || esHada || esResucitadora
      );
      const targetPos =
        ad.lluviaCarril !== undefined
          ? new THREE.Vector3(LANES_X[ad.lluviaCarril], 0, ad.defensorIndice === 1 ? -3.0 : 3.0)
          : resolverDestino(ad.objetivoUid);
      const baseRotY = ad.esRival ? Math.PI : 0;
      const dx = targetPos.x - fromPos.x;
      const dz = targetPos.z - fromPos.z;
      const dist = Math.max(0.01, Math.hypot(dx, dz));
      const attackRotY = Math.atan2(dx, dz);
      const combatNow = combatClockMsRef.current;

      if (esRango) {
        // === PROYECTIL: TORRE, ARQUERO/GEMELOS, LLUVIA DE FLECHAS, HADA O RESUCITADORA ===
        const launch = (targetUid: string | null, dmg: number, esMuerte: boolean, delayOffsetMs = 0) => {
          const toPos = resolverDestino(targetUid);
          const targetMeta = targetUid ? unitMetaRef.current.get(targetUid) : undefined;
          const targetEsAerea = Boolean(targetMeta && esVoladora(targetMeta.idCarta));
          const start = new THREE.Vector3(
            fromPos.x,
            ad.esTorreAuto ? 2.45 : esResucitadora ? 2.85 : esHada ? 2.65 : 1.28,
            fromPos.z
          );
          const end = new THREE.Vector3(toPos.x, targetUid ? (targetEsAerea ? 2.55 : 1.2) : 2.35, toPos.z);
          const mesh = ad.esTorreAuto
            ? buildTowerBoltProjectile(esSolarAtq)
            : esHada || esResucitadora
              ? buildFairyBoltProjectile(esResucitadora ? false : esSolarAtq)
              : buildArrowProjectile(esSolarAtq, Boolean(ad.esGemelosDividido));
          if (esResucitadora) {
            mesh.scale.setScalar(1.38);
          }
          mesh.position.copy(start);
          vfx.add(mesh);

          const launchDelay = ad.esTorreAuto ? 0 : esResucitadora ? 1120 : esHada ? 1050 : 1820;
          projectilesRef.current.push({
            mesh,
            from: start,
            to: end,
            startedAt: combatNow + launchDelay + delayOffsetMs,
            durationMs: ad.esTorreAuto ? 900 : esResucitadora ? 1020 : esHada ? 980 : 960,
            arcHeight: ad.esTorreAuto ? 0.55 : esResucitadora ? 1.35 : esHada ? 1.85 : 2.15,
            targetUid,
            danio: dmg,
            esMuerte,
            colorHex: ad.esTorreAuto
              ? esSolarAtq
                ? 0xffb347
                : 0x60a5fa
              : esResucitadora
                ? 0x5eead4
                : esHada
                  ? esSolarAtq
                    ? 0xffcb66
                    : 0x7dd3fc
                  : ad.esGemelosDividido
                    ? 0xfacc15
                    : 0xffb347,
            esHada: esHada || esResucitadora || Boolean(ad.esTorreAuto),
            esTorreAuto: ad.esTorreAuto,
          });
        };

        if (ad.lluviaCarril !== undefined) {
          const allTargets: string[] = [];
          if (ad.objetivoUid) allTargets.push(ad.objetivoUid);
          if (ad.objetivoSecundarioUid) allTargets.push(ad.objetivoSecundarioUid);
          if (ad.objetivosExtraUids) allTargets.push(...ad.objetivosExtraUids);
          allTargets.forEach((uidT, iT) => {
            launch(uidT, ad.danio, !aliveNow.has(uidT), iT * 100);
          });
          // Cortina de flechas cayendo del cielo a lo largo de todo el carril
          const laneX = LANES_X[ad.lluviaCarril];
          const baseZ = ad.defensorIndice === 1 ? -3.0 : 3.0;
          for (let k = 0; k < 6; k++) {
            const offX = ((k % 3) - 1) * 0.9;
            const offZ = (k < 3 ? -1.15 : 1.05) + (k % 2) * 0.35;
            const skyFrom = new THREE.Vector3(laneX + offX * 0.8, 9.2 + (k % 2) * 1.1, baseZ + offZ - (ad.esRival ? 1.5 : -1.5));
            const skyTo = new THREE.Vector3(laneX + offX, 0.25, baseZ + offZ);
            const arrMesh = buildArrowProjectile(esSolarAtq, true);
            arrMesh.position.copy(skyFrom);
            vfx.add(arrMesh);
            projectilesRef.current.push({
              mesh: arrMesh,
              from: skyFrom,
              to: skyTo,
              startedAt: combatNow + 1450 + k * 90,
              durationMs: 720,
              arcHeight: 0.4,
              targetUid: null,
              danio: 0,
              esMuerte: false,
              colorHex: 0xfacc15,
              esHada: false,
              esTorreAuto: true,
            });
          }
        } else {
          launch(ad.objetivoUid, ad.danio, primaryDied, 0);
          if (ad.objetivoSecundarioUid !== undefined) {
            launch(
              ad.objetivoSecundarioUid,
              ad.danioSecundario ?? ad.danio,
              secondaryDied,
              180
            );
          }
        }

        if (!ad.esTorreAuto) {
          castAnimRef.current = {
            attackerUid: ad.atacanteUid,
            attackerId: ad.atacanteId,
            baseRotY,
            attackRotY,
            startedAt: combatNow,
            durationMs: esResucitadora ? 3080 : esHada ? 3050 : 3250,
          };
        }
      } else {
        // === COMBATE CUERPO A CUERPO REALISTA POR PERSONAJE (CAMPEÓN, GUARDIÁN, ORIN) ===
        const stopDist = ad.objetivoUid ? (ad.atacanteId === 'orin' ? 1.6 : 1.44) : 2.45;
        const dashTarget = new THREE.Vector3(
          targetPos.x - (dx / dist) * Math.min(stopDist, dist * 0.38),
          0,
          targetPos.z - (dz / dist) * Math.min(stopDist, dist * 0.38)
        );
        const duracionMs =
          ad.atacanteId === 'campeon'
            ? 3250
            : ad.atacanteId === 'guardian'
              ? 3150
              : ad.atacanteId === 'orin'
                ? 3380
                : 3050;

        meleeAnimRef.current = {
          attackerUid: ad.atacanteUid,
          attackerId: ad.atacanteId,
          targetUid: ad.objetivoUid,
          from: fromPos,
          to: dashTarget,
          baseRotY,
          attackRotY,
          startedAt: combatNow,
          durationMs: duracionMs,
          impactFired: false,
          danio: ad.danio,
          esMuerte: primaryDied,
          esSolar: esSolarAtq,
        };
      }

      // Cámara cinematográfica 3/4: más lejana y elevada cuando ataca el rival
      if (settingsRef.current.camaraDinamica && !settingsRef.current.reducirAnimaciones) {
        const midX = THREE.MathUtils.clamp((fromPos.x + targetPos.x) * 0.5, -4.6, 4.6);
        const midZ = THREE.MathUtils.clamp((fromPos.z + targetPos.z) * 0.5, -6.2, 6.2);
        const span = Math.hypot(targetPos.x - fromPos.x, targetPos.z - fromPos.z);
        const sideSign = midX >= 0 ? -1 : 1;
        const isMelee = !esRango;
        const atacaCastilloPropio = ad.defensorIndice === 0 && !ad.objetivoUid;
        const extraDistRival = ad.esRival ? 4.4 : 0;
        const extraHRival = ad.esRival ? 2.1 : 0;

        let focusTarget: THREE.Vector3;
        let focusPos: THREE.Vector3;
        if (atacaCastilloPropio) {
          focusTarget = new THREE.Vector3(midX * 0.3, 1.35, 5.8);
          focusPos = new THREE.Vector3(sideSign * 9.2, 6.4, 1.8);
        } else {
          const zoomDist = THREE.MathUtils.clamp(
            (isMelee ? 4.6 + span * 0.28 : 6.4 + span * 0.34) + extraDistRival,
            4.8,
            14.8
          );
          focusTarget = new THREE.Vector3(
            isMelee ? THREE.MathUtils.lerp(fromPos.x, targetPos.x, 0.56) : midX,
            isMelee ? 1.2 : 1.38,
            isMelee ? THREE.MathUtils.lerp(fromPos.z, targetPos.z, 0.56) : midZ
          );
          const rawPos = new THREE.Vector3(
            THREE.MathUtils.clamp(
              focusTarget.x + sideSign * ((isMelee ? 5.9 : 4.8) + (ad.esRival ? 2.0 : 0)),
              -13.2,
              13.2
            ),
            (isMelee ? 3.7 : 4.5) + extraHRival,
            THREE.MathUtils.clamp(focusTarget.z + zoomDist, 0.8, 19.4)
          );
          focusPos = evitarCastilloJugador(rawPos, focusTarget, sideSign);
        }
        camTransitionRef.current.active = false;
        actionFocusRef.current = {
          goalPos: focusPos,
          goalTarget: focusTarget,
          holdUntilMs: now + (isMelee ? 4150 : ad.atacanteId === 'lancero' ? 3950 : 3580),
          returning: false,
          priority: 'combat',
        };
      }
    };

    playAttackRef.current = playAttack;

    const ad = estado.ataqueDirecto;
    if (!ad || ad.uid === lastAttackUidRef.current) return;
    lastAttackUidRef.current = ad.uid;

    // Encolar si ya hay una animación principal corriendo para no cortarla jamás
    if (!ad.esTorreAuto && (meleeAnimRef.current || castAnimRef.current)) {
      attackQueueRef.current.push(ad);
      return;
    }
    playAttack(ad);
  }, [estado.ataqueDirecto, humano.lider, rival.lider]);

  // Animaciones de despliegue 3D + acercamiento suave cuando aparecen unidades nuevas
  useEffect(() => {
    const allUnits: { uid: string; id: IdCarta; carril: Carril; esRival: boolean; esDefensa: boolean }[] = [];
    for (const s of humano.soldados) allUnits.push({ uid: s.uid, id: s.id, carril: s.carril, esRival: false, esDefensa: false });
    for (const d of humano.defensas) allUnits.push({ uid: d.uid, id: d.id, carril: d.carril, esRival: false, esDefensa: true });
    for (const s of rival.soldados) allUnits.push({ uid: s.uid, id: s.id, carril: s.carril, esRival: true, esDefensa: false });
    for (const d of rival.defensas) allUnits.push({ uid: d.uid, id: d.id, carril: d.carril, esRival: true, esDefensa: true });

    const prev = knownUnitUidsRef.current;
    const nextSet = new Set(allUnits.map((u) => u.uid));
    knownUnitUidsRef.current = nextSet;

    if (!prev) return;
    const nuevas = allUnits.filter((u) => !prev.has(u.uid));
    if (nuevas.length === 0) return;

    const nowMs = performance.now();
    const vfx = vfxGroupRef.current;
    if (!settingsRef.current.reducirAnimaciones) {
      for (const n of nuevas) {
        const esAerea = !n.esDefensa && esVoladora(n.id);
        spawnAnimsRef.current.set(n.uid, {
          startedAt: nowMs,
          durationMs: esAerea ? 960 : n.esDefensa ? 900 : 820,
          esAerea,
          esDefensa: n.esDefensa,
        });
        if (vfx) {
          const knownP = unitPositionsRef.current.get(n.uid);
          const sx = knownP ? knownP.x : LANES_X[n.carril];
          const sz = knownP ? knownP.z : n.esRival ? (n.esDefensa ? -5.1 : -2.6) : (n.esDefensa ? 5.1 : 2.6);
          const sColor = n.esDefensa ? 0x93c5fd : esAerea ? 0x67e8f9 : 0xfde047;
          const ring = new THREE.Mesh(
            new THREE.RingGeometry(0.35, 0.72, 28),
            new THREE.MeshBasicMaterial({
              color: sColor,
              transparent: true,
              opacity: 0.92,
              side: THREE.DoubleSide,
              depthWrite: false,
            })
          );
          ring.rotation.x = -Math.PI / 2;
          ring.position.set(sx, 0.12, sz);
          vfx.add(ring);
          effectsRef.current.push({
            kind: 'ring',
            mesh: ring,
            startedAt: nowMs,
            durationMs: 760,
            baseScale: esAerea ? 2.8 : 2.4,
          });
        }
      }
    }

    if (!settingsRef.current.camaraDinamica || settingsRef.current.reducirAnimaciones) return;
    if (actionFocusRef.current && actionFocusRef.current.priority === 'combat' && !actionFocusRef.current.returning) {
      return;
    }

    const nueva = nuevas[0];
    const knownPos = unitPositionsRef.current.get(nueva.uid);
    const ux = knownPos ? knownPos.x : LANES_X[nueva.carril];
    const uz = knownPos ? knownPos.z : nueva.esRival ? (nueva.esDefensa ? -5.1 : -2.6) : (nueva.esDefensa ? 5.1 : 2.6);
    const sideSign = ux >= 0 ? -1 : 1;

    const focusTarget = new THREE.Vector3(THREE.MathUtils.clamp(ux, -4.8, 4.8), 1.0, THREE.MathUtils.clamp(uz, -5.8, 5.8));
    const rawPos = new THREE.Vector3(
      THREE.MathUtils.clamp(ux + sideSign * (nueva.esDefensa ? 4.4 : 2.6), -10.0, 10.0),
      nueva.esDefensa ? 6.6 : 5.8,
      THREE.MathUtils.clamp(nueva.esDefensa && !nueva.esRival ? uz - 0.6 : uz + 6.4, 2.2, 13.8)
    );
    const focusPos = evitarCastilloJugador(rawPos, focusTarget, sideSign);

    camTransitionRef.current.active = false;
    actionFocusRef.current = {
      goalPos: focusPos,
      goalTarget: focusTarget,
      holdUntilMs: performance.now() + 980,
      returning: false,
      priority: 'summon',
    };
  }, [humano.soldados, humano.defensas, rival.soldados, rival.defensas]);

  // Cancelar zoom activo si el usuario desactiva cámara dinámica
  useEffect(() => {
    if (!camaraDinamica && actionFocusRef.current) {
      actionFocusRef.current = null;
      camTransitionRef.current = {
        goalPos: new THREE.Vector3(...PRESETS_CAMARA[presetRef.current].pos),
        goalTarget: new THREE.Vector3(...PRESETS_CAMARA[presetRef.current].target),
        active: true,
      };
    }
  }, [camaraDinamica]);

  // Cambiar cámara con transición suave
  const aplicarPreset = (p: PresetCamara) => {
    setPreset(p);
    presetRef.current = p;
    modeCameraActiveRef.current = false;
    actionFocusRef.current = null;
    camTransitionRef.current = {
      goalPos: new THREE.Vector3(...PRESETS_CAMARA[p].pos),
      goalTarget: new THREE.Vector3(...PRESETS_CAMARA[p].target),
      active: true,
    };
  };

  // Inicialización única de la escena Three.js
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setSinWebGL(true);
      return;
    }

    const gl = renderer.getContext();
    let isSoftwareGl = false;
    try {
      const dbg = gl.getExtension('WEBGL_debug_renderer_info');
      const rendererStr = dbg
        ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL))
        : String(gl.getParameter(gl.RENDERER));
      isSoftwareGl = /SwiftShader|llvmpipe|Software/i.test(rendererStr);
    } catch {
      isSoftwareGl = false;
    }

    renderer.setPixelRatio(
      isSoftwareGl
        ? 1
        : Math.min(window.devicePixelRatio || 1, settingsRef.current.particulasActivas ? 1.5 : 1.25)
    );
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = EXPOSICION_POR_BRILLO[settingsRef.current.brilloEscena].exposure;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    rendererRef.current = renderer;

    const w = Math.max(container.clientWidth, 200);
    const h = Math.max(container.clientHeight, 200);
    renderer.setSize(w, h);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.touchAction = 'none';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x162247);
    scene.fog = new THREE.FogExp2(0x162247, 0.0155);
    sceneRef.current = scene;

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(44, w / h, 0.5, 140);
    camera.position.set(...PRESETS_CAMARA.tactica.pos);
    cameraRef.current = camera;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...PRESETS_CAMARA.tactica.target);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minPolarAngle = 0.42;
    controls.maxPolarAngle = 1.22;
    controls.minAzimuthAngle = -1.1;
    controls.maxAzimuthAngle = 1.1;
    controls.minDistance = 5.5;
    controls.maxDistance = 30;
    controls.enablePan = false;
    controls.update();
    controlsRef.current = controls;

    const stopCamTransition = () => {
      camTransitionRef.current.active = false;
      actionFocusRef.current = null;
    };
    controls.addEventListener('start', stopCamTransition);

    // Iluminación atmosférica equilibrada (sin quemar blancos ni dorados)
    const initLightScale = EXPOSICION_POR_BRILLO[settingsRef.current.brilloEscena].lightScale;
    const hemi = new THREE.HemisphereLight(0xd8e6ff, 0x2c1b33, 0.78 * initLightScale);
    scene.add(hemi);
    hemiLightRef.current = hemi;

    const key = new THREE.DirectionalLight(0xffebc2, 1.85 * initLightScale);
    key.position.set(12, 24, 13);
    if (!isSoftwareGl) {
      key.castShadow = true;
      key.shadow.mapSize.set(1024, 1024);
      key.shadow.camera.near = 2;
      key.shadow.camera.far = 58;
      key.shadow.camera.left = -18;
      key.shadow.camera.right = 18;
      key.shadow.camera.top = 18;
      key.shadow.camera.bottom = -18;
      key.shadow.bias = -0.0005;
    }
    scene.add(key);
    keyLightRef.current = key;

    const rim = new THREE.DirectionalLight(0x88b8f0, 0.85 * initLightScale);
    rim.position.set(-11, 14, -14);
    scene.add(rim);
    rimLightRef.current = rim;

    const riverLight = new THREE.PointLight(0x9333ea, 4.2 * initLightScale, 20, 1.45);
    riverLight.position.set(0, 2.2, 0);
    scene.add(riverLight);
    riverLightRef.current = riverLight;

    const altarLeftLight = new THREE.PointLight(0xf5a642, 3.4 * initLightScale, 16, 1.45);
    altarLeftLight.position.set(-10.2, 5.2, 0);
    scene.add(altarLeftLight);
    altarLeftLightRef.current = altarLeftLight;

    const altarRightLight = new THREE.PointLight(0x70c4f0, 3.4 * initLightScale, 16, 1.45);
    altarRightLight.position.set(10.2, 5.2, 0);
    scene.add(altarRightLight);
    altarRightLightRef.current = altarRightLight;

    const mats = createSharedSceneMats();
    matsRef.current = mats;

    const stars = crearCieloEstrellado();
    stars.visible = settingsRef.current.particulasActivas;
    scene.add(stars);
    starsRef.current = stars;

    // Isla octogonal boscosa principal con terraza central de combate ligeramente elevada (evita Z-fighting)
    const outerGroundMat = new THREE.MeshStandardMaterial({
      color: 0x294a36,
      roughness: 0.94,
      metalness: 0.04,
    });
    outerGroundMatRef.current = outerGroundMat;

    const octagonSlab = new THREE.Mesh(
      new THREE.CylinderGeometry(15.2, 15.55, 0.86, 8),
      outerGroundMat
    );
    octagonSlab.rotation.y = Math.PI / 8;
    octagonSlab.position.y = -0.47; // cara superior en y = -0.04
    octagonSlab.receiveShadow = true;
    scene.add(octagonSlab);

    const rimMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(15.68, 15.9, 0.44, 8),
      new THREE.MeshStandardMaterial({ color: 0x332d45, roughness: 0.72, metalness: 0.24 })
    );
    rimMesh.rotation.y = Math.PI / 8;
    rimMesh.position.y = -0.88;
    scene.add(rimMesh);

    const cliffBase = new THREE.Mesh(
      new THREE.ConeGeometry(15.1, 6.4, 8),
      new THREE.MeshStandardMaterial({ color: 0x1d2036, roughness: 0.94, metalness: 0.05 })
    );
    cliffBase.rotation.x = Math.PI;
    cliffBase.rotation.y = Math.PI / 8;
    cliffBase.position.y = -4.2;
    scene.add(cliffBase);

    // Arena táctica central con mapas PBR realistas (cara superior exacta y = 0.0)
    const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    const floorMaps = createArenaFloorMaps(true);
    floorMaps.map.anisotropy = maxAniso;
    floorMaps.bumpMap.anisotropy = maxAniso;
    floorMaps.roughnessMap.anisotropy = maxAniso;
    const floorMat = new THREE.MeshStandardMaterial({
      map: floorMaps.map,
      bumpMap: floorMaps.bumpMap,
      bumpScale: 0.14,
      roughnessMap: floorMaps.roughnessMap,
      roughness: 0.92,
      metalness: 0.08,
    });
    floorMatRef.current = floorMat;

    const arenaCourt = new THREE.Mesh(new THREE.BoxGeometry(15.0, 0.08, 21.4), floorMat);
    arenaCourt.position.y = -0.04;
    arenaCourt.receiveShadow = true;
    scene.add(arenaCourt);

    // Bordillo doble de piedra labrada y moldura metálica enmarcando el tablero
    const courtTrimMat = new THREE.MeshStandardMaterial({ color: 0x353048, roughness: 0.58, metalness: 0.34 });
    const courtTrim = new THREE.Mesh(new THREE.BoxGeometry(15.42, 0.065, 21.82), courtTrimMat);
    courtTrim.position.y = -0.055;
    courtTrim.receiveShadow = true;
    scene.add(courtTrim);

    const brassTrimMat = new THREE.MeshStandardMaterial({
      color: 0xc9a24b,
      roughness: 0.32,
      metalness: 0.84,
    });
    const brassTrim = new THREE.Mesh(new THREE.BoxGeometry(15.16, 0.045, 21.56), brassTrimMat);
    brassTrim.position.y = -0.042;
    scene.add(brassTrim);

    // Río mágico animado que fluye entre los dos altares griegos (puramente estético)
    const riverTex = createMagicalRiverTexture(0);
    const riverMat = new THREE.MeshBasicMaterial({
      map: riverTex,
      transparent: true,
      opacity: 0.84,
      depthWrite: false,
    });
    riverMatRef.current = riverMat;

    const riverPlane = new THREE.Mesh(new THREE.PlaneGeometry(16.4, 2.24), riverMat);
    riverPlane.rotation.x = -Math.PI / 2;
    riverPlane.position.set(0, 0.025, 0);
    riverPlane.renderOrder = 2;
    scene.add(riverPlane);

    // Bordes de espuma luminosa lavanda del río morado cósmico entre los altares
    [-1.1, 1.1].forEach((rz) => {
      const bankGlow = new THREE.Mesh(
        new THREE.PlaneGeometry(16.4, 0.16),
        new THREE.MeshBasicMaterial({
          color: 0xd975e8,
          transparent: true,
          opacity: 0.34,
          depthWrite: false,
        })
      );
      bankGlow.rotation.x = -Math.PI / 2;
      bankGlow.position.set(0, 0.032, rz);
      bankGlow.renderOrder = 3;
      scene.add(bankGlow);
    });

    // Cristales flotantes instanciados
    const crystals = crearCristalesFlotantes(true);
    crystals.visible = settingsRef.current.particulasActivas;
    scene.add(crystals);
    crystalsRef.current = crystals;

    // Grupo de decoración temática (bosque octogonal, altares, braseros, islas, astrolabio)
    const decorGroup = new THREE.Group();
    scene.add(decorGroup);
    decorGroupRef.current = decorGroup;

    // Partículas sobre el río del Equinoccio
    const riverMotes = crearParticulasRio(true);
    riverMotes.visible = settingsRef.current.particulasActivas;
    scene.add(riverMotes);
    riverMotesRef.current = riverMotes;

    // Grupo dinámico de tablero
    const boardGroup = new THREE.Group();
    scene.add(boardGroup);
    boardGroupRef.current = boardGroup;

    // Grupo de proyectiles y efectos VFX 3D
    const vfxGroup = new THREE.Group();
    scene.add(vfxGroup);
    vfxGroupRef.current = vfxGroup;

    // Raycasting de clic (ignora arrastres > 6px)
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let downX = 0;
    let downY = 0;

    const handlePointerDown = (e: PointerEvent) => {
      downX = e.clientX;
      downY = e.clientY;
    };

    const handlePointerUp = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - downX, e.clientY - downY);
      if (dist > 6) return;

      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);

      const hits = raycaster.intersectObjects(boardGroup.children, true);
      for (const hit of hits) {
        const meta = buscarHitMeta(hit.object);
        if (!meta) continue;
        const cb = callbacksRef.current;
        if (meta.kind === 'castle' && meta.jugadorIndice === 1) {
          cb.onClickPuebloRival();
          return;
        }
        if (meta.kind === 'building' && meta.jugadorIndice === 0 && meta.edificio) {
          setEdificioAbierto((prev) => (prev === meta.edificio ? null : meta.edificio!));
          return;
        }
        if (meta.kind === 'lane' && meta.carril !== undefined) {
          if (meta.jugadorIndice === 1) {
            cb.onLluviaFlechasEnCarril?.(meta.carril);
          } else {
            cb.onDesplegarEnCarril?.(meta.carril);
          }
          return;
        }
        if (meta.kind === 'unit' && meta.uid) {
          cb.onClickUnidad(meta.jugadorIndice, meta.uid, Boolean(meta.esDefensa));
          return;
        }
      }
    };

    renderer.domElement.addEventListener('pointerdown', handlePointerDown);
    renderer.domElement.addEventListener('pointerup', handlePointerUp);

    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const nw = Math.max(entry.contentRect.width, 200);
        const nh = Math.max(entry.contentRect.height, 200);
        camera.aspect = nw / nh;
        camera.updateProjectionMatrix();
        renderer.setSize(nw, nh);
      }
    });
    ro.observe(container);

    let rafId = 0;
    let alive = true;
    const clock = new THREE.Clock();
    let frameCount = 0;

    const animate = () => {
      if (!alive) return;
      rafId = requestAnimationFrame(animate);

      const dt = Math.min(clock.getDelta(), 0.05);
      if (settingsRef.current.pausado) return;
      const t = clock.elapsedTime;
      const nowMs = performance.now();
      const { particulasActivas: partOn, reducirAnimaciones: redAnim } = settingsRef.current;
      const isSlowMo = !redAnim && nowMs < slowMoUntilMsRef.current;
      const effDt = isSlowMo ? dt * 0.22 : dt;
      combatClockMsRef.current += effDt * 1000;
      const combatNow = combatClockMsRef.current;
      frameCount += 1;

      if (actionFocusRef.current) {
        const af = actionFocusRef.current;
        controls.minAzimuthAngle = -Infinity;
        controls.maxAzimuthAngle = Infinity;
        if (!af.returning) {
          camera.position.x = THREE.MathUtils.damp(camera.position.x, af.goalPos.x, 5.2, dt);
          camera.position.y = THREE.MathUtils.damp(camera.position.y, af.goalPos.y, 5.2, dt);
          camera.position.z = THREE.MathUtils.damp(camera.position.z, af.goalPos.z, 5.2, dt);
          controls.target.x = THREE.MathUtils.damp(controls.target.x, af.goalTarget.x, 5.8, dt);
          controls.target.y = THREE.MathUtils.damp(controls.target.y, af.goalTarget.y, 5.8, dt);
          controls.target.z = THREE.MathUtils.damp(controls.target.z, af.goalTarget.z, 5.8, dt);
          if (nowMs >= af.holdUntilMs) {
            af.returning = true;
          }
        } else {
          const base = PRESETS_CAMARA[presetRef.current];
          _camRetPos.set(base.pos[0], base.pos[1], base.pos[2]);
          _camRetTarget.set(base.target[0], base.target[1], base.target[2]);
          camera.position.x = THREE.MathUtils.damp(camera.position.x, _camRetPos.x, 3.8, dt);
          camera.position.y = THREE.MathUtils.damp(camera.position.y, _camRetPos.y, 3.8, dt);
          camera.position.z = THREE.MathUtils.damp(camera.position.z, _camRetPos.z, 3.8, dt);
          controls.target.x = THREE.MathUtils.damp(controls.target.x, _camRetTarget.x, 4.2, dt);
          controls.target.y = THREE.MathUtils.damp(controls.target.y, _camRetTarget.y, 4.2, dt);
          controls.target.z = THREE.MathUtils.damp(controls.target.z, _camRetTarget.z, 4.2, dt);
          if (camera.position.distanceTo(_camRetPos) < 0.09 && controls.target.distanceTo(_camRetTarget) < 0.09) {
            actionFocusRef.current = null;
            controls.minAzimuthAngle = -1.1;
            controls.maxAzimuthAngle = 1.1;
          }
        }
      } else {
        if (camTransitionRef.current.allowFreeAzimuth) {
          controls.minAzimuthAngle = -Infinity;
          controls.maxAzimuthAngle = Infinity;
        } else {
          controls.minAzimuthAngle = -1.1;
          controls.maxAzimuthAngle = 1.1;
        }
        if (camTransitionRef.current.active) {
          camera.position.lerp(camTransitionRef.current.goalPos, Math.min(1, dt * 6.5));
          controls.target.lerp(camTransitionRef.current.goalTarget, Math.min(1, dt * 6.5));
          if (
            camera.position.distanceTo(camTransitionRef.current.goalPos) < 0.06 &&
            controls.target.distanceTo(camTransitionRef.current.goalTarget) < 0.06
          ) {
            camTransitionRef.current.active = false;
          }
        }
      }
      // Acercamiento sutil de FOV durante la cámara lenta del impacto
      const targetFov = isSlowMo ? 39.2 : 44;
      if (Math.abs(camera.fov - targetFov) > 0.05) {
        camera.fov = THREE.MathUtils.damp(camera.fov, targetFov, 7.5, dt);
        camera.updateProjectionMatrix();
      }
      controls.update();

      // Pequeño punch de cámara al impactar golpe cuerpo a cuerpo
      if (cameraPunchRef.current) {
        const elapsed = (nowMs - cameraPunchRef.current.startedAt) / 260;
        if (elapsed >= 1) {
          cameraPunchRef.current = null;
        } else {
          const amp = (1 - elapsed) * cameraPunchRef.current.strength;
          camera.position.x += Math.sin(nowMs * 0.09) * amp;
          camera.position.y += Math.cos(nowMs * 0.11) * amp * 0.65;
        }
      }

      // Animación de derrumbe parcial del castillo al recibir golpe directo
      if (castleCrumbleRef.current) {
        const cc = castleCrumbleRef.current;
        const cObj = castlesRef.current[cc.idx];
        const cp = (nowMs - cc.startedAt) / cc.durationMs;
        if (cp >= 1) {
          if (cObj) {
            cObj.position.y = cc.baseY;
            cObj.position.x = 0;
            cObj.rotation.z = cc.baseRotZ;
            cObj.rotation.x = 0;
          }
          castleCrumbleRef.current = null;
        } else if (cObj) {
          const decay = 1 - cp;
          const quake = Math.sin(nowMs * 0.075) * 0.18 * decay;
          const sag = Math.sin(cp * Math.PI) * 0.28;
          cObj.position.x = quake;
          cObj.position.y = cc.baseY - sag;
          cObj.rotation.z = cc.baseRotZ + Math.sin(cp * Math.PI) * 0.048 * (cc.idx === 0 ? 1 : -1) + quake * 0.05;
          cObj.rotation.x = Math.sin(cp * Math.PI) * 0.032 * (cc.idx === 0 ? -1 : 1);
        }
      }

      // Decoraciones vivas (respetando los ajustes de partículas y animaciones)

      if (partOn && !redAnim) {
        stars.rotation.y += dt * 0.012;
        crystals.rotation.y = Math.sin(t * 0.16) * 0.09;
        crystals.position.y = Math.sin(t * 0.85) * 0.28;
      }

      if (!redAnim && riverMatRef.current?.map) {
        riverMatRef.current.map.offset.x = (riverMatRef.current.map.offset.x + dt * 0.16) % 1;
      }

      if (partOn && !redAnim && riverMotesRef.current) {
        const posArr = riverMotesRef.current.geometry.attributes.position.array as Float32Array;
        for (let i = 0; i < posArr.length; i += 3) {
          posArr[i] -= dt * 0.85;
          if (posArr[i] < -9.8) posArr[i] = 9.8;
          posArr[i + 1] += dt * 0.36;
          if (posArr[i + 1] > 2.0) posArr[i + 1] = 0.14;
        }
        riverMotesRef.current.geometry.attributes.position.needsUpdate = true;
      }

      if (!redAnim) {
        decorGroup.traverse((obj) => {
          if (partOn && obj.name === 'brazier_flame') {
            obj.scale.y = 0.88 + Math.sin(t * 11 + obj.position.x) * 0.2;
            obj.scale.x = 0.94 + Math.cos(t * 9 + obj.id) * 0.12;
          }
          if (obj.name === 'altar_rune_ring') {
            obj.rotation.z += dt * 0.32;
          }
          if (obj.name === 'astro_inner') {
            obj.rotation.x += dt * 0.35;
            obj.rotation.y += dt * 0.22;
          }
          if (obj.name === 'celestial_rays') {
            obj.rotation.z += dt * Number(obj.userData.celestialSpeed ?? 0.14);
          }
          if (obj.userData.skyIsland) {
            obj.position.y = obj.userData.baseY + Math.sin(t * 0.6 + obj.userData.phaseOffset) * 0.45;
            obj.rotation.y += dt * 0.08;
          }
        });
      }

      // Animaciones vivas sobre piezas + COREOGRAFÍA EN TIEMPO REAL POR PERSONAJE
      const melee = meleeAnimRef.current;
      const castAnim = castAnimRef.current;
      let activeMeleeDone = false;
      let activeCastDone = false;

      boardGroup.traverse((obj) => {
        if (!redAnim) {
          if (obj.name === 'crystal_orb') {
            obj.rotation.y += dt * 1.4;
            obj.position.y = 5.88 + Math.sin(t * 2.4) * 0.14;
          }
          if (obj.name === 'crystal_ring') {
            obj.rotation.z += dt * 1.1;
            obj.position.y = 5.88 + Math.sin(t * 2.4) * 0.14;
          }
          if (obj.name === 'castle_active_gem_ring') {
            const gs = 1 + Math.sin(t * 3.8) * 0.12;
            obj.scale.set(gs, gs, 1);
          }
          if (obj.name === 'floating_gem') {
            obj.rotation.y += dt * 2.1;
            obj.position.y = 0.86 + Math.sin(t * 3.0) * 0.06;
          }
          if (obj.name === 'flag') {
            obj.rotation.y = Math.sin(t * 3.2 + (obj.userData.phaseOffset ?? 0)) * 0.28;
          }
          if (obj.name === 'cape') {
            obj.rotation.x = 0.2 + Math.sin(t * 2.6 + (obj.userData.phaseOffset ?? 0)) * 0.08;
          }
          if (obj.name === 'wing_l') {
            obj.rotation.y = Math.sin(t * 17 + (obj.userData.phaseOffset ?? 0)) * 0.68;
          }
          if (obj.name === 'wing_r') {
            obj.rotation.y = -Math.sin(t * 17 + (obj.userData.phaseOffset ?? 0)) * 0.68;
          }
          if (obj.name === 'cosmic_ring') {
            obj.rotation.z += dt * 0.85;
          }
          if (obj.name === 'cosmic_star') {
            const ang = (obj.userData.starAngle ?? 0) + t * 1.65;
            obj.position.x = Math.cos(ang) * 0.62;
            obj.position.z = Math.sin(ang) * 0.62;
          }
          if (obj.name === 'cover_dome' && obj instanceof THREE.Mesh) {
            const mat = obj.material as THREE.MeshBasicMaterial;
            mat.opacity = 0.2 + Math.sin(t * 3.8) * 0.08;
          }
          if (obj.name === 'legendary_body') {
            const po = Number(obj.userData.phaseOffset ?? 0);
            obj.scale.y = 1 + Math.sin(t * 1.15 + po) * 0.044;
            obj.scale.x = 1 - Math.sin(t * 1.15 + po) * 0.015;
          }
          if (obj.name === 'legendary_tail') {
            obj.rotation.z = -1.15 + Math.sin(t * 0.95 + (obj.userData.phaseOffset ?? 0)) * 0.095;
          }
          if ((obj.name === 'ear_l' || obj.name === 'ear_r') && typeof obj.userData.baseRotZ === 'number') {
            const twitchPhase = Math.sin(t * 0.85 + (obj.name === 'ear_l' ? 0 : 1.7));
            const twitch = twitchPhase > 0.92 ? Math.sin(t * 28) * 0.12 : 0;
            obj.rotation.z = obj.userData.baseRotZ + twitch;
          }
          if (obj.name === 'legendary_aura') {
            obj.rotation.z += dt * 0.3;
            obj.position.y = 1.38 + Math.sin(t * 1.25) * 0.08;
          }
          if (obj.userData.pulse && obj instanceof THREE.Mesh) {
            const s = 1 + Math.sin(t * 4.5) * 0.07;
            obj.scale.set(s, s, 1);
          }
          if (obj.userData.hoverFairy) {
            obj.position.y = 0.18 + Math.sin(t * 3.4 + (obj.userData.phaseOffset ?? 0)) * 0.14;
          } else if (obj.name === 'unit_figure') {
            obj.scale.y = 1 + Math.sin(t * 2.2 + (obj.userData.phaseOffset ?? 0)) * 0.024;
          }
        }
        if (obj.name === 'dream_orb') {
          obj.visible = partOn;
          if (partOn && !redAnim) {
            const oi = Number(obj.userData.orbIndex ?? 0);
            const ang = t * (0.9 + oi * 0.25) + oi * ((Math.PI * 2) / 3);
            obj.position.x = 0.08 + Math.cos(ang) * (0.55 + oi * 0.16);
            obj.position.z = 0.92 + Math.sin(ang) * (0.45 + oi * 0.12);
            obj.position.y = 1.62 + oi * 0.28 + Math.sin(t * 2.1 + oi) * 0.16;
            const ds = 0.85 + Math.sin(t * 3.0 + oi * 1.4) * 0.22;
            obj.scale.setScalar(ds);
          }
        }
        if (obj.name === 'sleep_z' && obj instanceof THREE.Sprite) {
          obj.visible = partOn;
          if (partOn && !redAnim) {
            const zi = Number(obj.userData.zIndex ?? 0);
            const cycle = (t * 0.42 + zi * 0.33) % 1;
            obj.position.y = 1.35 + cycle * 1.65;
            obj.position.x = 0.28 + Math.sin(t * 1.8 + zi * 1.2) * 0.18 + cycle * 0.48;
            const zs = (0.64 - zi * 0.1) * (0.75 + Math.sin(cycle * Math.PI) * 0.4);
            obj.scale.setScalar(zs);
            (obj.material as THREE.SpriteMaterial).opacity = Math.sin(cycle * Math.PI) * 0.95;
          }
        }

        // Posición y rotación base de la pieza (respetando escala 1.18x y carril aéreo)
        if (obj.userData.unitUid && typeof obj.userData.baseX === 'number') {
          const uid = obj.userData.unitUid as string;
          const bx = obj.userData.baseX as number;
          const by = typeof obj.userData.baseY === 'number' ? obj.userData.baseY : 0;
          const bz = obj.userData.baseZ as number;
          const bScale = typeof obj.userData.baseScale === 'number' ? obj.userData.baseScale : 1;
          const bRotY = (obj.userData.baseRotY as number) ?? 0;
          const wPivot = obj.getObjectByName('weapon_pivot');

          // Parpadeo rojo de advertencia cuando una unidad o defensa tiene 1 de vida
          if (obj.userData.unitLowHp && Array.isArray(obj.userData.blinkMats)) {
            const pulse = redAnim ? 0.65 : 0.14 + Math.pow(0.5 + 0.5 * Math.sin(t * 7.2 + Number(obj.userData.phaseOffset ?? 0)), 1.6) * 0.88;
            for (const entry of obj.userData.blinkMats as {
              mat: THREE.MeshStandardMaterial;
              baseColor: number;
              baseIntensity: number;
            }[]) {
              entry.mat.emissive.setHex(0xef4444);
              entry.mat.emissiveIntensity = pulse;
            }
          }

          if (melee && melee.attackerUid === uid) {
            const p = (combatNow - melee.startedAt) / melee.durationMs;
            const dispararImpacto = (conTajo: boolean, colorOverride?: number, fuerzaCamara = 0.24) => {
              if (melee.impactFired) return;
              melee.impactFired = true;
              if (!redAnim) {
                slowMoUntilMsRef.current = nowMs + 680;
              }
              const hitPos = melee.targetUid
                ? unitPositionsRef.current.get(melee.targetUid) ?? melee.to
                : new THREE.Vector3(0, 0, melee.to.z > 0 ? 7.45 : -7.45);
              spawnImpactBurst(
                hitPos,
                colorOverride ?? (melee.esSolar ? 0xffcb66 : 0x7dd3fc),
                melee.danio,
                melee.esMuerte,
                conTajo,
                melee.attackRotY
              );
              if (melee.targetUid) {
                shakesRef.current.push({
                  uid: melee.targetUid,
                  startedAt: nowMs,
                  durationMs: melee.esMuerte ? 720 : 560,
                });
              } else {
                triggerCastleCrumble(melee.to.z > 0 ? 0 : 1, melee.danio);
              }
              cameraPunchRef.current = {
                startedAt: nowMs,
                strength: melee.esMuerte ? fuerzaCamara + 0.14 : fuerzaCamara,
              };
            };

            if (p >= 1) {
              obj.position.set(bx, by, bz);
              obj.rotation.set(0, bRotY, 0);
              obj.scale.setScalar(bScale);
              if (wPivot) {
                wPivot.rotation.x = 0;
                wPivot.rotation.z = 0;
              }
              activeMeleeDone = true;
            } else if (melee.attackerId === 'campeon') {
              // CAMPEÓN: giro suave -> caminata firme -> preparación alta -> tajo pesado (cámara lenta) -> retorno ágil
              const turnRot = lerpAngle(bRotY, melee.attackRotY, Math.min(1, p / 0.16));
              if (p < 0.44) {
                const k = easeInOutQuad(p / 0.44);
                const paso = Math.sin(k * Math.PI * 5);
                obj.position.x = THREE.MathUtils.lerp(melee.from.x, melee.to.x, k);
                obj.position.z = THREE.MathUtils.lerp(melee.from.z, melee.to.z, k);
                obj.position.y = by + Math.abs(paso) * 0.14;
                obj.scale.setScalar(bScale);
                obj.rotation.set(0.14 + Math.abs(paso) * 0.05, turnRot, paso * 0.08);
                if (wPivot) {
                  wPivot.rotation.x = -0.35 - k * 0.85;
                  wPivot.rotation.z = -0.25;
                }
              } else if (p < 0.6) {
                const k = easeOutCubic((p - 0.44) / 0.16);
                obj.position.set(melee.to.x, by + 0.06 * k, melee.to.z);
                obj.rotation.set(-0.2 * k, melee.attackRotY, -0.18 * k);
                obj.scale.set((1 + 0.06 * k) * bScale, (1 - 0.05 * k) * bScale, bScale);
                if (wPivot) {
                  wPivot.rotation.x = THREE.MathUtils.lerp(-1.2, -1.65, k);
                  wPivot.rotation.z = -0.38;
                }
              } else if (p < 0.78) {
                const k = (p - 0.6) / 0.18;
                const ek = easeOutCubic(k);
                obj.position.set(melee.to.x, by + (1 - ek) * 0.08, melee.to.z);
                obj.rotation.set(THREE.MathUtils.lerp(-0.2, 0.28, ek), melee.attackRotY, Math.sin(ek * Math.PI) * 0.24);
                obj.scale.set((1.06 - 0.06 * ek) * bScale, (0.96 + 0.04 * ek) * bScale, bScale);
                if (wPivot) {
                  wPivot.rotation.x = THREE.MathUtils.lerp(-1.65, 1.9, ek);
                  wPivot.rotation.z = THREE.MathUtils.lerp(-0.38, 0.55, ek);
                }
                if (k >= 0.25) dispararImpacto(true, undefined, 0.26);
              } else {
                const k = easeOutCubic((p - 0.78) / 0.22);
                obj.position.x = THREE.MathUtils.lerp(melee.to.x, bx, k);
                obj.position.z = THREE.MathUtils.lerp(melee.to.z, bz, k);
                obj.position.y = by + Math.sin(k * Math.PI) * 0.42;
                obj.scale.setScalar(bScale);
                obj.rotation.set(-0.2 * Math.sin(k * Math.PI), lerpAngle(melee.attackRotY, bRotY, k), 0);
                if (wPivot) {
                  wPivot.rotation.x = THREE.MathUtils.lerp(1.9, 0, k);
                  wPivot.rotation.z = THREE.MathUtils.lerp(0.55, 0, k);
                }
              }
            } else if (melee.attackerId === 'guardian') {
              // GUARDIÁN: giro suave -> marcha acorazada -> embestida/estocada -> retroceso ágil
              const turnRot = lerpAngle(bRotY, melee.attackRotY, Math.min(1, p / 0.16));
              if (p < 0.48) {
                const k = easeInOutQuad(p / 0.48);
                const paso = Math.sin(k * Math.PI * 4);
                obj.position.x = THREE.MathUtils.lerp(melee.from.x, melee.to.x, k);
                obj.position.z = THREE.MathUtils.lerp(melee.from.z, melee.to.z, k);
                obj.position.y = by + Math.abs(paso) * 0.08;
                obj.scale.set(1.02 * bScale, 0.98 * bScale, 1.02 * bScale);
                obj.rotation.set(0.18, turnRot, paso * 0.06);
                if (wPivot) {
                  wPivot.rotation.x = -0.55;
                  wPivot.rotation.z = 0.08;
                }
              } else if (p < 0.74) {
                const k = (p - 0.48) / 0.26;
                const ek = Math.sin(k * Math.PI);
                const dirX = Math.sin(melee.attackRotY) * 0.28 * ek;
                const dirZ = Math.cos(melee.attackRotY) * 0.28 * ek;
                obj.position.set(melee.to.x + dirX, by + 0.05 * ek, melee.to.z + dirZ);
                obj.rotation.set(0.32 * ek, melee.attackRotY, 0);
                obj.scale.set((1 + 0.07 * ek) * bScale, (1 - 0.05 * ek) * bScale, (1 + 0.08 * ek) * bScale);
                if (wPivot) {
                  wPivot.rotation.x = THREE.MathUtils.lerp(-0.55, 1.72, Math.min(1, k * 1.6));
                  wPivot.rotation.z = 0.1;
                }
                if (k >= 0.28) dispararImpacto(false, melee.esSolar ? 0xfbbf24 : 0x60a5fa, 0.22);
              } else {
                const k = easeOutCubic((p - 0.74) / 0.26);
                obj.position.x = THREE.MathUtils.lerp(melee.to.x, bx, k);
                obj.position.z = THREE.MathUtils.lerp(melee.to.z, bz, k);
                obj.position.y = by + Math.sin(k * Math.PI) * 0.22;
                obj.scale.setScalar(bScale);
                obj.rotation.set(-0.12 * Math.sin(k * Math.PI), lerpAngle(melee.attackRotY, bRotY, k), 0);
                if (wPivot) {
                  wPivot.rotation.x = THREE.MathUtils.lerp(1.72, 0, k);
                  wPivot.rotation.z = THREE.MathUtils.lerp(0.1, 0, k);
                }
              }
            } else if (melee.attackerId === 'orin') {
              // ORIN: giro suave -> carrera -> salto con martillo -> impacto sísmico -> retorno
              const turnRot = lerpAngle(bRotY, melee.attackRotY, Math.min(1, p / 0.15));
              if (p < 0.4) {
                const k = easeInOutQuad(p / 0.4);
                const paso = Math.sin(k * Math.PI * 6);
                obj.position.x = THREE.MathUtils.lerp(melee.from.x, melee.to.x, k);
                obj.position.z = THREE.MathUtils.lerp(melee.from.z, melee.to.z, k);
                obj.position.y = by + Math.abs(paso) * 0.16;
                obj.scale.set(1.04 * bScale, 0.96 * bScale, 1.04 * bScale);
                obj.rotation.set(0.22, turnRot, paso * 0.14);
                if (wPivot) {
                  wPivot.rotation.x = -0.6 - k * 0.9;
                  wPivot.rotation.z = -0.2;
                }
              } else if (p < 0.62) {
                const k = easeOutCubic((p - 0.4) / 0.22);
                obj.position.set(melee.to.x, by + Math.sin(k * Math.PI * 0.85) * 1.15, melee.to.z);
                obj.rotation.set(-0.28 * k, melee.attackRotY, 0);
                obj.scale.set(0.95 * bScale, 1.12 * bScale, 0.95 * bScale);
                if (wPivot) {
                  wPivot.rotation.x = THREE.MathUtils.lerp(-1.5, -2.05, k);
                  wPivot.rotation.z = 0;
                }
              } else if (p < 0.78) {
                const k = easeOutCubic((p - 0.62) / 0.16);
                obj.position.set(melee.to.x, by + THREE.MathUtils.lerp(0.65, 0, k), melee.to.z);
                obj.rotation.set(THREE.MathUtils.lerp(-0.28, 0.34, k), melee.attackRotY, 0);
                obj.scale.set((1.16 - 0.16 * k) * bScale, (0.84 + 0.16 * k) * bScale, (1.16 - 0.16 * k) * bScale);
                if (wPivot) {
                  wPivot.rotation.x = THREE.MathUtils.lerp(-2.05, 1.95, k);
                }
                if (k >= 0.4) dispararImpacto(false, 0xf59e0b, 0.34);
              } else {
                const k = easeOutCubic((p - 0.78) / 0.22);
                obj.position.x = THREE.MathUtils.lerp(melee.to.x, bx, k);
                obj.position.z = THREE.MathUtils.lerp(melee.to.z, bz, k);
                obj.position.y = by + Math.sin(k * Math.PI) * 0.6;
                obj.scale.setScalar(bScale);
                obj.rotation.set(-0.18 * Math.sin(k * Math.PI), lerpAngle(melee.attackRotY, bRotY, k), 0);
                if (wPivot) {
                  wPivot.rotation.x = THREE.MathUtils.lerp(1.95, 0, k);
                  wPivot.rotation.z = 0;
                }
              }
            } else {
              const turnRot = lerpAngle(bRotY, melee.attackRotY, Math.min(1, p / 0.16));
              if (p < 0.42) {
                const k = easeInOutQuad(p / 0.42);
                obj.position.x = THREE.MathUtils.lerp(melee.from.x, melee.to.x, k);
                obj.position.z = THREE.MathUtils.lerp(melee.from.z, melee.to.z, k);
                obj.position.y = by + Math.abs(Math.sin(k * Math.PI * 4)) * 0.14;
                obj.scale.setScalar(bScale);
                obj.rotation.set(0.18, turnRot, 0);
              } else if (p < 0.72) {
                const k = (p - 0.42) / 0.3;
                obj.position.set(melee.to.x, by + Math.sin(k * Math.PI) * 0.12, melee.to.z);
                obj.rotation.set(0.22 * Math.sin(k * Math.PI), melee.attackRotY, 0);
                if (wPivot) wPivot.rotation.x = THREE.MathUtils.lerp(-1.2, 1.8, easeOutCubic(k));
                if (k >= 0.25) dispararImpacto(true);
              } else {
                const k = easeOutCubic((p - 0.72) / 0.28);
                obj.position.x = THREE.MathUtils.lerp(melee.to.x, bx, k);
                obj.position.z = THREE.MathUtils.lerp(melee.to.z, bz, k);
                obj.position.y = by + Math.sin(k * Math.PI) * 0.42;
                obj.scale.setScalar(bScale);
                obj.rotation.set(0, lerpAngle(melee.attackRotY, bRotY, k), 0);
                if (wPivot) wPivot.rotation.x = THREE.MathUtils.lerp(1.8, 0, k);
              }
            }
          } else if (castAnim && castAnim.attackerUid === uid) {
            // Coreografía a distancia SIN CORTES: Arquero apunta y tensa lento, Hada gira y lanza, Resucitadora alza báculo
            const cp = (combatNow - castAnim.startedAt) / castAnim.durationMs;
            const bowArrow = obj.getObjectByName('bow_arrow');
            const bowString = obj.getObjectByName('bow_string');
            if (cp >= 1) {
              obj.position.set(bx, by, bz);
              obj.rotation.set(0, bRotY, 0);
              obj.scale.setScalar(bScale);
              if (wPivot) {
                wPivot.rotation.x = 0;
                wPivot.rotation.z = 0;
              }
              if (bowArrow) {
                bowArrow.visible = true;
                bowArrow.position.z = 0.16;
              }
              if (bowString) bowString.position.x = -0.02;
              activeCastDone = true;
            } else if (castAnim.attackerId === 'resucitadora') {
              const lift = Math.sin(cp * Math.PI);
              obj.position.set(bx, by + lift * 0.45, bz);
              obj.scale.setScalar(bScale);
              obj.rotation.set(
                -0.12 * lift,
                cp < 0.78
                  ? lerpAngle(bRotY, castAnim.attackRotY, Math.min(1, cp / 0.25))
                  : lerpAngle(castAnim.attackRotY, bRotY, (cp - 0.78) / 0.22),
                0
              );
              if (wPivot) {
                wPivot.rotation.x = -1.2 * lift;
                wPivot.rotation.z = Math.sin(cp * Math.PI * 2) * 0.25;
              }
            } else if (castAnim.attackerId === 'lancero') {
              const fig = obj.getObjectByName('unit_figure');
              if (fig) {
                fig.rotation.x = 0;
                fig.position.y = 0.18;
                fig.position.z = 0;
              }
              let curRotY = bRotY;
              let leanX = 0;
              let shiftBack = 0;
              let bowTiltX = 0;
              let drawPull = 0;
              let arrowVis = true;

              if (cp < 0.18) {
                const k = easeInOutQuad(cp / 0.18);
                curRotY = lerpAngle(bRotY, castAnim.attackRotY, k);
                bowTiltX = -0.06 * k;
              } else if (cp < 0.56) {
                const k = easeInOutQuad((cp - 0.18) / 0.38);
                curRotY = castAnim.attackRotY;
                bowTiltX = THREE.MathUtils.lerp(-0.06, -0.26, k);
                leanX = -0.14 * k;
                shiftBack = -0.12 * k;
                drawPull = k;
              } else if (cp < 0.68) {
                curRotY = castAnim.attackRotY;
                bowTiltX = -0.26;
                leanX = -0.14;
                shiftBack = -0.12;
                drawPull = 0;
                arrowVis = false;
              } else {
                const k = easeOutCubic((cp - 0.68) / 0.32);
                curRotY = lerpAngle(castAnim.attackRotY, bRotY, k);
                const recoil = Math.sin(Math.min(1, k * 2.2) * Math.PI) * 0.14;
                leanX = -0.14 * (1 - k) + recoil * 0.55;
                shiftBack = -0.12 * (1 - k) - recoil;
                bowTiltX = THREE.MathUtils.lerp(-0.26, 0, k);
                drawPull = 0;
                arrowVis = k > 0.65;
              }

              obj.position.set(
                bx + Math.sin(castAnim.attackRotY) * shiftBack,
                by + Math.abs(shiftBack) * 0.12,
                bz + Math.cos(castAnim.attackRotY) * shiftBack
              );
              obj.scale.setScalar(bScale);
              obj.rotation.set(leanX, curRotY, 0);
              if (wPivot) wPivot.rotation.x = bowTiltX;
              if (bowArrow) {
                bowArrow.visible = arrowVis;
                bowArrow.position.z = 0.16 - drawPull * 0.24;
              }
              if (bowString) {
                bowString.position.x = -0.02 - drawPull * 0.14;
              }
            } else {
              // Hada: elevación y giro suave sin cortes
              const lift = Math.sin(cp * Math.PI);
              obj.position.set(bx, by + lift * 0.65, bz);
              obj.scale.setScalar(bScale);
              obj.rotation.set(
                0.18 * lift,
                cp < 0.8
                  ? lerpAngle(bRotY, castAnim.attackRotY, Math.min(1, cp / 0.22)) + Math.sin(cp * Math.PI * 2) * 0.34
                  : lerpAngle(castAnim.attackRotY, bRotY, (cp - 0.8) / 0.2),
                0
              );
              if (wPivot) {
                wPivot.rotation.x = THREE.MathUtils.lerp(-0.9, 0.9, cp);
              }
            }
          } else {
            // Aplicar zamarreo y retroceso si la unidad fue golpeada recientemente
            const shake = shakesRef.current.find((s) => s.uid === uid);
            obj.scale.setScalar(bScale);
            const skyArrow = obj.getObjectByName('idle_sky_arrow');
            if (skyArrow) skyArrow.visible = false;
            if (shake) {
              const sp = (nowMs - shake.startedAt) / shake.durationMs;
              if (sp < 1) {
                const amp = (1 - sp) * 0.32;
                obj.position.set(
                  bx + Math.sin(nowMs * 0.085) * amp,
                  by + Math.sin(sp * Math.PI) * 0.14,
                  bz + Math.cos(nowMs * 0.09) * amp * 0.6
                );
                obj.rotation.set(-Math.sin(sp * Math.PI) * 0.28, bRotY, Math.sin(nowMs * 0.09) * amp * 0.45);
              } else {
                obj.position.set(bx, by, bz);
                obj.rotation.set(0, bRotY, 0);
              }
            } else {
              const spawn = spawnAnimsRef.current.get(uid);
              if (spawn && !redAnim) {
                const sp = (nowMs - spawn.startedAt) / spawn.durationMs;
                if (sp >= 1) {
                  spawnAnimsRef.current.delete(uid);
                  obj.position.set(bx, by, bz);
                  obj.rotation.set(0, bRotY, 0);
                  obj.scale.setScalar(bScale);
                } else if (spawn.esAerea) {
                  const ek = easeOutCubic(sp);
                  obj.position.set(bx, by + (1 - ek) * 4.2, bz + (1 - ek) * 0.8);
                  obj.rotation.set(0.22 * (1 - ek), bRotY + (1 - ek) * Math.PI * 1.4, 0);
                  obj.scale.setScalar(bScale * (0.45 + 0.55 * ek));
                } else if (spawn.esDefensa) {
                  const ek = easeOutCubic(sp);
                  const settle = Math.sin(sp * Math.PI) * 0.14 * (1 - sp);
                  obj.position.set(bx, by - (1 - ek) * 2.3 + settle, bz);
                  obj.rotation.set(0, bRotY, Math.sin(sp * Math.PI * 6) * 0.03 * (1 - sp));
                  obj.scale.setScalar(bScale * (0.85 + 0.15 * ek));
                } else {
                  const ek = easeOutCubic(sp);
                  const bounce = sp > 0.55 ? Math.sin(((sp - 0.55) / 0.45) * Math.PI) * 0.36 : 0;
                  const sq = sp > 0.52 && sp < 0.72 ? Math.sin(((sp - 0.52) / 0.2) * Math.PI) : 0;
                  obj.position.set(bx, by + (1 - ek) * 2.8 + bounce, bz);
                  obj.rotation.set(0, bRotY + (1 - ek) * 0.8, 0);
                  obj.scale.set(
                    bScale * (0.5 + 0.5 * ek + sq * 0.12),
                    bScale * (0.5 + 0.5 * ek - sq * 0.14),
                    bScale * (0.5 + 0.5 * ek + sq * 0.12)
                  );
                }
              } else {
                obj.position.set(bx, by, bz);
                obj.rotation.set(0, bRotY, 0);
              }

              // === ANIMACIONES COSMÉTICAS DE REPOSO POR TIPO DE PERSONAJE ===
              const cardId = obj.userData.unitCardId as IdCarta | undefined;
              const dormido = Boolean(obj.userData.unitDormido);
              const po = Number(obj.userData.phaseOffset ?? 0);
              const fig = obj.getObjectByName('unit_figure');

              if (!redAnim && !dormido && cardId) {
                const esHadaIdle =
                  cardId === 'helia' || cardId === 'brisol' || cardId === 'nyra' || cardId === 'lunet' || cardId === 'resucitadora';

                if (esHadaIdle && fig) {
                  const ciclo = (t + po * 1.4) % 7.5;
                  if (ciclo > 4.6 && ciclo < 6.9) {
                    const f = (ciclo - 4.6) / 2.3;
                    const lift = Math.sin(f * Math.PI);
                    obj.position.y = by + lift * 0.58;
                    obj.rotation.y = bRotY + Math.sin(f * Math.PI * 2) * 0.52;
                  }
                  if (wPivot) wPivot.rotation.x = 0;
                } else if (cardId === 'campeon') {
                  const ciclo = (t + po * 1.7) % 6.8;
                  if (wPivot) {
                    if (ciclo > 4.2 && ciclo < 6.2) {
                      const f = (ciclo - 4.2) / 2.0;
                      const lift = Math.sin(f * Math.PI);
                      wPivot.rotation.x = -0.15 - lift * 1.28;
                      wPivot.rotation.z = -0.22 + lift * 0.34;
                      obj.position.y = by + lift * 0.08;
                    } else {
                      wPivot.rotation.x = -0.15;
                      wPivot.rotation.z = -0.22;
                    }
                  }
                } else if (cardId === 'lancero' && fig) {
                  // Arqueros: alterna entre (a) acostarse a flojear y (b) disparar hacia arriba y esquivarlo cómicamente
                  const ciclo = (t + po * 2.1) % 19.5;
                  if (ciclo > 4.0 && ciclo < 7.4) {
                    const f = (ciclo - 4.0) / 3.4;
                    const restAmt = Math.min(1, Math.sin(f * Math.PI) * 2.2);
                    fig.rotation.x = -1.28 * restAmt;
                    fig.position.y = 0.18 + 0.1 * restAmt;
                    fig.position.z = -0.18 * restAmt;
                    if (wPivot) wPivot.rotation.x = 0;
                  } else if (ciclo > 10.2 && ciclo < 15.6) {
                    const f = (ciclo - 10.2) / 5.4;
                    fig.position.y = 0.18;
                    fig.position.z = 0;
                    if (f < 0.24) {
                      const k = easeInOutQuad(f / 0.24);
                      fig.rotation.x = -0.45 * k;
                      if (wPivot) wPivot.rotation.x = -1.45 * k;
                    } else if (f < 0.34) {
                      fig.rotation.x = -0.45;
                      if (wPivot) wPivot.rotation.x = -1.45;
                      if (skyArrow) {
                        const af = (f - 0.24) / 0.1;
                        skyArrow.visible = true;
                        skyArrow.rotation.x = 0;
                        skyArrow.position.set(0.18, 1.4 + af * 3.8, 0.1);
                      }
                    } else if (f < 0.56) {
                      const k = easeOutCubic((f - 0.34) / 0.22);
                      fig.rotation.x = THREE.MathUtils.lerp(-0.45, -0.25, k);
                      if (wPivot) wPivot.rotation.x = THREE.MathUtils.lerp(-1.45, 0, k);
                      if (skyArrow) {
                        const af = (f - 0.34) / 0.22;
                        skyArrow.visible = true;
                        skyArrow.rotation.x = 0;
                        skyArrow.position.set(0.14, 5.2 + Math.sin(af * Math.PI * 0.5) * 1.4, 0.08);
                      }
                    } else if (f < 0.78) {
                      const af = (f - 0.56) / 0.22;
                      const dodge = Math.sin(af * Math.PI);
                      fig.rotation.x = 0;
                      obj.position.x = bx + dodge * 0.72;
                      obj.position.y = by + Math.sin(af * Math.PI) * 0.28;
                      obj.rotation.z = -dodge * 0.42;
                      if (wPivot) wPivot.rotation.x = 0;
                      if (skyArrow) {
                        skyArrow.visible = af < 0.92;
                        skyArrow.rotation.x = Math.PI;
                        skyArrow.position.set(0.05, THREE.MathUtils.lerp(6.4, 0.35, af * af), 0.04);
                      }
                    } else {
                      const k = easeOutCubic((f - 0.78) / 0.22);
                      fig.rotation.x = 0;
                      obj.rotation.z = THREE.MathUtils.lerp(-0.08, 0, k);
                      if (wPivot) wPivot.rotation.x = 0;
                    }
                  } else {
                    fig.rotation.x = 0;
                    fig.position.y = 0.18;
                    fig.position.z = 0;
                    if (wPivot) wPivot.rotation.x = 0;
                  }
                } else if (cardId === 'guardian') {
                  const headGroup = obj.getObjectByName('head_group');
                  if (headGroup) {
                    const ciclo = (t + po * 1.3) % 5.6;
                    if (ciclo < 2.2) {
                      headGroup.rotation.y = Math.sin((ciclo / 2.2) * Math.PI * 2) * 0.52;
                    } else {
                      headGroup.rotation.y = 0;
                    }
                  }
                  if (wPivot) wPivot.rotation.x = 0;
                } else {
                  if (wPivot) wPivot.rotation.x = 0;
                }
              } else {
                if (wPivot) wPivot.rotation.x = 0;
                if (fig && cardId === 'lancero') {
                  fig.rotation.x = 0;
                  fig.position.z = 0;
                }
              }
            }
          }
        }
      });

      if (activeMeleeDone) {
        meleeAnimRef.current = null;
      }
      if (activeCastDone) {
        castAnimRef.current = null;
      }
      if (!meleeAnimRef.current && !castAnimRef.current && attackQueueRef.current.length > 0) {
        const nextAd = attackQueueRef.current.shift();
        if (nextAd) playAttackRef.current?.(nextAd);
      }

      // Actualizar proyectiles 3D (flechas y orbes de hada)
      const nextProj: ProjectileAnim[] = [];
      for (const pr of projectilesRef.current) {
        const p = (combatNow - pr.startedAt) / pr.durationMs;
        if (p < 0) {
          pr.mesh.visible = false;
          nextProj.push(pr);
          continue;
        }
        pr.mesh.visible = true;
        if (p >= 1) {
          if (pr.isEmpower) {
            const eRing = new THREE.Mesh(
              new THREE.RingGeometry(0.42, 0.78, 28),
              new THREE.MeshBasicMaterial({
                color: pr.colorHex,
                transparent: true,
                opacity: 0.96,
                side: THREE.DoubleSide,
                depthWrite: false,
              })
            );
            eRing.rotation.x = -Math.PI / 2;
            eRing.position.set(pr.to.x, 0.16, pr.to.z);
            vfxGroup.add(eRing);
            effectsRef.current.push({
              kind: 'ring',
              mesh: eRing,
              startedAt: nowMs,
              durationMs: 700,
              baseScale: 2.35,
            });

            const eFlash = new THREE.Mesh(
              new THREE.SphereGeometry(0.55, 12, 10),
              new THREE.MeshBasicMaterial({
                color: pr.colorHex,
                transparent: true,
                opacity: 0.92,
                depthWrite: false,
              })
            );
            eFlash.position.set(pr.to.x, 1.25, pr.to.z);
            vfxGroup.add(eFlash);
            effectsRef.current.push({
              kind: 'flash',
              mesh: eFlash,
              startedAt: nowMs,
              durationMs: 420,
              baseScale: 1.9,
            });

            if (settingsRef.current.particulasActivas) {
              for (let sIdx = 0; sIdx < 10; sIdx++) {
                const ang = (sIdx / 10) * Math.PI * 2 + Math.random() * 0.35;
                const spd = 1.4 + Math.random() * 1.9;
                const sp = new THREE.Mesh(
                  new THREE.OctahedronGeometry(0.11, 0),
                  new THREE.MeshBasicMaterial({
                    color: sIdx % 2 === 0 ? 0xffffff : pr.colorHex,
                    transparent: true,
                    opacity: 1,
                    depthWrite: false,
                  })
                );
                sp.position.set(pr.to.x, 1.1, pr.to.z);
                vfxGroup.add(sp);
                effectsRef.current.push({
                  kind: 'spark',
                  mesh: sp,
                  velocity: new THREE.Vector3(
                    Math.cos(ang) * spd,
                    3.2 + Math.random() * 2.2,
                    Math.sin(ang) * spd
                  ),
                  startedAt: nowMs,
                  durationMs: 560 + Math.random() * 220,
                });
              }
            }

            if (pr.empowerText) {
              const eLbl = buildDamageNumberSprite(
                pr.empowerText,
                pr.empowerColorStr ?? '#ffd166'
              );
              eLbl.position.set(pr.to.x, 2.95, pr.to.z);
              vfxGroup.add(eLbl);
              effectsRef.current.push({
                kind: 'text',
                mesh: eLbl,
                startedAt: nowMs,
                durationMs: 1180,
                baseScale: 1.05,
              });
            }

            if (pr.targetUid) {
              shakesRef.current.push({ uid: pr.targetUid, startedAt: nowMs, durationMs: 260 });
            }
          } else {
            if (!redAnim) {
              slowMoUntilMsRef.current = nowMs + 640;
            }
            spawnImpactBurst(pr.to, pr.colorHex, pr.danio, pr.esMuerte, !pr.esHada, 0);
            if (pr.targetUid) {
              shakesRef.current.push({ uid: pr.targetUid, startedAt: nowMs, durationMs: 420 });
            } else {
              triggerCastleCrumble(pr.to.z > 0 ? 0 : 1, pr.danio);
            }
            cameraPunchRef.current = { startedAt: nowMs, strength: pr.esMuerte ? 0.18 : 0.1 };
          }
          vfxGroup.remove(pr.mesh);
          disposeObject3D(pr.mesh);
          continue;
        }
        const curr = new THREE.Vector3().lerpVectors(pr.from, pr.to, p);
        curr.y += Math.sin(p * Math.PI) * pr.arcHeight;
        // Mirar hacia adelante en el arco parabólico
        const pNext = Math.min(1, p + 0.04);
        const nextPos = new THREE.Vector3().lerpVectors(pr.from, pr.to, pNext);
        nextPos.y += Math.sin(pNext * Math.PI) * pr.arcHeight;
        pr.mesh.position.copy(curr);
        pr.mesh.lookAt(nextPos);
        if (pr.esHada || pr.isEmpower) {
          pr.mesh.rotation.z += dt * 10;
        }
        nextProj.push(pr);
      }
      projectilesRef.current = nextProj;

      // Actualizar VFX de impacto (destello, doble anillo, doble tajo, chispas, texto pop `-X`)
      const nextFx: ImpactEffect[] = [];
      for (const fx of effectsRef.current) {
        const p = (nowMs - fx.startedAt) / fx.durationMs;
        if (p < 0) {
          fx.mesh.visible = false;
          nextFx.push(fx);
          continue;
        }
        fx.mesh.visible = true;
        if (p >= 1) {
          vfxGroup.remove(fx.mesh);
          disposeObject3D(fx.mesh);
          continue;
        }
        if (fx.kind === 'flash') {
          const s = 0.6 + easeOutCubic(p) * (fx.baseScale ?? 1.8);
          fx.mesh.scale.setScalar(s);
          const m = (fx.mesh as THREE.Mesh).material as THREE.MeshBasicMaterial;
          m.opacity = 1 - Math.pow(p, 0.75);
        } else if (fx.kind === 'ring') {
          const s = 0.48 + easeOutCubic(p) * (fx.baseScale ?? 2.3);
          fx.mesh.scale.set(s, s, 1);
          const m = (fx.mesh as THREE.Mesh).material as THREE.MeshBasicMaterial;
          m.opacity = (1 - p) * 0.95;
        } else if (fx.kind === 'slash') {
          const s = 0.68 + easeOutCubic(p) * (fx.baseScale ?? 1.5);
          fx.mesh.scale.set(s, s, 1);
          fx.mesh.rotation.z += dt * 9.5;
          const m = (fx.mesh as THREE.Mesh).material as THREE.MeshBasicMaterial;
          m.opacity = 1 - Math.pow(p, 1.35);
        } else if (fx.kind === 'spark' && fx.velocity) {
          fx.velocity.y -= dt * 9.8;
          fx.mesh.position.addScaledVector(fx.velocity, dt);
          fx.mesh.rotation.x += dt * 10;
          fx.mesh.rotation.y += dt * 6;
          const m = (fx.mesh as THREE.Mesh).material as THREE.MeshBasicMaterial;
          m.opacity = 1 - p;
        } else if (fx.kind === 'text') {
          fx.mesh.position.y += dt * 1.15;
          const pop = p < 0.14 ? 0.55 + (p / 0.14) * 0.9 : p < 0.28 ? 1.45 - ((p - 0.14) / 0.14) * 0.3 : 1.15;
          const sc = (fx.baseScale ?? 1) * pop;
          fx.mesh.scale.set(2.05 * sc, 1.0 * sc, 1);
          const m = (fx.mesh as THREE.Sprite).material as THREE.SpriteMaterial;
          m.opacity = p < 0.72 ? 1 : 1 - (p - 0.72) / 0.28;
        } else if (fx.kind === 'pillar') {
          const sx = 1 - p * 0.55;
          fx.mesh.scale.set(sx, 1 + p * 0.45, sx);
          fx.mesh.position.y = 3.1 + p * 1.4;
          const m = (fx.mesh as THREE.Mesh).material as THREE.MeshBasicMaterial;
          m.opacity = (1 - Math.pow(p, 1.1)) * 0.72;
        } else if (fx.kind === 'beam') {
          const m = (fx.mesh as THREE.Mesh).material as THREE.MeshBasicMaterial;
          m.opacity = p < 0.55 ? 0.95 : (1 - (p - 0.55) / 0.45) * 0.95;
        } else if (fx.kind === 'shard' && fx.velocity) {
          fx.velocity.y -= effDt * 11.2;
          fx.mesh.position.addScaledVector(fx.velocity, effDt);
          if (fx.mesh.position.y < 0.12) {
            fx.mesh.position.y = 0.12;
            fx.velocity.y *= -0.35;
            fx.velocity.x *= 0.7;
            fx.velocity.z *= 0.7;
          }
          fx.mesh.rotation.x += effDt * 7.5;
          fx.mesh.rotation.y += effDt * 5.8;
          const m = (fx.mesh as THREE.Mesh).material as THREE.MeshBasicMaterial;
          m.opacity = p < 0.65 ? 0.95 : (1 - (p - 0.65) / 0.35) * 0.95;
        } else if (fx.kind === 'rubble' && fx.velocity) {
          fx.velocity.y -= dt * 11.8;
          fx.mesh.position.addScaledVector(fx.velocity, dt);
          if (fx.mesh.position.y < 0.14) {
            fx.mesh.position.y = 0.14;
            fx.velocity.y *= -0.32;
            fx.velocity.x *= 0.62;
            fx.velocity.z *= 0.62;
          }
          fx.mesh.rotation.x += dt * 5.2;
          fx.mesh.rotation.z += dt * 4.4;
          const m = (fx.mesh as THREE.Mesh).material as THREE.MeshStandardMaterial;
          m.opacity = p < 0.62 ? 1 : (1 - (p - 0.62) / 0.38);
        } else if (fx.kind === 'dust' && fx.velocity) {
          fx.mesh.position.addScaledVector(fx.velocity, dt);
          const sc = 0.75 + easeOutCubic(p) * (fx.baseScale ?? 2.2);
          fx.mesh.scale.setScalar(sc);
          const m = (fx.mesh as THREE.Mesh).material as THREE.MeshBasicMaterial;
          m.opacity = (1 - Math.pow(p, 0.85)) * 0.56;
        }
        nextFx.push(fx);
      }
      effectsRef.current = nextFx;

      // Limpiar zamarreos terminados
      shakesRef.current = shakesRef.current.filter((s) => nowMs - s.startedAt < s.durationMs);

      if (!isSoftwareGl || frameCount % 2 === 0) {
        renderer.render(scene, camera);
      }
    };

    animate();

    return () => {
      alive = false;
      cancelAnimationFrame(rafId);
      ro.disconnect();
      controls.removeEventListener('start', stopCamTransition);
      controls.dispose();
      renderer.domElement.removeEventListener('pointerdown', handlePointerDown);
      renderer.domElement.removeEventListener('pointerup', handlePointerUp);
      disposeObject3D(boardGroup);
      disposeObject3D(decorGroup);
      disposeObject3D(vfxGroup);
      disposeObject3D(stars);
      disposeObject3D(crystals);
      disposeObject3D(riverMotes);
      mats.stoneSolar.dispose();
      mats.stoneLunar.dispose();
      mats.gold.dispose();
      mats.silver.dispose();
      mats.darkSteel.dispose();
      mats.darkWood.dispose();
      mats.roofSolar.dispose();
      mats.roofLunar.dispose();
      mats.shadowDisc.dispose();
      mats.textures.forEach((tx) => tx.dispose());
      floorMat.map?.dispose();
      floorMat.bumpMap?.dispose();
      floorMat.roughnessMap?.dispose();
      floorMat.dispose();
      outerGroundMat.dispose();
      courtTrimMat.dispose();
      envRT.dispose();
      renderer.dispose();
    };
  }, []);

  // Actualiza atmósfera, niebla, iluminación y decoraciones 3D con personalidad propia para cada una de las 4 fases
  useEffect(() => {
    const scene = sceneRef.current;
    const floorMat = floorMatRef.current;
    const key = keyLightRef.current;
    const hemi = hemiLightRef.current;
    const rim = rimLightRef.current;
    const crystals = crystalsRef.current;
    const decor = decorGroupRef.current;
    const motes = riverMotesRef.current;
    if (!scene || !floorMat || !key || !hemi || !rim || !decor) return;

    const faseNorm = ((estado.fase % 4) + 4) % 4;
    const atmo =
      faseNorm === 0
        ? {
            bg: 0x52312a, // Amanecer cálido solar ámbar-terracota
            keyCol: 0xffe2a0,
            keyInt: 2.48,
            hemiCol: 0xffe8c2,
            hemiGnd: 0x6b3e22,
            rimCol: 0xffaa4c,
            crysCol: 0xffcb66,
            crysEm: 0xff7b1a,
            moteCol: 0xffe484,
            esDiaDecor: true,
          }
        : faseNorm === 1
          ? {
              bg: 0x18133e, // Crepúsculo lunar índigo-amatista
              keyCol: 0xcbd5ff,
              keyInt: 1.92,
              hemiCol: 0x93c5fd,
              hemiGnd: 0x181338,
              rimCol: 0x818cf8,
              crysCol: 0xc4b5fd,
              crysEm: 0x6d28d9,
              moteCol: 0xddd6fe,
              esDiaDecor: false,
            }
          : faseNorm === 2
            ? {
                bg: 0x285175, // Mediodía solar radiante
                keyCol: 0xfff6cf,
                keyInt: 2.78,
                hemiCol: 0xfff3d6,
                hemiGnd: 0x456335,
                rimCol: 0xffd166,
                crysCol: 0x5eead4,
                crysEm: 0x0d9488,
                moteCol: 0x99f6e4,
                esDiaDecor: true,
              }
            : {
                bg: 0x060f2b, // Eclipse lunar plata-cobalto intenso
                keyCol: 0xb8e2ff,
                keyInt: 1.82,
                hemiCol: 0x7dd3fc,
                hemiGnd: 0x0c193a,
                rimCol: 0x38bdf8,
                crysCol: 0x7dd3fc,
                crysEm: 0x0284c7,
                moteCol: 0xbae6fd,
                esDiaDecor: false,
              };

    scene.background = new THREE.Color(atmo.bg);
    scene.fog = new THREE.FogExp2(atmo.bg, 0.0115);

    const newFloorMaps = createArenaFloorMaps(faseNorm);
    const maxAniso = rendererRef.current
      ? Math.min(8, rendererRef.current.capabilities.getMaxAnisotropy())
      : 8;
    newFloorMaps.map.anisotropy = maxAniso;
    newFloorMaps.bumpMap.anisotropy = maxAniso;
    newFloorMaps.roughnessMap.anisotropy = maxAniso;
    floorMat.map?.dispose();
    floorMat.bumpMap?.dispose();
    floorMat.roughnessMap?.dispose();
    floorMat.map = newFloorMaps.map;
    floorMat.bumpMap = newFloorMaps.bumpMap;
    floorMat.roughnessMap = newFloorMaps.roughnessMap;
    floorMat.needsUpdate = true;

    if (riverMatRef.current) {
      riverMatRef.current.map?.dispose();
      riverMatRef.current.map = createMagicalRiverTexture(faseNorm);
      riverMatRef.current.needsUpdate = true;
    }

    const lightScale = EXPOSICION_POR_BRILLO[settingsRef.current.brilloEscena].lightScale;
    baseLightIntsRef.current = {
      key: atmo.keyInt * 0.92,
      hemi: atmo.esDiaDecor ? 0.92 : 0.88,
      rim: atmo.esDiaDecor ? 1.05 : 1.28,
      river: faseNorm === 3 ? 5.2 : 4.2,
      altar: 3.6,
    };

    key.color.setHex(atmo.keyCol);
    key.intensity = baseLightIntsRef.current.key * lightScale;
    hemi.color.setHex(atmo.hemiCol);
    hemi.groundColor.setHex(atmo.hemiGnd);
    hemi.intensity = baseLightIntsRef.current.hemi * lightScale;
    rim.color.setHex(atmo.rimCol);
    rim.intensity = baseLightIntsRef.current.rim * lightScale;

    if (riverLightRef.current) {
      riverLightRef.current.color.setHex(faseNorm === 2 ? 0xc026d3 : 0x9333ea);
      riverLightRef.current.intensity = baseLightIntsRef.current.river * lightScale;
    }
    if (altarLeftLightRef.current) {
      altarLeftLightRef.current.color.setHex(NATURALEZA_LIDER[humano.lider] === 'Día' ? 0xf5a642 : 0x70c4f0);
      altarLeftLightRef.current.intensity = baseLightIntsRef.current.altar * lightScale;
    }
    if (altarRightLightRef.current) {
      altarRightLightRef.current.color.setHex(NATURALEZA_LIDER[rival.lider] === 'Día' ? 0xf5a642 : 0x70c4f0);
      altarRightLightRef.current.intensity = baseLightIntsRef.current.altar * lightScale;
    }

    if (outerGroundMatRef.current) {
      outerGroundMatRef.current.color.setHex(atmo.esDiaDecor ? 0x2a4b34 : 0x182b3f);
    }

    if (crystals && crystals.material instanceof THREE.MeshStandardMaterial) {
      crystals.material.color.setHex(atmo.crysCol);
      crystals.material.emissive.setHex(atmo.crysEm);
      crystals.material.emissiveIntensity = 0.34;
    }
    if (motes && motes.material instanceof THREE.PointsMaterial) {
      motes.material.color.setHex(0xd8b4fe);
    }

    // Reconstruir decoraciones temáticas
    disposeObject3D(decor);
    decor.clear();
    const diaDecor = atmo.esDiaDecor;

    // Dos altares monumentales griegos elevados + 3 puentes arqueados ornamentados
    const mats = matsRef.current;
    if (mats) {
      const altarIzq = buildGreekAltar(NATURALEZA_LIDER[humano.lider] === 'Día', mats);
      altarIzq.position.set(-10.55, -0.15, 0);
      decor.add(altarIzq);

      const altarDer = buildGreekAltar(NATURALEZA_LIDER[rival.lider] === 'Día', mats);
      altarDer.position.set(10.55, -0.15, 0);
      altarDer.rotation.y = Math.PI;
      decor.add(altarDer);

      [-3.4, 0, 3.4].forEach((bx) => {
        const bridge = buildOrnateBridge(diaDecor, mats);
        bridge.position.set(bx, 0, 0);
        decor.add(bridge);
      });
    }

    // Jardines reales en la terraza trasera detrás de castillos y plaza del pueblo
    const gardenNorth = buildGardenProps(diaDecor);
    gardenNorth.position.set(0, 0, -9.95);
    decor.add(gardenNorth);

    const gardenSouth = buildGardenProps(diaDecor);
    gardenSouth.position.set(0, 0, 9.95);
    gardenSouth.rotation.y = Math.PI;
    decor.add(gardenSouth);

    // Bosque octogonal perimetral optimizado con InstancedMesh
    const forest = buildOctagonalForest(diaDecor, BOSQUE_OCTOGONAL_PLACEMENTS);
    forest.position.y = -0.04;
    decor.add(forest);

    // Braseros con llamas en los puentes y entrada de las plazas del pueblo
    const brazierCoords: [number, number][] = [
      [-4.65, -1.25],
      [-1.58, -1.25],
      [1.58, -1.25],
      [4.65, -1.25],
      [-4.65, 1.25],
      [4.65, 1.25],
      [-6.15, -6.15],
      [6.15, -6.15],
      [-6.15, 6.15],
      [6.15, 6.15],
    ];
    brazierCoords.forEach(([x, z]) => {
      const b = buildBrazierPillar(diaDecor);
      b.position.set(x, 0, z);
      decor.add(b);
    });

    // Islas flotantes lejanas para profundidad épica
    const islands: [number, number, number, number][] = [
      [-16.8, 1.8, -12.6, 2.2],
      [17.4, 2.8, -10.2, 1.9],
      [-16.2, -0.8, 10.6, 1.6],
      [16.6, 0.6, 11.4, 1.75],
    ];
    islands.forEach(([x, y, z, r], i) => {
      const isl = buildFloatingSkyIsland(diaDecor, r);
      isl.position.set(x, y, z);
      isl.userData.skyIsland = true;
      isl.userData.baseY = y;
      isl.userData.phaseOffset = i * 1.7;
      decor.add(isl);
    });

    // Sol majestuoso (Día) o Luna creciente (Noche) reemplazando la antigua estrella gigante del horizonte
    const celestial = buildPhaseCelestialBody(diaDecor);
    celestial.position.set(0, diaDecor ? 9.2 : 8.6, -25.5);
    celestial.scale.setScalar(diaDecor ? 1.92 : 1.78);
    celestial.rotation.set(-0.08, 0, 0);
    const rays = celestial.getObjectByName('celestial_rays');
    if (rays) rays.userData.celestialSpeed = diaDecor ? 0.13 : -0.08;
    decor.add(celestial);

    // Haces volumétricos solares (Día) o lunares (Noche) bañando suavemente el tablero
    const beamColor = diaDecor ? 0xffcb66 : 0x7dd3fc;
    [-6.2, 0, 6.2].forEach((bx, bi) => {
      const beam = new THREE.Mesh(
        new THREE.ConeGeometry(bi === 1 ? 5.2 : 3.8, 28, 20, 1, true),
        new THREE.MeshBasicMaterial({
          color: beamColor,
          transparent: true,
          opacity: diaDecor ? 0.085 : 0.068,
          side: THREE.DoubleSide,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        })
      );
      beam.position.set(bx, 11.2, -10.5 + Math.abs(bi - 1) * 1.4);
      beam.rotation.x = 0.56;
      beam.rotation.z = (bi - 1) * -0.22;
      decor.add(beam);
    });
  }, [estado.fase, diaActual, humano.lider, rival.lider]);

  // Aplica cambios de brillo y partículas en vivo sin reiniciar WebGL
  useEffect(() => {
    const cfg = EXPOSICION_POR_BRILLO[brilloEscena];
    if (rendererRef.current) {
      rendererRef.current.toneMappingExposure = cfg.exposure;
    }
    const base = baseLightIntsRef.current;
    if (keyLightRef.current) keyLightRef.current.intensity = base.key * cfg.lightScale;
    if (hemiLightRef.current) hemiLightRef.current.intensity = base.hemi * cfg.lightScale;
    if (rimLightRef.current) rimLightRef.current.intensity = base.rim * cfg.lightScale;
    if (riverLightRef.current) riverLightRef.current.intensity = base.river * cfg.lightScale;
    if (altarLeftLightRef.current) altarLeftLightRef.current.intensity = base.altar * cfg.lightScale;
    if (altarRightLightRef.current) altarRightLightRef.current.intensity = base.altar * cfg.lightScale;
    if (riverMotesRef.current) riverMotesRef.current.visible = particulasActivas;
    if (crystalsRef.current) crystalsRef.current.visible = particulasActivas;
    if (starsRef.current) starsRef.current.visible = particulasActivas;
  }, [brilloEscena, particulasActivas]);

  // Reconstruye dinámicamente las piezas 3D del tablero
  useEffect(() => {
    const group = boardGroupRef.current;
    const mats = matsRef.current;
    if (!group || !mats) return;

    disposeObject3D(group);
    group.clear();

    const newPosMap = new Map<string, THREE.Vector3>();
    const currentCovers = new Map<string, string>();
    const currentLent = new Map<string, string>();
    const idHadaActiva =
      modo.tipo === 'HADA' ? humano.mano[modo.indiceMano] : null;
    const targetsHadaRival =
      modo.tipo === 'HADA' && idHadaActiva ? objetivosRivalesHada(rival) : [];
    const sinDefRival = sinDefensasOperativas(rival);

    const atacanteActivo =
      modo.tipo === 'ATACAR'
        ? humano.soldados.find((s) => s.uid === modo.uidAtacante) ?? null
        : modo.tipo === 'DIVIDIR_GEMELOS'
          ? humano.soldados.find((s) => s.uid === modo.uidAtacante) ?? null
          : null;

    const renderSide = (j: EstadoJugador, idx: 0 | 1) => {
      const esSolar = NATURALEZA_LIDER[j.lider] === 'Día';
      const signoZ = idx === 0 ? 1 : -1;
      const castleZ = signoZ * 7.45;
      const defZ = signoZ * 4.75;
      const solZ = signoZ * 2.55;
      const solAvanzadoZ = -signoZ * 1.45;
      // Orientación corregida: jugador (idx=0 en +Z) mira hacia -Z (Math.PI); rival (idx=1 en -Z) mira hacia +Z (0)
      const faceCenterRotY = idx === 0 ? Math.PI : 0;

      // Legendario 3D DURMIENDO elevado sobre su altar griego monumental (y=0.76 sobre tope y=0.75, sin Z-fighting)
      const legendary = buildLegendaryGuardian(esSolar, mats);
      if (idx === 0) {
        legendary.position.set(-10.55, 0.76, 0);
        legendary.rotation.y = Math.PI * 0.45;
      } else {
        legendary.position.set(10.55, 0.76, 0);
        legendary.rotation.y = -Math.PI * 0.55;
      }
      legendary.traverse((ch) => {
        if (ch.name === 'legendary_body' || ch.name === 'legendary_tail') {
          ch.userData.phaseOffset = idx * 1.9;
        }
      });
      group.add(legendary);

      // Estado físico de las 4 joyas en la fachada gótica del castillo
      const tipoJ = tipoJoyaActual(estado);
      const jewels: CastleJewelState[] = (
        ['Aries', 'Tauro', 'Cáncer', 'Leo'] as NombreTalisman[]
      ).map((nombre) => {
        const clave = `${nombre}-${tipoJ}` as const;
        if (j.joyasRotas[clave]) return { nombre, estado: 'rota' };
        if (j.talismanActivo === nombre) return { nombre, estado: 'activa' };
        if (j.talismanesGastados.includes(nombre)) return { nombre, estado: 'inactiva' };
        return { nombre, estado: 'vacia' };
      });

      // Castillo gótico central orientado hacia el río/campo de batalla
      const castle = buildCastle(esSolar, mats, jewels);
      castle.position.set(0, 0, castleZ);
      castle.rotation.y = faceCenterRotY;
      castle.userData.hitMeta = { kind: 'castle', jugadorIndice: idx } satisfies HitMeta;
      castlesRef.current[idx] = castle;
      group.add(castle);

      // Resaltar castillo rival según la regla de carril del atacante
      const castilloAtacable =
        idx === 1 &&
        ((modo.tipo === 'ATACAR' &&
          atacanteActivo !== null &&
          puedeAtacarObjetivoPorCarril(atacanteActivo, rival, null)) ||
          (modo.tipo === 'DIVIDIR_GEMELOS' &&
            (atacanteActivo
              ? puedeAtacarObjetivoPorCarril(atacanteActivo, rival, null)
              : sinDefRival)));
      if (castilloAtacable) {
        const ring = crearAnilloSeleccion(
          modo.tipo === 'DIVIDIR_GEMELOS' && modo.primerObjetivoUid === null
            ? 0xfacc15
            : 0xf97316,
          2.45,
          0.95
        );
        ring.position.set(0, 0.05, castleZ);
        group.add(ring);
      }

      // Sin barra de vida flotante sobre los castillos en el tablero (la vida se lee en las barras superiores)

      // Edificios del pueblo rodeando al castillo (orientados hacia la arena)
      (['Taller del Enano', 'Catedral', 'Campo de entrenamiento'] as NombreEdificio[]).forEach(
        (ed) => {
          const edActivo = j.residentesActivos.includes(ed);
          const edUsado = Boolean(j.edificiosUsados[ed]);
          const disponible = edActivo && !edUsado;
          const bMesh = buildVillageBuilding(ed, esSolar, edActivo, edUsado, mats);
          bMesh.position.set(EDIFICIOS_POS[ed], 0, castleZ + signoZ * 0.25);
          bMesh.rotation.y = faceCenterRotY;
          bMesh.userData.hitMeta = {
            kind: 'building',
            jugadorIndice: idx,
            edificio: ed,
          } satisfies HitMeta;
          group.add(bMesh);
        }
      );

      // Defensas agrupadas por carril (0, 1, 2)
      const defsByLane = new Map<Carril, typeof j.defensas>();
      j.defensas.forEach((def) => {
        const list = defsByLane.get(def.carril) ?? [];
        list.push(def);
        defsByLane.set(def.carril, list);
      });

      defsByLane.forEach((list, lane) => {
        const offsets = spreadOffsets(list.length, 1.05);
        list.forEach((def, i) => {
          const inutil = def.pv <= 0;
          const dx = LANES_X[lane] + offsets[i];
          const dMesh = buildDefenseMesh(def.id, esSolar, inutil, mats);
          dMesh.position.set(dx, 0, defZ);
          dMesh.rotation.y = faceCenterRotY;
          dMesh.userData.unitUid = def.uid;
          dMesh.userData.baseX = dx;
          dMesh.userData.baseZ = defZ;
          dMesh.userData.baseRotY = faceCenterRotY;
          dMesh.userData.hitMeta = {
            kind: 'unit',
            jugadorIndice: idx,
            uid: def.uid,
            esDefensa: true,
          } satisfies HitMeta;
          newPosMap.set(def.uid, new THREE.Vector3(dx, 0, defZ));

          const esObjetivoHada =
            idx === 1 && modo.tipo === 'HADA' && targetsHadaRival.some((t) => t.uid === def.uid);
          const esElegidoHada = idx === 1 && modo.tipo === 'HADA' && modo.elegidos.includes(def.uid);
          const esPrimeroGemelos =
            idx === 1 && modo.tipo === 'DIVIDIR_GEMELOS' && modo.primerObjetivoUid === def.uid;
          const enRangoCarril =
            !atacanteActivo || puedeAtacarObjetivoPorCarril(atacanteActivo, rival, def.uid);
          const esObjetivoAtaque =
            idx === 1 &&
            ((modo.tipo === 'ATACAR' && !inutil && enRangoCarril) ||
              modo.tipo === 'ARIETE' ||
              (modo.tipo === 'DIVIDIR_GEMELOS' && !inutil && !esPrimeroGemelos && enRangoCarril));
          const esObjetivoAliado =
            idx === 0 &&
            ((modo.tipo === 'TRIBUTO' && !inutil) ||
              (modo.tipo === 'MARTILLO' && inutil) ||
              (modo.tipo === 'EDIFICIO' && modo.accion === 'reparar' && inutil));

          const defDanioPreview =
            idx === 1 && atacanteActivo && esObjetivoAtaque && modo.tipo === 'ATACAR'
              ? calcularDanioAUnidad(estado, humano, atacanteActivo, def, rival)
              : idx === 1 && esObjetivoAtaque && modo.tipo === 'DIVIDIR_GEMELOS'
                ? def.inmune ? 0 : REGLAS.danioArquerosGemelosDividido
                : null;
          const defEsLetal =
            defDanioPreview !== null && defDanioPreview >= def.pv + def.escudo;

          if (esElegidoHada || esPrimeroGemelos) {
            dMesh.add(crearAnilloSeleccion(0xfacc15, 1.12, 0.98));
          } else if (defEsLetal) {
            dMesh.add(crearAnilloSeleccion(0xef4444, 1.18, 1.0));
          } else if (esObjetivoHada || esObjetivoAtaque) {
            dMesh.add(crearAnilloSeleccion(0xf97316, 1.06));
          } else if (esObjetivoAliado) {
            dMesh.add(crearAnilloSeleccion(0x22d3ee, 1.06));
          }

          if (def.pv === 1 && !inutil) {
            habilitarParpadeoRojo(dMesh);
            dMesh.userData.unitUid = def.uid;
            dMesh.userData.baseX = dx;
            dMesh.userData.baseZ = defZ;
            dMesh.userData.baseRotY = faceCenterRotY;
            dMesh.add(crearAnilloSeleccion(0xef4444, 1.02, 0.85));
          }

          const defTitulo = nombreCarta(def.id, NATURALEZA_LIDER[j.lider]);
          unitMetaRef.current.set(def.uid, {
            nombre: defTitulo,
            idCarta: def.id,
            esRival: idx === 1,
          });
          const badge = createUnitBadgeSprite({
            pv: Math.max(0, def.pv),
            pvMax: pvMaxEfectivos(j, def),
            escudo: def.escudo,
            borderColor: colorHexPorCarta(def.id),
            esRival: idx === 1,
            esCritico: def.pv === 1 && !inutil,
          });
          badge.scale.set(idx === 1 ? 1.85 : 1.66, idx === 1 ? 0.38 : 0.34, 1);
          badge.position.set(0, idx === 1 ? 2.55 : 2.42, 0);
          dMesh.add(badge);

          if (defDanioPreview !== null) {
            const koTag = createLethalTagSprite(
              defEsLetal ? `KO -${defDanioPreview}` : `-${defDanioPreview}`,
              defEsLetal
            );
            koTag.position.set(0, idx === 1 ? 3.04 : 2.9, 0);
            dMesh.add(koTag);
          }
          group.add(dMesh);
        });
      });

      // Soldados y Hadas posicionados por carril y cruce de puente
      const solsByCell = new Map<string, typeof j.soldados>();
      j.soldados.forEach((sol) => {
        const key = `${sol.carril}_${sol.avanzado ? 1 : 0}_${esVoladora(sol.id) ? 1 : 0}`;
        const list = solsByCell.get(key) ?? [];
        list.push(sol);
        solsByCell.set(key, list);
      });

      const localSolPos = new Map<string, THREE.Vector3>();

      solsByCell.forEach((rawList) => {
        // Guardián cubriendo lidera el vértice frontal del triángulo mirando al rival
        const list = [...rawList].sort((a, b) => Number(Boolean(b.cubriendoUid)) - Number(Boolean(a.cubriendoUid)));
        const tieneGuardiaAlFrente = Boolean(list[0]?.cubriendoUid);
        const formation = laneFormationOffsets(list.length, signoZ, tieneGuardiaAlFrente);
        list.forEach((sol, i) => {
          const piece = buildUnitPiece(sol, esSolar, mats);
          const esAerea = esVoladora(sol.id);
          const slot = formation[i] ?? { x: 0, z: 0 };
          const baseX = LANES_X[sol.carril] + slot.x;
          const baseY = esAerea ? 1.55 : 0;
          const rowZ = sol.avanzado ? solAvanzadoZ : solZ;
          const baseZ = rowZ + slot.z;
          const baseRotY = faceCenterRotY;
          const unitScale = 1.18;
          piece.position.set(baseX, baseY, baseZ);
          piece.rotation.y = baseRotY;
          piece.scale.setScalar(unitScale);
          piece.userData.unitUid = sol.uid;
          piece.userData.unitCardId = sol.id;
          piece.userData.unitDormido = sol.turnosDormido > 0;
          piece.userData.phaseOffset = i * 1.15 + idx * 0.7;
          piece.userData.baseX = baseX;
          piece.userData.baseY = baseY;
          piece.userData.baseZ = baseZ;
          piece.userData.baseScale = unitScale;
          piece.userData.baseRotY = baseRotY;
          piece.userData.hitMeta = {
            kind: 'unit',
            jugadorIndice: idx,
            uid: sol.uid,
            esDefensa: false,
          } satisfies HitMeta;
          const posVec = new THREE.Vector3(baseX, baseY, baseZ);
          newPosMap.set(sol.uid, posVec);
          localSolPos.set(sol.uid, posVec);

          // Sombra de contacto + anillo celeste/dorado de carril aéreo bajo las hadas voladoras
          if (esAerea) {
            const groundShadow = new THREE.Mesh(
              new THREE.CircleGeometry(0.56, 20),
              new THREE.MeshBasicMaterial({
                color: 0x050a18,
                transparent: true,
                opacity: 0.42,
                depthWrite: false,
              })
            );
            groundShadow.rotation.x = -Math.PI / 2;
            groundShadow.position.set(baseX, 0.032, baseZ);
            group.add(groundShadow);

            const airRing = new THREE.Mesh(
              new THREE.RingGeometry(0.68, 0.8, 28),
              new THREE.MeshBasicMaterial({
                color: esSolar ? 0xfde68a : 0x7dd3fc,
                transparent: true,
                opacity: 0.56,
                side: THREE.DoubleSide,
                depthWrite: false,
              })
            );
            airRing.rotation.x = -Math.PI / 2;
            airRing.position.set(baseX, 0.038, baseZ);
            group.add(airRing);

            const tether = new THREE.Mesh(
              new THREE.CylinderGeometry(0.018, 0.045, baseY * 0.92, 6),
              new THREE.MeshBasicMaterial({
                color: esSolar ? 0xfde68a : 0x7dd3fc,
                transparent: true,
                opacity: 0.28,
                depthWrite: false,
              })
            );
            tether.position.set(baseX, baseY * 0.46, baseZ);
            group.add(tether);
          }

          // Domo translúcido cian si el Guardián está cubriendo a un aliado (mismo carril)
          if (sol.cubriendoUid) {
            currentCovers.set(sol.uid, sol.cubriendoUid);
            const dome = new THREE.Mesh(
              new THREE.SphereGeometry(0.92, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58),
              new THREE.MeshBasicMaterial({
                color: 0x38bdf8,
                transparent: true,
                opacity: 0.24,
                side: THREE.DoubleSide,
                depthWrite: false,
              })
            );
            dome.position.y = 0.08;
            dome.name = 'cover_dome';
            piece.add(dome);
          }

          if (sol.prestandoEscudoUid) {
            currentLent.set(sol.uid, sol.prestandoEscudoUid);
          }

          // Escudo proyectado flotante frente al aliado que tiene un escudo prestado (+3)
          if ((sol.escudoPrestado ?? 0) > 0) {
            const projShield = new THREE.Mesh(
              new THREE.BoxGeometry(0.76, 0.92, 0.08),
              new THREE.MeshBasicMaterial({
                color: 0x22d3ee,
                transparent: true,
                opacity: 0.42,
                side: THREE.DoubleSide,
                depthWrite: false,
              })
            );
            projShield.position.set(0, 0.72, 0.72);
            projShield.name = 'cover_dome';
            piece.add(projShield);

            const projRim = new THREE.Mesh(
              new THREE.EdgesGeometry(new THREE.BoxGeometry(0.76, 0.92, 0.08)),
              new THREE.LineBasicMaterial({ color: 0xfde047 })
            );
            projRim.position.set(0, 0.72, 0.72);
            piece.add(projRim);
          }

          const fig = piece.getObjectByName('unit_figure');
          if (fig) {
            fig.userData.phaseOffset = i * 1.15 + idx * 0.7;
            if (esAerea) fig.userData.hoverFairy = true;
          }
          piece.traverse((ch) => {
            if (ch.name === 'cape' || ch.name === 'wing_l' || ch.name === 'wing_r') {
              ch.userData.phaseOffset = i * 1.3 + idx * 0.5;
            }
          });

          const seleccionado =
            idx === 0 &&
            ((modo.tipo === 'ATACAR' && modo.uidAtacante === sol.uid) ||
              (modo.tipo === 'DIVIDIR_GEMELOS' && modo.uidAtacante === sol.uid));
          const atacablePropio =
            idx === 0 && esMiTurno && modo.tipo === 'NINGUNO' && puedeAtacar(estado, humano, sol);
          const esObjetivoHada =
            idx === 1 && modo.tipo === 'HADA' && targetsHadaRival.some((t) => t.uid === sol.uid);
          const esElegidoHada = idx === 1 && modo.tipo === 'HADA' && modo.elegidos.includes(sol.uid);
          const esPrimeroGemelos =
            idx === 1 && modo.tipo === 'DIVIDIR_GEMELOS' && modo.primerObjetivoUid === sol.uid;
          const enRangoCarril =
            !atacanteActivo || puedeAtacarObjetivoPorCarril(atacanteActivo, rival, sol.uid);
          const esObjetivoAtaque =
            idx === 1 &&
            ((modo.tipo === 'ATACAR' && enRangoCarril) ||
              (modo.tipo === 'SOPOR' && sol.turnosDormido === 0) ||
              (modo.tipo === 'HADA_SOPOR' && modo.opcion === 'dormir_enemigo' && sol.turnosDormido === 0) ||
              (modo.tipo === 'DIVIDIR_GEMELOS' && !esPrimeroGemelos && enRangoCarril));
          const esObjetivoCubrir =
            idx === 0 &&
            modo.tipo === 'CUBRIR' &&
            puedeCubrir(estado, humano, modo.uidProtector, sol.uid);
          const tipoCob = esObjetivoCubrir
            ? (() => {
                const prot = humano.soldados.find((s) => s.uid === (modo.tipo === 'CUBRIR' ? modo.uidProtector : ''));
                return prot ? tipoCoberturaPermitida(prot, sol) : null;
              })()
            : null;

          const esObjetivoAliado =
            idx === 0 &&
            (modo.tipo === 'TRIBUTO' ||
              (modo.tipo === 'TRASCENDER_CARTA' && !sol.trasciende) ||
              (modo.tipo === 'DESPLEGAR' &&
                modo.idCarta === 'guardian' &&
                Boolean(modo.entrarCubriendo) &&
                !sol.cubriendoUid) ||
              (modo.tipo === 'DESPLEGAR' &&
                modo.idCarta === 'lancero' &&
                puedeFusionarArqueroDesdeMano(estado, humano, modo.indiceMano, sol.uid)) ||
              (modo.tipo === 'CURAR_HADA' && sol.pv < pvMaxEfectivos(humano, sol)) ||
              (modo.tipo === 'HADA_SOPOR' && modo.opcion === 'dormir_aliado' && sol.turnosDormido === 0) ||
              (modo.tipo === 'UNIR_GEMELOS' &&
                puedeUnirArqueros(estado, humano, modo.uidOrigen, sol.uid)) ||
              modo.tipo === 'JOYA' ||
              modo.tipo === 'PRESTADA' ||
              (modo.tipo === 'EDIFICIO' && modo.accion !== 'reparar'));

          const protectorObj = idx === 1 ? obtenerProtectorDe(rival, sol.uid) : null;
          const objetivoDanioReal = protectorObj ?? sol;
          const solDanioPreview =
            idx === 1 && atacanteActivo && esObjetivoAtaque && modo.tipo === 'ATACAR'
              ? calcularDanioAUnidad(estado, humano, atacanteActivo, objetivoDanioReal, rival)
              : idx === 1 && esObjetivoAtaque && modo.tipo === 'DIVIDIR_GEMELOS'
                ? objetivoDanioReal.inmune ? 0 : REGLAS.danioArquerosGemelosDividido
                : null;
          const solEsLetal =
            solDanioPreview !== null &&
            !protectorObj &&
            solDanioPreview >= sol.pv + sol.escudo + (sol.mantoTrascender ?? 0);

          if (seleccionado || esElegidoHada || esPrimeroGemelos) {
            piece.add(crearAnilloSeleccion(0xfacc15, 0.98, 0.98));
          } else if (solEsLetal) {
            piece.add(crearAnilloSeleccion(0xef4444, 1.08, 1.0));
          } else if (esObjetivoHada || esObjetivoAtaque) {
            piece.add(crearAnilloSeleccion(0xf97316, 0.94, 0.92));
          } else if (esObjetivoCubrir) {
            piece.add(
              crearAnilloSeleccion(tipoCob === 'prestado' ? 0xfde047 : 0x38bdf8, 0.98, 0.96)
            );
          } else if (esObjetivoAliado) {
            piece.add(crearAnilloSeleccion(0x22d3ee, 0.94, 0.92));
          } else if (atacablePropio) {
            piece.add(crearAnilloSeleccion(0x4ade80, 0.86, 0.65));
          }

          if (sol.pv === 1) {
            habilitarParpadeoRojo(piece);
            piece.add(crearAnilloSeleccion(0xef4444, 0.88, 0.82));
          }

          const tituloUnidad =
            sol.nombrePropio ??
            (sol.arquerosGemelos
              ? 'Gemelos'
              : nombreCarta(sol.id, NATURALEZA_LIDER[j.lider]));

          unitMetaRef.current.set(sol.uid, {
            nombre: tituloUnidad,
            idCarta: sol.id,
            esRival: idx === 1,
          });

          const badge = createUnitBadgeSprite({
            pv: sol.pv,
            pvMax: pvMaxEfectivos(j, sol),
            escudo: sol.escudo,
            escudoPrestado: sol.escudoPrestado,
            borderColor: colorHexPorCarta(sol.id),
            esRival: idx === 1,
            esCritico: sol.pv === 1,
          });
          badge.scale.set(idx === 1 ? 1.74 : 1.58, idx === 1 ? 0.36 : 0.34, 1);
          badge.position.set(0, idx === 1 ? 2.18 : 2.08, 0);
          piece.add(badge);

          if (solDanioPreview !== null) {
            const label = protectorObj
              ? `→Prot -${solDanioPreview}`
              : solEsLetal
                ? `KO -${solDanioPreview}`
                : `-${solDanioPreview}`;
            const koTag = createLethalTagSprite(label, solEsLetal);
            koTag.position.set(0, idx === 1 ? 2.58 : 2.48, 0);
            piece.add(koTag);
          }

          // Signos 3D flotantes compactos sobre la barra fina (aumentos, escudos, protecciones)
          const unitSigns: { kind: StatusSignKind; text: string }[] = [];
          if (sol.bonusAtaque > 0) {
            unitSigns.push({ kind: 'atq', text: `+${sol.bonusAtaque}` });
          }
          if (sol.escudo > 0) {
            unitSigns.push({ kind: 'escudo', text: `+${sol.escudo}` });
          }
          if ((sol.escudoPrestado ?? 0) > 0) {
            unitSigns.push({ kind: 'prestado', text: `+${sol.escudoPrestado}` });
          }
          if (sol.mantoTrascender > 0) {
            unitSigns.push({ kind: 'manto', text: `+${sol.mantoTrascender}` });
          }
          if (sol.trasciende) {
            unitSigns.push({ kind: 'trasciende', text: 'TRAS' });
          }
          if (sol.inmune) {
            unitSigns.push({ kind: 'inmune', text: 'INM' });
          }

          if (unitSigns.length > 0) {
            const shown = unitSigns.slice(0, 3);
            const signY = solDanioPreview !== null ? (idx === 1 ? 3.04 : 2.94) : (idx === 1 ? 2.58 : 2.46);
            shown.forEach((s, si) => {
              const sp = createStatusIconSprite(s.kind, s.text);
              const off = (si - (shown.length - 1) / 2) * 0.86;
              sp.position.set(off, signY, 0);
              sp.renderOrder = 26;
              piece.add(sp);
            });
            const auraColor = sol.bonusAtaque > 0 ? 0xfbbf24 : (sol.escudo > 0 || (sol.escudoPrestado ?? 0) > 0 || sol.mantoTrascender > 0) ? 0x38bdf8 : 0xc084fc;
            const auraRing = new THREE.Mesh(
              new THREE.TorusGeometry(0.68, 0.045, 8, 28),
              new THREE.MeshBasicMaterial({
                color: auraColor,
                transparent: true,
                opacity: 0.72,
                depthWrite: false,
              })
            );
            auraRing.rotation.x = Math.PI / 2;
            auraRing.position.y = 0.24;
            piece.add(auraRing);
          }

          group.add(piece);
        });
      });

      // Vínculo visual luminoso (arco cian sólido) para cobertura total y (arco cian-dorado fino) para escudo prestado
      j.soldados.forEach((sol) => {
        if (sol.cubriendoUid) {
          const from = localSolPos.get(sol.uid);
          const to = localSolPos.get(sol.cubriendoUid);
          if (from && to) {
            const mid = new THREE.Vector3().lerpVectors(from, to, 0.5);
            mid.y += 1.45;
            const curve = new THREE.QuadraticBezierCurve3(
              new THREE.Vector3(from.x, 0.9, from.z),
              mid,
              new THREE.Vector3(to.x, 0.9, to.z)
            );
            const tube = new THREE.Mesh(
              new THREE.TubeGeometry(curve, 18, 0.06, 8, false),
              new THREE.MeshBasicMaterial({
                color: 0x38bdf8,
                transparent: true,
                opacity: 0.88,
              })
            );
            group.add(tube);
          }
        }
        if (sol.prestandoEscudoUid) {
          const from = localSolPos.get(sol.uid);
          const to = localSolPos.get(sol.prestandoEscudoUid);
          if (from && to) {
            const mid = new THREE.Vector3().lerpVectors(from, to, 0.5);
            mid.y += 1.9;
            const curve = new THREE.QuadraticBezierCurve3(
              new THREE.Vector3(from.x, 1.05, from.z),
              mid,
              new THREE.Vector3(to.x, 1.05, to.z)
            );
            const tube = new THREE.Mesh(
              new THREE.TubeGeometry(curve, 22, 0.032, 8, false),
              new THREE.MeshBasicMaterial({
                color: 0x67e8f9,
                transparent: true,
                opacity: 0.82,
              })
            );
            group.add(tube);
          }
        }
      });
    };

    renderSide(rival, 1);
    renderSide(humano, 0);

    // === PLATAFORMAS 3D INTERACTIVAS PARA DESPLEGAR CARTA EN CARRIL (3 terrestre / 2 aéreo no excluyentes) ===
    if (modo.tipo === 'DESPLEGAR') {
      const def = CARTAS[modo.idCarta];
      const esCartaAerea = def.tipo !== 'defensa' && esVoladora(modo.idCarta);
      const maxCupo = esCartaAerea ? REGLAS.maxVoladoresPorCarril : REGLAS.maxTerrestresPorCarril;
      const padZ = def.tipo === 'defensa' ? 4.75 : esCartaAerea ? 2.15 : 2.85;
      ([0, 1, 2] as Carril[]).forEach((c) => {
        const px = LANES_X[c];
        const ocupado =
          def.tipo === 'defensa'
            ? humano.defensas.filter((d) => d.carril === c).length
            : contarEnCarrilPorTipo(humano, c, esCartaAerea);
        const libre =
          def.tipo === 'defensa' ? true : cupoLibreEnCarril(humano, modo.idCarta, c);
        const padGroup = new THREE.Group();
        padGroup.position.set(px, esCartaAerea ? 0.35 : 0.06, padZ);
        padGroup.userData.hitMeta = {
          kind: 'lane',
          jugadorIndice: 0,
          carril: c,
        } satisfies HitMeta;

        const baseColor = !libre
          ? 0xef4444
          : def.tipo === 'defensa'
            ? 0x3b82f6
            : esCartaAerea
              ? 0x22d3ee
              : 0xfacc15;
        const borderColor = !libre
          ? 0xfca5a5
          : def.tipo === 'defensa'
            ? 0x93c5fd
            : esCartaAerea
              ? 0x67e8f9
              : 0xfef08a;

        const padBase = new THREE.Mesh(
          new THREE.BoxGeometry(2.3, 0.09, 1.85),
          new THREE.MeshBasicMaterial({
            color: baseColor,
            transparent: true,
            opacity: libre ? 0.34 : 0.16,
            depthWrite: false,
          })
        );
        padGroup.add(padBase);

        const padBorder = new THREE.Mesh(
          new THREE.RingGeometry(0.95, 1.15, 28),
          new THREE.MeshBasicMaterial({
            color: borderColor,
            transparent: true,
            opacity: libre ? 0.92 : 0.45,
            side: THREE.DoubleSide,
            depthWrite: false,
          })
        );
        padBorder.rotation.x = -Math.PI / 2;
        padBorder.position.y = 0.05;
        padBorder.userData.pulse = libre;
        padGroup.add(padBorder);

        const tagBase = c === 0 ? 'IZQ' : c === 1 ? 'CENTRO' : 'DER';
        const tagTexto =
          def.tipo === 'defensa'
            ? tagBase
            : `${tagBase} ${ocupado}/${maxCupo}`;
        const lbl = buildDamageNumberSprite(
          tagTexto,
          !libre ? '#fca5a5' : def.tipo === 'defensa' ? '#93c5fd' : esCartaAerea ? '#67e8f9' : '#fef08a'
        );
        lbl.scale.set(1.75, 0.72, 1);
        lbl.position.y = 0.95;
        padGroup.add(lbl);

        group.add(padGroup);
      });
    }

    // === PLATAFORMAS 3D PARA LLUVIA DE FLECHAS DE ARQUEROS GEMELOS ===
    if (modo.tipo === 'LLUVIA_FLECHAS') {
      ([0, 1, 2] as Carril[]).forEach((c) => {
        const cant =
          rival.soldados.filter((s) => s.carril === c).length +
          rival.defensas.filter((d) => d.pv > 0 && d.carril === c).length;
        const px = LANES_X[c];
        const padGroup = new THREE.Group();
        padGroup.position.set(px, 0.08, -3.2);
        padGroup.userData.hitMeta = {
          kind: 'lane',
          jugadorIndice: 1,
          carril: c,
        } satisfies HitMeta;

        const padBase = new THREE.Mesh(
          new THREE.BoxGeometry(2.5, 0.09, 4.4),
          new THREE.MeshBasicMaterial({
            color: cant > 0 ? 0xf59e0b : 0x475569,
            transparent: true,
            opacity: cant > 0 ? 0.28 : 0.12,
            depthWrite: false,
          })
        );
        padGroup.add(padBase);

        const padBorder = new THREE.Mesh(
          new THREE.RingGeometry(1.02, 1.24, 28),
          new THREE.MeshBasicMaterial({
            color: cant > 0 ? 0xfef08a : 0x94a3b8,
            transparent: true,
            opacity: cant > 0 ? 0.95 : 0.4,
            side: THREE.DoubleSide,
            depthWrite: false,
          })
        );
        padBorder.rotation.x = -Math.PI / 2;
        padBorder.position.y = 0.06;
        padBorder.userData.pulse = cant > 0;
        padGroup.add(padBorder);

        const lbl = buildDamageNumberSprite(
          cant > 0 ? `LLUVIA · ${cant}` : 'VACÍO',
          cant > 0 ? '#fde047' : '#94a3b8'
        );
        lbl.scale.set(1.9, 0.76, 1);
        lbl.position.y = 1.65;
        padGroup.add(lbl);

        group.add(padGroup);
      });
    }

    // Detectar nuevas coberturas y préstamos de escudo para disparar VFX claros
    const vfx = vfxGroupRef.current;
    if (vfx) {
      const emitBurst = (uid: string, colorHex: number, text: string) => {
        const pPos = newPosMap.get(uid);
        if (!pPos) return;
        const now = performance.now();
        const ring = new THREE.Mesh(
          new THREE.RingGeometry(0.45, 0.82, 28),
          new THREE.MeshBasicMaterial({
            color: colorHex,
            transparent: true,
            opacity: 0.95,
            side: THREE.DoubleSide,
            depthWrite: false,
          })
        );
        ring.rotation.x = -Math.PI / 2;
        ring.position.set(pPos.x, 0.16, pPos.z);
        vfx.add(ring);
        effectsRef.current.push({
          kind: 'ring',
          mesh: ring,
          startedAt: now,
          durationMs: 650,
          baseScale: 2.35,
        });
        const label = buildDamageNumberSprite(text, colorHex === 0x22d3ee ? '#67e8f9' : '#38bdf8');
        label.position.set(pPos.x, 2.85, pPos.z);
        vfx.add(label);
        effectsRef.current.push({
          kind: 'text',
          mesh: label,
          startedAt: now,
          durationMs: 1180,
        });
      };

      currentCovers.forEach((coveredUid, protectorUid) => {
        if (prevCoversRef.current.get(protectorUid) !== coveredUid) {
          emitBurst(protectorUid, 0x38bdf8, 'CUBRE +2');
        }
      });
      currentLent.forEach((targetUid, lenderUid) => {
        if (prevLentRef.current.get(lenderUid) !== targetUid) {
          emitBurst(targetUid, 0x22d3ee, 'ESCUDO +3');
        }
      });
    }
    prevCoversRef.current = currentCovers;
    prevLentRef.current = currentLent;

    // Detectar bonos de ATQ/ESC aplicados (en campo o pre-despliegue) y lanzar chispa desde el legendario
    const currentBonuses = new Map<string, { atq: number; esc: number; jugadorIndice: 0 | 1 }>();
    ([0, 1] as const).forEach((jIdx) => {
      const jug = estado.jugadores[jIdx];
      jug.soldados.forEach((s) => {
        currentBonuses.set(s.uid, { atq: s.bonusAtaque, esc: s.escudo, jugadorIndice: jIdx });
      });
      jug.defensas.forEach((d) => {
        currentBonuses.set(d.uid, { atq: 0, esc: d.escudo, jugadorIndice: jIdx });
      });
    });

    const prevB = prevBonusesRef.current;
    if (prevB && vfx) {
      const emitEmpowerSpark = (
        jIdx: 0 | 1,
        uid: string,
        kind: 'atq' | 'esc',
        delta: number,
        delayMs: number
      ) => {
        const targetFloor = newPosMap.get(uid);
        if (!targetFloor) return;
        const now = performance.now();
        const colorHex = kind === 'atq' ? 0xffc83d : 0x38bdf8;
        const colorStr = kind === 'atq' ? '#ffd166' : '#7dd3fc';
        const text = kind === 'atq' ? `+${delta} ATQ` : `+${delta} ESC`;
        const signoZ = jIdx === 0 ? 1 : -1;
        const castleZ = jIdx === 0 ? 7.45 : -7.45;
        const fromPos = new THREE.Vector3(0, 3.65, castleZ - signoZ * 1.1);
        const toPos = new THREE.Vector3(targetFloor.x, 1.35, targetFloor.z);

        if (settingsRef.current.reducirAnimaciones) {
          const eLbl = buildDamageNumberSprite(text, colorStr);
          eLbl.position.set(toPos.x, 2.95, toPos.z);
          vfx.add(eLbl);
          effectsRef.current.push({
            kind: 'text',
            mesh: eLbl,
            startedAt: now,
            durationMs: 1180,
            baseScale: 1.05,
          });
          return;
        }

        const orbGroup = new THREE.Group();
        const core = new THREE.Mesh(
          new THREE.SphereGeometry(0.19, 12, 10),
          new THREE.MeshBasicMaterial({ color: 0xffffff, depthWrite: false })
        );
        const halo = new THREE.Mesh(
          new THREE.SphereGeometry(0.38, 12, 10),
          new THREE.MeshBasicMaterial({
            color: colorHex,
            transparent: true,
            opacity: 0.65,
            depthWrite: false,
          })
        );
        const ringOrb = new THREE.Mesh(
          new THREE.RingGeometry(0.36, 0.5, 16),
          new THREE.MeshBasicMaterial({
            color: colorHex,
            transparent: true,
            opacity: 0.9,
            side: THREE.DoubleSide,
            depthWrite: false,
          })
        );
        orbGroup.add(core, halo, ringOrb);
        orbGroup.position.copy(fromPos);
        vfx.add(orbGroup);

        projectilesRef.current.push({
          mesh: orbGroup,
          from: fromPos,
          to: toPos,
          startedAt: combatClockMsRef.current + delayMs,
          durationMs: 620,
          arcHeight: 2.5,
          targetUid: uid,
          danio: 0,
          esMuerte: false,
          colorHex,
          esHada: false,
          isEmpower: true,
          empowerText: text,
          empowerColorStr: colorStr,
        });
      };

      currentBonuses.forEach((cur, uid) => {
        const old = prevB.get(uid);
        const dAtq = cur.atq - (old?.atq ?? 0);
        const dEsc = cur.esc - (old?.esc ?? 0);
        if (dAtq > 0) {
          emitEmpowerSpark(cur.jugadorIndice, uid, 'atq', dAtq, 0);
        }
        if (dEsc > 0) {
          emitEmpowerSpark(cur.jugadorIndice, uid, 'esc', dEsc, dAtq > 0 ? 150 : 0);
        }
      });
    }
    prevBonusesRef.current = currentBonuses;

    // Conservar posiciones anteriores para unidades recién caídas durante animaciones en vuelo
    newPosMap.forEach((v, k) => unitPositionsRef.current.set(k, v));
  }, [estado, modo, esMiTurno, humano, rival]);

  // Acción contextual para el popup de edificio 3D
  const edificioAbiertoActivo = edificioAbierto
    ? humano.residentesActivos.includes(edificioAbierto)
    : false;
  const edificioAbiertoUsado = edificioAbierto
    ? Boolean(humano.edificiosUsados[edificioAbierto])
    : false;
  const descartesSoldado = useMemo(() => soldadosEnDescarte(humano), [humano]);
  const joyasRotas = useMemo(() => joyasRecuperables(estado, humano), [estado, humano]);

  const edActions = (ed: NombreEdificio) => {
    const activo = humano.residentesActivos.includes(ed);
    const usado = Boolean(humano.edificiosUsados[ed]);
    if (!activo || usado) {
      return (
        <p className="text-[11px] text-[#cbd5e1]">
          {usado ? 'Ya usaste este edificio en esta fase.' : 'Inactivo en esta fase.'}
        </p>
      );
    }
    if (ed === 'Taller del Enano') {
      const puedeRep = puedeUsarEdificio(estado, humano, 'reparar');
      return (
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            disabled={!puedeRep}
            onClick={() => {
              onIniciarEdificio('reparar');
              setEdificioAbierto(null);
            }}
            className="px-2.5 py-1.5 rounded-lg bg-[#2563eb] hover:bg-[#3b82f6] disabled:opacity-40 text-white text-[11px] font-semibold cursor-pointer disabled:cursor-not-allowed"
          >
            Reparar defensa rota ({REGLAS.costePueblo}h)
          </button>
          {puedeRep &&
            joyasRotas.map((clave) => (
              <button
                key={clave}
                type="button"
                onClick={() => {
                  onRecuperarJoyaEnEdificio(clave);
                  setEdificioAbierto(null);
                }}
                className="px-2.5 py-1.5 rounded-lg bg-[#7c3aed] hover:bg-[#8b5cf6] text-white text-[11px] font-semibold cursor-pointer"
              >
                Recuperar {clave.replace('-', ' · ')}
              </button>
            ))}
        </div>
      );
    }
    if (ed === 'Catedral') {
      const puedeCur = puedeUsarEdificio(estado, humano, 'curar');
      const puedeTras = puedeUsarEdificio(estado, humano, 'trascender');
      const puedeRev = puedeUsarEdificio(estado, humano, 'revivir');
      return (
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            disabled={!puedeCur}
            onClick={() => {
              onIniciarEdificio('curar');
              setEdificioAbierto(null);
            }}
            className="px-2.5 py-1.5 rounded-lg bg-[#059669] hover:bg-[#10b981] disabled:opacity-40 text-white text-[11px] font-semibold cursor-pointer disabled:cursor-not-allowed"
          >
            Curar soldado ({REGLAS.costePueblo}h)
          </button>
          <button
            type="button"
            disabled={!puedeTras}
            onClick={() => {
              onIniciarEdificio('trascender');
              setEdificioAbierto(null);
            }}
            className="px-2.5 py-1.5 rounded-lg bg-[#7c3aed] hover:bg-[#8b5cf6] disabled:opacity-40 text-white text-[11px] font-semibold cursor-pointer disabled:cursor-not-allowed"
          >
            Trascender ({REGLAS.costePueblo}h)
          </button>
          {puedeRev && descartesSoldado.length > 0 && (
            <div className="w-full flex flex-wrap gap-1 pt-1">
              {descartesSoldado.slice(0, 6).map((id) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    onRevivirEnEdificio(id);
                    setEdificioAbierto(null);
                  }}
                  className="px-2 py-1 rounded-md bg-[#0d9488] hover:bg-[#14b8a6] text-white text-[10.5px] font-semibold cursor-pointer"
                >
                  Revivir {nombreCarta(id, NATURALEZA_LIDER[humano.lider])}
                </button>
              ))}
            </div>
          )}
        </div>
      );
    }
    const puedeRec = puedeUsarEdificio(estado, humano, 'reclutar');
    const puedeTor = puedeUsarEdificio(estado, humano, 'entregar_torre');
    return (
      <div className="flex flex-wrap gap-1.5">
        <button
          type="button"
          disabled={!puedeRec}
          onClick={() => {
            onIniciarEdificio('reclutar');
            setEdificioAbierto(null);
          }}
          className="px-2.5 py-1.5 rounded-lg bg-[#d97706] hover:bg-[#f59e0b] disabled:opacity-40 text-white text-[11px] font-semibold cursor-pointer disabled:cursor-not-allowed"
        >
          Reclutar soldado ({REGLAS.costePueblo}h)
        </button>
        <button
          type="button"
          disabled={!puedeTor}
          onClick={() => {
            onIniciarEdificio('entregar_torre');
            setEdificioAbierto(null);
          }}
          className="px-2.5 py-1.5 rounded-lg bg-[#2563eb] hover:bg-[#3b82f6] disabled:opacity-40 text-white text-[11px] font-semibold cursor-pointer disabled:cursor-not-allowed"
        >
          Entregar Torre ({REGLAS.costePueblo}h)
        </button>
      </div>
    );
  };

  return (
    <section
      aria-label="Arena 3D de Equinoccio"
      className="relative flex-1 min-h-0 w-full rounded-2xl overflow-hidden border border-[#e2c680]/45 bg-[#0d1633] shadow-[0_12px_40px_rgba(0,0,0,0.5)] select-none"
    >
      {/* Lienzo WebGL 3D puro (sin backdrop-blur encima) */}
      <div ref={mountRef} className="absolute inset-0" />

      {sinWebGL && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#0d1633] text-[#f8f5ec] p-6 text-center">
          <p className="text-sm max-w-sm">
            Tu navegador no tiene aceleración WebGL activa. Usa el botón <strong>2D</strong> en la barra superior para jugar en vista clásica.
          </p>
        </div>
      )}

      {/* Guía de turno compacta arriba + menú compacto desplegable de cámara */}
      <div className="absolute top-2 left-2 right-2 sm:top-2.5 sm:left-2.5 sm:right-2.5 z-20 pointer-events-none flex items-start justify-between gap-1.5">
        <div className="pointer-events-auto max-w-[calc(100%-64px)] sm:max-w-[65%] rounded-lg border border-[#e2c680]/35 bg-[#0d152a]/92 px-2 py-1 sm:px-2.5 sm:py-1 text-[10px] sm:text-[11px] leading-snug font-medium text-[#f8f5ec] shadow">
          {textoGuia}
        </div>

        {/* Banner compacto de eliminación: muestra exactamente qué carta mató a cuál */}
        {ultimoKO && (
          <div
            key={ultimoKO.uid}
            aria-live="polite"
            className={`absolute left-0 top-full mt-1.5 flex items-center gap-2 px-2.5 py-1.5 rounded-xl border-2 shadow-[0_8px_22px_rgba(0,0,0,0.72)] eq-anim-enter pointer-events-none max-w-[calc(100%-86px)] ${
              ultimoKO.victimaEsRival
                ? 'border-[#f5c451] bg-[#1e1508]/95 text-[#fff5d6]'
                : 'border-[#fb7185] bg-[#2a0c16]/96 text-[#ffe4e6]'
            }`}
          >
            <div className="w-7 h-7 rounded-lg overflow-hidden border border-white/35 shrink-0 bg-black/40">
              <CardArt
                id={ultimoKO.atacanteId}
                naturalezaLider={NATURALEZA_LIDER[ultimoKO.atacanteEsRival ? rival.lider : humano.lider]}
              />
            </div>
            <div className="flex items-center gap-1.5 min-w-0 text-[10.5px] sm:text-[11.5px] leading-tight">
              <span className="font-extrabold truncate">
                {ultimoKO.atacanteEsRival ? ultimoKO.atacanteNombre : `Tu ${ultimoKO.atacanteNombre}`}
              </span>
              <Skull
                className={`w-3.5 h-3.5 shrink-0 ${
                  ultimoKO.victimaEsRival ? 'text-[#facc15]' : 'text-[#fb7185]'
                }`}
              />
              <span className="font-bold truncate">
                {ultimoKO.victimaEsRival ? ultimoKO.victimaNombre : `tu ${ultimoKO.victimaNombre}`}
              </span>
              <span className="px-1 py-0.5 rounded bg-black/45 text-[9.5px] font-black tabular-nums shrink-0">
                -{ultimoKO.danio}
              </span>
            </div>
            {ultimoKO.victimaId && (
              <div className="w-7 h-7 rounded-lg overflow-hidden border border-[#fb7185]/60 shrink-0 opacity-70 grayscale bg-black/40">
                <CardArt
                  id={ultimoKO.victimaId}
                  naturalezaLider={NATURALEZA_LIDER[ultimoKO.victimaEsRival ? rival.lider : humano.lider]}
                />
              </div>
            )}
          </div>
        )}

        {/* Botón minimalista desplegable de cámara 3D */}
        <div className="relative pointer-events-auto shrink-0">
          <button
            type="button"
            onClick={() => setMenuCamaraAbierto((v) => !v)}
            aria-expanded={menuCamaraAbierto}
            aria-label="Opciones de cámara"
            title="Cámara 3D"
            className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-[10px] font-bold cursor-pointer transition-colors shadow ${
              menuCamaraAbierto
                ? 'border-[#e5b34c] bg-[#e5b34c] text-[#171209]'
                : 'border-[#e2c680]/35 bg-[#0b1224]/90 text-[#f8f5ec] hover:bg-[#131f3d]'
            }`}
          >
            <Camera className="w-3 h-3" />
            <span className="uppercase">{preset[0]}</span>
            {camaraDinamica && (
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  menuCamaraAbierto ? 'bg-[#171209]' : 'bg-[#38bdf8]'
                }`}
                aria-hidden="true"
              />
            )}
          </button>

          {menuCamaraAbierto && (
            <div className="absolute right-0 top-full mt-1 w-[132px] rounded-xl border border-[#e2c680]/50 bg-[#0b1326]/97 p-1.5 shadow-[0_10px_24px_rgba(0,0,0,0.65)] flex flex-col gap-1 z-30">
              {(['tactica', 'cercana', 'baja'] as PresetCamara[]).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => {
                    aplicarPreset(p);
                    setMenuCamaraAbierto(false);
                  }}
                  className={`w-full text-left px-2 py-1 rounded-lg text-[10.5px] font-semibold capitalize cursor-pointer transition-colors ${
                    preset === p
                      ? 'bg-[#e5b34c] text-[#171209]'
                      : 'text-[#e2e8f0] hover:bg-white/10'
                  }`}
                >
                  {p}
                </button>
              ))}
              {onToggleCamaraDinamica && (
                <button
                  type="button"
                  onClick={() => {
                    onToggleCamaraDinamica();
                  }}
                  aria-pressed={camaraDinamica}
                  className={`w-full flex items-center justify-between px-2 py-1 rounded-lg text-[10.5px] font-semibold border cursor-pointer transition-colors mt-0.5 ${
                    camaraDinamica
                      ? 'bg-[#38bdf8]/20 text-[#bae6fd] border-[#38bdf8]/55'
                      : 'text-[#94a3b8] border-white/10 hover:bg-white/10'
                  }`}
                >
                  <span>Auto acción</span>
                  <span>{camaraDinamica ? 'ON' : 'OFF'}</span>
                </button>
              )}
              <div className="px-1.5 pt-1 border-t border-white/10 text-[9px] leading-tight text-[#cbd5e1]/75 hidden sm:block">
                Arrastra para rotar · Rueda para zoom
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Semicírculos compactos de horas (borde izquierdo) con botón Pasar ENTRE ambas horas */}
      <div className="absolute left-0 top-1/2 -translate-y-1/2 z-10 flex flex-col items-start gap-1.5 pointer-events-none">
        <div
          className="w-11 h-13 rounded-r-full border border-l-0 border-[#93c5fd]/55 bg-[#101830]/92 flex flex-col items-center justify-center pr-1 shadow-lg"
          title={`Horas rival: ${rival.horas}`}
        >
          <span className="text-[9px] text-[#93c5fd] font-bold leading-none">Rival</span>
          <span className="text-[14px] font-bold text-[#f8f5ec] tabular-nums leading-tight">
            {rival.horas}h
          </span>
        </div>

        {esMiTurno ? (
          <button
            type="button"
            onClick={onPasarTurno}
            className="pointer-events-auto px-2 py-1 rounded-r-xl border border-l-0 border-[#f5c451]/90 bg-gradient-to-r from-[#3d2c12] to-[#593a12] hover:from-[#e5b34c] hover:to-[#c99228] hover:text-[#171209] font-display text-[10px] font-extrabold tracking-wide text-[#ffe59e] shadow-[0_4px_14px_rgba(0,0,0,0.68)] transition-colors cursor-pointer"
            title="Pasar turno"
          >
            Pasar
          </button>
        ) : (
          <div
            className="px-2 py-0.5 rounded-r-lg border border-l-0 border-white/15 bg-[#101830]/75 text-[9px] font-semibold text-white/50"
            aria-hidden="true"
          >
            ···
          </div>
        )}

        <div
          className="w-11 h-13 rounded-r-full border border-l-0 border-[#fbbf24]/65 bg-[#101830]/92 flex flex-col items-center justify-center pr-1 shadow-lg"
          title={`Tus horas: ${humano.horas}`}
        >
          <span className="text-[9px] text-[#fbbf24] font-bold leading-none">TÚ</span>
          <span className="text-[14px] font-bold text-[#fff3d1] tabular-nums leading-tight">
            {humano.horas}h
          </span>
        </div>
      </div>

      {/* Popup contextual cuando se toca un edificio del pueblo en 3D */}
      {edificioAbierto && (
        <div className="absolute left-2.5 bottom-14 z-20 w-[min(260px,calc(100%-56px))] max-h-[calc(100%-108px)] overflow-y-auto eq-scroll rounded-xl border border-[#e2c680]/45 bg-[#101830]/95 p-3 text-[#f8f5ec] shadow-2xl">
          <div className="flex items-center justify-between gap-2 mb-2">
            <span className="font-display text-sm font-bold text-[#ffe5a3]">
              {edificioAbierto}
              {!edificioAbiertoActivo && (
                <span className="ml-1.5 text-[10px] font-sans text-[#94a3b8]">(Inactivo)</span>
              )}
              {edificioAbiertoActivo && edificioAbiertoUsado && (
                <span className="ml-1.5 text-[10px] font-sans text-[#94a3b8]">(Usado)</span>
              )}
            </span>
            <button
              type="button"
              onClick={() => setEdificioAbierto(null)}
              aria-label="Cerrar edificio"
              className="p-0.5 rounded hover:bg-white/15 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          {edActions(edificioAbierto)}
        </div>
      )}

      {/* Barra horizontal compacta y discreta de acciones de carta (sin invadir el tablero) */}
      {(() => {
        const selUnidad =
          esMiTurno && modo.tipo === 'ATACAR'
            ? humano.soldados.find((s) => s.uid === modo.uidAtacante) ?? null
            : null;
        const tieneAccionesUnidad = Boolean(
          puedeAtacarPueblo ||
            puedeInvocarHadaSeleccionado ||
            puedeCurarHadaSeleccionado ||
            puedeDividirGemelosSeleccionado ||
            puedeUnirGemelosSeleccionado ||
            puedeCubrirSeleccionado ||
            (selUnidad && (selUnidad.cubriendoUid || selUnidad.prestandoEscudoUid)) ||
            (orinDisponible && puedeUsarMartillo) ||
            (resucitadoraDisponible && puedeUsarResucitadora) ||
            puedeSacrificarSeleccionado ||
            (selUnidad && selUnidad.turnosDormido === 0)
        );
        if (!tieneAccionesUnidad && !hayModo) return null;

        const btnBase =
          'inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-[10px] font-bold leading-none whitespace-nowrap cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed transition-colors';

        return (
          <div
            aria-label="Acciones rápidas"
            className="absolute bottom-2 left-1/2 -translate-x-1/2 z-15 max-w-[calc(100%-130px)] pointer-events-none flex flex-col items-center gap-1"
          >
            {/* Submenú compacto de cambio de carril flotando justo encima */}
            {menuCarrilAbierto && selUnidad && selUnidad.turnosDormido === 0 && (
              <div className="pointer-events-auto inline-flex items-center gap-1 rounded-lg border border-[#38bdf8]/75 bg-[#091224]/96 px-1.5 py-1 shadow-xl">
                <span className="text-[9px] font-bold text-[#93c5fd] px-1">
                  {REGLAS.costeCambiarCarril}h:
                </span>
                {([0, 1, 2] as Carril[]).map((c) => {
                  const esActual = selUnidad.carril === c;
                  return (
                    <button
                      key={c}
                      type="button"
                      disabled={esActual || humano.horas < REGLAS.costeCambiarCarril}
                      onClick={() => {
                        setMenuCarrilAbierto(false);
                        onCambiarCarril(selUnidad.uid, c);
                      }}
                      className={`px-2 py-1 rounded text-[9.5px] font-bold cursor-pointer disabled:cursor-not-allowed ${
                        esActual
                          ? 'bg-[#38bdf8]/25 text-[#7dd3fc] border border-[#38bdf8]/50'
                          : 'bg-white/8 hover:bg-[#38bdf8] hover:text-[#081226] text-[#e2e8f0] disabled:opacity-35'
                      }`}
                    >
                      {nombreCarril(c)}
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => setMenuCarrilAbierto(false)}
                  aria-label="Cerrar selector de carril"
                  className="p-0.5 text-[#94a3b8] hover:text-white cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            )}

            <div
              className={`pointer-events-auto flex flex-wrap items-center justify-center gap-1 rounded-xl border px-1.5 py-1 shadow-[0_8px_22px_rgba(0,0,0,0.72)] ${
                diaActual
                  ? 'border-[#e5b84b]/75 bg-[#12162b]/94'
                  : 'border-[#8ac2ff]/75 bg-[#0c1428]/94'
              }`}
            >
              {puedeAtacarPueblo && (
                <button
                  type="button"
                  onClick={callbacksRef.current.onClickPuebloRival}
                  className={`${btnBase} border-[#fca5a5]/75 bg-[#991b1b] hover:bg-[#b91c1c] text-white`}
                >
                  <Castle className="w-3 h-3" />
                  <span>-{danioAlPueblo}</span>
                </button>
              )}
              {puedeInvocarHadaSeleccionado && onInvocarHadaCampeon && (
                <button
                  type="button"
                  onClick={onInvocarHadaCampeon}
                  title="Invocar un Hada al campo (1h)"
                  className={`${btnBase} border-[#fde68a]/80 bg-[#b45309] hover:bg-[#d97706] text-[#fffbeb]`}
                >
                  <Sparkles className="w-3 h-3" />
                  <span>Hada 1h</span>
                </button>
              )}
              {puedeDividirGemelosSeleccionado && (
                <button
                  type="button"
                  onClick={onIniciarDividirGemelosSeleccionado}
                  className={`${btnBase} border-[#fef08a]/75 bg-[#ca8a04] hover:brightness-110 text-[#171209]`}
                >
                  <Users className="w-3 h-3" />
                  <span>3+3</span>
                </button>
              )}
              {puedeDividirGemelosSeleccionado && onIniciarLluviaFlechas && (
                <button
                  type="button"
                  onClick={onIniciarLluviaFlechas}
                  title="Lluvia de flechas: 2 de daño a todos los enemigos de un carril"
                  className={`${btnBase} border-[#fdba74]/80 bg-[#ea580c] hover:brightness-110 text-[#fff7ed]`}
                >
                  <Sparkles className="w-3 h-3" />
                  <span>Lluvia 2</span>
                </button>
              )}
              {puedeUnirGemelosSeleccionado && (
                <button
                  type="button"
                  onClick={onIniciarUnirGemelosSeleccionado}
                  className={`${btnBase} border-[#86efac]/70 bg-[#15803d] hover:brightness-110 text-white`}
                >
                  <Users className="w-3 h-3" />
                  <span>Unir</span>
                </button>
              )}
              {puedeCubrirSeleccionado && (
                <button
                  type="button"
                  onClick={onIniciarCubrirSeleccionado}
                  className={`${btnBase} border-[#93c5fd]/70 bg-[#1d4ed8] hover:brightness-110 text-white`}
                >
                  <Shield className="w-3 h-3" />
                  <span>Cubrir</span>
                </button>
              )}
              {selUnidad && (selUnidad.cubriendoUid || selUnidad.prestandoEscudoUid) && (
                <button
                  type="button"
                  onClick={() => onDejarDeCubrir(selUnidad.uid)}
                  className={`${btnBase} border-[#67e8f9]/70 bg-[#0e7490] hover:brightness-110 text-[#ecfeff]`}
                >
                  <Shield className="w-3 h-3" />
                  <span>{selUnidad.prestandoEscudoUid ? 'Devol.' : 'Soltar'}</span>
                </button>
              )}
              {orinDisponible && puedeUsarMartillo && (
                <button
                  type="button"
                  onClick={onClickMartillo}
                  className={`${btnBase} border-[#d8b4fe]/70 bg-[#7e22ce] hover:brightness-110 text-white`}
                  title="Martillo"
                >
                  <Hammer className="w-3 h-3" />
                  <span>Mart.</span>
                </button>
              )}
              {puedeCurarHadaSeleccionado && onIniciarCurarHada && (
                <button
                  type="button"
                  onClick={onIniciarCurarHada}
                  title="Curar +2 PV a un aliado (1h)"
                  className={`${btnBase} border-[#6ee7b7]/80 bg-[#059669] hover:bg-[#10b981] text-[#ecfdf5]`}
                >
                  <Sparkles className="w-3 h-3" />
                  <span>Curar +2</span>
                </button>
              )}
              {resucitadoraDisponible && puedeUsarResucitadora && (
                <>
                  <button
                    type="button"
                    onClick={onIniciarHadaSoporEnemigo ?? onClickResucitadora}
                    title="Dormir 1 enemigo por 2 rondas"
                    className={`${btnBase} border-[#c4b5fd]/80 bg-[#6d28d9] hover:bg-[#7c3aed] text-white`}
                  >
                    <Sparkles className="w-3 h-3" />
                    <span>Dormir</span>
                  </button>
                  <button
                    type="button"
                    onClick={onIniciarHadaSoporAliado ?? onClickResucitadora}
                    title="Dormir 1 aliado por 1 ronda y curar +3 PV"
                    className={`${btnBase} border-[#5eead4]/80 bg-[#0f766e] hover:bg-[#0d9488] text-white`}
                  >
                    <Sparkles className="w-3 h-3" />
                    <span>Arrullar +3</span>
                  </button>
                </>
              )}
              {puedeSacrificarSeleccionado && (
                <button
                  type="button"
                  onClick={onSacrificarSeleccionado}
                  className={`${btnBase} border-[#fca5a5]/60 bg-[#7f1d1d] hover:brightness-110 text-[#fecaca]`}
                  title="Sacrificar por +1h"
                >
                  <Flame className="w-3 h-3 text-[#fb923c]" />
                  <span>+1h</span>
                </button>
              )}
              {selUnidad && selUnidad.turnosDormido === 0 && (
                <>
                  <button
                    type="button"
                    disabled={humano.horas < REGLAS.costeCambiarCarril}
                    onClick={() => setMenuCarrilAbierto((v) => !v)}
                    title={`Cambiar carril (${REGLAS.costeCambiarCarril}h)`}
                    className={`${btnBase} ${
                      menuCarrilAbierto
                        ? 'border-[#38bdf8] bg-[#0ea5e9] text-[#081226]'
                        : 'border-[#38bdf8]/60 bg-[#122442] hover:bg-[#1a3460] text-[#bae6fd]'
                    }`}
                  >
                    <span>⇄{selUnidad.carril === 0 ? 'I' : selUnidad.carril === 1 ? 'C' : 'D'}</span>
                  </button>
                  <button
                    type="button"
                    disabled={humano.horas < REGLAS.costeCruzarPuente}
                    onClick={() => onCruzarPuente(selUnidad.uid)}
                    className={`${btnBase} border-[#7dd3fc]/65 bg-[#0369a1] hover:brightness-110 text-white`}
                    title={
                      selUnidad.avanzado
                        ? `Regresar a tu lado (${REGLAS.costeCruzarPuente}h)`
                        : `Cruzar el puente (${REGLAS.costeCruzarPuente}h)`
                    }
                  >
                    {selUnidad.avanzado ? 'Volver' : 'Puente'}
                  </button>
                </>
              )}

              {modo.tipo === 'HADA' && (
                <>
                  {rival.soldados.length > 0 && (
                    <>
                      <button
                        type="button"
                        onClick={() => onCambiarModoHada?.('uno')}
                        className={`${btnBase} ${
                          modo.modoAtaque === 'uno'
                            ? 'border-[#fde047] bg-[#f59e0b] text-[#1c1003]'
                            : 'border-[#fbbf24]/50 bg-[#1a223f] text-[#fde68a]'
                        }`}
                      >
                        2 a 1
                      </button>
                      {rival.soldados.length >= 2 && (
                        <button
                          type="button"
                          onClick={() => onCambiarModoHada?.('dos')}
                          className={`${btnBase} ${
                            (modo.modoAtaque ?? 'dos') === 'dos'
                              ? 'border-[#fde047] bg-[#f59e0b] text-[#1c1003]'
                              : 'border-[#fbbf24]/50 bg-[#1a223f] text-[#fde68a]'
                          }`}
                        >
                          1+1
                        </button>
                      )}
                    </>
                  )}
                  <button
                    type="button"
                    onClick={() => onHadaSinAtacar?.()}
                    className={`${btnBase} border-[#7dd3fc]/75 bg-[#0369a1] hover:brightness-110 text-white`}
                  >
                    <span>Colocar {nombreCarril(modo.carril ?? 1)}</span>
                  </button>
                </>
              )}

              {modo.tipo === 'DESPLEGAR' &&
                modo.idCarta === 'guardian' &&
                humano.soldados.some((s) => !s.cubriendoUid) && (
                  <button
                    type="button"
                    onClick={() => onToggleGuardianEntrarCubriendo?.()}
                    className={`${btnBase} ${
                      modo.entrarCubriendo
                        ? 'border-[#7dd3fc] bg-[#0284c7] text-white'
                        : 'border-[#38bdf8]/55 bg-[#0e2240] text-[#bae6fd]'
                    }`}
                  >
                    <Shield className="w-3 h-3" />
                    <span>{modo.entrarCubriendo ? 'Toca aliado' : 'Cubrir al entrar'}</span>
                  </button>
                )}

              {hayModo && (
                <button
                  type="button"
                  onClick={onCancelarModo}
                  aria-label="Cancelar acción"
                  className={`${btnBase} border-white/25 bg-white/10 hover:bg-white/20 text-white`}
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
          </div>
        );
      })()}

      {/* Dos botones pequeños de bonos (ATQ / DEF) siempre visibles en la esquina inferior derecha del tablero */}
      <div className="absolute bottom-2 right-2 z-20 flex items-center gap-1.5">
        {modo.tipo === 'DESPLEGAR' ? (
          <>
            {CARTAS[modo.idCarta].tipo !== 'defensa' && (
              <button
                type="button"
                disabled={
                  tributosAtaque.length <= modo.bonosAtq ||
                  humano.bonosUsadosRonda + modo.bonosAtq + modo.bonosDef >= REGLAS.maxBonosTierraPorRonda
                }
                onClick={() => onAjustarBonoPreDespliegue?.('aumento', 1)}
                title="Añadir bono de ataque al desplegar"
                className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-[10px] font-extrabold shadow-[0_6px_16px_rgba(0,0,0,0.65)] transition-all cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed ${
                  modo.bonosAtq > 0
                    ? 'border-[#ffe394] bg-gradient-to-b from-[#b83714] to-[#5c1608] text-[#fff4d6]'
                    : 'border-[#f6b85b]/80 bg-gradient-to-b from-[#8f2618] to-[#3d0d09] text-[#ffe7be] hover:brightness-115'
                }`}
              >
                <Swords className="w-3 h-3 text-[#ffd47a]" />
                <span>+{modo.bonosAtq}</span>
              </button>
            )}
            <button
              type="button"
              disabled={
                tributosDefensa.length <= modo.bonosDef ||
                humano.bonosUsadosRonda + modo.bonosAtq + modo.bonosDef >= REGLAS.maxBonosTierraPorRonda
              }
              onClick={() => onAjustarBonoPreDespliegue?.('proteccion', 1)}
              title="Añadir bono de escudo al desplegar"
              className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-[10px] font-extrabold shadow-[0_6px_16px_rgba(0,0,0,0.65)] transition-all cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed ${
                modo.bonosDef > 0
                  ? 'border-[#b0e8ff] bg-gradient-to-b from-[#1a679c] to-[#0a2d4f] text-[#e6f7ff]'
                  : 'border-[#7dd3fc]/80 bg-gradient-to-b from-[#1a4c8a] to-[#0b1f40] text-[#dff4ff] hover:brightness-115'
              }`}
            >
              <Shield className="w-3 h-3 text-[#7dd3fc]" />
              <span>+{modo.bonosDef}</span>
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              disabled={!esMiTurno || tributosAtaque.length === 0}
              onClick={() => {
                if (tributosAtaque[0]) onSeleccionarTributo(tributosAtaque[0].indice);
              }}
              title="Usar bono de ataque en una unidad"
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-[#f5b95b]/80 bg-gradient-to-b from-[#8f2618] to-[#3d0d09] hover:brightness-115 disabled:opacity-35 text-[10px] font-extrabold text-[#ffebd0] shadow-[0_6px_16px_rgba(0,0,0,0.65)] cursor-pointer disabled:cursor-not-allowed"
            >
              <Swords className="w-3 h-3 text-[#ffd26a]" />
              <span className="tabular-nums">{tributosAtaque.length}</span>
            </button>
            <button
              type="button"
              disabled={!esMiTurno || tributosDefensa.length === 0}
              onClick={() => {
                if (tributosDefensa[0]) onSeleccionarTributo(tributosDefensa[0].indice);
              }}
              title="Usar bono de escudo en una unidad"
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-[#7dd3fc]/80 bg-gradient-to-b from-[#1a4e8c] to-[#0a2040] hover:brightness-115 disabled:opacity-35 text-[10px] font-extrabold text-[#e0f5ff] shadow-[0_6px_16px_rgba(0,0,0,0.65)] cursor-pointer disabled:cursor-not-allowed"
            >
              <Shield className="w-3 h-3 text-[#7dd3fc]" />
              <span className="tabular-nums">{tributosDefensa.length}</span>
            </button>
          </>
        )}
      </div>
    </section>
  );
};
