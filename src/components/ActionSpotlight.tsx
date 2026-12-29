import React from 'react';
import { EventoVisualPartida } from '../game';

interface ActionSpotlightProps {
  evento: EventoVisualPartida | null;
}

/**
 * Destello rápido y compacto de ataque que se desvanece al centro
 * únicamente cuando dos cartas interactúan en combate.
 */
export const ActionSpotlight: React.FC<ActionSpotlightProps> = ({ evento }) => {
  if (!evento || evento.tipo !== 'interaccion') return null;

  return (
    <div
      key={evento.uid}
      aria-hidden="true"
      className="fixed inset-0 z-50 pointer-events-none flex items-center justify-center"
    >
      <div className="relative flex flex-col items-center eq-attack-flash">
        <img
          src="/src/assets/images/attack_clash_emblem_1798400813778.jpg"
          alt=""
          referrerPolicy="no-referrer"
          className="w-28 h-28 sm:w-36 sm:h-36 object-contain mix-blend-screen select-none"
        />
        {evento.etiquetaValor && (
          <span className="absolute -bottom-1 px-2 py-0.5 rounded-md bg-[#c92a2a]/90 text-white text-xs sm:text-sm font-extrabold tabular-nums shadow-lg whitespace-nowrap">
            {evento.etiquetaValor}
          </span>
        )}
      </div>
    </div>
  );
};
