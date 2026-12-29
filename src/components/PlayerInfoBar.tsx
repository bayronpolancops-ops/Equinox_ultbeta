import React from 'react';
import { Castle, Layers, Shield, Swords, Trash2 } from 'lucide-react';
import {
  EstadoJugador,
  EstadoPartida,
  NombreLider,
  NombreTalisman,
  REGLAS,
  ataqueEfectivoDe,
  bonoFaseDeLider,
  estadisticasLiderActual,
} from '../game';
import { TalismanJewelsHud } from './TalismanJewelsHud';
import { TipoPila } from './DeckModal';

const RETRATO_LIDER: Record<NombreLider, string> = {
  Kopos: '/src/assets/images/kopos_solar_leader_1798400815054.jpg',
  Neevas: '/src/assets/images/neevas_lunar_leader_1798400813852.jpg',
};

interface PlayerInfoBarProps {
  estado: EstadoPartida;
  jugador: EstadoJugador;
  esHumano: boolean;
  modoJoyaActivo?: boolean;
  modoPrestadaActivo?: boolean;
  onClickJoyaActiva?: () => void;
  onClickHabilidadPrestada?: () => void;
  onLongPressTalisman?: (nombre: NombreTalisman) => void;
  onAbrirPila?: (tipo: TipoPila) => void;
}

export const PlayerInfoBar: React.FC<PlayerInfoBarProps> = ({
  estado,
  jugador,
  esHumano,
  modoJoyaActivo = false,
  modoPrestadaActivo = false,
  onClickJoyaActiva,
  onClickHabilidadPrestada,
  onLongPressTalisman,
  onAbrirPila,
}) => {
  const { pv: pvLider, ataque: atqLider } = estadisticasLiderActual(estado);
  const bonoFase = bonoFaseDeLider(estado, jugador);
  const pvCastilloPct = Math.max(0, Math.min(100, (jugador.pv / REGLAS.pvPuebloInicial) * 100));
  const atqCampoTotal = jugador.soldados.reduce(
    (sum, s) => sum + (s.cubriendoUid ? 0 : ataqueEfectivoDe(estado, jugador, s)),
    0
  );
  const defensasActivas = jugador.defensas.filter((d) => d.pv > 0).length;

  const faseIdx = estado.fase % 4;
  const acentoFase =
    faseIdx === 0
      ? 'shadow-[inset_0_1px_0_rgba(255,214,140,0.28),0_8px_22px_rgba(0,0,0,0.4)]'
      : faseIdx === 1
        ? 'shadow-[inset_0_1px_0_rgba(196,181,253,0.3),0_8px_22px_rgba(20,10,48,0.45)]'
        : faseIdx === 2
          ? 'shadow-[inset_0_1px_0_rgba(167,243,208,0.28),0_8px_22px_rgba(8,36,28,0.42)]'
          : 'shadow-[inset_0_1px_0_rgba(147,197,253,0.3),0_8px_22px_rgba(8,18,46,0.48)]';

  return (
    <section
      aria-label={`Barra de ${esHumano ? 'tu información' : 'información rival'}`}
      className={`eq-info-bar eq-ornate-frame w-full shrink-0 rounded-xl px-2 py-0.5 flex flex-col md:flex-row md:items-center md:justify-between gap-1 md:gap-2 border ${acentoFase} ${
        esHumano
          ? 'border-[#38bdf8]/55 bg-[#0a162e]/95'
          : 'border-[#fb7185]/55 bg-[#201020]/95'
      }`}
    >
      {/* Izquierda: Miniatura en línea junto al nombre + Vida del castillo + Stats clave */}
      <div className="flex items-center gap-1.5 min-w-0 flex-1">
        <div className="min-w-0 flex-1">
          {/* Fila 1: Identidad con miniatura compacta integrada + barra de vida del castillo */}
          <div className="flex items-center gap-1.5 flex-wrap sm:flex-nowrap leading-none">
            <div className="flex items-center gap-1.5 min-w-0 shrink-0">
              <span
                className={`inline-block w-5 h-5 shrink-0 overflow-hidden rounded-full ring-1 ${
                  esHumano ? 'ring-[#38bdf8]/85' : 'ring-[#fb7185]/85'
                }`}
                title={`${jugador.lider} · Castillo ${jugador.pv}/${REGLAS.pvPuebloInicial} PV`}
              >
                <img
                  src={RETRATO_LIDER[jugador.lider]}
                  alt={jugador.lider}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </span>
              <span
                className={`text-[9.5px] font-extrabold tracking-wider uppercase ${
                  esHumano ? 'text-[#7dd3fc]' : 'text-[#fda4af]'
                }`}
              >
                {esHumano ? 'TÚ' : 'Rival'}
              </span>
              <span aria-hidden="true" className="opacity-35 text-[9px]">·</span>
              <span className="font-display text-[12.5px] sm:text-[13.5px] font-bold text-[#fff8e8] truncate">
                {jugador.lider}
              </span>
              {bonoFase > 0 && (
                <span className="text-[9.5px] font-bold text-[#facc15] tabular-nums">
                  +{bonoFase}
                </span>
              )}
            </div>

            {/* Castillo PV prominente con barra visual compacta */}
            <div
              className="flex items-center gap-1 min-w-[88px] max-w-[148px] flex-1"
              title={`Vida del castillo: ${jugador.pv} de ${REGLAS.pvPuebloInicial}`}
            >
              <Castle
                className={`w-2.5 h-2.5 shrink-0 ${
                  esHumano ? 'text-[#4ade80]' : 'text-[#fb7185]'
                }`}
              />
              <div className="flex-1 h-1.5 rounded-full bg-black/60 overflow-hidden border border-white/15">
                <div
                  className={`h-full transition-all duration-300 ${
                    esHumano
                      ? pvCastilloPct > 45
                        ? 'bg-[#22c55e]'
                        : pvCastilloPct > 25
                          ? 'bg-[#eab308]'
                          : 'bg-[#ef4444]'
                      : pvCastilloPct > 45
                        ? 'bg-[#f43f5e]'
                        : 'bg-[#dc2626]'
                  }`}
                  style={{ width: `${pvCastilloPct}%` }}
                />
              </div>
              <span className="text-[10.5px] font-extrabold tabular-nums text-[#fff9eb] whitespace-nowrap shrink-0">
                {jugador.pv}/{REGLAS.pvPuebloInicial}
              </span>
            </div>
          </div>

          {/* Fila 2: Estadísticas compactas de alto contraste */}
          <div className="text-[9.5px] sm:text-[10px] text-[#dbe4f3] tabular-nums flex flex-wrap items-center gap-x-1.5 gap-y-0 mt-0.5 leading-tight">
            <span className="inline-flex items-center gap-0.5 font-bold text-[#ffcb6b]" title="Ataque total activo en campo">
              <Swords className="w-2.5 h-2.5" />
              {atqCampoTotal}
            </span>
            <span aria-hidden="true" className="opacity-30">·</span>
            <span className="font-semibold text-[#f1f5f9]">
              {jugador.soldados.length}/{REGLAS.maxSoldados} uds
            </span>
            <span aria-hidden="true" className="opacity-30">·</span>
            <span className="inline-flex items-center gap-0.5 font-semibold text-[#93c5fd]">
              <Shield className="w-2.5 h-2.5" />
              {defensasActivas}/{REGLAS.maxDefensas}
            </span>
            <span aria-hidden="true" className="opacity-30 hidden lg:inline">·</span>
            <span className="text-[#e2c680] font-semibold hidden lg:inline">
              Líder {pvLider}/{atqLider}
            </span>
            <span aria-hidden="true" className="opacity-30">·</span>
            <button
              type="button"
              onClick={() => onAbrirPila?.('mazo')}
              className="inline-flex items-center gap-0.5 font-semibold text-[#fff8e8] hover:text-[#facc15] underline decoration-dotted underline-offset-2 whitespace-nowrap cursor-pointer"
              title={esHumano ? 'Ver cartas restantes en tu mazo' : 'Ver contador del mazo rival'}
            >
              <Layers className="w-2.5 h-2.5" />
              {jugador.mazo.length}
            </button>
            <span aria-hidden="true" className="opacity-30">·</span>
            <button
              type="button"
              onClick={() => onAbrirPila?.('descarte')}
              className="inline-flex items-center gap-0.5 font-semibold text-[#fff8e8] hover:text-[#facc15] underline decoration-dotted underline-offset-2 whitespace-nowrap cursor-pointer"
              title={esHumano ? 'Ver cartas en tu descarte' : 'Ver cartas en el descarte rival'}
            >
              <Trash2 className="w-2.5 h-2.5" />
              {jugador.descarte.length}
            </button>
            {!esHumano && (
              <>
                <span aria-hidden="true" className="opacity-30">·</span>
                <span className="font-semibold text-[#fde68a]">Mano {jugador.mano.length}</span>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Centro/Derecha: Joyas Ascendentes Solar y Lunar siempre presentes */}
      <div className="w-full md:w-auto md:shrink-0 min-w-0">
        <TalismanJewelsHud
          estado={estado}
          jugador={jugador}
          esHumano={esHumano}
          modoJoyaActivo={modoJoyaActivo}
          modoPrestadaActivo={modoPrestadaActivo}
          onClickJoyaActiva={onClickJoyaActiva}
          onClickHabilidadPrestada={onClickHabilidadPrestada}
          onLongPressTalisman={onLongPressTalisman}
        />
      </div>
    </section>
  );
};
