/**
 * EQUINOX — Definiciones de tipos principales.
 *
 * Este archivo es la única fuente de verdad para la estructura de datos del juego.
 * Está diseñado para ser fácil de leer, extender y mantener tanto por personas
 * como por asistentes de IA.
 */

/** Naturaleza elemental / temporal de la fase y del líder. */
export type Naturaleza = 'Día' | 'Noche';

/** Identificador de los dos líderes legendarios (Kopos: Sol, hijo de Neevas; Neevas: Luna). */
export type NombreLider = 'Kopos' | 'Neevas';

/** Carril táctico del campo de batalla (0 = Izquierda, 1 = Centro, 2 = Derecha). */
export type Carril = 0 | 1 | 2;

/** Identificador único de cada carta definida en src/game/data/cards.ts. */
export type IdCarta =
  | 'lancero'
  | 'guardian'
  | 'campeon'
  | 'muralla'
  | 'torre'
  | 'orin'
  | 'resucitadora'
  | 'ariete'
  | 'intercambio'
  | 'despojo'
  | 'sopor'
  | 'trascender_carta'
  | 'helia'
  | 'brisol'
  | 'nyra'
  | 'lunet'
  | 'aumento'
  | 'proteccion';

/** Categoría funcional de una carta. */
export type TipoCarta = 'soldado' | 'defensa' | 'especial' | 'hada' | 'tributo';

/** Definición estática de una carta (reglas y estadísticas base). */
export interface DefinicionCarta {
  id: IdCarta;
  nombre: string;
  tipo: TipoCarta;
  coste: number;
  ataque?: number;
  pv?: number;
  /** Solo para hadas: naturaleza del líder que la lleva en su mazo. */
  raza?: Naturaleza;
  /** Solo para hadas: +ataque (Día) o +protección (Noche). */
  valorBendicion?: number;
  /** Solo para hadas: cantidad de soldados objetivo. */
  objetivosHada?: number;
  /** Descripción breve mostrada al jugador y útil para balanceo. */
  descripcion: string;
  /** Número base de copias en el mazo de 30 cartas. */
  copiasEnMazo: number;
}

/** Instancia de una unidad (soldado o defensa) en el campo de batalla. */
export interface UnidadEnMesa {
  /** Identificador único de instancia (para keys de React y animaciones). */
  uid: string;
  id: IdCarta;
  pv: number;
  pvMaxBase: number;
  /** Daño adicional temporal de este turno (cartas de ataque, hadas, Leo solar). */
  bonusAtaque: number;
  /** Escudo absorbente de cartas de protección o hadas de Noche. */
  escudo: number;
  /** Escudo de Trascender (absorbe 4 durante la primera ronda de la nueva fase). */
  mantoTrascender: number;
  /** Si ya atacó en la ronda actual. */
  atacoEstaRonda: boolean;
  /** Turnos/rondas restantes dormido (no puede atacar ni usar habilidades). */
  turnosDormido: number;
  /** Marcado por la Catedral para permanecer en el próximo cambio de fase. */
  trasciende: boolean;
  /** Si la defensa está protegida de todo daño hasta el siguiente turno (Tauro lunar). */
  inmune: boolean;
  /** Nombre propio único asignado a esta instancia si no es común. */
  nombrePropio?: string;
  /** Carril donde está desplegada la unidad o defensa (0 = Izq, 1 = Centro, 2 = Der). */
  carril: Carril;
  /** True si el soldado cruzó el puente hacia territorio rival (habilita combate en carril adyacente y alcance de torres). */
  avanzado?: boolean;
  /** UID del soldado aliado al que este Guardián está cubriendo en el mismo carril (absorción total, 6 PV, no puede atacar). */
  cubriendoUid?: string;
  /** UID del soldado aliado al que este Guardián le prestó su escudo desde el carril adyacente (sí puede atacar sin escudo). */
  prestandoEscudoUid?: string;
  /** Puntos de escudo prestado (hasta 3) que absorben daño antes de los PV del aliado adyacente. */
  escudoPrestado?: number;
  /** UID del Guardián que prestó este escudo. */
  escudoPrestadoDeUid?: string;
  /** Si dos Arqueros se fusionaron en Arqueros gemelos (6 de daño o 3 y 3 entre 2 rivales). */
  arquerosGemelos?: boolean;
  /** Señales transitorias de animación UI. */
  animacion?: 'entra' | 'ataca' | 'golpe' | 'buff' | 'cubre' | null;
  ultimoDanio?: number;
  /** Cambio de estadística lento y legible mostrado sobre la unidad. */
  ultimoCambio?: {
    uid: number;
    texto: string;
    tipo: 'danio' | 'atq' | 'escudo' | 'cura' | 'cubre';
  };
}

/** Identificadores de los 4 talismanes de prueba (extensible a 12). */
export type NombreTalisman = 'Aries' | 'Tauro' | 'Cáncer' | 'Leo';

/** Variante de joya según la fase actual. */
export type TipoJoya = 'solar' | 'lunar';

/** Clave única de una joya específica (ej. "Aries-solar"). */
export type ClaveJoya = `${NombreTalisman}-${TipoJoya}`;

/** Definición estática de un talismán y sus dos joyas. */
export interface DefinicionTalisman {
  nombre: NombreTalisman;
  simbolo: string;
  tributoPorTurno: 'aumento' | 'proteccion';
  pasivoDescripcion: string;
  solarDescripcion: string;
  lunarDescripcion: string;
}

/** Edificios fijos del pueblo (2 de los 3 están disponibles en cada fase). */
export type NombreEdificio =
  | 'Taller del Enano'
  | 'Catedral'
  | 'Campo de entrenamiento';

/** Acciones ejecutables desde el pueblo. */
export type AccionPueblo =
  | 'curar'
  | 'revivir'
  | 'trascender'
  | 'reparar'
  | 'reclutar'
  | 'entregar_torre';

/** Signos del desafío de Equinoccio (piedra, papel o tijera). */
export type SignoEquinoccio = 'Sol' | 'Luna' | 'Estrella';

/** Signos del Piedra, Papel o Tijera en la Batalla Astral entre jefes. */
export type SignoPpt = 'Piedra' | 'Papel' | 'Tijera';

/** Estado completo de un jugador (0 = Humano, 1 = Rival IA). */
export interface EstadoJugador {
  indice: 0 | 1;
  nombre: string;
  lider: NombreLider;
  pv: number;
  horas: number;
  mazo: IdCarta[];
  mano: IdCarta[];
  soldados: UnidadEnMesa[];
  defensas: UnidadEnMesa[];
  descarte: IdCarta[];
  /** Edificios activos durante la fase actual (2 de 3). */
  residentesActivos: NombreEdificio[];
  /** Edificios que ya usaron su acción en esta fase. */
  edificiosUsados: Partial<Record<NombreEdificio, boolean>>;
  /** Talismán activo durante la fase actual (null al cambiar de fase). */
  talismanActivo: NombreTalisman | null;
  /** Talismanes ya elegidos en esta partida (no se repiten). */
  talismanesGastados: NombreTalisman[];
  /** Joyas rotas (ya se activó su habilidad de un solo uso). */
  joyasRotas: Partial<Record<ClaveJoya, boolean>>;
  /** Joyas cuya habilidad ya fue recuperada una vez por el enano/taller. */
  joyasRecuperadas: Partial<Record<ClaveJoya, boolean>>;
  /** Habilidad de joya prestada (recuperada de un talismán anterior). */
  habilidadPrestada: ClaveJoya | null;
  /** Cartas gratuitas de ataque/protección usadas en la ronda actual. */
  bonosUsadosRonda: number;
  /** Si ya usó el pasivo del primer ataque de Aries en esta ronda. */
  primerAtaqueAriesUsado: boolean;
  /** Estado de líder durante la Batalla en el Cielo. */
  escudoLider: number;
  bonusLider: number;
}

/** Evento visual de cada acción dentro de la Batalla Astral para disparar animaciones en tiempo real. */
export interface EventoBatallaCielo {
  uid: number;
  tipo: 'golpe' | 'defensa' | 'ppt_gana' | 'ppt_empate' | 'buff_atq' | 'buff_esc';
  atacante: 0 | 1;
  objetivo?: 0 | 1;
  danio?: number;
  signoHumano?: SignoPpt;
  signoRival?: SignoPpt;
  texto: string;
}

/** Estado de la batalla de líderes que ocurre tras el Equinoccio. */
export interface EstadoBatallaCielo {
  /** Índice del jugador al que le toca golpear (0 = Tú, 1 = Rival). */
  turno: 0 | 1;
  /** PV actuales de ambos líderes [Humano, Rival]. */
  pvLideres: [number, number];
  /** Último resumen visual para mostrar en el modal. */
  ultimoGolpe: string;
  /** Cantidad de golpes ejecutados en la Batalla Astral (cada 2 turnos se juega Piedra, Papel o Tijera). */
  turnosTranscurridos: number;
  /** Si está pausado esperando el duelo Piedra, Papel o Tijera (daño gradual al perdedor). */
  esperandoPpt: boolean;
  /** Resultado del último duelo de Piedra, Papel o Tijera. */
  ultimoPpt: string | null;
  /** Último evento para animar golpes, escudos y choques de Piedra, Papel o Tijera. */
  ultimoEvento?: EventoBatallaCielo | null;
  /** Vida máxima del Sol o Luna central en la Batalla Astral en tiempo real. */
  vidaAstroMax?: number;
  /** Cantidad de impactos registrados sobre el astro [Humano, Rival]. */
  golpesAstro?: [number, number];
  /** Obstáculos destruidos durante el duelo. */
  obstaculosRotos?: number;
}

/** Estado raíz de la partida completa. */
export interface EstadoPartida {
  jugadores: [EstadoJugador, EstadoJugador];
  /** Fase actual: 0..3 (Día I / Noche I / Día II / Noche II). */
  fase: number;
  /** Ronda actual dentro de la fase: 0..2. */
  ronda: number;
  /** Si la partida empezó de Día (true) o de Noche (false). */
  empiezaDia: boolean;
  /** Quién empieza cada fase (0 = Tú, 1 = Rival). */
  primeroEnFase: 0 | 1;
  /** Índice del jugador con el turno actual. */
  activo: 0 | 1;
  /** Qué jugadores ya pasaron en la ronda actual. */
  paso: [boolean, boolean];
  /** Estado de la pantalla/fase especial en curso. */
  subfase:
    | 'ELECCION_INICIAL'
    | 'ELEGIR_TALISMAN'
    | 'DESCARTE'
    | 'JUGANDO'
    | 'EQUINOCCIO'
    | 'BATALLA_CIELO'
    | 'FIN';
  /** Resultado del último empate/jugada de Equinoccio. */
  ultimoEquinoccio: string | null;
  /** Batalla de líderes activa tras el Equinoccio. */
  batalla: EstadoBatallaCielo | null;
  /** Ganador de la partida (0, 1 o 'empate'). */
  ganador: 0 | 1 | 'empate' | null;
  /** Registro cronológico inverso (el evento más reciente está al inicio). */
  registro: string[];
  /** Contador incremental para generar UIDs únicos. */
  contadorUid: number;
  /** Contador monótono de turnos/acciones para disparar siempre la IA aunque registro se recorte. */
  turnoSeq: number;
  /** Último evento visual para reproducir la animación grande en el centro. */
  ultimaAccionVisual: EventoVisualPartida | null;
  /** Datos del último golpe directo carta-contra-carta (o contra castillo) para animar el choque físico y zamarreo. */
  ataqueDirecto: EventoAtaqueDirecto | null;
}

/** Datos de un impacto físico entre cartas en el tablero. */
export interface EventoAtaqueDirecto {
  uid: number;
  atacanteId: IdCarta;
  atacanteUid: string;
  defensorIndice: 0 | 1;
  /** null cuando impacta directamente al castillo enemigo. */
  objetivoUid: string | null;
  esRival: boolean;
  danio: number;
  esMuerte: boolean;
  /** Segundo objetivo cuando Arqueros gemelos dividen 3+3 o un Hada reparte daño. */
  objetivoSecundarioUid?: string | null;
  danioSecundario?: number;
  /** Objetivos adicionales para Lluvia de flechas de Arqueros gemelos. */
  objetivosExtraUids?: string[];
  /** Carril objetivo cuando Arqueros gemelos desatan Lluvia de flechas. */
  lluviaCarril?: Carril;
  esGemelosDividido?: boolean;
  esProyectil?: boolean;
  /** True cuando el disparo proviene automáticamente de una Torre vigía. */
  esTorreAuto?: boolean;
}

/** Evento visual transitorio mostrado en grande en el centro de la pantalla. */
export interface EventoVisualPartida {
  uid: number;
  tipo: 'invocar' | 'interaccion' | 'habilidad' | 'edificio';
  titulo: string;
  etiquetaValor?: string;
  cartaOrigen?: IdCarta;
  cartaDestino?: IdCarta;
  edificio?: NombreEdificio;
  esPositivo?: boolean;
  esRival?: boolean;
}

/** Tipos de objetivo posibles para habilidades, edificios y ataques. */
export type ObjetivoAccion =
  | { tipo: 'unidad'; uid: string; jugador: 0 | 1 }
  | { tipo: 'descarte'; idCarta: IdCarta }
  | { tipo: 'joya'; clave: ClaveJoya }
  | { tipo: 'pueblo' }
  | { tipo: 'global' };

/** Modo de selección interactiva activo en la interfaz. */
export type ModoInteraccion =
  | { tipo: 'NINGUNO' }
  | {
      tipo: 'DESPLEGAR';
      indiceMano: number;
      idCarta: IdCarta;
      bonosAtq: number;
      bonosDef: number;
      /** Solo para Guardián: si entra al campo cubriendo directamente a un aliado elegido. */
      entrarCubriendo?: boolean;
      uidAliadoCubrir?: string;
    }
  | { tipo: 'ATACAR'; uidAtacante: string }
  | { tipo: 'CUBRIR'; uidProtector: string }
  | { tipo: 'UNIR_GEMELOS'; uidOrigen: string }
  | { tipo: 'DIVIDIR_GEMELOS'; uidAtacante: string; primerObjetivoUid?: string | null }
  | { tipo: 'LLUVIA_FLECHAS'; uidAtacante: string }
  | { tipo: 'ARIETE'; indiceMano: number }
  | { tipo: 'SOPOR'; indiceMano: number }
  | { tipo: 'TRASCENDER_CARTA'; indiceMano: number }
  | { tipo: 'TRIBUTO'; indiceMano: number }
  | {
      tipo: 'HADA';
      indiceMano: number;
      elegidos: string[];
      carril?: Carril;
      bonosAtq?: number;
      bonosDef?: number;
      modoAtaque?: 'uno' | 'dos';
    }
  | { tipo: 'JOYA' }
  | { tipo: 'PRESTADA' }
  | { tipo: 'MARTILLO'; uidOrin: string }
  | { tipo: 'RESUCITAR'; uidResucitadora: string; elegidos: IdCarta[]; modo: 'uno' | 'dos' }
  | { tipo: 'CURAR_HADA'; uidHada: string }
  | { tipo: 'HADA_SOPOR'; uidHada: string; opcion: 'dormir_enemigo' | 'dormir_aliado' }
  | { tipo: 'EDIFICIO'; accion: AccionPueblo };

/** Preferencias visuales guardadas en localStorage. */
export type EstiloVisual = 'astrologico' | 'clasico';
export type BrilloEscena = 'bajo' | 'medio' | 'alto';

export interface PreferenciasUsuario {
  liderFavorito: NombreLider;
  estilo: EstiloVisual;
  sonidoActivo: boolean;
  particulasActivas?: boolean;
  reducirAnimaciones?: boolean;
  brilloEscena?: BrilloEscena;
  camaraDinamica?: boolean;
}

export interface EstadisticasLocales {
  partidasJugadas: number;
  victorias: number;
  derrotas: number;
  empates: number;
}
