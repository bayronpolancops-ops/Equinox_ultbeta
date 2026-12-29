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
  esDia,
  joyasRecuperables,
  nombreCarta,
  nombreCarril,
  objetivosRivalesHada,
  puedeAtacar,
  puedeAtacarObjetivoPorCarril,
  puedeCubrir,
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
  buildAstrolabeRing,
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
  onSacrificarSeleccionado: () => void;
  onIniciarCubrirSeleccionado: () => void;
  onDejarDeCubrir: (uid: string) => void;
  onIniciarUnirGemelosSeleccionado: () => void;
  onIniciarDividirGemelosSeleccionado: () => void;
  onInvocarHadaCampeon?: () => void;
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
  kind: 'ring' | 'slash' | 'spark' | 'text' | 'flash' | 'pillar' | 'beam' | 'shard';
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

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

function easeInOutQuad(t: number): number {
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
}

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
    onSacrificarSeleccionado,
    onIniciarCubrirSeleccionado,
    onDejarDeCubrir,
    onIniciarUnirGemelosSeleccionado,
    onIniciarDividirGemelosSeleccionado,
    onInvocarHadaCampeon,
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
  const projectilesRef = useRef<ProjectileAnim[]>([]);
  const effectsRef = useRef<ImpactEffect[]>([]);
  const shakesRef = useRef<ShakeAnim[]>([]);
  const cameraPunchRef = useRef<{ startedAt: number; strength: number } | null>(null);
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

  // Dispara animación de combate 3D (flechas / hadas / dash cuerpo a cuerpo Persona 3)
  useEffect(() => {
    const ad = estado.ataqueDirecto;
    if (!ad || ad.uid === lastAttackUidRef.current) return;
    lastAttackUidRef.current = ad.uid;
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

    if (ad.esTorreAuto || ad.esProyectil || ad.atacanteId === 'lancero' || esHada) {
      // === PROYECTIL: DISPARO DE TORRE, FLECHAS (ARQUERO / GEMELOS) O BOLAS ASTRALES (HADA) ===
      const launch = (targetUid: string | null, dmg: number, esMuerte: boolean, delayOffsetMs = 0) => {
        const toPos = resolverDestino(targetUid);
        const start = new THREE.Vector3(fromPos.x, ad.esTorreAuto ? 2.25 : 1.15, fromPos.z);
        const end = new THREE.Vector3(toPos.x, targetUid ? 1.1 : 2.2, toPos.z);
        const mesh = ad.esTorreAuto
          ? buildTowerBoltProjectile(esSolarAtq)
          : esHada
            ? buildFairyBoltProjectile(esSolarAtq)
            : buildArrowProjectile(esSolarAtq, Boolean(ad.esGemelosDividido));
        mesh.position.copy(start);
        vfx.add(mesh);

        projectilesRef.current.push({
          mesh,
          from: start,
          to: end,
          startedAt: now + delayOffsetMs,
          durationMs: ad.esTorreAuto ? 320 : esHada ? 420 : 380,
          arcHeight: ad.esTorreAuto ? 0.35 : esHada ? 1.65 : 2.1,
          targetUid,
          danio: dmg,
          esMuerte,
          colorHex: ad.esTorreAuto
            ? esSolarAtq
              ? 0xffb347
              : 0x60a5fa
            : esHada
              ? esSolarAtq
                ? 0xffcb66
                : 0x7dd3fc
              : ad.esGemelosDividido
                ? 0xfacc15
                : 0xffb347,
          esHada: esHada || Boolean(ad.esTorreAuto),
          esTorreAuto: ad.esTorreAuto,
        });
      };

      launch(ad.objetivoUid, ad.danio, primaryDied, 0);
      if (ad.objetivoSecundarioUid !== undefined) {
        launch(
          ad.objetivoSecundarioUid,
          ad.danioSecundario ?? ad.danio,
          secondaryDied,
          75
        );
      }
      // Pequeño retroceso visual en el tirador
      shakesRef.current.push({ uid: ad.atacanteUid, startedAt: now, durationMs: 180 });
    } else {
      // === CUERPO A CUERPO ESTILO PERSONA 3 SIMPLIFICADO (CAMPEÓN, GUARDIÁN, ENANO, RESUCITADORA) ===
      const targetPos = resolverDestino(ad.objetivoUid);
      const baseRotY = ad.esRival ? Math.PI : 0;
      const dx = targetPos.x - fromPos.x;
      const dz = targetPos.z - fromPos.z;
      const dist = Math.max(0.01, Math.hypot(dx, dz));
      // Se detiene justo frente al objetivo
      const stopDist = ad.objetivoUid ? 1.35 : 2.45;
      const dashTarget = new THREE.Vector3(
        targetPos.x - (dx / dist) * Math.min(stopDist, dist * 0.4),
        0,
        targetPos.z - (dz / dist) * Math.min(stopDist, dist * 0.4)
      );
      const attackRotY = Math.atan2(dx, dz);

      meleeAnimRef.current = {
        attackerUid: ad.atacanteUid,
        attackerId: ad.atacanteId,
        targetUid: ad.objetivoUid,
        from: fromPos,
        to: dashTarget,
        baseRotY,
        attackRotY,
        startedAt: now,
        durationMs: 920,
        impactFired: false,
        danio: ad.danio,
        esMuerte: primaryDied,
        esSolar: esSolarAtq,
      };
    }

    // Cámara dinámica: encuadre cercano 3/4 sin que el castillo tape la visión
    if (settingsRef.current.camaraDinamica && !settingsRef.current.reducirAnimaciones) {
      const targetPos = resolverDestino(ad.objetivoUid);
      const midX = THREE.MathUtils.clamp((fromPos.x + targetPos.x) * 0.5, -4.6, 4.6);
      const midZ = THREE.MathUtils.clamp((fromPos.z + targetPos.z) * 0.5, -6.2, 6.2);
      const span = Math.hypot(targetPos.x - fromPos.x, targetPos.z - fromPos.z);
      const sideSign = midX >= 0 ? -1 : 1;
      const isMelee = !(ad.esTorreAuto || ad.esProyectil || ad.atacanteId === 'lancero' || esHada);
      const atacaCastilloPropio = ad.defensorIndice === 0 && !ad.objetivoUid;

      let focusTarget: THREE.Vector3;
      let focusPos: THREE.Vector3;
      if (atacaCastilloPropio) {
        // Enfocar desde el frente-lateral hacia la puerta del castillo del jugador
        focusTarget = new THREE.Vector3(midX * 0.35, 1.45, 5.9);
        focusPos = new THREE.Vector3(sideSign * 5.6, 5.4, 2.8);
      } else {
        const zoomDist = THREE.MathUtils.clamp(isMelee ? 5.6 + span * 0.34 : 7.0 + span * 0.4, 5.8, 10.6);
        focusTarget = new THREE.Vector3(midX, isMelee ? 1.15 : 1.05, midZ);
        const rawPos = new THREE.Vector3(
          THREE.MathUtils.clamp(midX + sideSign * (isMelee ? 3.2 : 2.6), -10.5, 10.5),
          isMelee ? 5.2 : 6.2,
          THREE.MathUtils.clamp(midZ + zoomDist, 1.4, 15.2)
        );
        focusPos = evitarCastilloJugador(rawPos, focusTarget, sideSign);
      }
      camTransitionRef.current.active = false;
      actionFocusRef.current = {
        goalPos: focusPos,
        goalTarget: focusTarget,
        holdUntilMs: now + (isMelee ? 1600 : 1240),
        returning: false,
        priority: 'combat',
      };
    }
  }, [estado.ataqueDirecto, humano.lider, rival.lider]);

  // Acercamiento suave cuando aparece una unidad nueva en el tablero (si no hay combate en curso)
  useEffect(() => {
    const allUnits: { uid: string; carril: Carril; esRival: boolean; esDefensa: boolean }[] = [];
    for (const s of humano.soldados) allUnits.push({ uid: s.uid, carril: s.carril, esRival: false, esDefensa: false });
    for (const d of humano.defensas) allUnits.push({ uid: d.uid, carril: d.carril, esRival: false, esDefensa: true });
    for (const s of rival.soldados) allUnits.push({ uid: s.uid, carril: s.carril, esRival: true, esDefensa: false });
    for (const d of rival.defensas) allUnits.push({ uid: d.uid, carril: d.carril, esRival: true, esDefensa: true });

    const prev = knownUnitUidsRef.current;
    const nextSet = new Set(allUnits.map((u) => u.uid));
    knownUnitUidsRef.current = nextSet;

    if (!prev || !settingsRef.current.camaraDinamica || settingsRef.current.reducirAnimaciones) return;
    if (actionFocusRef.current && actionFocusRef.current.priority === 'combat' && !actionFocusRef.current.returning) {
      return;
    }

    const nueva = allUnits.find((u) => !prev.has(u.uid));
    if (!nueva) return;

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
    const floorMaps = createArenaFloorMaps(true);
    const floorMat = new THREE.MeshStandardMaterial({
      map: floorMaps.map,
      bumpMap: floorMaps.bumpMap,
      bumpScale: 0.085,
      roughnessMap: floorMaps.roughnessMap,
      roughness: 0.94,
      metalness: 0.05,
    });
    floorMatRef.current = floorMat;

    const arenaCourt = new THREE.Mesh(new THREE.BoxGeometry(15.0, 0.08, 21.4), floorMat);
    arenaCourt.position.y = -0.04;
    arenaCourt.receiveShadow = true;
    scene.add(arenaCourt);

    // Bordillo de piedra enmarcando el patio de combate sobre la tierra boscosa
    const courtTrimMat = new THREE.MeshStandardMaterial({ color: 0x3d384f, roughness: 0.72, metalness: 0.2 });
    const courtTrim = new THREE.Mesh(new THREE.BoxGeometry(15.32, 0.06, 21.72), courtTrimMat);
    courtTrim.position.y = -0.055;
    scene.add(courtTrim);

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
          cb.onDesplegarEnCarril?.(meta.carril);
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
      frameCount += 1;

      if (actionFocusRef.current) {
        const af = actionFocusRef.current;
        controls.minAzimuthAngle = -Infinity;
        controls.maxAzimuthAngle = Infinity;
        if (!af.returning) {
          camera.position.lerp(af.goalPos, Math.min(1, dt * 5.2));
          controls.target.lerp(af.goalTarget, Math.min(1, dt * 5.6));
          if (nowMs >= af.holdUntilMs) {
            af.returning = true;
          }
        } else {
          const base = PRESETS_CAMARA[presetRef.current];
          const retPos = new THREE.Vector3(...base.pos);
          const retTarget = new THREE.Vector3(...base.target);
          camera.position.lerp(retPos, Math.min(1, dt * 4.2));
          controls.target.lerp(retTarget, Math.min(1, dt * 4.6));
          if (camera.position.distanceTo(retPos) < 0.08 && controls.target.distanceTo(retTarget) < 0.08) {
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
      controls.update();

      // Pequeño punch de cámara al impactar golpe cuerpo a cuerpo
      if (cameraPunchRef.current) {
        const elapsed = (nowMs - cameraPunchRef.current.startedAt) / 220;
        if (elapsed >= 1) {
          cameraPunchRef.current = null;
        } else {
          const amp = (1 - elapsed) * cameraPunchRef.current.strength;
          camera.position.x += Math.sin(nowMs * 0.09) * amp;
          camera.position.y += Math.cos(nowMs * 0.11) * amp * 0.65;
        }
      }

      // Decoraciones vivas (respetando los ajustes de partículas y animaciones)
      const { particulasActivas: partOn, reducirAnimaciones: redAnim } = settingsRef.current;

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

      // Animaciones vivas sobre piezas + COREOGRAFÍA PERSONA 3
      const melee = meleeAnimRef.current;
      let activeMeleeDone = false;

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
            obj.rotation.y = Math.sin(t * 14 + (obj.userData.phaseOffset ?? 0)) * 0.55;
          }
          if (obj.name === 'wing_r') {
            obj.rotation.y = -Math.sin(t * 14 + (obj.userData.phaseOffset ?? 0)) * 0.55;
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

        // Posición y rotación base de la pieza
        if (obj.userData.unitUid && typeof obj.userData.baseX === 'number') {
          const uid = obj.userData.unitUid as string;
          const bx = obj.userData.baseX as number;
          const bz = obj.userData.baseZ as number;
          const bRotY = (obj.userData.baseRotY as number) ?? 0;
          const wPivot = obj.getObjectByName('weapon_pivot');

          if (melee && melee.attackerUid === uid) {
            const p = (nowMs - melee.startedAt) / melee.durationMs;
            if (p >= 1) {
              obj.position.set(bx, 0, bz);
              obj.rotation.set(0, bRotY, 0);
              obj.scale.set(1, 1, 1);
              if (wPivot) {
                wPivot.rotation.x = 0;
                wPivot.rotation.z = 0;
              }
              activeMeleeDone = true;
            } else if (p < 0.18) {
              // Fase 1: Preparación dramática con squash & carga de arma
              const k = easeOutCubic(p / 0.18);
              obj.position.set(bx, -0.1 * k, bz);
              obj.scale.set(1 + 0.08 * k, 1 - 0.12 * k, 1 + 0.08 * k);
              obj.rotation.set(-0.22 * k, bRotY + (melee.attackRotY - bRotY) * k, 0);
              if (wPivot) {
                wPivot.rotation.x = -1.35 * k;
                wPivot.rotation.z = -0.35 * k;
              }
            } else if (p < 0.44) {
              // Fase 2: Dash veloz con salto y estiramiento ofensivo
              const k = easeOutCubic((p - 0.18) / 0.26);
              obj.position.x = THREE.MathUtils.lerp(melee.from.x, melee.to.x, k);
              obj.position.z = THREE.MathUtils.lerp(melee.from.z, melee.to.z, k);
              obj.position.y = Math.sin(k * Math.PI) * 0.78;
              obj.scale.set(0.92, 1.12, 1.06);
              obj.rotation.set(0.32 * Math.sin(k * Math.PI), melee.attackRotY, 0);
              if (wPivot) {
                wPivot.rotation.x = -1.4;
                wPivot.rotation.z = -0.4;
              }
            } else if (p < 0.66) {
              // Fase 3: Tajo / Golpe descendente con seguimiento y punch de cámara
              const k = (p - 0.44) / 0.22;
              const ek = easeOutCubic(k);
              obj.position.set(melee.to.x, Math.sin(k * Math.PI) * 0.12, melee.to.z);
              obj.scale.set(1 + 0.12 * (1 - k), 1 - 0.08 * (1 - k), 1 + 0.1 * (1 - k));
              obj.rotation.set(THREE.MathUtils.lerp(0.28, -0.1, ek), melee.attackRotY, Math.sin(ek * Math.PI) * 0.18);
              if (wPivot) {
                wPivot.rotation.x = THREE.MathUtils.lerp(-1.4, 1.85, ek);
                wPivot.rotation.z = THREE.MathUtils.lerp(-0.4, 0.48, ek);
              }
              if (!melee.impactFired) {
                melee.impactFired = true;
                const hitPos = melee.targetUid
                  ? unitPositionsRef.current.get(melee.targetUid) ?? melee.to
                  : new THREE.Vector3(0, 0, melee.to.z > 0 ? 7.45 : -7.45);
                spawnImpactBurst(
                  hitPos,
                  melee.esSolar ? 0xffcb66 : 0x7dd3fc,
                  melee.danio,
                  melee.esMuerte,
                  true,
                  melee.attackRotY
                );
                if (melee.targetUid) {
                  shakesRef.current.push({
                    uid: melee.targetUid,
                    startedAt: nowMs,
                    durationMs: melee.esMuerte ? 480 : 400,
                  });
                }
                cameraPunchRef.current = {
                  startedAt: nowMs,
                  strength: melee.esMuerte ? 0.36 : 0.22,
                };
              }
            } else {
              // Fase 4: Salto acrobático de retorno al pedestal original
              const k = easeInOutQuad((p - 0.66) / 0.34);
              obj.position.x = THREE.MathUtils.lerp(melee.to.x, bx, k);
              obj.position.z = THREE.MathUtils.lerp(melee.to.z, bz, k);
              obj.position.y = Math.sin(k * Math.PI) * 1.05;
              obj.scale.set(1, 1, 1);
              obj.rotation.set(-0.22 * Math.sin(k * Math.PI), THREE.MathUtils.lerp(melee.attackRotY, bRotY, k), 0);
              if (wPivot) {
                wPivot.rotation.x = THREE.MathUtils.lerp(1.85, 0, k);
                wPivot.rotation.z = THREE.MathUtils.lerp(0.48, 0, k);
              }
            }
          } else {
            // Aplicar zamarreo y retroceso si la unidad fue golpeada recientemente
            const shake = shakesRef.current.find((s) => s.uid === uid);
            obj.scale.set(1, 1, 1);
            if (shake) {
              const sp = (nowMs - shake.startedAt) / shake.durationMs;
              if (sp < 1) {
                const amp = (1 - sp) * 0.32;
                obj.position.set(
                  bx + Math.sin(nowMs * 0.085) * amp,
                  Math.sin(sp * Math.PI) * 0.14,
                  bz + Math.cos(nowMs * 0.09) * amp * 0.6
                );
                obj.rotation.set(-Math.sin(sp * Math.PI) * 0.28, bRotY, Math.sin(nowMs * 0.09) * amp * 0.45);
              } else {
                obj.position.set(bx, 0, bz);
                obj.rotation.set(0, bRotY, 0);
              }
            } else {
              obj.position.set(bx, 0, bz);
              obj.rotation.set(0, bRotY, 0);

              // === ANIMACIONES COSMÉTICAS DE REPOSO POR TIPO DE PERSONAJE ===
              const cardId = obj.userData.unitCardId as IdCarta | undefined;
              const dormido = Boolean(obj.userData.unitDormido);
              const po = Number(obj.userData.phaseOffset ?? 0);
              const fig = obj.getObjectByName('unit_figure');

              if (!redAnim && !dormido && cardId) {
                const esHadaIdle =
                  cardId === 'helia' || cardId === 'brisol' || cardId === 'nyra' || cardId === 'lunet';

                if (esHadaIdle && fig) {
                  // Hadas: de repente vuelan más alto en su mismo lugar con un giro suave
                  const ciclo = (t + po * 1.4) % 7.5;
                  if (ciclo > 4.6 && ciclo < 6.9) {
                    const f = (ciclo - 4.6) / 2.3;
                    const lift = Math.sin(f * Math.PI);
                    obj.position.y = lift * 0.82;
                    obj.rotation.y = bRotY + Math.sin(f * Math.PI * 2) * 0.52;
                  }
                  if (wPivot) wPivot.rotation.x = 0;
                } else if (cardId === 'campeon') {
                  // Campeón: levanta su arma periódicamente en señal de motivación
                  const ciclo = (t + po * 1.7) % 6.8;
                  if (wPivot) {
                    if (ciclo > 4.2 && ciclo < 6.2) {
                      const f = (ciclo - 4.2) / 2.0;
                      const lift = Math.sin(f * Math.PI);
                      wPivot.rotation.x = -0.15 - lift * 1.28;
                      wPivot.rotation.z = -0.22 + lift * 0.34;
                      obj.position.y = lift * 0.08;
                    } else {
                      wPivot.rotation.x = -0.15;
                      wPivot.rotation.z = -0.22;
                    }
                  }
                } else if (cardId === 'lancero' && fig) {
                  // Arqueros: de vez en cuando se acuestan a flojear y vuelven a levantarse
                  const ciclo = (t + po * 2.1) % 9.5;
                  if (ciclo > 5.0 && ciclo < 8.4) {
                    const f = (ciclo - 5.0) / 3.4;
                    const restAmt = Math.min(1, Math.sin(f * Math.PI) * 2.2);
                    fig.rotation.x = -1.28 * restAmt;
                    fig.position.y = 0.18 + 0.1 * restAmt;
                    fig.position.z = -0.18 * restAmt;
                  } else {
                    fig.rotation.x = 0;
                    fig.position.y = 0.18;
                    fig.position.z = 0;
                  }
                  if (wPivot) wPivot.rotation.x = 0;
                } else if (cardId === 'guardian') {
                  // Guardián: gira la cabeza a los lados buscando peligro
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

      // Actualizar proyectiles 3D (flechas y orbes de hada)
      const nextProj: ProjectileAnim[] = [];
      for (const pr of projectilesRef.current) {
        const p = (nowMs - pr.startedAt) / pr.durationMs;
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
            spawnImpactBurst(pr.to, pr.colorHex, pr.danio, pr.esMuerte, !pr.esHada, 0);
            if (pr.targetUid) {
              shakesRef.current.push({ uid: pr.targetUid, startedAt: nowMs, durationMs: 320 });
            }
            cameraPunchRef.current = { startedAt: nowMs, strength: pr.esMuerte ? 0.16 : 0.08 };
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
          fx.velocity.y -= dt * 11.2;
          fx.mesh.position.addScaledVector(fx.velocity, dt);
          if (fx.mesh.position.y < 0.12) {
            fx.mesh.position.y = 0.12;
            fx.velocity.y *= -0.35;
            fx.velocity.x *= 0.7;
            fx.velocity.z *= 0.7;
          }
          fx.mesh.rotation.x += dt * 7.5;
          fx.mesh.rotation.y += dt * 5.8;
          const m = (fx.mesh as THREE.Mesh).material as THREE.MeshBasicMaterial;
          m.opacity = p < 0.65 ? 0.95 : (1 - (p - 0.65) / 0.35) * 0.95;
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
            bg: 0x3b2640, // Amanecer cálido violeta-ámbar
            keyCol: 0xffe4b0,
            keyInt: 2.05,
            hemiCol: 0xffeed6,
            hemiGnd: 0x5c3723,
            rimCol: 0xff9e66,
            crysCol: 0xffcb66,
            crysEm: 0xff7b1a,
            moteCol: 0xffe484,
            esDiaDecor: true,
          }
        : faseNorm === 1
          ? {
              bg: 0x1c163a, // Crepúsculo índigo-amatista
              keyCol: 0xcabdff,
              keyInt: 1.55,
              hemiCol: 0xa78bfa,
              hemiGnd: 0x1d173d,
              rimCol: 0x818cf8,
              crysCol: 0xc4b5fd,
              crysEm: 0x6d28d9,
              moteCol: 0xddd6fe,
              esDiaDecor: false,
            }
          : faseNorm === 2
            ? {
                bg: 0x1d354d, // Mediodía solar brillante
                keyCol: 0xfff5d4,
                keyInt: 2.3,
                hemiCol: 0xe6fbff,
                hemiGnd: 0x3b5933,
                rimCol: 0xffd166,
                crysCol: 0x5eead4,
                crysEm: 0x0d9488,
                moteCol: 0x99f6e4,
                esDiaDecor: true,
              }
            : {
                bg: 0x081028, // Eclipse astral cobalto-plata
                keyCol: 0xa8dbff,
                keyInt: 1.48,
                hemiCol: 0x7dd3fc,
                hemiGnd: 0x0e1a3a,
                rimCol: 0x38bdf8,
                crysCol: 0x7dd3fc,
                crysEm: 0x0284c7,
                moteCol: 0xbae6fd,
                esDiaDecor: false,
              };

    scene.background = new THREE.Color(atmo.bg);
    scene.fog = new THREE.FogExp2(atmo.bg, 0.0135);

    const newFloorMaps = createArenaFloorMaps(faseNorm);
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
      key: atmo.keyInt * 0.86,
      hemi: 0.78,
      rim: 0.84,
      river: faseNorm === 3 ? 4.8 : 4.0,
      altar: 3.3,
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

    // Astrolabio celestial gigante en el horizonte rival
    const astro = buildAstrolabeRing(diaDecor);
    astro.position.set(0, 6.4, -27.5);
    decor.add(astro);

    // Sol (Día) o Luna creciente (Noche) decorativa visible alrededor del tablero según la fase
    const celestial = buildPhaseCelestialBody(diaDecor);
    celestial.position.set(diaDecor ? -12.6 : 12.6, 3.6, -6.8);
    celestial.scale.setScalar(0.74);
    celestial.rotation.set(-0.42, diaDecor ? 0.34 : -0.34, 0);
    const rays = celestial.getObjectByName('celestial_rays');
    if (rays) rays.userData.celestialSpeed = diaDecor ? 0.14 : -0.09;
    decor.add(celestial);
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

          if (esElegidoHada || esPrimeroGemelos) {
            dMesh.add(crearAnilloSeleccion(0xfacc15, 1.12, 0.98));
          } else if (esObjetivoHada || esObjetivoAtaque) {
            dMesh.add(crearAnilloSeleccion(0xf97316, 1.06));
          } else if (esObjetivoAliado) {
            dMesh.add(crearAnilloSeleccion(0x22d3ee, 1.06));
          }

          const defTitulo = nombreCarta(def.id, NATURALEZA_LIDER[j.lider]);
          unitMetaRef.current.set(def.uid, {
            nombre: defTitulo,
            idCarta: def.id,
            esRival: idx === 1,
          });
          const badge = createUnitBadgeSprite({
            titulo: defTitulo,
            pv: Math.max(0, def.pv),
            pvMax: pvMaxEfectivos(j, def),
            escudo: def.escudo,
            borderColor: esPrimeroGemelos ? '#facc15' : inutil ? '#64748b' : colorHexPorCarta(def.id),
            tag: esPrimeroGemelos
              ? '1º · -3'
              : inutil
                ? 'ROTA'
                : def.id === 'torre'
                  ? 'AUTO -1'
                  : modo.tipo === 'DIVIDIR_GEMELOS' && idx === 1
                    ? modo.primerObjetivoUid === undefined
                      ? '-3'
                      : '2º · -3'
                    : undefined,
            esRival: idx === 1,
          });
          badge.scale.set(idx === 1 ? 3.35 : 2.65, idx === 1 ? 1.29 : 1.02, 1);
          badge.position.set(0, idx === 1 ? 2.75 : 2.6, 0);
          dMesh.add(badge);
          group.add(dMesh);
        });
      });

      // Soldados y Hadas posicionados por carril y cruce de puente
      const solsByCell = new Map<string, typeof j.soldados>();
      j.soldados.forEach((sol) => {
        const key = `${sol.carril}_${sol.avanzado ? 1 : 0}`;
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
          const esHada =
            sol.id === 'helia' || sol.id === 'brisol' || sol.id === 'nyra' || sol.id === 'lunet';
          const slot = formation[i] ?? { x: 0, z: 0 };
          const baseX = LANES_X[sol.carril] + slot.x;
          const rowZ = sol.avanzado ? solAvanzadoZ : solZ;
          const baseZ = rowZ + slot.z;
          const baseRotY = faceCenterRotY;
          piece.position.set(baseX, 0, baseZ);
          piece.rotation.y = baseRotY;
          piece.userData.unitUid = sol.uid;
          piece.userData.unitCardId = sol.id;
          piece.userData.unitDormido = sol.turnosDormido > 0;
          piece.userData.phaseOffset = i * 1.15 + idx * 0.7;
          piece.userData.baseX = baseX;
          piece.userData.baseZ = baseZ;
          piece.userData.baseRotY = baseRotY;
          piece.userData.hitMeta = {
            kind: 'unit',
            jugadorIndice: idx,
            uid: sol.uid,
            esDefensa: false,
          } satisfies HitMeta;
          const posVec = new THREE.Vector3(baseX, 0, baseZ);
          newPosMap.set(sol.uid, posVec);
          localSolPos.set(sol.uid, posVec);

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
            if (esHada) fig.userData.hoverFairy = true;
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
              (modo.tipo === 'UNIR_GEMELOS' &&
                puedeUnirArqueros(estado, humano, modo.uidOrigen, sol.uid)) ||
              modo.tipo === 'JOYA' ||
              modo.tipo === 'PRESTADA' ||
              (modo.tipo === 'EDIFICIO' && modo.accion !== 'reparar'));

          if (seleccionado || esElegidoHada || esPrimeroGemelos) {
            piece.add(crearAnilloSeleccion(0xfacc15, 0.98, 0.98));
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

          const tituloUnidad =
            sol.nombrePropio ??
            (sol.arquerosGemelos
              ? 'Gemelos'
              : nombreCarta(sol.id, NATURALEZA_LIDER[j.lider]));

          const badgeTag = esPrimeroGemelos
            ? '1º · -3'
            : modo.tipo === 'DIVIDIR_GEMELOS' && idx === 1
              ? modo.primerObjetivoUid === undefined
                ? '-3'
                : '2º · -3'
              : esObjetivoCubrir
                ? tipoCob === 'prestado'
                  ? 'ESC. +3'
                  : 'CUBRE 6'
                : sol.cubriendoUid
                  ? '🛡 CUBRE'
                  : sol.prestandoEscudoUid
                    ? 'SIN ESC.'
                    : (sol.escudoPrestado ?? 0) > 0
                      ? `ESC +${sol.escudoPrestado}`
                      : sol.avanzado
                        ? 'PUENTE'
                        : sol.arquerosGemelos
                          ? 'GEMELOS'
                          : undefined;

          unitMetaRef.current.set(sol.uid, {
            nombre: tituloUnidad,
            idCarta: sol.id,
            esRival: idx === 1,
          });

          const badge = createUnitBadgeSprite({
            titulo: tituloUnidad,
            atq: ataqueEfectivoDe(estado, j, sol),
            pv: sol.pv,
            pvMax: pvMaxEfectivos(j, sol),
            escudo: sol.escudo,
            escudoPrestado: sol.escudoPrestado,
            borderColor: esPrimeroGemelos
              ? '#facc15'
              : sol.cubriendoUid
                ? '#38bdf8'
                : sol.prestandoEscudoUid || (sol.escudoPrestado ?? 0) > 0
                  ? '#22d3ee'
                  : colorHexPorCarta(sol.id),
            tag: badgeTag,
            esRival: idx === 1,
            dormido: sol.turnosDormido > 0,
          });
          badge.scale.set(idx === 1 ? 3.25 : 2.55, idx === 1 ? 1.25 : 0.98, 1);
          badge.position.set(0, idx === 1 ? 2.42 : 2.28, 0);
          piece.add(badge);

          // Signos 3D flotantes sobre el personaje para mostrar aumentos, escudos y protecciones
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
            shown.forEach((s, si) => {
              const sp = createStatusIconSprite(s.kind, s.text);
              const off = (si - (shown.length - 1) / 2) * 0.92;
              sp.position.set(off, idx === 1 ? 3.32 : 3.06, 0);
              sp.renderOrder = 26;
              piece.add(sp);
            });
            // Aura luminosa sutil bajo la unidad potenciada o escudada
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

    // === PLATAFORMAS 3D INTERACTIVAS PARA DESPLEGAR CARTA EN CARRIL (TOCAR CARTA -> TOCAR CARRIL) ===
    if (modo.tipo === 'DESPLEGAR') {
      const def = CARTAS[modo.idCarta];
      const padZ = def.tipo === 'defensa' ? 4.75 : 2.55;
      ([0, 1, 2] as Carril[]).forEach((c) => {
        const px = LANES_X[c];
        const padGroup = new THREE.Group();
        padGroup.position.set(px, 0.06, padZ);
        padGroup.userData.hitMeta = {
          kind: 'lane',
          jugadorIndice: 0,
          carril: c,
        } satisfies HitMeta;

        const padBase = new THREE.Mesh(
          new THREE.BoxGeometry(2.3, 0.09, 1.85),
          new THREE.MeshBasicMaterial({
            color: def.tipo === 'defensa' ? 0x3b82f6 : 0xfacc15,
            transparent: true,
            opacity: 0.34,
            depthWrite: false,
          })
        );
        padGroup.add(padBase);

        const padBorder = new THREE.Mesh(
          new THREE.RingGeometry(0.95, 1.15, 28),
          new THREE.MeshBasicMaterial({
            color: def.tipo === 'defensa' ? 0x93c5fd : 0xfef08a,
            transparent: true,
            opacity: 0.92,
            side: THREE.DoubleSide,
            depthWrite: false,
          })
        );
        padBorder.rotation.x = -Math.PI / 2;
        padBorder.position.y = 0.05;
        padBorder.userData.pulse = true;
        padGroup.add(padBorder);

        const lbl = buildDamageNumberSprite(
          c === 0 ? 'IZQ' : c === 1 ? 'CENTRO' : 'DER',
          def.tipo === 'defensa' ? '#93c5fd' : '#fef08a'
        );
        lbl.scale.set(1.5, 0.72, 1);
        lbl.position.y = 0.95;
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
          startedAt: now + delayMs,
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

      {/* Barra lateral épica ornamentada (borde derecho) — deja todo el fondo del tablero despejado */}
      {(() => {
        const selUnidad =
          esMiTurno && modo.tipo === 'ATACAR'
            ? humano.soldados.find((s) => s.uid === modo.uidAtacante) ?? null
            : null;
        const tieneAccionesUnidad = Boolean(
          puedeAtacarPueblo ||
            puedeInvocarHadaSeleccionado ||
            puedeDividirGemelosSeleccionado ||
            puedeUnirGemelosSeleccionado ||
            puedeCubrirSeleccionado ||
            (selUnidad && (selUnidad.cubriendoUid || selUnidad.prestandoEscudoUid)) ||
            (orinDisponible && puedeUsarMartillo) ||
            (resucitadoraDisponible && puedeUsarResucitadora) ||
            puedeSacrificarSeleccionado ||
            (selUnidad && selUnidad.turnosDormido === 0)
        );
        const bordeOrnamental = diaActual
          ? 'border-[#e5b84b]/80 shadow-[0_8px_24px_rgba(0,0,0,0.65),inset_0_0_0_1px_rgba(255,229,153,0.32),0_0_12px_rgba(245,176,65,0.22)]'
          : 'border-[#8ac2ff]/80 shadow-[0_8px_24px_rgba(0,0,0,0.68),inset_0_0_0_1px_rgba(191,226,255,0.32),0_0_12px_rgba(96,165,250,0.22)]';
        const gemaCresta = diaActual
          ? 'border-[#ffe299] bg-gradient-to-br from-[#f5c451] to-[#a6530d]'
          : 'border-[#cfe8ff] bg-gradient-to-br from-[#7cc4ff] to-[#1e40af]';
        const separadorOrnamental = diaActual ? 'via-[#e5b84b]/55' : 'via-[#8ac2ff]/55';
        const etiquetaSeccion = diaActual ? 'text-[#f8d786]' : 'text-[#a8d4ff]';

        if (!tieneAccionesUnidad && !hayModo) return null;

        return (
          <aside
            aria-label="Acciones rápidas"
            className="absolute right-1.5 sm:right-2 top-11 bottom-12 z-10 flex items-center pointer-events-none"
          >
            <div className="relative pointer-events-auto flex flex-col items-stretch max-h-full">
              {/* Submenú de cambio de carril abierto hacia la izquierda (fuera del scroll para no recortarse) */}
              {menuCarrilAbierto && selUnidad && selUnidad.turnosDormido === 0 && (
                <div className="absolute right-full mr-2 bottom-4 w-[142px] rounded-xl border-2 border-[#38bdf8]/80 bg-[#091224]/98 p-1.5 shadow-[0_10px_28px_rgba(0,0,0,0.75)] flex flex-col gap-1 z-30">
                  <div className="flex items-center justify-between px-1 pb-0.5 border-b border-white/10">
                    <span className="font-display text-[9.5px] font-bold uppercase tracking-wider text-[#93c5fd]">
                      Mover ({REGLAS.costeCambiarCarril}h)
                    </span>
                    <button
                      type="button"
                      onClick={() => setMenuCarrilAbierto(false)}
                      aria-label="Cerrar selector de carril"
                      className="text-[#94a3b8] hover:text-white cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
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
                        className={`w-full text-left px-2 py-1.5 rounded-lg text-[10.5px] font-bold cursor-pointer disabled:cursor-not-allowed transition-colors ${
                          esActual
                            ? 'bg-[#38bdf8]/22 text-[#7dd3fc] border border-[#38bdf8]/55'
                            : 'bg-white/6 hover:bg-[#38bdf8] hover:text-[#081226] text-[#e2e8f0] disabled:opacity-35'
                        }`}
                      >
                        {nombreCarril(c)}{esActual ? ' (actual)' : ''}
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Cresta superior con gema celestial */}
              <div className="relative flex items-center justify-center h-3 -mb-1.5 z-20 pointer-events-none" aria-hidden="true">
                <span className={`w-2.5 h-2.5 rotate-45 border shadow ${gemaCresta}`} />
              </div>

              {/* Marco forjado principal de la barra lateral */}
              <div
                className={`w-[64px] sm:w-[74px] max-h-full overflow-y-auto eq-scroll rounded-2xl border-2 bg-gradient-to-b from-[#161c36]/96 via-[#0d1226]/97 to-[#080b18]/98 px-1.5 pt-2.5 pb-2.5 flex flex-col gap-1.5 ${bordeOrnamental}`}
              >
                {/* Bloque de acciones tácticas de la unidad seleccionada */}
                {tieneAccionesUnidad && (
                  <div className="flex flex-col gap-1">
                    {puedeAtacarPueblo && (
                      <button
                        type="button"
                        onClick={callbacksRef.current.onClickPuebloRival}
                        className="w-full flex flex-col items-center justify-center gap-0.5 py-1.5 px-1 rounded-xl border border-[#fca5a5]/70 bg-gradient-to-b from-[#dc2626] to-[#7f1d1d] hover:brightness-110 text-white text-[9.5px] font-extrabold leading-tight cursor-pointer shadow"
                      >
                        <Castle className="w-3.5 h-3.5" />
                        <span>Castillo</span>
                        <span className="text-[9px] text-[#fef08a] tabular-nums">-{danioAlPueblo}</span>
                      </button>
                    )}
                    {puedeInvocarHadaSeleccionado && onInvocarHadaCampeon && (
                      <button
                        type="button"
                        onClick={onInvocarHadaCampeon}
                        title="Habilidad del Campeón (1h): invoca un Hada directamente al campo"
                        className="w-full flex flex-col items-center justify-center gap-0.5 py-1.5 px-1 rounded-xl border border-[#fde68a]/80 bg-gradient-to-b from-[#d97706] to-[#78350f] hover:brightness-110 text-[#fffbeb] text-[9.5px] font-extrabold leading-tight cursor-pointer shadow"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>Hada</span>
                        <span className="text-[8.5px] text-[#fef08a] tabular-nums">1h</span>
                      </button>
                    )}
                    {puedeDividirGemelosSeleccionado && (
                      <button
                        type="button"
                        onClick={onIniciarDividirGemelosSeleccionado}
                        className="w-full flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-xl border border-[#fef08a]/70 bg-gradient-to-b from-[#f5c451] to-[#b47a12] hover:brightness-110 text-[#171209] text-[9.5px] font-extrabold leading-none cursor-pointer"
                      >
                        <Users className="w-3.5 h-3.5" />
                        <span>3+3</span>
                      </button>
                    )}
                    {puedeUnirGemelosSeleccionado && (
                      <button
                        type="button"
                        onClick={onIniciarUnirGemelosSeleccionado}
                        className="w-full flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-xl border border-[#86efac]/65 bg-gradient-to-b from-[#16a34a] to-[#14532d] hover:brightness-110 text-white text-[9.5px] font-extrabold leading-none cursor-pointer"
                      >
                        <Users className="w-3.5 h-3.5" />
                        <span>Unir</span>
                      </button>
                    )}
                    {puedeCubrirSeleccionado && (
                      <button
                        type="button"
                        onClick={onIniciarCubrirSeleccionado}
                        className="w-full flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-xl border border-[#93c5fd]/65 bg-gradient-to-b from-[#2563eb] to-[#1e3a8a] hover:brightness-110 text-white text-[9.5px] font-extrabold leading-none cursor-pointer"
                      >
                        <Shield className="w-3.5 h-3.5" />
                        <span>Cubrir</span>
                      </button>
                    )}
                    {selUnidad && (selUnidad.cubriendoUid || selUnidad.prestandoEscudoUid) && (
                      <button
                        type="button"
                        onClick={() => onDejarDeCubrir(selUnidad.uid)}
                        className="w-full flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-xl border border-[#67e8f9]/65 bg-gradient-to-b from-[#0e7490] to-[#164e63] hover:brightness-110 text-[#ecfeff] text-[9px] font-extrabold leading-tight cursor-pointer"
                      >
                        <Shield className="w-3.5 h-3.5" />
                        <span>{selUnidad.prestandoEscudoUid ? 'Devol.' : 'Soltar'}</span>
                      </button>
                    )}
                    {orinDisponible && puedeUsarMartillo && (
                      <button
                        type="button"
                        onClick={onClickMartillo}
                        className="w-full flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-xl border border-[#d8b4fe]/70 bg-gradient-to-b from-[#9333ea] to-[#4c1d95] hover:brightness-110 text-white text-[9.5px] font-extrabold leading-none cursor-pointer"
                        title="Martillo"
                      >
                        <Hammer className="w-3.5 h-3.5" />
                        <span>Mart.</span>
                      </button>
                    )}
                    {resucitadoraDisponible && puedeUsarResucitadora && (
                      <button
                        type="button"
                        onClick={onClickResucitadora}
                        className="w-full flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-xl border border-[#5eead4]/70 bg-gradient-to-b from-[#0d9488] to-[#115e59] hover:brightness-110 text-white text-[9.5px] font-extrabold leading-none cursor-pointer"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>Rev.</span>
                      </button>
                    )}
                    {puedeSacrificarSeleccionado && (
                      <button
                        type="button"
                        onClick={onSacrificarSeleccionado}
                        className="w-full flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-xl border border-[#fca5a5]/55 bg-gradient-to-b from-[#991b1b] to-[#450a0a] hover:brightness-110 text-[#fecaca] text-[9.5px] font-extrabold leading-none cursor-pointer"
                      >
                        <Flame className="w-3.5 h-3.5 text-[#fb923c]" />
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
                          className={`w-full flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-xl border text-[9.5px] font-extrabold leading-none cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed transition-colors ${
                            menuCarrilAbierto
                              ? 'border-[#38bdf8] bg-[#0ea5e9] text-[#081226]'
                              : 'border-[#38bdf8]/60 bg-gradient-to-b from-[#162a4f] to-[#0b162c] hover:brightness-115 text-[#bae6fd]'
                          }`}
                        >
                          <span>⇄ {selUnidad.carril === 0 ? 'I' : selUnidad.carril === 1 ? 'C' : 'D'}</span>
                          <span className="text-[8.5px] opacity-80">Carril</span>
                        </button>
                        <button
                          type="button"
                          disabled={humano.horas < REGLAS.costeCruzarPuente}
                          onClick={() => onCruzarPuente(selUnidad.uid)}
                          className="w-full py-1.5 rounded-xl border border-[#7dd3fc]/65 bg-gradient-to-b from-[#0284c7] to-[#0c4a6e] hover:brightness-110 disabled:opacity-35 text-white text-[9.5px] font-extrabold cursor-pointer disabled:cursor-not-allowed"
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
                  </div>
                )}

                {tieneAccionesUnidad && hayModo && (
                  <div className={`h-px w-full bg-gradient-to-r from-transparent ${separadorOrnamental} to-transparent my-0.5`} aria-hidden="true" />
                )}

                {/* Selector de modo de Hada o de Guardián cubriendo al entrar */}
                {modo.tipo === 'HADA' && (
                  <div className="flex flex-col gap-1">
                    {rival.soldados.length > 0 && (
                      <>
                        <button
                          type="button"
                          onClick={() => onCambiarModoHada?.('uno')}
                          className={`w-full py-1.5 rounded-xl border text-[9px] font-extrabold cursor-pointer ${
                            modo.modoAtaque === 'uno'
                              ? 'border-[#fde047] bg-[#f59e0b] text-[#1c1003]'
                              : 'border-[#fbbf24]/50 bg-[#1a223f] text-[#fde68a] hover:bg-white/15'
                          }`}
                          title="Concentrar todo el daño (2) en 1 enemigo"
                        >
                          2 a 1
                        </button>
                        {rival.soldados.length >= 2 && (
                          <button
                            type="button"
                            onClick={() => onCambiarModoHada?.('dos')}
                            className={`w-full py-1.5 rounded-xl border text-[9px] font-extrabold cursor-pointer ${
                              (modo.modoAtaque ?? 'dos') === 'dos'
                                ? 'border-[#fde047] bg-[#f59e0b] text-[#1c1003]'
                                : 'border-[#fbbf24]/50 bg-[#1a223f] text-[#fde68a] hover:bg-white/15'
                            }`}
                            title="Repartir 1 de daño a 2 enemigos"
                          >
                            1+1
                          </button>
                        )}
                      </>
                    )}
                    <button
                      type="button"
                      onClick={() => onHadaSinAtacar?.()}
                      className="w-full py-1.5 rounded-xl border border-[#7dd3fc]/65 bg-[#0c2d4a] hover:bg-[#14446e] text-[9px] font-extrabold text-[#e0f2fe] cursor-pointer"
                      title="Invocar el Hada sin atacar"
                    >
                      Sin atq.
                    </button>
                  </div>
                )}

                {modo.tipo === 'DESPLEGAR' &&
                  modo.idCarta === 'guardian' &&
                  humano.soldados.some((s) => !s.cubriendoUid) && (
                    <button
                      type="button"
                      onClick={() => onToggleGuardianEntrarCubriendo?.()}
                      className={`w-full flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-xl border text-[8.5px] font-extrabold leading-tight cursor-pointer ${
                        modo.entrarCubriendo
                          ? 'border-[#7dd3fc] bg-[#0284c7] text-white'
                          : 'border-[#38bdf8]/55 bg-[#0e2240] text-[#bae6fd] hover:bg-[#163460]'
                      }`}
                      title="Entrar al campo cubriendo directamente a un aliado"
                    >
                      <Shield className="w-3.5 h-3.5" />
                      <span>{modo.entrarCubriendo ? 'Toca aliado' : 'Entrar cubr.'}</span>
                    </button>
                  )}

                {/* Control para cancelar acción */}
                {hayModo && (
                  <div className="flex flex-col gap-1">
                    <button
                      type="button"
                      onClick={onCancelarModo}
                      aria-label="Cancelar acción"
                      className="w-full py-1.5 rounded-xl border border-white/30 bg-[#1a223f] hover:bg-white/15 text-[10px] font-extrabold text-white cursor-pointer"
                    >
                      ✕ Salir
                    </button>
                  </div>
                )}
              </div>

              {/* Cresta inferior con gema celestial */}
              <div className="relative flex items-center justify-center h-3 -mt-1.5 z-20 pointer-events-none" aria-hidden="true">
                <span className={`w-2.5 h-2.5 rotate-45 border shadow ${gemaCresta}`} />
              </div>
            </div>
          </aside>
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
