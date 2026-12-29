import React, { useEffect, useState } from 'react';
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
  SIGNOS_PPT,
  SignoEquinoccio,
  SignoPpt,
  TALISMANES,
  ataqueLiderActual,
  bonoFaseDeLider,
  cartasSobrantes,
  esDia,
  estadisticasLiderActual,
  nombreCarta,
  soldadosEnDescarte,
  talismanesDisponibles,
} from '../game';
import { CardView } from './CardView';
import { TalismanCrest } from './TalismanCrest';
import { GemSvg } from './TalismanJewelsHud';

const RETRATO_LIDER_MODAL: Record<string, string> = {
  Kopos: '/src/assets/images/kopos_solar_leader_1798400815054.jpg',
  Neevas: '/src/assets/images/neevas_lunar_leader_1798400813852.jpg',
};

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
  onResolverPptCielo,
  onCartaCielo,
  onGolpeCielo,
  onToggleResucitar,
  onConfirmarResucitar,
  onCancelarResucitar,
  onReiniciar,
  onVolverInicio,
}) => {
  const humano = estado.jugadores[0];
  const rival = estado.jugadores[1];
  const [cartaExtraElegida, setCartaExtraElegida] = useState<IdCarta | null>(null);
  const [reveladas, setReveladas] = useState(0);

  useEffect(() => {
    if (estado.subfase !== 'ELECCION_INICIAL') {
      setCartaExtraElegida(null);
      setReveladas(0);
    }
  }, [estado.subfase]);

  useEffect(() => {
    if (estado.subfase !== 'ELECCION_INICIAL' || !mostrarRepartoAnimado) return;
    setReveladas(0);
    const total = humano.mano.length;
    const timers: number[] = [];
    for (let i = 1; i <= total; i++) {
      timers.push(window.setTimeout(() => setReveladas(i), 520 + i * 540));
    }
    return () => timers.forEach((t) => window.clearTimeout(t));
  }, [estado.subfase, mostrarRepartoAnimado, humano.mano.length]);

  if (estado.subfase === 'ELECCION_INICIAL' && mostrarRepartoAnimado) {
    const nat = NATURALEZA_LIDER[humano.lider];
    const esSolar = nat === 'Día';
    const repartoCompleto = reveladas >= humano.mano.length;

    return (
      <div
        className="fixed inset-0 z-40 flex items-center justify-center p-4 eq-anim-fade"
        role="dialog"
        aria-modal="true"
        aria-label="Reparto aleatorio de cartas iniciales"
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
          className={`relative z-10 w-full max-w-[820px] max-h-[92dvh] overflow-y-auto eq-scroll rounded-2xl border-2 p-5 sm:p-7 text-center shadow-[0_14px_40px_rgba(0,0,0,0.72)] ${
            esSolar
              ? 'border-[#f5c763]/70 bg-[#18110b]/94 text-[#fff6df]'
              : 'border-[#8ec2ff]/70 bg-[#0b1328]/94 text-[#eef5ff]'
          }`}
        >
          <p className="text-[11px] font-semibold tracking-[0.16em] uppercase opacity-80 inline-flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" />
            Destino del Altar · {humano.lider}
          </p>
          <h2
            className="mt-1 font-display text-2xl sm:text-3xl font-bold tracking-wide"
            style={{ textWrap: 'balance' }}
          >
            {repartoCompleto ? '¡Tu mano inicial está lista!' : 'El azar escoge tus cartas...'}
          </h2>
          <p className="mt-1.5 text-[12.5px] opacity-80">
            {repartoCompleto
              ? 'A continuación podrás escoger 1 carta extra de tu mazo.'
              : 'Barajando el mazo y repartiendo tu mano inicial al azar.'}
          </p>

          {/* Mazo barajándose visualmente */}
          <div className="mt-5 flex justify-center items-center h-24">
            <div className="relative w-16 h-24">
              {[0, 1, 2].map((idx) => (
                <div
                  key={`deck-${idx}`}
                  className={`absolute inset-0 rounded-xl border-2 shadow-lg flex items-center justify-center ${
                    !repartoCompleto ? 'eq-deck-shuffle' : ''
                  } ${
                    esSolar
                      ? 'border-[#ffd166] bg-[linear-gradient(145deg,#6b3610,#2b1507)] text-[#ffe6a3]'
                      : 'border-[#93c5fd] bg-[linear-gradient(145deg,#1d3d7a,#0c1a3a)] text-[#dbeafe]'
                  }`}
                  style={{
                    transform: `translate(${(idx - 1) * 7}px, ${(idx - 1) * -3}px) rotate(${(idx - 1) * 6}deg)`,
                    animationDelay: `${idx * 0.14}s`,
                  }}
                >
                  {esSolar ? <Sun className="w-6 h-6 opacity-85" /> : <Moon className="w-6 h-6 opacity-85" />}
                </div>
              ))}
            </div>
          </div>

          {/* Cartas reveladas progresivamente */}
          <div className="mt-4 flex flex-wrap justify-center gap-3 min-h-[210px] items-center">
            {humano.mano.map((id, idx) => {
              const visible = idx < reveladas;
              if (!visible) {
                return (
                  <div
                    key={`pending-${idx}`}
                    className={`w-[132px] h-[186px] rounded-xl border-2 border-dashed flex items-center justify-center opacity-40 ${
                      esSolar
                        ? 'border-[#f5c763]/60 bg-[#2a1a0e]/60'
                        : 'border-[#8ec2ff]/60 bg-[#102042]/60'
                    }`}
                  >
                    <Star className="w-5 h-5 opacity-60" />
                  </div>
                );
              }
              return (
                <div
                  key={`revealed-${id}-${idx}`}
                  className="eq-deal-card pointer-events-none rounded-xl ring-2 ring-[#f5c763]/65 shadow-[0_10px_24px_rgba(0,0,0,0.5)]"
                >
                  <CardView id={id} naturalezaLider={nat} variante="modal" />
                </div>
              );
            })}
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            {repartoCompleto ? (
              <button
                type="button"
                onClick={() => onTerminarReparto?.()}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[var(--eq-accent)] hover:bg-[var(--eq-accent-hover)] text-[var(--eq-accent-ink)] font-display font-bold text-[14px] shadow-lg cursor-pointer"
              >
                <Check className="w-4 h-4" />
                Elegir carta extra
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onTerminarReparto?.()}
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl border border-white/30 bg-white/10 hover:bg-white/18 text-white font-semibold text-[13px] cursor-pointer"
              >
                <FastForward className="w-4 h-4" />
                Omitir animación
              </button>
            )}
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
        <div className="relative z-10 w-full max-w-[840px] max-h-[92dvh] overflow-y-auto eq-scroll rounded-2xl border border-[#e5c16c]/55 bg-[#0c1428]/95 text-[#f8f5ec] p-5 sm:p-7 text-center shadow-[0_12px_32px_rgba(0,0,0,0.65)]">
          <p className="text-[11px] font-semibold tracking-[0.14em] uppercase text-[#e8cf91]">
            Preparación de batalla · {humano.lider}
          </p>
          <h2
            className="mt-1 font-display text-2xl sm:text-3xl font-bold tracking-wide text-[#fff8e6]"
            style={{ textWrap: 'balance' }}
          >
            Elige tu carta inicial extra
          </h2>

          {/* Cartas ya repartidas visualmente */}
          <div className="mt-4 rounded-2xl border border-[#f5c763]/40 bg-[#18223d]/80 px-4 py-3.5 shadow-inner">
            <div className="flex items-center justify-center gap-2 mb-2.5">
              <span className="h-px w-8 bg-gradient-to-r from-transparent to-[#e8cf91]/60" />
              <p className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#ffe49e]">
                Ya en tu mano ({humano.mano.length} {humano.mano.length === 1 ? 'carta' : 'cartas'})
              </p>
              <span className="h-px w-8 bg-gradient-to-l from-transparent to-[#e8cf91]/60" />
            </div>
            <div className="flex flex-wrap justify-center gap-2.5">
              {humano.mano.map((id, idx) => (
                <div
                  key={`deal-${id}-${idx}`}
                  className="pointer-events-none rounded-xl ring-2 ring-[#f5c763]/55 shadow-[0_6px_18px_rgba(0,0,0,0.45)] opacity-95 scale-[0.94] -my-1"
                >
                  <CardView
                    id={id}
                    naturalezaLider={nat}
                    variante="modal"
                  />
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

          <div className="mt-5 flex flex-col items-center gap-2">
            {cartaExtraElegida ? (
              <p className="text-[12.5px] text-[#ffe599] font-semibold">
                Seleccionada: <span className="font-bold">{nombreCarta(cartaExtraElegida, nat)}</span>
              </p>
            ) : (
              <p className="text-[12px] text-[#b9c6e2]">
                Pulsa una carta para preseleccionarla antes de confirmar.
              </p>
            )}
            <button
              type="button"
              disabled={!cartaExtraElegida}
              onClick={() => {
                if (cartaExtraElegida) onElegirInicial(cartaExtraElegida);
              }}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[var(--eq-accent)] hover:bg-[var(--eq-accent-hover)] text-[var(--eq-accent-ink)] font-display font-bold text-[14px] shadow-lg disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-all"
            >
              <Check className="w-4 h-4" />
              Confirmar carta extra
            </button>
          </div>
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
    const b = estado.batalla;
    const miTurno = b.turno === 0;
    const { pv: pvMaxLider } = estadisticasLiderActual(estado);
    const atqHumano = ataqueLiderActual(estado, humano);
    const atqRival = ataqueLiderActual(estado, rival);
    const cantAumento = humano.mano.filter((id) => id === 'aumento').length;
    const cantProteccion = humano.mano.filter((id) => id === 'proteccion').length;
    const puedeCarta = miTurno && humano.bonosUsadosRonda < REGLAS.maxBonosCieloPorTurno;
    const defensasRivales = rival.defensas.filter((d) => d.pv > 0);
    const nivelFase = (estado.fase + 1) * 25;

    const colorBarraHp = (pct: number) =>
      pct > 55
        ? 'bg-gradient-to-r from-[#22c55e] to-[#86efac]'
        : pct > 25
          ? 'bg-gradient-to-r from-[#eab308] to-[#fde047]'
          : 'bg-gradient-to-r from-[#dc2626] to-[#f87171]';

    const pctRival = Math.max(0, Math.min(100, (b.pvLideres[1] / pvMaxLider) * 100));
    const pctHumano = Math.max(0, Math.min(100, (b.pvLideres[0] / pvMaxLider) * 100));
    const rivalSolar = rival.lider === 'Kopos';
    const humanoSolar = humano.lider === 'Kopos';

    return (
      <div
        className="fixed inset-0 z-40 flex items-center justify-center p-2 sm:p-5 eq-anim-fade"
        role="dialog"
        aria-modal="true"
        aria-label="Batalla Astral entre Legendarios"
      >
        <div
          className="fixed inset-0 bg-[#090d22]/94"
          aria-hidden="true"
        />

        {/* Consola de Batalla Astral estilo Pokémon */}
        <div className="relative z-10 w-full max-w-[780px] max-h-[92dvh] overflow-y-auto eq-scroll rounded-3xl border-4 border-[#e8d59e] shadow-[0_0_28px_rgba(120,160,255,0.28)] bg-[#141938] text-white">
          {/* Escenario diagonal de combate */}
          <div className="relative h-[300px] sm:h-[340px] w-full overflow-hidden bg-[linear-gradient(180deg,#1a2661_0%,#2b2b72_44%,#1d3d6b_72%,#13284a_100%)]">
            <div className="absolute inset-0 eq-starfield opacity-90 pointer-events-none" aria-hidden="true" />
            {/* Resplandor central de choque astral */}
            <div
              className="absolute inset-0 bg-[radial-gradient(ellipse_60%_45%_at_50%_58%,rgba(255,232,165,0.18),transparent_72%)] pointer-events-none"
              aria-hidden="true"
            />

            {/* Placa superior izquierda: RIVAL (estilo Pokémon) */}
            <div className="absolute top-3 left-3 sm:top-6 sm:left-7 w-[178px] sm:w-[260px] rounded-xl border-2 border-[#d4c49a] bg-[#f8f5ec] text-[#1a1829] px-2.5 py-2 sm:px-3 shadow-xl">
              <div className="flex items-baseline justify-between gap-2">
                <span className="font-display text-[15px] sm:text-[17px] font-extrabold tracking-wide truncate">
                  {rival.lider.toUpperCase()}
                </span>
                <span className="text-[11px] font-extrabold text-[#4b4766] tabular-nums">
                  Nv.{nivelFase}
                </span>
              </div>
              <div className="mt-1.5 flex items-center gap-2">
                <span className="text-[10px] font-black text-[#c27a0e] tracking-tight">PV</span>
                <div className="flex-1 h-2.5 rounded-full bg-[#2f2d3e] p-[2px]">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${colorBarraHp(pctRival)}`}
                    style={{ width: `${pctRival}%` }}
                  />
                </div>
              </div>
              <div className="mt-1 flex items-center justify-between text-[10.5px] font-bold text-[#4a4760] tabular-nums">
                <span>ATQ {atqRival} {bonoFaseDeLider(estado, rival) > 0 ? '★' : ''}</span>
                <span>
                  {rival.escudoLider > 0 ? `Esc +${rival.escudoLider} · ` : ''}
                  {b.pvLideres[1]}/{pvMaxLider}
                </span>
              </div>
            </div>

            {/* Pedestal + Sprite Rival (arriba derecha) */}
            <div className="absolute top-12 right-3 sm:top-10 sm:right-14 flex flex-col items-center">
              <div
                className={`relative z-10 w-20 h-20 sm:w-32 sm:h-32 rounded-full p-1 border-[3px] transition-transform duration-300 ${
                  rivalSolar
                    ? 'border-[#ffe599] bg-gradient-to-tr from-[#ff8a24] to-[#fff1b5]'
                    : 'border-[#c4ebff] bg-gradient-to-tr from-[#4b92ff] to-[#e6f8ff]'
                } ${!miTurno ? 'scale-110 shadow-[0_0_32px_rgba(255,220,130,0.8)]' : 'shadow-xl'}`}
              >
                <img
                  src={RETRATO_LIDER_MODAL[rival.lider]}
                  alt={rival.lider}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover rounded-full -scale-x-100"
                />
              </div>
              {/* Base elíptica flotante */}
              <div
                className={`-mt-4 w-32 sm:w-44 h-8 rounded-[50%] border-2 ${
                  rivalSolar
                    ? 'border-[#ffcf6e]/80 bg-[radial-gradient(ellipse_at_center,#7a3d14_0%,#2d1624_80%)]'
                    : 'border-[#9ad4ff]/80 bg-[radial-gradient(ellipse_at_center,#1b4d8a_0%,#0f1c3d_80%)]'
                } shadow-[0_10px_24px_rgba(0,0,0,0.55)]`}
                aria-hidden="true"
              />
            </div>

            {/* Pedestal + Sprite Jugador (abajo izquierda) */}
            <div className="absolute bottom-3 left-3 sm:bottom-4 sm:left-14 flex flex-col items-center">
              <div
                className={`relative z-10 w-22 h-22 sm:w-36 sm:h-36 rounded-full p-1 border-[3.5px] transition-transform duration-300 ${
                  humanoSolar
                    ? 'border-[#ffe599] bg-gradient-to-tr from-[#ff8a24] to-[#fff1b5]'
                    : 'border-[#c4ebff] bg-gradient-to-tr from-[#4b92ff] to-[#e6f8ff]'
                } ${miTurno ? 'scale-105 shadow-[0_0_34px_rgba(255,225,135,0.82)]' : 'shadow-xl'}`}
              >
                <img
                  src={RETRATO_LIDER_MODAL[humano.lider]}
                  alt={humano.lider}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover rounded-full"
                />
              </div>
              <div
                className={`-mt-5 w-36 sm:w-48 h-9 rounded-[50%] border-2 ${
                  humanoSolar
                    ? 'border-[#ffcf6e]/85 bg-[radial-gradient(ellipse_at_center,#8c4616_0%,#2d1624_80%)]'
                    : 'border-[#9ad4ff]/85 bg-[radial-gradient(ellipse_at_center,#1f599e_0%,#0f1c3d_80%)]'
                } shadow-[0_12px_26px_rgba(0,0,0,0.58)]`}
                aria-hidden="true"
              />
            </div>

            {/* Placa inferior derecha: JUGADOR (estilo Pokémon) */}
            <div className="absolute bottom-3 right-3 sm:bottom-6 sm:right-7 w-[184px] sm:w-[275px] rounded-xl border-2 border-[#d4c49a] bg-[#f8f5ec] text-[#1a1829] px-2.5 py-2 sm:px-3 sm:py-2.5 shadow-xl">
              <div className="flex items-baseline justify-between gap-2">
                <span className="font-display text-[15px] sm:text-[17px] font-extrabold tracking-wide truncate">
                  {humano.lider.toUpperCase()}
                </span>
                <span className="text-[11px] font-extrabold text-[#4b4766] tabular-nums">
                  Nv.{nivelFase}
                </span>
              </div>
              <div className="mt-1.5 flex items-center gap-2">
                <span className="text-[10px] font-black text-[#c27a0e] tracking-tight">PV</span>
                <div className="flex-1 h-2.5 rounded-full bg-[#2f2d3e] p-[2px]">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${colorBarraHp(pctHumano)}`}
                    style={{ width: `${pctHumano}%` }}
                  />
                </div>
              </div>
              <div className="mt-1 flex items-center justify-between text-[11px] font-extrabold text-[#1f1c33] tabular-nums">
                <span className="text-[#4a4760]">
                  ATQ {atqHumano} {bonoFaseDeLider(estado, humano) > 0 ? '★' : ''}
                  {humano.escudoLider > 0 ? ` · Esc +${humano.escudoLider}` : ''}
                </span>
                <span>{b.pvLideres[0]} / {pvMaxLider}</span>
              </div>
            </div>
          </div>

          {/* Caja clásica inferior de Pokémon: diálogo + menú 2x2 */}
          <div className="grid grid-cols-1 sm:grid-cols-[1.15fr_1fr] border-t-4 border-[#e8d59e] bg-[#212b54]">
            {/* Cuadro de narración */}
            <div className="p-4 sm:p-5 flex flex-col justify-between border-b-2 sm:border-b-0 sm:border-r-4 border-[#e8d59e] min-h-[116px] text-left bg-[#1d2547]">
              <p className="font-display text-[14px] sm:text-[15.5px] font-semibold leading-snug text-[#fff8e6]">
                {b.esperandoPpt
                  ? `¡Duelo Astral! Elige Piedra, Papel o Tijera (+${REGLAS.curaPptBatallaCielo} PV al ganador).${b.ultimoPpt ? ` ${b.ultimoPpt}` : ''}`
                  : b.ultimoGolpe}
              </p>
              <span className="mt-2 text-[10.5px] font-semibold tracking-wider uppercase text-[#c7d3f5]">
                Batalla Astral · Fase {estado.fase + 1} · {miTurno ? '¿Qué hará ' + humano.lider + '?' : rival.lider + ' está atacando...'}
              </span>
            </div>

            {/* Cuadrícula de comandos 2x2 o Piedra/Papel/Tijera */}
            <div className="p-3 bg-[#f8f5ec] text-[#1a1829] flex items-center justify-center">
              {b.esperandoPpt ? (
                <div className="grid grid-cols-3 gap-2 w-full">
                  {SIGNOS_PPT.map((signo) => (
                    <button
                      key={signo}
                      type="button"
                      onClick={() => onResolverPptCielo(signo)}
                      className="py-3 px-1.5 rounded-xl border-2 border-[#3c2d6e] bg-gradient-to-b from-[#fff] to-[#e6dff7] hover:border-[#d99b26] hover:-translate-y-0.5 font-display text-[13px] font-extrabold text-[#1f163b] shadow transition-all cursor-pointer"
                    >
                      <span className="block text-lg leading-none">
                        {signo === 'Piedra' ? '✊' : signo === 'Papel' ? '✋' : '✌'}
                      </span>
                      <span className="block mt-1">{signo}</span>
                    </button>
                  ))}
                </div>
              ) : miTurno ? (
                <div className="grid grid-cols-2 gap-2 w-full">
                  <button
                    type="button"
                    onClick={() => onGolpeCielo('lider')}
                    className="py-2.5 px-3 rounded-xl border-2 border-[#c27012] bg-gradient-to-b from-[#ffe29a] to-[#f0ab35] hover:brightness-105 text-[#211203] font-display text-[13.5px] font-extrabold shadow cursor-pointer text-left"
                  >
                    ▸ GOLPEAR
                    <span className="block text-[10px] font-sans font-bold opacity-80">
                      {atqHumano} daño a {rival.lider}
                    </span>
                  </button>
                  <button
                    type="button"
                    disabled={defensasRivales.length === 0}
                    onClick={() => {
                      if (defensasRivales[0]) onGolpeCielo(defensasRivales[0].uid);
                    }}
                    className="py-2.5 px-3 rounded-xl border-2 border-[#3366b0] bg-gradient-to-b from-[#d8ebff] to-[#9fc8fa] hover:brightness-105 text-[#0f2547] font-display text-[13px] font-extrabold shadow disabled:opacity-40 cursor-pointer text-left"
                  >
                    ▸ DEFENSA
                    <span className="block text-[10px] font-sans font-bold opacity-80">
                      {defensasRivales[0]
                        ? `${CARTAS[defensasRivales[0].id].nombre} (${defensasRivales[0].pv} PV)`
                        : 'Sin defensas'}
                    </span>
                  </button>
                  <button
                    type="button"
                    disabled={!puedeCarta || cantAumento === 0}
                    onClick={() => onCartaCielo('aumento')}
                    className="py-2.5 px-3 rounded-xl border-2 border-[#b54120] bg-gradient-to-b from-[#ffd7cc] to-[#ffa58c] hover:brightness-105 text-[#3d1106] font-display text-[12.5px] font-extrabold shadow disabled:opacity-40 cursor-pointer text-left"
                  >
                    ▸ +1 ATAQUE
                    <span className="block text-[10px] font-sans font-bold opacity-80">
                      Cartas: {cantAumento}
                    </span>
                  </button>
                  <button
                    type="button"
                    disabled={!puedeCarta || cantProteccion === 0}
                    onClick={() => onCartaCielo('proteccion')}
                    className="py-2.5 px-3 rounded-xl border-2 border-[#1b7a78] bg-gradient-to-b from-[#ccf7f5] to-[#8ae0dc] hover:brightness-105 text-[#08302f] font-display text-[12.5px] font-extrabold shadow disabled:opacity-40 cursor-pointer text-left"
                  >
                    ▸ ESCUDO
                    <span className="block text-[10px] font-sans font-bold opacity-80">
                      Cartas: {cantProteccion}
                    </span>
                  </button>
                </div>
              ) : (
                <p className="font-display text-[14px] font-bold text-[#2b2945]">
                  Esperando ataque de {rival.lider}...
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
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
