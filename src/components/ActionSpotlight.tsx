import React from 'react';
import { EventoVisualPartida } from '../game';

interface ActionSpotlightProps {
  evento: EventoVisualPartida | null;
}

/**
 * Destello rápido y compacto de ataque que se desvanece al centro
 * únicamente cuando dos cartas interactúan en combate.
 */
export const ActionSpotlight: React.FC<ActionSpotlightProps> = () => null;
