import { REGLAS } from '../config';
import { CARTAS, NATURALEZA_LIDER, asignarNombrePropio } from '../data/cards';
import { EDIFICIOS_PUEBLO } from '../data/pueblo';
import { NOMBRES_TALISMANES } from '../data/talismans';
import {
  Carril,
  ClaveJoya,
  EstadoJugador,
  EstadoPartida,
  EventoVisualPartida,
  IdCarta,
  Naturaleza,
  NombreLider,
  NombreTalisman,
  TipoJoya,
  UnidadEnMesa,
} from '../types';

/** Mezcla aleatoriamente un arreglo (Fisher-Yates) sin mutar el original. */
export function mezclar<T>(lista: readonly T[]): T[] {
  const copia = [...lista];
  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  return copia;
}

/** Clona el estado de partida de forma segura para actualizaciones puras en React. */
export function clonarPartida(estado: EstadoPartida): EstadoPartida {
  return structuredClone(estado);
}

/** Emite un aviso visual lento de cambio de estadística sobre una unidad. */
export function emitirCambio(
  estado: EstadoPartida,
  unidad: UnidadEnMesa,
  texto: string,
  tipo: 'danio' | 'atq' | 'escudo' | 'cura' | 'cubre'
): void {
  estado.contadorUid += 1;
  unidad.ultimoCambio = {
    uid: estado.contadorUid,
    texto,
    tipo,
  };
}

/** Limpia las animaciones de movimiento/ataque antes de ejecutar una nueva acción. */
export function limpiarAnimaciones(estado: EstadoPartida): void {
  for (const jugador of estado.jugadores) {
    for (const u of [...jugador.soldados, ...jugador.defensas]) {
      u.animacion = null;
      u.ultimoDanio = undefined;
    }
  }
}

/** Añade un mensaje al inicio del registro (más reciente primero) y avanza turnoSeq. */
export function registrar(estado: EstadoPartida, mensaje: string): void {
  estado.registro.unshift(mensaje);
  estado.turnoSeq += 1;
  if (estado.registro.length > 80) {
    estado.registro.length = 80;
  }
}

/** Registra un evento visual para mostrarlo brevemente en grande al centro de la pantalla. */
export function emitirVisual(
  estado: EstadoPartida,
  evento: Omit<EventoVisualPartida, 'uid'>
): void {
  estado.contadorUid += 1;
  estado.ultimaAccionVisual = {
    ...evento,
    uid: estado.contadorUid,
  };
}

/** Crea un UID único para una unidad en mesa. */
export function generarUid(estado: EstadoPartida, id: IdCarta): string {
  estado.contadorUid += 1;
  return `${id}-${estado.contadorUid}`;
}

/** Indica si la fase actual es de Día. */
export function esDia(estado: EstadoPartida): boolean {
  return (estado.fase % 2 === 0) === estado.empiezaDia;
}

/** Devuelve la naturaleza actual ("Día" o "Noche"). */
export function naturalezaDeFase(estado: EstadoPartida): Naturaleza {
  return esDia(estado) ? 'Día' : 'Noche';
}

/** Nombre legible de la fase actual (ej. "Día I", "Noche II"). */
export function nombreFase(estado: EstadoPartida): string {
  const naturaleza = naturalezaDeFase(estado);
  const numero = estado.fase < 2 ? 'I' : 'II';
  return `${naturaleza} ${numero}`;
}

/** Tipo de joya activa según la fase (solar de Día, lunar de Noche). */
export function tipoJoyaActual(estado: EstadoPartida): TipoJoya {
  return esDia(estado) ? 'solar' : 'lunar';
}

/** Clave de la joya activa de un jugador (ej. "Aries-solar"). */
export function claveJoyaDe(estado: EstadoPartida, talisman: NombreTalisman): ClaveJoya {
  return `${talisman}-${tipoJoyaActual(estado)}`;
}

/** Devuelve el rival de un jugador dado. */
export function rivalDe(estado: EstadoPartida, jugador: EstadoJugador): EstadoJugador {
  return estado.jugadores[jugador.indice === 0 ? 1 : 0];
}

/** Estadísticas base de los líderes en la fase actual. */
export function estadisticasLiderActual(estado: EstadoPartida): { pv: number; ataque: number } {
  const [pv, ataque] = REGLAS.estadisticasLiderPorFase[estado.fase] ?? [15, 5];
  return { pv, ataque };
}

/** Bono del líder cuando coincide con la naturaleza de la fase (+1). */
export function bonoFaseDeLider(estado: EstadoPartida, jugador: EstadoJugador): number {
  return NATURALEZA_LIDER[jugador.lider] === naturalezaDeFase(estado)
    ? REGLAS.bonoLiderEnFase
    : 0;
}

/** PV máximos efectivos de una unidad considerando los pasivos de Tauro, Leo y cobertura del Guardián. */
export function pvMaxEfectivos(jugador: EstadoJugador, unidad: UnidadEnMesa): number {
  const def = CARTAS[unidad.id];
  const base = unidad.pvMaxBase || def.pv || 1;
  const bonoCobertura =
    unidad.id === 'guardian' && unidad.cubriendoUid ? REGLAS.bonoGuardianCubriendo : 0;
  if (def.tipo === 'defensa' && jugador.talismanActivo === 'Tauro') {
    return base + REGLAS.bonoTauroPvDefensa;
  }
  if (def.tipo === 'soldado' && jugador.talismanActivo === 'Leo') {
    return base + REGLAS.bonoLeoPvSoldado + bonoCobertura;
  }
  return base + bonoCobertura;
}

/** Indica si el jugador no tiene ninguna defensa operativa (todas destruidas o en 0 PV). */
export function sinDefensasOperativas(jugador: EstadoJugador): boolean {
  return !jugador.defensas.some((d) => d.pv > 0);
}

/** Cartas que exceden el límite máximo de mano. */
export function cartasSobrantes(jugador: EstadoJugador): number {
  return Math.max(0, jugador.mano.length - REGLAS.manoMaxima);
}

/** Cuenta cuántas cartas de bonificación (ataque/protección) tiene un jugador en mano. */
export function contarBonosEnMano(jugador: EstadoJugador): number {
  let total = 0;
  for (const id of jugador.mano) {
    if (id === 'aumento' || id === 'proteccion') total += 1;
  }
  return total;
}

/** Agrega una carta de bonificación (aumento/proteccion) si no supera el límite de mano (4). */
export function agregarBonoSiCabe(jugador: EstadoJugador, id: IdCarta): boolean {
  if (id === 'aumento' || id === 'proteccion') {
    if (contarBonosEnMano(jugador) >= REGLAS.maxBonosEnMano) return false;
  }
  jugador.mano.push(id);
  return true;
}

/** Talismanes aún no gastados en esta partida. */
export function talismanesDisponibles(jugador: EstadoJugador): NombreTalisman[] {
  return NOMBRES_TALISMANES.filter((t) => !jugador.talismanesGastados.includes(t));
}

/** Construye un mazo barajado de 30 cartas según la naturaleza del líder. */
export function crearMazo(naturaleza: Naturaleza): IdCarta[] {
  const mazo: IdCarta[] = [];
  for (const carta of Object.values(CARTAS)) {
    if (carta.copiasEnMazo <= 0) continue;
    if (carta.raza && carta.raza !== naturaleza) continue;
    for (let i = 0; i < carta.copiasEnMazo; i++) {
      mazo.push(carta.id);
    }
  }
  return mezclar(mazo);
}

/** Roba una carta del mazo hacia la mano del jugador. */
export function robarCarta(jugador: EstadoJugador): IdCarta | null {
  const carta = jugador.mazo.pop() ?? null;
  if (carta) {
    jugador.mano.push(carta);
  }
  return carta;
}

/** Elige el carril con menos unidades de la misma categoría (terrestre vs aérea o defensa) para mantener formación equilibrada. */
export function elegirCarrilLibre(
  jugador: EstadoJugador,
  esDefensa: boolean,
  preferido?: Carril,
  esAerea = false
): Carril {
  if (preferido !== undefined) return preferido;
  const esVol = (id: IdCarta) =>
    id === 'helia' || id === 'brisol' || id === 'nyra' || id === 'lunet' || id === 'resucitadora';
  const lista = esDefensa
    ? jugador.defensas
    : jugador.soldados.filter((s) => esVol(s.id) === esAerea);
  const maxCupo = esDefensa
    ? REGLAS.maxDefensas
    : esAerea
      ? REGLAS.maxVoladoresPorCarril
      : REGLAS.maxTerrestresPorCarril;
  const conteos: [number, number, number] = [0, 0, 0];
  for (const u of lista) {
    conteos[u.carril] += 1;
  }
  // Preferir centro primero si todos están empatados
  const orden: Carril[] = [1, 0, 2];
  let mejor: Carril = 1;
  let min = Infinity;
  for (const c of orden) {
    if (conteos[c] < maxCupo && conteos[c] < min) {
      min = conteos[c];
      mejor = c;
    }
  }
  return mejor;
}

/** Crea una instancia nueva de unidad lista para entrar en mesa. */
export function crearUnidad(
  estado: EstadoPartida,
  jugador: EstadoJugador,
  id: IdCarta,
  opciones?: { pv?: number; animacion?: 'entra' | null; carril?: Carril }
): UnidadEnMesa {
  const def = CARTAS[id];
  const basePv = def.pv ?? 1;
  const bonoPasivo =
    def.tipo === 'defensa' && jugador.talismanActivo === 'Tauro'
      ? REGLAS.bonoTauroPvDefensa
      : def.tipo === 'soldado' && jugador.talismanActivo === 'Leo'
        ? REGLAS.bonoLeoPvSoldado
        : 0;

  const nat = NATURALEZA_LIDER[jugador.lider];
  const usados = new Set<string>(
    [...jugador.soldados, ...jugador.defensas]
      .map((u) => u.nombrePropio)
      .filter((n): n is string => Boolean(n))
  );
  const nombrePropio = asignarNombrePropio(id, nat, usados);
  const esAerea =
    id === 'helia' || id === 'brisol' || id === 'nyra' || id === 'lunet' || id === 'resucitadora';
  const carril = elegirCarrilLibre(jugador, def.tipo === 'defensa', opciones?.carril, esAerea);

  return {
    uid: generarUid(estado, id),
    id,
    nombrePropio,
    pv: opciones?.pv ?? basePv + bonoPasivo,
    pvMaxBase: basePv,
    bonusAtaque: 0,
    escudo: 0,
    mantoTrascender: 0,
    atacoEstaRonda: false,
    turnosDormido: 0,
    trasciende: false,
    inmune: false,
    carril,
    avanzado: false,
    animacion: opciones?.animacion ?? 'entra',
  };
}

/** Elige al azar 2 de los 3 residentes del pueblo para cada jugador. */
export function sortearResidentes(estado: EstadoPartida): void {
  for (const jugador of estado.jugadores) {
    jugador.residentesActivos = mezclar(EDIFICIOS_PUEBLO).slice(0, REGLAS.residentesPorFase);
    jugador.edificiosUsados = {};
  }
}

/** Saca una carta específica del mazo a la mano. */
export function tomarCartaDelMazo(jugador: EstadoJugador, id: IdCarta): boolean {
  const idx = jugador.mazo.indexOf(id);
  if (idx < 0) return false;
  jugador.mano.push(jugador.mazo.splice(idx, 1)[0]);
  return true;
}

/** Crea el estado inicial completo de una nueva partida (permite mazo personalizado de 30 cartas). */
export function crearNuevaPartida(
  liderHumano: NombreLider,
  mazoPersonalizado?: IdCarta[]
): EstadoPartida {
  const liderRival: NombreLider = liderHumano === 'Kopos' ? 'Neevas' : 'Kopos';

  const crearJugador = (
    indice: 0 | 1,
    nombre: string,
    lider: NombreLider,
    mazoCustom?: IdCarta[]
  ): EstadoJugador => ({
    indice,
    nombre,
    lider,
    pv: REGLAS.pvPuebloInicial,
    horas: 0,
    mazo:
      mazoCustom && mazoCustom.length === REGLAS.tamanoMazo
        ? mezclar(mazoCustom)
        : crearMazo(NATURALEZA_LIDER[lider]),
    mano: [],
    soldados: [],
    defensas: [],
    descarte: [],
    residentesActivos: [],
    edificiosUsados: {},
    talismanActivo: null,
    talismanesGastados: [],
    joyasRotas: {},
    joyasRecuperadas: {},
    habilidadPrestada: null,
    bonosUsadosRonda: 0,
    primerAtaqueAriesUsado: false,
    escudoLider: 0,
    bonusLider: 0,
  });

  const primeroEnFase: 0 | 1 = Math.random() < 0.5 ? 0 : 1;
  const estado: EstadoPartida = {
    jugadores: [
      crearJugador(0, 'Tú', liderHumano, mazoPersonalizado),
      crearJugador(1, 'Rival', liderRival),
    ],
    fase: 0,
    ronda: 0,
    empiezaDia: Math.random() < 0.5,
    primeroEnFase,
    activo: primeroEnFase,
    paso: [false, false],
    subfase: 'ELECCION_INICIAL',
    ultimoEquinoccio: null,
    batalla: null,
    ganador: null,
    registro: [],
    contadorUid: 0,
    turnoSeq: 0,
    ultimaAccionVisual: null,
    ataqueDirecto: null,
  };

  // Reparte (manoInicial - 1) cartas jugables al azar a cada jugador; la última se elige del mazo.
  for (const jugador of estado.jugadores) {
    for (let i = 0; i < REGLAS.manoInicial - 1; i++) {
      robarCarta(jugador);
    }
  }

  // La IA elige su carta inicial extra priorizando equilibrar defensa menor/soldado.
  const rival = estado.jugadores[1];
  const tieneDefensa = rival.mano.includes('muralla') || rival.mano.includes('torre');
  const eleccionRival: IdCarta = tieneDefensa ? 'guardian' : 'torre';
  if (!tomarCartaDelMazo(rival, eleccionRival)) {
    robarCarta(rival);
  }

  // Defensas iniciales de regalo: 2 Torres en los costados y 1 Muralla en el centro para ambos jugadores.
  for (const jugador of estado.jugadores) {
    jugador.defensas.push(
      crearUnidad(estado, jugador, 'torre', { carril: 0, animacion: null }),
      crearUnidad(estado, jugador, 'muralla', { carril: 1, animacion: null }),
      crearUnidad(estado, jugador, 'torre', { carril: 2, animacion: null })
    );
  }

  sortearResidentes(estado);
  registrar(
    estado,
    `Comienza ${nombreFase(estado)}. Primer turno: ${estado.jugadores[primeroEnFase].nombre}.`
  );

  return estado;
}
