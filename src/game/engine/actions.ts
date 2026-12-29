import { REGLAS } from '../config';
import { CARTAS, NATURALEZA_LIDER, nombreCarta } from '../data/cards';
import { TALISMANES } from '../data/talismans';
import {
  AccionPueblo,
  Carril,
  ClaveJoya,
  EstadoJugador,
  EstadoPartida,
  IdCarta,
  NombreEdificio,
  NombreTalisman,
  UnidadEnMesa,
} from '../types';
import {
  carrilConCupo,
  cubrirUnidadAliada,
  cupoLibreEnCarril,
  herirUnidad,
  limpiarCoberturasHacia,
  nombreCarril,
} from './combat';
import {
  agregarBonoSiCabe,
  cartasSobrantes,
  claveJoyaDe,
  crearUnidad,
  emitirCambio,
  emitirVisual,
  pvMaxEfectivos,
  registrar,
  rivalDe,
  talismanesDisponibles,
  tipoJoyaActual,
} from './state';

/** Descarta una carta de la mano (usado al superar el límite de 8). */
export function descartarCarta(
  estado: EstadoPartida,
  jugador: EstadoJugador,
  indiceMano: number
): boolean {
  if (cartasSobrantes(jugador) <= 0) return false;
  const [id] = jugador.mano.splice(indiceMano, 1);
  if (!id) return false;

  if (CARTAS[id].tipo !== 'tributo') {
    jugador.descarte.push(id);
  }
  registrar(estado, `${jugador.nombre} descarta ${CARTAS[id].nombre}.`);
  return true;
}

/** Selecciona el talismán para toda la fase y aplica sus pasivos inmediatos (Tauro/Leo) + tributo. */
export function elegirTalisman(
  estado: EstadoPartida,
  jugador: EstadoJugador,
  nombre: NombreTalisman
): boolean {
  if (!talismanesDisponibles(jugador).includes(nombre)) return false;

  jugador.talismanesGastados.push(nombre);
  jugador.talismanActivo = nombre;

  // Pasivos inmediatos de PV al activar Tauro o Leo
  if (nombre === 'Tauro') {
    for (const def of jugador.defensas) {
      if (def.pv > 0) def.pv += REGLAS.bonoTauroPvDefensa;
    }
  } else if (nombre === 'Leo') {
    for (const sol of jugador.soldados) {
      sol.pv += REGLAS.bonoLeoPvSoldado;
    }
  }

  // Entrega tributo de la joya (si no está rota) y del talismán (tope de bonificaciones en mano)
  const clave = claveJoyaDe(estado, nombre);
  if (!jugador.joyasRotas[clave]) {
    agregarBonoSiCabe(jugador, tipoJoyaActual(estado) === 'solar' ? 'aumento' : 'proteccion');
  }
  agregarBonoSiCabe(jugador, TALISMANES[nombre].tributoPorTurno);

  registrar(estado, `${jugador.nombre} activa el talismán ${nombre}.`);
  return true;
}

/** Indica si un jugador puede invocar una carta de soldado o defensa (opcionalmente en un carril específico). */
export function puedeInvocar(
  estado: EstadoPartida,
  jugador: EstadoJugador,
  id: IdCarta,
  carril?: Carril
): boolean {
  const def = CARTAS[id];
  if (estado.subfase !== 'JUGANDO' || def.coste > jugador.horas) return false;
  if (def.tipo === 'soldado') {
    return carril !== undefined
      ? cupoLibreEnCarril(jugador, id, carril)
      : carrilConCupo(jugador, id) !== null;
  }
  if (def.tipo === 'defensa') return jugador.defensas.length < REGLAS.maxDefensas;
  return false;
}

/** Aplica bonos de Aumento/Protección seleccionados antes de desplegar una unidad o defensa. */
function aplicarBonosPreDespliegue(
  estado: EstadoPartida,
  jugador: EstadoJugador,
  unidad: UnidadEnMesa,
  esSoldado: boolean,
  bonos?: { atq?: number; def?: number }
): void {
  if (!bonos) return;
  let disp = Math.max(0, REGLAS.maxBonosTierraPorRonda - jugador.bonosUsadosRonda);
  if (esSoldado && (bonos.atq ?? 0) > 0) {
    let porAplicar = Math.min(disp, bonos.atq ?? 0);
    while (porAplicar > 0) {
      const idx = jugador.mano.indexOf('aumento');
      if (idx < 0) break;
      jugador.mano.splice(idx, 1);
      unidad.bonusAtaque += REGLAS.valorAumento;
      jugador.bonosUsadosRonda += 1;
      disp -= 1;
      porAplicar -= 1;
    }
    if (unidad.bonusAtaque > 0) {
      emitirCambio(estado, unidad, `+${unidad.bonusAtaque} ATQ`, 'atq');
    }
  }
  if ((bonos.def ?? 0) > 0) {
    let porAplicar = Math.min(disp, bonos.def ?? 0);
    while (porAplicar > 0) {
      const idx = jugador.mano.indexOf('proteccion');
      if (idx < 0) break;
      jugador.mano.splice(idx, 1);
      unidad.escudo += REGLAS.valorProteccion;
      jugador.bonosUsadosRonda += 1;
      disp -= 1;
      porAplicar -= 1;
    }
    if (unidad.escudo > 0) {
      emitirCambio(estado, unidad, `+${unidad.escudo} Esc`, 'escudo');
    }
  }
}

/** Invoca un soldado o defensa desde la mano, opcionalmente en un carril, cubierto por un Guardián, entrando como Guardián cobertor, y con bonos previos. */
export function invocarCarta(
  estado: EstadoPartida,
  jugador: EstadoJugador,
  indiceMano: number,
  carril?: Carril,
  uidGuardianCobertor?: string,
  bonos?: { atq?: number; def?: number },
  uidAliadoACubrir?: string
): boolean {
  const id = jugador.mano[indiceMano];
  if (!id || !puedeInvocar(estado, jugador, id, carril)) return false;

  const def = CARTAS[id];
  const carrilFinal =
    carril !== undefined
      ? carril
      : def.tipo === 'soldado'
        ? carrilConCupo(jugador, id) ?? undefined
        : undefined;
  if (def.tipo === 'soldado' && carrilFinal === undefined) return false;
  jugador.mano.splice(indiceMano, 1);
  jugador.horas -= def.coste;

  const unidad = crearUnidad(estado, jugador, id, { carril: carrilFinal });
  if (def.tipo === 'soldado') {
    jugador.soldados.push(unidad);
    aplicarBonosPreDespliegue(estado, jugador, unidad, true, bonos);
    if (id === 'guardian' && uidAliadoACubrir) {
      cubrirUnidadAliada(estado, jugador, unidad.uid, uidAliadoACubrir);
    } else if (uidGuardianCobertor) {
      cubrirUnidadAliada(estado, jugador, uidGuardianCobertor, unidad.uid);
    }
  } else {
    jugador.defensas.push(unidad);
    aplicarBonosPreDespliegue(estado, jugador, unidad, false, bonos);
  }

  registrar(
    estado,
    `${jugador.nombre} invoca ${unidad.nombrePropio ?? nombreCarta(id, NATURALEZA_LIDER[jugador.lider])} en carril ${unidad.carril === 0 ? 'Izquierda' : unidad.carril === 1 ? 'Centro' : 'Derecha'}${id === 'guardian' && unidad.cubriendoUid ? ' (cubriendo)' : id === 'guardian' && unidad.prestandoEscudoUid ? ' (prestando escudo)' : ''}.`
  );
  return true;
}

/** Indica si un Campeón en mesa puede usar su habilidad de invocar un hada directo al campo (1h). */
export function puedeCampeonInvocarHada(
  estado: EstadoPartida,
  jugador: EstadoJugador,
  uidCampeon: string
): boolean {
  if (estado.subfase !== 'JUGANDO') return false;
  if (jugador.horas < REGLAS.costeHabilidad) return false;
  if (carrilConCupo(jugador, 'helia') === null) return false;
  const camp = jugador.soldados.find((s) => s.uid === uidCampeon && s.id === 'campeon');
  if (!camp) return false;
  return camp.turnosDormido === 0 && !camp.atacoEstaRonda;
}

/** Habilidad del Campeón (1h): invoca un hada de la naturaleza del líder directo al campo en su carril (o en otro aéreo libre). */
export function invocarHadaDesdeCampeon(
  estado: EstadoPartida,
  jugador: EstadoJugador,
  uidCampeon: string
): boolean {
  if (!puedeCampeonInvocarHada(estado, jugador, uidCampeon)) return false;
  const camp = jugador.soldados.find((s) => s.uid === uidCampeon && s.id === 'campeon');
  if (!camp) return false;

  const nat = NATURALEZA_LIDER[jugador.lider];
  const poolHadas: IdCarta[] = nat === 'Día' ? ['helia', 'brisol'] : ['nyra', 'lunet'];
  const idHada = poolHadas[estado.contadorUid % poolHadas.length];
  const carrilHada = cupoLibreEnCarril(jugador, idHada, camp.carril)
    ? camp.carril
    : carrilConCupo(jugador, idHada);
  if (carrilHada === null) return false;

  jugador.horas -= REGLAS.costeHabilidad;
  camp.atacoEstaRonda = true;

  const hada = crearUnidad(estado, jugador, idHada, { carril: carrilHada });
  jugador.soldados.push(hada);
  const nombreCamp = camp.nombrePropio ?? nombreCarta('campeon', nat);
  const nombreHada = hada.nombrePropio ?? nombreCarta(idHada, nat);

  registrar(estado, `${jugador.nombre}: ${nombreCamp} invoca a ${nombreHada} directo al campo.`);
  emitirVisual(estado, {
    tipo: 'habilidad',
    titulo: `${nombreCamp} invoca a ${nombreHada}`,
    etiquetaValor: 'Hada al campo',
    cartaOrigen: 'campeon',
    cartaDestino: idHada,
    esPositivo: true,
    esRival: jugador.indice === 1,
  });
  return true;
}

/**
 * Sacrifica una unidad aliada (soldado o defensa operativa) para obtener
 * 1 hora extra de emergencia en el turno actual. No cede el turno.
 */
export function sacrificarUnidad(
  estado: EstadoPartida,
  jugador: EstadoJugador,
  uid: string
): boolean {
  if (estado.subfase !== 'JUGANDO' || jugador.horas >= REGLAS.horasMaximas) return false;

  const idxSol = jugador.soldados.findIndex((s) => s.uid === uid);
  if (idxSol >= 0) {
    const [sacrificada] = jugador.soldados.splice(idxSol, 1);
    limpiarCoberturasHacia(jugador, sacrificada.uid);
    jugador.descarte.push(sacrificada.id);
    jugador.horas = Math.min(REGLAS.horasMaximas, jugador.horas + REGLAS.horasPorSacrificio);
    registrar(
      estado,
      `${jugador.nombre} sacrifica ${nombreCarta(sacrificada.id, NATURALEZA_LIDER[jugador.lider])} para obtener +${REGLAS.horasPorSacrificio}h.`
    );
    return true;
  }

  const idxDef = jugador.defensas.findIndex((d) => d.uid === uid && d.pv > 0);
  if (idxDef >= 0) {
    const [sacrificada] = jugador.defensas.splice(idxDef, 1);
    jugador.descarte.push(sacrificada.id);
    jugador.horas = Math.min(REGLAS.horasMaximas, jugador.horas + REGLAS.horasPorSacrificio);
    registrar(
      estado,
      `${jugador.nombre} sacrifica ${nombreCarta(sacrificada.id, NATURALEZA_LIDER[jugador.lider])} para obtener +${REGLAS.horasPorSacrificio}h.`
    );
    return true;
  }

  return false;
}

/** Juega una carta gratuita de ataque o protección sobre una unidad aliada. */
export function usarTributoEnUnidad(
  estado: EstadoPartida,
  jugador: EstadoJugador,
  indiceMano: number,
  uidObjetivo: string
): boolean {
  const id = jugador.mano[indiceMano];
  if (
    estado.subfase !== 'JUGANDO' ||
    jugador.bonosUsadosRonda >= REGLAS.maxBonosTierraPorRonda
  ) {
    return false;
  }

  const soldado = jugador.soldados.find((s) => s.uid === uidObjetivo);
  const defensa = jugador.defensas.find((d) => d.uid === uidObjetivo && d.pv > 0);

  if (id === 'aumento') {
    if (!soldado || soldado.atacoEstaRonda) return false;
    soldado.bonusAtaque += REGLAS.valorAumento;
    soldado.animacion = 'buff';
    emitirCambio(estado, soldado, `+${REGLAS.valorAumento} ATQ`, 'atq');
    jugador.mano.splice(indiceMano, 1);
    jugador.bonosUsadosRonda += 1;
    registrar(
      estado,
      `${jugador.nombre} usa Aumento en ${nombreCarta(soldado.id, NATURALEZA_LIDER[jugador.lider])}.`
    );
    return true;
  }

  if (id === 'proteccion') {
    const objetivo = soldado ?? defensa;
    if (!objetivo) return false;
    objetivo.escudo += REGLAS.valorProteccion;
    objetivo.animacion = 'buff';
    emitirCambio(estado, objetivo, `+${REGLAS.valorProteccion} Esc`, 'escudo');
    jugador.mano.splice(indiceMano, 1);
    jugador.bonosUsadosRonda += 1;
    registrar(
      estado,
      `${jugador.nombre} usa Protección en ${nombreCarta(objetivo.id, NATURALEZA_LIDER[jugador.lider])}.`
    );
    return true;
  }

  return false;
}

/** Devuelve las unidades rivales válidas como objetivo del ataque de entrada de un hada (soldados + defensas operativas). */
export function objetivosRivalesHada(rival: EstadoJugador): UnidadEnMesa[] {
  return [...rival.soldados, ...rival.defensas.filter((d) => d.pv > 0)];
}

/** Compatibilidad: devuelve los objetivos rivales aptos para recibir el daño del hada. */
export function soldadosAptosParaHada(jugador: EstadoJugador, _idHada: IdCarta): UnidadEnMesa[] {
  return jugador.soldados;
}

/** Indica si un jugador puede invocar un hada al campo (cupo aéreo independiente: max 2 por carril). */
export function puedeUsarHada(
  estado: EstadoPartida,
  jugador: EstadoJugador,
  idHada: IdCarta,
  carril?: Carril
): boolean {
  const def = CARTAS[idHada];
  const hayCupo =
    carril !== undefined
      ? cupoLibreEnCarril(jugador, idHada, carril)
      : carrilConCupo(jugador, idHada) !== null;
  return (
    estado.subfase === 'JUGANDO' &&
    def.tipo === 'hada' &&
    jugador.horas >= def.coste &&
    hayCupo
  );
}

/** Cantidad exacta de objetivos rivales requeridos para el daño repartido del hada (hasta 2). */
export function objetivosRequeridosHada(rival: EstadoJugador, _idHada: IdCarta): number {
  return Math.min(2, objetivosRivalesHada(rival).length);
}

/**
 * Invoca un hada al campo (fila de soldados) y opcionalmente inflige daño:
 * - 2 de daño a 1 enemigo
 * - 1 + 1 de daño a 2 enemigos
 * - 0 de daño si el jugador elige no atacar (`opciones.saltarAtaque = true`)
 * - 2 al castillo si no hay objetivos ni defensas operativas y no se omitió el ataque.
 */
export function usarHada(
  estado: EstadoPartida,
  jugador: EstadoJugador,
  indiceMano: number,
  uidsObjetivos: string[],
  carril?: Carril,
  uidGuardianCobertor?: string,
  bonos?: { atq?: number; def?: number },
  opciones?: { saltarAtaque?: boolean }
): boolean {
  const id = jugador.mano[indiceMano];
  if (!id || !puedeUsarHada(estado, jugador, id, carril)) return false;

  const def = CARTAS[id];
  const carrilFinal = carril !== undefined ? carril : carrilConCupo(jugador, id);
  if (carrilFinal === null) return false;
  const rival = rivalDe(estado, jugador);
  const aptos = objetivosRivalesHada(rival);
  const unicos = [...new Set(uidsObjetivos)].filter((uid) => aptos.some((a) => a.uid === uid));

  // Descuenta horas, saca de mano y coloca el hada EN EL CAMPO como unidad voladora
  jugador.horas -= def.coste;
  jugador.mano.splice(indiceMano, 1);
  const hadaEnCampo = crearUnidad(estado, jugador, id, { carril: carrilFinal });
  jugador.soldados.push(hadaEnCampo);
  aplicarBonosPreDespliegue(estado, jugador, hadaEnCampo, true, bonos);
  if (uidGuardianCobertor) {
    cubrirUnidadAliada(estado, jugador, uidGuardianCobertor, hadaEnCampo.uid);
  }
  const nombreHada = hadaEnCampo.nombrePropio ?? def.nombre;

  if (opciones?.saltarAtaque) {
    registrar(
      estado,
      `${jugador.nombre} despliega a ${nombreHada} en el carril aéreo ${nombreCarril(hadaEnCampo.carril)}.`
    );
    emitirVisual(estado, {
      tipo: 'invocar',
      titulo: `${nombreHada} en ${nombreCarril(hadaEnCampo.carril)}`,
      etiquetaValor: 'Voladora',
      cartaOrigen: id,
      esPositivo: true,
      esRival: jugador.indice === 1,
    });
    return true;
  }

  if (unicos.length === 0) {
    if (rival.defensas.every((d) => d.pv <= 0)) {
      const dmg = REGLAS.danioHadaCampo;
      rival.pv = Math.max(0, rival.pv - dmg);
      registrar(
        estado,
        `${jugador.nombre} invoca a ${nombreHada} al campo e inflige ${dmg} de daño al castillo rival.`
      );
      if (rival.pv <= 0) {
        estado.subfase = 'FIN';
        estado.ganador = jugador.indice;
        registrar(estado, `${jugador.nombre} destruye el castillo rival.`);
      }
    } else {
      registrar(estado, `${jugador.nombre} invoca a ${nombreHada} al campo.`);
    }
    emitirVisual(estado, {
      tipo: 'interaccion',
      titulo: `${nombreHada} al campo`,
      etiquetaValor: 'Hada',
      cartaOrigen: id,
      esPositivo: true,
      esRival: jugador.indice === 1,
    });
    return true;
  }

  const elegidos = unicos.slice(0, 2);
  const danioPorObjetivo = elegidos.length === 2 ? REGLAS.danioHadaDividido : REGLAS.danioHadaCampo;
  const nombresGolpeados: string[] = [];
  let huboMuerte = false;

  for (const uidObj of elegidos) {
    const objetivo =
      rival.soldados.find((s) => s.uid === uidObj) ??
      rival.defensas.find((d) => d.uid === uidObj && d.pv > 0);
    if (!objetivo) continue;
    const natRival = NATURALEZA_LIDER[rival.lider];
    nombresGolpeados.push(objetivo.nombrePropio ?? nombreCarta(objetivo.id, natRival));
    herirUnidad(estado, rival, objetivo, danioPorObjetivo);
    if (objetivo.pv <= 0) {
      huboMuerte = true;
    }
  }

  if (elegidos.length > 0) {
    estado.contadorUid += 1;
    estado.ataqueDirecto = {
      uid: estado.contadorUid,
      atacanteId: id,
      atacanteUid: hadaEnCampo.uid,
      defensorIndice: rival.indice,
      objetivoUid: elegidos[0],
      objetivoSecundarioUid: elegidos[1] ?? undefined,
      esRival: jugador.indice === 1,
      danio: danioPorObjetivo,
      danioSecundario: elegidos[1] ? danioPorObjetivo : undefined,
      esMuerte: huboMuerte,
      esProyectil: true,
    };
  }

  registrar(
    estado,
    `${jugador.nombre} invoca a ${nombreHada} al campo: inflige ${danioPorObjetivo} de daño a ${nombresGolpeados.join(' y ')}.`
  );
  emitirVisual(estado, {
    tipo: 'interaccion',
    titulo: `${nombreHada} ataca`,
    etiquetaValor: elegidos.length === 2 ? '1 + 1' : '-2 PV',
    cartaOrigen: id,
    esPositivo: false,
    esRival: jugador.indice === 1,
  });
  return true;
}

/** Usa el Ariete: 3 daño a defensa operativa (sin destruirla) o destruye una inutilizada (0 PV). */
export function puedeUsarAriete(estado: EstadoPartida, jugador: EstadoJugador): boolean {
  const rival = rivalDe(estado, jugador);
  return (
    estado.subfase === 'JUGANDO' &&
    jugador.horas >= CARTAS.ariete.coste &&
    rival.defensas.length > 0
  );
}

export function usarAriete(
  estado: EstadoPartida,
  jugador: EstadoJugador,
  indiceMano: number,
  uidDefensa?: string
): boolean {
  const rival = rivalDe(estado, jugador);
  if (jugador.mano[indiceMano] !== 'ariete' || !puedeUsarAriete(estado, jugador)) return false;

  const idxDefensa = uidDefensa
    ? rival.defensas.findIndex((d) => d.uid === uidDefensa)
    : (() => {
        const idxInutil = rival.defensas.findIndex((d) => d.pv <= 0);
        return idxInutil >= 0 ? idxInutil : rival.defensas.findIndex((d) => d.pv > 0);
      })();
  if (idxDefensa < 0) return false;

  const objetivo = rival.defensas[idxDefensa];
  jugador.horas -= CARTAS.ariete.coste;
  jugador.descarte.push(jugador.mano.splice(indiceMano, 1)[0]);

  if (objetivo.pv <= 0) {
    const [destruida] = rival.defensas.splice(idxDefensa, 1);
    rival.descarte.push(destruida.id);
    registrar(estado, `${jugador.nombre}: el Ariete destruye ${CARTAS[destruida.id].nombre}.`);
    emitirVisual(estado, {
      tipo: 'interaccion',
      titulo: 'Defensa destruida',
      etiquetaValor: 'KO',
      cartaOrigen: 'ariete',
      cartaDestino: destruida.id,
      esPositivo: false,
      esRival: jugador.indice === 1,
    });
  } else {
    const antes = objetivo.pv;
    objetivo.pv = Math.max(0, objetivo.pv - REGLAS.danioArieteOperativa);
    const danioReal = antes - objetivo.pv;
    objetivo.animacion = 'golpe';
    emitirCambio(
      estado,
      objetivo,
      objetivo.pv <= 0 ? `-${danioReal} Inútil` : `-${danioReal} PV`,
      'danio'
    );
    registrar(
      estado,
      `${jugador.nombre}: el Ariete inflige ${danioReal} de daño a ${CARTAS[objetivo.id].nombre}${
        objetivo.pv <= 0 ? ' (queda inutilizada).' : '.'
      }`
    );
    emitirVisual(estado, {
      tipo: 'interaccion',
      titulo: objetivo.pv <= 0 ? 'Inutilizada' : 'Impacto de Ariete',
      etiquetaValor: `-${danioReal} PV`,
      cartaOrigen: 'ariete',
      cartaDestino: objetivo.id,
      esPositivo: false,
      esRival: jugador.indice === 1,
    });
  }
  return true;
}

/** Indica si se puede jugar cualquiera de las cartas especiales nuevas. */
export function puedeUsarEspecial(
  estado: EstadoPartida,
  jugador: EstadoJugador,
  id: IdCarta
): boolean {
  if (estado.subfase !== 'JUGANDO') return false;
  const def = CARTAS[id];
  if (def.coste > jugador.horas) return false;
  const rival = rivalDe(estado, jugador);
  switch (id) {
    case 'ariete':
      return rival.defensas.length > 0;
    case 'intercambio':
      return jugador.mazo.length > 0 && jugador.mano.length >= 2;
    case 'despojo':
      return rival.mano.length > 0;
    case 'sopor':
      return rival.soldados.some((s) => s.turnosDormido === 0);
    case 'trascender_carta':
      return jugador.soldados.some((s) => !s.trasciende);
    default:
      return false;
  }
}

/** Trueque Astral (1h): devuelve otra carta de la mano al mazo y roba la elegida del mazo. */
export function usarIntercambio(
  estado: EstadoPartida,
  jugador: EstadoJugador,
  indiceManoEspecial: number,
  indiceManoDevolver: number,
  idDesdeMazo: IdCarta
): boolean {
  if (
    jugador.mano[indiceManoEspecial] !== 'intercambio' ||
    indiceManoDevolver === indiceManoEspecial ||
    !puedeUsarEspecial(estado, jugador, 'intercambio')
  ) {
    return false;
  }
  const idDevolver = jugador.mano[indiceManoDevolver];
  const idxMazo = jugador.mazo.indexOf(idDesdeMazo);
  if (!idDevolver || idxMazo < 0) return false;

  jugador.horas -= CARTAS.intercambio.coste;
  // Quitar primero el índice más alto para no desplazar el otro
  const alto = Math.max(indiceManoEspecial, indiceManoDevolver);
  const bajo = Math.min(indiceManoEspecial, indiceManoDevolver);
  jugador.mano.splice(alto, 1);
  jugador.mano.splice(bajo, 1);
  jugador.descarte.push('intercambio');

  jugador.mazo.splice(idxMazo, 1);
  jugador.mazo.push(idDevolver);
  // Mezcla simple del mazo (Fisher-Yates)
  for (let i = jugador.mazo.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [jugador.mazo[i], jugador.mazo[j]] = [jugador.mazo[j], jugador.mazo[i]];
  }
  jugador.mano.push(idDesdeMazo);

  const nat = NATURALEZA_LIDER[jugador.lider];
  registrar(
    estado,
    `${jugador.nombre}: Trueque Astral cambia ${nombreCarta(idDevolver, nat)} por ${nombreCarta(idDesdeMazo, nat)}.`
  );
  emitirVisual(estado, {
    tipo: 'interaccion',
    titulo: 'Trueque Astral',
    etiquetaValor: '⇄ Mazo',
    cartaOrigen: 'intercambio',
    cartaDestino: idDesdeMazo,
    esPositivo: true,
    esRival: jugador.indice === 1,
  });
  return true;
}

/** Eclipse Mental (2h): descarta la carta con mayor ataque de la mano del rival (empate: mayor coste). */
export function usarDespojo(
  estado: EstadoPartida,
  jugador: EstadoJugador,
  indiceMano: number
): boolean {
  if (jugador.mano[indiceMano] !== 'despojo' || !puedeUsarEspecial(estado, jugador, 'despojo')) {
    return false;
  }
  const rival = rivalDe(estado, jugador);
  if (rival.mano.length === 0) return false;

  let mejorIdx = 0;
  let mejorAtq = -1;
  let mejorCoste = -1;
  rival.mano.forEach((cid, i) => {
    const c = CARTAS[cid];
    const atq = c.ataque ?? -1;
    if (atq > mejorAtq || (atq === mejorAtq && c.coste > mejorCoste)) {
      mejorAtq = atq;
      mejorCoste = c.coste;
      mejorIdx = i;
    }
  });

  jugador.horas -= CARTAS.despojo.coste;
  jugador.descarte.push(jugador.mano.splice(indiceMano, 1)[0]);
  const [descartada] = rival.mano.splice(mejorIdx, 1);
  if (CARTAS[descartada].tipo !== 'tributo') {
    rival.descarte.push(descartada);
  }

  const natRival = NATURALEZA_LIDER[rival.lider];
  registrar(
    estado,
    `${jugador.nombre}: Eclipse Mental descarta ${nombreCarta(descartada, natRival)} de la mano de ${rival.nombre}.`
  );
  emitirVisual(estado, {
    tipo: 'interaccion',
    titulo: 'Eclipse Mental',
    etiquetaValor: `-${nombreCarta(descartada, natRival)}`,
    cartaOrigen: 'despojo',
    cartaDestino: descartada,
    esPositivo: false,
    esRival: jugador.indice === 1,
  });
  return true;
}

/** Canto de Sopor (2h): duerme a una unidad enemiga durante 2 rondas. */
export function usarSopor(
  estado: EstadoPartida,
  jugador: EstadoJugador,
  indiceMano: number,
  uidRival: string
): boolean {
  if (jugador.mano[indiceMano] !== 'sopor' || !puedeUsarEspecial(estado, jugador, 'sopor')) {
    return false;
  }
  const rival = rivalDe(estado, jugador);
  const objetivo = rival.soldados.find((s) => s.uid === uidRival && s.turnosDormido === 0);
  if (!objetivo) return false;

  jugador.horas -= CARTAS.sopor.coste;
  jugador.descarte.push(jugador.mano.splice(indiceMano, 1)[0]);
  objetivo.turnosDormido = 2;
  objetivo.animacion = 'golpe';
  emitirCambio(estado, objetivo, 'Duerme 2T', 'cubre');

  const natRival = NATURALEZA_LIDER[rival.lider];
  registrar(
    estado,
    `${jugador.nombre}: Canto de Sopor duerme a ${objetivo.nombrePropio ?? nombreCarta(objetivo.id, natRival)} (2 rondas).`
  );
  emitirVisual(estado, {
    tipo: 'interaccion',
    titulo: 'Canto de Sopor',
    etiquetaValor: 'Zzz · 2R',
    cartaOrigen: 'sopor',
    cartaDestino: objetivo.id,
    esPositivo: false,
    esRival: jugador.indice === 1,
  });
  return true;
}

/** Sello de Trascender (2h): marca a un soldado aliado para que sobreviva el próximo cambio de fase. */
export function usarTrascenderCarta(
  estado: EstadoPartida,
  jugador: EstadoJugador,
  indiceMano: number,
  uidAliado: string
): boolean {
  if (
    jugador.mano[indiceMano] !== 'trascender_carta' ||
    !puedeUsarEspecial(estado, jugador, 'trascender_carta')
  ) {
    return false;
  }
  const aliado = jugador.soldados.find((s) => s.uid === uidAliado && !s.trasciende);
  if (!aliado) return false;

  jugador.horas -= CARTAS.trascender_carta.coste;
  jugador.descarte.push(jugador.mano.splice(indiceMano, 1)[0]);
  aliado.trasciende = true;
  aliado.animacion = 'buff';
  emitirCambio(estado, aliado, 'Trasciende', 'escudo');

  const nat = NATURALEZA_LIDER[jugador.lider];
  registrar(
    estado,
    `${jugador.nombre}: Sello de Trascender consagra a ${aliado.nombrePropio ?? nombreCarta(aliado.id, nat)}.`
  );
  emitirVisual(estado, {
    tipo: 'interaccion',
    titulo: 'Sello de Trascender',
    etiquetaValor: '✦ Trasciende',
    cartaOrigen: 'trascender_carta',
    cartaDestino: aliado.id,
    esPositivo: true,
    esRival: jugador.indice === 1,
  });
  return true;
}

/** Lista los IDs únicos de soldados que están en el descarte. */
export function soldadosEnDescarte(jugador: EstadoJugador): IdCarta[] {
  return [...new Set(jugador.descarte.filter((id) => CARTAS[id].tipo === 'soldado'))];
}

/** Revive una carta específica del descarte con PV completos o la mitad. */
function revivirSoldado(
  estado: EstadoPartida,
  jugador: EstadoJugador,
  id: IdCarta,
  mitadVida: boolean
): boolean {
  const carrilLibre = carrilConCupo(jugador, id);
  if (carrilLibre === null) return false;
  const idx = jugador.descarte.indexOf(id);
  if (idx < 0 || CARTAS[id].tipo !== 'soldado') return false;

  jugador.descarte.splice(idx, 1);
  const basePv = CARTAS[id].pv ?? 1;
  const bonoLeo = jugador.talismanActivo === 'Leo' ? REGLAS.bonoLeoPvSoldado : 0;
  const pvFinal = mitadVida ? Math.ceil(basePv / 2) : basePv + bonoLeo;

  jugador.soldados.push(crearUnidad(estado, jugador, id, { pv: pvFinal, carril: carrilLibre }));
  return true;
}

/** Lista las joyas cuya habilidad puede recuperarse una vez por partida. */
export function joyasRecuperables(estado: EstadoPartida, jugador: EstadoJugador): ClaveJoya[] {
  const sufijo = `-${tipoJoyaActual(estado)}` as const;
  return jugador.talismanesGastados
    .filter((t) => t !== jugador.talismanActivo || Boolean(jugador.joyasRotas[`${t}${sufijo}`]))
    .map((t) => `${t}${sufijo}` as ClaveJoya)
    .filter((clave) => !jugador.joyasRecuperadas[clave] && !jugador.habilidadPrestada);
}

/** Repara una joya activa rota o presta una habilidad gastada de otro talismán. */
function recuperarJoya(estado: EstadoPartida, jugador: EstadoJugador, clave: ClaveJoya): void {
  jugador.joyasRecuperadas[clave] = true;
  if (jugador.talismanActivo && clave === claveJoyaDe(estado, jugador.talismanActivo)) {
    delete jugador.joyasRotas[clave];
    registrar(estado, `${jugador.nombre} repara la joya de ${clave.replace('-', ' ')}.`);
  } else {
    jugador.habilidadPrestada = clave;
    registrar(
      estado,
      `${jugador.nombre} recupera la habilidad de ${clave.replace('-', ' ')} para un uso.`
    );
  }
}

/** Calcula los objetivos válidos de una habilidad de joya concreta. */
export function objetivosDeHabilidadJoya(
  estado: EstadoPartida,
  jugador: EstadoJugador,
  clave: ClaveJoya
): { unidadesAliadas: UnidadEnMesa[]; unidadesRivales: UnidadEnMesa[]; descarte: IdCarta[]; instantaneo: boolean } {
  const rival = rivalDe(estado, jugador);
  const vacio = { unidadesAliadas: [], unidadesRivales: [], descarte: [], instantaneo: false };

  switch (clave) {
    case 'Aries-solar':
      return {
        ...vacio,
        unidadesAliadas: jugador.soldados.filter((s) => s.atacoEstaRonda && s.turnosDormido === 0),
      };
    case 'Aries-lunar':
      return { ...vacio, unidadesRivales: [...rival.soldados] };
    case 'Tauro-solar':
      return {
        ...vacio,
        unidadesAliadas: jugador.defensas.filter((d) => d.pv < pvMaxEfectivos(jugador, d)),
      };
    case 'Tauro-lunar':
      return {
        ...vacio,
        unidadesAliadas: jugador.defensas.filter((d) => d.pv > 0 && !d.inmune),
      };
    case 'Cáncer-solar':
      return {
        ...vacio,
        unidadesAliadas: jugador.soldados.filter((s) => s.pv < pvMaxEfectivos(jugador, s)),
      };
    case 'Cáncer-lunar':
      return {
        ...vacio,
        descarte: jugador.soldados.length < REGLAS.maxSoldados ? soldadosEnDescarte(jugador) : [],
      };
    case 'Leo-solar':
      return {
        ...vacio,
        instantaneo: jugador.soldados.some((s) => !s.atacoEstaRonda && s.turnosDormido === 0),
      };
    case 'Leo-lunar':
      return {
        ...vacio,
        unidadesRivales: rival.soldados.filter((s) => s.turnosDormido === 0),
      };
  }
}

/** Ejecuta el efecto de una habilidad de joya sobre su objetivo. */
function ejecutarEfectoJoya(
  estado: EstadoPartida,
  jugador: EstadoJugador,
  clave: ClaveJoya,
  objetivo: { uid?: string; idCarta?: IdCarta }
): boolean {
  const rival = rivalDe(estado, jugador);

  switch (clave) {
    case 'Aries-solar': {
      const s = jugador.soldados.find((u) => u.uid === objetivo.uid && u.atacoEstaRonda);
      if (!s) return false;
      s.atacoEstaRonda = false;
      registrar(estado, `${jugador.nombre}: Aries solar permite atacar otra vez a ${CARTAS[s.id].nombre}.`);
      return true;
    }
    case 'Aries-lunar': {
      const r = rival.soldados.find((u) => u.uid === objetivo.uid);
      if (!r) return false;
      registrar(estado, `${jugador.nombre}: Aries lunar golpea a ${CARTAS[r.id].nombre} (${REGLAS.danioAriesLunar}).`);
      herirUnidad(estado, rival, r, REGLAS.danioAriesLunar);
      return true;
    }
    case 'Tauro-solar': {
      const d = jugador.defensas.find((u) => u.uid === objetivo.uid);
      if (!d) return false;
      const antes = d.pv;
      d.pv = pvMaxEfectivos(jugador, d);
      d.animacion = 'buff';
      emitirCambio(estado, d, `+${Math.max(1, d.pv - antes)} PV`, 'cura');
      registrar(estado, `${jugador.nombre}: Tauro solar repara ${CARTAS[d.id].nombre}.`);
      return true;
    }
    case 'Tauro-lunar': {
      const d = jugador.defensas.find((u) => u.uid === objetivo.uid && u.pv > 0);
      if (!d) return false;
      d.inmune = true;
      d.animacion = 'buff';
      emitirCambio(estado, d, 'Inmune', 'escudo');
      registrar(estado, `${jugador.nombre}: Tauro lunar protege ${CARTAS[d.id].nombre}.`);
      return true;
    }
    case 'Cáncer-solar': {
      const s = jugador.soldados.find((u) => u.uid === objetivo.uid);
      if (!s) return false;
      const antes = s.pv;
      s.pv = Math.min(pvMaxEfectivos(jugador, s), s.pv + REGLAS.curaCancerSolar);
      s.animacion = 'buff';
      emitirCambio(estado, s, `+${Math.max(1, s.pv - antes)} PV`, 'cura');
      registrar(estado, `${jugador.nombre}: Cáncer solar cura ${REGLAS.curaCancerSolar} PV a ${CARTAS[s.id].nombre}.`);
      return true;
    }
    case 'Cáncer-lunar': {
      if (!objetivo.idCarta) return false;
      const ok = revivirSoldado(estado, jugador, objetivo.idCarta, true);
      if (ok) registrar(estado, `${jugador.nombre}: Cáncer lunar revive a ${CARTAS[objetivo.idCarta].nombre}.`);
      return ok;
    }
    case 'Leo-solar': {
      for (const s of jugador.soldados) {
        s.bonusAtaque += 1;
        s.animacion = 'buff';
        emitirCambio(estado, s, '+1 ATQ', 'atq');
      }
      registrar(estado, `${jugador.nombre}: Leo solar otorga +1 de ataque a todos sus soldados.`);
      return true;
    }
    case 'Leo-lunar': {
      const r = rival.soldados.find((u) => u.uid === objetivo.uid && u.turnosDormido === 0);
      if (!r) return false;
      r.turnosDormido = REGLAS.turnosDormidoLeoLunar;
      registrar(estado, `${jugador.nombre}: Leo lunar duerme a ${CARTAS[r.id].nombre}.`);
      return true;
    }
  }
}

/** Usa la joya activa del talismán (cuesta 1 hora y la rompe). */
export function usarJoyaActiva(
  estado: EstadoPartida,
  jugador: EstadoJugador,
  objetivo: { uid?: string; idCarta?: IdCarta }
): boolean {
  if (
    estado.subfase !== 'JUGANDO' ||
    !jugador.talismanActivo ||
    jugador.horas < REGLAS.costeHabilidad
  ) {
    return false;
  }
  const clave = claveJoyaDe(estado, jugador.talismanActivo);
  if (jugador.joyasRotas[clave]) return false;

  if (!ejecutarEfectoJoya(estado, jugador, clave, objetivo)) return false;
  jugador.horas -= REGLAS.costeHabilidad;
  jugador.joyasRotas[clave] = true;
  return true;
}

/** Usa una habilidad de joya recuperada previamente por el Enano o Taller. */
export function usarHabilidadPrestada(
  estado: EstadoPartida,
  jugador: EstadoJugador,
  objetivo: { uid?: string; idCarta?: IdCarta }
): boolean {
  if (
    estado.subfase !== 'JUGANDO' ||
    !jugador.habilidadPrestada ||
    jugador.horas < REGLAS.costeHabilidad
  ) {
    return false;
  }
  const clave = jugador.habilidadPrestada;
  if (!ejecutarEfectoJoya(estado, jugador, clave, objetivo)) return false;
  jugador.horas -= REGLAS.costeHabilidad;
  jugador.habilidadPrestada = null;
  return true;
}

/** Encuentra a Orin despierto en la mesa del jugador. */
export function obtenerOrinDisponible(
  jugador: EstadoJugador,
  uidPreferido?: string
): UnidadEnMesa | null {
  if (uidPreferido) {
    const u = jugador.soldados.find(
      (s) => s.uid === uidPreferido && s.id === 'orin' && s.turnosDormido === 0
    );
    if (u) return u;
  }
  return jugador.soldados.find((s) => s.id === 'orin' && s.turnosDormido === 0) ?? null;
}

/** Usa el Martillo de Orin (1 hora): repara defensa o recupera joya; Orin duerme. */
export function usarMartilloOrin(
  estado: EstadoPartida,
  jugador: EstadoJugador,
  uidOrin: string,
  objetivo: { uidDefensa?: string; claveJoya?: ClaveJoya }
): boolean {
  if (estado.subfase !== 'JUGANDO' || jugador.horas < REGLAS.costeHabilidad) return false;
  const orin = obtenerOrinDisponible(jugador, uidOrin);
  if (!orin) return false;

  if (objetivo.claveJoya) {
    if (!joyasRecuperables(estado, jugador).includes(objetivo.claveJoya)) return false;
    jugador.horas -= REGLAS.costeHabilidad;
    orin.turnosDormido = REGLAS.turnosDormidoMartillo;
    recuperarJoya(estado, jugador, objetivo.claveJoya);
    return true;
  }

  if (objetivo.uidDefensa) {
    const def = jugador.defensas.find((d) => d.uid === objetivo.uidDefensa && d.pv <= 0);
    if (!def) return false;
    jugador.horas -= REGLAS.costeHabilidad;
    orin.turnosDormido = REGLAS.turnosDormidoMartillo;
    def.pv = Math.ceil(pvMaxEfectivos(jugador, def) / 2);
    def.animacion = 'buff';
    emitirCambio(estado, def, `+${def.pv} PV`, 'cura');
    registrar(
      estado,
      `${jugador.nombre}: el Martillo de ${nombreCarta('orin', NATURALEZA_LIDER[jugador.lider])} repara ${CARTAS[def.id].nombre}.`
    );
    return true;
  }

  return false;
}

/** Encuentra a la Resucitadora despierta en la mesa. */
export function obtenerResucitadoraDisponible(
  jugador: EstadoJugador,
  uidPreferido?: string
): UnidadEnMesa | null {
  if (uidPreferido) {
    const u = jugador.soldados.find(
      (s) => s.uid === uidPreferido && s.id === 'resucitadora' && s.turnosDormido === 0
    );
    if (u) return u;
  }
  return jugador.soldados.find((s) => s.id === 'resucitadora' && s.turnosDormido === 0) ?? null;
}

/**
 * Usa la habilidad de la Resucitadora (1 hora):
 * - 1 soldado con PV completos, OR
 * - 2 soldados con la mitad de PV.
 * Después queda dormida.
 */
export function usarHabilidadResucitadora(
  estado: EstadoPartida,
  jugador: EstadoJugador,
  uidResucitadora: string,
  idsElegidos: IdCarta[]
): boolean {
  if (estado.subfase !== 'JUGANDO' || jugador.horas < REGLAS.costeHabilidad) return false;
  const resucitadora = obtenerResucitadoraDisponible(jugador, uidResucitadora);
  if (!resucitadora) return false;

  const espacio = REGLAS.maxSoldados - jugador.soldados.length;
  if (idsElegidos.length === 0 || idsElegidos.length > 2 || idsElegidos.length > espacio) {
    return false;
  }

  // Valida que existan todas las copias pedidas en el descarte.
  const descarteCopia = [...jugador.descarte];
  for (const id of idsElegidos) {
    const idx = descarteCopia.indexOf(id);
    if (idx < 0 || CARTAS[id].tipo !== 'soldado') return false;
    descarteCopia.splice(idx, 1);
  }

  const mitadVida = idsElegidos.length === 2;
  for (const id of idsElegidos) {
    revivirSoldado(estado, jugador, id, mitadVida);
  }

  jugador.horas -= REGLAS.costeHabilidad;
  resucitadora.turnosDormido = REGLAS.turnosDormidoResucitadora;
  registrar(
    estado,
    `${jugador.nombre}: Resucitadora revive a ${idsElegidos
      .map((id) => CARTAS[id].nombre)
      .join(' y ')} (${mitadVida ? 'media vida' : 'PV completos'}).`
  );
  return true;
}

/** Indica si un hada estándar (Mia, Lua, Midna, Nina) en el campo puede usar Curar +2 PV (1h). */
export function puedeCurarConHada(
  estado: EstadoPartida,
  jugador: EstadoJugador,
  uidHada: string
): boolean {
  if (estado.subfase !== 'JUGANDO' || jugador.horas < REGLAS.costeHabilidad) return false;
  const hada = jugador.soldados.find(
    (s) =>
      s.uid === uidHada &&
      (s.id === 'helia' || s.id === 'brisol' || s.id === 'nyra' || s.id === 'lunet')
  );
  if (!hada || hada.turnosDormido > 0 || hada.atacoEstaRonda) return false;
  return jugador.soldados.some((s) => s.pv < pvMaxEfectivos(jugador, s));
}

/** Habilidad de las hadas voladoras en el campo (1h): cura +2 PV a un aliado. */
export function usarCurarHada(
  estado: EstadoPartida,
  jugador: EstadoJugador,
  uidHada: string,
  uidAliado: string
): boolean {
  if (!puedeCurarConHada(estado, jugador, uidHada)) return false;
  const hada = jugador.soldados.find((s) => s.uid === uidHada);
  const aliado = jugador.soldados.find((s) => s.uid === uidAliado);
  if (!hada || !aliado) return false;

  const maxPv = pvMaxEfectivos(jugador, aliado);
  if (aliado.pv >= maxPv) return false;

  const antes = aliado.pv;
  aliado.pv = Math.min(maxPv, aliado.pv + REGLAS.curaHadaCampo);
  const curado = aliado.pv - antes;

  jugador.horas -= REGLAS.costeHabilidad;
  hada.atacoEstaRonda = true;
  hada.animacion = 'buff';
  aliado.animacion = 'buff';

  const nat = NATURALEZA_LIDER[jugador.lider];
  const nomHada = hada.nombrePropio ?? nombreCarta(hada.id, nat);
  const nomAliado = aliado.nombrePropio ?? nombreCarta(aliado.id, nat);

  emitirCambio(estado, aliado, `+${curado} PV`, 'cura');
  emitirVisual(estado, {
    tipo: 'habilidad',
    titulo: `${nomHada} cura a ${nomAliado}`,
    etiquetaValor: `+${curado} PV`,
    cartaOrigen: hada.id,
    cartaDestino: aliado.id,
    esPositivo: true,
    esRival: jugador.indice === 1,
  });
  registrar(estado, `${jugador.nombre}: ${nomHada} cura +${curado} PV a ${nomAliado}.`);
  return true;
}

/** Indica si el hada Aurelia / Selena (resucitadora) puede usar su habilidad de sopor (dormir enemigo o dormir+curar aliado). */
export function puedeUsarHadaSopor(
  estado: EstadoPartida,
  jugador: EstadoJugador,
  uidHada: string
): boolean {
  if (estado.subfase !== 'JUGANDO' || jugador.horas < REGLAS.costeHabilidad) return false;
  const hada = obtenerResucitadoraDisponible(jugador, uidHada);
  if (!hada || hada.atacoEstaRonda) return false;
  const rival = rivalDe(estado, jugador);
  const hayEnemigo = rival.soldados.some((s) => s.turnosDormido === 0);
  const hayAliado = jugador.soldados.some(
    (s) => s.uid !== hada.uid && s.turnosDormido === 0 && s.pv < pvMaxEfectivos(jugador, s)
  );
  return hayEnemigo || hayAliado || jugador.soldados.some((s) => s.uid !== hada.uid && s.turnosDormido === 0);
}

/**
 * Habilidad del hada Aurelia / Selena (1h):
 * - 'dormir_enemigo': duerme 1 enemigo por 2 rondas.
 * - 'dormir_aliado': duerme 1 aliado por 1 ronda y le recupera +3 PV.
 */
export function usarHadaSopor(
  estado: EstadoPartida,
  jugador: EstadoJugador,
  uidHada: string,
  uidObjetivo: string,
  opcion: 'dormir_enemigo' | 'dormir_aliado'
): boolean {
  if (estado.subfase !== 'JUGANDO' || jugador.horas < REGLAS.costeHabilidad) return false;
  const hada = obtenerResucitadoraDisponible(jugador, uidHada);
  if (!hada || hada.atacoEstaRonda) return false;

  const nat = NATURALEZA_LIDER[jugador.lider];
  const nomHada = hada.nombrePropio ?? nombreCarta('resucitadora', nat);

  if (opcion === 'dormir_enemigo') {
    const rival = rivalDe(estado, jugador);
    const enemigo = rival.soldados.find((s) => s.uid === uidObjetivo && s.turnosDormido === 0);
    if (!enemigo) return false;
    jugador.horas -= REGLAS.costeHabilidad;
    hada.atacoEstaRonda = true;
    hada.turnosDormido = REGLAS.turnosDormidoResucitadora;
    enemigo.turnosDormido = REGLAS.turnosDormidoResucitadoraEnemigo;
    enemigo.animacion = 'golpe';

    const nomE = enemigo.nombrePropio ?? nombreCarta(enemigo.id, NATURALEZA_LIDER[rival.lider]);
    emitirCambio(estado, enemigo, `Zzz ${REGLAS.turnosDormidoResucitadoraEnemigo}R`, 'cubre');
    emitirVisual(estado, {
      tipo: 'habilidad',
      titulo: `${nomHada} duerme a ${nomE}`,
      etiquetaValor: `Zzz · ${REGLAS.turnosDormidoResucitadoraEnemigo}R`,
      cartaOrigen: 'resucitadora',
      cartaDestino: enemigo.id,
      esPositivo: false,
      esRival: jugador.indice === 1,
    });
    registrar(estado, `${jugador.nombre}: ${nomHada} duerme a ${nomE} durante ${REGLAS.turnosDormidoResucitadoraEnemigo} rondas.`);
    return true;
  }

  const aliado = jugador.soldados.find((s) => s.uid === uidObjetivo && s.turnosDormido === 0);
  if (!aliado) return false;
  const antes = aliado.pv;
  const maxPv = pvMaxEfectivos(jugador, aliado);
  aliado.pv = Math.min(maxPv, aliado.pv + REGLAS.curaResucitadoraSueno);
  const curado = aliado.pv - antes;

  jugador.horas -= REGLAS.costeHabilidad;
  hada.atacoEstaRonda = true;
  if (aliado.uid !== hada.uid) {
    hada.turnosDormido = REGLAS.turnosDormidoResucitadora;
  }
  aliado.turnosDormido = REGLAS.turnosDormidoResucitadoraAliado;
  aliado.animacion = 'buff';

  const nomA = aliado.nombrePropio ?? nombreCarta(aliado.id, nat);
  emitirCambio(estado, aliado, `+${curado} PV · Zzz`, 'cura');
  emitirVisual(estado, {
    tipo: 'habilidad',
    titulo: `${nomHada} arrulla a ${nomA}`,
    etiquetaValor: `+${curado} PV · Zzz`,
    cartaOrigen: 'resucitadora',
    cartaDestino: aliado.id,
    esPositivo: true,
    esRival: jugador.indice === 1,
  });
  registrar(estado, `${jugador.nombre}: ${nomHada} duerme a ${nomA} (1R) y le recupera +${curado} PV.`);
  return true;
}

/** Edificio asociado a cada acción del pueblo. */
export function edificioDeAccion(accion: AccionPueblo): NombreEdificio {
  switch (accion) {
    case 'reparar':
      return 'Taller del Enano';
    case 'reclutar':
    case 'entregar_torre':
      return 'Campo de entrenamiento';
    default:
      return 'Catedral';
  }
}

/** Indica si un edificio puede ejecutar una acción concreta ahora mismo. */
export function puedeUsarEdificio(
  estado: EstadoPartida,
  jugador: EstadoJugador,
  accion: AccionPueblo
): boolean {
  const ed = edificioDeAccion(accion);
  if (
    estado.subfase !== 'JUGANDO' ||
    !jugador.residentesActivos.includes(ed) ||
    jugador.edificiosUsados[ed] ||
    jugador.horas < REGLAS.costePueblo
  ) {
    return false;
  }

  switch (accion) {
    case 'curar':
      return jugador.soldados.some((s) => s.pv < pvMaxEfectivos(jugador, s));
    case 'revivir':
      return soldadosEnDescarte(jugador).some((id) => carrilConCupo(jugador, id) !== null);
    case 'trascender':
      return jugador.soldados.some((s) => !s.trasciende);
    case 'reparar':
      return (
        jugador.defensas.some((d) => d.pv <= 0) || joyasRecuperables(estado, jugador).length > 0
      );
    case 'reclutar':
      return jugador.mazo.some((id) => CARTAS[id].tipo === 'soldado');
    case 'entregar_torre':
      return true;
  }
}

/** Ejecuta una acción de edificio del pueblo (cuesta 2 horas, 1 vez por fase). */
export function usarEdificioPueblo(
  estado: EstadoPartida,
  jugador: EstadoJugador,
  accion: AccionPueblo,
  objetivo: { uidUnidad?: string; idCarta?: IdCarta; claveJoya?: ClaveJoya }
): boolean {
  if (!puedeUsarEdificio(estado, jugador, accion)) return false;
  const ed = edificioDeAccion(accion);

  switch (accion) {
    case 'curar': {
      const s = jugador.soldados.find((u) => u.uid === objetivo.uidUnidad);
      if (!s || s.pv >= pvMaxEfectivos(jugador, s)) return false;
      const antes = s.pv;
      s.pv = pvMaxEfectivos(jugador, s);
      s.animacion = 'buff';
      emitirCambio(estado, s, `+${s.pv - antes} PV`, 'cura');
      registrar(estado, `${jugador.nombre}: Catedral cura por completo a ${CARTAS[s.id].nombre}.`);
      break;
    }
    case 'revivir': {
      if (!objetivo.idCarta || !revivirSoldado(estado, jugador, objetivo.idCarta, true)) return false;
      registrar(
        estado,
        `${jugador.nombre}: Catedral revive a ${CARTAS[objetivo.idCarta].nombre} con media vida.`
      );
      break;
    }
    case 'trascender': {
      const s = jugador.soldados.find((u) => u.uid === objetivo.uidUnidad && !u.trasciende);
      if (!s) return false;
      s.trasciende = true;
      s.animacion = 'buff';
      emitirCambio(estado, s, 'Trasciende', 'escudo');
      registrar(
        estado,
        `${jugador.nombre}: Catedral prepara a ${CARTAS[s.id].nombre} para Trascender.`
      );
      break;
    }
    case 'reparar': {
      if (objetivo.claveJoya) {
        if (!joyasRecuperables(estado, jugador).includes(objetivo.claveJoya)) return false;
        recuperarJoya(estado, jugador, objetivo.claveJoya);
      } else if (objetivo.uidUnidad) {
        const d = jugador.defensas.find((u) => u.uid === objetivo.uidUnidad && u.pv <= 0);
        if (!d) return false;
        d.pv = Math.ceil(pvMaxEfectivos(jugador, d) / 2);
        d.animacion = 'buff';
        emitirCambio(estado, d, `+${d.pv} PV`, 'cura');
        registrar(estado, `${jugador.nombre}: Taller repara ${CARTAS[d.id].nombre}.`);
      } else {
        return false;
      }
      break;
    }
    case 'reclutar': {
      const idx = jugador.mazo.map((id) => CARTAS[id].tipo).lastIndexOf('soldado');
      if (idx < 0) return false;
      const [idReclutado] = jugador.mazo.splice(idx, 1);
      jugador.mano.push(idReclutado);
      registrar(
        estado,
        `${jugador.nombre}: Campo de entrenamiento recluta ${CARTAS[idReclutado].nombre}.`
      );
      break;
    }
    case 'entregar_torre': {
      jugador.mano.push('torre');
      registrar(
        estado,
        `${jugador.nombre}: Campo de entrenamiento entrega una Torre (defensa menor).`
      );
      break;
    }
  }

  jugador.horas -= REGLAS.costePueblo;
  jugador.edificiosUsados[ed] = true;
  return true;
}
