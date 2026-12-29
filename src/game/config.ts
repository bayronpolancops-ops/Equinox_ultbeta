/**
 * EQUINOX — Configuración y reglas numéricas del juego.
 *
 * Modifica estos valores para ajustar el balanceo sin tocar la lógica del motor.
 */

export const REGLAS = {
  /** Puntos de vida iniciales del pueblo (territorio) de cada jugador. */
  pvPuebloInicial: 20,

  /** Horas otorgadas al comienzo de cada ronda. */
  horasPorRonda: 4,

  /** Máximo de horas acumulables mientras dura la misma fase. */
  horasMaximas: 6,

  /** Coste en horas de acciones estándar. */
  costeAtacar: 1,
  costeConstruirDefensa: 2,
  costeHabilidad: 1,
  costePueblo: 2,
  costeCambiarCarril: 1,
  costeCruzarPuente: 1,
  danioTorreAuto: 1,
  horasPorSacrificio: 1,

  /** Límites del tablero y de la mano. */
  maxSoldados: 15,
  maxTerrestresPorCarril: 3,
  maxVoladoresPorCarril: 2,
  maxDefensas: 3,
  manoInicial: 5,
  manoMaxima: 10,

  /** Duración de la partida. */
  rondasPorFase: 3,
  totalFases: 4,

  /** Residentes del pueblo disponibles por fase (de un total de 3). */
  residentesPorFase: 2,

  /** Límites de cartas gratuitas (ataque / protección). */
  maxBonosTierraPorRonda: 2,
  maxBonosCieloPorTurno: 1,
  maxBonosEnMano: 4,

  /** Valores numéricos de efectos base. */
  valorAumento: 1,
  valorProteccion: 1,
  reduccionConDefensa: 1,
  bonoLiderEnFase: 1,
  bonoOrinVsDefensa: 3,
  penalizacionNoEnanoVsDefensa: 1,
  bonoGuardianCubriendo: 2,
  escudoPrestadoGuardian: 3,
  ataqueArquerosGemelos: 6,
  danioArquerosGemelosDividido: 3,
  danioLluviaFlechas: 2,
  danioArieteOperativa: 3,
  danioHadaCampo: 2,
  danioHadaDividido: 1,
  curaHadaCampo: 2,
  curaResucitadoraSueno: 3,
  turnosDormidoResucitadoraAliado: 1,
  turnosDormidoResucitadoraEnemigo: 2,
  tamanoMazo: 30,
  danioPptBatallaCieloBase: 1,
  /** Puntos de resistencia del Sol o la Luna en la Batalla Astral en tiempo real. */
  vidaAstroBase: 12,
  vidaAstroPorFase: 2,
  escudoTrascender: 4,
  curaCancerPasivo: 1,
  bonoAriesPrimerAtaque: 1,
  bonoTauroPvDefensa: 2,
  bonoLeoPvSoldado: 1,
  curaCancerSolar: 4,
  danioAriesLunar: 2,
  turnosDormidoMartillo: 2,
  turnosDormidoResucitadora: 1,
  turnosDormidoLeoLunar: 1,

  /** Daño máximo al castillo enemigo cuando cae un líder en el cielo. */
  maxDanioTerritorioLider: 5,

  /**
   * Estadísticas de los líderes según la fase [pv, ataque].
   * Índice 0 = Fase 1, Índice 3 = Fase 4.
   */
  estadisticasLiderPorFase: [
    [5, 2],
    [8, 3],
    [12, 4],
    [15, 5],
  ] as const,

  /** Reserva de cartas de tributo que la IA intenta conservar antes de gastarlas. */
  reservaTributosIA: 3,
} as const;
