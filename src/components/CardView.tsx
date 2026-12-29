import React, { useState } from 'react';
import {
  Flame,
  Shield,
  Moon,
  Sun,
  Sparkles,
  Clock,
  Lock,
  Hammer,
  Home as HomeIcon,
  Sword,
  Castle,
  Zap,
} from 'lucide-react';
import { CARTAS, REGLAS, IdCarta, Naturaleza, UnidadEnMesa, nombreCarta } from '../game';
import { CardArt } from './CardArt';
import { useLongPress } from '../hooks/useLongPress';

interface CardViewProps {
  id: IdCarta;
  unidad?: UnidadEnMesa;
  naturalezaLider?: Naturaleza;
  pvMaxOverride?: number;
  ataqueOverride?: number;
  variante?: 'mano' | 'tablero' | 'arena' | 'modal';
  compacta?: boolean;
  seleccionada?: boolean;
  objetivoValido?: boolean;
  deshabilitada?: boolean;
  esRival?: boolean;
  onClick?: () => void;
  onLongPress?: () => void;
  subtituloExtra?: string;
  etiquetaPreview?: string;
  talismanIcono?: string;
  talismanTooltip?: string;
  bonoFaseActivo?: 'solar' | 'lunar' | null;
  estaCubriendo?: boolean;
  esCubierta?: boolean;
  draggable?: boolean;
  onDragStart?: (e: React.DragEvent<HTMLElement>) => void;
  onDragEnd?: () => void;
}

function claseArquetipo(id: IdCarta, naturalezaLider?: Naturaleza): string {
  const def = CARTAS[id];
  if (id === 'campeon') return 'eq-card-cat-campeon';
  if (id === 'lancero' || id === 'guardian') return 'eq-card-cat-comun';
  if (def.tipo === 'defensa') return 'eq-card-cat-defensa';
  if (
    id === 'ariete' ||
    id === 'orin' ||
    id === 'resucitadora' ||
    def.tipo === 'hada' ||
    def.tipo === 'especial'
  ) {
    return 'eq-card-cat-especial';
  }
  if (naturalezaLider === 'Día') return 'eq-card-solar';
  if (naturalezaLider === 'Noche') return 'eq-card-lunar';
  return 'border-[var(--eq-card-border)]';
}

function etiquetaArquetipo(id: IdCarta, esGemelos = false): string {
  const def = CARTAS[id];
  if (id === 'campeon') return 'Campeón';
  if (id === 'lancero') return esGemelos ? 'Gemelos' : 'Común';
  if (id === 'guardian') return 'Común';
  if (id === 'orin') return 'Especial · Enano';
  if (id === 'resucitadora') return 'Especial';
  switch (def.tipo) {
    case 'soldado':
      return 'Soldado';
    case 'defensa':
      return 'Defensa';
    case 'hada':
      return def.raza === 'Día' ? 'Especial · Hada' : 'Especial · Hada';
    case 'especial':
      return 'Especial';
    case 'tributo':
      return 'Potenciador';
  }
}

export const CardView: React.FC<CardViewProps> = ({
  id,
  unidad,
  naturalezaLider,
  pvMaxOverride,
  ataqueOverride,
  variante = 'mano',
  compacta = false,
  seleccionada = false,
  objetivoValido = false,
  deshabilitada = false,
  esRival = false,
  onClick,
  onLongPress,
  subtituloExtra,
  etiquetaPreview,
  talismanIcono,
  talismanTooltip,
  bonoFaseActivo,
  estaCubriendo = false,
  esCubierta = false,
  draggable = false,
  onDragStart,
  onDragEnd,
}) => {
  const [popupOcultoUid, setPopupOcultoUid] = useState<number | null>(null);
  const def = CARTAS[id];
  const esGemelos = Boolean(unidad?.arquerosGemelos);
  const nombreVisible = esGemelos
    ? 'Arqueros gemelos'
    : unidad?.nombrePropio ?? nombreCarta(id, naturalezaLider);
  const esUnidadCombate = def.tipo === 'soldado' || def.tipo === 'hada';
  const pvActual = unidad ? unidad.pv : def.pv;
  const pvMax = pvMaxOverride ?? def.pv;
  const ataqueActual = ataqueOverride ?? def.ataque;
  const inutilizada = def.tipo === 'defensa' && unidad !== undefined && unidad.pv <= 0;
  const esSolar = naturalezaLider === 'Día' || (def.tipo === 'hada' && def.raza === 'Día');

  const gestos = useLongPress({
    onLongPress: () => onLongPress?.(),
    onClick,
  });
  const interactivo = Boolean(onClick || onLongPress);
  const propsGestos = onLongPress ? gestos : { onClick };

  let animClase = '';
  if (unidad?.animacion === 'entra') animClase = 'eq-anim-enter';
  if (unidad?.animacion === 'ataca') {
    animClase = esRival ? 'eq-anim-attack-down' : 'eq-anim-attack-up';
  }
  if (unidad?.animacion === 'golpe') animClase = 'eq-anim-hit';
  if (unidad?.animacion === 'buff') animClase = 'eq-anim-buff';
  if (unidad?.animacion === 'cubre') animClase = 'eq-anim-cover';

  const popup = unidad?.ultimoCambio;
  const mostrarPopup = Boolean(popup && popup.uid !== popupOcultoUid);
  const claseColorPopup =
    popup?.tipo === 'atq'
      ? 'bg-[#b84c0e] border-[#ffd985] text-[#fff6e0]'
      : popup?.tipo === 'escudo'
        ? 'bg-[#165e8a] border-[#a8e9ff] text-white'
        : popup?.tipo === 'cura'
          ? 'bg-[#146e52] border-[#96f5d5] text-white'
          : popup?.tipo === 'cubre'
            ? 'bg-[#2a3b82] border-[#c4d2ff] text-white'
            : 'bg-[var(--eq-danger)] border-[#ffd4db] text-white';

  const claseBordeBase = claseArquetipo(id, naturalezaLider);

  const estadoBorde = seleccionada
    ? 'ring-2 ring-[#ffe082] border-[#ffe082] -translate-y-1 shadow-[0_0_18px_rgba(255,210,100,0.72)]'
    : objetivoValido
      ? 'ring-2 ring-[#ff7043] border-[#ff7043] shadow-[0_0_16px_rgba(255,112,67,0.72)]'
      : claseBordeBase;

  // Variante TFT compacta para el tablero unificado frente a frente
  if (variante === 'arena') {
    const viva = !inutilizada && (!unidad || unidad.turnosDormido === 0);
    const seed = (unidad?.uid ?? id).split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
    const idleDelay = `${(seed % 7) * 0.34}s`;
    const clasesArena = `relative w-full h-full min-h-[84px] max-w-[106px] rounded-xl border-2 text-[var(--eq-card-text)] p-1 flex flex-col justify-between transition-transform duration-150 overflow-visible shadow-[0_7px_16px_rgba(0,0,0,0.52)] ${
      def.tipo === 'defensa' ? 'eq-arena-defensa' : 'eq-arena-unit'
    } ${estadoBorde} ${animClase} ${
      inutilizada ? 'opacity-55 border-dashed grayscale-[0.55]' : ''
    } ${interactivo ? (deshabilitada && !onLongPress ? 'opacity-65' : 'hover:-translate-y-0.5 active:translate-y-0 cursor-pointer') : ''}`;

    const contenidoArena = (
      <>
        {/* Sombra proyectada en el suelo bajo la miniatura viva */}
        <span
          aria-hidden="true"
          className="eq-unit-shadow pointer-events-none absolute -bottom-2 left-1.5 right-1.5 h-3 rounded-full -z-10"
        />

        <div
          className={`eq-card-sheen relative w-full h-[56px] overflow-hidden border ${
            def.tipo === 'defensa'
              ? 'rounded-md border-[#8fb2e6]/45'
              : def.id === 'resucitadora'
                ? 'rounded-t-2xl rounded-b-md border-[#7be8c4]/55'
                : 'rounded-lg border-black/40'
          }`}
        >
          <div
            className={`w-full h-full ${viva && def.tipo !== 'defensa' ? 'eq-sprite-idle' : ''}`}
            style={viva && def.tipo !== 'defensa' ? { animationDelay: idleDelay } : undefined}
          >
            <CardArt id={id} naturalezaLider={naturalezaLider} />
          </div>

          {/* Iconos pequeños de potenciaciones activas (fase y talismán) */}
          {(talismanIcono || bonoFaseActivo) && (
            <div className="absolute top-0.5 left-0.5 flex items-center gap-0.5">
              {bonoFaseActivo && (
                <span
                  className={`w-4 h-4 rounded-full flex items-center justify-center border shadow ${
                    bonoFaseActivo === 'solar'
                      ? 'bg-[#5c3608]/92 border-[#ffd470] text-[#ffe8a3]'
                      : 'bg-[#102652]/92 border-[#9ecbff] text-[#d8ecff]'
                  }`}
                  title={
                    bonoFaseActivo === 'solar'
                      ? 'Bono de fase Solar: +1 ATQ y -1 daño recibido'
                      : 'Bono de fase Lunar: +1 ATQ y -1 daño recibido'
                  }
                >
                  {bonoFaseActivo === 'solar' ? (
                    <Sun className="w-2.5 h-2.5" />
                  ) : (
                    <Moon className="w-2.5 h-2.5" />
                  )}
                </span>
              )}
              {talismanIcono && (
                <span
                  className="w-4 h-4 rounded-full flex items-center justify-center bg-[#2e1e47]/92 border border-[#d6b2ff] text-[#f3e3ff] text-[9px] font-bold leading-none shadow"
                  title={talismanTooltip}
                >
                  {talismanIcono}
                </span>
              )}
            </div>
          )}

          {/* Indicadores de estado discretos arriba a la derecha */}
          <div className="absolute top-0.5 right-0.5 flex items-center gap-0.5">
            {unidad?.atacoEstaRonda && def.tipo === 'soldado' && (
              <span className="p-0.5 rounded bg-black/75 text-[#d6dbeb]" title="Ya atacó esta ronda">
                <Clock className="w-2.5 h-2.5" />
              </span>
            )}
            {unidad && unidad.turnosDormido > 0 && (
              <span className="p-0.5 rounded bg-[#1d234a]/90 text-[#b5c2ff]" title="Dormido">
                <Moon className="w-2.5 h-2.5" />
              </span>
            )}
            {unidad?.inmune && (
              <span className="p-0.5 rounded bg-[#104e75]/90 text-[#a5e7ff]" title="Inmune">
                <Lock className="w-2.5 h-2.5" />
              </span>
            )}
            {unidad?.trasciende && (
              <span className="p-0.5 rounded bg-[#6b4d12]/90 text-[#ffe494]" title="Trasciende">
                <Sparkles className="w-2.5 h-2.5" />
              </span>
            )}
          </div>
        </div>

        {/* Placa del nombre */}
        <div className="font-display text-[10px] font-bold tracking-wide text-center leading-tight truncate px-1 mt-0.5">
          {esGemelos ? 'Gemelos' : nombreVisible}
        </div>

        {/* Distintivo compacto de Arqueros gemelos */}
        {esGemelos && !estaCubriendo && !esCubierta && (
          <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 z-20 px-1.5 py-0.5 rounded-full text-[8.5px] font-extrabold leading-none border border-[#86efac] bg-[#14532d]/95 text-[#dcfce7] shadow whitespace-nowrap pointer-events-none">
            ×2 · 6 / 3+3
          </span>
        )}

        {/* Etiqueta compacta cuando está cubriendo o siendo cubierta */}
        {(estaCubriendo || esCubierta) && (
          <span
            className={`absolute -top-2.5 left-1/2 -translate-x-1/2 z-20 px-1.5 py-0.5 rounded-full text-[9px] font-extrabold leading-none border shadow whitespace-nowrap pointer-events-none ${
              estaCubriendo
                ? 'bg-[#1c3d7a] border-[#9fd0ff] text-[#eaf4ff]'
                : 'bg-[#1b2238] border-white/35 text-white/80'
            }`}
          >
            {estaCubriendo ? '🛡 Cubre' : 'Cubierta'}
          </span>
        )}

        {/* Orbe de Ataque (izquierda) y PV (derecha) */}
        {esUnidadCombate && (
          <span
            className="absolute -bottom-1.5 -left-1.5 min-w-[23px] h-[23px] px-1 rounded-full bg-gradient-to-b from-[#ffc259] via-[#e37d1b] to-[#8f3606] border-[1.5px] border-[#fff0c2] text-[#1a0d02] text-[11px] font-extrabold inline-flex items-center justify-center tabular-nums shadow-md"
            title={`Ataque: ${ataqueActual}`}
          >
            {ataqueActual}
          </span>
        )}

        <span
          className={`absolute -bottom-1.5 -right-1.5 min-w-[23px] h-[23px] px-1 rounded-full border-[1.5px] text-[11px] font-extrabold inline-flex items-center justify-center tabular-nums shadow-md ${
            inutilizada
              ? 'bg-[#3d1720] border-[#e2556b] text-[#ffd4db]'
              : def.tipo === 'defensa'
                ? 'bg-gradient-to-b from-[#7bb0f0] via-[#3465a8] to-[#1a345c] border-[#dcecff] text-white'
                : 'bg-gradient-to-b from-[#ff707e] via-[#c7203f] to-[#6e0f20] border-[#ffd8de] text-white'
          }`}
          title={`PV: ${pvActual}/${pvMax}`}
        >
          {pvActual}
        </span>

        {/* Escudo / Manto Trascender flotante arriba a la izquierda */}
        {unidad && (unidad.escudo > 0 || unidad.mantoTrascender > 0) && (
          <span
            className="absolute -top-2 -left-1.5 inline-flex items-center gap-0.5 px-1.5 h-[19px] rounded-full bg-gradient-to-b from-[#7ee0ff] to-[#1e6a99] border border-[#e3f8ff] text-white text-[10px] font-extrabold tabular-nums shadow"
            title={`Escudo total: ${unidad.escudo + unidad.mantoTrascender}`}
          >
            <Shield className="w-2.5 h-2.5" />
            {unidad.escudo + unidad.mantoTrascender}
          </span>
        )}

        {etiquetaPreview && (
          <span className="absolute -top-2 -right-2 z-20 px-1.5 py-0.5 rounded-md bg-[#e85b35] border border-[#ffe4d6] text-white text-[10px] font-extrabold tabular-nums shadow-md pointer-events-none whitespace-nowrap">
            {etiquetaPreview}
          </span>
        )}

        {mostrarPopup && popup ? (
          <span
            key={popup.uid}
            onAnimationEnd={() => setPopupOcultoUid(popup.uid)}
            className={`eq-anim-dmg absolute inset-x-0 top-1 z-30 mx-auto w-fit rounded-md border px-1.5 py-0.5 text-[11px] font-extrabold tabular-nums pointer-events-none shadow-lg whitespace-nowrap ${claseColorPopup}`}
          >
            {popup.texto}
          </span>
        ) : (
          unidad?.ultimoDanio !== undefined &&
          unidad.ultimoDanio > 0 && (
            <span className="eq-anim-dmg absolute inset-x-0 top-1 z-30 mx-auto w-fit rounded-md border border-[#ffd4db] px-1.5 py-0.5 bg-[var(--eq-danger)] text-white text-[11px] font-extrabold tabular-nums pointer-events-none shadow-lg">
              -{unidad.ultimoDanio}
            </span>
          )
        )}
      </>
    );

    if (interactivo) {
      return (
        <button
          type="button"
          {...propsGestos}
          draggable={draggable}
          onDragStart={onDragStart}
          onDragEnd={onDragEnd}
          disabled={!onLongPress && deshabilitada}
          aria-disabled={deshabilitada || undefined}
          title={`${nombreVisible} — Mantén pulsado para ver estadísticas`}
          className={`${clasesArena} select-none ${deshabilitada && onLongPress ? 'opacity-65' : ''}`}
        >
          {contenidoArena}
        </button>
      );
    }

    return (
      <div title={`${nombreVisible} — ${def.descripcion}`} className={clasesArena}>
        {contenidoArena}
      </div>
    );
  }

  // Variantes Mano / Tablero / Modal con identidad visual marcada
  const clasesBase =
    'relative text-left rounded-xl border-2 text-[var(--eq-card-text)] transition-transform duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--eq-accent)] select-none eq-card-surface';

  const tamanoClase =
    variante === 'tablero'
      ? 'w-full p-2 flex items-center gap-2.5 min-h-[58px]'
      : variante === 'modal'
        ? 'w-[132px] p-2 flex flex-col gap-1'
        : compacta
          ? 'w-[98px] sm:w-[110px] shrink-0 p-1.5 flex flex-col gap-0.5'
          : 'w-[122px] shrink-0 p-2 flex flex-col gap-1';

  const interaccionClase = interactivo
    ? deshabilitada
      ? 'opacity-55'
      : 'hover:-translate-y-1 active:translate-y-0 cursor-pointer'
    : '';

  const textoEfectoCorto =
    def.tipo === 'hada'
      ? 'Voladora · 2/1+1 · +2 PV'
      : def.tipo === 'tributo'
        ? def.id === 'aumento'
          ? `+${REGLAS.valorAumento} Ataque`
          : `+${REGLAS.valorProteccion} Escudo`
        : def.tipo === 'especial'
          ? def.id === 'intercambio'
            ? 'Cambia 1 por mazo'
            : def.id === 'despojo'
              ? 'Descarta >ATQ rival'
              : def.id === 'sopor'
                ? 'Duerme rival 2R'
                : def.id === 'trascender_carta'
                  ? 'Marca Trascender'
                  : '3 daño / Destruye'
          : def.id === 'orin'
            ? 'Martillo · +3 vs Def'
            : def.id === 'resucitadora'
              ? 'Voladora · Duerme / +3 PV'
              : def.id === 'lancero'
                ? 'Lluvia 2 fila · 6 / 3+3'
                : def.id === 'guardian'
                  ? 'Cubre 6 PV / Presta +3'
                  : null;

  const iconoTipo =
    def.tipo === 'defensa' ? (
      <Castle className="w-2.5 h-2.5 text-[#a4c8ff]" />
    ) : def.tipo === 'hada' ? (
      esSolar ? (
        <Sun className="w-2.5 h-2.5 text-[#ffd873]" />
      ) : (
        <Moon className="w-2.5 h-2.5 text-[#a8d6ff]" />
      )
    ) : def.tipo === 'especial' ? (
      <Zap className="w-2.5 h-2.5 text-[#ffaa5c]" />
    ) : null;

  const contenido = (
    <>
      {/* Gema hexagonal de coste de Horas (arriba a la izquierda) */}
      {variante !== 'tablero' && def.tipo !== 'tributo' && (
        <span
          className="eq-cost-gem absolute -top-1.5 -left-1.5 z-10 inline-flex items-center justify-center w-[24px] h-[26px] text-[12px] font-extrabold text-white tabular-nums"
          title={`Coste: ${def.coste} horas`}
        >
          {def.coste}
        </span>
      )}

      {/* Sello de facción Solar/Lunar (arriba a la derecha) */}
      {variante !== 'tablero' && naturalezaLider && (
        <span
          className={`absolute top-1 right-1 z-10 w-4 h-4 rounded-full flex items-center justify-center border shadow-sm ${
            naturalezaLider === 'Día'
              ? 'bg-[#4f2c06]/90 border-[#ffd470] text-[#ffe59e]'
              : 'bg-[#0e224a]/90 border-[#9ecbff] text-[#d6ebff]'
          }`}
          aria-hidden="true"
        >
          {naturalezaLider === 'Día' ? (
            <Sun className="w-2.5 h-2.5" />
          ) : (
            <Moon className="w-2.5 h-2.5" />
          )}
        </span>
      )}

      {/* Marco de ilustración con forma distinta por arquetipo y brillo diagonal */}
      <div
        className={`eq-card-sheen relative overflow-hidden border ${
          variante === 'tablero'
            ? 'w-11 h-11 shrink-0 rounded-lg border-black/30'
            : compacta
              ? def.tipo === 'hada'
                ? 'w-full h-[46px] sm:h-[52px] rounded-t-[16px] rounded-b-md border-[#ffe5a3]/45'
                : def.tipo === 'defensa'
                  ? 'w-full h-[46px] sm:h-[52px] rounded-sm border-[#a6c8ff]/50'
                  : 'w-full h-[46px] sm:h-[52px] rounded-lg border-[#f0d08a]/35'
              : def.tipo === 'hada'
                ? 'w-full h-[70px] rounded-t-[20px] rounded-b-md border-[#ffe5a3]/45'
                : def.tipo === 'defensa'
                  ? 'w-full h-[68px] rounded-sm border-[#a6c8ff]/50'
                  : 'w-full h-[70px] rounded-lg border-[#f0d08a]/35'
        }`}
      >
        <CardArt id={id} naturalezaLider={naturalezaLider} />
      </div>

      {/* Banda de título y arquetipo */}
      <div className={variante === 'tablero' ? 'min-w-0 flex-1' : 'min-w-0 pt-0.5'}>
        <div className="flex items-center justify-between gap-1">
          <span className="font-display text-[11.5px] font-bold tracking-wide leading-tight truncate">
            {nombreVisible}
          </span>
          {unidad?.atacoEstaRonda && def.tipo === 'soldado' && (
            <Clock className="w-3 h-3 shrink-0 opacity-60" aria-label="Ya atacó esta ronda" />
          )}
        </div>

        {variante !== 'tablero' && (
          <div className="flex items-center gap-1 text-[9.5px] text-[var(--eq-text-muted)] leading-tight mt-0.5">
            {iconoTipo}
            <span className="truncate">{etiquetaArquetipo(id, esGemelos)}</span>
          </div>
        )}

        {esUnidadCombate || def.tipo === 'defensa' ? (
          <div className="mt-1 flex items-center justify-between gap-1 text-[11px] font-extrabold tabular-nums">
            {esUnidadCombate ? (
              <span className="inline-flex items-center gap-0.5 text-[#ffbe55]">
                <Flame className="w-3 h-3" />
                {ataqueActual}
                {unidad && unidad.bonusAtaque > 0 && (
                  <span className="text-[#ffd88a]">+{unidad.bonusAtaque}</span>
                )}
              </span>
            ) : (
              <span className="text-[10px] font-medium text-[#9fc5ff]">Bastión</span>
            )}
            <span
              className={`inline-flex items-center gap-0.5 ${
                inutilizada ? 'text-[var(--eq-danger)]' : 'text-[#ff9aa6]'
              }`}
            >
              {pvActual}
              {unidad && pvMax !== undefined ? `/${pvMax}` : ''} PV
            </span>
          </div>
        ) : (
          <div className="mt-1 text-[10.5px] font-semibold text-[var(--eq-accent)] leading-tight truncate">
            {textoEfectoCorto}
          </div>
        )}

        {variante !== 'tablero' && textoEfectoCorto && (esUnidadCombate || def.tipo === 'defensa') && (
          <div className="text-[9.5px] text-[var(--eq-text-muted)] leading-tight truncate mt-0.5">
            {textoEfectoCorto}
          </div>
        )}

        {unidad && (
          <div className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[10px] font-medium">
            {inutilizada && <span className="text-[var(--eq-danger)]">Inutilizada</span>}
            {unidad.turnosDormido > 0 && (
              <span className="inline-flex items-center gap-0.5 text-[#a9b4e8]">
                <Moon className="w-2.5 h-2.5" />
                {unidad.turnosDormido}
              </span>
            )}
            {unidad.escudo > 0 && (
              <span className="inline-flex items-center gap-0.5 text-[var(--eq-shield)] tabular-nums">
                <Shield className="w-2.5 h-2.5" />
                {unidad.escudo}
              </span>
            )}
            {unidad.mantoTrascender > 0 && (
              <span className="inline-flex items-center gap-0.5 text-[#f0c766] tabular-nums">
                <Sparkles className="w-2.5 h-2.5" />
                {unidad.mantoTrascender}
              </span>
            )}
            {unidad.trasciende && <span className="text-[#f0c766]">Trasciende</span>}
          </div>
        )}

        {subtituloExtra && (
          <div className="mt-0.5 text-[10px] text-[var(--eq-text-muted)] truncate">
            {subtituloExtra}
          </div>
        )}
      </div>

      {unidad?.ultimoDanio !== undefined && unidad.ultimoDanio > 0 && (
        <span className="eq-anim-dmg absolute right-2 top-1 z-20 rounded px-1.5 py-0.5 bg-[var(--eq-danger)] text-white text-[11px] font-bold tabular-nums pointer-events-none">
          -{unidad.ultimoDanio}
        </span>
      )}
    </>
  );

  if (interactivo) {
    return (
      <button
        type="button"
        {...propsGestos}
        draggable={draggable}
        onDragStart={onDragStart}
        onDragEnd={onDragEnd}
        disabled={!onLongPress && deshabilitada}
        aria-disabled={deshabilitada || undefined}
        title={`${nombreVisible} — Mantén pulsado para ver descripción`}
        className={`group ${clasesBase} ${tamanoClase} ${estadoBorde} ${interaccionClase} ${animClase} ${
          inutilizada ? 'opacity-60 border-dashed' : ''
        }`}
      >
        {contenido}
      </button>
    );
  }

  return (
    <div
      title={def.descripcion}
      className={`${clasesBase} ${tamanoClase} ${estadoBorde} ${animClase} ${
        inutilizada ? 'opacity-60 border-dashed' : ''
      }`}
    >
      {contenido}
    </div>
  );
};

export { Hammer, HomeIcon, Sword };
