import React from 'react';
import { NombreEdificio } from '../game/types';

interface BuildingArtProps {
  edificio: NombreEdificio;
  esSolar: boolean;
  activo: boolean;
  usado: boolean;
}

const IMAGENES_EDIFICIOS: Record<NombreEdificio, string> = {
  'Taller del Enano': '/src/assets/images/edificio_taller_realista_1798410256279.jpg',
  Catedral: '/src/assets/images/edificio_catedral_realista_1798410257662.jpg',
  'Campo de entrenamiento': '/src/assets/images/edificio_campo_realista_1798410257930.jpg',
};

/**
 * Ilustración realista sin bordes para los edificios del pueblo.
 * Una máscara radial suave funde el fondo directamente sobre el campo de batalla.
 */
export const BuildingArt: React.FC<BuildingArtProps> = ({
  edificio,
  esSolar,
  activo,
  usado,
}) => {
  const estadoVisual = !activo
    ? 'opacity-40 grayscale brightness-75'
    : usado
      ? 'opacity-72 saturate-75'
      : 'opacity-100';

  const tonoHalo = esSolar
    ? 'drop-shadow-[0_4px_8px_rgba(0,0,0,0.75)] drop-shadow-[0_0_8px_rgba(255,190,82,0.32)]'
    : 'drop-shadow-[0_4px_8px_rgba(0,0,0,0.75)] drop-shadow-[0_0_8px_rgba(128,200,255,0.34)]';

  return (
    <div
      className={`relative w-full h-full flex items-center justify-center transition-all ${estadoVisual} ${tonoHalo}`}
    >
      <img
        src={IMAGENES_EDIFICIOS[edificio]}
        alt=""
        aria-hidden="true"
        referrerPolicy="no-referrer"
        className="w-full h-full object-contain eq-building-mask select-none pointer-events-none"
      />
    </div>
  );
};
