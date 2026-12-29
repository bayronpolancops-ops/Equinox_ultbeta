import React from 'react';
import { X, Plus, Minus, Sparkles, Swords, Shield } from 'lucide-react';
import {
  CARTAS,
  IdCarta,
  MAX_COPIAS_EN_POOL,
  NATURALEZA_LIDER,
  NombreLider,
  REGLAS,
  cartasElegiblesParaMazo,
  nombreCarta,
  recetaMazoPorDefecto,
} from '../game';
import { CardArt } from './CardArt';

const ALTAR_BACKDROP = '/src/assets/images/equinox_altar_backdrop_1798474009435.jpg';

interface DeckBuilderModalProps {
  abierto: boolean;
  lider: NombreLider;
  receta: Record<IdCarta, number>;
  onCambiarReceta: (nueva: Record<IdCarta, number>) => void;
  onCerrar: () => void;
  onConfirmarEJugar: () => void;
}

function claseMarco(id: IdCarta): string {
  const def = CARTAS[id];
  if (id === 'campeon') return 'eq-card-cat-campeon';
  if (id === 'lancero' || id === 'guardian') return 'eq-card-cat-comun';
  if (def.tipo === 'defensa') return 'eq-card-cat-defensa';
  return 'eq-card-cat-especial';
}

export const DeckBuilderModal: React.FC<DeckBuilderModalProps> = ({
  abierto,
  lider,
  receta,
  onCambiarReceta,
  onCerrar,
  onConfirmarEJugar,
}) => {
  if (!abierto) return null;

  const nat = NATURALEZA_LIDER[lider];
  const elegibles = cartasElegiblesParaMazo(nat);
  const totalPool = elegibles.reduce((acc, id) => acc + (MAX_COPIAS_EN_POOL[id] ?? 3), 0);
  const totalSeleccionadas = elegibles.reduce((acc, id) => acc + (receta[id] ?? 0), 0);
  const completo = totalSeleccionadas === REGLAS.tamanoMazo;

  const ajustar = (id: IdCarta, delta: number) => {
    const actual = receta[id] ?? 0;
    const maxCarta = MAX_COPIAS_EN_POOL[id] ?? 3;
    const siguiente = Math.max(0, Math.min(maxCarta, actual + delta));
    if (siguiente === actual) return;
    if (delta > 0 && totalSeleccionadas >= REGLAS.tamanoMazo) return;
    onCambiarReceta({ ...receta, [id]: siguiente });
  };

  const aplicarPreset = (tipo: 'equilibrado' | 'ofensivo' | 'hadas') => {
    const base = recetaMazoPorDefecto(nat);
    const hadas = elegibles.filter((id) => CARTAS[id].tipo === 'hada');
    if (tipo === 'equilibrado') {
      onCambiarReceta(base);
      return;
    }
    if (tipo === 'ofensivo') {
      const next: Record<IdCarta, number> = { ...base };
      next.muralla = 1;
      next.torre = 1;
      next.campeon = 6;
      next.ariete = 3;
      next.lancero = 8;
      next.guardian = 5;
      next.orin = 1;
      next.resucitadora = 1;
      hadas.forEach((h) => {
        next[h] = 2;
      });
      onCambiarReceta(next);
      return;
    }
    const next: Record<IdCarta, number> = { ...base };
    next.muralla = 1;
    next.torre = 1;
    next.lancero = 7;
    next.guardian = 4;
    next.campeon = 4;
    next.ariete = 3;
    next.orin = 1;
    next.resucitadora = 1;
    hadas.forEach((h) => {
      next[h] = 4;
    });
    onCambiarReceta(next);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/74 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 eq-anim-fade"
      role="dialog"
      aria-modal="true"
      aria-label="Constructor de mazo"
    >
      <div className="w-full max-w-[960px] max-h-[90dvh] flex flex-col rounded-2xl border border-[#e5c16c]/55 bg-[#0b1224]/96 text-[#f8f5ec] shadow-[0_24px_70px_rgba(0,0,0,0.75)] overflow-hidden">
        {/* Cabecera cósmica */}
        <div className="relative overflow-hidden flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-white/12">
          <img
            src={ALTAR_BACKDROP}
            alt=""
            referrerPolicy="no-referrer"
            aria-hidden="true"
            className="absolute inset-0 w-full h-full object-cover object-center opacity-35"
          />
          <div
            className="absolute inset-0 bg-gradient-to-r from-[#090f22]/92 via-[#0d1530]/78 to-[#090f22]/92"
            aria-hidden="true"
          />
          <div className="relative z-10">
            <h2 className="font-display text-2xl font-bold tracking-wide tabular-nums text-[#fff8e6]">
              Arma tu mazo · {totalSeleccionadas}/{REGLAS.tamanoMazo}
            </h2>
            <p className="text-[12.5px] text-[#dce3f2] mt-0.5 tabular-nums">
              Elige exactamente {REGLAS.tamanoMazo} cartas entre las {totalPool} disponibles para {lider} · {nat === 'Día' ? 'Solar' : 'Lunar'}
            </p>
          </div>
          <div className="relative z-10 flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => aplicarPreset('equilibrado')}
              className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] rounded-xl border border-white/20 bg-[#101c3a]/85 hover:bg-[#1a2c57] text-[12px] font-semibold whitespace-nowrap cursor-pointer"
            >
              <Shield className="w-3.5 h-3.5 text-[#88c8ff]" />
              Equilibrado
            </button>
            <button
              type="button"
              onClick={() => aplicarPreset('ofensivo')}
              className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] rounded-xl border border-[#ff9b59]/50 bg-[#5c260d]/78 hover:bg-[#753212] text-[12px] font-semibold whitespace-nowrap cursor-pointer"
            >
              <Swords className="w-3.5 h-3.5 text-[#ffbe6b]" />
              Ofensivo
            </button>
            <button
              type="button"
              onClick={() => aplicarPreset('hadas')}
              className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] rounded-xl border border-[#c084fc]/55 bg-[#3a1c5e]/80 hover:bg-[#4e2680] text-[12px] font-semibold whitespace-nowrap cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#e9d5ff]" />
              Hadas
            </button>
            <button
              type="button"
              onClick={onCerrar}
              aria-label="Cerrar constructor de mazo"
              className="p-2 min-w-[40px] min-h-[40px] rounded-xl hover:bg-white/15 inline-flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Grilla de cartas */}
        <div className="flex-1 overflow-y-auto eq-scroll p-4 sm:p-5">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {elegibles.map((id) => {
              const def = CARTAS[id];
              const count = receta[id] ?? 0;
              const maxCopias = MAX_COPIAS_EN_POOL[id] ?? 3;
              const nombre = nombreCarta(id, nat);
              return (
                <div
                  key={id}
                  className={`rounded-2xl border-2 bg-[#162140]/92 p-2.5 flex flex-col justify-between gap-2 ${claseMarco(id)}`}
                >
                  <div>
                    <div className="relative h-20 rounded-lg overflow-hidden border border-black/35">
                      <CardArt id={id} naturalezaLider={nat} />
                      <span className="eq-cost-gem absolute top-1 left-1 w-6 h-6 inline-flex items-center justify-center text-[11px] font-extrabold text-white tabular-nums">
                        {def.coste}
                      </span>
                      <span className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded bg-black/75 text-[10px] font-bold text-[#f4d88c] tabular-nums">
                        {def.ataque !== undefined ? `${def.ataque}/${def.pv}` : def.tipo === 'defensa' ? `${def.pv} PV` : 'Especial'}
                      </span>
                    </div>
                    <div className="mt-1.5 font-display text-[12.5px] font-bold truncate">
                      {nombre}
                    </div>
                    <p className="text-[10.5px] text-[#c8cde0] line-clamp-2 leading-snug mt-0.5">
                      {def.descripcion}
                    </p>
                  </div>

                  <div className="flex items-center justify-between pt-1.5 border-t border-white/10">
                    <button
                      type="button"
                      disabled={count <= 0}
                      onClick={() => ajustar(id, -1)}
                      aria-label={`Quitar copia de ${nombre}`}
                      className="w-7 h-7 rounded-lg bg-white/10 hover:bg-white/20 disabled:opacity-30 inline-flex items-center justify-center cursor-pointer"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="font-bold text-[13px] tabular-nums">
                      {count} <span className="text-[11px] opacity-60">/ {maxCopias}</span>
                    </span>
                    <button
                      type="button"
                      disabled={count >= maxCopias || totalSeleccionadas >= REGLAS.tamanoMazo}
                      onClick={() => ajustar(id, 1)}
                      aria-label={`Añadir copia de ${nombre}`}
                      className="w-7 h-7 rounded-lg bg-[#e5b34c] hover:bg-[#f0c56a] text-[#1a1204] disabled:opacity-30 inline-flex items-center justify-center cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Pie de confirmación */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 border-t border-white/12 bg-[#080e1f]/95">
          <div className="text-[13.5px] font-semibold tabular-nums">
            {completo ? (
              <span className="text-[#5de0ad]">Mazo listo · {totalSeleccionadas}/{REGLAS.tamanoMazo}</span>
            ) : (
              <span className="text-[#ffd470]">
                Faltan {REGLAS.tamanoMazo - totalSeleccionadas} cartas para completar {REGLAS.tamanoMazo}
              </span>
            )}
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onCerrar}
              className="px-4 py-2.5 min-h-[42px] rounded-xl border border-white/25 hover:bg-white/10 text-[13px] font-semibold whitespace-nowrap cursor-pointer"
            >
              Guardar y volver
            </button>
            <button
              type="button"
              disabled={!completo}
              onClick={onConfirmarEJugar}
              className="px-6 py-2.5 min-h-[42px] rounded-xl bg-gradient-to-b from-[#f4c961] to-[#d99d2b] hover:from-[#ffd675] hover:to-[#e5aa36] text-[#1a1103] text-[13.5px] font-extrabold disabled:opacity-40 whitespace-nowrap cursor-pointer"
            >
              Jugar con este mazo
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
