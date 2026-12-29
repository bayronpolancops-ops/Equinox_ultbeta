import React, { useEffect, useRef, useState } from 'react';
import { Hammer, Sparkles, Flame, Snowflake, X, Skull, Shield, ShieldCheck, Swords } from 'lucide-react';
import {
  ACCIONES_PUEBLO,
  AccionPueblo,
  BrilloEscena,
  CARTAS,
  Carril,
  ClaveJoya,
  DESCRIPCION_EDIFICIO,
  EDIFICIOS_PUEBLO,
  EstadoJugador,
  EstadoPartida,
  IdCarta,
  ModoInteraccion,
  NATURALEZA_LIDER,
  NombreEdificio,
  REGLAS,
  TALISMANES,
  UnidadEnMesa,
  ataqueEfectivoDe,
  bonoFaseDeLider,
  calcularDanioAUnidad,
  claveJoyaDe,
  esDia,
  joyasRecuperables,
  nombreCarta,
  nombreCarril,
  objetivosDeHabilidadJoya,
  obtenerOrinDisponible,
  obtenerProtectorDe,
  obtenerResucitadoraDisponible,
  puedeAtacar,
  puedeCubrir,
  puedeUnirArqueros,
  puedeUsarEdificio,
  pvMaxEfectivos,
  sinDefensasOperativas,
  soldadosEnDescarte,
} from '../game';
import { BuildingArt } from './BuildingArt';
import { CardView } from './CardView';
import { useLongPress } from '../hooks/useLongPress';

export interface InspeccionCampo {
  jugadorIndice: 0 | 1;
  uid: string;
  esDefensa: boolean;
}

interface UnifiedArenaProps {
  estado: EstadoPartida;
  modo: ModoInteraccion;
  textoGuia: string;
  puedeAtacarPueblo: boolean;
  danioAlPueblo: number;
  orinDisponible: boolean;
  resucitadoraDisponible: boolean;
  puedeUsarMartillo: boolean;
  puedeUsarResucitadora: boolean;
  puedeSacrificarSeleccionado?: boolean;
  puedeCubrirSeleccionado?: boolean;
  puedeUnirGemelosSeleccionado?: boolean;
  puedeDividirGemelosSeleccionado?: boolean;
  puedeInvocarHadaSeleccionado?: boolean;
  arrastreMano?: { indiceMano: number; id: IdCarta } | null;
  inspeccionUnidad: InspeccionCampo | null;
  onCerrarInspeccionUnidad: () => void;
  onSacrificarSeleccionado?: () => void;
  onIniciarCubrirSeleccionado?: () => void;
  onIniciarUnirGemelosSeleccionado?: () => void;
  onIniciarDividirGemelosSeleccionado?: () => void;
  onIniciarLluviaFlechas?: () => void;
  onLluviaFlechasEnCarril?: (carril: Carril) => void;
  onInvocarHadaCampeon?: () => void;
  onCambiarModoHada?: (modoAtaque: 'uno' | 'dos') => void;
  onHadaSinAtacar?: () => void;
  onToggleGuardianEntrarCubriendo?: () => void;
  onCubrirUnidad: (uidProtector: string, uidCubierta: string) => void;
  onDejarDeCubrir: (uidProtector: string) => void;
  onIniciarCubrirUnidad: (uidProtector: string) => void;
  onIniciarUnirGemelos: (uidOrigen: string) => void;
  onUnirArqueros: (uidOrigen: string, uidDestino: string) => void;
  onSoltarCartaMano: (indiceMano: number, id: IdCarta, uidAliadoObjetivo?: string) => void;
  onAtacarPorArrastre: (uidAtacante: string, uidObjetivo: string | null) => void;
  onSacrificarUnidad: (uid: string) => void;
  onClickUnidad: (jugadorIndice: 0 | 1, uid: string, esDefensa: boolean) => void;
  onLongPressUnidad: (jugadorIndice: 0 | 1, uid: string, esDefensa: boolean) => void;
  onClickPuebloRival: () => void;
  onIniciarEdificio: (accion: AccionPueblo) => void;
  onRevivirEnEdificio: (idCarta: IdCarta) => void;
  onRecuperarJoyaEnEdificio: (claveJoya: ClaveJoya) => void;
  onClickMartillo: () => void;
  onClickMartilloUnidad: (uidOrin: string) => void;
  onClickResucitadora: () => void;
  onClickResucitadoraUnidad: (uidResucitadora: string) => void;
  onSeleccionarTributo: (indiceMano: number) => void;
  onLongPressCarta: (id: IdCarta) => void;
  onCancelarModo: () => void;
  onPasarTurno: () => void;
  onDesplegarEnCarril?: (carril: Carril) => void;
  onAjustarBonoPreDespliegue?: (tipo: 'aumento' | 'proteccion', delta: number) => void;
  particulasActivas?: boolean;
  brilloEscena?: BrilloEscena;
}

const CASTILLO_IMG = '/src/assets/images/pixel_sprite_castillo_1798406946224.jpg';

const NOMBRE_CORTO_EDIFICIO: Record<NombreEdificio, string> = {
  'Taller del Enano': 'Taller',
  Catedral: 'Catedral',
  'Campo de entrenamiento': 'Campo militar',
};

interface GolpeDirectoVisual {
  uid: number;
  atacanteId: IdCarta;
  naturaleza: 'Día' | 'Noche';
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  dx: number;
  dy: number;
  danio: number;
  esMuerte: boolean;
}

function formatearJoya(clave: ClaveJoya): string {
  const [tal, tipo] = clave.split('-');
  return `${tal} (${tipo === 'solar' ? 'Solar' : 'Lunar'})`;
}

interface BotonTributoPuebloProps {
  tipo: 'aumento' | 'proteccion';
  cantidad: number;
  activo: boolean;
  deshabilitado: boolean;
  subtexto?: string;
  onClick: () => void;
  onLongPress: () => void;
}

const BotonTributoPueblo: React.FC<BotonTributoPuebloProps> = ({
  tipo,
  cantidad,
  activo,
  deshabilitado,
  subtexto,
  onClick,
  onLongPress,
}) => {
  const esAtq = tipo === 'aumento';
  const gestos = useLongPress({ onLongPress, onClick });

  return (
    <button
      type="button"
      {...gestos}
      aria-disabled={deshabilitado || undefined}
      title={
        esAtq
          ? `Aumento (+${REGLAS.valorAumento} Ataque, gratis) — Mantén pulsado para leer`
          : `Protección (+${REGLAS.valorProteccion} Escudo, gratis) — Mantén pulsado para leer`
      }
      className={`relative w-[68px] sm:w-[76px] h-[68px] sm:h-[74px] rounded-2xl border-2 flex flex-col items-center justify-center gap-0.5 select-none shrink-0 transition-all cursor-pointer backdrop-blur-sm ${
        activo
          ? esAtq
            ? 'bg-gradient-to-b from-[#b83714] via-[#8a220b] to-[#4f1104] border-[#ffe394] ring-2 ring-[#ffe394]/90 -translate-y-0.5 shadow-[0_0_22px_rgba(255,156,52,0.75),inset_0_1px_0_rgba(255,240,198,0.55)]'
            : 'bg-gradient-to-b from-[#1a679c] via-[#124570] to-[#08223d] border-[#b0e8ff] ring-2 ring-[#b0e8ff]/90 -translate-y-0.5 shadow-[0_0_22px_rgba(110,206,255,0.72),inset_0_1px_0_rgba(210,242,255,0.55)]'
          : esAtq
            ? 'bg-gradient-to-b from-[#6e240e]/92 via-[#451508]/94 to-[#260b04]/96 border-[#e59b47]/80 hover:border-[#ffd285] shadow-[0_5px_14px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,214,150,0.3)]'
            : 'bg-gradient-to-b from-[#16446b]/92 via-[#0e2a4a]/94 to-[#07162a]/96 border-[#63bdf0]/80 hover:border-[#b3e6ff] shadow-[0_5px_14px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(173,228,255,0.3)]'
      } ${deshabilitado ? 'opacity-45 grayscale-[20%]' : 'hover:-translate-y-0.5'}`}
    >
      <span
        className={`w-7 h-7 rounded-xl border flex items-center justify-center shadow-inner ${
          esAtq
            ? 'bg-[#2b0c04]/80 border-[#fbbf24]/50'
            : 'bg-[#071b33]/80 border-[#38bdf8]/50'
        }`}
      >
        {esAtq ? (
          <Swords className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#ffd26a]" />
        ) : (
          <Shield className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#7dd3fc]" />
        )}
      </span>
      <span className="font-display text-[9.5px] font-extrabold tracking-wide text-[#fff4e0] leading-none mt-0.5">
        {esAtq ? 'ATQ' : 'DEF'}
      </span>
      <span
        className={`text-[10.5px] font-extrabold tabular-nums px-1.5 py-[1px] rounded-md bg-black/40 border leading-none ${
          esAtq
            ? 'text-[#fde047] border-[#fbbf24]/30'
            : 'text-[#bae6fd] border-[#38bdf8]/30'
        }`}
      >
        ×{cantidad}
      </span>
      {subtexto && (
        <span className="text-[8px] font-semibold text-white/75 leading-none tabular-nums">
          {subtexto}
        </span>
      )}
    </button>
  );
};

export const UnifiedArena: React.FC<UnifiedArenaProps> = ({
  estado,
  modo,
  textoGuia,
  puedeAtacarPueblo,
  danioAlPueblo,
  orinDisponible,
  resucitadoraDisponible,
  puedeUsarMartillo,
  puedeUsarResucitadora,
  puedeSacrificarSeleccionado = false,
  puedeCubrirSeleccionado = false,
  particulasActivas = true,
  brilloEscena = 'medio',
  puedeUnirGemelosSeleccionado = false,
  puedeDividirGemelosSeleccionado = false,
  puedeInvocarHadaSeleccionado = false,
  arrastreMano = null,
  inspeccionUnidad,
  onCerrarInspeccionUnidad,
  onSacrificarSeleccionado,
  onIniciarCubrirSeleccionado,
  onIniciarUnirGemelosSeleccionado,
  onIniciarDividirGemelosSeleccionado,
  onIniciarLluviaFlechas,
  onLluviaFlechasEnCarril,
  onInvocarHadaCampeon,
  onCambiarModoHada,
  onHadaSinAtacar,
  onToggleGuardianEntrarCubriendo,
  onCubrirUnidad,
  onDejarDeCubrir,
  onIniciarCubrirUnidad,
  onIniciarUnirGemelos,
  onUnirArqueros,
  onSoltarCartaMano,
  onAtacarPorArrastre,
  onSacrificarUnidad,
  onClickUnidad,
  onLongPressUnidad,
  onClickPuebloRival,
  onIniciarEdificio,
  onRevivirEnEdificio,
  onRecuperarJoyaEnEdificio,
  onClickMartillo,
  onClickMartilloUnidad,
  onClickResucitadora,
  onClickResucitadoraUnidad,
  onSeleccionarTributo,
  onLongPressCarta,
  onCancelarModo,
  onPasarTurno,
  onDesplegarEnCarril,
  onAjustarBonoPreDespliegue,
}) => {
  const [edificioAbierto, setEdificioAbierto] = useState<{
    jugador: 0 | 1;
    edificio: NombreEdificio;
  } | null>(null);
  const [arrastreCampoUid, setArrastreCampoUid] = useState<string | null>(null);
  const [arenaDropActivo, setArenaDropActivo] = useState(false);
  const [golpeVisual, setGolpeVisual] = useState<GolpeDirectoVisual | null>(null);
  const [zamarreoKey, setZamarreoKey] = useState<string | null>(null);

  const arenaRef = useRef<HTMLElement>(null);
  const rectsCacheRef = useRef<Map<string, { cx: number; cy: number }>>(new Map());
  const ultimoGolpeUidRef = useRef<number | null>(null);
  const timerGolpeRef = useRef<number | null>(null);
  const timerZamarreoRef = useRef<number | null>(null);

  const humano = estado.jugadores[0];
  const rival = estado.jugadores[1];
  const dia = esDia(estado);
  const arenaImg = dia
    ? '/src/assets/images/pixel_arena_solar_1798404763071.jpg'
    : '/src/assets/images/pixel_arena_lunar_1798404763596.jpg';

  // Guarda centros relativos de todas las cartas y castillos para animar golpes incluso si una carta cae (KO)
  useEffect(() => {
    const arenaEl = arenaRef.current;
    if (!arenaEl) return;
    const arenaRect = arenaEl.getBoundingClientRect();
    const cache = rectsCacheRef.current;
    arenaEl.querySelectorAll<HTMLElement>('[data-unit-uid]').forEach((el) => {
      const uid = el.dataset.unitUid;
      if (!uid) return;
      const r = el.getBoundingClientRect();
      cache.set(uid, {
        cx: r.left - arenaRect.left + r.width / 2,
        cy: r.top - arenaRect.top + r.height / 2,
      });
    });
    arenaEl.querySelectorAll<HTMLElement>('[data-castle-owner]').forEach((el) => {
      const owner = el.dataset.castleOwner;
      if (!owner) return;
      const r = el.getBoundingClientRect();
      cache.set(`castle-${owner}`, {
        cx: r.left - arenaRect.left + r.width / 2,
        cy: r.top - arenaRect.top + r.height / 2,
      });
    });
  });

  // Limpia temporizadores al desmontar
  useEffect(() => {
    return () => {
      if (timerGolpeRef.current !== null) window.clearTimeout(timerGolpeRef.current);
      if (timerZamarreoRef.current !== null) window.clearTimeout(timerZamarreoRef.current);
    };
  }, []);

  // Reproduce el vuelo físico de la carta atacante golpeando al objetivo + zamarreo
  useEffect(() => {
    const hit = estado.ataqueDirecto;
    if (!hit || hit.uid === ultimoGolpeUidRef.current) return;
    ultimoGolpeUidRef.current = hit.uid;

    const arenaEl = arenaRef.current;
    if (!arenaEl) return;
    const arenaRect = arenaEl.getBoundingClientRect();
    const cache = rectsCacheRef.current;

    const getCenter = (key: string, selector: string): { cx: number; cy: number } | null => {
      const cached = cache.get(key);
      if (cached) return cached;
      const el = arenaEl.querySelector<HTMLElement>(selector);
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return {
        cx: r.left - arenaRect.left + r.width / 2,
        cy: r.top - arenaRect.top + r.height / 2,
      };
    };

    const start =
      getCenter(hit.atacanteUid, `[data-unit-uid="${hit.atacanteUid}"]`) ?? {
        cx: arenaRect.width / 2,
        cy: hit.esRival ? arenaRect.height * 0.34 : arenaRect.height * 0.66,
      };
    const targetKey = hit.objetivoUid ?? `castle-${hit.defensorIndice}`;
    const targetSelector = hit.objetivoUid
      ? `[data-unit-uid="${hit.objetivoUid}"]`
      : `[data-castle-owner="${hit.defensorIndice}"]`;
    const end =
      getCenter(targetKey, targetSelector) ?? {
        cx: arenaRect.width / 2,
        cy: hit.esRival ? arenaRect.height * 0.72 : arenaRect.height * 0.28,
      };

    const natAtacante = NATURALEZA_LIDER[hit.esRival ? rival.lider : humano.lider];

    setGolpeVisual({
      uid: hit.uid,
      atacanteId: hit.atacanteId,
      naturaleza: natAtacante,
      startX: start.cx,
      startY: start.cy,
      endX: end.cx,
      endY: end.cy,
      dx: end.cx - start.cx,
      dy: end.cy - start.cy,
      danio: hit.danio,
      esMuerte: hit.esMuerte,
    });
    setZamarreoKey(targetKey);

    if (timerGolpeRef.current !== null) window.clearTimeout(timerGolpeRef.current);
    if (timerZamarreoRef.current !== null) window.clearTimeout(timerZamarreoRef.current);
    timerGolpeRef.current = window.setTimeout(() => setGolpeVisual(null), 660);
    timerZamarreoRef.current = window.setTimeout(() => setZamarreoKey(null), 700);
  }, [estado.ataqueDirecto?.uid]);

  const esObjetivoValido = (jugador: EstadoJugador, uid: string, esDefensa: boolean): boolean => {
    const esHumano = jugador.indice === 0;
    if (esHumano) {
      if (modo.tipo === 'TRIBUTO') {
        const carta = humano.mano[modo.indiceMano];
        const unit = esDefensa
          ? humano.defensas.find((d) => d.uid === uid)
          : humano.soldados.find((s) => s.uid === uid);
        if (!unit) return false;
        if (carta === 'aumento') return !esDefensa && !unit.atacoEstaRonda;
        if (carta === 'proteccion') return !esDefensa || unit.pv > 0;
        return false;
      }
      if (modo.tipo === 'HADA') {
        return false;
      }
      if (modo.tipo === 'JOYA' && humano.talismanActivo) {
        const obj = objetivosDeHabilidadJoya(
          estado,
          humano,
          claveJoyaDe(estado, humano.talismanActivo)
        );
        return obj.unidadesAliadas.some((u) => u.uid === uid);
      }
      if (modo.tipo === 'PRESTADA' && humano.habilidadPrestada) {
        const obj = objetivosDeHabilidadJoya(estado, humano, humano.habilidadPrestada);
        return obj.unidadesAliadas.some((u) => u.uid === uid);
      }
      if (modo.tipo === 'MARTILLO') {
        return esDefensa && humano.defensas.some((d) => d.uid === uid && d.pv <= 0);
      }
      if (modo.tipo === 'EDIFICIO') {
        if (modo.accion === 'curar') {
          return (
            !esDefensa &&
            humano.soldados.some((s) => s.uid === uid && s.pv < pvMaxEfectivos(humano, s))
          );
        }
        if (modo.accion === 'trascender') {
          return !esDefensa && humano.soldados.some((s) => s.uid === uid && !s.trasciende);
        }
        if (modo.accion === 'reparar') {
          return esDefensa && humano.defensas.some((d) => d.uid === uid && d.pv <= 0);
        }
      }
      if (modo.tipo === 'CUBRIR') {
        return !esDefensa && puedeCubrir(estado, humano, modo.uidProtector, uid);
      }
      if (modo.tipo === 'UNIR_GEMELOS') {
        return !esDefensa && puedeUnirArqueros(estado, humano, modo.uidOrigen, uid);
      }
      if (modo.tipo === 'TRASCENDER_CARTA') {
        return !esDefensa && humano.soldados.some((s) => s.uid === uid && !s.trasciende);
      }
      if (arrastreCampoUid && !esDefensa) {
        const arrastrada = humano.soldados.find((s) => s.uid === arrastreCampoUid);
        if (arrastrada?.id === 'guardian') {
          return puedeCubrir(estado, humano, arrastreCampoUid, uid);
        }
        if (arrastrada?.id === 'lancero' && !arrastrada.arquerosGemelos) {
          return puedeUnirArqueros(estado, humano, arrastreCampoUid, uid);
        }
      }
      return false;
    }

    // Rival
    if (arrastreCampoUid) {
      const atacante = humano.soldados.find((s) => s.uid === arrastreCampoUid);
      if (!atacante || !puedeAtacar(estado, humano, atacante)) return false;
      if (!esDefensa) return true;
      return rival.defensas.some((d) => d.uid === uid && d.pv > 0);
    }
    if (modo.tipo === 'ATACAR') {
      const atacante = humano.soldados.find((s) => s.uid === modo.uidAtacante);
      if (!atacante || !puedeAtacar(estado, humano, atacante)) return false;
      if (!esDefensa) return true;
      return rival.defensas.some((d) => d.uid === uid && d.pv > 0);
    }
    if (modo.tipo === 'DIVIDIR_GEMELOS') {
      const atacante = humano.soldados.find((s) => s.uid === modo.uidAtacante);
      if (!atacante || !puedeAtacar(estado, humano, atacante)) return false;
      if (!esDefensa) return true;
      return rival.defensas.some((d) => d.uid === uid && d.pv > 0);
    }
    if (modo.tipo === 'ARIETE') {
      return esDefensa && rival.defensas.some((d) => d.uid === uid);
    }
    if (modo.tipo === 'JOYA' && humano.talismanActivo) {
      const obj = objetivosDeHabilidadJoya(
        estado,
        humano,
        claveJoyaDe(estado, humano.talismanActivo)
      );
      return obj.unidadesRivales.some((u) => u.uid === uid);
    }
    if (modo.tipo === 'HADA') {
      if (!esDefensa) return true;
      return rival.defensas.some((d) => d.uid === uid && d.pv > 0);
    }
    if (modo.tipo === 'PRESTADA' && humano.habilidadPrestada) {
      const obj = objetivosDeHabilidadJoya(estado, humano, humano.habilidadPrestada);
      return obj.unidadesRivales.some((u) => u.uid === uid);
    }
    if (modo.tipo === 'SOPOR') {
      return !esDefensa && rival.soldados.some((s) => s.uid === uid && s.turnosDormido === 0);
    }
    return false;
  };

  const estaSeleccionada = (jugador: EstadoJugador, uid: string): boolean => {
    if (modo.tipo === 'HADA' && modo.elegidos.includes(uid)) return true;
    if (jugador.indice !== 0) return false;
    if (modo.tipo === 'ATACAR' && modo.uidAtacante === uid) return true;
    if (modo.tipo === 'DIVIDIR_GEMELOS' && modo.uidAtacante === uid) return true;
    if (modo.tipo === 'CUBRIR' && modo.uidProtector === uid) return true;
    if (modo.tipo === 'UNIR_GEMELOS' && modo.uidOrigen === uid) return true;
    if (modo.tipo === 'MARTILLO' && modo.uidOrin === uid) return true;
    if (modo.tipo === 'RESUCITAR' && modo.uidResucitadora === uid) return true;
    return false;
  };

  const obtenerBuffsArena = (
    jugador: EstadoJugador,
    esDefensa: boolean
  ): {
    bonoFaseActivo: 'solar' | 'lunar' | null;
    talismanIcono?: string;
    talismanTooltip?: string;
  } => {
    const bonoFaseActivo: 'solar' | 'lunar' | null =
      bonoFaseDeLider(estado, jugador) > 0 ? (dia ? 'solar' : 'lunar') : null;

    const tal = jugador.talismanActivo;
    if (!tal) return { bonoFaseActivo };

    if (tal === 'Aries' && !esDefensa && !jugador.primerAtaqueAriesUsado) {
      return {
        bonoFaseActivo,
        talismanIcono: TALISMANES.Aries.simbolo,
        talismanTooltip: 'Aries: +1 en tu primer ataque de la ronda',
      };
    }
    if (tal === 'Tauro' && esDefensa) {
      return {
        bonoFaseActivo,
        talismanIcono: TALISMANES.Tauro.simbolo,
        talismanTooltip: 'Tauro: +2 PV máximos a defensas',
      };
    }
    if (tal === 'Cáncer' && !esDefensa) {
      return {
        bonoFaseActivo,
        talismanIcono: TALISMANES.Cáncer.simbolo,
        talismanTooltip: 'Cáncer: cura 1 PV por ronda al más herido',
      };
    }
    if (tal === 'Leo' && !esDefensa) {
      return {
        bonoFaseActivo,
        talismanIcono: TALISMANES.Leo.simbolo,
        talismanTooltip: 'Leo: +1 PV máximo a soldados',
      };
    }

    return { bonoFaseActivo };
  };

  const renderPopoverUnidad = (
    jugador: EstadoJugador,
    unidad: UnidadEnMesa,
    esDefensa: boolean,
    idx: number,
    totalSlots: number
  ) => {
    const def = CARTAS[unidad.id];
    const nat = NATURALEZA_LIDER[jugador.lider];
    const nombreVisible = unidad.arquerosGemelos
      ? 'Arqueros gemelos'
      : unidad.nombrePropio ?? nombreCarta(unidad.id, nat);
    const esHumano = jugador.indice === 0;
    const pvMax = pvMaxEfectivos(jugador, unidad);
    const atqEfectivo =
      def.tipo === 'soldado' || def.tipo === 'hada'
        ? ataqueEfectivoDe(estado, jugador, unidad)
        : null;

    const estados: string[] = [];
    if (unidad.escudo > 0) estados.push(`Escudo +${unidad.escudo}`);
    if ((unidad.escudoPrestado ?? 0) > 0) estados.push(`Escudo prestado +${unidad.escudoPrestado}`);
    if (unidad.prestandoEscudoUid) estados.push('Prestando escudo (ataca libre)');
    if (unidad.cubriendoUid) estados.push('Cubriendo mismo carril (no ataca)');
    if (unidad.mantoTrascender > 0) estados.push(`Manto +${unidad.mantoTrascender}`);
    if (unidad.bonusAtaque > 0) estados.push(`Bonus +${unidad.bonusAtaque}`);
    if (unidad.turnosDormido > 0) estados.push(`Dormido (${unidad.turnosDormido})`);
    if (unidad.inmune) estados.push('Inmune');
    if (unidad.trasciende) estados.push('Trasciende');
    if (esDefensa && unidad.pv <= 0) estados.push('Inutilizada');

    const esOrinPropio =
      esHumano && unidad.id === 'orin' ? obtenerOrinDisponible(humano, unidad.uid) : null;
    const esResuPropia =
      esHumano && unidad.id === 'resucitadora'
        ? obtenerResucitadoraDisponible(humano, unidad.uid)
        : null;
    const puedeSacrificar =
      esHumano &&
      (!esDefensa || unidad.pv > 0) &&
      estado.activo === 0 &&
      estado.subfase === 'JUGANDO' &&
      humano.horas < REGLAS.horasMaximas;
    const puedeCubrirAqui =
      esHumano &&
      !esDefensa &&
      unidad.id === 'guardian' &&
      estado.activo === 0 &&
      estado.subfase === 'JUGANDO' &&
      unidad.turnosDormido === 0 &&
      humano.soldados.some((s) => puedeCubrir(estado, humano, unidad.uid, s.uid));
    const puedeUnirAqui =
      esHumano &&
      !esDefensa &&
      unidad.id === 'lancero' &&
      !unidad.arquerosGemelos &&
      estado.activo === 0 &&
      estado.subfase === 'JUGANDO' &&
      unidad.turnosDormido === 0 &&
      humano.soldados.some((s) => puedeUnirArqueros(estado, humano, unidad.uid, s.uid));
    const aliadoCubierto = unidad.cubriendoUid
      ? jugador.soldados.find((s) => s.uid === unidad.cubriendoUid) ?? null
      : null;
    const aliadoConEscudo = unidad.prestandoEscudoUid
      ? jugador.soldados.find((s) => s.uid === unidad.prestandoEscudoUid) ?? null
      : null;

    // Anclaje inteligente sobre la propia carta sin salirse de los bordes del tablero
    const posVertical = esHumano ? 'bottom-full mb-2' : 'top-full mt-2';
    const posHorizontal =
      idx === 0
        ? 'left-0'
        : idx === totalSlots - 1
          ? 'right-0'
          : 'left-1/2 -translate-x-1/2';

    return (
      <div
        role="region"
        aria-label={`Estadísticas de ${nombreVisible}`}
        onClick={(e) => e.stopPropagation()}
        className={`absolute z-50 ${posVertical} ${posHorizontal} w-[228px] rounded-xl border-2 px-3 py-2.5 shadow-2xl backdrop-blur-md eq-anim-enter ${
          nat === 'Día'
            ? 'border-[#ffd470] bg-[#261607]/96 text-[#fff5df]'
            : 'border-[#9ecbff] bg-[#0a1630]/96 text-[#ebf4ff]'
        }`}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <div className="font-display text-[13px] font-bold leading-tight truncate">
              {nombreVisible}
            </div>
            <div className="text-[10.5px] font-semibold opacity-85 tabular-nums mt-0.5">
              Coste {def.coste}h
            </div>
          </div>
          <button
            type="button"
            onClick={onCerrarInspeccionUnidad}
            aria-label="Cerrar ficha"
            className="p-0.5 rounded hover:bg-white/15 shrink-0 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Desglose contable exacto de ATQ, PV y escudos */}
        <div className="mt-2 space-y-1 text-[10.5px] tabular-nums">
          {atqEfectivo !== null && (() => {
            const baseAtq = unidad.arquerosGemelos
              ? REGLAS.ataqueArquerosGemelos
              : def.ataque ?? 0;
            const bFase = bonoFaseDeLider(estado, jugador);
            const bAries =
              jugador.talismanActivo === 'Aries' && !jugador.primerAtaqueAriesUsado
                ? REGLAS.bonoAriesPrimerAtaque
                : 0;
            const partes = [`Base ${baseAtq}`];
            if (unidad.bonusAtaque > 0) partes.push(`+${unidad.bonusAtaque} bono`);
            if (bFase > 0) partes.push(`+${bFase} fase`);
            if (bAries > 0) partes.push(`+${bAries} Aries`);
            return (
              <div className="flex items-center justify-between gap-2 rounded-lg bg-black/35 border border-[#fbbf24]/30 px-2 py-1">
                <span className="font-extrabold text-[#ffcb6b]">ATQ {atqEfectivo}</span>
                <span className="text-[9.5px] opacity-85 truncate">{partes.join(' · ')}</span>
              </div>
            );
          })()}

          {(() => {
            const basePv = unidad.pvMaxBase || def.pv || 1;
            const bTauro = def.tipo === 'defensa' && jugador.talismanActivo === 'Tauro' ? REGLAS.bonoTauroPvDefensa : 0;
            const bLeo = def.tipo === 'soldado' && jugador.talismanActivo === 'Leo' ? REGLAS.bonoLeoPvSoldado : 0;
            const bCob = unidad.id === 'guardian' && unidad.cubriendoUid ? REGLAS.bonoGuardianCubriendo : 0;
            const partesPv = [`Base ${basePv}`];
            if (bTauro > 0) partesPv.push(`+${bTauro} Tauro`);
            if (bLeo > 0) partesPv.push(`+${bLeo} Leo`);
            if (bCob > 0) partesPv.push(`+${bCob} cub.`);
            return (
              <div className="flex items-center justify-between gap-2 rounded-lg bg-black/35 border border-[#4ade80]/30 px-2 py-1">
                <span className="font-extrabold text-[#86efac]">PV {unidad.pv}/{pvMax}</span>
                <span className="text-[9.5px] opacity-85 truncate">{partesPv.join(' · ')}</span>
              </div>
            );
          })()}
        </div>

        {estados.length > 0 && (
          <div className="mt-1 text-[10px] font-semibold text-[#ffd98a] leading-snug">
            {estados.join(' · ')}
          </div>
        )}

        <p className="mt-1 text-[11px] leading-snug opacity-85">
          {def.descripcion}
        </p>

        {(esOrinPropio || esResuPropia || puedeSacrificar || puedeCubrirAqui || puedeUnirAqui || aliadoCubierto || aliadoConEscudo) && (
          <div className="mt-2 pt-2 border-t border-white/15 flex flex-wrap gap-1.5">
            {puedeUnirAqui && (
              <button
                type="button"
                onClick={() => {
                  onCerrarInspeccionUnidad();
                  onIniciarUnirGemelos(unidad.uid);
                }}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-[#14532d] hover:bg-[#166534] text-[#dcfce7] border border-[#86efac]/70 text-[10.5px] font-semibold cursor-pointer"
              >
                <Swords className="w-3 h-3" />
                Unir gemelos
              </button>
            )}
            {puedeCubrirAqui && !aliadoCubierto && !aliadoConEscudo && (
              <button
                type="button"
                onClick={() => {
                  onCerrarInspeccionUnidad();
                  onIniciarCubrirUnidad(unidad.uid);
                }}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-[#1c3d7a] hover:bg-[#2550a0] text-[#eaf4ff] border border-[#9fd0ff]/65 text-[10.5px] font-semibold cursor-pointer"
              >
                <ShieldCheck className="w-3 h-3" />
                Cubrir / Prestar
              </button>
            )}
            {esHumano && !esDefensa && (aliadoCubierto || aliadoConEscudo) && (
              <button
                type="button"
                onClick={() => {
                  onCerrarInspeccionUnidad();
                  onDejarDeCubrir(unidad.uid);
                }}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-[#0e7490] hover:bg-[#0891b2] text-[#ecfeff] border border-[#67e8f9]/55 text-[10.5px] font-semibold cursor-pointer"
              >
                <ShieldCheck className="w-3 h-3" />
                {aliadoConEscudo ? 'Devolver escudo (0h)' : 'Dejar de cubrir (0h)'}
              </button>
            )}
            {esOrinPropio && (
              <button
                type="button"
                disabled={
                  estado.activo !== 0 ||
                  humano.horas < REGLAS.costeHabilidad ||
                  (!humano.defensas.some((d) => d.pv <= 0) &&
                    joyasRecuperables(estado, humano).length === 0)
                }
                onClick={() => {
                  onCerrarInspeccionUnidad();
                  onClickMartilloUnidad(esOrinPropio.uid);
                }}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-[#6e471a] hover:bg-[#875820] text-[#fff1cf] border border-[#f5c76d]/60 text-[10.5px] font-semibold disabled:opacity-45 cursor-pointer"
              >
                <Hammer className="w-3 h-3" />
                Martillo (1h)
              </button>
            )}
            {esResuPropia && (
              <button
                type="button"
                disabled={!puedeUsarResucitadora}
                onClick={() => {
                  onCerrarInspeccionUnidad();
                  onClickResucitadoraUnidad(esResuPropia.uid);
                }}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-[#165249] hover:bg-[#1e6e62] text-[#dbfff4] border border-[#84f0d0]/60 text-[10.5px] font-semibold disabled:opacity-45 cursor-pointer"
              >
                <Sparkles className="w-3 h-3" />
                Dormir / +3 (1h)
              </button>
            )}
            {puedeSacrificar && (
              <button
                type="button"
                onClick={() => {
                  onCerrarInspeccionUnidad();
                  onSacrificarUnidad(unidad.uid);
                }}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-[#4a1218] hover:bg-[#661922] text-[#ffe1e1] border border-[#ff8e8e]/70 text-[10.5px] font-semibold cursor-pointer"
              >
                <Skull className="w-3 h-3" />
                Sacrificar (+1h)
              </button>
            )}
          </div>
        )}
      </div>
    );
  };

  const renderParticulasFase = () => (
    <div className="absolute inset-0 pointer-events-none overflow-hidden" aria-hidden="true">
      {[12, 26, 42, 58, 74, 88].map((leftPct, i) => (
        <span
          key={leftPct}
          className={dia ? 'eq-ember-dot' : 'eq-frost-dot'}
          style={{
            left: `${leftPct}%`,
            animationDelay: `${i * 0.7}s`,
            animationDuration: `${4.2 + (i % 3) * 1.1}s`,
          }}
        />
      ))}
    </div>
  );

  const renderTarjetaSoldado = (
    jugador: EstadoJugador,
    sol: UnidadEnMesa,
    idx: number,
    opciones?: { estaCubriendo?: boolean; esCubierta?: boolean; superpuesta?: boolean }
  ) => {
    const esHumano = jugador.indice === 0;
    const target = esObjetivoValido(jugador, sol.uid, false);
    const sel = estaSeleccionada(jugador, sol.uid);
    const inspeccionada =
      inspeccionUnidad?.jugadorIndice === jugador.indice &&
      !inspeccionUnidad.esDefensa &&
      inspeccionUnidad.uid === sol.uid;
    const puedeActuarHumano =
      esHumano &&
      estado.activo === 0 &&
      estado.subfase === 'JUGANDO' &&
      modo.tipo === 'NINGUNO' &&
      (puedeAtacar(estado, jugador, sol) ||
        ((sol.id === 'orin' || sol.id === 'resucitadora') && sol.turnosDormido === 0));

    const atacante =
      !esHumano && modo.tipo === 'ATACAR'
        ? humano.soldados.find((s) => s.uid === modo.uidAtacante) ?? null
        : null;
    const protectorRival = !esHumano ? obtenerProtectorDe(rival, sol.uid) : null;
    const objetivoDanio = protectorRival ?? sol;
    const danioPreview =
      atacante && target
        ? calcularDanioAUnidad(estado, humano, atacante, objetivoDanio, rival)
        : null;
    let etiquetaPreview: string | undefined =
      danioPreview !== null
        ? protectorRival
          ? `→Prot -${danioPreview}`
          : danioPreview >= sol.pv + sol.escudo + sol.mantoTrascender
            ? `-${danioPreview} KO`
            : `-${danioPreview}`
        : undefined;
    if (esHumano && modo.tipo === 'UNIR_GEMELOS' && target) {
      etiquetaPreview = 'Unir ×2';
    } else if (esHumano && modo.tipo === 'TRASCENDER_CARTA' && target) {
      etiquetaPreview = 'Trascender';
    } else if (!esHumano && modo.tipo === 'SOPOR' && target) {
      etiquetaPreview = 'Dormir 2R';
    } else if (!esHumano && modo.tipo === 'DIVIDIR_GEMELOS' && target) {
      etiquetaPreview =
        modo.primerObjetivoUid === sol.uid
          ? '1º -3'
          : modo.primerObjetivoUid === undefined
            ? '1º -3'
            : '2º -3';
    }

    const buffs = obtenerBuffsArena(jugador, false);
    const arrastrable =
      esHumano &&
      estado.activo === 0 &&
      estado.subfase === 'JUGANDO' &&
      sol.turnosDormido === 0;

    return (
      <div
        key={sol.uid}
        data-unit-uid={sol.uid}
        onDragOver={(e) => {
          if (e.dataTransfer.types.includes('application/x-equinox-unit')) {
            e.preventDefault();
            e.dataTransfer.dropEffect = 'move';
          } else if (esHumano && e.dataTransfer.types.includes('application/x-equinox-card')) {
            e.preventDefault();
            e.dataTransfer.dropEffect = 'move';
          }
        }}
        onDrop={(e) => {
          const unitRaw = e.dataTransfer.getData('application/x-equinox-unit');
          if (unitRaw) {
            e.preventDefault();
            e.stopPropagation();
            const uidOrigen = unitRaw;
            setArrastreCampoUid(null);
            if (esHumano && uidOrigen !== sol.uid) {
              const orig = humano.soldados.find((s) => s.uid === uidOrigen);
              if (orig && puedeUnirArqueros(estado, humano, uidOrigen, sol.uid)) {
                onUnirArqueros(uidOrigen, sol.uid);
              } else if (orig?.id === 'guardian') {
                onCubrirUnidad(uidOrigen, sol.uid);
              }
            } else if (!esHumano) {
              onAtacarPorArrastre(uidOrigen, sol.uid);
            }
            return;
          }
          const cardRaw = e.dataTransfer.getData('application/x-equinox-card');
          if (cardRaw && esHumano) {
            e.preventDefault();
            e.stopPropagation();
            try {
              const parsed = JSON.parse(cardRaw) as { indiceMano: number; id: IdCarta };
              onSoltarCartaMano(parsed.indiceMano, parsed.id, sol.uid);
            } catch {
              // Ignora carga inválida.
            }
          }
        }}
        className={`${
          opciones?.superpuesta
            ? 'absolute -top-3 -left-1.5 w-full max-w-[106px] z-20'
            : `relative w-full max-w-[106px] ${inspeccionada ? 'z-40' : 'z-10'}`
        } ${opciones?.esCubierta ? 'scale-[0.92] translate-y-2 opacity-85' : ''} ${
          zamarreoKey === sol.uid ? 'eq-anim-zamarreo' : ''
        }`}
      >
        <CardView
          id={sol.id}
          unidad={sol}
          naturalezaLider={NATURALEZA_LIDER[jugador.lider]}
          pvMaxOverride={pvMaxEfectivos(jugador, sol)}
          ataqueOverride={ataqueEfectivoDe(estado, jugador, sol)}
          variante="arena"
          seleccionada={sel}
          objetivoValido={target}
          etiquetaPreview={etiquetaPreview}
          bonoFaseActivo={buffs.bonoFaseActivo}
          talismanIcono={buffs.talismanIcono}
          talismanTooltip={buffs.talismanTooltip}
          estaCubriendo={opciones?.estaCubriendo}
          esCubierta={opciones?.esCubierta}
          draggable={arrastrable}
          onDragStart={(e) => {
            e.dataTransfer.setData('application/x-equinox-unit', sol.uid);
            e.dataTransfer.effectAllowed = 'move';
            setArrastreCampoUid(sol.uid);
          }}
          onDragEnd={() => setArrastreCampoUid(null)}
          deshabilitada={
            esHumano &&
            modo.tipo === 'NINGUNO' &&
            !puedeActuarHumano &&
            estado.subfase === 'JUGANDO'
          }
          esRival={!esHumano}
          onClick={() => onClickUnidad(jugador.indice, sol.uid, false)}
          onLongPress={() => onLongPressUnidad(jugador.indice, sol.uid, false)}
        />
        {inspeccionada &&
          renderPopoverUnidad(jugador, sol, false, idx, REGLAS.maxSoldados)}
      </div>
    );
  };

  const renderFilaSoldados = (jugador: EstadoJugador) => {
    const esHumano = jugador.indice === 0;
    return (
      <div className="grid grid-cols-5 gap-2 sm:gap-3 justify-items-center max-w-[600px] mx-auto w-full px-1">
        {Array.from({ length: REGLAS.maxSoldados }).map((_, idx) => {
          const sol = jugador.soldados[idx];
          if (!sol) {
            return (
              <div
                key={`empty-sol-${jugador.indice}-${idx}`}
                className="eq-arena-slot w-full max-w-[106px] h-[84px] rounded-xl flex items-center justify-center"
                aria-hidden="true"
              >
                <span className="text-[10px] opacity-30 font-display">✧</span>
              </div>
            );
          }

          // Si este soldado está cubriendo a otro aliado vivo, deja su casilla marcada como desplazamiento
          const estaCubriendo = Boolean(
            sol.cubriendoUid && jugador.soldados.some((s) => s.uid === sol.cubriendoUid)
          );
          if (estaCubriendo) {
            const nat = NATURALEZA_LIDER[jugador.lider];
            return (
              <button
                key={`ghost-${sol.uid}`}
                type="button"
                disabled={!esHumano}
                onClick={() => {
                  if (esHumano) onDejarDeCubrir(sol.uid);
                }}
                title={
                  esHumano
                    ? `${nombreCarta(sol.id, nat)} está cubriendo a un aliado. Pulsa para volver a su casilla.`
                    : `${nombreCarta(sol.id, nat)} está cubriendo a un aliado.`
                }
                className="eq-arena-slot w-full max-w-[106px] h-[84px] rounded-xl flex flex-col items-center justify-center gap-0.5 text-[10px] text-[#b8dcff]/85 border-[#9fd0ff]/55 cursor-pointer disabled:cursor-default"
              >
                <ShieldCheck className="w-4 h-4 text-[#9fd0ff]" />
                <span className="font-semibold leading-none">Cubriendo</span>
              </button>
            );
          }

          // Si otro aliado cubre a esta unidad, superponemos al protector delante
          const protector = obtenerProtectorDe(jugador, sol.uid);
          if (protector) {
            const protectorInspeccionado =
              inspeccionUnidad?.jugadorIndice === jugador.indice &&
              !inspeccionUnidad.esDefensa &&
              inspeccionUnidad.uid === protector.uid;
            const cubiertaInspeccionada =
              inspeccionUnidad?.jugadorIndice === jugador.indice &&
              !inspeccionUnidad.esDefensa &&
              inspeccionUnidad.uid === sol.uid;

            return (
              <div
                key={`stack-${sol.uid}`}
                className={`relative w-full max-w-[106px] h-[84px] ${
                  protectorInspeccionado || cubiertaInspeccionada ? 'z-40' : 'z-10'
                }`}
              >
                {renderTarjetaSoldado(jugador, sol, idx, { esCubierta: true })}
                {renderTarjetaSoldado(jugador, protector, idx, {
                  estaCubriendo: true,
                  superpuesta: true,
                })}
              </div>
            );
          }

          return renderTarjetaSoldado(jugador, sol, idx);
        })}
      </div>
    );
  };

  const renderFilaDefensas = (jugador: EstadoJugador) => {
    const esHumano = jugador.indice === 0;
    return (
      <div className="grid grid-cols-3 gap-2 sm:gap-3 justify-items-center max-w-[380px] mx-auto w-full px-1">
        {Array.from({ length: REGLAS.maxDefensas }).map((_, idx) => {
          const def = jugador.defensas[idx];
          if (!def) {
            return (
              <div
                key={`empty-def-${jugador.indice}-${idx}`}
                className="eq-arena-slot eq-arena-slot-def w-full max-w-[106px] h-[78px] rounded-xl flex items-center justify-center"
                aria-hidden="true"
              >
                <span className="text-[10px] opacity-30 font-medium">Def</span>
              </div>
            );
          }

          const target = esObjetivoValido(jugador, def.uid, true);
          const inspeccionada =
            inspeccionUnidad?.jugadorIndice === jugador.indice &&
            inspeccionUnidad.esDefensa &&
            inspeccionUnidad.uid === def.uid;
          const atacante =
            !esHumano && modo.tipo === 'ATACAR'
              ? humano.soldados.find((s) => s.uid === modo.uidAtacante) ?? null
              : null;
          const danioPreview =
            atacante && target ? calcularDanioAUnidad(estado, humano, atacante, def, rival) : null;
          let etiquetaPreview: string | undefined =
            danioPreview !== null
              ? danioPreview >= def.pv + def.escudo + def.mantoTrascender
                ? `-${danioPreview} KO`
                : `-${danioPreview}`
              : undefined;
          if (!esHumano && modo.tipo === 'ARIETE' && target) {
            etiquetaPreview = def.pv <= 0 ? 'Destruir' : `-${REGLAS.danioArieteOperativa} PV`;
          } else if (!esHumano && modo.tipo === 'DIVIDIR_GEMELOS' && target) {
            etiquetaPreview =
              modo.primerObjetivoUid === def.uid
                ? '1º -3'
                : modo.primerObjetivoUid === undefined
                  ? '1º -3'
                  : '2º -3';
          }

          const buffs = obtenerBuffsArena(jugador, true);

          return (
            <div
              key={def.uid}
              data-unit-uid={def.uid}
              onDragOver={(e) => {
                if (!esHumano && e.dataTransfer.types.includes('application/x-equinox-unit')) {
                  e.preventDefault();
                }
              }}
              onDrop={(e) => {
                const unitRaw = e.dataTransfer.getData('application/x-equinox-unit');
                if (!esHumano && unitRaw) {
                  e.preventDefault();
                  e.stopPropagation();
                  setArrastreCampoUid(null);
                  onAtacarPorArrastre(unitRaw, def.uid);
                }
              }}
              className={`relative w-full max-w-[106px] ${inspeccionada ? 'z-40' : 'z-10'} ${
                zamarreoKey === def.uid ? 'eq-anim-zamarreo' : ''
              }`}
            >
              <CardView
                id={def.id}
                unidad={def}
                naturalezaLider={NATURALEZA_LIDER[jugador.lider]}
                pvMaxOverride={pvMaxEfectivos(jugador, def)}
                variante="arena"
                objetivoValido={target}
                etiquetaPreview={etiquetaPreview}
                bonoFaseActivo={buffs.bonoFaseActivo}
                talismanIcono={buffs.talismanIcono}
                talismanTooltip={buffs.talismanTooltip}
                esRival={!esHumano}
                onClick={() => onClickUnidad(jugador.indice, def.uid, true)}
                onLongPress={() => onLongPressUnidad(jugador.indice, def.uid, true)}
              />
              {inspeccionada &&
                renderPopoverUnidad(jugador, def, true, idx, REGLAS.maxDefensas)}
            </div>
          );
        })}
      </div>
    );
  };

  const renderPanelEdificio = (jugador: EstadoJugador, ed: NombreEdificio) => {
    const esHumano = jugador.indice === 0;
    const activo = jugador.residentesActivos.includes(ed);
    const usado = Boolean(jugador.edificiosUsados[ed]);
    const acciones = ACCIONES_PUEBLO.filter((a) => a.edificio === ed);
    const enDescarte = esHumano ? soldadosEnDescarte(humano) : [];
    const recuperables = esHumano ? joyasRecuperables(estado, humano) : [];

    return (
      <div
        className={`relative z-30 w-full max-w-[540px] mx-auto mt-1.5 rounded-xl border-2 px-3 py-2.5 backdrop-blur-md shadow-2xl eq-anim-enter ${
          dia
            ? 'border-[#ffd985]/80 bg-[#241508]/95 text-[#fff4db]'
            : 'border-[#9ec4ff]/80 bg-[#081229]/95 text-[#ebf3ff]'
        }`}
        role="region"
        aria-label={`Detalle de ${ed}`}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-display text-[13px] font-bold tracking-wide">{ed}</span>
              <span className="text-[10px] font-medium opacity-75">
                {!activo
                  ? 'Reabasteciéndose esta fase'
                  : usado
                    ? 'Ya utilizado esta fase'
                    : `Disponible · ${REGLAS.costePueblo}h`}
              </span>
            </div>
            <p className="text-[11px] opacity-85 mt-0.5 leading-snug">
              {DESCRIPCION_EDIFICIO[ed]}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setEdificioAbierto(null)}
            aria-label="Cerrar detalle del edificio"
            className="p-1 rounded-md hover:bg-white/15 shrink-0 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        {esHumano && activo && !usado && (
          <div className="mt-2 pt-2 border-t border-white/15 flex flex-col gap-2">
            <div className="flex flex-wrap gap-1.5">
              {acciones.map((a) => {
                const habilitado =
                  estado.activo === 0 &&
                  estado.subfase === 'JUGANDO' &&
                  puedeUsarEdificio(estado, humano, a.accion);
                const seleccionado = modo.tipo === 'EDIFICIO' && modo.accion === a.accion;

                return (
                  <button
                    key={a.accion}
                    type="button"
                    disabled={!habilitado}
                    onClick={() => {
                      onIniciarEdificio(a.accion);
                      if (a.accion === 'reclutar' || a.accion === 'entregar_torre') {
                        setEdificioAbierto(null);
                      }
                    }}
                    title={a.descripcion}
                    className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold transition-colors disabled:opacity-40 cursor-pointer ${
                      seleccionado
                        ? 'bg-[#e86d35] border-[#ffb891] text-white'
                        : dia
                          ? 'bg-[#3d2510] border-[#ffd985]/60 text-[#fff4db] hover:bg-[#523215]'
                          : 'bg-[#12264f] border-[#9ec4ff]/60 text-[#ebf3ff] hover:bg-[#1a3770]'
                    }`}
                  >
                    {a.titulo} ({REGLAS.costePueblo}h)
                  </button>
                );
              })}
            </div>

            {modo.tipo === 'EDIFICIO' && modo.accion === 'revivir' && ed === 'Catedral' && (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-semibold text-[var(--eq-accent)]">
                  Elige soldado del descarte:
                </span>
                {enDescarte.length === 0 ? (
                  <span className="text-[11px] opacity-70">Sin soldados en el descarte.</span>
                ) : (
                  enDescarte.map((id) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => {
                        onRevivirEnEdificio(id);
                        setEdificioAbierto(null);
                      }}
                      className="px-2 py-1 rounded-md bg-[#1d7a5e] hover:bg-[#249473] text-white text-[11px] font-semibold cursor-pointer"
                    >
                      {nombreCarta(id, NATURALEZA_LIDER[humano.lider])}
                    </button>
                  ))
                )}
              </div>
            )}

            {modo.tipo === 'EDIFICIO' && modo.accion === 'reparar' && ed === 'Taller del Enano' && (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-semibold text-[var(--eq-accent)]">
                  Toca una defensa rota en la mesa o recupera una joya:
                </span>
                {recuperables.map((clave) => (
                  <button
                    key={clave}
                    type="button"
                    onClick={() => {
                      onRecuperarJoyaEnEdificio(clave);
                      setEdificioAbierto(null);
                    }}
                    className="px-2 py-1 rounded-md bg-[#2f63a8] hover:bg-[#3c78c7] text-white text-[11px] font-semibold cursor-pointer"
                  >
                    {formatearJoya(clave)}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    );
  };

  // Datos de potenciadores gratuitos integrados en los extremos del pueblo del jugador
  const esMiTurno = estado.subfase === 'JUGANDO' && estado.activo === 0;
  const idxAtq = humano.mano.indexOf('aumento');
  const idxDef = humano.mano.indexOf('proteccion');
  const cantAtq = humano.mano.filter((id) => id === 'aumento').length;
  const cantDef = humano.mano.filter((id) => id === 'proteccion').length;
  const sinUsosBono = humano.bonosUsadosRonda >= REGLAS.maxBonosTierraPorRonda;
  const atqDeshabilitado = !esMiTurno || sinUsosBono || idxAtq < 0;
  const defDeshabilitado = !esMiTurno || sinUsosBono || idxDef < 0;
  const atqActivo = modo.tipo === 'TRIBUTO' && humano.mano[modo.indiceMano] === 'aumento';
  const defActivo = modo.tipo === 'TRIBUTO' && humano.mano[modo.indiceMano] === 'proteccion';

  const renderPuebloDetras = (jugador: EstadoJugador) => {
    const esHumano = jugador.indice === 0;
    const panelAbiertoAqui =
      edificioAbierto?.jugador === jugador.indice ? edificioAbierto.edificio : null;

    const atacablePorDrop =
      !esHumano &&
      Boolean(arrastreCampoUid) &&
      sinDefensasOperativas(rival);
    const atacablePorGemelos =
      !esHumano &&
      modo.tipo === 'DIVIDIR_GEMELOS' &&
      sinDefensasOperativas(rival);
    const esObjetivoCastillo =
      !esHumano && (puedeAtacarPueblo || atacablePorDrop || atacablePorGemelos);
    const danioCastilloPreview = atacablePorGemelos
      ? REGLAS.danioArquerosGemelosDividido
      : danioAlPueblo;

    const claveCastillo = `castle-${jugador.indice}`;
    const esSolarCastillo = NATURALEZA_LIDER[jugador.lider] === 'Día';

    const nodoCastillo = (
      <button
        type="button"
        data-castle-owner={jugador.indice}
        onClick={() => {
          if (esObjetivoCastillo) onClickPuebloRival();
        }}
        onDragOver={(e) => {
          if (!esHumano && e.dataTransfer.types.includes('application/x-equinox-unit')) {
            e.preventDefault();
            e.dataTransfer.dropEffect = 'move';
          }
        }}
        onDrop={(e) => {
          const unitRaw = e.dataTransfer.getData('application/x-equinox-unit');
          if (!esHumano && unitRaw) {
            e.preventDefault();
            e.stopPropagation();
            setArrastreCampoUid(null);
            onAtacarPorArrastre(unitRaw, null);
          }
        }}
        title={
          esObjetivoCastillo
            ? `¡Atacar el Castillo de ${jugador.lider}! (${danioCastilloPreview} de daño)`
            : `Castillo de ${jugador.lider}: ${jugador.pv}/${REGLAS.pvPuebloInicial} PV${
                !esHumano ? ' (destruye sus defensas para atacar)' : ''
              }`
        }
        className={`relative z-10 mx-auto flex flex-col items-center transition-transform shrink-0 ${
          esObjetivoCastillo
            ? 'hover:scale-105 cursor-pointer drop-shadow-[0_0_16px_rgba(255,112,56,0.95)]'
            : 'cursor-default drop-shadow-[0_4px_10px_rgba(0,0,0,0.8)]'
        } ${zamarreoKey === claveCastillo ? 'eq-anim-zamarreo' : ''}`}
      >
        {esObjetivoCastillo && (
          <span className="absolute -top-3 left-1/2 -translate-x-1/2 z-30 inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-[#e84b2c] border border-[#ffe4d6] text-white text-[9.5px] font-extrabold shadow-lg whitespace-nowrap">
            <Swords className="w-2.5 h-2.5" />
            -{danioCastilloPreview} PV
          </span>
        )}
        <div className="relative w-[96px] h-[68px] sm:w-[116px] sm:h-[78px]">
          <img
            src={CASTILLO_IMG}
            alt={`Castillo de ${jugador.lider}`}
            referrerPolicy="no-referrer"
            className={`w-full h-full object-contain eq-building-mask eq-pixelated ${
              esSolarCastillo
                ? 'brightness-[1.08] saturate-[1.12]'
                : 'hue-rotate-[175deg] brightness-[1.06] saturate-[1.16]'
            }`}
          />
        </div>
      </button>
    );

    const nodoEdificios = (
      <div className="relative z-20 -mt-7 sm:-mt-8 flex items-end justify-center gap-0.5 sm:gap-2">
        {EDIFICIOS_PUEBLO.map((ed, idx) => {
          const activo = jugador.residentesActivos.includes(ed);
          const usado = Boolean(jugador.edificiosUsados[ed]);
          const abierto = panelAbiertoAqui === ed;
          const estadoTexto = !activo ? 'Fuera' : usado ? 'Usado' : `${REGLAS.costePueblo}h`;
          // Catedral ligeramente elevada al frente para arropar el centro del castillo
          const desplazamiento = idx === 1 ? 'translate-y-1.5 scale-[1.04]' : '';

          return (
            <button
              key={ed}
              type="button"
              onClick={() =>
                setEdificioAbierto((prev) =>
                  prev && prev.jugador === jugador.indice && prev.edificio === ed
                    ? null
                    : { jugador: jugador.indice, edificio: ed }
                )
              }
              title={`${ed} — ${DESCRIPCION_EDIFICIO[ed]}`}
              className={`group flex flex-col items-center bg-transparent border-0 p-0 transition-transform hover:-translate-y-1 cursor-pointer ${desplazamiento} ${
                abierto ? 'scale-105 drop-shadow-[0_0_12px_rgba(255,216,120,0.95)]' : ''
              }`}
            >
              <div className="w-[62px] h-[52px] sm:w-[80px] sm:h-[64px]">
                <BuildingArt
                  edificio={ed}
                  esSolar={dia}
                  activo={activo}
                  usado={usado}
                />
              </div>
              <div className="-mt-1.5 flex items-center gap-1 leading-none px-1.5 py-0.5 rounded-full bg-black/58 backdrop-blur-[2px] shadow">
                <span className="text-[9.5px] font-bold text-[#fff4df] whitespace-nowrap">
                  {NOMBRE_CORTO_EDIFICIO[ed]}
                </span>
                <span
                  className={`text-[8.5px] font-semibold tabular-nums ${
                    !activo
                      ? 'text-white/40'
                      : usado
                        ? 'text-white/55'
                        : dia
                          ? 'text-[#ffd884]'
                          : 'text-[#9ee0ff]'
                  }`}
                >
                  {estadoTexto}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    );

    return (
      <div className="flex flex-col items-center px-1 sm:px-2 w-full">
        <div
          className={`flex items-center w-full ${
            esHumano ? 'justify-between gap-2 max-w-[780px]' : 'justify-center'
          }`}
        >
          {/* Extremo izquierdo del pueblo propio: botón Ataque */}
          {esHumano && (
            <BotonTributoPueblo
              tipo="aumento"
              cantidad={cantAtq}
              activo={atqActivo}
              deshabilitado={atqDeshabilitado}
              subtexto={`${humano.bonosUsadosRonda}/${REGLAS.maxBonosTierraPorRonda} ronda`}
              onClick={() => {
                if (atqDeshabilitado) return;
                onSeleccionarTributo(idxAtq);
              }}
              onLongPress={() => onLongPressCarta('aumento')}
            />
          )}

          {/* Centro: Castillo atrás en el eje central cubierto por los 3 edificios realistas sin bordes */}
          <div className="flex flex-col items-center justify-center flex-1 min-w-0">
            {nodoCastillo}
            {nodoEdificios}
          </div>

          {/* Extremo derecho del pueblo propio: botón Defensa */}
          {esHumano && (
            <BotonTributoPueblo
              tipo="proteccion"
              cantidad={cantDef}
              activo={defActivo}
              deshabilitado={defDeshabilitado}
              subtexto={`${humano.bonosUsadosRonda}/${REGLAS.maxBonosTierraPorRonda} ronda`}
              onClick={() => {
                if (defDeshabilitado) return;
                onSeleccionarTributo(idxDef);
              }}
              onLongPress={() => onLongPressCarta('proteccion')}
            />
          )}
        </div>

        {panelAbiertoAqui && renderPanelEdificio(jugador, panelAbiertoAqui)}
      </div>
    );
  };

  const rivalFavorecido = bonoFaseDeLider(estado, rival) > 0;
  const humanoFavorecido = bonoFaseDeLider(estado, humano) > 0;
  const claseFavorRival = rivalFavorecido
    ? dia
      ? 'eq-territory-favored-solar'
      : 'eq-territory-favored-lunar'
    : 'eq-territory-muted';
  const claseFavorHumano = humanoFavorecido
    ? dia
      ? 'eq-territory-favored-solar'
      : 'eq-territory-favored-lunar'
    : 'eq-territory-muted';

  return (
    <section
      ref={arenaRef}
      aria-label="Campo de batalla unificado"
      className={`relative w-full min-h-[420px] flex-1 rounded-2xl flex flex-col justify-between transition-shadow ${
        dia ? 'eq-arena-solar' : 'eq-arena-lunar'
      } ${arenaDropActivo || arrastreMano ? 'ring-2 ring-[#ffe082] shadow-[0_0_28px_rgba(255,212,110,0.65)]' : ''}`}
      onDragOver={(e) => {
        if (e.dataTransfer.types.includes('application/x-equinox-card')) {
          e.preventDefault();
          e.dataTransfer.dropEffect = 'move';
          if (!arenaDropActivo) setArenaDropActivo(true);
        }
      }}
      onDragLeave={(e) => {
        if (e.currentTarget === e.target) setArenaDropActivo(false);
      }}
      onDrop={(e) => {
        setArenaDropActivo(false);
        const cardRaw = e.dataTransfer.getData('application/x-equinox-card');
        if (cardRaw) {
          e.preventDefault();
          try {
            const parsed = JSON.parse(cardRaw) as { indiceMano: number; id: IdCarta };
            onSoltarCartaMano(parsed.indiceMano, parsed.id);
          } catch {
            // Ignora datos no válidos.
          }
        }
      }}
      onClick={() => {
        if (inspeccionUnidad) onCerrarInspeccionUnidad();
      }}
    >
      {/* Capa interior recortada para el arte pixel art de la arena y los efectos de fase */}
      <div className="absolute inset-0 rounded-2xl overflow-hidden pointer-events-none" aria-hidden="true">
        <div
          className={`absolute inset-0 bg-cover bg-center eq-pixelated saturate-[0.98] ${
            brilloEscena === 'bajo'
              ? 'brightness-[0.65]'
              : brilloEscena === 'alto'
                ? 'brightness-[0.94]'
                : 'brightness-[0.8]'
          }`}
          style={{ backgroundImage: `url('${arenaImg}')` }}
        />
        <div
          className={`absolute inset-0 ${
            dia
              ? 'bg-gradient-to-b from-[#2b1836]/42 via-[#21130d]/24 to-[#2d1a0f]/48'
              : 'bg-gradient-to-b from-[#101e4d]/42 via-[#15143d]/24 to-[#0b193d]/48'
          }`}
        />
        {particulasActivas && <div className="absolute inset-0 eq-starfield opacity-50" />}
      </div>

      {/* Animación física de carta impactando directamente en otra carta o en el castillo */}
      {golpeVisual && (
        <div
          key={golpeVisual.uid}
          className="absolute inset-0 z-50 pointer-events-none overflow-hidden rounded-2xl"
          aria-hidden="true"
        >
          <div
            className="absolute eq-direct-hit-ghost w-[78px] sm:w-[90px]"
            style={
              {
                left: `${golpeVisual.startX}px`,
                top: `${golpeVisual.startY}px`,
                '--eq-lunge-x': `${golpeVisual.dx}px`,
                '--eq-lunge-y': `${golpeVisual.dy}px`,
              } as React.CSSProperties
            }
          >
            <div className="rounded-xl shadow-[0_0_26px_rgba(255,214,110,0.92)] ring-2 ring-white/90 overflow-hidden">
              <CardView
                id={golpeVisual.atacanteId}
                naturalezaLider={golpeVisual.naturaleza}
                variante="arena"
              />
            </div>
          </div>

          <div
            className="absolute eq-impact-burst flex items-center justify-center"
            style={{
              left: `${golpeVisual.endX}px`,
              top: `${golpeVisual.endY}px`,
              animationDelay: '210ms',
            }}
          >
            <div className="w-24 h-24 rounded-full bg-[radial-gradient(circle,rgba(255,255,235,0.98)_0%,rgba(255,176,58,0.8)_42%,rgba(255,82,58,0)_74%)]" />
            <span className="absolute font-display text-lg font-extrabold text-[#fffef5] drop-shadow-[0_2px_8px_rgba(0,0,0,0.95)] tabular-nums">
              {golpeVisual.esMuerte ? `-${golpeVisual.danio} KO!` : `-${golpeVisual.danio}`}
            </span>
          </div>
        </div>
      )}

      {/* Semicírculos compactos de Horas en el costado izquierdo con botón Pasar ENTRE ambas */}
      <div
        className="absolute left-0 top-1/2 -translate-y-1/2 z-20 flex flex-col items-start gap-1.5 pointer-events-auto"
        aria-label="Horas disponibles"
      >
        <div
          title={`${rival.lider}: ${rival.horas}/${REGLAS.horasMaximas} horas`}
          aria-label={`Horas de ${rival.lider}: ${rival.horas} de ${REGLAS.horasMaximas}`}
          className={`eq-hour-semi w-8 h-9 sm:w-9 sm:h-10 border-2 flex items-center justify-center pr-1.5 transition-opacity ${
            estado.activo === 1 && estado.subfase === 'JUGANDO'
              ? 'border-[#ff9c7a]/95 bg-[#3d1518]/92 text-[#ffe9e0] shadow-[0_0_12px_rgba(255,112,72,0.65)]'
              : 'border-white/30 bg-[#121629]/82 text-white/80'
          }`}
        >
          <span className="text-[13px] sm:text-[14px] font-extrabold tabular-nums leading-none">
            {rival.horas}
          </span>
        </div>
        <button
          type="button"
          disabled={estado.subfase !== 'JUGANDO' || estado.activo !== 0}
          onClick={onPasarTurno}
          className="eq-turn-button px-2 py-1 rounded-r-full text-[9.5px] font-bold tracking-wide whitespace-nowrap disabled:opacity-40"
        >
          Pasar
        </button>
        <div
          title={`Tú (${humano.lider}): ${humano.horas}/${REGLAS.horasMaximas} horas`}
          aria-label={`Tus horas: ${humano.horas} de ${REGLAS.horasMaximas}`}
          className={`eq-hour-semi w-8 h-9 sm:w-9 sm:h-10 border-2 flex items-center justify-center pr-1.5 transition-opacity ${
            estado.activo === 0 && estado.subfase === 'JUGANDO'
              ? 'border-[#8be0ff]/95 bg-[#0c2747]/94 text-[#e3f7ff] shadow-[0_0_12px_rgba(86,204,255,0.7)]'
              : 'border-white/30 bg-[#121629]/82 text-white/80'
          }`}
        >
          <span className="text-[13px] sm:text-[14px] font-extrabold tabular-nums leading-none">
            {humano.horas}
          </span>
        </div>
      </div>

      {/* MITAD RIVAL (frente a ti, pueblo ilustrado detrás; acepta drop para ataque directo) */}
      <div
        onDragOver={(e) => {
          if (e.dataTransfer.types.includes('application/x-equinox-unit')) {
            e.preventDefault();
          }
        }}
        onDrop={(e) => {
          const unitRaw = e.dataTransfer.getData('application/x-equinox-unit');
          if (unitRaw) {
            e.preventDefault();
            setArrastreCampoUid(null);
            onAtacarPorArrastre(unitRaw, null);
          }
        }}
        className={`relative flex flex-col gap-2 pt-3 pb-2.5 pl-8 sm:pl-10 pr-2 rounded-t-2xl transition-opacity ${
          inspeccionUnidad?.jugadorIndice === 1 ? 'z-30' : 'z-10'
        } ${claseFavorRival}`}
      >
        {particulasActivas && rivalFavorecido && renderParticulasFase()}
        {renderPuebloDetras(rival)}
        {renderFilaDefensas(rival)}
        {renderFilaSoldados(rival)}
      </div>

      {/* LÍNEA DEL EQUINOCCIO CENTRAL: compacta en una sola fila */}
      <div className="relative z-10 pl-9 sm:pl-11 pr-12 sm:pr-3.5 py-1.5 my-0.5 flex flex-wrap items-center justify-between gap-2 eq-equinox-seam">
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <span
            className={`hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[10.5px] font-bold tracking-wide shrink-0 ${
              dia
                ? 'border-[#ffd470]/70 bg-[#3b2206]/85 text-[#ffe6a6]'
                : 'border-[#9ecbff]/70 bg-[#0d1f47]/85 text-[#dceeff]'
            }`}
          >
            {dia ? <Flame className="w-3 h-3" /> : <Snowflake className="w-3 h-3" />}
            {dia ? 'Solar' : 'Lunar'}
          </span>
          <span className="text-[11.5px] sm:text-[12px] font-semibold text-white leading-tight truncate">
            {textoGuia}
          </span>
        </div>

        <div className="flex items-center gap-1 shrink-0 flex-wrap">
          {modo.tipo === 'DESPLEGAR' && onDesplegarEnCarril && (
            <>
              {([0, 1, 2] as Carril[]).map((c) => (
                <button
                  key={`lane-2d-${c}`}
                  type="button"
                  onClick={() => onDesplegarEnCarril(c)}
                  className="px-2 py-1 rounded-md border border-[#fde047]/80 bg-[#854d0e]/90 hover:bg-[#a16207] text-[#fef9c3] text-[10.5px] font-bold cursor-pointer"
                >
                  {c === 0 ? 'Izq' : c === 1 ? 'Centro' : 'Der'}
                </button>
              ))}
              {onAjustarBonoPreDespliegue && (() => {
                const maxBonoRonda = Math.max(0, REGLAS.maxBonosTierraPorRonda - humano.bonosUsadosRonda);
                const dispAtq = humano.mano.filter((x) => x === 'aumento').length;
                const dispDef = humano.mano.filter((x) => x === 'proteccion').length;
                const usadosPre = modo.bonosAtq + modo.bonosDef;
                const hayCupo = usadosPre < maxBonoRonda;
                return (
                  <>
                    <button
                      type="button"
                      disabled={modo.bonosAtq === 0 && (dispAtq <= modo.bonosAtq || !hayCupo)}
                      onClick={() => onAjustarBonoPreDespliegue('aumento', modo.bonosAtq > 0 && !hayCupo ? -1 : 1)}
                      className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-[10.5px] font-extrabold cursor-pointer disabled:opacity-40 transition-all ${
                        modo.bonosAtq > 0
                          ? 'border-[#ffe394] bg-gradient-to-b from-[#b83714] to-[#5c1608] text-[#fff4d6] shadow-[0_0_10px_rgba(249,115,22,0.45)]'
                          : 'border-[#e59b47]/70 bg-gradient-to-b from-[#54200c] to-[#2b0f05] text-[#ffd48c] hover:brightness-115'
                      }`}
                    >
                      <Swords className="w-3 h-3" />
                      +ATQ{modo.bonosAtq > 0 ? `×${modo.bonosAtq}` : ''}
                    </button>
                    <button
                      type="button"
                      disabled={modo.bonosDef === 0 && (dispDef <= modo.bonosDef || !hayCupo)}
                      onClick={() => onAjustarBonoPreDespliegue('proteccion', modo.bonosDef > 0 && !hayCupo ? -1 : 1)}
                      className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-[10.5px] font-extrabold cursor-pointer disabled:opacity-40 transition-all ${
                        modo.bonosDef > 0
                          ? 'border-[#b0e8ff] bg-gradient-to-b from-[#1a679c] to-[#0a2d4f] text-[#e6f7ff] shadow-[0_0_10px_rgba(56,189,248,0.42)]'
                          : 'border-[#63bdf0]/70 bg-gradient-to-b from-[#143d63] to-[#0a2038] text-[#a3e0ff] hover:brightness-115'
                      }`}
                    >
                      <Shield className="w-3 h-3" />
                      +ESC{modo.bonosDef > 0 ? `×${modo.bonosDef}` : ''}
                    </button>
                  </>
                );
              })()}
            </>
          )}

          {orinDisponible && (
            <button
              type="button"
              disabled={!puedeUsarMartillo}
              onClick={onClickMartillo}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-[#ffd88a]/60 bg-[#2b1e10]/85 text-[#ffeec9] text-[10.5px] font-semibold disabled:opacity-45 cursor-pointer"
            >
              <Hammer className="w-3 h-3" />
              Martillo
            </button>
          )}

          {resucitadoraDisponible && (
            <button
              type="button"
              disabled={!puedeUsarResucitadora}
              onClick={onClickResucitadora}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-[#96f0d2]/60 bg-[#10292b]/85 text-[#dcfef2] text-[10.5px] font-semibold disabled:opacity-45 cursor-pointer"
            >
              <Sparkles className="w-3 h-3" />
              Revivir
            </button>
          )}

          {puedeUnirGemelosSeleccionado && onIniciarUnirGemelosSeleccionado && (
            <button
              type="button"
              onClick={onIniciarUnirGemelosSeleccionado}
              title="Une dos Arqueros en Arqueros gemelos (6 de daño o 3+3 dividido)"
              className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-[#86efac]/75 bg-[#14532d]/90 hover:bg-[#166534] text-[#dcfce7] text-[10.5px] font-semibold cursor-pointer"
            >
              <Swords className="w-3 h-3" />
              Unir
            </button>
          )}

          {puedeDividirGemelosSeleccionado && onIniciarDividirGemelosSeleccionado && (
            <button
              type="button"
              onClick={onIniciarDividirGemelosSeleccionado}
              title="Reparte el ataque de 6 en dos golpes de 3 y 3 entre rivales"
              className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-[#86efac]/75 bg-[#166534]/90 hover:bg-[#15803d] text-[#dcfce7] text-[10.5px] font-semibold cursor-pointer"
            >
              <Swords className="w-3 h-3" />
              3+3
            </button>
          )}

          {puedeDividirGemelosSeleccionado && onIniciarLluviaFlechas && (
            <button
              type="button"
              onClick={onIniciarLluviaFlechas}
              title="Lluvia de flechas: 2 de daño a todas las unidades y defensas rivales en la fila elegida"
              className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-[#fde047]/80 bg-[#713f12]/90 hover:bg-[#854d0e] text-[#fef9c3] text-[10.5px] font-semibold cursor-pointer"
            >
              <Swords className="w-3 h-3" />
              Lluvia 2
            </button>
          )}

          {modo.tipo === 'LLUVIA_FLECHAS' &&
            onLluviaFlechasEnCarril &&
            ([0, 1, 2] as Carril[]).map((carril) => (
              <button
                key={`lluvia-${carril}`}
                type="button"
                onClick={() => onLluviaFlechasEnCarril(carril)}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-[#fde047]/85 bg-[#854d0e]/95 hover:bg-[#a16207] text-[#fef9c3] text-[10.5px] font-bold cursor-pointer"
              >
                {nombreCarril(carril)}
              </button>
            ))}

          {puedeCubrirSeleccionado && onIniciarCubrirSeleccionado && (
            <button
              type="button"
              onClick={onIniciarCubrirSeleccionado}
              title="Solo el Guardián puede cubrir (+2 PV mientras cubre: 6 PV)"
              className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-[#9fd0ff]/75 bg-[#1c3d7a]/90 hover:bg-[#2550a0] text-[#eaf4ff] text-[10.5px] font-semibold cursor-pointer"
            >
              <ShieldCheck className="w-3 h-3" />
              Cubrir
            </button>
          )}

          {puedeSacrificarSeleccionado && onSacrificarSeleccionado && (
            <button
              type="button"
              onClick={onSacrificarSeleccionado}
              title="Sacrificar esta unidad de emergencia para ganar +1 hora (no cede el turno)"
              className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-[#ff8e8e]/70 bg-[#4a1218]/90 hover:bg-[#661922] text-[#ffe1e1] text-[10.5px] font-semibold cursor-pointer"
            >
              <Skull className="w-3 h-3" />
              +1h
            </button>
          )}

          {modo.tipo === 'HADA' && (
            <>
              {rival.soldados.length > 0 && (
                <>
                  <button
                    type="button"
                    onClick={() => onCambiarModoHada?.('uno')}
                    className={`px-2 py-1 rounded-md border text-[10px] font-bold cursor-pointer ${
                      modo.modoAtaque === 'uno'
                        ? 'border-[#fde047] bg-[#f59e0b] text-[#1c1003]'
                        : 'border-[#fde047]/60 bg-[#452408] text-[#fef08a]'
                    }`}
                  >
                    2 a 1
                  </button>
                  {rival.soldados.length >= 2 && (
                    <button
                      type="button"
                      onClick={() => onCambiarModoHada?.('dos')}
                      className={`px-2 py-1 rounded-md border text-[10px] font-bold cursor-pointer ${
                        (modo.modoAtaque ?? 'dos') === 'dos'
                          ? 'border-[#fde047] bg-[#f59e0b] text-[#1c1003]'
                          : 'border-[#fde047]/60 bg-[#452408] text-[#fef08a]'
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
                className="px-2 py-1 rounded-md border border-[#7dd3fc]/70 bg-[#0c3559] text-[#e0f2fe] text-[10px] font-bold cursor-pointer"
              >
                Colocar {nombreCarril(modo.carril ?? 1)}
              </button>
            </>
          )}

          {modo.tipo === 'DESPLEGAR' &&
            modo.idCarta === 'guardian' &&
            humano.soldados.some((s) => !s.cubriendoUid) && (
              <button
                type="button"
                onClick={() => onToggleGuardianEntrarCubriendo?.()}
                className={`inline-flex items-center gap-1 px-2 py-1 rounded-md border text-[10px] font-bold cursor-pointer ${
                  modo.entrarCubriendo
                    ? 'border-[#7dd3fc] bg-[#0284c7] text-white'
                    : 'border-[#38bdf8]/65 bg-[#0e2240] text-[#bae6fd]'
                }`}
              >
                <Shield className="w-3 h-3" />
                {modo.entrarCubriendo ? 'Toca aliado' : 'Entrar cubr.'}
              </button>
            )}

          {puedeInvocarHadaSeleccionado && onInvocarHadaCampeon && (
            <button
              type="button"
              onClick={onInvocarHadaCampeon}
              title="Habilidad del Campeón (1h): invoca un Hada directamente al campo"
              className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-[#fde68a]/80 bg-[#b45309]/95 hover:bg-[#d97706] text-[#fffbeb] text-[10.5px] font-semibold cursor-pointer"
            >
              <Sparkles className="w-3 h-3" />
              Hada (1h)
            </button>
          )}

          {modo.tipo !== 'NINGUNO' && (
            <button
              type="button"
              onClick={onCancelarModo}
              className="px-2 py-1 rounded-md border border-white/35 bg-black/50 text-white text-[10.5px] font-semibold hover:bg-white/15 whitespace-nowrap cursor-pointer"
            >
              Cancelar
            </button>
          )}
        </div>
      </div>

      {/* MITAD DEL JUGADOR (frente al rival, pueblo ilustrado con botones Atq/Def a los extremos) */}
      <div
        className={`relative flex flex-col gap-2 pt-2.5 pb-3 pl-8 sm:pl-10 pr-2 rounded-b-2xl transition-opacity ${
          inspeccionUnidad?.jugadorIndice === 0 ? 'z-30' : 'z-10'
        } ${claseFavorHumano}`}
      >
        {particulasActivas && humanoFavorecido && renderParticulasFase()}
        {modo.tipo === 'DESPLEGAR' && onDesplegarEnCarril && (
          <div className="grid grid-cols-3 gap-2 max-w-[560px] mx-auto w-full px-1 pb-1">
            {([0, 1, 2] as Carril[]).map((c) => (
              <button
                key={`deploy-pad-2d-${c}`}
                type="button"
                onClick={() => onDesplegarEnCarril(c)}
                className="py-2 rounded-xl border-2 border-[#fde047] bg-[#854d0e]/70 hover:bg-[#a16207]/90 text-[#fef9c3] font-display text-[11.5px] font-bold tracking-wider shadow-[0_0_16px_rgba(250,204,21,0.45)] cursor-pointer transition-transform hover:-translate-y-0.5"
              >
                {c === 0 ? 'IZQ' : c === 1 ? 'CENTRO' : 'DER'}
              </button>
            ))}
          </div>
        )}
        {renderFilaSoldados(humano)}
        {renderFilaDefensas(humano)}
        {renderPuebloDetras(humano)}
      </div>
    </section>
  );
};
