import { REGLAS } from '../config';
import { CARTAS, NATURALEZA_LIDER, nombreCarta } from '../data/cards';
import { Carril, EstadoJugador, EstadoPartida, IdCarta, UnidadEnMesa } from '../types';
import {
  bonoFaseDeLider,
  emitirCambio,
  emitirVisual,
  registrar,
  rivalDe,
  sinDefensasOperativas,
} from './state';

/** Indica si una carta ataca a distancia (puede disparar a través de cualquier carril y dañar voladoras). */
export function esUnidadADistancia(id: IdCarta): boolean {
  return (
    id === 'lancero' ||
    id === 'helia' ||
    id === 'brisol' ||
    id === 'nyra' ||
    id === 'lunet' ||
    id === 'resucitadora'
  );
}

/** Indica si una carta es una unidad voladora (ocupa carril aéreo; solo unidades a distancia pueden dañarla). */
export function esVoladora(id: IdCarta): boolean {
  return (
    id === 'helia' ||
    id === 'brisol' ||
    id === 'nyra' ||
    id === 'lunet' ||
    id === 'resucitadora'
  );
}

/** Cuenta cuántos soldados terrestres o voladores ocupa un jugador en un carril específico. */
export function contarEnCarrilPorTipo(
  jugador: EstadoJugador,
  carril: Carril,
  voladora: boolean
): number {
  let n = 0;
  for (const s of jugador.soldados) {
    if (s.carril === carril && esVoladora(s.id) === voladora) n += 1;
  }
  return n;
}

/** Indica si queda cupo en un carril para el tipo (terrestre max 3 / aérea max 2, no excluyentes). */
export function cupoLibreEnCarril(
  jugador: EstadoJugador,
  idCarta: IdCarta,
  carril: Carril
): boolean {
  const vol = esVoladora(idCarta);
  const max = vol ? REGLAS.maxVoladoresPorCarril : REGLAS.maxTerrestresPorCarril;
  return contarEnCarrilPorTipo(jugador, carril, vol) < max;
}

/** Devuelve el primer carril con cupo libre para una carta (priorizando centro), o null si los 3 están llenos. */
export function carrilConCupo(
  jugador: EstadoJugador,
  idCarta: IdCarta
): Carril | null {
  const vol = esVoladora(idCarta);
  const max = vol ? REGLAS.maxVoladoresPorCarril : REGLAS.maxTerrestresPorCarril;
  const orden: Carril[] = [1, 0, 2];
  let mejor: Carril | null = null;
  let min = Infinity;
  for (const c of orden) {
    const count = contarEnCarrilPorTipo(jugador, c, vol);
    if (count < max && count < min) {
      min = count;
      mejor = c;
    }
  }
  return mejor;
}

/** Devuelve la defensa operativa situada en un carril específico, si existe. */
export function defensaOperativaEnCarril(
  jugador: EstadoJugador,
  carril: Carril
): UnidadEnMesa | null {
  return jugador.defensas.find((d) => d.pv > 0 && d.carril === carril) ?? null;
}

/** True si el carril dado no tiene ninguna defensa operativa. */
export function sinDefensaEnCarril(jugador: EstadoJugador, carril: Carril): boolean {
  return defensaOperativaEnCarril(jugador, carril) === null;
}

/** Nombre legible de un carril. */
export function nombreCarril(carril: Carril): string {
  return carril === 0 ? 'Izquierda' : carril === 1 ? 'Centro' : 'Derecha';
}

/**
 * Regla de alcance por carril:
 * - A distancia: puede atacar cualquier carril y el castillo si no hay defensa en su carril o en general.
 * - Cuerpo a cuerpo: solo su propio carril; si cruzó el puente (`avanzado`), también carriles adyacentes.
 *   Solo puede atacar el castillo si no hay defensa operativa en su carril.
 */
export function puedeAtacarObjetivoPorCarril(
  atacante: UnidadEnMesa,
  defensorJugador: EstadoJugador,
  uidObjetivo: string | null
): boolean {
  const distancia = esUnidadADistancia(atacante.id);

  if (uidObjetivo === null) {
    if (distancia) {
      return sinDefensasOperativas(defensorJugador) || sinDefensaEnCarril(defensorJugador, atacante.carril);
    }
    return sinDefensaEnCarril(defensorJugador, atacante.carril);
  }

  const obj =
    defensorJugador.soldados.find((s) => s.uid === uidObjetivo) ??
    defensorJugador.defensas.find((d) => d.uid === uidObjetivo && d.pv > 0);
  if (!obj) return false;

  // Las unidades voladoras solo pueden ser atacadas por unidades a distancia (arqueros u otras hadas)
  if (esVoladora(obj.id) && !distancia) return false;

  if (distancia) return true;
  if (obj.carril === atacante.carril) return true;
  if (atacante.avanzado && Math.abs(obj.carril - atacante.carril) === 1) return true;
  return false;
}

/** Cambia el carril de un soldado (cuesta 1h). Las defensas no pueden cambiar de carril. */
export function cambiarCarrilUnidad(
  estado: EstadoPartida,
  jugador: EstadoJugador,
  uid: string,
  nuevoCarril: Carril
): boolean {
  if (estado.subfase !== 'JUGANDO' || jugador.horas < REGLAS.costeCambiarCarril) return false;
  const sol = jugador.soldados.find((s) => s.uid === uid);
  if (!sol || sol.carril === nuevoCarril || sol.turnosDormido > 0) return false;
  if (!cupoLibreEnCarril(jugador, sol.id, nuevoCarril)) return false;

  jugador.horas -= REGLAS.costeCambiarCarril;
  // Si el soldado se mueve de carril, cualquier cobertura o escudo prestado regresa automáticamente
  liberarCoberturasAlMover(estado, jugador, sol);
  const anterior = sol.carril;
  sol.carril = nuevoCarril;
  sol.animacion = 'entra';
  emitirCambio(estado, sol, `${nombreCarril(nuevoCarril)}`, 'cubre');
  registrar(
    estado,
    `${jugador.nombre}: ${sol.nombrePropio ?? nombreCarta(sol.id, NATURALEZA_LIDER[jugador.lider])} se mueve del carril ${nombreCarril(anterior)} a ${nombreCarril(nuevoCarril)} (-${REGLAS.costeCambiarCarril}h).`
  );
  // Si ya estaba en territorio enemigo, una torre enemiga en el nuevo carril dispara automáticamente
  if (sol.avanzado) {
    dispararTorreEnCarril(estado, rivalDe(estado, jugador), nuevoCarril, sol.uid);
  }
  return true;
}

/** Hace cruzar el puente a un soldado hacia territorio rival (o regresar). Cuesta 1h. */
export function cruzarPuenteUnidad(
  estado: EstadoPartida,
  jugador: EstadoJugador,
  uid: string
): boolean {
  if (estado.subfase !== 'JUGANDO' || jugador.horas < REGLAS.costeCruzarPuente) return false;
  const sol = jugador.soldados.find((s) => s.uid === uid);
  if (!sol || sol.turnosDormido > 0) return false;

  jugador.horas -= REGLAS.costeCruzarPuente;
  // Al cruzar o regresar por el puente, cualquier cobertura o escudo prestado vuelve automáticamente
  liberarCoberturasAlMover(estado, jugador, sol);
  sol.avanzado = !sol.avanzado;
  sol.animacion = 'entra';
  const nom = sol.nombrePropio ?? nombreCarta(sol.id, NATURALEZA_LIDER[jugador.lider]);
  if (sol.avanzado) {
    emitirCambio(estado, sol, '¡Cruza puente!', 'atq');
    registrar(estado, `${jugador.nombre}: ${nom} cruza el puente en ${nombreCarril(sol.carril)} (-${REGLAS.costeCruzarPuente}h).`);
    // La torre enemiga de ese carril dispara automáticamente (sin coste)
    dispararTorreEnCarril(estado, rivalDe(estado, jugador), sol.carril, sol.uid);
  } else {
    emitirCambio(estado, sol, 'Retirada', 'escudo');
    registrar(estado, `${jugador.nombre}: ${nom} regresa a su lado del puente (-${REGLAS.costeCruzarPuente}h).`);
  }
  return true;
}

/**
 * Si el defensor tiene una Torre operativa en el carril indicado, dispara automáticamente
 * 1 de daño (sin coste) al primer enemigo avanzado en ese carril (o al UID indicado).
 */
export function dispararTorreEnCarril(
  estado: EstadoPartida,
  defensor: EstadoJugador,
  carril: Carril,
  soloUid?: string
): boolean {
  const torre = defensor.defensas.find(
    (d) => d.id === 'torre' && d.pv > 0 && d.carril === carril
  );
  if (!torre) return false;

  const atacante = rivalDe(estado, defensor);
  const objetivo = soloUid
    ? atacante.soldados.find((s) => s.uid === soloUid && s.avanzado && s.carril === carril)
    : atacante.soldados.find((s) => s.avanzado && s.carril === carril);
  if (!objetivo) return false;

  const danio = REGLAS.danioTorreAuto;
  herirUnidad(estado, atacante, objetivo, danio);
  estado.contadorUid += 1;
  estado.ataqueDirecto = {
    uid: estado.contadorUid,
    atacanteId: 'torre',
    atacanteUid: torre.uid,
    defensorIndice: atacante.indice,
    objetivoUid: objetivo.uid,
    esRival: defensor.indice === 1,
    danio,
    esMuerte: objetivo.pv <= 0,
    esProyectil: true,
    esTorreAuto: true,
  };
  registrar(
    estado,
    `Torre de ${defensor.nombre} (${nombreCarril(carril)}) dispara automáticamente ${danio} de daño a ${objetivo.nombrePropio ?? nombreCarta(objetivo.id, NATURALEZA_LIDER[atacante.lider])}.`
  );
  return true;
}

/** Dispara todas las torres operativas de un jugador al inicio de su turno. */
export function dispararTorresAutomaticas(
  estado: EstadoPartida,
  defensor: EstadoJugador
): void {
  if (estado.subfase !== 'JUGANDO') return;
  const carriles: Carril[] = [0, 1, 2];
  for (const c of carriles) {
    dispararTorreEnCarril(estado, defensor, c);
  }
}

/** Encuentra el Guardián que actualmente está haciendo cobertura total delante de una unidad (mismo carril). */
export function obtenerProtectorDe(
  jugador: EstadoJugador,
  uidCubierta: string
): UnidadEnMesa | null {
  return jugador.soldados.find((s) => s.cubriendoUid === uidCubierta) ?? null;
}

/** Encuentra el Guardián que le prestó su escudo a un aliado adyacente. */
export function obtenerPrestadorDe(
  jugador: EstadoJugador,
  uidCubierta: string
): UnidadEnMesa | null {
  return jugador.soldados.find((s) => s.prestandoEscudoUid === uidCubierta) ?? null;
}

/** Determina si un Guardián puede cubrir en su mismo carril ('total') o prestar su escudo al carril adyacente ('prestado'). */
export function tipoCoberturaPermitida(
  protector: UnidadEnMesa,
  cubierta: UnidadEnMesa
): 'total' | 'prestado' | null {
  if (
    protector.id !== 'guardian' ||
    protector.turnosDormido > 0 ||
    protector.uid === cubierta.uid
  ) {
    return null;
  }
  // Deben estar a la misma altura (ambos en territorio propio o ambos habiendo cruzado el puente)
  if (Boolean(protector.avanzado) !== Boolean(cubierta.avanzado)) {
    return null;
  }
  // Evita ciclos mutuos A->B y B->A
  if (cubierta.cubriendoUid === protector.uid || cubierta.prestandoEscudoUid === protector.uid) {
    return null;
  }
  // Las unidades voladoras NO pueden ser cubiertas totalmente, pero sí recibir el escudo prestado del Guardián.
  if (esVoladora(cubierta.id)) {
    if (protector.carril === cubierta.carril || Math.abs(protector.carril - cubierta.carril) === 1) {
      return 'prestado';
    }
    return null;
  }
  if (protector.carril === cubierta.carril) return 'total';
  if (Math.abs(protector.carril - cubierta.carril) === 1) return 'prestado';
  return null;
}

/** Quita el bono de +2 PV del Guardián cuando deja de cubrir en cobertura total. */
export function quitarBonoCoberturaGuardian(protector: UnidadEnMesa): void {
  if (!protector.cubriendoUid) return;
  protector.cubriendoUid = undefined;
  if (protector.id === 'guardian') {
    protector.pv = Math.max(1, protector.pv - REGLAS.bonoGuardianCubriendo);
  }
}

/** Devuelve el escudo prestado (3 PV de absorción máx.) desde el aliado adyacente al Guardián. */
export function devolverEscudoPrestado(jugador: EstadoJugador, protector: UnidadEnMesa): void {
  if (!protector.prestandoEscudoUid) return;
  const aliado = jugador.soldados.find((s) => s.uid === protector.prestandoEscudoUid);
  if (aliado && aliado.escudoPrestadoDeUid === protector.uid) {
    aliado.escudoPrestado = 0;
    aliado.escudoPrestadoDeUid = undefined;
  }
  protector.prestandoEscudoUid = undefined;
}

/** Libera cualquier cobertura o préstamo de escudo cuando un Guardián o su aliado se mueven. */
function liberarCoberturasAlMover(
  estado: EstadoPartida,
  jugador: EstadoJugador,
  sol: UnidadEnMesa
): void {
  if (sol.cubriendoUid) {
    quitarBonoCoberturaGuardian(sol);
  }
  if (sol.prestandoEscudoUid) {
    devolverEscudoPrestado(jugador, sol);
    registrar(estado, `${jugador.nombre}: el escudo prestado regresa al Guardián al moverse.`);
  }
  if (sol.escudoPrestadoDeUid) {
    const prestador = jugador.soldados.find((s) => s.uid === sol.escudoPrestadoDeUid);
    if (prestador) {
      devolverEscudoPrestado(jugador, prestador);
      registrar(estado, `${jugador.nombre}: el escudo prestado regresa al Guardián porque el aliado se movió.`);
    } else {
      sol.escudoPrestado = 0;
      sol.escudoPrestadoDeUid = undefined;
    }
  }
  const protectorTotal = obtenerProtectorDe(jugador, sol.uid);
  if (protectorTotal) {
    quitarBonoCoberturaGuardian(protectorTotal);
  }
}

/** Indica si un Guardián puede cubrir (mismo carril = total) o prestar escudo (carril adyacente = 3). */
export function puedeCubrir(
  estado: EstadoPartida,
  jugador: EstadoJugador,
  uidProtector: string,
  uidCubierta: string
): boolean {
  if (estado.subfase !== 'JUGANDO' || uidProtector === uidCubierta) return false;
  const protector = jugador.soldados.find((s) => s.uid === uidProtector);
  const cubierta = jugador.soldados.find((s) => s.uid === uidCubierta);
  if (!protector || !cubierta) return false;

  const tipo = tipoCoberturaPermitida(protector, cubierta);
  if (!tipo) return false;

  if (tipo === 'total') {
    const otroProtector = obtenerProtectorDe(jugador, uidCubierta);
    if (otroProtector && otroProtector.uid !== protector.uid) return false;
  } else {
    const otroPrestador = obtenerPrestadorDe(jugador, uidCubierta);
    if (otroPrestador && otroPrestador.uid !== protector.uid) return false;
  }
  return true;
}

/**
 * Coloca un Guardián delante de un aliado del mismo carril (6 PV, absorción total, no ataca)
 * o le presta su escudo a un aliado del carril adyacente (3 de protección, el Guardián queda indefenso y sí puede atacar).
 */
export function cubrirUnidadAliada(
  estado: EstadoPartida,
  jugador: EstadoJugador,
  uidProtector: string,
  uidCubierta: string
): boolean {
  if (!puedeCubrir(estado, jugador, uidProtector, uidCubierta)) return false;
  const protector = jugador.soldados.find((s) => s.uid === uidProtector)!;
  const cubierta = jugador.soldados.find((s) => s.uid === uidCubierta)!;
  const tipo = tipoCoberturaPermitida(protector, cubierta);
  if (!tipo) return false;

  const nat = NATURALEZA_LIDER[jugador.lider];

  if (tipo === 'total') {
    // Si estaba prestando escudo en otro carril, primero lo recupera
    if (protector.prestandoEscudoUid) {
      devolverEscudoPrestado(jugador, protector);
    }
    const yaEstabaCubriendo = Boolean(protector.cubriendoUid);
    protector.cubriendoUid = cubierta.uid;
    if (!yaEstabaCubriendo) {
      protector.pv += REGLAS.bonoGuardianCubriendo;
    }
    protector.animacion = 'cubre';
    emitirCambio(
      estado,
      protector,
      yaEstabaCubriendo ? 'Cubre' : `+${REGLAS.bonoGuardianCubriendo} PV · Cubre`,
      'cubre'
    );
    registrar(
      estado,
      `${jugador.nombre}: Guardián cubre en el mismo carril a ${nombreCarta(cubierta.id, nat)} (${protector.pv} PV, no puede atacar).`
    );
    return true;
  }

  // Modo 'prestado': carril adyacente a la misma altura (presta 3 de absorción, sí puede atacar sin escudo)
  if (protector.cubriendoUid) {
    quitarBonoCoberturaGuardian(protector);
  }
  if (protector.prestandoEscudoUid) {
    devolverEscudoPrestado(jugador, protector);
  }
  protector.prestandoEscudoUid = cubierta.uid;
  cubierta.escudoPrestado = REGLAS.escudoPrestadoGuardian;
  cubierta.escudoPrestadoDeUid = protector.uid;
  protector.animacion = 'cubre';
  cubierta.animacion = 'buff';
  emitirCambio(estado, cubierta, `Escudo +${REGLAS.escudoPrestadoGuardian}`, 'escudo');
  emitirCambio(estado, protector, 'Sin escudo', 'cubre');
  const mismoCarril = protector.carril === cubierta.carril;
  registrar(
    estado,
    `${jugador.nombre}: Guardián presta su escudo ${mismoCarril ? 'a la voladora de su carril' : 'al carril adyacente'} (${nombreCarta(cubierta.id, nat)} recibe ${REGLAS.escudoPrestadoGuardian} de protección; Guardián puede atacar sin escudo).`
  );
  return true;
}

/** Retira la cobertura total del Guardián o devuelve libremente (0h) el escudo prestado. */
export function dejarDeCubrir(
  estado: EstadoPartida,
  jugador: EstadoJugador,
  uidProtector: string
): boolean {
  const protector = jugador.soldados.find((s) => s.uid === uidProtector);
  if (!protector) return false;
  if (protector.cubriendoUid) {
    quitarBonoCoberturaGuardian(protector);
    protector.animacion = 'entra';
    emitirCambio(estado, protector, `-${REGLAS.bonoGuardianCubriendo} PV`, 'danio');
    registrar(
      estado,
      `${jugador.nombre}: Guardián deja de cubrir (${protector.pv} PV, ya puede atacar).`
    );
    return true;
  }
  if (protector.prestandoEscudoUid) {
    devolverEscudoPrestado(jugador, protector);
    protector.animacion = 'entra';
    emitirCambio(estado, protector, 'Escudo vuelve', 'escudo');
    registrar(
      estado,
      `${jugador.nombre}: el escudo prestado regresa libremente al Guardián.`
    );
    return true;
  }
  return false;
}

/** Limpia referencias de cobertura total y escudos prestados hacia/desde una unidad que salió del campo. */
export function limpiarCoberturasHacia(jugador: EstadoJugador, uid: string): void {
  for (const s of jugador.soldados) {
    if (s.cubriendoUid === uid) {
      quitarBonoCoberturaGuardian(s);
    }
    if (s.prestandoEscudoUid === uid) {
      s.prestandoEscudoUid = undefined;
    }
    if (s.escudoPrestadoDeUid === uid) {
      s.escudoPrestado = 0;
      s.escudoPrestadoDeUid = undefined;
    }
  }
}

/** Indica si dos Arqueros aliados pueden fusionarse para formar Arqueros gemelos (mismo carril o carril adyacente a igual altura). */
export function puedeUnirArqueros(
  estado: EstadoPartida,
  jugador: EstadoJugador,
  uidOrigen: string,
  uidDestino: string
): boolean {
  if (estado.subfase !== 'JUGANDO' || uidOrigen === uidDestino) return false;
  const a = jugador.soldados.find((s) => s.uid === uidOrigen);
  const b = jugador.soldados.find((s) => s.uid === uidDestino);
  if (!a || !b) return false;
  if (a.id !== 'lancero' || b.id !== 'lancero') return false;
  if (a.arquerosGemelos || b.arquerosGemelos) return false;
  if (a.turnosDormido > 0 || b.turnosDormido > 0) return false;
  if (Math.abs(a.carril - b.carril) > 1) return false;
  if (Boolean(a.avanzado) !== Boolean(b.avanzado)) return false;
  return true;
}

/** Superpone dos Arqueros aliados en Arqueros gemelos (6 de daño, o 3 y 3 entre 2 rivales). */
export function unirArquerosGemelos(
  estado: EstadoPartida,
  jugador: EstadoJugador,
  uidOrigen: string,
  uidDestino: string
): boolean {
  if (!puedeUnirArqueros(estado, jugador, uidOrigen, uidDestino)) return false;
  const idxOrigen = jugador.soldados.findIndex((s) => s.uid === uidOrigen);
  const destino = jugador.soldados.find((s) => s.uid === uidDestino);
  if (idxOrigen < 0 || !destino) return false;

  const [origen] = jugador.soldados.splice(idxOrigen, 1);
  limpiarCoberturasHacia(jugador, origen.uid);

  const pvCombinado = Math.min(6, origen.pv + destino.pv);
  destino.arquerosGemelos = true;
  destino.pvMaxBase = 6;
  destino.pv = pvCombinado;
  destino.bonusAtaque += origen.bonusAtaque;
  destino.escudo += origen.escudo;
  destino.mantoTrascender = Math.max(destino.mantoTrascender, origen.mantoTrascender);
  destino.atacoEstaRonda = origen.atacoEstaRonda || destino.atacoEstaRonda;
  destino.trasciende = origen.trasciende || destino.trasciende;
  destino.animacion = 'buff';

  emitirCambio(estado, destino, '¡Gemelos 6 ATQ!', 'atq');
  registrar(
    estado,
    `${jugador.nombre}: ¡dos Arqueros se unen permanentemente y forman Arqueros gemelos (${pvCombinado} PV, 6 de daño)!`
  );
  return true;
}

/** Indica si un Arquero en la mano puede fusionarse directamente sobre un Arquero aliado ya en el campo. */
export function puedeFusionarArqueroDesdeMano(
  estado: EstadoPartida,
  jugador: EstadoJugador,
  indiceMano: number,
  uidDestino: string
): boolean {
  if (estado.subfase !== 'JUGANDO') return false;
  if (jugador.mano[indiceMano] !== 'lancero') return false;
  if (jugador.horas < CARTAS.lancero.coste) return false;
  const destino = jugador.soldados.find((s) => s.uid === uidDestino);
  if (!destino || destino.id !== 'lancero' || destino.arquerosGemelos) return false;
  return true;
}

/** Fusiona directamente un Arquero desde la mano con un Arquero del campo (permanente, no pueden desunirse). */
export function fusionarArqueroDesdeMano(
  estado: EstadoPartida,
  jugador: EstadoJugador,
  indiceMano: number,
  uidDestino: string
): boolean {
  if (!puedeFusionarArqueroDesdeMano(estado, jugador, indiceMano, uidDestino)) return false;
  const destino = jugador.soldados.find((s) => s.uid === uidDestino);
  if (!destino) return false;

  jugador.mano.splice(indiceMano, 1);
  jugador.horas -= CARTAS.lancero.coste;
  const pvExtra = CARTAS.lancero.pv ?? 3;
  const pvCombinado = Math.min(6, destino.pv + pvExtra);
  destino.arquerosGemelos = true;
  destino.pvMaxBase = 6;
  destino.pv = pvCombinado;
  destino.animacion = 'buff';

  emitirCambio(estado, destino, '¡Gemelos 6 ATQ!', 'atq');
  emitirVisual(estado, {
    tipo: 'interaccion',
    titulo: '¡Arqueros Gemelos!',
    etiquetaValor: 'Fusión permanente',
    cartaOrigen: 'lancero',
    cartaDestino: 'lancero',
    esPositivo: true,
    esRival: jugador.indice === 1,
  });
  registrar(
    estado,
    `${jugador.nombre}: fusiona un Arquero de su mano con el campo para formar Arqueros gemelos permanentes (${pvCombinado} PV, 6 de daño).`
  );
  return true;
}

/** Calcula el ataque efectivo de un soldado (incluye Arqueros gemelos, bonus, fase y pasivo de Aries). */
export function ataqueEfectivoDe(
  estado: EstadoPartida,
  atacanteJugador: EstadoJugador,
  soldado: UnidadEnMesa,
  incluirAries = true
): number {
  const base = soldado.arquerosGemelos
    ? REGLAS.ataqueArquerosGemelos
    : CARTAS[soldado.id].ataque ?? 0;
  const bonoAries =
    incluirAries &&
    atacanteJugador.talismanActivo === 'Aries' &&
    !atacanteJugador.primerAtaqueAriesUsado
      ? REGLAS.bonoAriesPrimerAtaque
      : 0;
  return base + soldado.bonusAtaque + bonoFaseDeLider(estado, atacanteJugador) + bonoAries;
}

/** Calcula el daño final que recibiría un objetivo (soldado o defensa rival). */
export function calcularDanioAUnidad(
  estado: EstadoPartida,
  atacanteJugador: EstadoJugador,
  atacante: UnidadEnMesa,
  objetivo: UnidadEnMesa,
  defensorJugador: EstadoJugador
): number {
  if (objetivo.inmune) return 0;

  let danio =
    ataqueEfectivoDe(estado, atacanteJugador, atacante, true) -
    bonoFaseDeLider(estado, defensorJugador);

  const esDefensaObjetivo = defensorJugador.defensas.some((d) => d.uid === objetivo.uid);
  if (esDefensaObjetivo) {
    if (atacante.id === 'orin') {
      danio += REGLAS.bonoOrinVsDefensa;
    } else {
      danio -= REGLAS.penalizacionNoEnanoVsDefensa;
    }
  }

  const esSoldadoObjetivo = defensorJugador.soldados.some((s) => s.uid === objetivo.uid);
  if (esSoldadoObjetivo && !sinDefensaEnCarril(defensorJugador, objetivo.carril)) {
    danio -= REGLAS.reduccionConDefensa;
  }

  return Math.max(0, danio);
}

/** Aplica daño a una unidad respetando inmunidad, escudo de Trascender y protección. */
export function herirUnidad(
  estado: EstadoPartida,
  dueno: EstadoJugador,
  objetivo: UnidadEnMesa,
  danioInicial: number
): void {
  if (objetivo.inmune) {
    registrar(estado, `${nombreCarta(objetivo.id, NATURALEZA_LIDER[dueno.lider])} bloquea todo el daño.`);
    return;
  }

  let restante = danioInicial;

  if (objetivo.mantoTrascender > 0 && restante > 0) {
    const absorbido = Math.min(restante, objetivo.mantoTrascender);
    objetivo.mantoTrascender -= absorbido;
    restante -= absorbido;
    registrar(estado, `El escudo de Trascender absorbe ${absorbido}.`);
  }

  // Escudo prestado por un Guardián del carril adyacente (hasta 3 puntos)
  if ((objetivo.escudoPrestado ?? 0) > 0 && restante > 0) {
    const actual = objetivo.escudoPrestado ?? 0;
    const absorbido = Math.min(restante, actual);
    objetivo.escudoPrestado = actual - absorbido;
    restante -= absorbido;
    registrar(estado, `El escudo prestado del Guardián absorbe ${absorbido} de daño.`);
    if (objetivo.escudoPrestado <= 0) {
      const prestador = dueno.soldados.find((s) => s.uid === objetivo.escudoPrestadoDeUid);
      if (prestador) {
        prestador.prestandoEscudoUid = undefined;
      }
      objetivo.escudoPrestado = 0;
      objetivo.escudoPrestadoDeUid = undefined;
      emitirCambio(estado, objetivo, 'Escudo roto', 'cubre');
      registrar(estado, `El escudo prestado se agota y el Guardián vuelve a quedar libre.`);
    }
  }

  if (objetivo.escudo > 0 && restante > 0) {
    const absorbido = Math.min(restante, objetivo.escudo);
    objetivo.escudo -= absorbido;
    restante -= absorbido;
    registrar(estado, `La protección absorbe ${absorbido}.`);
  }

  objetivo.pv = Math.max(0, objetivo.pv - restante);
  objetivo.animacion = 'golpe';
  if (danioInicial > 0) {
    objetivo.ultimoDanio = restante;
    emitirCambio(
      estado,
      objetivo,
      restante > 0 ? `-${restante} PV` : 'Bloq.',
      'danio'
    );
  }

  if (objetivo.pv <= 0) {
    const idxSoldado = dueno.soldados.findIndex((s) => s.uid === objetivo.uid);
    if (idxSoldado >= 0) {
      dueno.soldados.splice(idxSoldado, 1);
      limpiarCoberturasHacia(dueno, objetivo.uid);
      dueno.descarte.push(objetivo.id);
      registrar(
        estado,
        `${nombreCarta(objetivo.id, NATURALEZA_LIDER[dueno.lider])} de ${dueno.nombre} cae al descarte.`
      );
    } else {
      registrar(
        estado,
        `${nombreCarta(objetivo.id, NATURALEZA_LIDER[dueno.lider])} de ${dueno.nombre} queda inutilizada.`
      );
    }
  }
}

/** Indica si un soldado puede declarar un ataque ahora mismo. Un Guardián en cobertura total no puede atacar; si solo presta su escudo al carril adyacente, sí puede. */
export function puedeAtacar(
  estado: EstadoPartida,
  jugador: EstadoJugador,
  soldado: UnidadEnMesa
): boolean {
  return (
    estado.subfase === 'JUGANDO' &&
    !soldado.atacoEstaRonda &&
    soldado.turnosDormido === 0 &&
    !soldado.cubriendoUid &&
    jugador.horas >= REGLAS.costeAtacar
  );
}

/** Ejecuta un ataque contra un soldado, defensa operativa o el pueblo enemigo (uidObjetivo === null). */
export function ejecutarAtaque(
  estado: EstadoPartida,
  atacanteJugador: EstadoJugador,
  uidAtacante: string,
  uidObjetivo: string | null
): boolean {
  const soldado = atacanteJugador.soldados.find((s) => s.uid === uidAtacante);
  if (!soldado || !puedeAtacar(estado, atacanteJugador, soldado)) return false;

  const defensorJugador = rivalDe(estado, atacanteJugador);
  const usoAries =
    atacanteJugador.talismanActivo === 'Aries' && !atacanteJugador.primerAtaqueAriesUsado;

  if (!puedeAtacarObjetivoPorCarril(soldado, defensorJugador, uidObjetivo)) {
    return false;
  }

  if (uidObjetivo === null) {

    const danio = ataqueEfectivoDe(estado, atacanteJugador, soldado, true);
    atacanteJugador.horas -= REGLAS.costeAtacar;
    soldado.atacoEstaRonda = true;
    soldado.bonusAtaque = 0;
    soldado.animacion = 'ataca';
    if (usoAries) atacanteJugador.primerAtaqueAriesUsado = true;

    defensorJugador.pv = Math.max(0, defensorJugador.pv - danio);
    estado.contadorUid += 1;
    estado.ataqueDirecto = {
      uid: estado.contadorUid,
      atacanteId: soldado.id,
      atacanteUid: soldado.uid,
      defensorIndice: defensorJugador.indice,
      objetivoUid: null,
      esRival: atacanteJugador.indice === 1,
      danio,
      esMuerte: defensorJugador.pv <= 0,
      esProyectil: esUnidadADistancia(soldado.id),
    };
    emitirVisual(estado, {
      tipo: 'interaccion',
      titulo: 'Ataque al castillo',
      etiquetaValor: `-${danio} PV`,
      cartaOrigen: soldado.id,
      esPositivo: false,
      esRival: atacanteJugador.indice === 1,
    });
    registrar(
      estado,
      `${atacanteJugador.nombre}: ${nombreCarta(soldado.id, NATURALEZA_LIDER[atacanteJugador.lider])} ataca el castillo (${danio} de daño).`
    );

    if (defensorJugador.pv <= 0) {
      estado.subfase = 'FIN';
      estado.ganador = atacanteJugador.indice;
      registrar(
        estado,
        atacanteJugador.indice === 0 ? '¡Has ganado la partida!' : 'El rival ha ganado la partida.'
      );
    }
    return true;
  }

  const objetivoOriginal =
    defensorJugador.soldados.find((s) => s.uid === uidObjetivo) ??
    defensorJugador.defensas.find((d) => d.uid === uidObjetivo && d.pv > 0);
  if (!objetivoOriginal) return false;

  // Si el objetivo está siendo cubierto por un aliado, todo el daño se redirige al protector (sin sobrante).
  const protector = defensorJugador.soldados.some((s) => s.uid === objetivoOriginal.uid)
    ? obtenerProtectorDe(defensorJugador, objetivoOriginal.uid)
    : null;
  const objetivo = protector ?? objetivoOriginal;

  const danio = calcularDanioAUnidad(estado, atacanteJugador, soldado, objetivo, defensorJugador);
  atacanteJugador.horas -= REGLAS.costeAtacar;
  soldado.atacoEstaRonda = true;
  soldado.bonusAtaque = 0;
  soldado.animacion = 'ataca';
  if (usoAries) atacanteJugador.primerAtaqueAriesUsado = true;

  const natAtq = NATURALEZA_LIDER[atacanteJugador.lider];
  const natDef = NATURALEZA_LIDER[defensorJugador.lider];
  if (protector) {
    registrar(
      estado,
      `¡Guardián cubre a ${nombreCarta(objetivoOriginal.id, natDef)} y absorbe ${danio} de daño!`
    );
  } else {
    registrar(
      estado,
      `${atacanteJugador.nombre}: ${soldado.arquerosGemelos ? 'Arqueros gemelos' : nombreCarta(soldado.id, natAtq)} hace ${danio} de daño a ${nombreCarta(objetivo.id, natDef)}.`
    );
  }

  herirUnidad(estado, defensorJugador, objetivo, danio);
  estado.contadorUid += 1;
  estado.ataqueDirecto = {
    uid: estado.contadorUid,
    atacanteId: soldado.id,
    atacanteUid: soldado.uid,
    defensorIndice: defensorJugador.indice,
    objetivoUid: objetivo.uid,
    esRival: atacanteJugador.indice === 1,
    danio,
    esMuerte: objetivo.pv <= 0,
    esProyectil: esUnidadADistancia(soldado.id),
  };
  emitirVisual(estado, {
    tipo: 'interaccion',
    titulo: protector
      ? objetivo.pv <= 0
        ? 'Cubre · KO'
        : '¡Cubierta!'
      : objetivo.pv <= 0
        ? 'Eliminada'
        : 'Choque',
    etiquetaValor: objetivo.pv <= 0 ? `-${danio} KO` : `-${danio}`,
    cartaOrigen: soldado.id,
    cartaDestino: objetivo.id,
    esPositivo: false,
    esRival: atacanteJugador.indice === 1,
  });
  return true;
}

/** Calcula el daño de una flecha dividida (3 base) de Arqueros gemelos sobre un objetivo. */
function calcularDanioFlechaDividida(
  _estado: EstadoPartida,
  _atacanteJugador: EstadoJugador,
  _defensorJugador: EstadoJugador,
  objetivo: UnidadEnMesa
): number {
  if (objetivo.inmune) return 0;
  return REGLAS.danioArquerosGemelosDividido;
}

/**
 * Ejecuta un ataque dividido de Arqueros gemelos: 3 de daño a un objetivo rival
 * y 3 de daño a un segundo objetivo rival (o al castillo si no hay defensas).
 */
export function ejecutarAtaqueDivididoGemelos(
  estado: EstadoPartida,
  atacanteJugador: EstadoJugador,
  uidAtacante: string,
  uidObjetivo1: string | null,
  uidObjetivo2: string | null
): boolean {
  const soldado = atacanteJugador.soldados.find((s) => s.uid === uidAtacante);
  if (!soldado || !soldado.arquerosGemelos || !puedeAtacar(estado, atacanteJugador, soldado)) {
    return false;
  }
  const defensorJugador = rivalDe(estado, atacanteJugador);
  if (uidObjetivo1 === uidObjetivo2) return false;

  const resolverObj = (uid: string | null): UnidadEnMesa | 'castillo' | null => {
    if (uid === null) {
      return puedeAtacarObjetivoPorCarril(soldado, defensorJugador, null) ? 'castillo' : null;
    }
    const orig =
      defensorJugador.soldados.find((s) => s.uid === uid) ??
      defensorJugador.defensas.find((d) => d.uid === uid && d.pv > 0);
    if (!orig) return null;
    const prot = defensorJugador.soldados.some((s) => s.uid === orig.uid)
      ? obtenerProtectorDe(defensorJugador, orig.uid)
      : null;
    return prot ?? orig;
  };

  const o1 = resolverObj(uidObjetivo1);
  const o2 = resolverObj(uidObjetivo2);
  if (!o1 || !o2) return false;

  atacanteJugador.horas -= REGLAS.costeAtacar;
  soldado.atacoEstaRonda = true;
  soldado.bonusAtaque = 0;
  soldado.animacion = 'ataca';

  const aplicar = (obj: UnidadEnMesa | 'castillo') => {
    if (obj === 'castillo') {
      defensorJugador.pv = Math.max(0, defensorJugador.pv - REGLAS.danioArquerosGemelosDividido);
      return { danio: REGLAS.danioArquerosGemelosDividido, uid: null as string | null, esMuerte: defensorJugador.pv <= 0 };
    }
    const danio = calcularDanioFlechaDividida(estado, atacanteJugador, defensorJugador, obj);
    herirUnidad(estado, defensorJugador, obj, danio);
    return { danio, uid: obj.uid, esMuerte: obj.pv <= 0 };
  };

  const r1 = aplicar(o1);
  const r2 = aplicar(o2);

  estado.contadorUid += 1;
  estado.ataqueDirecto = {
    uid: estado.contadorUid,
    atacanteId: soldado.id,
    atacanteUid: soldado.uid,
    defensorIndice: defensorJugador.indice,
    objetivoUid: r1.uid,
    objetivoSecundarioUid: r2.uid,
    esRival: atacanteJugador.indice === 1,
    danio: r1.danio,
    danioSecundario: r2.danio,
    esMuerte: r1.esMuerte || r2.esMuerte,
    esGemelosDividido: true,
    esProyectil: true,
  };
  registrar(
    estado,
    `${atacanteJugador.nombre}: Arqueros gemelos dividen su salva (${r1.danio} y ${r2.danio} de daño).`
  );

  if (defensorJugador.pv <= 0) {
    estado.subfase = 'FIN';
    estado.ganador = atacanteJugador.indice;
    registrar(
      estado,
      atacanteJugador.indice === 0 ? '¡Has ganado la partida!' : 'El rival ha ganado la partida.'
    );
  }
  return true;
}

/**
 * Habilidad de Arqueros gemelos: "Lluvia de flechas".
 * Inflige 2 de daño a TODOS los enemigos (soldados terrestres, voladores y defensas operativas)
 * del carril elegido.
 */
export function ejecutarLluviaFlechasGemelos(
  estado: EstadoPartida,
  atacanteJugador: EstadoJugador,
  uidAtacante: string,
  carrilObjetivo: Carril
): boolean {
  const soldado = atacanteJugador.soldados.find((s) => s.uid === uidAtacante);
  if (!soldado || !soldado.arquerosGemelos || !puedeAtacar(estado, atacanteJugador, soldado)) {
    return false;
  }
  const defensorJugador = rivalDe(estado, atacanteJugador);
  const objetivosRaw: UnidadEnMesa[] = [
    ...defensorJugador.soldados.filter((s) => s.carril === carrilObjetivo),
    ...defensorJugador.defensas.filter((d) => d.pv > 0 && d.carril === carrilObjetivo),
  ];
  if (objetivosRaw.length === 0) return false;

  // Resolver coberturas totales únicas sin mutar antes de tiempo
  const objetivosFinales: UnidadEnMesa[] = [];
  const vistos = new Set<string>();
  for (const orig of objetivosRaw) {
    const prot = defensorJugador.soldados.some((s) => s.uid === orig.uid)
      ? obtenerProtectorDe(defensorJugador, orig.uid)
      : null;
    const real = prot ?? orig;
    if (!vistos.has(real.uid)) {
      vistos.add(real.uid);
      objetivosFinales.push(real);
    }
  }

  atacanteJugador.horas -= REGLAS.costeAtacar;
  soldado.atacoEstaRonda = true;
  soldado.bonusAtaque = 0;
  soldado.animacion = 'ataca';

  const danioBase = REGLAS.danioLluviaFlechas;
  let huboMuerte = false;
  const uidsGolpeados: string[] = [];

  for (const obj of objetivosFinales) {
    const danio = obj.inmune ? 0 : danioBase;
    herirUnidad(estado, defensorJugador, obj, danio);
    if (obj.pv <= 0) huboMuerte = true;
    uidsGolpeados.push(obj.uid);
  }

  estado.contadorUid += 1;
  estado.ataqueDirecto = {
    uid: estado.contadorUid,
    atacanteId: soldado.id,
    atacanteUid: soldado.uid,
    defensorIndice: defensorJugador.indice,
    objetivoUid: uidsGolpeados[0] ?? null,
    objetivoSecundarioUid: uidsGolpeados[1] ?? null,
    objetivosExtraUids: uidsGolpeados.slice(2),
    lluviaCarril: carrilObjetivo,
    esRival: atacanteJugador.indice === 1,
    danio: danioBase,
    danioSecundario: uidsGolpeados[1] ? danioBase : undefined,
    esMuerte: huboMuerte,
    esGemelosDividido: true,
    esProyectil: true,
  };

  registrar(
    estado,
    `${atacanteJugador.nombre}: ¡Lluvia de flechas en ${nombreCarril(carrilObjetivo)}! (${danioBase} de daño a ${uidsGolpeados.length} objetivo${uidsGolpeados.length === 1 ? '' : 's'}).`
  );
  return true;
}

/** Aplica el pasivo de Cáncer (cura 1 PV al soldado más herido al comenzar la ronda). */
export function aplicarPasivoCancer(estado: EstadoPartida, jugador: EstadoJugador): void {
  if (jugador.talismanActivo !== 'Cáncer') return;
  const heridos = jugador.soldados
    .map((s) => ({ s, faltante: s.pvMaxBase - s.pv }))
    .filter((item) => item.faltante > 0)
    .sort((a, b) => b.faltante - a.faltante);

  if (heridos.length === 0) return;
  const target = heridos[0].s;
  target.pv += REGLAS.curaCancerPasivo;
  target.animacion = 'buff';
  emitirCambio(estado, target, `+${REGLAS.curaCancerPasivo} PV`, 'cura');
  registrar(
    estado,
    `${jugador.nombre}: pasivo de Cáncer cura ${REGLAS.curaCancerPasivo} PV a ${nombreCarta(target.id, NATURALEZA_LIDER[jugador.lider])}.`
  );
}
