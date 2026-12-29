import React from 'react';
import {
  ClaveJoya,
  EstadoJugador,
  EstadoPartida,
  NombreTalisman,
  REGLAS,
  TALISMANES,
  claveJoyaDe,
  esDia,
  objetivosDeHabilidadJoya,
} from '../game';
import { TalismanCrest } from './TalismanCrest';
import { useLongPress } from '../hooks/useLongPress';

interface TalismanJewelsHudProps {
  estado: EstadoPartida;
  jugador: EstadoJugador;
  esHumano: boolean;
  modoJoyaActivo?: boolean;
  modoPrestadaActivo?: boolean;
  onClickJoyaActiva?: () => void;
  onClickHabilidadPrestada?: () => void;
  onLongPressTalisman?: (nombre: NombreTalisman) => void;
}

/** SVG facetado de una joya solar (dorada) o lunar (plateada-zafiro) estilo Hearthstone. */
export const GemSvg: React.FC<{
  variante: 'solar' | 'lunar' | 'prestada';
  rota: boolean;
  activa: boolean;
  vacia?: boolean;
}> = ({ variante, rota, activa, vacia = false }) => {
  if (vacia) {
    return (
      <svg viewBox="0 0 40 40" className="w-full h-full" aria-hidden="true">
        <polygon
          points="20,4 34,13 34,27 20,36 6,27 6,13"
          fill="#121624"
          stroke="rgba(226,198,128,0.28)"
          strokeWidth="1.6"
        />
      </svg>
    );
  }

  const gradId = `gem-${variante}-${rota ? 'broken' : activa ? 'active' : 'rest'}`;
  const colores =
    variante === 'solar'
      ? rota
        ? ['#473423', '#291c12', '#17100b']
        : activa
          ? ['#fff3b0', '#f5a623', '#9e4c08']
          : ['#a3854f', '#6b4e23', '#3b2910']
      : variante === 'lunar'
        ? rota
          ? ['#292d45', '#171a2b', '#0d0f1a']
          : activa
            ? ['#eef4ff', '#6c98f0', '#233b85']
            : ['#6778a8', '#3c4a75', '#212945']
        : ['#d4fff0', '#2ec49c', '#0e5e4b'];

  const borde =
    variante === 'solar'
      ? activa
        ? '#ffe58f'
        : '#8f6b36'
      : variante === 'lunar'
        ? activa
          ? '#d6e6ff'
          : '#5c6b96'
        : '#8effde';

  return (
    <svg viewBox="0 0 40 40" className="w-full h-full" aria-hidden="true">
      <defs>
        <radialGradient id={gradId} cx="36%" cy="30%" r="68%">
          <stop offset="0%" stopColor={colores[0]} />
          <stop offset="48%" stopColor={colores[1]} />
          <stop offset="100%" stopColor={colores[2]} />
        </radialGradient>
      </defs>

      {activa && !rota && (
        <polygon
          points="20,2 36,12 36,28 20,38 4,28 4,12"
          fill="none"
          stroke={colores[0]}
          strokeOpacity="0.72"
          strokeWidth="1.5"
        />
      )}

      <polygon
        points="20,4 34,13 34,27 20,36 6,27 6,13"
        fill={`url(#${gradId})`}
        stroke={borde}
        strokeWidth="1.6"
      />
      <polygon
        points="20,9 29,15 29,25 20,31 11,25 11,15"
        fill="none"
        stroke="rgba(255,255,255,0.28)"
        strokeWidth="0.9"
      />

      {!rota && variante === 'solar' && (
        <g fill={activa ? '#fffbe0' : '#ead4a2'} opacity={activa ? 0.96 : 0.65}>
          <circle cx="20" cy="20" r="4" />
          <path
            d="M20 11v2.5M20 26.5V29M11 20h2.5M26.5 20H29M13.6 13.6l1.8 1.8M24.6 24.6l1.8 1.8M26.4 13.6l-1.8 1.8M15.4 24.6l-1.8 1.8"
            stroke={activa ? '#fffbe0' : '#ead4a2'}
            strokeWidth="1.35"
            strokeLinecap="round"
          />
        </g>
      )}
      {!rota && variante === 'lunar' && (
        <path
          d="M22.5 13.2a7 7 0 1 0 4.5 12.2A5.8 5.8 0 0 1 22.5 13.2z"
          fill={activa ? '#f4f8ff' : '#c8d6f5'}
          opacity={activa ? 0.96 : 0.65}
        />
      )}
      {!rota && variante === 'prestada' && (
        <path
          d="M20 11l2.4 6.2L28.6 19.6l-6.2 2.4L20 28.2l-2.4-6.2-6.2-2.4 6.2-2.4z"
          fill="#f2fff9"
        />
      )}

      {!rota && (
        <ellipse
          cx="16"
          cy="13"
          rx="4"
          ry="1.8"
          transform="rotate(-24 16 13)"
          fill="#ffffff"
          opacity={activa ? 0.56 : 0.22}
        />
      )}

      {rota && (
        <path
          d="M11 10l6 8-3 5 6 4-1 7M29 14l-5 6 3 4"
          fill="none"
          stroke="#090a10"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
    </svg>
  );
};

export const TalismanJewelsHud: React.FC<TalismanJewelsHudProps> = ({
  estado,
  jugador,
  esHumano,
  modoJoyaActivo = false,
  modoPrestadaActivo = false,
  onClickJoyaActiva,
  onClickHabilidadPrestada,
  onLongPressTalisman,
}) => {
  const dia = esDia(estado);
  const talisman = jugador.talismanActivo ? TALISMANES[jugador.talismanActivo] : null;

  const claveSolar: ClaveJoya | null = jugador.talismanActivo
    ? `${jugador.talismanActivo}-solar`
    : null;
  const claveLunar: ClaveJoya | null = jugador.talismanActivo
    ? `${jugador.talismanActivo}-lunar`
    : null;

  const solarRota = claveSolar ? Boolean(jugador.joyasRotas[claveSolar]) : false;
  const lunarRota = claveLunar ? Boolean(jugador.joyasRotas[claveLunar]) : false;

  const claveActiva = jugador.talismanActivo
    ? claveJoyaDe(estado, jugador.talismanActivo)
    : null;
  const joyaActivaRota = claveActiva ? Boolean(jugador.joyasRotas[claveActiva]) : true;

  const objetivosActiva =
    esHumano && claveActiva && !joyaActivaRota
      ? objetivosDeHabilidadJoya(estado, jugador, claveActiva)
      : null;

  const hayObjetivoActiva = Boolean(
    objetivosActiva &&
      (objetivosActiva.instantaneo ||
        objetivosActiva.unidadesAliadas.length > 0 ||
        objetivosActiva.unidadesRivales.length > 0 ||
        objetivosActiva.descarte.length > 0)
  );

  const puedeActivarJoya = Boolean(
    esHumano &&
      estado.subfase === 'JUGANDO' &&
      estado.activo === 0 &&
      jugador.horas >= REGLAS.costeHabilidad &&
      hayObjetivoActiva
  );

  const objetivosPrestada =
    esHumano && jugador.habilidadPrestada
      ? objetivosDeHabilidadJoya(estado, jugador, jugador.habilidadPrestada)
      : null;

  const hayObjetivoPrestada = Boolean(
    objetivosPrestada &&
      (objetivosPrestada.instantaneo ||
        objetivosPrestada.unidadesAliadas.length > 0 ||
        objetivosPrestada.unidadesRivales.length > 0 ||
        objetivosPrestada.descarte.length > 0)
  );

  const puedeActivarPrestada = Boolean(
    esHumano &&
      estado.subfase === 'JUGANDO' &&
      estado.activo === 0 &&
      jugador.horas >= REGLAS.costeHabilidad &&
      hayObjetivoPrestada
  );

  const descripcionActiva = talisman
    ? dia
      ? talisman.solarDescripcion
      : talisman.lunarDescripcion
    : 'Aún no eliges talismán para esta fase.';

  const etiquetaBotonJoya = modoJoyaActivo
    ? 'Cancelar joya'
    : joyaActivaRota
      ? 'Joya rota'
      : jugador.horas < REGLAS.costeHabilidad
        ? `Activar ${dia ? 'Solar' : 'Lunar'} (1h)`
        : !hayObjetivoActiva
          ? 'Sin objetivo'
          : `Activar ${dia ? 'Solar' : 'Lunar'} (1h)`;

  const gestosTalisman = useLongPress({
    onLongPress: () => {
      if (talisman && onLongPressTalisman) onLongPressTalisman(talisman.nombre);
    },
  });

  const renderJoya = (tipo: 'solar' | 'lunar') => {
    const esSolar = tipo === 'solar';
    const rota = esSolar ? solarRota : lunarRota;
    const encendida = Boolean(talisman) && !rota && (esSolar ? dia : !dia);
    const clasesSocket = `eq-gem-socket ${
      encendida ? (esSolar ? 'eq-gem-glow-solar' : 'eq-gem-glow-lunar') : ''
    } ${encendida && modoJoyaActivo ? 'ring-2 ring-[#e86d35] scale-105' : ''}`;

    return (
      <div
        key={tipo}
        title={
          talisman
            ? `${talisman.nombre} · ${esSolar ? 'Solar' : 'Lunar'}: ${
                esSolar ? talisman.solarDescripcion : talisman.lunarDescripcion
              }${rota ? ' (Rota)' : ''}`
            : 'Sin talismán'
        }
        className={clasesSocket}
      >
        <div className="w-6 h-6">
          <GemSvg variante={tipo} rota={rota} activa={encendida} vacia={!talisman} />
        </div>
        <span className="text-[8px] font-bold leading-none whitespace-nowrap hidden sm:inline">
          {esSolar ? 'Sol' : 'Lun'}
          {rota ? '×' : ''}
        </span>
      </div>
    );
  };

  return (
    <div
      className="eq-talisman-rack flex flex-nowrap items-center gap-1.5 px-2 py-0.5 rounded-lg w-full md:w-auto md:max-w-[540px] min-w-0 select-none"
      aria-label={`Talismán y joyas de ${jugador.nombre}`}
      {...gestosTalisman}
    >
      {/* Medallón compacto del talismán activo */}
      <div className="flex items-center gap-1 shrink-0">
        <TalismanCrest
          nombre={jugador.talismanActivo}
          esSolar={dia}
          tamano="sm"
        />
        <span className="text-[9.5px] font-display font-bold tracking-wide text-[var(--eq-accent)] leading-none whitespace-nowrap hidden lg:inline">
          {talisman ? talisman.nombre : 'Talismán'}
        </span>
      </div>

      {/* Joyas gemelas Solar y Lunar */}
      <div className="flex items-center gap-1 shrink-0">
        {renderJoya('solar')}
        {renderJoya('lunar')}

        {jugador.habilidadPrestada && (
          <div
            className={`eq-gem-socket eq-gem-glow-relic ${
              modoPrestadaActivo ? 'ring-2 ring-[#e86d35] scale-105' : ''
            }`}
            title={`Reliquia recuperada: ${jugador.habilidadPrestada.replace('-', ' ')}`}
          >
            <div className="w-6 h-6">
              <GemSvg variante="prestada" rota={false} activa={true} />
            </div>
            <span className="text-[8px] font-bold leading-none whitespace-nowrap hidden sm:inline">
              Rel.
            </span>
          </div>
        )}
      </div>

      {/* Descripción compacta y botón inline para activar joya */}
      <div className="min-w-0 flex-1 pl-1.5 border-l border-white/15 flex items-center gap-1.5 text-left">
        <p className="min-w-0 flex-1 text-[9.5px] leading-tight text-white/88 line-clamp-1 sm:line-clamp-2 md:line-clamp-1" title={descripcionActiva}>
          {talisman ? (
            <>
              <span className="font-semibold text-[var(--eq-accent)]">
                {dia ? 'Sol:' : 'Lun:'}
              </span>{' '}
              {descripcionActiva}
            </>
          ) : (
            descripcionActiva
          )}
        </p>

        {esHumano && talisman && (
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              disabled={!puedeActivarJoya && !modoJoyaActivo}
              onClick={onClickJoyaActiva}
              className={`px-2 py-0.5 rounded-md text-[9.5px] font-bold border transition-colors whitespace-nowrap disabled:opacity-45 cursor-pointer ${
                modoJoyaActivo
                  ? 'bg-[#e86d35] border-[#ffc3a1] text-white'
                  : dia
                    ? 'bg-gradient-to-b from-[#f7b946] to-[#b56c10] border-[#ffe8a6] text-[#1f1202] hover:brightness-110'
                    : 'bg-gradient-to-b from-[#6ea6f5] to-[#274b99] border-[#cce2ff] text-white hover:brightness-110'
              }`}
            >
              {etiquetaBotonJoya}
            </button>

            {jugador.habilidadPrestada && (
              <button
                type="button"
                disabled={!puedeActivarPrestada && !modoPrestadaActivo}
                onClick={onClickHabilidadPrestada}
                className="px-2 py-0.5 rounded-md text-[9.5px] font-bold border border-[#8effde] bg-[#166350] text-[#e6fff7] hover:bg-[#1e7f67] disabled:opacity-45 whitespace-nowrap cursor-pointer"
              >
                {modoPrestadaActivo ? 'Cancelar' : 'Reliquia (1h)'}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
