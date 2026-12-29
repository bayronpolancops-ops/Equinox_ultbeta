import React, { useEffect, useState } from 'react';
import { BookOpen, Layers, Moon, Sun, Swords } from 'lucide-react';
import {
  EstadisticasLocales,
  EstiloVisual,
  IdCarta,
  NATURALEZA_LIDER,
  NombreLider,
  REGLAS,
  expandirRecetaMazo,
  recetaMazoPorDefecto,
} from '../game';
import { DeckBuilderModal } from './DeckBuilderModal';

interface TitleScreenProps {
  lider: NombreLider;
  estilo: EstiloVisual;
  estadisticas: EstadisticasLocales;
  onCambiarLider: (l: NombreLider) => void;
  onCambiarEstilo: (e: EstiloVisual) => void;
  onIniciar: (mazoPersonalizado?: IdCarta[]) => void;
  onAbrirReglas: () => void;
}

const OPCIONES_LIDER: {
  nombre: NombreLider;
  imagen: string;
  subtitulo: string;
  faceta: 'Solar' | 'Lunar';
  detalle: string;
  premio: string;
}[] = [
  {
    nombre: 'Kopos',
    imagen: '/src/assets/images/kopos_solar_leader_1798400815054.jpg',
    subtitulo: 'Legendario Solar · Hijo de Neevas',
    faceta: 'Solar',
    detalle: 'Hadas Mia y Lua (entran + 2 daño)',
    premio: 'Premio de Equinoccio: 3 cartas de ataque',
  },
  {
    nombre: 'Neevas',
    imagen: '/src/assets/images/neevas_lunar_leader_1798400813852.jpg',
    subtitulo: 'Legendario Lunar · Progenitor de Kopos',
    faceta: 'Lunar',
    detalle: 'Hadas Midna y Nina (entran + 2 daño)',
    premio: 'Premio de Equinoccio: 2 de ataque y 1 de protección',
  },
];

const HERO_BACKDROP = '/src/assets/images/equinox_hero_splash_1798474008090.jpg';

export const TitleScreen: React.FC<TitleScreenProps> = ({
  lider,
  estilo,
  estadisticas,
  onCambiarLider,
  onCambiarEstilo,
  onIniciar,
  onAbrirReglas,
}) => {
  const [mazoAbierto, setMazoAbierto] = useState(false);
  const [receta, setReceta] = useState<Record<IdCarta, number>>(() =>
    recetaMazoPorDefecto(NATURALEZA_LIDER[lider])
  );

  useEffect(() => {
    setReceta(recetaMazoPorDefecto(NATURALEZA_LIDER[lider]));
  }, [lider]);

  const mazoExpandido = expandirRecetaMazo(receta);
  const totalCartas = mazoExpandido.length;
  const totalDefensas = (receta.muralla ?? 0) + (receta.torre ?? 0);

  return (
    <div className="relative h-dvh flex flex-col justify-between overflow-x-hidden overflow-y-auto bg-[#070b18] text-[#f8f5ec]">
      {/* Arte clave panorámico de Kopos y Neevas sobre el puente astral */}
      <img
        src={HERO_BACKDROP}
        alt=""
        decoding="async"
        referrerPolicy="no-referrer"
        aria-hidden="true"
        className="absolute inset-0 w-full h-full object-cover object-center"
      />
      {/* Scrim equilibrado para que el arte respire arriba y el texto tenga máximo contraste abajo */}
      <div
        className="absolute inset-0 bg-gradient-to-b from-[#060a17]/72 via-[#091024]/38 to-[#060a17]/94"
        aria-hidden="true"
      />
      <div
        className="absolute inset-0 bg-[radial-gradient(ellipse_75%_55%_at_50%_42%,rgba(246,201,91,0.1),transparent_70%)] pointer-events-none"
        aria-hidden="true"
      />

      {/* Barra superior discreta */}
      <header className="relative z-10 w-full max-w-[1160px] mx-auto px-3.5 sm:px-8 pt-2.5 sm:pt-4 pb-1 shrink-0 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-[11px] sm:text-[12px] font-semibold tracking-wide text-[#f2dfb0]/90 truncate">
          <span>Arena 3D · 3 carriles</span>
          <span aria-hidden="true" className="hidden sm:inline opacity-45">·</span>
          <span className="hidden sm:inline">Día y Noche</span>
        </div>

        <button
          type="button"
          onClick={onAbrirReglas}
          className="inline-flex items-center gap-1.5 px-3 sm:px-4 py-1.5 sm:py-2 min-h-[34px] sm:min-h-[40px] rounded-xl border border-[#e5c16c]/45 bg-[#0b1326]/78 hover:bg-[#162344]/90 text-[12px] sm:text-[13px] font-semibold text-[#f8f5ec] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <BookOpen className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#e5b34c]" />
          Reglamento
        </button>
      </header>

      {/* Bloque central épico: título hero */}
      <div className="relative z-10 flex-1 min-h-[96px] flex flex-col items-center justify-center text-center px-4 py-1.5 sm:py-3">
        <h1
          className="font-display text-[clamp(2.45rem,10vw,5.25rem)] font-bold tracking-[0.14em] leading-none text-[#fff8e6] drop-shadow-[0_3px_10px_rgba(0,0,0,0.8)]"
          style={{ textWrap: 'balance' }}
        >
          EQUINOX
        </h1>
        <p className="mt-1.5 sm:mt-3 text-[12px] sm:text-[15px] md:text-[17px] text-[#e5ebf8] max-w-[50ch] leading-snug sm:leading-relaxed drop-shadow-[0_2px_6px_rgba(0,0,0,0.75)]">
          Domina cuatro fases entre el Sol y la Luna, protege tu castillo de{' '}
          <span className="font-bold text-[#ffe396] tabular-nums">{REGLAS.pvPuebloInicial} PV</span>{' '}
          y desata la Batalla Astral en cada Equinoccio.
        </p>
      </div>

      {/* Consola inferior anclada con elección de líder y CTA principal */}
      <main className="relative z-10 w-full max-w-[1040px] mx-auto px-2.5 sm:px-8 pb-[max(10px,env(safe-area-inset-bottom,10px))] sm:pb-6 shrink-0">
        <div className="rounded-2xl border border-[#e2c680]/38 bg-[#0b1224]/94 p-3 sm:p-5 shadow-[0_10px_28px_rgba(0,0,0,0.58)]">
          <div className="flex items-center justify-between gap-2 mb-2 sm:mb-3 flex-wrap">
            <span className="font-display text-[11px] sm:text-[13px] font-bold tracking-[0.12em] uppercase text-[#e8cf91]">
              Elige tu legendario
            </span>
            {estadisticas.partidasJugadas > 0 && (
              <span className="text-[11px] sm:text-[12px] font-semibold text-[#cbd5e1] tabular-nums">
                {estadisticas.victorias}V · {estadisticas.derrotas}D · {estadisticas.empates}E
              </span>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2 sm:gap-3.5 items-stretch">
            {OPCIONES_LIDER.map((op) => {
              const seleccionado = lider === op.nombre;
              const esSolar = op.faceta === 'Solar';
              return (
                <button
                  key={op.nombre}
                  type="button"
                  onClick={() => onCambiarLider(op.nombre)}
                  className={`group flex flex-col sm:flex-row items-center text-center sm:text-left gap-1.5 sm:gap-3.5 rounded-xl border p-2 sm:p-3 transition-all cursor-pointer ${
                    seleccionado
                      ? esSolar
                        ? 'border-[#f5c451] bg-gradient-to-r from-[#4a2b0c]/82 to-[#1a1520]/88 shadow-[0_0_12px_rgba(245,196,81,0.2)]'
                        : 'border-[#7cc4ff] bg-gradient-to-r from-[#123266]/84 to-[#121629]/88 shadow-[0_0_12px_rgba(124,196,255,0.2)]'
                      : 'border-white/15 bg-white/4 hover:bg-white/9 hover:border-[#e2c680]/45'
                  }`}
                >
                  <div
                    className={`w-14 h-14 sm:w-[70px] sm:h-[70px] md:w-[82px] md:h-[82px] rounded-xl overflow-hidden border shrink-0 transition-transform duration-200 group-hover:scale-[1.03] ${
                      seleccionado
                        ? esSolar
                          ? 'border-[#f5c451]'
                          : 'border-[#7cc4ff]'
                        : 'border-white/25'
                    }`}
                  >
                    <img
                      src={op.imagen}
                      alt={op.nombre}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-center sm:justify-start gap-1.5">
                      <span className="font-display text-[15px] sm:text-lg md:text-xl font-bold text-[#fff8e6] leading-tight">
                        {op.nombre}
                      </span>
                      {esSolar ? (
                        <Sun className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#f5c451] shrink-0" />
                      ) : (
                        <Moon className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#7cc4ff] shrink-0" />
                      )}
                    </div>
                    <div
                      className={`text-[10.5px] sm:text-[11.5px] font-semibold mt-0.5 leading-tight ${
                        esSolar ? 'text-[#ffd97d]' : 'text-[#9bd4ff]'
                      }`}
                    >
                      <span className="sm:hidden">{op.faceta}</span>
                      <span className="hidden sm:inline">{op.subtitulo}</span>
                    </div>
                    <p className="hidden sm:block text-[11.5px] md:text-[12px] text-[#dce3f2] mt-1 leading-snug">
                      {op.detalle}
                    </p>
                    <p className="hidden md:block text-[11px] text-[#d9c18a] mt-0.5 leading-snug">
                      {op.premio}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="mt-2.5 pt-2.5 sm:mt-4 sm:pt-3.5 border-t border-white/12 flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-4">
            <div className="flex items-center justify-between sm:justify-start gap-2 text-[11.5px] sm:text-[12.5px] text-[#cbd5e1]">
              <span className="whitespace-nowrap">Estilo visual</span>
              <div className="inline-flex items-center gap-1 p-0.5 sm:p-1 rounded-xl bg-black/40 border border-white/12">
                <button
                  type="button"
                  onClick={() => onCambiarEstilo('astrologico')}
                  className={`px-2.5 sm:px-3 py-1 sm:py-1.5 min-h-[28px] sm:min-h-[34px] rounded-lg text-[11px] sm:text-[12px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    estilo === 'astrologico'
                      ? 'bg-[#e5b34c] text-[#171209]'
                      : 'text-[#e2e8f0] hover:bg-white/10'
                  }`}
                >
                  Astrológico
                </button>
                <button
                  type="button"
                  onClick={() => onCambiarEstilo('clasico')}
                  className={`px-2.5 sm:px-3 py-1 sm:py-1.5 min-h-[28px] sm:min-h-[34px] rounded-lg text-[11px] sm:text-[12px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    estilo === 'clasico'
                      ? 'bg-[#e5b34c] text-[#171209]'
                      : 'text-[#e2e8f0] hover:bg-white/10'
                  }`}
                >
                  Clásico
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setMazoAbierto(true)}
                className="inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-4 py-2 sm:py-2.5 min-h-[40px] sm:min-h-[44px] rounded-xl border border-[#e2c680]/45 bg-white/6 hover:bg-white/14 text-[#f8f5ec] text-[12px] sm:text-[13.5px] font-semibold transition-colors whitespace-nowrap cursor-pointer tabular-nums"
              >
                <Layers className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#e5b34c] shrink-0" />
                <span className="sm:hidden">Mazo ({totalCartas})</span>
                <span className="hidden sm:inline">Armar mazo · {totalCartas}/{REGLAS.tamanoMazo} · {totalDefensas} Def</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  onIniciar(totalCartas === REGLAS.tamanoMazo ? mazoExpandido : undefined)
                }
                className="inline-flex items-center justify-center gap-1.5 sm:gap-2 px-3 sm:px-7 py-2 sm:py-2.5 min-h-[40px] sm:min-h-[44px] rounded-xl bg-gradient-to-b from-[#f4c961] to-[#d99d2b] hover:from-[#ffd675] hover:to-[#e5aa36] text-[#1a1103] text-[13px] sm:text-[15px] font-extrabold shadow-[0_4px_14px_rgba(229,179,76,0.3)] transition-colors whitespace-nowrap cursor-pointer"
              >
                <Swords className="w-4 h-4 shrink-0" />
                Jugar partida
              </button>
            </div>
          </div>
        </div>
      </main>

      <DeckBuilderModal
        abierto={mazoAbierto}
        lider={lider}
        receta={receta}
        onCambiarReceta={setReceta}
        onCerrar={() => setMazoAbierto(false)}
        onConfirmarEJugar={() => {
          setMazoAbierto(false);
          onIniciar(mazoExpandido);
        }}
      />
    </div>
  );
};

