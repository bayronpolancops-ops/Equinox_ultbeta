import React, { useMemo, useState } from 'react';
import { ArrowUpDown, X, Layers, Trash2 } from 'lucide-react';
import {
  CARTAS,
  EstadoJugador,
  IdCarta,
  NATURALEZA_LIDER,
  Naturaleza,
  nombreCarta,
} from '../game';
import { CardView } from './CardView';

export type TipoPila = 'mazo' | 'descarte';
type CriterioOrden = 'tipo' | 'dano' | 'pv' | 'coste' | 'nombre';

interface DeckModalProps {
  abierto: { jugadorIndice: 0 | 1; tipo: TipoPila } | null;
  jugador: EstadoJugador | null;
  onCerrar: () => void;
  onLongPressCarta?: (id: IdCarta) => void;
}

const ORDEN_TIPO: Record<string, number> = {
  soldado: 0,
  defensa: 1,
  hada: 2,
  especial: 3,
  tributo: 4,
};

const ETIQUETA_CRITERIO: Record<CriterioOrden, string> = {
  tipo: 'Tipo',
  dano: 'Daño',
  pv: 'PV',
  coste: 'Coste',
  nombre: 'Nombre',
};

const CRITERIOS: CriterioOrden[] = ['tipo', 'dano', 'pv', 'coste', 'nombre'];

function agruparYOrdenar(
  lista: IdCarta[],
  criterio: CriterioOrden,
  naturaleza: Naturaleza
): { id: IdCarta; cantidad: number }[] {
  const mapa = new Map<IdCarta, number>();
  for (const id of lista) {
    mapa.set(id, (mapa.get(id) ?? 0) + 1);
  }
  return [...mapa.entries()]
    .map(([id, cantidad]) => ({ id, cantidad }))
    .sort((a, b) => {
      const da = CARTAS[a.id];
      const db = CARTAS[b.id];
      if (criterio === 'dano') {
        const diff = (db.ataque ?? -1) - (da.ataque ?? -1);
        return diff !== 0 ? diff : da.coste - db.coste;
      }
      if (criterio === 'pv') {
        const diff = (db.pv ?? -1) - (da.pv ?? -1);
        return diff !== 0 ? diff : da.coste - db.coste;
      }
      if (criterio === 'coste') {
        const diff = da.coste - db.coste;
        return diff !== 0 ? diff : nombreCarta(a.id, naturaleza).localeCompare(nombreCarta(b.id, naturaleza));
      }
      if (criterio === 'nombre') {
        return nombreCarta(a.id, naturaleza).localeCompare(nombreCarta(b.id, naturaleza));
      }
      const ta = ORDEN_TIPO[da.tipo] ?? 9;
      const tb = ORDEN_TIPO[db.tipo] ?? 9;
      if (ta !== tb) return ta - tb;
      if (da.coste !== db.coste) return da.coste - db.coste;
      return nombreCarta(a.id, naturaleza).localeCompare(nombreCarta(b.id, naturaleza));
    });
}

export const DeckModal: React.FC<DeckModalProps> = ({
  abierto,
  jugador,
  onCerrar,
  onLongPressCarta,
}) => {
  const [criterio, setCriterio] = useState<CriterioOrden>('tipo');

  const lista = abierto && jugador ? (abierto.tipo === 'mazo' ? jugador.mazo : jugador.descarte) : [];
  const naturaleza: Naturaleza = jugador ? NATURALEZA_LIDER[jugador.lider] : 'Día';
  const esSolar = naturaleza === 'Día';

  const grupos = useMemo(() => {
    if (!abierto || !jugador) return [];
    if (abierto.tipo === 'mazo' && abierto.jugadorIndice !== 0) return [];
    return agruparYOrdenar(lista, criterio, naturaleza);
  }, [abierto, jugador, lista, criterio, naturaleza]);

  const resumen = useMemo(() => {
    let unidades = 0;
    let defensas = 0;
    let hadas = 0;
    let especiales = 0;
    for (const id of lista) {
      const t = CARTAS[id].tipo;
      if (t === 'soldado') unidades++;
      else if (t === 'defensa') defensas++;
      else if (t === 'hada') hadas++;
      else if (t === 'especial') especiales++;
    }
    return { unidades, defensas, hadas, especiales };
  }, [lista]);

  if (!abierto || !jugador) return null;

  const esMazo = abierto.tipo === 'mazo';
  const esHumano = abierto.jugadorIndice === 0;

  const titulo = esMazo
    ? esHumano
      ? `Tu mazo restante (${lista.length})`
      : `Mazo del rival (${lista.length})`
    : esHumano
      ? `Tu descarte (${lista.length})`
      : `Descarte del rival (${lista.length})`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/72 backdrop-blur-sm eq-anim-fade"
      role="dialog"
      aria-modal="true"
      aria-label={titulo}
      onClick={onCerrar}
    >
      <div
        className={`relative w-full max-w-[700px] max-h-[85dvh] rounded-2xl border-2 flex flex-col overflow-hidden eq-anim-enter shadow-[0_18px_46px_rgba(0,0,0,0.72)] ${
          esSolar
            ? 'border-[#f5c763]/80 bg-[linear-gradient(155deg,#2a180a_0%,#140d09_55%,#0e0a09_100%)] text-[#fff6df]'
            : 'border-[#8ec2ff]/80 bg-[linear-gradient(155deg,#0f234c_0%,#091228_55%,#070c1c_100%)] text-[#eef5ff]'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Filigrana interior */}
        <div
          className={`pointer-events-none absolute inset-1.5 rounded-xl border ${
            esSolar ? 'border-[#ffd98a]/20' : 'border-[#a5d0ff]/20'
          }`}
          aria-hidden="true"
        />

        {/* Cabecera */}
        <div className={`relative z-10 flex items-center justify-between gap-3 px-4 py-3 border-b ${
          esSolar ? 'border-[#f5c763]/35 bg-[#361f0d]/55' : 'border-[#8ec2ff]/35 bg-[#122652]/55'
        }`}>
          <div className="flex items-center gap-2.5 min-w-0">
            <span className={`inline-flex items-center justify-center w-9 h-9 rounded-xl border shrink-0 ${
              esSolar
                ? 'border-[#ffd166]/65 bg-[#5a3210]/85 text-[#ffe49e]'
                : 'border-[#93c5fd]/65 bg-[#183570]/85 text-[#dbeafe]'
            }`}>
              {esMazo ? <Layers className="w-4 h-4" /> : <Trash2 className="w-4 h-4" />}
            </span>
            <div className="min-w-0">
              <h2 className="font-display text-base sm:text-lg font-bold leading-tight truncate">
                {titulo}
              </h2>
              <p className="text-[11px] opacity-75 leading-snug">
                {esMazo
                  ? esHumano
                    ? 'Orden oculto · Pulsa los botones para ordenar'
                    : 'Solo el rival conoce el contenido de su mazo'
                  : 'Cartas caídas o usadas en esta partida'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCerrar}
            aria-label="Cerrar menú"
            className="p-2 rounded-lg hover:bg-white/12 shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Resumen + barra de ordenación */}
        {!(esMazo && !esHumano) && lista.length > 0 && (
          <div className={`relative z-10 flex flex-wrap items-center justify-between gap-2 px-4 py-2 border-b text-[11px] ${
            esSolar ? 'border-[#f5c763]/20 bg-black/20' : 'border-[#8ec2ff]/20 bg-black/20'
          }`}>
            <div className="flex flex-wrap items-center gap-2 opacity-90 tabular-nums">
              <span>Uds: <strong>{resumen.unidades}</strong></span>
              <span className="opacity-35">·</span>
              <span>Def: <strong>{resumen.defensas}</strong></span>
              <span className="opacity-35">·</span>
              <span>Hadas: <strong>{resumen.hadas}</strong></span>
              <span className="opacity-35">·</span>
              <span>Esp: <strong>{resumen.especiales}</strong></span>
            </div>

            <div className="flex items-center gap-1 flex-wrap">
              <ArrowUpDown className="w-3.5 h-3.5 opacity-70 mr-0.5" />
              {CRITERIOS.map((c) => {
                const activo = criterio === c;
                return (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setCriterio(c)}
                    className={`px-2 py-0.5 rounded-md font-bold cursor-pointer transition-all ${
                      activo
                        ? esSolar
                          ? 'bg-gradient-to-b from-[#ffdf85] to-[#e59a24] text-[#281303] shadow'
                          : 'bg-gradient-to-b from-[#bfdbfe] to-[#60a5fa] text-[#081938] shadow'
                        : 'bg-white/8 text-white/75 hover:bg-white/15'
                    }`}
                  >
                    {ETIQUETA_CRITERIO[c]}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Contenido */}
        <div className="relative z-10 p-4 overflow-y-auto eq-scroll flex-1">
          {esMazo && !esHumano ? (
            <div className="py-10 text-center space-y-2">
              <Layers className="w-8 h-8 mx-auto opacity-55 text-[#93c5fd]" />
              <p className="text-sm font-medium">
                Al rival le quedan <span className="font-bold tabular-nums">{lista.length}</span>{' '}
                cartas en el mazo.
              </p>
              <p className="text-[12px] opacity-70">
                Su contenido se mantiene oculto hasta que las juegue o descarte.
              </p>
            </div>
          ) : grupos.length === 0 ? (
            <p className="py-10 text-center text-sm opacity-70">
              {esMazo ? 'No quedan cartas en el mazo.' : 'El descarte está vacío por ahora.'}
            </p>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 justify-items-center">
              {grupos.map(({ id, cantidad }) => (
                <div key={id} className="relative flex flex-col items-center">
                  <CardView
                    id={id}
                    naturalezaLider={naturaleza}
                    variante="modal"
                    subtituloExtra={CARTAS[id].descripcion}
                    onLongPress={() => onLongPressCarta?.(id)}
                  />
                  {cantidad > 1 && (
                    <span
                      className={`absolute -top-2 -right-2 z-20 min-w-[24px] h-[24px] px-1.5 rounded-full border-2 border-[#fff7dc] text-[12px] font-extrabold inline-flex items-center justify-center tabular-nums shadow-md ${
                        esSolar
                          ? 'bg-[#e59a24] text-[#281303]'
                          : 'bg-[#60a5fa] text-[#081938]'
                      }`}
                      aria-label={`${cantidad} copias de ${nombreCarta(id, naturaleza)}`}
                    >
                      ×{cantidad}
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
