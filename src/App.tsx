import React, { useEffect, useRef, useState } from 'react';
import {
  Sun,
  Moon,
  Volume2,
  VolumeX,
  BookOpen,
  RotateCcw,
  Home,
  X,
  Hammer,
  Box,
  LayoutGrid,
  SlidersHorizontal,
  ScrollText,
} from 'lucide-react';
import {
  AccionPueblo,
  BrilloEscena,
  CARTAS,
  Carril,
  ClaveJoya,
  EstadoPartida,
  EstadisticasLocales,
  EstiloVisual,
  IdCarta,
  ModoInteraccion,
  NATURALEZA_LIDER,
  NombreLider,
  NombreTalisman,
  PreferenciasUsuario,
  REGLAS,
  SignoEquinoccio,
  SignoPpt,
  TALISMANES,
  ataqueEfectivoDe,
  avanzarTurno,
  bonoFaseDeLider,
  cambiarCarrilUnidad,
  cartasSobrantes,
  claveJoyaDe,
  clonarPartida,
  crearNuevaPartida,
  cruzarPuenteUnidad,
  cubrirUnidadAliada,
  cupoLibreEnCarril,
  dejarDeCubrir,
  desbloquearAudio,
  descartarCarta,
  detenerMusicaFondo,
  ejecutarAtaque,
  ejecutarAtaqueDivididoGemelos,
  ejecutarLluviaFlechasGemelos,
  ejecutarTurnoIA,
  elegirTalisman,
  esDia,
  esUnidadADistancia,
  esVoladora,
  finalizarBatallaAstralRealTime,
  fusionarArqueroDesdeMano,
  golpearEnCielo,
  iniciarMusicaFondo,
  iniciarRonda,
  invocarCarta,
  invocarHadaDesdeCampeon,
  joyasRecuperables,
  limpiarAnimaciones,
  narrarTexto,
  nombreCarta,
  nombreCarril,
  nombreFase,
  objetivosDeHabilidadJoya,
  objetivosRequeridosHada,
  objetivosRivalesHada,
  obtenerOrinDisponible,
  obtenerResucitadoraDisponible,
  pasarRonda,
  puedeAtacar,
  puedeCampeonInvocarHada,
  puedeCurarConHada,
  puedeFusionarArqueroDesdeMano,
  pvMaxEfectivos,
  puedeAtacarObjetivoPorCarril,
  puedeCubrir,
  puedeUnirArqueros,
  puedeUsarEspecial,
  puedeUsarHada,
  puedeUsarHadaSopor,
  reproducirSonido,
  resolverEquinoccio,
  resolverPptBatallaCielo,
  sacrificarUnidad,
  soldadosEnDescarte,
  actualizarModoMusicaEpica,
  actualizarTemaMusica,
  unirArquerosGemelos,
  tomarCartaDelMazo,
  usarAriete,
  usarCartaEnBatallaCielo,
  usarCurarHada,
  usarDespojo,
  usarEdificioPueblo,
  usarHabilidadPrestada,
  usarHabilidadResucitadora,
  usarHada,
  usarHadaSopor,
  usarIntercambio,
  usarJoyaActiva,
  usarMartilloOrin,
  usarSopor,
  usarTrascenderCarta,
  usarTributoEnUnidad,
} from './game';
import { PlayerInfoBar } from './components/PlayerInfoBar';
import { UnifiedArena, InspeccionCampo } from './components/UnifiedArena';
import { Arena3D } from './components/Arena3D';
import { ActionTray, PestanaBandeja } from './components/ActionTray';
import { TitleScreen } from './components/TitleScreen';
import { RulesModal } from './components/RulesModal';
import { GameModals } from './components/GameModals';
import { CardArt } from './components/CardArt';
import { TalismanCrest } from './components/TalismanCrest';
import { DeckModal, TipoPila } from './components/DeckModal';
import { ClockTransition, EquinoxRadiance, EstadoReloj } from './components/ClockTransition';

const CLAVE_PREFS = 'equinox_preferencias_v1';
const CLAVE_STATS = 'equinox_estadisticas_v1';

const PREFS_DEFECTO: PreferenciasUsuario = {
  liderFavorito: 'Kopos',
  estilo: 'astrologico',
  sonidoActivo: true,
  particulasActivas: true,
  reducirAnimaciones: false,
  brilloEscena: 'medio',
  camaraDinamica: true,
};

const STATS_DEFECTO: EstadisticasLocales = {
  partidasJugadas: 0,
  victorias: 0,
  derrotas: 0,
  empates: 0,
};

function normalizarLider(valor: string | undefined): NombreLider {
  if (valor === 'Neevas' || valor === 'Líder del Ocaso') return 'Neevas';
  return 'Kopos';
}

function leerLocal<T>(clave: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(clave);
    return raw ? { ...fallback, ...JSON.parse(raw) } : fallback;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [prefs, setPrefs] = useState<PreferenciasUsuario>(() => {
    const cargadas = leerLocal(CLAVE_PREFS, PREFS_DEFECTO);
    return { ...cargadas, liderFavorito: normalizarLider(cargadas.liderFavorito) };
  });
  const [stats, setStats] = useState<EstadisticasLocales>(() =>
    leerLocal(CLAVE_STATS, STATS_DEFECTO)
  );
  const [estado, setEstado] = useState<EstadoPartida | null>(null);
  const [modo, setModo] = useState<ModoInteraccion>({ tipo: 'NINGUNO' });
  const [pestana, setPestana] = useState<PestanaBandeja>('mano');
  const [bandejaAbierta, setBandejaAbierta] = useState(false);
  const [vista3D, setVista3D] = useState(true);
  const [arena3DMontada, setArena3DMontada] = useState(false);
  const [reglasAbiertas, setReglasAbiertas] = useState(false);
  const [ajustesAbiertos, setAjustesAbiertos] = useState(false);
  const [registroAbierto, setRegistroAbierto] = useState(false);
  const [pilaAbierta, setPilaAbierta] = useState<{
    jugadorIndice: 0 | 1;
    tipo: TipoPila;
  } | null>(null);
  const [resucitarModal, setResucitarModal] = useState<{
    uid: string;
    elegidos: IdCarta[];
  } | null>(null);
  const [intercambioModal, setIntercambioModal] = useState<{
    indiceManoEspecial: number;
    indiceManoDevolver: number | null;
  } | null>(null);
  const [bannerFase, setBannerFase] = useState<{ texto: string; esSolar: boolean } | null>(null);
  const [inspeccionTalisman, setInspeccionTalisman] = useState<NombreTalisman | null>(null);
  const [inspeccionUnidad, setInspeccionUnidad] = useState<InspeccionCampo | null>(null);
  const [inspeccionCarta, setInspeccionCarta] = useState<IdCarta | null>(null);
  const [arrastreMano, setArrastreMano] = useState<{ indiceMano: number; id: IdCarta } | null>(null);
  const [relojVisual, setRelojVisual] = useState<EstadoReloj | null>(null);
  const [resplandorAstral, setResplandorAstral] = useState<{
    uid: number;
    titulo: string;
    subtitulo: string;
  } | null>(null);
  const [carrilDespliegue, setCarrilDespliegue] = useState<Carril>(1);
  const [cubrirAlDesplegar, setCubrirAlDesplegar] = useState(false);
  const [repartoVisto, setRepartoVisto] = useState(false);
  const [avisoAccion, setAvisoAccion] = useState<{ uid: number; texto: string } | null>(null);

  const timerIARef = useRef<number | null>(null);
  const timerBannerRef = useRef<number | null>(null);
  const timerRelojRef = useRef<number | null>(null);
  const timerAstralRef = useRef<number | null>(null);
  const timerAvisoRef = useRef<number | null>(null);
  const fasePreviaRef = useRef<number | null>(null);
  const rondaPreviaRef = useRef<number | null>(null);
  const subfasePreviaRef = useRef<EstadoPartida['subfase'] | null>(null);
  const ultimoAtaqueMsRef = useRef<number>(0);
  const finRegistradoRef = useRef(false);

  const mostrarAviso = (texto: string) => {
    setAvisoAccion({ uid: Date.now() + Math.random(), texto });
    if (timerAvisoRef.current !== null) {
      window.clearTimeout(timerAvisoRef.current);
    }
    timerAvisoRef.current = window.setTimeout(() => {
      setAvisoAccion(null);
      timerAvisoRef.current = null;
    }, 2800);
  };

  const subfaseActual = estado?.subfase ?? null;
  const modalPantallaCompleta =
    subfaseActual === 'ELECCION_INICIAL' ||
    subfaseActual === 'ELEGIR_TALISMAN' ||
    subfaseActual === 'BATALLA_CIELO';

  // Retrasa la creación del lienzo WebGL 3D hasta salir de los modales iniciales para máxima fluidez.
  useEffect(() => {
    if (subfaseActual === null) {
      setArena3DMontada(false);
      return;
    }
    if (subfaseActual !== 'ELECCION_INICIAL' && subfaseActual !== 'ELEGIR_TALISMAN') {
      setArena3DMontada(true);
    }
  }, [subfaseActual]);

  // Guarda preferencias y estadísticas en localStorage.
  useEffect(() => {
    try {
      localStorage.setItem(CLAVE_PREFS, JSON.stringify(prefs));
    } catch {
      // Ignora restricciones de almacenamiento.
    }
  }, [prefs]);

  useEffect(() => {
    try {
      localStorage.setItem(CLAVE_STATS, JSON.stringify(stats));
    } catch {
      // Ignora restricciones de almacenamiento.
    }
  }, [stats]);

  // Desbloquea Web Audio en el primer gesto del usuario y gestiona música de fondo Solar/Lunar.
  useEffect(() => {
    const onGesture = () => desbloquearAudio();
    window.addEventListener('pointerdown', onGesture, { passive: true });
    window.addEventListener('keydown', onGesture, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', onGesture);
      window.removeEventListener('keydown', onGesture);
    };
  }, []);

  useEffect(() => {
    const esSolarTema = estado ? esDia(estado) : prefs.liderFavorito === 'Kopos';
    const esBatallaEpica = estado?.subfase === 'BATALLA_CIELO';
    iniciarMusicaFondo(prefs.sonidoActivo, esSolarTema, esBatallaEpica);
  }, [prefs.sonidoActivo, prefs.liderFavorito, estado ? estado.fase : -1]);

  useEffect(() => {
    if (estado) {
      actualizarTemaMusica(esDia(estado));
      actualizarModoMusicaEpica(estado.subfase === 'BATALLA_CIELO');
    } else {
      actualizarModoMusicaEpica(false);
    }
  }, [estado ? esDia(estado) : null, estado?.subfase]);

  // Cancela temporizadores pendientes y detiene música al desmontar.
  useEffect(() => {
    return () => {
      detenerMusicaFondo();
      if (timerIARef.current !== null) {
        window.clearTimeout(timerIARef.current);
      }
      if (timerBannerRef.current !== null) {
        window.clearTimeout(timerBannerRef.current);
      }
      if (timerRelojRef.current !== null) {
        window.clearTimeout(timerRelojRef.current);
      }
      if (timerAstralRef.current !== null) {
        window.clearTimeout(timerAstralRef.current);
      }
      if (timerAvisoRef.current !== null) {
        window.clearTimeout(timerAvisoRef.current);
      }
    };
  }, []);

  // Registra el inicio de cada ataque 3D para evitar que la IA corte animaciones de combate.
  useEffect(() => {
    if (estado?.ataqueDirecto?.uid) {
      ultimoAtaqueMsRef.current = performance.now();
    }
  }, [estado?.ataqueDirecto?.uid]);

  // Animación transitoria de reloj astronómico en cada ronda (12 -> 4 -> 8 -> 12)
  // y resplandor de pantalla completa al entrar en Equinoccio / Batalla Astral.
  useEffect(() => {
    if (!estado) {
      fasePreviaRef.current = null;
      rondaPreviaRef.current = null;
      subfasePreviaRef.current = null;
      return;
    }

    const esSolar = esDia(estado);
    const subPrev = subfasePreviaRef.current;
    const rondaPrev = rondaPreviaRef.current;

    const dispararReloj = (
      desdeGrados: number,
      hastaGrados: number,
      horaTexto: string,
      subtitulo: string,
      esEquinoccio = false
    ) => {
      setRelojVisual({
        uid: Date.now() + Math.floor(Math.random() * 1000),
        desdeGrados,
        hastaGrados,
        horaTexto,
        subtitulo,
        esSolar,
        esEquinoccio,
      });
      if (timerRelojRef.current !== null) {
        window.clearTimeout(timerRelojRef.current);
      }
      timerRelojRef.current = window.setTimeout(() => setRelojVisual(null), 1980);
    };

    const dispararResplandor = (titulo: string, subtitulo: string) => {
      setResplandorAstral({
        uid: Date.now() + Math.floor(Math.random() * 1000),
        titulo,
        subtitulo,
      });
      if (timerAstralRef.current !== null) {
        window.clearTimeout(timerAstralRef.current);
      }
      timerAstralRef.current = window.setTimeout(() => setResplandorAstral(null), 2850);
    };

    // Inicio de fase (12:00) únicamente DESPUÉS de elegir el talismán
    if (
      subPrev === 'ELEGIR_TALISMAN' &&
      (estado.subfase === 'JUGANDO' || estado.subfase === 'DESCARTE')
    ) {
      dispararReloj(0, 0, '12:00', `${nombreFase(estado)} · Primeras 4 horas`);
    } else if (
      estado.subfase === 'EQUINOCCIO' &&
      subPrev !== 'EQUINOCCIO'
    ) {
      // 8 -> 12 + resplandor astral de Equinoccio (más ágil y épico)
      dispararReloj(240, 360, '12:00', '¡Equinoccio! Batalla Astral', true);
      dispararResplandor('¡EQUINOCCIO!', 'Se abre la Batalla Astral entre Legendarios');
      reproducirSonido('fase', prefs.sonidoActivo);
      narrarTexto('¡Equinoccio! Se abre la Batalla Astral entre Legendarios.', prefs.sonidoActivo);
    } else if (
      estado.subfase === 'BATALLA_CIELO' &&
      subPrev !== 'BATALLA_CIELO'
    ) {
      dispararResplandor('BATALLA ASTRAL', 'Kopos vs Neevas');
      reproducirSonido('talisman', prefs.sonidoActivo);
      narrarTexto('¡Comienza la Batalla Astral! Kopos contra Neevas.', prefs.sonidoActivo);
    } else if (
      rondaPrev !== null &&
      estado.ronda !== rondaPrev &&
      estado.subfase !== 'EQUINOCCIO' &&
      estado.subfase !== 'BATALLA_CIELO' &&
      estado.subfase !== 'FIN' &&
      estado.subfase !== 'ELEGIR_TALISMAN'
    ) {
      if (estado.ronda === 1) {
        dispararReloj(0, 120, '4:00', `${nombreFase(estado)} · +4 horas`);
      } else if (estado.ronda === 2) {
        dispararReloj(120, 240, '8:00', `${nombreFase(estado)} · Últimas 4 horas`);
      } else if (estado.ronda === 0) {
        dispararReloj(0, 0, '12:00', `${nombreFase(estado)} · Inicio de fase`);
      }
    }

    if (fasePreviaRef.current !== null && fasePreviaRef.current !== estado.fase) {
      setBannerFase({
        texto: `${nombreFase(estado)} · ${esSolar ? 'Fuego Solar' : 'Cristales Lunares'}`,
        esSolar,
      });
      narrarTexto(
        `${nombreFase(estado)}. ${esSolar ? 'Fuego Solar.' : 'Cristales Lunares.'}`,
        prefs.sonidoActivo
      );
      if (timerBannerRef.current !== null) {
        window.clearTimeout(timerBannerRef.current);
      }
      timerBannerRef.current = window.setTimeout(() => setBannerFase(null), 2400);
    }

    fasePreviaRef.current = estado.fase;
    rondaPreviaRef.current = estado.ronda;
    subfasePreviaRef.current = estado.subfase;
  }, [estado?.fase, estado?.ronda, estado?.subfase, estado?.empiezaDia, prefs.sonidoActivo]);

  // Registra el resultado de la partida una sola vez al llegar a FIN.
  useEffect(() => {
    if (!estado || estado.subfase !== 'FIN' || finRegistradoRef.current) return;
    finRegistradoRef.current = true;
    reproducirSonido(estado.ganador === 0 ? 'victoria' : 'derrota', prefs.sonidoActivo);
    narrarTexto(
      estado.ganador === 0
        ? '¡Victoria legendaria!'
        : estado.ganador === 1
          ? 'Has sido derrotado.'
          : 'Empate astral.',
      prefs.sonidoActivo
    );
    setStats((prev) => ({
      partidasJugadas: prev.partidasJugadas + 1,
      victorias: prev.victorias + (estado.ganador === 0 ? 1 : 0),
      derrotas: prev.derrotas + (estado.ganador === 1 ? 1 : 0),
      empates: prev.empates + (estado.ganador === 'empate' ? 1 : 0),
    }));
  }, [estado, prefs.sonidoActivo]);

  // Turno automático de la IA en tierra con breve pausa para legibilidad.
  useEffect(() => {
    if (!estado || estado.subfase !== 'JUGANDO' || estado.activo !== 1) return;

    if (timerIARef.current !== null) {
      window.clearTimeout(timerIARef.current);
    }

    const transcurridoDesdeAtaque = performance.now() - ultimoAtaqueMsRef.current;
    const esperaCombate =
      ultimoAtaqueMsRef.current > 0 ? Math.max(0, 4100 - transcurridoDesdeAtaque) : 0;
    const delayMs = Math.max(680, esperaCombate);

    timerIARef.current = window.setTimeout(() => {
      setEstado((prev) => {
        if (!prev || prev.subfase !== 'JUGANDO' || prev.activo !== 1) return prev;
        const next = clonarPartida(prev);
        limpiarAnimaciones(next);
        const resultado = ejecutarTurnoIA(next);
        if (resultado === 'accion') {
          avanzarTurno(next);
        }
        return next;
      });
    }, delayMs);

    return () => {
      if (timerIARef.current !== null) {
        window.clearTimeout(timerIARef.current);
        timerIARef.current = null;
      }
    };
  }, [
    estado?.subfase,
    estado?.activo,
    estado?.ronda,
    estado?.fase,
    estado?.turnoSeq,
    estado?.ataqueDirecto?.uid,
  ]);

  // La Batalla Astral ahora se juega en tiempo real dentro de AstralTennisBattle.

  const limpiarTimer = () => {
    if (timerIARef.current !== null) {
      window.clearTimeout(timerIARef.current);
      timerIARef.current = null;
    }
    if (timerRelojRef.current !== null) {
      window.clearTimeout(timerRelojRef.current);
      timerRelojRef.current = null;
    }
    if (timerAstralRef.current !== null) {
      window.clearTimeout(timerAstralRef.current);
      timerAstralRef.current = null;
    }
  };

  const iniciarNuevaPartida = (
    liderElegido: NombreLider = prefs.liderFavorito,
    mazoPersonalizado?: IdCarta[]
  ) => {
    limpiarTimer();
    finRegistradoRef.current = false;
    ultimoAtaqueMsRef.current = 0;
    setRelojVisual(null);
    setResplandorAstral(null);
    setArrastreMano(null);
    setInspeccionUnidad(null);
    setInspeccionCarta(null);
    setInspeccionTalisman(null);
    setPilaAbierta(null);
    setBandejaAbierta(false);
    setModo({ tipo: 'NINGUNO' });
    setPestana('mano');
    setCarrilDespliegue(1);
    setCubrirAlDesplegar(false);
    setRepartoVisto(false);
    setResucitarModal(null);
    setIntercambioModal(null);
    setEstado(crearNuevaPartida(liderElegido, mazoPersonalizado));
  };

  const actualizarPartida = (
    fn: (next: EstadoPartida) => boolean | void,
    opciones?: { avanzar?: boolean; sonido?: Parameters<typeof reproducirSonido>[0] }
  ) => {
    setEstado((prev) => {
      if (!prev) return prev;
      const next = clonarPartida(prev);
      limpiarAnimaciones(next);
      const resultado = fn(next);
      if (resultado === false) return prev;
      if (opciones?.avanzar) avanzarTurno(next);
      if (opciones?.sonido) reproducirSonido(opciones.sonido, prefs.sonidoActivo);
      return next;
    });
  };

  // Pantalla de inicio
  if (!estado) {
    return (
      <>
        <TitleScreen
          lider={prefs.liderFavorito}
          estilo={prefs.estilo}
          estadisticas={stats}
          onCambiarLider={(liderFavorito) => setPrefs((p) => ({ ...p, liderFavorito }))}
          onCambiarEstilo={(estilo: EstiloVisual) => setPrefs((p) => ({ ...p, estilo }))}
          onIniciar={(mazo) => iniciarNuevaPartida(prefs.liderFavorito, mazo)}
          onAbrirReglas={() => setReglasAbiertas(true)}
        />
        <RulesModal abierto={reglasAbiertas} onCerrar={() => setReglasAbiertas(false)} />
      </>
    );
  }

  const humano = estado.jugadores[0];
  const rival = estado.jugadores[1];
  const diaActual = esDia(estado);
  const faseIdx = estado.fase % 4;
  const claseTema = `${diaActual ? 'theme-day' : 'theme-night'} phase-${faseIdx} ${
    prefs.estilo === 'clasico' ? 'theme-classic' : 'theme-astro'
  }`;

  const imagenFondo = diaActual
    ? '/src/assets/images/pixel_arena_solar_1798404763071.jpg'
    : '/src/assets/images/pixel_arena_lunar_1798404763596.jpg';

  // Guía de turno clara y contextual
  const textoGuia = (): string => {
    if (estado.subfase !== 'JUGANDO') return estado.registro[0] ?? '';
    if (estado.activo === 1) return 'Turno del rival...';
    if (modo.tipo === 'ATACAR') {
      const atq = humano.soldados.find((s) => s.uid === modo.uidAtacante);
      if (atq && puedeAtacarObjetivoPorCarril(atq, rival, null)) {
        return `Carril ${nombreCarril(atq.carril)} despejado: ataca a un enemigo en alcance o directamente al castillo rival.`;
      }
      return atq
        ? `Atacando desde ${nombreCarril(atq.carril)}: elige un objetivo resaltado (puedes cambiar de carril o cruzar el puente por 1h).`
        : 'Elige un soldado o una defensa rival marcada en naranja.';
    }
    if (modo.tipo === 'CUBRIR') {
      return 'Mismo carril: cobertura total (6 PV, no ataca). Carril vecino a igual altura: presta escudo (+3, ataca libre).';
    }
    if (modo.tipo === 'UNIR_GEMELOS') {
      return 'Toca otro Arquero aliado despierto para unirlos en Arqueros gemelos (6 / 3+3).';
    }
    if (modo.tipo === 'DIVIDIR_GEMELOS') {
      return modo.primerObjetivoUid === undefined
        ? 'Arqueros gemelos (3+3): elige el 1º objetivo rival.'
        : 'Arqueros gemelos (3+3): elige el 2º objetivo rival.';
    }
    if (modo.tipo === 'LLUVIA_FLECHAS') {
      return 'Lluvia de flechas: elige el carril enemigo para infligir 2 de daño a todas sus unidades y defensas.';
    }
    if (modo.tipo === 'DESPLEGAR') {
      const nat = NATURALEZA_LIDER[humano.lider];
      if (modo.idCarta === 'guardian' && modo.entrarCubriendo) {
        return 'Guardián: toca al aliado al que deseas entrar cubriendo directamente.';
      }
      if (
        modo.idCarta === 'lancero' &&
        humano.soldados.some((s) => s.id === 'lancero' && !s.arquerosGemelos)
      ) {
        return 'Elige un carril (máx. 3 terrestres / 2 voladoras) o toca otro Arquero aliado para fusionarlo permanentemente.';
      }
      const extras = [
        modo.bonosAtq > 0 ? `+${modo.bonosAtq} ATQ` : '',
        modo.bonosDef > 0 ? `+${modo.bonosDef} ESC` : '',
      ].filter(Boolean);
      return `Elige un carril (máx. 3 terrestres / 2 voladoras) para desplegar ${nombreCarta(modo.idCarta, nat)}${
        extras.length ? ` (${extras.join(' · ')})` : ''
      }.`;
    }
    if (modo.tipo === 'CURAR_HADA') {
      return 'Curación de Hada (1h): toca un aliado herido para restaurar +2 PV.';
    }
    if (modo.tipo === 'HADA_SOPOR') {
      return modo.opcion === 'dormir_enemigo'
        ? 'Arrullo Lunar/Solar (1h): toca un enemigo despierto para dormirlo 2 rondas.'
        : 'Sueño Reparador (1h): toca un aliado despierto para dormirlo 1 ronda y curarlo +3 PV.';
    }
    if (modo.tipo === 'ARIETE') {
      return 'Ariete: elige la defensa rival (3 daño si está activa, o destruye si tiene 0 PV).';
    }
    if (modo.tipo === 'SOPOR') {
      return 'Canto de Sopor: toca un soldado rival despierto para dormirlo 2 rondas.';
    }
    if (modo.tipo === 'TRASCENDER_CARTA') {
      return 'Sello de Trascender: toca un soldado aliado para consagrarlo y que trascienda la fase.';
    }
    if (modo.tipo === 'TRIBUTO') return 'Toca una unidad aliada para aplicar la carta gratuita.';
    if (modo.tipo === 'HADA') {
      const id = humano.mano[modo.indiceMano];
      const reqBase = objetivosRequeridosHada(rival, id);
      const etiquetaColocar = `«Colocar ${nombreCarril(modo.carril ?? carrilDespliegue)}»`;
      if (reqBase === 0) {
        return `Hada: no hay enemigos en el campo. Pulsa ${etiquetaColocar} para confirmar su posición.`;
      }
      const req = modo.modoAtaque === 'uno' ? 1 : reqBase;
      const desc = req === 1 ? 'todo el daño (2) a 1 rival' : '1+1 de daño a 2 rivales';
      return `Hada: elige ${desc} (${modo.elegidos.length}/${req}) o pulsa ${etiquetaColocar}.`;
    }
    if (modo.tipo === 'JOYA' || modo.tipo === 'PRESTADA') {
      return 'Elige el objetivo para activar la joya (o cancela).';
    }
    if (modo.tipo === 'MARTILLO') {
      return 'Repara una defensa en 0 PV o recupera una joya gastada.';
    }
    if (modo.tipo === 'EDIFICIO') {
      return 'Elige el objetivo para la acción del edificio (o cancela).';
    }
    const puedeAlgo =
      humano.soldados.some((s) => puedeAtacar(estado, humano, s)) ||
      humano.mano.some((id) =>
        CARTAS[id].tipo === 'hada'
          ? puedeUsarHada(estado, humano, id)
          : CARTAS[id].tipo === 'especial'
            ? puedeUsarEspecial(estado, humano, id)
            : CARTAS[id].tipo !== 'tributo' &&
              CARTAS[id].coste <= humano.horas
      );
    return puedeAlgo
      ? 'Tu turno: toca una carta y elige carril, ataca, usa una habilidad o pasa.'
      : 'Sin acciones con coste disponibles. Pulsa «Pasar».';
  };

  // Atacante actual para el botón directo "Atacar pueblo rival"
  const atacanteSeleccionado =
    modo.tipo === 'ATACAR'
      ? humano.soldados.find((s) => s.uid === modo.uidAtacante) ?? null
      : null;
  const puedeAtacarPueblo = Boolean(
    atacanteSeleccionado &&
      puedeAtacar(estado, humano, atacanteSeleccionado) &&
      puedeAtacarObjetivoPorCarril(atacanteSeleccionado, rival, null)
  );
  const danioAlPueblo = atacanteSeleccionado
    ? ataqueEfectivoDe(estado, humano, atacanteSeleccionado)
    : 0;

  const obtenerGuardianParaCubrir = (carrilObjetivo: Carril = carrilDespliegue): string | undefined =>
    cubrirAlDesplegar
      ? humano.soldados.find(
          (s) =>
            s.id === 'guardian' &&
            s.turnosDormido === 0 &&
            !s.avanzado &&
            !s.cubriendoUid &&
            !s.prestandoEscudoUid &&
            Math.abs(s.carril - carrilObjetivo) <= 1
        )?.uid
      : undefined;

  const handleIniciarDespliegue = (indiceMano: number, idCarta: IdCarta) => {
    reproducirSonido('seleccionar', prefs.sonidoActivo);
    setInspeccionUnidad(null);
    setModo((prev) =>
      prev.tipo === 'DESPLEGAR' && prev.indiceMano === indiceMano
        ? { tipo: 'NINGUNO' }
        : { tipo: 'DESPLEGAR', indiceMano, idCarta, bonosAtq: 0, bonosDef: 0 }
    );
  };

  const handleAjustarBonoPreDespliegue = (tipo: 'aumento' | 'proteccion', delta: number) => {
    setModo((prev) => {
      if (prev.tipo !== 'DESPLEGAR') return prev;
      const maxRonda = Math.max(0, REGLAS.maxBonosTierraPorRonda - humano.bonosUsadosRonda);
      const dispAtq = humano.mano.filter((id) => id === 'aumento').length;
      const dispDef = humano.mano.filter((id) => id === 'proteccion').length;
      let nextAtq = prev.bonosAtq;
      let nextDef = prev.bonosDef;
      if (tipo === 'aumento') {
        if (delta > 0) {
          const cupo = maxRonda - nextDef;
          nextAtq = Math.min(dispAtq, cupo, nextAtq + 1);
        } else {
          nextAtq = Math.max(0, nextAtq - 1);
        }
      } else {
        if (delta > 0) {
          const cupo = maxRonda - nextAtq;
          nextDef = Math.min(dispDef, cupo, nextDef + 1);
        } else {
          nextDef = Math.max(0, nextDef - 1);
        }
      }
      if (nextAtq === prev.bonosAtq && nextDef === prev.bonosDef) return prev;
      reproducirSonido('seleccionar', prefs.sonidoActivo);
      return { ...prev, bonosAtq: nextAtq, bonosDef: nextDef };
    });
  };

  const handleDesplegarEnCarril = (carril: Carril) => {
    if (modo.tipo !== 'DESPLEGAR') return;
    setCarrilDespliegue(carril);
    const { indiceMano, idCarta, bonosAtq, bonosDef, uidAliadoCubrir } = modo;
    const def = CARTAS[idCarta];
    const bonos = bonosAtq > 0 || bonosDef > 0 ? { atq: bonosAtq, def: bonosDef } : undefined;
    if ((def.tipo === 'soldado' || def.tipo === 'hada') && !cupoLibreEnCarril(humano, idCarta, carril)) {
      const esAerea = esVoladora(idCarta);
      mostrarAviso(
        esAerea
          ? `Carril aéreo ${nombreCarril(carril)} lleno (máx. 2 voladoras).`
          : `Carril terrestre ${nombreCarril(carril)} lleno (máx. 3 unidades).`
      );
      return;
    }
    if (def.tipo === 'hada') {
      const req = objetivosRequeridosHada(rival, idCarta);
      reproducirSonido('seleccionar', prefs.sonidoActivo);
      setModo({
        tipo: 'HADA',
        indiceMano,
        elegidos: [],
        carril,
        bonosAtq,
        bonosDef,
        modoAtaque: req >= 2 ? 'dos' : 'uno',
      });
      return;
    }

    const uidGuardian = def.tipo === 'soldado' ? obtenerGuardianParaCubrir(carril) : undefined;
    setModo({ tipo: 'NINGUNO' });
    actualizarPartida(
      (next) =>
        invocarCarta(
          next,
          next.jugadores[0],
          indiceMano,
          carril,
          uidGuardian,
          bonos,
          uidAliadoCubrir
        ),
      { avanzar: true, sonido: 'invocar' }
    );
    setCubrirAlDesplegar(false);
  };

  const handleHadaSinAtacar = () => {
    if (modo.tipo !== 'HADA') return;
    const { indiceMano, carril, bonosAtq, bonosDef } = modo;
    const idHada = humano.mano[indiceMano];
    const carrilFinal = carril ?? carrilDespliegue;
    const uidGuardian = obtenerGuardianParaCubrir(carrilFinal);
    const bonos =
      (bonosAtq ?? 0) > 0 || (bonosDef ?? 0) > 0
        ? { atq: bonosAtq ?? 0, def: bonosDef ?? 0 }
        : undefined;
    setModo({ tipo: 'NINGUNO' });
    setInspeccionUnidad(null);
    actualizarPartida(
      (next) =>
        usarHada(next, next.jugadores[0], indiceMano, [], carrilFinal, uidGuardian, bonos, {
          saltarAtaque: true,
        }),
      { avanzar: true, sonido: 'curar' }
    );
    setCubrirAlDesplegar(false);
    narrarTexto(
      `${nombreCarta(idHada, NATURALEZA_LIDER[humano.lider])} se coloca en ${nombreCarril(carrilFinal)}.`,
      prefs.sonidoActivo
    );
  };

  const handleCambiarModoHada = (modoAtaque: 'uno' | 'dos') => {
    setModo((prev) =>
      prev.tipo === 'HADA' ? { ...prev, modoAtaque, elegidos: [] } : prev
    );
  };

  const handleToggleGuardianEntrarCubriendo = () => {
    reproducirSonido('seleccionar', prefs.sonidoActivo);
    setModo((prev) =>
      prev.tipo === 'DESPLEGAR' && prev.idCarta === 'guardian'
        ? { ...prev, entrarCubriendo: !prev.entrarCubriendo, uidAliadoCubrir: undefined }
        : prev
    );
  };

  const handleInvocarHadaDesdeCampeon = () => {
    if (!atacanteSeleccionado) return;
    const uidCamp = atacanteSeleccionado.uid;
    setModo({ tipo: 'NINGUNO' });
    setInspeccionUnidad(null);
    actualizarPartida(
      (next) => invocarHadaDesdeCampeon(next, next.jugadores[0], uidCamp),
      { avanzar: true, sonido: 'curar' }
    );
  };

  const handleUsarEspecial = (indiceMano: number, idCarta: IdCarta) => {
    setInspeccionUnidad(null);
    if (idCarta === 'ariete') {
      if (rival.defensas.length > 1) {
        reproducirSonido('seleccionar', prefs.sonidoActivo);
        setModo({ tipo: 'ARIETE', indiceMano });
      } else {
        setModo({ tipo: 'NINGUNO' });
        actualizarPartida((next) => usarAriete(next, next.jugadores[0], indiceMano), {
          avanzar: true,
          sonido: 'ataque',
        });
      }
      return;
    }
    if (idCarta === 'despojo') {
      setModo({ tipo: 'NINGUNO' });
      actualizarPartida((next) => usarDespojo(next, next.jugadores[0], indiceMano), {
        avanzar: true,
        sonido: 'ataque',
      });
      return;
    }
    if (idCarta === 'sopor') {
      reproducirSonido('seleccionar', prefs.sonidoActivo);
      setModo((prev) =>
        prev.tipo === 'SOPOR' && prev.indiceMano === indiceMano
          ? { tipo: 'NINGUNO' }
          : { tipo: 'SOPOR', indiceMano }
      );
      return;
    }
    if (idCarta === 'trascender_carta') {
      reproducirSonido('seleccionar', prefs.sonidoActivo);
      setModo((prev) =>
        prev.tipo === 'TRASCENDER_CARTA' && prev.indiceMano === indiceMano
          ? { tipo: 'NINGUNO' }
          : { tipo: 'TRASCENDER_CARTA', indiceMano }
      );
      return;
    }
    if (idCarta === 'intercambio') {
      reproducirSonido('seleccionar', prefs.sonidoActivo);
      setModo({ tipo: 'NINGUNO' });
      setIntercambioModal({ indiceManoEspecial: indiceMano, indiceManoDevolver: null });
    }
  };

  // Orin / Resucitadora seleccionados actualmente
  const orinSeleccionado =
    atacanteSeleccionado?.id === 'orin'
      ? obtenerOrinDisponible(humano, atacanteSeleccionado.uid)
      : null;
  const resucitadoraSeleccionada =
    atacanteSeleccionado?.id === 'resucitadora'
      ? obtenerResucitadoraDisponible(humano, atacanteSeleccionado.uid)
      : null;

  const handleLongPressUnidad = (jugadorIndice: 0 | 1, uid: string, esDefensa: boolean) => {
    setInspeccionTalisman(null);
    setInspeccionCarta(null);
    setInspeccionUnidad((prev) =>
      prev &&
      prev.jugadorIndice === jugadorIndice &&
      prev.uid === uid &&
      prev.esDefensa === esDefensa
        ? null
        : { jugadorIndice, uid, esDefensa }
    );
  };

  const handleClickUnidad = (jugadorIndice: 0 | 1, uid: string, esDefensa: boolean) => {
    // Permitir inspeccionar unidades enemigas al tocarlas en modo neutro (incluso fuera de turno)
    if (modo.tipo === 'NINGUNO' && jugadorIndice === 1) {
      handleLongPressUnidad(1, uid, esDefensa);
      return;
    }

    if (estado.subfase !== 'JUGANDO' || estado.activo !== 0) {
      return;
    }

    // 0. Guardián entra al campo cubriendo directamente a un aliado
    if (
      modo.tipo === 'DESPLEGAR' &&
      modo.idCarta === 'guardian' &&
      modo.entrarCubriendo &&
      jugadorIndice === 0 &&
      !esDefensa
    ) {
      const aliado = humano.soldados.find((s) => s.uid === uid);
      if (!aliado) return;
      if (aliado.cubriendoUid) {
        mostrarAviso('Ese Guardián ya está cubriendo a otro aliado.');
        return;
      }
      const { indiceMano, bonosAtq, bonosDef } = modo;
      const bonos = bonosAtq > 0 || bonosDef > 0 ? { atq: bonosAtq, def: bonosDef } : undefined;
      setModo({ tipo: 'NINGUNO' });
      setInspeccionUnidad(null);
      actualizarPartida(
        (next) =>
          invocarCarta(
            next,
            next.jugadores[0],
            indiceMano,
            aliado.carril,
            undefined,
            bonos,
            uid
          ),
        { avanzar: true, sonido: 'escudo' }
      );
      setCubrirAlDesplegar(false);
      return;
    }

    // 0a. Fusionar Arquero directo desde la mano con uno del campo (permanente)
    if (
      modo.tipo === 'DESPLEGAR' &&
      modo.idCarta === 'lancero' &&
      jugadorIndice === 0 &&
      !esDefensa
    ) {
      const aliado = humano.soldados.find((s) => s.uid === uid);
      if (aliado && aliado.id === 'lancero') {
        if (aliado.arquerosGemelos) {
          mostrarAviso('Esos Arqueros ya están fusionados permanentemente.');
          return;
        }
        if (humano.horas < CARTAS.lancero.coste) {
          mostrarAviso(`Necesitas ${CARTAS.lancero.coste}h para fusionar.`);
          return;
        }
        const idxMano = modo.indiceMano;
        setModo({ tipo: 'NINGUNO' });
        setInspeccionUnidad(null);
        actualizarPartida(
          (next) => fusionarArqueroDesdeMano(next, next.jugadores[0], idxMano, uid),
          { avanzar: true, sonido: 'invocar' }
        );
        return;
      }
    }

    // 0a2. Curar aliado +2 PV con habilidad de Hada voladora
    if (modo.tipo === 'CURAR_HADA' && jugadorIndice === 0 && !esDefensa) {
      const aliado = humano.soldados.find((s) => s.uid === uid);
      if (!aliado) return;
      if (aliado.pv >= pvMaxEfectivos(humano, aliado)) {
        mostrarAviso('Ese aliado ya tiene la vida al máximo.');
        return;
      }
      const uidHada = modo.uidHada;
      setModo({ tipo: 'NINGUNO' });
      setInspeccionUnidad(null);
      actualizarPartida(
        (next) => usarCurarHada(next, next.jugadores[0], uidHada, uid),
        { avanzar: true, sonido: 'curar' }
      );
      return;
    }

    // 0a3. Hada de sopor (Aurelia / Selena): dormir enemigo o dormir aliado para curarlo +3 PV
    if (modo.tipo === 'HADA_SOPOR') {
      if (modo.opcion === 'dormir_enemigo') {
        if (jugadorIndice !== 1 || esDefensa) {
          mostrarAviso('Elige una unidad enemiga despierta para dormirla.');
          return;
        }
        const enemigo = rival.soldados.find((s) => s.uid === uid);
        if (!enemigo || enemigo.turnosDormido > 0) {
          mostrarAviso('Esa unidad ya está dormida.');
          return;
        }
      } else {
        if (jugadorIndice !== 0 || esDefensa) {
          mostrarAviso('Elige una unidad aliada despierta para dormirla y curarla +3 PV.');
          return;
        }
        const aliado = humano.soldados.find((s) => s.uid === uid);
        if (!aliado || aliado.turnosDormido > 0) {
          mostrarAviso('Ese aliado ya está dormido.');
          return;
        }
      }
      const { uidHada, opcion } = modo;
      setModo({ tipo: 'NINGUNO' });
      setInspeccionUnidad(null);
      actualizarPartida(
        (next) => usarHadaSopor(next, next.jugadores[0], uidHada, uid, opcion),
        { avanzar: true, sonido: opcion === 'dormir_aliado' ? 'curar' : 'talisman' }
      );
      return;
    }

    // 0. Cubrir unidad aliada delante de otra (solo Guardián)
    if (modo.tipo === 'CUBRIR' && jugadorIndice === 0 && !esDefensa) {
      actualizarPartida(
        (next) => cubrirUnidadAliada(next, next.jugadores[0], modo.uidProtector, uid),
        { sonido: 'escudo' }
      );
      setInspeccionUnidad(null);
      setModo({ tipo: 'NINGUNO' });
      return;
    }

    // 0b. Unir dos Arqueros en Arqueros gemelos
    if (modo.tipo === 'UNIR_GEMELOS' && jugadorIndice === 0 && !esDefensa) {
      actualizarPartida(
        (next) => unirArquerosGemelos(next, next.jugadores[0], modo.uidOrigen, uid),
        { avanzar: false, sonido: 'invocar' }
      );
      setInspeccionUnidad(null);
      setModo({ tipo: 'NINGUNO' });
      return;
    }

    // 0c. Ariete contra defensa rival seleccionada
    if (modo.tipo === 'ARIETE' && jugadorIndice === 1 && esDefensa) {
      const idxAriete = modo.indiceMano;
      actualizarPartida(
        (next) => usarAriete(next, next.jugadores[0], idxAriete, uid),
        { avanzar: true, sonido: 'ataque' }
      );
      setInspeccionUnidad(null);
      setModo({ tipo: 'NINGUNO' });
      return;
    }

    // 0c2. Canto de Sopor (dormir enemigo 2 rondas)
    if (modo.tipo === 'SOPOR' && jugadorIndice === 1 && !esDefensa) {
      const idxSopor = modo.indiceMano;
      actualizarPartida(
        (next) => usarSopor(next, next.jugadores[0], idxSopor, uid),
        { avanzar: true, sonido: 'talisman' }
      );
      setInspeccionUnidad(null);
      setModo({ tipo: 'NINGUNO' });
      return;
    }

    // 0c3. Sello de Trascender (marcar aliado)
    if (modo.tipo === 'TRASCENDER_CARTA' && jugadorIndice === 0 && !esDefensa) {
      const idxTrasc = modo.indiceMano;
      actualizarPartida(
        (next) => usarTrascenderCarta(next, next.jugadores[0], idxTrasc, uid),
        { avanzar: true, sonido: 'curar' }
      );
      setInspeccionUnidad(null);
      setModo({ tipo: 'NINGUNO' });
      return;
    }

    // 0d. Ataque dividido 3+3 de Arqueros gemelos
    if (modo.tipo === 'DIVIDIR_GEMELOS' && jugadorIndice === 1) {
      if (modo.primerObjetivoUid === undefined) {
        reproducirSonido('seleccionar', prefs.sonidoActivo);
        setModo({ ...modo, primerObjetivoUid: uid });
        return;
      }
      if (modo.primerObjetivoUid === uid) {
        reproducirSonido('seleccionar', prefs.sonidoActivo);
        setModo({ ...modo, primerObjetivoUid: undefined });
        return;
      }
      const primero = modo.primerObjetivoUid;
      const uidAtacante = modo.uidAtacante;
      actualizarPartida(
        (next) => ejecutarAtaqueDivididoGemelos(next, next.jugadores[0], uidAtacante, primero, uid),
        { avanzar: true, sonido: 'ataque' }
      );
      setInspeccionUnidad(null);
      setModo({ tipo: 'NINGUNO' });
      return;
    }

    // 1. Aplicar carta gratuita de tributo
    if (modo.tipo === 'TRIBUTO' && jugadorIndice === 0) {
      actualizarPartida(
        (next) => usarTributoEnUnidad(next, next.jugadores[0], modo.indiceMano, uid),
        { sonido: 'escudo' }
      );
      setInspeccionUnidad(null);
      setModo({ tipo: 'NINGUNO' });
      return;
    }

    // 2. Seleccionar objetivos rivales para hada (2 a 1 enemigo o 1+1 a 2 enemigos)
    if (modo.tipo === 'HADA' && jugadorIndice === 1) {
      const idHada = humano.mano[modo.indiceMano];
      if (!objetivosRivalesHada(rival).some((u) => u.uid === uid)) return;
      const yaEsta = modo.elegidos.includes(uid);
      const nuevos = yaEsta
        ? modo.elegidos.filter((x) => x !== uid)
        : [...modo.elegidos, uid];
      const reqBase = objetivosRequeridosHada(rival, idHada);
      const req = modo.modoAtaque === 'uno' ? 1 : reqBase;
      if (nuevos.length >= req) {
        const carrilFinal = modo.carril ?? carrilDespliegue;
        const uidGuardian = obtenerGuardianParaCubrir(carrilFinal);
        const bonos =
          (modo.bonosAtq ?? 0) > 0 || (modo.bonosDef ?? 0) > 0
            ? { atq: modo.bonosAtq, def: modo.bonosDef }
            : undefined;
        actualizarPartida(
          (next) =>
            usarHada(next, next.jugadores[0], modo.indiceMano, nuevos, carrilFinal, uidGuardian, bonos),
          { avanzar: true, sonido: 'curar' }
        );
        narrarTexto(`${nombreCarta(idHada, NATURALEZA_LIDER[humano.lider])} entra al campo.`, prefs.sonidoActivo);
        setCubrirAlDesplegar(false);
        setInspeccionUnidad(null);
        setModo({ tipo: 'NINGUNO' });
      } else {
        setModo({ ...modo, elegidos: nuevos });
      }
      return;
    }

    // 3. Aplicar joya activa o prestada
    if (modo.tipo === 'JOYA' || modo.tipo === 'PRESTADA') {
      const prestada = modo.tipo === 'PRESTADA';
      actualizarPartida(
        (next) =>
          prestada
            ? usarHabilidadPrestada(next, next.jugadores[0], { uid })
            : usarJoyaActiva(next, next.jugadores[0], { uid }),
        { avanzar: true, sonido: 'talisman' }
      );
      setInspeccionUnidad(null);
      setModo({ tipo: 'NINGUNO' });
      return;
    }

    // 4. Aplicar Martillo de Orin a defensa
    if (modo.tipo === 'MARTILLO' && jugadorIndice === 0 && esDefensa) {
      actualizarPartida(
        (next) => usarMartilloOrin(next, next.jugadores[0], modo.uidOrin, { uidDefensa: uid }),
        { avanzar: true, sonido: 'escudo' }
      );
      setInspeccionUnidad(null);
      setModo({ tipo: 'NINGUNO' });
      return;
    }

    // 5. Aplicar acción de edificio del pueblo
    if (modo.tipo === 'EDIFICIO' && jugadorIndice === 0) {
      actualizarPartida(
        (next) => usarEdificioPueblo(next, next.jugadores[0], modo.accion, { uidUnidad: uid }),
        { avanzar: true, sonido: 'curar' }
      );
      setInspeccionUnidad(null);
      setModo({ tipo: 'NINGUNO' });
      return;
    }

    // 6. Ejecutar ataque sobre unidad rival (con explicación clara si no se puede)
    if (modo.tipo === 'ATACAR' && jugadorIndice === 1) {
      const atq = humano.soldados.find((s) => s.uid === modo.uidAtacante);
      const obj =
        rival.soldados.find((s) => s.uid === uid) ??
        rival.defensas.find((d) => d.uid === uid && d.pv > 0);
      if (!atq) return;
      if (atq.turnosDormido > 0) {
        mostrarAviso('Esta unidad está dormida y no puede atacar.');
        return;
      }
      if (atq.cubriendoUid) {
        mostrarAviso('Un Guardián cubriendo no puede atacar. Suelta la cobertura primero.');
        return;
      }
      if (atq.atacoEstaRonda) {
        mostrarAviso('Esta unidad ya actuó en esta ronda.');
        return;
      }
      if (humano.horas < REGLAS.costeAtacar) {
        mostrarAviso(`No tienes suficientes horas (requiere ${REGLAS.costeAtacar}h).`);
        return;
      }
      if (obj && esVoladora(obj.id) && !esUnidadADistancia(atq.id)) {
        mostrarAviso('No puedes dañar unidades voladoras con ataques cuerpo a cuerpo. Usa arqueros u hadas.');
        return;
      }
      if (obj && !puedeAtacarObjetivoPorCarril(atq, rival, uid)) {
        mostrarAviso('Objetivo fuera de alcance. Cambia de carril o cruza el puente (1h).');
        return;
      }
      actualizarPartida(
        (next) => ejecutarAtaque(next, next.jugadores[0], modo.uidAtacante, uid),
        { avanzar: true, sonido: 'ataque' }
      );
      setInspeccionUnidad(null);
      setModo({ tipo: 'NINGUNO' });
      return;
    }

    // 7. Seleccionar / deseleccionar soldado aliado (la descripción se abre solo al mantener pulsado)
    if (jugadorIndice === 0 && !esDefensa) {
      reproducirSonido('seleccionar', prefs.sonidoActivo);
      if (modo.tipo === 'ATACAR' && modo.uidAtacante === uid) {
        setModo({ tipo: 'NINGUNO' });
      } else {
        setModo({ tipo: 'ATACAR', uidAtacante: uid });
      }
      setInspeccionUnidad(null);
    }
  };

  const particulasOn = prefs.particulasActivas !== false;
  const reducirAnimOn = Boolean(prefs.reducirAnimaciones);
  const camaraDinamicaOn = prefs.camaraDinamica !== false;
  const brilloActual: BrilloEscena = prefs.brilloEscena ?? 'medio';
  const claseBrilloFondo =
    brilloActual === 'bajo'
      ? 'brightness-[0.6]'
      : brilloActual === 'alto'
        ? 'brightness-[0.9]'
        : 'brightness-[0.74]';

  return (
    <div
      className={`relative h-dvh overflow-hidden flex flex-col ${claseTema} ${
        particulasOn ? '' : 'eq-no-particles'
      } ${reducirAnimOn ? 'eq-reduce-motion' : ''} text-[var(--eq-text)]`}
    >
      {/* Fondo astrológico pixel art con brillo equilibrado según ajustes */}
      {prefs.estilo === 'astrologico' && (
        <>
          <div
            className={`fixed inset-0 bg-cover bg-center eq-pixelated pointer-events-none ${claseBrilloFondo} saturate-[0.96]`}
            style={{ backgroundImage: `url('${imagenFondo}')` }}
            aria-hidden="true"
          />
          <div
            className={`fixed inset-0 pointer-events-none ${
              diaActual
                ? 'bg-gradient-to-b from-[#2f183d]/62 via-[#301b0e]/46 to-[#24122e]/70'
                : 'bg-gradient-to-b from-[#101c4f]/64 via-[#181546]/48 to-[#0c163d]/72'
            }`}
            aria-hidden="true"
          />
          {particulasOn && (
            <div className="fixed inset-0 eq-starfield pointer-events-none opacity-65" aria-hidden="true" />
          )}
        </>
      )}

      {/* Barra superior ornamentada compacta y reactiva a la fase */}
      <header className="sticky top-0 z-20 shrink-0 eq-ornate-header flex items-center justify-between gap-2 px-2.5 md:px-4 py-1 bg-[#0d142b]/95">
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="eq-celestial-divider shrink-0" aria-hidden="true" />
          <span className="font-display text-sm sm:text-[15px] font-bold tracking-[0.14em] whitespace-nowrap shrink-0 text-[#fff6df] drop-shadow-[0_1px_6px_rgba(0,0,0,0.6)]">
            EQUINOX
          </span>
          <span className="eq-celestial-divider hidden sm:inline-block shrink-0" aria-hidden="true" />
          <span className="inline-flex sm:hidden items-center gap-1 text-[11px] font-semibold text-[var(--eq-text-muted)] whitespace-nowrap shrink-0 tabular-nums">
            {diaActual ? <Sun className="w-3.5 h-3.5 text-[var(--eq-accent)]" /> : <Moon className="w-3.5 h-3.5 text-[var(--eq-accent)]" />}
            R{estado.ronda + 1}/{REGLAS.rondasPorFase}
          </span>
          <span className="hidden sm:inline-flex items-center gap-1.5 text-[12px] font-semibold whitespace-nowrap shrink-0 tabular-nums">
            {diaActual ? <Sun className="w-3.5 h-3.5 text-[var(--eq-accent)]" /> : <Moon className="w-3.5 h-3.5 text-[var(--eq-accent)]" />}
            {nombreFase(estado)}
          </span>
          <span className="opacity-35 hidden sm:inline" aria-hidden="true">·</span>
          <span className="hidden sm:inline text-[12px] text-[var(--eq-text-muted)] whitespace-nowrap shrink-0 tabular-nums">
            Ronda {estado.ronda + 1}/{REGLAS.rondasPorFase}
          </span>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => setVista3D((v) => !v)}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11.5px] font-semibold bg-[var(--eq-accent)]/20 border border-[var(--eq-accent)]/50 hover:bg-[var(--eq-accent)]/30 whitespace-nowrap shrink-0 cursor-pointer"
            title={vista3D ? 'Cambiar a vista 2D' : 'Cambiar a vista 3D'}
          >
            {vista3D ? <LayoutGrid className="w-3.5 h-3.5" /> : <Box className="w-3.5 h-3.5" />}
            <span>{vista3D ? '2D' : '3D'}</span>
          </button>
          <button
            type="button"
            onClick={() => setReglasAbiertas(true)}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11.5px] font-medium hover:bg-white/10 whitespace-nowrap shrink-0 cursor-pointer"
            title="Reglamento"
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Reglas</span>
          </button>
          <button
            type="button"
            onClick={() => setRegistroAbierto(true)}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11.5px] font-medium hover:bg-white/10 whitespace-nowrap shrink-0 cursor-pointer"
            aria-label="Abrir registro de batalla"
            title="Registro de batalla"
          >
            <ScrollText className="w-3.5 h-3.5 text-[var(--eq-accent)]" />
            <span className="hidden sm:inline">Registro</span>
          </button>
          <button
            type="button"
            onClick={() => setAjustesAbiertos(true)}
            className="p-1.5 rounded-lg hover:bg-white/10 shrink-0 cursor-pointer"
            aria-label="Ajustes gráficos y rendimiento"
            title="Ajustes"
          >
            <SlidersHorizontal className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setPrefs((p) => ({ ...p, sonidoActivo: !p.sonidoActivo }))}
            className="p-1.5 rounded-lg hover:bg-white/10 shrink-0 cursor-pointer"
            aria-label={prefs.sonidoActivo ? 'Silenciar sonido' : 'Activar sonido'}
            title={prefs.sonidoActivo ? 'Silenciar sonido' : 'Activar sonido'}
          >
            {prefs.sonidoActivo ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={() => iniciarNuevaPartida()}
            className="p-1.5 rounded-lg hover:bg-white/10 shrink-0 cursor-pointer"
            aria-label="Reiniciar partida"
            title="Reiniciar partida"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              limpiarTimer();
              setEstado(null);
            }}
            className="p-1.5 rounded-lg hover:bg-white/10 shrink-0 cursor-pointer"
            aria-label="Volver al inicio"
            title="Volver al inicio"
          >
            <Home className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Mesa épica ajustada exactamente a 100dvh sin desborde vertical */}
      <main className="relative z-10 flex-1 min-h-0 w-full max-w-[1380px] mx-auto px-1.5 md:px-3 py-1 flex flex-col gap-1 overflow-hidden">
        {/* Barra superior (extremo rival) */}
        <PlayerInfoBar
          estado={estado}
          jugador={rival}
          esHumano={false}
          onAbrirPila={(tipo) => setPilaAbierta({ jugadorIndice: 1, tipo })}
          onLongPressTalisman={(nombre) => {
            setInspeccionUnidad(null);
            setInspeccionCarta(null);
            setInspeccionTalisman(nombre);
          }}
        />

        {/* Barra de prueba: PV y ubicación exacta de cada unidad/defensa enemiga */}
        {(() => {
          const natRival = NATURALEZA_LIDER[rival.lider];
          const enemigos = [
            ...rival.soldados.map((s) => ({
              uid: s.uid,
              id: s.id,
              nombre: s.nombrePropio ?? (s.arquerosGemelos ? 'Gemelos' : nombreCarta(s.id, natRival)),
              carril: s.carril,
              esDefensa: false,
              avanzado: Boolean(s.avanzado),
              pv: s.pv,
              pvMax: pvMaxEfectivos(rival, s),
              atq: ataqueEfectivoDe(estado, rival, s),
              escudo: s.escudo + (s.escudoPrestado ?? 0),
              dormido: s.turnosDormido > 0,
            })),
            ...rival.defensas
              .filter((d) => d.pv > 0)
              .map((d) => ({
                uid: d.uid,
                id: d.id,
                nombre: nombreCarta(d.id, natRival),
                carril: d.carril,
                esDefensa: true,
                avanzado: false,
                pv: d.pv,
                pvMax: pvMaxEfectivos(rival, d),
                atq: null as number | null,
                escudo: d.escudo,
                dormido: false,
              })),
          ].sort((a, b) => a.carril - b.carril || Number(a.esDefensa) - Number(b.esDefensa));

          if (enemigos.length === 0) return null;

          return (
            <div
              aria-label="Unidades y defensas del rival en el campo"
              className="w-full shrink-0 flex items-center gap-1 overflow-x-auto eq-scroll px-1.5 py-0.5 rounded-lg border border-[#fb7185]/45 bg-[#1a0b17]/94"
            >
              <span
                className="shrink-0 px-1.5 py-0.5 rounded border border-[#fb7185]/50 bg-[#be123c]/30 text-[8px] font-extrabold uppercase tracking-wider text-[#fecdd3]"
                title="Resumen de las cartas que el rival tiene ahora en el campo; toca cualquiera para ver sus detalles"
              >
                Rival
              </span>
              {enemigos.map((en) => {
                const pct = Math.max(0, Math.min(100, (en.pv / Math.max(1, en.pvMax)) * 100));
                const loc = en.carril === 0 ? 'Izq' : en.carril === 1 ? 'Cen' : 'Der';
                return (
                  <button
                    key={en.uid}
                    type="button"
                    onClick={() => handleLongPressUnidad(1, en.uid, en.esDefensa)}
                    className="shrink-0 flex items-center gap-1.5 px-1.5 py-0.5 rounded-lg border border-[#fb7185]/45 bg-[#290f20]/90 hover:border-[#fda4af] hover:bg-[#38142b] transition-colors cursor-pointer text-left"
                    title={`${en.nombre} · ${loc}${en.avanzado ? ' (Puente)' : en.esDefensa ? ' (Defensa)' : ''} · ${en.pv}/${en.pvMax} PV`}
                  >
                    <div className="w-5 h-5 rounded overflow-hidden border border-white/25 shrink-0 bg-black/40">
                      <CardArt id={en.id} naturalezaLider={natRival} />
                    </div>
                    <div className="flex flex-col min-w-[68px] max-w-[104px] leading-none gap-0.5">
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-[9.5px] font-bold text-[#fff1f2] truncate">
                          {en.nombre}
                        </span>
                        <span
                          className={`text-[8px] font-extrabold px-1 rounded shrink-0 ${
                            en.avanzado
                              ? 'bg-[#f59e0b]/30 text-[#fde68a]'
                              : en.esDefensa
                                ? 'bg-[#38bdf8]/25 text-[#bae6fd]'
                                : 'bg-white/12 text-[#e2e8f0]'
                          }`}
                        >
                          {loc}{en.avanzado ? '·P' : en.esDefensa ? '·D' : ''}
                        </span>
                      </div>
                      <div className="flex items-center gap-1">
                        <div className="flex-1 h-1.5 rounded-full bg-black/70 overflow-hidden">
                          <div
                            className={`h-full transition-all duration-200 ${
                              pct > 50 ? 'bg-[#fb7185]' : pct > 25 ? 'bg-[#f59e0b]' : 'bg-[#ef4444]'
                            }`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span className="text-[8.5px] font-extrabold tabular-nums text-[#ffe4e6] shrink-0">
                          {en.pv}/{en.pvMax}
                        </span>
                        {en.atq !== null && (
                          <span className="text-[8.5px] font-bold tabular-nums text-[#ffd166] shrink-0">
                            ⚔{en.atq}
                          </span>
                        )}
                        {en.escudo > 0 && (
                          <span className="text-[8.5px] font-bold tabular-nums text-[#93c5fd] shrink-0">
                            🛡{en.escudo}
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          );
        })()}

        {/* Tablero unificado cara a cara: Vista 3D por defecto o 2D clásica */}
        {vista3D ? (
          arena3DMontada ? (
          <Arena3D
            estado={estado}
            modo={modo}
            textoGuia={textoGuia()}
            puedeAtacarPueblo={puedeAtacarPueblo}
            danioAlPueblo={danioAlPueblo}
            orinDisponible={Boolean(orinSeleccionado)}
            resucitadoraDisponible={Boolean(resucitadoraSeleccionada)}
            puedeUsarMartillo={Boolean(
              orinSeleccionado &&
                estado.activo === 0 &&
                humano.horas >= REGLAS.costeHabilidad &&
                (humano.defensas.some((d) => d.pv <= 0) ||
                  joyasRecuperables(estado, humano).length > 0)
            )}
            puedeUsarResucitadora={Boolean(
              resucitadoraSeleccionada &&
                puedeUsarHadaSopor(estado, humano, resucitadoraSeleccionada.uid)
            )}
            puedeCurarHadaSeleccionado={Boolean(
              atacanteSeleccionado &&
                puedeCurarConHada(estado, humano, atacanteSeleccionado.uid)
            )}
            onIniciarCurarHada={() => {
              if (!atacanteSeleccionado) return;
              if (!puedeCurarConHada(estado, humano, atacanteSeleccionado.uid)) {
                mostrarAviso('No hay aliados heridos o faltan horas (1h).');
                return;
              }
              reproducirSonido('seleccionar', prefs.sonidoActivo);
              setModo({ tipo: 'CURAR_HADA', uidHada: atacanteSeleccionado.uid });
            }}
            onIniciarHadaSoporEnemigo={() => {
              if (!resucitadoraSeleccionada) return;
              if (!rival.soldados.some((s) => s.turnosDormido === 0)) {
                mostrarAviso('No hay enemigos despiertos para dormir.');
                return;
              }
              reproducirSonido('seleccionar', prefs.sonidoActivo);
              setModo({
                tipo: 'HADA_SOPOR',
                uidHada: resucitadoraSeleccionada.uid,
                opcion: 'dormir_enemigo',
              });
            }}
            onIniciarHadaSoporAliado={() => {
              if (!resucitadoraSeleccionada) return;
              if (!humano.soldados.some((s) => s.turnosDormido === 0)) {
                mostrarAviso('No hay aliados despiertos para dormir y curar.');
                return;
              }
              reproducirSonido('seleccionar', prefs.sonidoActivo);
              setModo({
                tipo: 'HADA_SOPOR',
                uidHada: resucitadoraSeleccionada.uid,
                opcion: 'dormir_aliado',
              });
            }}
            onAvisoAccion={mostrarAviso}
            puedeSacrificarSeleccionado={Boolean(
              atacanteSeleccionado &&
                estado.activo === 0 &&
                estado.subfase === 'JUGANDO' &&
                humano.horas < REGLAS.horasMaximas
            )}
            puedeCubrirSeleccionado={Boolean(
              atacanteSeleccionado &&
                atacanteSeleccionado.id === 'guardian' &&
                estado.activo === 0 &&
                estado.subfase === 'JUGANDO' &&
                atacanteSeleccionado.turnosDormido === 0 &&
                humano.soldados.some((s) =>
                  puedeCubrir(estado, humano, atacanteSeleccionado.uid, s.uid)
                )
            )}
            puedeUnirGemelosSeleccionado={Boolean(
              atacanteSeleccionado &&
                atacanteSeleccionado.id === 'lancero' &&
                !atacanteSeleccionado.arquerosGemelos &&
                estado.activo === 0 &&
                estado.subfase === 'JUGANDO' &&
                atacanteSeleccionado.turnosDormido === 0 &&
                humano.soldados.some((s) => puedeUnirArqueros(estado, humano, atacanteSeleccionado.uid, s.uid))
            )}
            puedeDividirGemelosSeleccionado={Boolean(
              atacanteSeleccionado &&
                atacanteSeleccionado.arquerosGemelos &&
                puedeAtacar(estado, humano, atacanteSeleccionado)
            )}
            puedeInvocarHadaSeleccionado={Boolean(
              atacanteSeleccionado &&
                puedeCampeonInvocarHada(estado, humano, atacanteSeleccionado.uid)
            )}
            onInvocarHadaCampeon={handleInvocarHadaDesdeCampeon}
            onCambiarModoHada={handleCambiarModoHada}
            onHadaSinAtacar={handleHadaSinAtacar}
            onToggleGuardianEntrarCubriendo={handleToggleGuardianEntrarCubriendo}
            onSacrificarSeleccionado={() => {
              if (!atacanteSeleccionado) return;
              const uidSac = atacanteSeleccionado.uid;
              setModo({ tipo: 'NINGUNO' });
              setInspeccionUnidad((prev) => (prev?.uid === uidSac ? null : prev));
              actualizarPartida(
                (next) => sacrificarUnidad(next, next.jugadores[0], uidSac),
                { avanzar: false, sonido: 'sacrificio' }
              );
            }}
            onIniciarCubrirSeleccionado={() => {
              if (!atacanteSeleccionado) return;
              reproducirSonido('seleccionar', prefs.sonidoActivo);
              setModo({ tipo: 'CUBRIR', uidProtector: atacanteSeleccionado.uid });
            }}
            onDejarDeCubrir={(uidProtector) => {
              actualizarPartida(
                (next) => dejarDeCubrir(next, next.jugadores[0], uidProtector),
                { avanzar: false, sonido: 'seleccionar' }
              );
            }}
            onIniciarUnirGemelosSeleccionado={() => {
              if (!atacanteSeleccionado) return;
              reproducirSonido('seleccionar', prefs.sonidoActivo);
              setModo({ tipo: 'UNIR_GEMELOS', uidOrigen: atacanteSeleccionado.uid });
            }}
            onIniciarDividirGemelosSeleccionado={() => {
              if (!atacanteSeleccionado) return;
              reproducirSonido('seleccionar', prefs.sonidoActivo);
              setModo({ tipo: 'DIVIDIR_GEMELOS', uidAtacante: atacanteSeleccionado.uid });
            }}
            onIniciarLluviaFlechas={() => {
              if (!atacanteSeleccionado) return;
              reproducirSonido('seleccionar', prefs.sonidoActivo);
              setModo({ tipo: 'LLUVIA_FLECHAS', uidAtacante: atacanteSeleccionado.uid });
            }}
            onLluviaFlechasEnCarril={(carril) => {
              if (modo.tipo !== 'LLUVIA_FLECHAS') return;
              const uidAtq = modo.uidAtacante;
              const hayEnemigos =
                rival.soldados.some((s) => s.carril === carril) ||
                rival.defensas.some((d) => d.pv > 0 && d.carril === carril);
              if (!hayEnemigos) {
                mostrarAviso('No hay enemigos en ese carril para la Lluvia de flechas.');
                return;
              }
              actualizarPartida(
                (next) => ejecutarLluviaFlechasGemelos(next, next.jugadores[0], uidAtq, carril),
                { avanzar: true, sonido: 'ataque' }
              );
              setInspeccionUnidad(null);
              setModo({ tipo: 'NINGUNO' });
            }}
            onCambiarCarril={(uid, nuevoCarril) => {
              const unit = humano.soldados.find((s) => s.uid === uid);
              if (unit && unit.carril !== nuevoCarril && !cupoLibreEnCarril(humano, unit.id, nuevoCarril)) {
                mostrarAviso(
                  esVoladora(unit.id)
                    ? `Carril aéreo ${nombreCarril(nuevoCarril)} lleno (máx. 2 voladoras).`
                    : `Carril terrestre ${nombreCarril(nuevoCarril)} lleno (máx. 3 unidades).`
                );
                return;
              }
              actualizarPartida(
                (next) => cambiarCarrilUnidad(next, next.jugadores[0], uid, nuevoCarril),
                { avanzar: false, sonido: 'seleccionar' }
              );
            }}
            onCruzarPuente={(uid) => {
              actualizarPartida(
                (next) => cruzarPuenteUnidad(next, next.jugadores[0], uid),
                { avanzar: false, sonido: 'seleccionar' }
              );
            }}
            onClickMartillo={() => {
              if (!orinSeleccionado) return;
              reproducirSonido('seleccionar', prefs.sonidoActivo);
              setModo({ tipo: 'MARTILLO', uidOrin: orinSeleccionado.uid });
            }}
            onClickResucitadora={() => {
              if (!resucitadoraSeleccionada) return;
              reproducirSonido('seleccionar', prefs.sonidoActivo);
              setModo({
                tipo: 'HADA_SOPOR',
                uidHada: resucitadoraSeleccionada.uid,
                opcion: rival.soldados.some((s) => s.turnosDormido === 0)
                  ? 'dormir_enemigo'
                  : 'dormir_aliado',
              });
            }}
            onClickUnidad={handleClickUnidad}
            onLongPressUnidad={handleLongPressUnidad}
            onClickPuebloRival={() => {
              if (modo.tipo === 'DIVIDIR_GEMELOS') {
                if (modo.primerObjetivoUid === undefined) {
                  reproducirSonido('seleccionar', prefs.sonidoActivo);
                  setModo({ ...modo, primerObjetivoUid: null });
                  return;
                }
                const primero = modo.primerObjetivoUid;
                const uidAtacante = modo.uidAtacante;
                actualizarPartida(
                  (next) =>
                    ejecutarAtaqueDivididoGemelos(next, next.jugadores[0], uidAtacante, primero, null),
                  { avanzar: true, sonido: 'ataque' }
                );
                setInspeccionUnidad(null);
                setModo({ tipo: 'NINGUNO' });
                return;
              }
              if (modo.tipo !== 'ATACAR') return;
              const atq = humano.soldados.find((s) => s.uid === modo.uidAtacante);
              if (atq && !puedeAtacarObjetivoPorCarril(atq, rival, null)) {
                mostrarAviso('No puedes atacar el castillo mientras haya una defensa operativa en tu carril.');
                return;
              }
              if (humano.horas < REGLAS.costeAtacar) {
                mostrarAviso(`Necesitas ${REGLAS.costeAtacar}h para atacar el castillo.`);
                return;
              }
              actualizarPartida(
                (next) => ejecutarAtaque(next, next.jugadores[0], modo.uidAtacante, null),
                { avanzar: true, sonido: 'ataque' }
              );
              setInspeccionUnidad(null);
              setModo({ tipo: 'NINGUNO' });
            }}
            onIniciarEdificio={(accion: AccionPueblo) => {
              setInspeccionUnidad(null);
              if (accion === 'reclutar' || accion === 'entregar_torre') {
                setModo({ tipo: 'NINGUNO' });
                actualizarPartida(
                  (next) => usarEdificioPueblo(next, next.jugadores[0], accion, {}),
                  { avanzar: true, sonido: 'invocar' }
                );
                return;
              }
              setModo((prev) =>
                prev.tipo === 'EDIFICIO' && prev.accion === accion
                  ? { tipo: 'NINGUNO' }
                  : { tipo: 'EDIFICIO', accion }
              );
            }}
            onRevivirEnEdificio={(idCarta) => {
              actualizarPartida(
                (next) => usarEdificioPueblo(next, next.jugadores[0], 'revivir', { idCarta }),
                { avanzar: true, sonido: 'curar' }
              );
              setModo({ tipo: 'NINGUNO' });
            }}
            onRecuperarJoyaEnEdificio={(claveJoya: ClaveJoya) => {
              actualizarPartida(
                (next) => usarEdificioPueblo(next, next.jugadores[0], 'reparar', { claveJoya }),
                { avanzar: true, sonido: 'talisman' }
              );
              setModo({ tipo: 'NINGUNO' });
            }}
            onSeleccionarTributo={(indice) => {
              reproducirSonido('seleccionar', prefs.sonidoActivo);
              setInspeccionUnidad(null);
              setModo((prev) =>
                prev.tipo === 'TRIBUTO' && prev.indiceMano === indice
                  ? { tipo: 'NINGUNO' }
                  : { tipo: 'TRIBUTO', indiceMano: indice }
              );
            }}
            onCancelarModo={() => setModo({ tipo: 'NINGUNO' })}
            onDesplegarEnCarril={handleDesplegarEnCarril}
            onAjustarBonoPreDespliegue={handleAjustarBonoPreDespliegue}
            onPasarTurno={() => {
              setInspeccionUnidad(null);
              setModo({ tipo: 'NINGUNO' });
              actualizarPartida((next) => pasarRonda(next, next.jugadores[0]));
            }}
            particulasActivas={particulasOn}
            reducirAnimaciones={reducirAnimOn}
            brilloEscena={brilloActual}
            barajaAbierta={bandejaAbierta}
            camaraDinamica={camaraDinamicaOn}
            pausado={modalPantallaCompleta}
            onToggleCamaraDinamica={() =>
              setPrefs((p) => ({ ...p, camaraDinamica: p.camaraDinamica === false }))
            }
          />
          ) : (
            <div
              className="relative flex-1 min-h-0 w-full rounded-2xl overflow-hidden border border-[#e2c680]/30 bg-[#0d1633]"
              aria-hidden="true"
            />
          )
        ) : (
        <div className="flex-1 min-h-0 w-full overflow-y-auto eq-scroll rounded-2xl">
        <UnifiedArena
          estado={estado}
          modo={modo}
          textoGuia={textoGuia()}
          puedeAtacarPueblo={puedeAtacarPueblo}
          danioAlPueblo={danioAlPueblo}
          orinDisponible={Boolean(orinSeleccionado)}
          resucitadoraDisponible={Boolean(resucitadoraSeleccionada)}
          puedeUsarMartillo={Boolean(
            orinSeleccionado &&
              estado.activo === 0 &&
              humano.horas >= REGLAS.costeHabilidad &&
              (humano.defensas.some((d) => d.pv <= 0) ||
                joyasRecuperables(estado, humano).length > 0)
          )}
          puedeUsarResucitadora={Boolean(
            resucitadoraSeleccionada &&
              puedeUsarHadaSopor(estado, humano, resucitadoraSeleccionada.uid)
          )}
          puedeSacrificarSeleccionado={Boolean(
            atacanteSeleccionado &&
              estado.activo === 0 &&
              estado.subfase === 'JUGANDO' &&
              humano.horas < REGLAS.horasMaximas
          )}
          puedeCubrirSeleccionado={Boolean(
            atacanteSeleccionado &&
              atacanteSeleccionado.id === 'guardian' &&
              estado.activo === 0 &&
              estado.subfase === 'JUGANDO' &&
              atacanteSeleccionado.turnosDormido === 0 &&
              humano.soldados.some((s) =>
                puedeCubrir(estado, humano, atacanteSeleccionado.uid, s.uid)
              )
          )}
          puedeUnirGemelosSeleccionado={Boolean(
            atacanteSeleccionado &&
              atacanteSeleccionado.id === 'lancero' &&
              !atacanteSeleccionado.arquerosGemelos &&
              estado.activo === 0 &&
              estado.subfase === 'JUGANDO' &&
              atacanteSeleccionado.turnosDormido === 0 &&
              humano.soldados.some((s) => puedeUnirArqueros(estado, humano, atacanteSeleccionado.uid, s.uid))
          )}
          puedeDividirGemelosSeleccionado={Boolean(
            atacanteSeleccionado &&
              atacanteSeleccionado.arquerosGemelos &&
              puedeAtacar(estado, humano, atacanteSeleccionado)
          )}
          puedeInvocarHadaSeleccionado={Boolean(
            atacanteSeleccionado &&
              puedeCampeonInvocarHada(estado, humano, atacanteSeleccionado.uid)
          )}
          onInvocarHadaCampeon={handleInvocarHadaDesdeCampeon}
          onCambiarModoHada={handleCambiarModoHada}
          onHadaSinAtacar={handleHadaSinAtacar}
          onToggleGuardianEntrarCubriendo={handleToggleGuardianEntrarCubriendo}
          arrastreMano={arrastreMano}
          inspeccionUnidad={inspeccionUnidad}
          onCerrarInspeccionUnidad={() => setInspeccionUnidad(null)}
          onSacrificarSeleccionado={() => {
            if (!atacanteSeleccionado) return;
            const uidSac = atacanteSeleccionado.uid;
            setModo({ tipo: 'NINGUNO' });
            setInspeccionUnidad((prev) => (prev?.uid === uidSac ? null : prev));
            actualizarPartida(
              (next) => sacrificarUnidad(next, next.jugadores[0], uidSac),
              { avanzar: false, sonido: 'sacrificio' }
            );
          }}
          onIniciarCubrirSeleccionado={() => {
            if (!atacanteSeleccionado) return;
            reproducirSonido('seleccionar', prefs.sonidoActivo);
            setModo({ tipo: 'CUBRIR', uidProtector: atacanteSeleccionado.uid });
          }}
          onIniciarUnirGemelosSeleccionado={() => {
            if (!atacanteSeleccionado) return;
            reproducirSonido('seleccionar', prefs.sonidoActivo);
            setModo({ tipo: 'UNIR_GEMELOS', uidOrigen: atacanteSeleccionado.uid });
          }}
          onIniciarDividirGemelosSeleccionado={() => {
            if (!atacanteSeleccionado) return;
            reproducirSonido('seleccionar', prefs.sonidoActivo);
            setModo({ tipo: 'DIVIDIR_GEMELOS', uidAtacante: atacanteSeleccionado.uid });
          }}
          onIniciarLluviaFlechas={() => {
            if (!atacanteSeleccionado) return;
            reproducirSonido('seleccionar', prefs.sonidoActivo);
            setModo({ tipo: 'LLUVIA_FLECHAS', uidAtacante: atacanteSeleccionado.uid });
          }}
          onLluviaFlechasEnCarril={(carril) => {
            if (modo.tipo !== 'LLUVIA_FLECHAS') return;
            const uidAtq = modo.uidAtacante;
            const hayEnemigos =
              rival.soldados.some((s) => s.carril === carril) ||
              rival.defensas.some((d) => d.pv > 0 && d.carril === carril);
            if (!hayEnemigos) {
              mostrarAviso('No hay enemigos en ese carril para la Lluvia de flechas.');
              return;
            }
            actualizarPartida(
              (next) => ejecutarLluviaFlechasGemelos(next, next.jugadores[0], uidAtq, carril),
              { avanzar: true, sonido: 'ataque' }
            );
            setInspeccionUnidad(null);
            setModo({ tipo: 'NINGUNO' });
          }}
          onIniciarCubrirUnidad={(uidProtector) => {
            reproducirSonido('seleccionar', prefs.sonidoActivo);
            setModo({ tipo: 'CUBRIR', uidProtector });
          }}
          onIniciarUnirGemelos={(uidOrigen) => {
            reproducirSonido('seleccionar', prefs.sonidoActivo);
            setModo({ tipo: 'UNIR_GEMELOS', uidOrigen });
          }}
          onUnirArqueros={(uidOrigen, uidDestino) => {
            setModo({ tipo: 'NINGUNO' });
            actualizarPartida(
              (next) => unirArquerosGemelos(next, next.jugadores[0], uidOrigen, uidDestino),
              { avanzar: false, sonido: 'invocar' }
            );
          }}
          onCubrirUnidad={(uidProtector, uidCubierta) => {
            setModo({ tipo: 'NINGUNO' });
            actualizarPartida(
              (next) => cubrirUnidadAliada(next, next.jugadores[0], uidProtector, uidCubierta),
              { avanzar: false, sonido: 'escudo' }
            );
          }}
          onDejarDeCubrir={(uidProtector) => {
            actualizarPartida(
              (next) => dejarDeCubrir(next, next.jugadores[0], uidProtector),
              { avanzar: false, sonido: 'seleccionar' }
            );
          }}
          onSoltarCartaMano={(indiceMano, idCarta) => {
            setArrastreMano(null);
            setModo({ tipo: 'NINGUNO' });
            const def = CARTAS[idCarta];
            if (def.tipo === 'hada') {
              const req = objetivosRequeridosHada(rival, idCarta);
              setModo({
                tipo: 'HADA',
                indiceMano,
                elegidos: [],
                carril: carrilDespliegue,
                modoAtaque: req >= 2 ? 'dos' : 'uno',
              });
              return;
            }
            if (idCarta === 'ariete') {
              if (rival.defensas.length > 1) {
                reproducirSonido('seleccionar', prefs.sonidoActivo);
                setModo({ tipo: 'ARIETE', indiceMano });
              } else {
                actualizarPartida((next) => usarAriete(next, next.jugadores[0], indiceMano), {
                  avanzar: true,
                  sonido: 'ataque',
                });
              }
              return;
            }
            const uidGuardian = obtenerGuardianParaCubrir();
            actualizarPartida(
              (next) => invocarCarta(next, next.jugadores[0], indiceMano, carrilDespliegue, uidGuardian),
              {
                avanzar: true,
                sonido: 'invocar',
              }
            );
            setCubrirAlDesplegar(false);
          }}
          onAtacarPorArrastre={(uidAtacante, uidObjetivo) => {
            setModo({ tipo: 'NINGUNO' });
            actualizarPartida(
              (next) => ejecutarAtaque(next, next.jugadores[0], uidAtacante, uidObjetivo),
              { avanzar: true, sonido: 'ataque' }
            );
          }}
          onSacrificarUnidad={(uidSac) => {
            setModo((prev) =>
              (prev.tipo === 'ATACAR' && prev.uidAtacante === uidSac) ||
              (prev.tipo === 'CUBRIR' && prev.uidProtector === uidSac) ||
              (prev.tipo === 'MARTILLO' && prev.uidOrin === uidSac) ||
              (prev.tipo === 'RESUCITAR' && prev.uidResucitadora === uidSac)
                ? { tipo: 'NINGUNO' }
                : prev
            );
            actualizarPartida(
              (next) => sacrificarUnidad(next, next.jugadores[0], uidSac),
              { avanzar: false, sonido: 'sacrificio' }
            );
          }}
          onClickUnidad={handleClickUnidad}
          onLongPressUnidad={handleLongPressUnidad}
          onClickPuebloRival={() => {
            if (modo.tipo === 'DIVIDIR_GEMELOS') {
              if (modo.primerObjetivoUid === undefined) {
                reproducirSonido('seleccionar', prefs.sonidoActivo);
                setModo({ ...modo, primerObjetivoUid: null });
                return;
              }
              const primero = modo.primerObjetivoUid;
              const uidAtacante = modo.uidAtacante;
              actualizarPartida(
                (next) =>
                  ejecutarAtaqueDivididoGemelos(next, next.jugadores[0], uidAtacante, primero, null),
                { avanzar: true, sonido: 'ataque' }
              );
              setInspeccionUnidad(null);
              setModo({ tipo: 'NINGUNO' });
              return;
            }
            if (modo.tipo !== 'ATACAR') return;
            actualizarPartida(
              (next) => ejecutarAtaque(next, next.jugadores[0], modo.uidAtacante, null),
              { avanzar: true, sonido: 'ataque' }
            );
            setInspeccionUnidad(null);
            setModo({ tipo: 'NINGUNO' });
          }}
          onIniciarEdificio={(accion: AccionPueblo) => {
            setInspeccionUnidad(null);
            if (accion === 'reclutar' || accion === 'entregar_torre') {
              setModo({ tipo: 'NINGUNO' });
              actualizarPartida(
                (next) => usarEdificioPueblo(next, next.jugadores[0], accion, {}),
                { avanzar: true, sonido: 'invocar' }
              );
              return;
            }
            setModo((prev) =>
              prev.tipo === 'EDIFICIO' && prev.accion === accion
                ? { tipo: 'NINGUNO' }
                : { tipo: 'EDIFICIO', accion }
            );
          }}
          onRevivirEnEdificio={(idCarta) => {
            actualizarPartida(
              (next) => usarEdificioPueblo(next, next.jugadores[0], 'revivir', { idCarta }),
              { avanzar: true, sonido: 'curar' }
            );
            setModo({ tipo: 'NINGUNO' });
          }}
          onRecuperarJoyaEnEdificio={(claveJoya: ClaveJoya) => {
            actualizarPartida(
              (next) => usarEdificioPueblo(next, next.jugadores[0], 'reparar', { claveJoya }),
              { avanzar: true, sonido: 'talisman' }
            );
            setModo({ tipo: 'NINGUNO' });
          }}
          onClickMartillo={() => {
            if (!orinSeleccionado) return;
            reproducirSonido('seleccionar', prefs.sonidoActivo);
            setModo({ tipo: 'MARTILLO', uidOrin: orinSeleccionado.uid });
          }}
          onClickMartilloUnidad={(uidOrin) => {
            reproducirSonido('seleccionar', prefs.sonidoActivo);
            setModo({ tipo: 'MARTILLO', uidOrin });
          }}
          onClickResucitadora={() => {
            if (!resucitadoraSeleccionada) return;
            reproducirSonido('seleccionar', prefs.sonidoActivo);
            setModo({
              tipo: 'HADA_SOPOR',
              uidHada: resucitadoraSeleccionada.uid,
              opcion: rival.soldados.some((s) => s.turnosDormido === 0)
                ? 'dormir_enemigo'
                : 'dormir_aliado',
            });
          }}
          onClickResucitadoraUnidad={(uidResucitadora) => {
            reproducirSonido('seleccionar', prefs.sonidoActivo);
            setModo({
              tipo: 'HADA_SOPOR',
              uidHada: uidResucitadora,
              opcion: rival.soldados.some((s) => s.turnosDormido === 0)
                ? 'dormir_enemigo'
                : 'dormir_aliado',
            });
          }}
          onSeleccionarTributo={(indice) => {
            reproducirSonido('seleccionar', prefs.sonidoActivo);
            setInspeccionUnidad(null);
            setModo((prev) =>
              prev.tipo === 'TRIBUTO' && prev.indiceMano === indice
                ? { tipo: 'NINGUNO' }
                : { tipo: 'TRIBUTO', indiceMano: indice }
            );
          }}
          onLongPressCarta={(id) => {
            setInspeccionTalisman(null);
            setInspeccionUnidad(null);
            setInspeccionCarta(id);
          }}
          onCancelarModo={() => setModo({ tipo: 'NINGUNO' })}
          onDesplegarEnCarril={handleDesplegarEnCarril}
          onAjustarBonoPreDespliegue={handleAjustarBonoPreDespliegue}
          onPasarTurno={() => {
            setInspeccionUnidad(null);
            setModo({ tipo: 'NINGUNO' });
            actualizarPartida((next) => pasarRonda(next, next.jugadores[0]));
          }}
          particulasActivas={particulasOn}
          brilloEscena={brilloActual}
        />
        </div>
        )}

        {/* Submenú flotante de recuperación de joyas cuando el Martillo está activo */}
        {modo.tipo === 'MARTILLO' && (
          <div className="eq-info-bar w-full rounded-xl px-3 py-2 flex flex-wrap items-center justify-between gap-2 eq-anim-enter">
            <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold">
              <Hammer className="w-3.5 h-3.5 text-[var(--eq-accent)]" />
              Martillo de {nombreCarta('orin', NATURALEZA_LIDER[humano.lider])}: toca una defensa rota en el tablero o recupera una joya gastada.
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              {joyasRecuperables(estado, humano).map((clave) => (
                <button
                  key={clave}
                  type="button"
                  onClick={() => {
                    actualizarPartida(
                      (next) =>
                        usarMartilloOrin(next, next.jugadores[0], modo.uidOrin, {
                          claveJoya: clave,
                        }),
                      { avanzar: true, sonido: 'talisman' }
                    );
                    setModo({ tipo: 'NINGUNO' });
                  }}
                  className="px-2.5 py-1 rounded-lg bg-[#2f63a8] hover:bg-[#3c78c7] text-white text-[11px] font-semibold cursor-pointer"
                >
                  Recuperar {clave.replace('-', ' · ')}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setModo({ tipo: 'NINGUNO' })}
                className="px-2.5 py-1 rounded-lg border border-[var(--eq-border-strong)] text-[11px] font-semibold cursor-pointer"
              >
                Cancelar
              </button>
            </div>
          </div>
        )}

        {/* Barra inferior (extremo del jugador con Medallón de Talismán y botones de Joyas) */}
        <div className="relative shrink-0">
        <PlayerInfoBar
          estado={estado}
          jugador={humano}
          esHumano={true}
          modoJoyaActivo={modo.tipo === 'JOYA'}
          modoPrestadaActivo={modo.tipo === 'PRESTADA'}
          onAbrirPila={(tipo) => setPilaAbierta({ jugadorIndice: 0, tipo })}
          onClickJoyaActiva={() => {
            if (!humano.talismanActivo) return;
            const clave = claveJoyaDe(estado, humano.talismanActivo);
            const obj = objetivosDeHabilidadJoya(estado, humano, clave);
            if (obj.instantaneo) {
              setModo({ tipo: 'NINGUNO' });
              actualizarPartida(
                (next) => usarJoyaActiva(next, next.jugadores[0], {}),
                { avanzar: true, sonido: 'talisman' }
              );
              return;
            }
            setModo((prev) => (prev.tipo === 'JOYA' ? { tipo: 'NINGUNO' } : { tipo: 'JOYA' }));
          }}
          onClickHabilidadPrestada={() => {
            if (!humano.habilidadPrestada) return;
            const obj = objetivosDeHabilidadJoya(estado, humano, humano.habilidadPrestada);
            if (obj.instantaneo) {
              setModo({ tipo: 'NINGUNO' });
              actualizarPartida(
                (next) => usarHabilidadPrestada(next, next.jugadores[0], {}),
                { avanzar: true, sonido: 'talisman' }
              );
              return;
            }
            setModo((prev) =>
              prev.tipo === 'PRESTADA' ? { tipo: 'NINGUNO' } : { tipo: 'PRESTADA' }
            );
          }}
          onLongPressTalisman={(nombre) => {
            setInspeccionUnidad(null);
            setInspeccionCarta(null);
            setInspeccionTalisman(nombre);
          }}
        />
          {/* Detalles de unidad aliada superpuestos sobre el apartado de joyas propias (se puede cerrar) */}
          {(() => {
            const uidSel =
              modo.tipo === 'ATACAR' || modo.tipo === 'DIVIDIR_GEMELOS'
                ? modo.uidAtacante
                : modo.tipo === 'CUBRIR'
                  ? modo.uidProtector
                  : null;
            if (!uidSel) return null;
            const sel = humano.soldados.find((s) => s.uid === uidSel);
            if (!sel) return null;
            const atqBase = sel.arquerosGemelos
              ? REGLAS.ataqueArquerosGemelos
              : CARTAS[sel.id].ataque ?? 0;
            const bonoFase = bonoFaseDeLider(estado, humano);
            const bonoAries =
              humano.talismanActivo === 'Aries' && !humano.primerAtaqueAriesUsado
                ? REGLAS.bonoAriesPrimerAtaque
                : 0;
            const atqSel = ataqueEfectivoDe(estado, humano, sel);
            const pvMaxSel = pvMaxEfectivos(humano, sel);
            const nombreSel =
              sel.nombrePropio ??
              (sel.arquerosGemelos
                ? 'Arqueros gemelos'
                : nombreCarta(sel.id, NATURALEZA_LIDER[humano.lider]));
            const desgloseAtq: string[] = [`Base ${atqBase}`];
            if (sel.bonusAtaque > 0) desgloseAtq.push(`+${sel.bonusAtaque}`);
            if (bonoFase > 0) desgloseAtq.push(`+${bonoFase}F`);
            if (bonoAries > 0) desgloseAtq.push(`+${bonoAries}A`);
            const pvBase = sel.pvMaxBase || CARTAS[sel.id].pv || 1;
            const bonoLeo = humano.talismanActivo === 'Leo' ? REGLAS.bonoLeoPvSoldado : 0;
            const bonoCob =
              sel.id === 'guardian' && sel.cubriendoUid ? REGLAS.bonoGuardianCubriendo : 0;
            const totalProt =
              sel.escudo + (sel.escudoPrestado ?? 0) + sel.mantoTrascender;
            const estadoTexto = sel.cubriendoUid
              ? 'Cubriendo'
              : sel.prestandoEscudoUid
                ? 'Prestando +3'
                : sel.avanzado
                  ? 'Avanzado'
                  : sel.turnosDormido > 0
                    ? 'Dormido'
                    : 'Listo';
            return (
              <div className="eq-info-bar eq-ornate-frame absolute left-0 right-0 sm:left-auto sm:right-auto sm:inset-x-0 bottom-0 z-30 rounded-xl border border-[#e2c680]/75 bg-[#0b152b]/97 px-2.5 py-1.5 text-[#f8f5ec] shadow-[0_10px_28px_rgba(0,0,0,0.82)] flex flex-wrap items-center justify-between gap-2 eq-anim-enter">
                <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 min-w-0 flex-1 text-[10.5px] sm:text-[11px] tabular-nums">
                  <div className="flex items-center gap-1 min-w-0">
                    <span className="font-display text-[12.5px] font-bold text-[#ffe8ad] truncate">
                      {nombreSel}
                    </span>
                    <span className="text-[10px] font-bold text-[#93c5fd] shrink-0">
                      ({nombreCarril(sel.carril)})
                    </span>
                  </div>
                  <span className="rounded-md bg-[#2b150c]/90 border border-[#f59e0b]/45 px-1.5 py-0.5 font-extrabold text-[#ffcb6b]">
                    ⚔ {atqSel}
                    <span className="ml-1 font-medium text-[9px] text-[#fde68a]/80 hidden md:inline">
                      {desgloseAtq.join(' ')}
                    </span>
                  </span>
                  <span
                    className={`rounded-md px-1.5 py-0.5 font-extrabold border ${
                      sel.pv === 1
                        ? 'bg-[#450a0a]/95 border-[#f87171] text-[#fecaca] eq-low-hp-blink'
                        : 'bg-[#0d2a1f]/90 border-[#4ade80]/40 text-[#86efac]'
                    }`}
                  >
                    ♥ {sel.pv}/{pvMaxSel}
                    <span className="ml-1 font-medium text-[9px] opacity-80 hidden lg:inline">
                      Base {pvBase}
                      {bonoLeo > 0 ? ` +${bonoLeo}L` : ''}
                      {bonoCob > 0 ? ` +${bonoCob}C` : ''}
                    </span>
                  </span>
                  {(totalProt > 0 || sel.inmune || sel.trasciende) && (
                    <span className="inline-flex flex-wrap items-center gap-1 rounded-md bg-[#0b2540]/90 border border-[#38bdf8]/45 px-1.5 py-0.5 text-[9.5px] font-bold">
                      {sel.escudo > 0 && <span className="text-[#93c5fd]">Esc +{sel.escudo}</span>}
                      {(sel.escudoPrestado ?? 0) > 0 && <span className="text-[#67e8f9]">Prest +{sel.escudoPrestado}</span>}
                      {sel.mantoTrascender > 0 && <span className="text-[#e9d5ff]">Manto +{sel.mantoTrascender}</span>}
                      {sel.trasciende && <span className="text-[#fde047]">★</span>}
                      {sel.inmune && <span className="text-[#5eead4]">◎</span>}
                    </span>
                  )}
                  <span className="text-[10px] text-[#cbd5e1] font-semibold">
                    {estadoTexto}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setModo({ tipo: 'NINGUNO' })}
                  aria-label="Cerrar detalles de unidad"
                  title="Cerrar"
                  className="inline-flex items-center justify-center w-6 h-6 rounded-lg border border-white/25 bg-white/10 hover:bg-white/22 text-[#fff8e8] shrink-0 cursor-pointer transition-colors"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })()}
        </div>

      </main>

      {/* Dock flotante siempre anclado al pulgar derecho (fuera del stacking context de main) */}
      <ActionTray
        estado={estado}
        humano={humano}
        abierta={bandejaAbierta}
        pestana={pestana}
        onToggleAbierta={() => setBandejaAbierta((v) => !v)}
        onCerrar={() => setBandejaAbierta(false)}
        onCambiarPestana={setPestana}
        modo={modo}
        carrilDespliegue={carrilDespliegue}
        onCambiarCarrilDespliegue={setCarrilDespliegue}
        cubrirAlDesplegar={cubrirAlDesplegar}
        onToggleCubrirAlDesplegar={() => setCubrirAlDesplegar((v) => !v)}
        onIniciarDespliegue={handleIniciarDespliegue}
        onUsarEspecial={handleUsarEspecial}
        onAjustarBonoPreDespliegue={handleAjustarBonoPreDespliegue}
        onAplicarJoyaEnDescarte={(idCarta, prestada) => {
          setModo({ tipo: 'NINGUNO' });
          actualizarPartida(
            (next) =>
              prestada
                ? usarHabilidadPrestada(next, next.jugadores[0], { idCarta })
                : usarJoyaActiva(next, next.jugadores[0], { idCarta }),
            { avanzar: true, sonido: 'curar' }
          );
        }}
        onLongPressCarta={(id) => {
          setInspeccionTalisman(null);
          setInspeccionUnidad(null);
          setInspeccionCarta(id);
        }}
        onIniciarArrastreMano={(indiceMano, id) => setArrastreMano({ indiceMano, id })}
        onTerminarArrastreMano={() => setArrastreMano(null)}
        onAvisoAccion={mostrarAviso}
      />

      {/* Menú flotante para Mazo restante y Descarte (sin ocupar espacio en mesa) */}
      <DeckModal
        abierto={pilaAbierta}
        jugador={pilaAbierta ? estado.jugadores[pilaAbierta.jugadorIndice] : null}
        onCerrar={() => setPilaAbierta(null)}
        onLongPressCarta={(id) => {
          setInspeccionTalisman(null);
          setInspeccionUnidad(null);
          setInspeccionCarta(id);
        }}
      />

      {/* Descripción flotante compacta para cartas fuera del campo (mano, mazo, descarte o botones de pueblo) */}
      {inspeccionCarta && (() => {
        const def = CARTAS[inspeccionCarta];
        const nat = NATURALEZA_LIDER[humano.lider];
        const nombreVisible = nombreCarta(def.id, nat);
        return (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/68 eq-anim-fade"
            onClick={() => setInspeccionCarta(null)}
          >
            <div
              className="eq-board-panel w-full max-w-[340px] rounded-2xl bg-[var(--eq-surface-elevated)] text-[var(--eq-text)] p-3.5 shadow-2xl eq-anim-enter"
              role="dialog"
              aria-label={`Descripción de ${nombreVisible}`}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-2.5">
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`w-14 h-14 rounded-xl overflow-hidden border-2 shrink-0 ${
                      def.id === 'campeon'
                        ? 'eq-card-cat-campeon'
                        : def.id === 'lancero' || def.id === 'guardian'
                          ? 'eq-card-cat-comun'
                          : def.tipo === 'defensa'
                            ? 'eq-card-cat-defensa'
                            : def.id === 'ariete' ||
                                def.id === 'orin' ||
                                def.id === 'resucitadora' ||
                                def.tipo === 'hada'
                              ? 'eq-card-cat-especial'
                              : nat === 'Día'
                                ? 'eq-card-solar'
                                : 'eq-card-lunar'
                    }`}
                  >
                    <CardArt id={def.id} naturalezaLider={nat} />
                  </div>
                  <div className="min-w-0">
                    <div className="font-display text-base font-bold leading-tight truncate">
                      {nombreVisible}
                    </div>
                    <div className="text-[12px] text-[var(--eq-text-muted)] tabular-nums mt-0.5">
                      {def.tipo === 'soldado'
                        ? `${def.coste}h · ATQ ${def.ataque} · PV ${def.pv}`
                        : def.tipo === 'defensa'
                          ? `Defensa · ${def.coste}h · PV ${def.pv}`
                          : def.tipo === 'hada'
                            ? `Hada (${def.raza}) · ${def.coste}h`
                            : def.tipo === 'especial'
                              ? `Especial · ${def.coste}h`
                              : 'Potenciador gratuito (0h)'}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setInspeccionCarta(null)}
                  aria-label="Cerrar descripción"
                  className="p-1 rounded-md hover:bg-white/15 shrink-0 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="mt-2.5 text-[12.5px] leading-relaxed text-[var(--eq-text-muted)]">
                {def.descripcion}
              </p>
            </div>
          </div>
        );
      })()}

      {/* Descripción flotante del talismán (sin desplazar el tablero) */}
      {inspeccionTalisman && (() => {
        const t = TALISMANES[inspeccionTalisman];
        return (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/68 eq-anim-fade"
            onClick={() => setInspeccionTalisman(null)}
          >
            <div
              className="eq-board-panel w-full max-w-[400px] rounded-2xl bg-[var(--eq-surface-elevated)] text-[var(--eq-text)] p-4 shadow-2xl eq-anim-enter"
              role="dialog"
              aria-label={`Descripción del talismán ${t.nombre}`}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <TalismanCrest nombre={t.nombre} esSolar={diaActual} tamano="sm" />
                  <div className="min-w-0">
                    <div className="font-display text-base font-bold leading-tight">
                      {t.nombre}
                    </div>
                    <div className="text-[11px] text-[var(--eq-text-muted)]">
                      Tributo: {t.tributoPorTurno === 'aumento' ? 'Ataque' : 'Protección'}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setInspeccionTalisman(null)}
                  aria-label="Cerrar descripción del talismán"
                  className="p-1 rounded-md hover:bg-white/15 shrink-0 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="mt-3 space-y-1.5 text-[12px] text-[var(--eq-text-muted)] leading-snug">
                <p><strong className="text-[var(--eq-text)]">Pasivo:</strong> {t.pasivoDescripcion}</p>
                <p><strong className="text-[#ffd87a]">Solar:</strong> {t.solarDescripcion}</p>
                <p><strong className="text-[#9ee0ff]">Lunar:</strong> {t.lunarDescripcion}</p>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Ficha flotante de unidad/defensa en campo para vista 3D (al tocar IA Campo o enemigo) */}
      {vista3D && inspeccionUnidad && (() => {
        const jugInsp = estado.jugadores[inspeccionUnidad.jugadorIndice];
        const natInsp = NATURALEZA_LIDER[jugInsp.lider];
        const esRivalInsp = inspeccionUnidad.jugadorIndice === 1;
        const unidadInsp = inspeccionUnidad.esDefensa
          ? jugInsp.defensas.find((d) => d.uid === inspeccionUnidad.uid)
          : jugInsp.soldados.find((s) => s.uid === inspeccionUnidad.uid);
        if (!unidadInsp) return null;
        const def = CARTAS[unidadInsp.id];
        const esSoldado = !inspeccionUnidad.esDefensa && 'bonusAtaque' in unidadInsp;
        const soldadoInsp = esSoldado ? unidadInsp : null;
        const nombreVisible =
          soldadoInsp?.nombrePropio ??
          (soldadoInsp?.arquerosGemelos
            ? 'Arqueros gemelos'
            : nombreCarta(unidadInsp.id, natInsp));
        const pvMaxInsp = pvMaxEfectivos(jugInsp, unidadInsp);
        const atqInsp = soldadoInsp ? ataqueEfectivoDe(estado, jugInsp, soldadoInsp) : null;
        const escTotal = unidadInsp.escudo + (soldadoInsp?.escudoPrestado ?? 0);
        const locTxt = `${nombreCarril(unidadInsp.carril)}${
          soldadoInsp?.avanzado ? ' · Puente' : inspeccionUnidad.esDefensa ? ' · Defensa' : ''
        }`;

        const estados: string[] = [];
        if (soldadoInsp) {
          if (soldadoInsp.turnosDormido > 0) estados.push(`Dormido (${soldadoInsp.turnosDormido})`);
          if (soldadoInsp.cubriendoUid) estados.push('Cubriendo aliado');
          if (soldadoInsp.prestandoEscudoUid) estados.push('Prestando escudo (+3)');
          if (soldadoInsp.inmune) estados.push('Inmune');
          if (soldadoInsp.trasciende) estados.push('Trasciende');
          if (soldadoInsp.mantoTrascender > 0) estados.push(`Manto +${soldadoInsp.mantoTrascender}`);
        }

        const baseAtq = soldadoInsp
          ? soldadoInsp.arquerosGemelos
            ? REGLAS.ataqueArquerosGemelos
            : def.ataque ?? 0
          : 0;
        const bFase = bonoFaseDeLider(estado, jugInsp);
        const bAries =
          jugInsp.talismanActivo === 'Aries' && !jugInsp.primerAtaqueAriesUsado
            ? REGLAS.bonoAriesPrimerAtaque
            : 0;
        const partesAtq = [`Base ${baseAtq}`];
        if (soldadoInsp && soldadoInsp.bonusAtaque > 0) partesAtq.push(`+${soldadoInsp.bonusAtaque} bono`);
        if (bFase > 0) partesAtq.push(`+${bFase} fase`);
        if (bAries > 0) partesAtq.push(`+${bAries} Aries`);

        const basePv = unidadInsp.pvMaxBase || def.pv || 1;
        const bTauro = def.tipo === 'defensa' && jugInsp.talismanActivo === 'Tauro' ? REGLAS.bonoTauroPvDefensa : 0;
        const bLeo = def.tipo === 'soldado' && jugInsp.talismanActivo === 'Leo' ? REGLAS.bonoLeoPvSoldado : 0;
        const bCob =
          soldadoInsp && soldadoInsp.id === 'guardian' && soldadoInsp.cubriendoUid
            ? REGLAS.bonoGuardianCubriendo
            : 0;
        const partesPv = [`Base ${basePv}`];
        if (bTauro > 0) partesPv.push(`+${bTauro} Tauro`);
        if (bLeo > 0) partesPv.push(`+${bLeo} Leo`);
        if (bCob > 0) partesPv.push(`+${bCob} cub.`);

        return (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/62 eq-anim-fade"
            onClick={() => setInspeccionUnidad(null)}
          >
            <div
              role="dialog"
              aria-label={`Descripción de ${nombreVisible}`}
              onClick={(e) => e.stopPropagation()}
              className={`eq-board-panel w-full max-w-[350px] rounded-2xl border-2 p-3.5 shadow-2xl eq-anim-enter ${
                esRivalInsp
                  ? 'border-[#fb7185] bg-[#240d1b]/98 text-[#fff1f2]'
                  : 'border-[#38bdf8] bg-[#0b1933]/98 text-[#ebf4ff]'
              }`}
            >
              <div className="flex items-start justify-between gap-2.5">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-14 h-14 rounded-xl overflow-hidden border-2 border-white/30 shrink-0 bg-black/40">
                    <CardArt id={def.id} naturalezaLider={natInsp} />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span
                        className={`text-[9px] font-extrabold uppercase tracking-wider px-1.5 py-0.5 rounded ${
                          esRivalInsp
                            ? 'bg-[#be123c]/60 text-[#fecdd3]'
                            : 'bg-[#0369a1]/60 text-[#bae6fd]'
                        }`}
                      >
                        {esRivalInsp ? 'Enemigo' : 'Aliado'}
                      </span>
                      <span className="text-[10px] font-semibold text-[#fde68a]">
                        {locTxt}
                      </span>
                    </div>
                    <div className="font-display text-base font-bold leading-tight truncate mt-0.5">
                      {nombreVisible}
                    </div>
                    <div className="text-[11px] opacity-80 tabular-nums">
                      Coste {def.coste}h · {def.tipo === 'defensa' ? 'Defensa' : 'Soldado'}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setInspeccionUnidad(null)}
                  aria-label="Cerrar descripción"
                  className="p-1 rounded-md hover:bg-white/15 shrink-0 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="mt-3 space-y-1.5 text-[11.5px] tabular-nums">
                <div className="flex items-center justify-between gap-2 rounded-lg bg-black/38 border border-[#4ade80]/35 px-2.5 py-1.5">
                  <span className="font-extrabold text-[#86efac]">
                    PV {unidadInsp.pv}/{pvMaxInsp}
                  </span>
                  <span className="text-[10px] opacity-85 truncate">{partesPv.join(' · ')}</span>
                </div>
                {atqInsp !== null && (
                  <div className="flex items-center justify-between gap-2 rounded-lg bg-black/38 border border-[#fbbf24]/35 px-2.5 py-1.5">
                    <span className="font-extrabold text-[#ffcb6b]">ATQ {atqInsp}</span>
                    <span className="text-[10px] opacity-85 truncate">{partesAtq.join(' · ')}</span>
                  </div>
                )}
                {escTotal > 0 && (
                  <div className="flex items-center justify-between gap-2 rounded-lg bg-black/38 border border-[#38bdf8]/40 px-2.5 py-1.5">
                    <span className="font-extrabold text-[#93c5fd]">Escudo +{escTotal}</span>
                    <span className="text-[10px] opacity-85">
                      {unidadInsp.escudo > 0 ? `Propio +${unidadInsp.escudo}` : ''}
                      {unidadInsp.escudo > 0 && (soldadoInsp?.escudoPrestado ?? 0) > 0 ? ' · ' : ''}
                      {(soldadoInsp?.escudoPrestado ?? 0) > 0 ? `Prestado +${soldadoInsp?.escudoPrestado}` : ''}
                    </span>
                  </div>
                )}
              </div>

              {estados.length > 0 && (
                <div className="mt-2 text-[10.5px] font-bold text-[#fde047] leading-snug">
                  {estados.join(' · ')}
                </div>
              )}

              <p className="mt-2.5 pt-2 border-t border-white/15 text-[12.5px] leading-relaxed opacity-92">
                {def.descripcion}
              </p>
            </div>
          </div>
        );
      })()}

      {/* Modales de flujo de partida */}
      <GameModals
        estado={estado}
        resucitarModal={resucitarModal}
        mostrarRepartoAnimado={!repartoVisto}
        onTerminarReparto={() => setRepartoVisto(true)}
        onElegirInicial={(id) => {
          actualizarPartida((next) => {
            if (!tomarCartaDelMazo(next.jugadores[0], id)) return false;
            iniciarRonda(next);
          }, { sonido: 'invocar' });
        }}
        onDescartar={(indice) => {
          actualizarPartida((next) => {
            const ok = descartarCarta(next, next.jugadores[0], indice);
            if (!ok) return false;
            if (cartasSobrantes(next.jugadores[0]) <= 0) {
              next.subfase = 'JUGANDO';
            }
          });
        }}
        onElegirTalisman={(nombre: NombreTalisman) => {
          actualizarPartida((next) => {
            if (!elegirTalisman(next, next.jugadores[0], nombre)) return false;
            next.activo = next.primeroEnFase;
            next.subfase =
              cartasSobrantes(next.jugadores[0]) > 0 ? 'DESCARTE' : 'JUGANDO';
          }, { sonido: 'talisman' });
        }}
        onResolverEquinoccio={(signo: SignoEquinoccio) => {
          actualizarPartida((next) => {
            resolverEquinoccio(next, signo);
          }, { sonido: 'fase' });
        }}
        onResolverPptCielo={(signo: SignoPpt) => {
          actualizarPartida((next) => {
            resolverPptBatallaCielo(next, signo);
          }, { sonido: 'ppt_golpe' });
        }}
        sonidoActivo={prefs.sonidoActivo}
        reducirAnimaciones={prefs.reducirAnimaciones}
        onCartaCielo={(id) => {
          actualizarPartida(
            (next) => {
              const j = next.jugadores[0];
              const idx = j.mano.indexOf(id);
              if (idx < 0) return false;
              j.mano.splice(idx, 1);
              return true;
            },
            { sonido: 'escudo' }
          );
        }}
        onGolpeCielo={(objetivo) => {
          actualizarPartida(
            (next) => golpearEnCielo(next, next.jugadores[0], objetivo),
            { sonido: 'choque_astral' }
          );
        }}
        onFinalizarBatallaAstral={(resultado) => {
          actualizarPartida(
            (next) => {
              const res = finalizarBatallaAstralRealTime(next, resultado);
              return Boolean(res);
            },
            { sonido: 'explosion_astro' }
          );
        }}
        onToggleResucitar={(id) => {
          setResucitarModal((prev) => {
            if (!prev) return null;
            const ya = prev.elegidos.includes(id);
            if (ya) {
              return { ...prev, elegidos: prev.elegidos.filter((x) => x !== id) };
            }
            const max = Math.min(2, REGLAS.maxSoldados - humano.soldados.length);
            if (prev.elegidos.length >= max) return prev;
            return { ...prev, elegidos: [...prev.elegidos, id] };
          });
        }}
        onConfirmarResucitar={() => {
          if (!resucitarModal) return;
          const { uid, elegidos } = resucitarModal;
          setResucitarModal(null);
          setModo({ tipo: 'NINGUNO' });
          actualizarPartida(
            (next) => usarHabilidadResucitadora(next, next.jugadores[0], uid, elegidos),
            { avanzar: true, sonido: 'curar' }
          );
        }}
        onCancelarResucitar={() => setResucitarModal(null)}
        onReiniciar={() => iniciarNuevaPartida()}
        onVolverInicio={() => {
          limpiarTimer();
          setEstado(null);
        }}
      />

      <RulesModal abierto={reglasAbiertas} onCerrar={() => setReglasAbiertas(false)} />

      {/* Aviso flotante que se desvanece explicando por qué no se puede realizar una acción */}
      {avisoAccion && (
        <div
          key={avisoAccion.uid}
          role="status"
          aria-live="polite"
          className="eq-toast-fade fixed top-16 left-1/2 z-[70] pointer-events-none max-w-[min(460px,calc(100vw-28px))] rounded-xl border border-[#f87171]/80 bg-[#2a0f18]/96 px-4 py-2 text-center text-[12.5px] font-bold text-[#ffe4e6] shadow-[0_12px_30px_rgba(0,0,0,0.72)]"
        >
          {avisoAccion.texto}
        </div>
      )}

      {/* Modal del Registro de batalla accesible directamente desde la barra superior */}
      {registroAbierto && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/72 eq-anim-fade"
          onClick={() => setRegistroAbierto(false)}
        >
          <div
            className="eq-board-panel eq-ornate-frame w-full max-w-[440px] max-h-[75dvh] rounded-2xl bg-[var(--eq-surface-elevated)] text-[var(--eq-text)] p-4 flex flex-col gap-2.5 shadow-2xl eq-anim-enter"
            role="dialog"
            aria-label="Registro de batalla"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-[var(--eq-border)]/60 shrink-0">
              <div className="flex items-center gap-2">
                <ScrollText className="w-4 h-4 text-[var(--eq-accent)]" />
                <h2 className="font-display text-base font-bold">Registro de batalla</h2>
              </div>
              <button
                type="button"
                onClick={() => setRegistroAbierto(false)}
                aria-label="Cerrar registro"
                className="p-1 rounded-md hover:bg-white/15 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="overflow-y-auto eq-scroll pr-1 flex-1">
              {estado.registro.length === 0 ? (
                <p className="text-[12.5px] text-[var(--eq-text-muted)] py-6 text-center">
                  Aún no hay movimientos registrados.
                </p>
              ) : (
                <ol className="space-y-1.5 text-[12px] text-[var(--eq-text-muted)]">
                  {estado.registro.map((linea, idx) => (
                    <li
                      key={`${idx}-${linea}`}
                      className={`border-b border-[var(--eq-border)]/35 pb-1.5 last:border-b-0 ${
                        idx === 0 ? 'text-[var(--eq-text)] font-semibold' : ''
                      }`}
                    >
                      {linea}
                    </li>
                  ))}
                </ol>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modal compacto de Ajustes gráficos, partículas y rendimiento */}
      {ajustesAbiertos && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/72 eq-anim-fade"
          onClick={() => setAjustesAbiertos(false)}
        >
          <div
            className="eq-board-panel eq-ornate-frame w-full max-w-[360px] rounded-2xl bg-[var(--eq-surface-elevated)] text-[var(--eq-text)] p-4 shadow-2xl eq-anim-enter"
            role="dialog"
            aria-label="Ajustes de pantalla y rendimiento"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[var(--eq-border)]/60">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4 text-[var(--eq-accent)]" />
                <h2 className="font-display text-base font-bold">Ajustes</h2>
              </div>
              <button
                type="button"
                onClick={() => setAjustesAbiertos(false)}
                aria-label="Cerrar ajustes"
                className="p-1 rounded-md hover:bg-white/15 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="mt-3 space-y-3">
              {/* Toggle partículas */}
              <div className="flex items-center justify-between gap-3">
                <div>
                  <div className="text-[12.5px] font-semibold">Partículas y efectos</div>
                  <div className="text-[10.5px] text-[var(--eq-text-muted)]">
                    Desactivar mejora el rendimiento 3D y 2D
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={particulasOn}
                  onClick={() =>
                    setPrefs((p) => ({ ...p, particulasActivas: p.particulasActivas === false }))
                  }
                  className={`relative w-11 h-6 rounded-full border transition-colors shrink-0 cursor-pointer ${
                    particulasOn
                      ? 'bg-[var(--eq-accent)] border-[var(--eq-accent)]'
                      : 'bg-black/40 border-white/25'
                  }`}
                >
                  <span
                    className={`absolute top-0.5 w-4.5 h-4.5 rounded-full bg-white shadow transition-transform ${
                      particulasOn ? 'translate-x-5.5 left-0' : 'translate-x-0.5 left-0'
                    }`}
                  />
                </button>
              </div>

              {/* Toggle animaciones reducidas */}
              <div className="flex items-center justify-between gap-3">
                <div>
                  <div className="text-[12.5px] font-semibold">Animaciones reducidas</div>
                  <div className="text-[10.5px] text-[var(--eq-text-muted)]">
                    Detiene movimientos decorativos en reposo
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={reducirAnimOn}
                  onClick={() =>
                    setPrefs((p) => ({ ...p, reducirAnimaciones: !p.reducirAnimaciones }))
                  }
                  className={`relative w-11 h-6 rounded-full border transition-colors shrink-0 cursor-pointer ${
                    reducirAnimOn
                      ? 'bg-[var(--eq-accent)] border-[var(--eq-accent)]'
                      : 'bg-black/40 border-white/25'
                  }`}
                >
                  <span
                    className={`absolute top-0.5 w-4.5 h-4.5 rounded-full bg-white shadow transition-transform ${
                      reducirAnimOn ? 'translate-x-5.5 left-0' : 'translate-x-0.5 left-0'
                    }`}
                  />
                </button>
              </div>

              {/* Toggle cámara dinámica */}
              <div className="flex items-center justify-between gap-3">
                <div>
                  <div className="text-[12.5px] font-semibold">Cámara dinámica 3D</div>
                  <div className="text-[10.5px] text-[var(--eq-text-muted)]">
                    Se acerca a donde interactúan los personajes
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={camaraDinamicaOn}
                  onClick={() =>
                    setPrefs((p) => ({ ...p, camaraDinamica: p.camaraDinamica === false }))
                  }
                  className={`relative w-11 h-6 rounded-full border transition-colors shrink-0 cursor-pointer ${
                    camaraDinamicaOn
                      ? 'bg-[var(--eq-accent)] border-[var(--eq-accent)]'
                      : 'bg-black/40 border-white/25'
                  }`}
                >
                  <span
                    className={`absolute top-0.5 w-4.5 h-4.5 rounded-full bg-white shadow transition-transform ${
                      camaraDinamicaOn ? 'translate-x-5.5 left-0' : 'translate-x-0.5 left-0'
                    }`}
                  />
                </button>
              </div>

              {/* Selector de brillo */}
              <div className="space-y-1.5 pt-1">
                <div className="text-[12.5px] font-semibold">Brillo de escena</div>
                <div className="grid grid-cols-3 gap-1.5">
                  {(
                    [
                      { id: 'bajo', label: 'Suave' },
                      { id: 'medio', label: 'Medio' },
                      { id: 'alto', label: 'Alto' },
                    ] as { id: BrilloEscena; label: string }[]
                  ).map((op) => (
                    <button
                      key={op.id}
                      type="button"
                      onClick={() => setPrefs((p) => ({ ...p, brilloEscena: op.id }))}
                      className={`py-1.5 rounded-lg text-[11.5px] font-semibold border transition-colors cursor-pointer ${
                        brilloActual === op.id
                          ? 'bg-[var(--eq-accent)] text-[var(--eq-accent-ink)] border-[var(--eq-accent)]'
                          : 'bg-[var(--eq-surface-soft)] text-[var(--eq-text)] border-[var(--eq-border)] hover:bg-white/10'
                      }`}
                    >
                      {op.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Toggle sonido */}
              <div className="flex items-center justify-between gap-3 pt-1 border-t border-[var(--eq-border)]/45">
                <div className="text-[12.5px] font-semibold">Sonido y música</div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={prefs.sonidoActivo}
                  onClick={() => setPrefs((p) => ({ ...p, sonidoActivo: !p.sonidoActivo }))}
                  className={`relative w-11 h-6 rounded-full border transition-colors shrink-0 cursor-pointer ${
                    prefs.sonidoActivo
                      ? 'bg-[var(--eq-accent)] border-[var(--eq-accent)]'
                      : 'bg-black/40 border-white/25'
                  }`}
                >
                  <span
                    className={`absolute top-0.5 w-4.5 h-4.5 rounded-full bg-white shadow transition-transform ${
                      prefs.sonidoActivo ? 'translate-x-5.5 left-0' : 'translate-x-0.5 left-0'
                    }`}
                  />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal de Trueque Astral (cambiar 1 carta de mano por 1 del mazo) */}
      {intercambioModal && (() => {
        const nat = NATURALEZA_LIDER[humano.lider];
        const cartasDevolver = humano.mano
          .map((id, indice) => ({ id, indice }))
          .filter((c) => c.indice !== intercambioModal.indiceManoEspecial);
        const unicasMazo = [...new Set(humano.mazo)];
        return (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/72 eq-anim-fade"
            onClick={() => setIntercambioModal(null)}
          >
            <div
              className="eq-board-panel eq-ornate-frame w-full max-w-[460px] rounded-2xl bg-[var(--eq-surface-elevated)] text-[var(--eq-text)] p-4 shadow-2xl eq-anim-enter"
              role="dialog"
              aria-label="Trueque Astral"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-[var(--eq-border)]/60">
                <div>
                  <h2 className="font-display text-base font-bold">Trueque Astral (1h)</h2>
                  <p className="text-[11.5px] text-[var(--eq-text-muted)]">
                    {intercambioModal.indiceManoDevolver === null
                      ? '1. Elige qué carta de tu mano devuelves al mazo.'
                      : '2. Elige qué carta de tu mazo quieres robar.'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setIntercambioModal(null)}
                  aria-label="Cancelar Trueque Astral"
                  className="p-1 rounded-md hover:bg-white/15 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {intercambioModal.indiceManoDevolver === null ? (
                <div className="mt-3 grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-[260px] overflow-auto eq-scroll pr-1">
                  {cartasDevolver.map(({ id, indice }) => (
                    <button
                      key={`dev-${id}-${indice}`}
                      type="button"
                      onClick={() =>
                        setIntercambioModal((prev) =>
                          prev ? { ...prev, indiceManoDevolver: indice } : null
                        )
                      }
                      className="flex items-center gap-2 p-1.5 rounded-xl border border-[var(--eq-border)] hover:border-[var(--eq-accent)] bg-[var(--eq-surface-soft)] text-left cursor-pointer transition-colors"
                    >
                      <div className="w-9 h-9 rounded-lg overflow-hidden shrink-0">
                        <CardArt id={id} naturalezaLider={nat} />
                      </div>
                      <span className="text-[11px] font-semibold leading-tight line-clamp-2">
                        {nombreCarta(id, nat)}
                      </span>
                    </button>
                  ))}
                </div>
              ) : (
                <div className="mt-3 space-y-2">
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-[240px] overflow-auto eq-scroll pr-1">
                    {unicasMazo.map((id) => (
                      <button
                        key={`tom-${id}`}
                        type="button"
                        onClick={() => {
                          const { indiceManoEspecial, indiceManoDevolver } = intercambioModal;
                          if (indiceManoDevolver === null) return;
                          setIntercambioModal(null);
                          actualizarPartida(
                            (next) =>
                              usarIntercambio(
                                next,
                                next.jugadores[0],
                                indiceManoEspecial,
                                indiceManoDevolver,
                                id
                              ),
                            { avanzar: true, sonido: 'talisman' }
                          );
                        }}
                        className="flex items-center gap-2 p-1.5 rounded-xl border border-[var(--eq-border)] hover:border-[#7dd3fc] bg-[var(--eq-surface-soft)] text-left cursor-pointer transition-colors"
                      >
                        <div className="w-9 h-9 rounded-lg overflow-hidden shrink-0">
                          <CardArt id={id} naturalezaLider={nat} />
                        </div>
                        <div className="min-w-0">
                          <div className="text-[11px] font-semibold leading-tight truncate">
                            {nombreCarta(id, nat)}
                          </div>
                          <div className="text-[10px] text-[var(--eq-text-muted)]">
                            {CARTAS[id].coste}h
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                  <div className="flex justify-start">
                    <button
                      type="button"
                      onClick={() =>
                        setIntercambioModal((prev) =>
                          prev ? { ...prev, indiceManoDevolver: null } : null
                        )
                      }
                      className="px-2.5 py-1 rounded-md text-[11px] font-semibold border border-[var(--eq-border)] hover:bg-white/10 cursor-pointer"
                    >
                      Volver
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        );
      })()}

      {/* Reloj astronómico transitorio al avanzar las 4 horas de cada ronda (12 -> 4 -> 8 -> 12) */}
      <ClockTransition reloj={relojVisual} />

      {/* Resplandor astral en toda la pantalla que anuncia Equinoccio y Batalla Astral */}
      <EquinoxRadiance
        activo={resplandorAstral}
        onSaltar={() => {
          if (timerAstralRef.current !== null) {
            window.clearTimeout(timerAstralRef.current);
            timerAstralRef.current = null;
          }
          setResplandorAstral(null);
        }}
      />

      {/* Banner cinematográfico al cambiar entre fase Solar y Lunar */}
      {bannerFase && (
        <div
          className="fixed inset-0 z-50 pointer-events-none flex items-center justify-center p-4 eq-anim-fade"
          aria-live="polite"
        >
          <div
            className={`px-7 py-4 rounded-2xl border-2 text-center shadow-2xl ${
              bannerFase.esSolar
                ? 'border-[#ffcf70] bg-[#2e1808]/90 text-[#fff3d1] shadow-[0_0_40px_rgba(255,152,38,0.55)]'
                : 'border-[#9ed0ff] bg-[#09152e]/90 text-[#ebf4ff] shadow-[0_0_40px_rgba(110,180,255,0.55)]'
            }`}
          >
            <div className="font-display text-2xl sm:text-3xl font-bold tracking-wide">
              {bannerFase.texto}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
