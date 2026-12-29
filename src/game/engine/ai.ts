import { REGLAS } from '../config';
import { CARTAS } from '../data/cards';
import { EstadoJugador, EstadoPartida, IdCarta } from '../types';
import {
  descartarCarta,
  invocarCarta,
  joyasRecuperables,
  objetivosDeHabilidadJoya,
  objetivosRequeridosHada,
  objetivosRivalesHada,
  obtenerOrinDisponible,
  obtenerResucitadoraDisponible,
  puedeInvocar,
  puedeUsarAriete,
  puedeUsarEdificio,
  puedeUsarEspecial,
  puedeUsarHada,
  usarAriete,
  usarCurarHada,
  usarDespojo,
  usarEdificioPueblo,
  usarHabilidadPrestada,
  usarHada,
  usarHadaSopor,
  usarJoyaActiva,
  usarMartilloOrin,
  usarSopor,
  usarTrascenderCarta,
  usarTributoEnUnidad,
} from './actions';
import {
  ataqueEfectivoDe,
  calcularDanioAUnidad,
  carrilConCupo,
  cruzarPuenteUnidad,
  ejecutarAtaque,
  ejecutarLluviaFlechasGemelos,
  puedeAtacar,
  puedeAtacarObjetivoPorCarril,
  sinDefensaEnCarril,
} from './combat';
import { ataqueLiderActual, golpearEnCielo, pasarRonda, usarCartaEnBatallaCielo } from './phases';
import { cartasSobrantes, claveJoyaDe, sinDefensasOperativas } from './state';

/** Descarta cartas excedentes de la IA priorizando conservar tributos útiles. */
function descartarExcesoIA(estado: EstadoPartida, ia: EstadoJugador): void {
  while (cartasSobrantes(ia) > 0) {
    const tributos = ia.mano.filter((id) => CARTAS[id].tipo === 'tributo').length;
    let idx = tributos > 3 ? ia.mano.findIndex((id) => CARTAS[id].tipo === 'tributo') : -1;

    if (idx < 0) {
      let mayorCoste = -1;
      ia.mano.forEach((id, i) => {
        if (CARTAS[id].coste > mayorCoste) {
          mayorCoste = CARTAS[id].coste;
          idx = i;
        }
      });
    }
    descartarCarta(estado, ia, idx >= 0 ? idx : 0);
  }
}

/** Invoca la carta más fuerte posible de un tipo (soldado o defensa). */
function invocarMejorDeTipo(
  estado: EstadoPartida,
  ia: EstadoJugador,
  tipo: 'soldado' | 'defensa'
): boolean {
  let mejorIdx = -1;
  let mejorCoste = -1;

  ia.mano.forEach((id, i) => {
    const def = CARTAS[id];
    if (def.tipo === tipo && puedeInvocar(estado, ia, id) && def.coste > mejorCoste) {
      mejorCoste = def.coste;
      mejorIdx = i;
    }
  });

  if (mejorIdx < 0) return false;
  const idElegida = ia.mano[mejorIdx];
  const carril = tipo === 'soldado' ? carrilConCupo(ia, idElegida) ?? undefined : undefined;
  return invocarCarta(estado, ia, mejorIdx, carril);
}

/** Evalúa y ejecuta un ataque inteligente de la IA. */
function intentarAtacarIA(
  estado: EstadoPartida,
  ia: EstadoJugador,
  humano: EstadoJugador
): boolean {
  for (const soldado of ia.soldados) {
    if (!puedeAtacar(estado, ia, soldado)) continue;

    // Arqueros gemelos usan Lluvia de flechas si hay 2+ enemigos en el mismo carril
    if (soldado.arquerosGemelos) {
      let mejorCarril: (0 | 1 | 2) | null = null;
      let maxObjetivos = 1;
      for (const c of [0, 1, 2] as const) {
        const cant =
          humano.soldados.filter((s) => s.carril === c).length +
          humano.defensas.filter((d) => d.pv > 0 && d.carril === c).length;
        if (cant > maxObjetivos) {
          maxObjetivos = cant;
          mejorCarril = c;
        }
      }
      if (mejorCarril !== null && ejecutarLluviaFlechasGemelos(estado, ia, soldado.uid, mejorCarril)) {
        return true;
      }
    }

    const ordenHumanos = [...humano.soldados]
      .filter((s) => puedeAtacarObjetivoPorCarril(soldado, humano, s.uid))
      .sort((a, b) => a.pv - b.pv);
    const tieneAumento =
      ia.mano.includes('aumento') && ia.bonosUsadosRonda < REGLAS.maxBonosTierraPorRonda;

    const haceDanio = (obj: typeof ordenHumanos[number]) =>
      calcularDanioAUnidad(estado, ia, soldado, obj, humano) + (tieneAumento ? REGLAS.valorAumento : 0) > 0;

    const mata = ordenHumanos
      .filter((o) => calcularDanioAUnidad(estado, ia, soldado, o, humano) >= o.pv)
      .pop();
    const defensa = humano.defensas.find(
      (d) =>
        d.pv > 0 &&
        puedeAtacarObjetivoPorCarril(soldado, humano, d.uid) &&
        haceDanio(d)
    );
    const puedeCastillo = puedeAtacarObjetivoPorCarril(soldado, humano, null);

    let uidObjetivo: string | null | undefined;
    if (puedeCastillo && (sinDefensasOperativas(humano) || sinDefensaEnCarril(humano, soldado.carril))) {
      uidObjetivo =
        ataqueEfectivoDe(estado, ia, soldado) >= humano.pv ? null : mata ? mata.uid : null;
    } else if (soldado.id === 'orin' && defensa) {
      uidObjetivo = defensa.uid;
    } else if (mata) {
      uidObjetivo = mata.uid;
    } else if (defensa) {
      uidObjetivo = defensa.uid;
    } else {
      uidObjetivo = ordenHumanos.find(haceDanio)?.uid;
    }

    if (uidObjetivo === undefined) {
      // Si un melee no tiene rival en su carril, intenta cruzar el puente para alcanzar carriles adyacentes
      if (!soldado.avanzado && ia.horas >= REGLAS.costeCruzarPuente && humano.soldados.length > 0) {
        if (cruzarPuenteUnidad(estado, ia, soldado.uid)) return true;
      }
      continue;
    }

    // Decide si gastar una carta gratuita de Aumento para rematar o evitar daño 0.
    const idxAumento = ia.mano.indexOf('aumento');
    if (idxAumento >= 0 && ia.bonosUsadosRonda < REGLAS.maxBonosTierraPorRonda) {
      const sobraAumento = ia.mano.filter((id) => id === 'aumento').length > REGLAS.reservaTributosIA;
      const objReal =
        uidObjetivo === null
          ? null
          : humano.soldados.find((s) => s.uid === uidObjetivo) ??
            humano.defensas.find((d) => d.uid === uidObjetivo) ??
            null;
      const danioActual = objReal
        ? calcularDanioAUnidad(estado, ia, soldado, objReal, humano)
        : ataqueEfectivoDe(estado, ia, soldado);
      const remata =
        objReal === null
          ? danioActual + REGLAS.valorAumento >= humano.pv
          : danioActual < objReal.pv && danioActual + REGLAS.valorAumento >= objReal.pv;

      if (sobraAumento || remata || (objReal !== null && danioActual === 0)) {
        usarTributoEnUnidad(estado, ia, idxAumento, soldado.uid);
      }
    }

    if (ejecutarAtaque(estado, ia, soldado.uid, uidObjetivo)) {
      return true;
    }
  }

  return false;
}

/** Usa la joya activa o prestada si tiene algún objetivo útil. */
function intentarUsarJoya(
  estado: EstadoPartida,
  ia: EstadoJugador,
  prestada: boolean
): boolean {
  const clave = prestada
    ? ia.habilidadPrestada
    : ia.talismanActivo
      ? claveJoyaDe(estado, ia.talismanActivo)
      : null;
  if (!clave) return false;

  const obj = objetivosDeHabilidadJoya(estado, ia, clave);
  const ejecutar = prestada ? usarHabilidadPrestada : usarJoyaActiva;

  if (obj.instantaneo) return ejecutar(estado, ia, {});
  if (obj.unidadesRivales.length > 0) return ejecutar(estado, ia, { uid: obj.unidadesRivales[0].uid });
  if (obj.unidadesAliadas.length > 0) return ejecutar(estado, ia, { uid: obj.unidadesAliadas[0].uid });
  if (obj.descarte.length > 0) return ejecutar(estado, ia, { idCarta: obj.descarte[0] });
  return false;
}

/** Ejecuta UNA acción principal de la IA y devuelve false si decide pasar. */
function elegirAccionIA(estado: EstadoPartida, ia: EstadoJugador, humano: EstadoJugador): boolean {
  const esUltimaRondaDeFase =
    estado.ronda === REGLAS.rondasPorFase - 1 && estado.fase < REGLAS.totalFases - 1;

  // 1. Asegura al menos una defensa operativa.
  if (sinDefensasOperativas(ia) && invocarMejorDeTipo(estado, ia, 'defensa')) return true;

  // 2. Asegura presencia mínima de 2 soldados.
  if (ia.soldados.length < 2 && invocarMejorDeTipo(estado, ia, 'soldado')) return true;

  // 3. Invoca hada al campo y reparte 2 de daño entre hasta 2 rivales.
  const idxHada = ia.mano.findIndex((id) => CARTAS[id].tipo === 'hada');
  if (idxHada >= 0 && ia.horas >= CARTAS[ia.mano[idxHada]].coste) {
    const idHada = ia.mano[idxHada];
    if (puedeUsarHada(estado, ia, idHada)) {
      const req = objetivosRequeridosHada(humano, idHada);
      const objetivos = objetivosRivalesHada(humano)
        .sort((a, b) => a.pv - b.pv)
        .slice(0, req)
        .map((u) => u.uid);
      if (usarHada(estado, ia, idxHada, objetivos)) return true;
    }
  }

  // 4. Intenta atacar.
  if (intentarAtacarIA(estado, ia, humano)) return true;

  // 5. En la última ronda de la fase, intenta hacer Trascender al soldado más fuerte.
  if (esUltimaRondaDeFase && puedeUsarEdificio(estado, ia, 'trascender')) {
    const mejor = [...ia.soldados]
      .filter((s) => !s.trasciende)
      .sort((a, b) => (CARTAS[b.id].ataque ?? 0) - (CARTAS[a.id].ataque ?? 0))[0];
    if (mejor && usarEdificioPueblo(estado, ia, 'trascender', { uidUnidad: mejor.uid })) return true;
  }

  // 6. Invoca refuerzos.
  if (invocarMejorDeTipo(estado, ia, 'soldado') || invocarMejorDeTipo(estado, ia, 'defensa')) {
    return true;
  }

  // 7. Destruye defensa inutilizada con Ariete.
  const idxAriete = ia.mano.indexOf('ariete');
  if (idxAriete >= 0 && puedeUsarAriete(estado, ia) && usarAriete(estado, ia, idxAriete)) {
    return true;
  }

  // 7b. Nuevas cartas especiales: Eclipse Mental, Canto de Sopor, Sello de Trascender.
  const idxDespojo = ia.mano.indexOf('despojo');
  if (
    idxDespojo >= 0 &&
    humano.mano.length >= 2 &&
    puedeUsarEspecial(estado, ia, 'despojo') &&
    usarDespojo(estado, ia, idxDespojo)
  ) {
    return true;
  }

  const idxSopor = ia.mano.indexOf('sopor');
  if (idxSopor >= 0 && puedeUsarEspecial(estado, ia, 'sopor')) {
    const amenaza = [...humano.soldados]
      .filter((s) => s.turnosDormido === 0)
      .sort((a, b) => (CARTAS[b.id].ataque ?? 0) - (CARTAS[a.id].ataque ?? 0))[0];
    if (amenaza && usarSopor(estado, ia, idxSopor, amenaza.uid)) return true;
  }

  if (esUltimaRondaDeFase) {
    const idxTras = ia.mano.indexOf('trascender_carta');
    if (idxTras >= 0 && puedeUsarEspecial(estado, ia, 'trascender_carta')) {
      const mejor = [...ia.soldados]
        .filter((s) => !s.trasciende)
        .sort((a, b) => (CARTAS[b.id].ataque ?? 0) - (CARTAS[a.id].ataque ?? 0))[0];
      if (mejor && usarTrascenderCarta(estado, ia, idxTras, mejor.uid)) return true;
    }
  }

  // 8. Usa Hada de sopor (Aurelia/Selena) para dormir amenaza o curar aliado dormido.
  const resu = obtenerResucitadoraDisponible(ia);
  if (resu && !resu.atacoEstaRonda && ia.horas >= REGLAS.costeHabilidad) {
    const heridoAliado = ia.soldados.find(
      (s) => s.uid !== resu.uid && s.turnosDormido === 0 && s.pvMaxBase - s.pv >= 2
    );
    const amenaza = [...humano.soldados]
      .filter((s) => s.turnosDormido === 0)
      .sort((a, b) => (CARTAS[b.id].ataque ?? 0) - (CARTAS[a.id].ataque ?? 0))[0];
    if (heridoAliado && usarHadaSopor(estado, ia, resu.uid, heridoAliado.uid, 'dormir_aliado')) {
      return true;
    }
    if (amenaza && usarHadaSopor(estado, ia, resu.uid, amenaza.uid, 'dormir_enemigo')) {
      return true;
    }
  }

  // 8b. Hadas voladoras en campo curan +2 PV si un aliado está herido.
  const hadaCurandera = ia.soldados.find(
    (s) =>
      (s.id === 'helia' || s.id === 'brisol' || s.id === 'nyra' || s.id === 'lunet') &&
      s.turnosDormido === 0 &&
      !s.atacoEstaRonda
  );
  if (hadaCurandera && ia.horas >= REGLAS.costeHabilidad) {
    const paciente = [...ia.soldados]
      .filter((s) => s.pvMaxBase - s.pv >= 2)
      .sort((a, b) => a.pv - b.pv)[0];
    if (paciente && usarCurarHada(estado, ia, hadaCurandera.uid, paciente.uid)) return true;
  }

  // 9. Usa edificios útiles del pueblo.
  if (puedeUsarEdificio(estado, ia, 'curar')) {
    const herido = ia.soldados.find((s) => s.pvMaxBase - s.pv >= 3);
    if (herido && usarEdificioPueblo(estado, ia, 'curar', { uidUnidad: herido.uid })) return true;
  }

  if (puedeUsarEdificio(estado, ia, 'reparar')) {
    const defRota = ia.defensas.find((d) => d.pv <= 0);
    const joyaRec = joyasRecuperables(estado, ia)[0];
    if (defRota && usarEdificioPueblo(estado, ia, 'reparar', { uidUnidad: defRota.uid })) return true;
    if (joyaRec && usarEdificioPueblo(estado, ia, 'reparar', { claveJoya: joyaRec })) return true;
  }

  // 10. Usa Martillo de Orin.
  const orin = obtenerOrinDisponible(ia);
  if (orin) {
    const defRota = ia.defensas.find((d) => d.pv <= 0);
    const joyaRec = joyasRecuperables(estado, ia)[0];
    if (defRota && usarMartilloOrin(estado, ia, orin.uid, { uidDefensa: defRota.uid })) return true;
    if (joyaRec && usarMartilloOrin(estado, ia, orin.uid, { claveJoya: joyaRec })) return true;
  }

  // 11. Usa habilidad de joya prestada o activa.
  if (intentarUsarJoya(estado, ia, true)) return true;
  if (intentarUsarJoya(estado, ia, false)) return true;

  // 12. Si no tiene soldados en mano, recluta en el Campo de entrenamiento.
  if (
    !ia.mano.some((id) => CARTAS[id].tipo === 'soldado') &&
    puedeUsarEdificio(estado, ia, 'reclutar') &&
    usarEdificioPueblo(estado, ia, 'reclutar', {})
  ) {
    return true;
  }

  // 13. Si no tiene defensas operativas ni en mano, solicita una Torre menor.
  if (
    sinDefensasOperativas(ia) &&
    !ia.mano.some((id) => CARTAS[id].tipo === 'defensa') &&
    puedeUsarEdificio(estado, ia, 'entregar_torre') &&
    usarEdificioPueblo(estado, ia, 'entregar_torre', {})
  ) {
    return true;
  }

  return false;
}

/** Ejecuta el turno completo de la IA en mesa (descarte, protección gratuita y 1 acción con coste). */
export function ejecutarTurnoIA(estado: EstadoPartida): 'accion' | 'paso' {
  const ia = estado.jugadores[1];
  const humano = estado.jugadores[0];

  descartarExcesoIA(estado, ia);

  // Protección gratuita si supera la reserva de tributos.
  const idxProt = ia.mano.indexOf('proteccion');
  const debil = [...ia.soldados].sort((a, b) => a.pv - b.pv)[0];
  if (
    idxProt >= 0 &&
    debil &&
    ia.mano.filter((id) => id === 'proteccion').length > REGLAS.reservaTributosIA
  ) {
    usarTributoEnUnidad(estado, ia, idxProt, debil.uid);
  }

  if (!elegirAccionIA(estado, ia, humano)) {
    pasarRonda(estado, ia);
    return 'paso';
  }
  return 'accion';
}

/** Ejecuta el turno de la IA durante la Batalla de Líderes en el Cielo. */
export function ejecutarTurnoLiderIA(estado: EstadoPartida): void {
  const batalla = estado.batalla;
  if (!batalla || batalla.turno !== 1 || batalla.esperandoPpt) return;

  const ia = estado.jugadores[1];
  const humano = estado.jugadores[0];

  const golpesParaMatar = (pv: number, d: number) => (d > 0 ? Math.ceil(pv / d) : 99);
  const remataAhora = () =>
    ataqueLiderActual(estado, ia) >= batalla.pvLideres[0] + humano.escudoLider;
  const vaPerdiendoCarrera = () =>
    golpesParaMatar(batalla.pvLideres[0] + humano.escudoLider, ataqueLiderActual(estado, ia)) >
    golpesParaMatar(batalla.pvLideres[1] + ia.escudoLider, ataqueLiderActual(estado, humano));

  if (!remataAhora() && ia.mano.includes('aumento')) {
    if (ataqueLiderActual(estado, ia) + REGLAS.valorAumento >= batalla.pvLideres[0] + humano.escudoLider) {
      usarCartaEnBatallaCielo(estado, ia, 'aumento');
    }
  }

  if (!remataAhora() && vaPerdiendoCarrera() && ia.bonosUsadosRonda < REGLAS.maxBonosCieloPorTurno) {
    if (!usarCartaEnBatallaCielo(estado, ia, 'proteccion')) {
      usarCartaEnBatallaCielo(estado, ia, 'aumento');
    }
  }

  const defensaHumana = humano.defensas.find((d) => d.pv > 0);
  const objetivo = !remataAhora() && vaPerdiendoCarrera() && defensaHumana ? defensaHumana.uid : 'lider';
  golpearEnCielo(estado, ia, objetivo);
}
