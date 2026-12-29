import React, { useEffect, useRef, useState } from 'react';
import { Check, FastForward, Sun, Moon, Star, Sparkles } from 'lucide-react';
import {
  CARTAS,
  EstadoPartida,
  IdCarta,
  LISTA_CARTAS_MAZO,
  NATURALEZA_LIDER,
  NombreTalisman,
  REGLAS,
  SIGNOS_EQUINOCCIO,
  SignoEquinoccio,
  SignoPpt,
  TALISMANES,
  cartasSobrantes,
  esDia,
  nombreCarta,
  soldadosEnDescarte,
  talismanesDisponibles,
} from '../game';
import { CardView } from './CardView';
import { TalismanCrest } from './TalismanCrest';
import { GemSvg } from './TalismanJewelsHud';
import { AstralTennisBattle, ResultadoBatallaAstral } from './AstralTennisBattle';

const ALTAR_BACKDROP = '/src/assets/images/equinox_altar_backdrop_1798474009435.jpg';

interface ModalContainerProps {
  children: React.ReactNode;
  titulo: string;
  subtitulo?: string;
  ancho?: 'md' | 'lg';
}

const ModalContainer: React.FC<ModalContainerProps> = ({
  children,
  titulo,
  subtitulo,
  ancho = 'md',
}) => (
  <div
    className="fixed inset-0 z-40 bg-[#060914]/84 flex items-center justify-center p-4 eq-anim-fade"
    role="dialog"
    aria-modal="true"
  >
    <div
      className={`w-full ${
        ancho === 'lg' ? 'max-w-[680px]' : 'max-w-[520px]'
      } max-h-[90dvh] overflow-y-auto eq-scroll rounded-2xl border border-[var(--eq-border-strong)] bg-[var(--eq-surface-elevated)] text-[var(--eq-text)] p-5 sm:p-6 text-center`}
    >
      <h2 className="font-display text-2xl font-bold">{titulo}</h2>
      {subtitulo && (
        <p className="mt-1.5 text-[13px] text-[var(--eq-text-muted)]">{subtitulo}</p>
      )}
      <div className="mt-5">{children}</div>
    </div>
  </div>
);

interface GameModalsProps {
  estado: EstadoPartida;
  resucitarModal: { uid: string; elegidos: IdCarta[] } | null;
  mostrarRepartoAnimado?: boolean;
  onTerminarReparto?: () => void;
  onElegirInicial: (id: IdCarta) => void;
  onDescartar: (indice: number) => void;
  onElegirTalisman: (nombre: NombreTalisman) => void;
  onResolverEquinoccio: (signo: SignoEquinoccio) => void;
  onResolverPptCielo: (signo: SignoPpt) => void;
  onCartaCielo: (id: IdCarta) => void;
  onGolpeCielo: (objetivo: 'lider' | string) => void;
  onFinalizarBatallaAstral?: (resultado: ResultadoBatallaAstral) => void;
  sonidoActivo?: boolean;
  reducirAnimaciones?: boolean;
  onToggleResucitar: (id: IdCarta) => void;
  onConfirmarResucitar: () => void;
  onCancelarResucitar: () => void;
  onReiniciar: () => void;
  onVolverInicio: () => void;
}

export const GameModals: React.FC<GameModalsProps> = ({
  estado,
  resucitarModal,
  mostrarRepartoAnimado = false,
  onTerminarReparto,
  onElegirInicial,
  onDescartar,
  onElegirTalisman,
  onResolverEquinoccio,
  onCartaCielo,
  onFinalizarBatallaAstral,
  sonidoActivo = true,
  reducirAnimaciones = false,
  onToggleResucitar,
  onConfirmarResucitar,
  onCancelarResucitar,
  onReiniciar,
  onVolverInicio,
}) => {
  const humano = estado.jugadores[0];
  const rival = estado.jugadores[1];
  const [cartaExtraElegida, setCartaExtraElegida] = useState<IdCarta | null>(null);
  const [volteadas, setVolteadas] = useState<number[]>([]);
  const flipTimersRef = useRef<number[]>([]);

  useEffect(() => {
    if (estado.subfase !== 'ELECCION_INICIAL') {
      setCartaExtraElegida(null);
      setVolteadas([]);
      flipTimersRef.current.forEach((t) => window.clearTimeout(t));
      flipTimersRef.current = [];
    }
  }, [estado.subfase]);

  useEffect(() => {
    return () => {
      flipTimersRef.current.forEach((t) => window.clearTimeout(t));
      flipTimersRef.current = [];
    };
  }, []);

  useEffect(() => {
    if (estado.subfase === 'ELECCION_INICIAL' && mostrarRepartoAnimado) {
      setVolteadas([]);
    }
  }, [estado.subfase, mostrarRepartoAnimado]);

  if (estado.subfase === 'ELECCION_INICIAL' && mostrarRepartoAnimado) {
    const nat = NATURALEZA_LIDER[humano.lider];
    const esSolar = nat === 'Día';
    const total = humano.mano.length;
    const cantidadAbanico = Math.min(12, Math.max(total + 4, humano.mazo.length > 8 ? 11 : total + 2));
    // mapa: posición del abanico -> índice real de carta revelada en humano.mano
    const pickOrden = volteadas;
    const repartoCompleto = pickOrden.length >= total;

    const elegirCartaAbanico = (slotIdx: number) => {
      setVolteadas((prev) => {
        if (prev.includes(slotIdx) || prev.length >= total) return prev;
        return [...prev, slotIdx];
      });
    };

    const elegirAlAzarRestantes = () => {
      flipTimersRef.current.forEach((t) => window.clearTimeout(t));
      flipTimersRef.current = [];
      const faltan = total - pickOrden.length;
      if (faltan <= 0) return;
      const libres: number[] = [];
      for (let i = 0; i < cantidadAbanico; i++) {
        if (!pickOrden.includes(i)) libres.push(i);
      }
      // Mezcla rápida para sensación de azar real
      for (let i = libres.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [libres[i], libres[j]] = [libres[j], libres[i]];
      }
      libres.slice(0, faltan).forEach((slotIdx, step) => {
        const timer = window.setTimeout(() => {
          setVolteadas((prev) =>
            prev.includes(slotIdx) || prev.length >= total ? prev : [...prev, slotIdx]
          );
        }, step * 210);
        flipTimersRef.current.push(timer);
      });
    };

    const centro = (cantidadAbanico - 1) / 2;

    return (
      <div
        className="fixed inset-0 z-40 flex items-center justify-center overflow-hidden p-2 sm:p-3 eq-anim-fade"
        role="dialog"
        aria-modal="true"
        aria-label="Baraja abierta volteada para robar tu mano inicial"
      >
        <img
          src={ALTAR_BACKDROP}
          alt=""
          decoding="async"
          referrerPolicy="no-referrer"
          aria-hidden="true"
          className="fixed inset-0 w-full h-full object-cover object-center"
        />
        <div
          className="fixed inset-0 bg-gradient-to-b from-[#070b18]/86 via-[#0a1026]/82 to-[#070b18]/96"
          aria-hidden="true"
        />
        <div
          className={`relative z-10 w-full max-w-[960px] h-[calc(100dvh-16px)] max-h-[590px] flex flex-col justify-between overflow-hidden rounded-2xl border-2 px-3 py-3 sm:px-5 sm:py-4 text-center shadow-[0_14px_40px_rgba(0,0,0,0.72)] ${
            esSolar
              ? 'border-[#f5c763]/70 bg-[#18110b]/94 text-[#fff6df]'
              : 'border-[#8ec2ff]/70 bg-[#0b1328]/94 text-[#eef5ff]'
          }`}
        >
          <div className="shrink-0">
            <p className="text-[10.5px] font-semibold tracking-[0.16em] uppercase opacity-80 inline-flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" />
              Baraja del Destino · {humano.lider}
            </p>
            <h2
              className="mt-0.5 font-display text-xl sm:text-3xl font-bold tracking-wide leading-tight"
              style={{ textWrap: 'balance' }}
            >
              {repartoCompleto
                ? '¡Tu mano inicial está lista!'
                : `Saca ${total - pickOrden.length} ${total - pickOrden.length === 1 ? 'carta' : 'cartas'} de la baraja`}
            </h2>
            <p className="mt-0.5 text-[11.5px] sm:text-[12.5px] opacity-80">
              {repartoCompleto
                ? 'El azar habló. Ahora podrás elegir 1 carta extra de tu mazo.'
                : `Toca las cartas boca abajo para revelarlas (${pickOrden.length}/${total}).`}
            </p>
          </div>

          {/* Baraja abierta en abanico fluido sin barras de desplazamiento */}
          <div className="flex-1 min-h-0 flex items-center justify-center overflow-hidden px-1 sm:px-4">
            <div className="relative w-full max-w-[820px] h-[168px] sm:h-[212px] flex items-end justify-center overflow-visible">
              {Array.from({ length: cantidadAbanico }).map((_, slotIdx) => {
                const pickIndex = pickOrden.indexOf(slotIdx);
                const estaElegida = pickIndex >= 0;
                const cartaId = estaElegida ? humano.mano[pickIndex] : null;
                const rel = slotIdx - centro;
                const rotDeg = rel * 3.1;
                const arcY = Math.abs(rel) * Math.abs(rel) * 1.15;
                const pctLeft =
                  cantidadAbanico <= 1 ? 50 : 6 + (slotIdx / (cantidadAbanico - 1)) * 88;
                const deshabilitada = !estaElegida && repartoCompleto;

                return (
                  <button
                    key={`fan-${slotIdx}`}
                    type="button"
                    disabled={deshabilitada}
                    onClick={() => elegirCartaAbanico(slotIdx)}
                    aria-label={
                      estaElegida && cartaId
                        ? `Carta elegida: ${nombreCarta(cartaId, nat)}`
                        : `Sacar carta boca abajo ${slotIdx + 1}`
                    }
                    style={{
                      left: `${pctLeft}%`,
                      bottom: '10px',
                      transform: estaElegida
                        ? `translate(-50%, -26px) rotate(${rotDeg * 0.2}deg) scale(1.06)`
                        : `translate(-50%, ${arcY}px) rotate(${rotDeg}deg)`,
                      zIndex: estaElegida ? 30 + pickIndex : 10 + slotIdx,
                    }}
                    className={`eq-flip-card absolute w-[clamp(56px,9.6vw,106px)] h-[clamp(84px,14vw,154px)] transition-transform duration-300 ease-out rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-[#f5c763] ${
                      estaElegida
                        ? 'is-flipped cursor-default'
                        : deshabilitada
                          ? 'opacity-45 cursor-not-allowed'
                          : 'cursor-pointer hover:-translate-y-7 hover:z-40'
                    }`}
                  >
                    <div className="eq-flip-inner">
                      <div
                        className={`eq-flip-face eq-flip-back rounded-lg sm:rounded-xl border-2 p-1 shadow-[0_10px_22px_rgba(0,0,0,0.68)] flex flex-col items-center justify-center gap-1 ${
                          esSolar
                            ? 'border-[#f5c763] bg-[radial-gradient(circle_at_50%_38%,#9c5414_0%,#3a1b08_68%,#1d0d04_100%)] text-[#ffe59e]'
                            : 'border-[#93c5fd] bg-[radial-gradient(circle_at_50%_38%,#2856ad_0%,#0f214a_68%,#070e24_100%)] text-[#dbeafe]'
                        }`}
                      >
                        <div
                          className={`w-full h-full rounded-md sm:rounded-lg border border-dashed flex flex-col items-center justify-center gap-1 ${
                            esSolar ? 'border-[#fde68a]/60' : 'border-[#bfdbfe]/60'
                          }`}
                        >
                          <div
                            className={`w-7 h-7 sm:w-9 sm:h-9 rounded-full border-2 flex items-center justify-center ${
                              esSolar
                                ? 'border-[#ffd166]/85 bg-[#f59e0b]/20'
                                : 'border-[#93c5fd]/85 bg-[#3b82f6]/20'
                            }`}
                          >
                            {esSolar ? <Sun className="w-3.5 h-3.5 sm:w-4 sm:h-4" /> : <Moon className="w-3.5 h-3.5 sm:w-4 sm:h-4" />}
                          </div>
                          <span className="hidden sm:inline font-display text-[8px] font-bold tracking-[0.14em] uppercase opacity-90">
                            EQUINOX
                          </span>
                        </div>
                      </div>
                      <div className="eq-flip-face eq-flip-front rounded-lg sm:rounded-xl ring-2 ring-[#f5c763] shadow-[0_14px_30px_rgba(0,0,0,0.65)] flex items-center justify-center overflow-hidden bg-[#0c1428]">
                        {cartaId && (
                          <div className="scale-[0.52] sm:scale-[0.76] origin-center pointer-events-none">
                            <CardView id={cartaId} naturalezaLider={nat} variante="modal" />
                          </div>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Bandeja compacta de cartas ya sacadas en una sola fila */}
          <div className="shrink-0">
            <div className="flex flex-nowrap items-center justify-center gap-1 sm:gap-2 overflow-hidden min-h-[34px]">
              {Array.from({ length: total }).map((_, idx) => {
                const revelada = idx < pickOrden.length;
                const cid = revelada ? humano.mano[idx] : null;
                return (
                  <div
                    key={`slot-${idx}`}
                    className={`min-w-0 max-w-[140px] truncate px-2 py-1 rounded-lg border text-[10px] sm:text-[11px] font-bold transition-all ${
                      revelada && cid
                        ? 'border-[#f5c763]/75 bg-[#f5c763]/16 text-[#fff4c4]'
                        : 'border-white/20 bg-white/5 text-white/45 border-dashed'
                    }`}
                  >
                    {revelada && cid ? `${idx + 1}. ${nombreCarta(cid, nat)}` : `#${idx + 1}`}
                  </div>
                );
              })}
            </div>

            <div className="mt-3 flex flex-nowrap items-center justify-center gap-2.5">
              {repartoCompleto ? (
                <button
                  type="button"
                  onClick={() => onTerminarReparto?.()}
                  className="inline-flex items-center gap-2 px-6 py-2 rounded-xl bg-[var(--eq-accent)] hover:bg-[var(--eq-accent-hover)] text-[var(--eq-accent-ink)] font-display font-bold text-[13.5px] shadow-lg cursor-pointer whitespace-nowrap"
                >
                  <Check className="w-4 h-4" />
                  Elegir carta extra
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={elegirAlAzarRestantes}
                    className="inline-flex items-center gap-1.5 px-4 sm:px-5 py-2 rounded-xl bg-[var(--eq-accent)] hover:bg-[var(--eq-accent-hover)] text-[var(--eq-accent-ink)] font-display font-bold text-[12.5px] sm:text-[13px] shadow-lg cursor-pointer whitespace-nowrap"
                  >
                    <Sparkles className="w-4 h-4" />
                    Elegir al azar
                  </button>
                  <button
                    type="button"
                    onClick={() => onTerminarReparto?.()}
                    className="inline-flex items-center gap-1.5 px-4 sm:px-5 py-2 rounded-xl border border-white/30 bg-white/10 hover:bg-white/18 text-white font-semibold text-[12.5px] sm:text-[13px] cursor-pointer whitespace-nowrap"
                  >
                    <FastForward className="w-4 h-4" />
                    Omitir
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (estado.subfase === 'ELECCION_INICIAL') {
    const opciones = LISTA_CARTAS_MAZO.filter((id) => humano.mazo.includes(id));
    const nat = NATURALEZA_LIDER[humano.lider];
    return (
      <div
        className="fixed inset-0 z-40 flex items-center justify-center p-4 eq-anim-fade"
        role="dialog"
        aria-modal="true"
        aria-label="Elección de carta inicial extra"
      >
        <img
          src={ALTAR_BACKDROP}
          alt=""
          decoding="async"
          referrerPolicy="no-referrer"
          aria-hidden="true"
          className="fixed inset-0 w-full h-full object-cover object-center"
        />
        <div
          className="fixed inset-0 bg-gradient-to-b from-[#070b18]/84 via-[#0a1026]/78 to-[#070b18]/94"
          aria-hidden="true"
        />
        <div className="relative z-10 w-full max-w-[840px] max-h-[92dvh] overflow-y-auto eq-scroll rounded-2xl border border-[#e5c16c]/55 bg-[#0c1428]/95 text-[#f8f5ec] p-5 sm:p-7 pb-24 text-center shadow-[0_12px_32px_rgba(0,0,0,0.65)]">
          <p className="text-[11px] font-semibold tracking-[0.14em] uppercase text-[#e8cf91]">
            Preparación de batalla · {humano.lider}
          </p>
          <h2
            className="mt-1 font-display text-2xl sm:text-3xl font-bold tracking-wide text-[#fff8e6]"
            style={{ textWrap: 'balance' }}
          >
            Elige tu carta inicial extra
          </h2>

          {/* Cartas ya repartidas en una sola fila compacta de miniaturas */}
          <div className="mt-3 rounded-xl border border-[#f5c763]/40 bg-[#18223d]/80 px-2.5 py-2 shadow-inner">
            <div className="flex items-center justify-center gap-2 mb-1.5">
              <span className="h-px w-6 bg-gradient-to-r from-transparent to-[#e8cf91]/60" />
              <p className="text-[10.5px] font-extrabold uppercase tracking-[0.14em] text-[#ffe49e]">
                Ya en tu mano ({humano.mano.length})
              </p>
              <span className="h-px w-6 bg-gradient-to-l from-transparent to-[#e8cf91]/60" />
            </div>
            <div className="flex flex-nowrap items-center justify-center gap-1.5 sm:gap-2 overflow-hidden py-0.5">
              {humano.mano.map((id, idx) => (
                <div
                  key={`deal-${id}-${idx}`}
                  title={nombreCarta(id, nat)}
                  className="pointer-events-none relative shrink-0 w-[68px] h-[94px] sm:w-[82px] sm:h-[112px] rounded-lg ring-1 ring-[#f5c763]/55 shadow-[0_4px_12px_rgba(0,0,0,0.45)] overflow-hidden bg-[#0c1428] flex items-center justify-center"
                >
                  <div className="scale-[0.51] sm:scale-[0.61] origin-center">
                    <CardView
                      id={id}
                      naturalezaLider={nat}
                      variante="modal"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-5 flex items-center justify-center gap-2">
            <span className="h-px flex-1 max-w-[120px] bg-gradient-to-r from-transparent to-[#9fc5ff]/45" />
            <p className="text-[11.5px] font-bold uppercase tracking-[0.14em] text-[#d6def0]">
              Selecciona 1 más y confirma ({REGLAS.manoInicial} jugables al iniciar)
            </p>
            <span className="h-px flex-1 max-w-[120px] bg-gradient-to-l from-transparent to-[#9fc5ff]/45" />
          </div>

          <div className="mt-3.5 flex flex-wrap justify-center gap-3">
            {opciones.map((id) => (
              <CardView
                key={id}
                id={id}
                naturalezaLider={nat}
                variante="modal"
                seleccionada={cartaExtraElegida === id}
                onClick={() => setCartaExtraElegida(id)}
              />
            ))}
          </div>
        </div>

        {/* Botón flotante de confirmación siempre visible */}
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 flex items-center gap-3 rounded-2xl border-2 border-[#f5c763]/75 bg-[#0a1226]/96 px-4 py-2.5 shadow-[0_14px_38px_rgba(0,0,0,0.82)] max-w-[calc(100vw-24px)]">
          <p className="text-[12px] sm:text-[13px] text-[#ffe599] font-semibold whitespace-nowrap truncate">
            {cartaExtraElegida ? (
              <>Elegida: <span className="font-bold text-white">{nombreCarta(cartaExtraElegida, nat)}</span></>
            ) : (
              <span className="text-[#cbd5e1]">Toca una carta para elegirla</span>
            )}
          </p>
          <button
            type="button"
            disabled={!cartaExtraElegida}
            onClick={() => {
              if (cartaExtraElegida) onElegirInicial(cartaExtraElegida);
            }}
            className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-[var(--eq-accent)] hover:bg-[var(--eq-accent-hover)] text-[var(--eq-accent-ink)] font-display font-bold text-[13.5px] shadow-lg disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-all whitespace-nowrap shrink-0"
          >
            <Check className="w-4 h-4" />
            Confirmar
          </button>
        </div>
      </div>
    );
  }

  if (estado.subfase === 'ELEGIR_TALISMAN') {
    const disponibles = talismanesDisponibles(humano);
    const dia = esDia(estado);
    return (
      <div
        className="fixed inset-0 z-40 flex items-center justify-center p-4 eq-anim-fade"
        role="dialog"
        aria-modal="true"
        aria-label="Altar de talismanes"
      >
        <img
          src={ALTAR_BACKDROP}
          alt=""
          decoding="async"
          referrerPolicy="no-referrer"
          aria-hidden="true"
          className="fixed inset-0 w-full h-full object-cover object-center"
        />
        <div
          className={`fixed inset-0 ${
            dia
              ? 'bg-gradient-to-b from-[#1a1005]/82 via-[#120b05]/76 to-[#090603]/94'
              : 'bg-gradient-to-b from-[#070f26]/84 via-[#070e22]/78 to-[#040814]/94'
          }`}
          aria-hidden="true"
        />
        <div
          className={`relative z-10 w-full max-w-[820px] max-h-[92dvh] overflow-y-auto eq-scroll rounded-2xl border p-5 sm:p-8 text-center shadow-[0_12px_32px_rgba(0,0,0,0.68)] ${
            dia
              ? 'border-[#f5c763]/65 bg-[#160f09]/93 text-[#fff5df]'
              : 'border-[#8ec2ff]/65 bg-[#091226]/94 text-[#eef5ff]'
          }`}
        >
          <p className="text-[11px] font-semibold tracking-[0.16em] uppercase opacity-80">
            Altar de las Constelaciones · Fase {dia ? 'Solar (Día)' : 'Lunar (Noche)'}
          </p>
          <h2
            className="mt-1.5 font-display text-3xl sm:text-4xl font-bold tracking-wide"
            style={{ textWrap: 'balance' }}
          >
            Elige tu talismán
          </h2>
          <p className="mt-2 text-[13.5px] opacity-85 max-w-[56ch] mx-auto">
            Cada talismán se usa una vez por partida. Otorga un efecto pasivo, un tributo por ronda y despierta la joya{' '}
            {dia ? 'Solar' : 'Lunar'} en esta fase.
          </p>

          <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4 text-left">
            {disponibles.map((nombre) => {
              const def = TALISMANES[nombre];
              return (
                <button
                  key={nombre}
                  type="button"
                  onClick={() => onElegirTalisman(nombre)}
                  className={`group relative rounded-2xl border p-4 transition-all duration-200 hover:-translate-y-0.5 text-left flex flex-col gap-3 cursor-pointer ${
                    dia
                      ? 'border-[#e5b34c]/50 bg-[#26170b]/88 hover:border-[#ffe599] hover:shadow-[0_12px_28px_rgba(255,168,48,0.26)]'
                      : 'border-[#7db2f5]/50 bg-[#0e1d3d]/88 hover:border-[#cce4ff] hover:shadow-[0_12px_28px_rgba(110,178,255,0.26)]'
                  }`}
                >
                  {/* Encabezado: medallón + nombre + tributo */}
                  <div className="flex items-center gap-3.5">
                    <TalismanCrest nombre={nombre} esSolar={dia} tamano="lg" />
                    <div className="min-w-0 flex-1">
                      <div className="font-display text-xl font-bold tracking-wide leading-tight">
                        {def.nombre}
                      </div>
                      <div className="mt-1 text-[11px] font-semibold opacity-80">
                        Tributo por ronda:{' '}
                        <span className={dia ? 'text-[#ffd87a]' : 'text-[#9ee0ff]'}>
                          {def.tributoPorTurno === 'aumento' ? 'Carta de Ataque' : 'Carta de Protección'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Pasivo */}
                  <div className="rounded-xl bg-black/28 border border-white/10 px-3 py-2 text-[12px] leading-snug">
                    <span className="font-semibold opacity-90">Pasivo:</span>{' '}
                    <span className="opacity-85">{def.pasivoDescripcion}</span>
                  </div>

                  {/* Joyas gemelas Solar / Lunar (destaca la que despierta ahora) */}
                  <div className="grid grid-cols-2 gap-2 text-[11px] leading-snug">
                    <div
                      className={`rounded-xl p-2 border flex flex-col gap-1 ${
                        dia
                          ? 'border-[#ffcf6e]/75 bg-[#54310c]/55'
                          : 'border-white/10 bg-black/20 opacity-65'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 font-bold text-[#ffe29a]">
                        <span className="w-5 h-5 shrink-0 inline-block">
                          <GemSvg variante="solar" rota={false} activa={dia} />
                        </span>
                        <span>Solar {dia ? '(Activa)' : ''}</span>
                      </div>
                      <span className="opacity-90">{def.solarDescripcion}</span>
                    </div>

                    <div
                      className={`rounded-xl p-2 border flex flex-col gap-1 ${
                        !dia
                          ? 'border-[#9ecbff]/75 bg-[#112c63]/55'
                          : 'border-white/10 bg-black/20 opacity-65'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 font-bold text-[#c7e2ff]">
                        <span className="w-5 h-5 shrink-0 inline-block">
                          <GemSvg variante="lunar" rota={false} activa={!dia} />
                        </span>
                        <span>Lunar {!dia ? '(Activa)' : ''}</span>
                      </div>
                      <span className="opacity-90">{def.lunarDescripcion}</span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  if (estado.subfase === 'DESCARTE') {
    const n = cartasSobrantes(humano);
    const nat = NATURALEZA_LIDER[humano.lider];
    return (
      <ModalContainer
        titulo={`Descarta ${n} ${n === 1 ? 'carta' : 'cartas'}`}
        subtitulo={`El límite de mano es ${REGLAS.manoMaxima}. Elige qué descartar.`}
        ancho="lg"
      >
        <div className="flex flex-wrap justify-center gap-2.5">
          {humano.mano.map((id, idx) => (
            <CardView
              key={`${id}-${idx}`}
              id={id}
              naturalezaLider={nat}
              variante="modal"
              onClick={() => onDescartar(idx)}
            />
          ))}
        </div>
      </ModalContainer>
    );
  }

  if (estado.subfase === 'EQUINOCCIO') {
    const iconoSigno = (signo: SignoEquinoccio) => {
      if (signo === 'Sol') return <Sun className="w-6 h-6" />;
      if (signo === 'Luna') return <Moon className="w-6 h-6" />;
      return <Star className="w-6 h-6" />;
    };
    return (
      <ModalContainer
        titulo="Equinoccio"
        subtitulo={
          estado.ultimoEquinoccio ??
          'Sol vence a Estrella, Estrella a Luna y Luna a Sol. Quien gana recibe sus cartas y golpea primero.'
        }
      >
        <div className="grid grid-cols-3 gap-3">
          {SIGNOS_EQUINOCCIO.map((signo) => (
            <button
              key={signo}
              type="button"
              onClick={() => onResolverEquinoccio(signo)}
              className="flex flex-col items-center justify-center gap-2 rounded-xl border border-[var(--eq-border-strong)] bg-[var(--eq-card-bg)] text-[var(--eq-card-text)] py-5 hover:border-[var(--eq-accent)] hover:-translate-y-0.5 transition-all"
            >
              {iconoSigno(signo)}
              <span className="font-display text-base font-semibold">{signo}</span>
            </button>
          ))}
        </div>
      </ModalContainer>
    );
  }

  if (estado.subfase === 'BATALLA_CIELO' && estado.batalla) {
    return (
      <AstralTennisBattle
        estado={estado}
        sonidoActivo={sonidoActivo}
        reducirAnimaciones={reducirAnimaciones}
        onCartaCielo={onCartaCielo}
        onFinalizar={(resultado) => onFinalizarBatallaAstral?.(resultado)}
      />
    );
  }

  if (estado.subfase === 'FIN') {
    const titulo =
      estado.ganador === 'empate'
        ? 'Empate en el Equinoccio'
        : estado.ganador === 0
          ? '¡Victoria!'
          : 'Derrota';
    return (
      <ModalContainer
        titulo={titulo}
        subtitulo={`Resultado final — Tu pueblo: ${humano.pv} PV · Pueblo rival: ${rival.pv} PV`}
      >
        <div className="flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={onReiniciar}
            className="px-6 py-2.5 rounded-xl bg-[var(--eq-accent)] hover:bg-[var(--eq-accent-hover)] text-[var(--eq-accent-ink)] font-bold text-[14px]"
          >
            Jugar de nuevo
          </button>
          <button
            type="button"
            onClick={onVolverInicio}
            className="px-5 py-2.5 rounded-xl border border-[var(--eq-border-strong)] bg-[var(--eq-card-bg)] text-[var(--eq-card-text)] font-semibold text-[14px]"
          >
            Cambiar líder
          </button>
        </div>
      </ModalContainer>
    );
  }

  if (resucitarModal) {
    const espacio = REGLAS.maxSoldados - humano.soldados.length;
    const maximo = Math.min(2, espacio);
    const unicos = soldadosEnDescarte(humano);
    return (
      <ModalContainer
        titulo="Resucitadora: elige soldados"
        subtitulo={`Elige 1 para revivir con PV completos, o 2 para revivir con media vida. (Espacio libre: ${espacio}).`}
        ancho="lg"
      >
        <div className="flex flex-wrap justify-center gap-2.5">
          {unicos.map((id) => {
            const seleccionado = resucitarModal.elegidos.includes(id);
            const deshabilitada =
              !seleccionado && resucitarModal.elegidos.length >= maximo;
            return (
              <CardView
                key={id}
                id={id}
                naturalezaLider={NATURALEZA_LIDER[humano.lider]}
                variante="modal"
                seleccionada={seleccionado}
                deshabilitada={deshabilitada}
                onClick={() => onToggleResucitar(id)}
              />
            );
          })}
        </div>
        <div className="mt-5 flex justify-center gap-3">
          <button
            type="button"
            onClick={onCancelarResucitar}
            className="px-4 py-2 rounded-xl border border-[var(--eq-border-strong)] text-[13px] font-medium"
          >
            Cancelar
          </button>
          <button
            type="button"
            disabled={resucitarModal.elegidos.length === 0}
            onClick={onConfirmarResucitar}
            className="px-5 py-2 rounded-xl bg-[var(--eq-accent)] text-[var(--eq-accent-ink)] text-[13px] font-bold disabled:opacity-45"
          >
            Revivir ({resucitarModal.elegidos.length === 2 ? 'media vida' : 'PV completos'})
          </button>
        </div>
      </ModalContainer>
    );
  }

  return null;
};
