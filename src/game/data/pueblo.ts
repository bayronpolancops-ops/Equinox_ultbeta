import { AccionPueblo, NombreEdificio } from '../types';

/**
 * EQUINOX — Residentes fijos del pueblo.
 * En cada fase están disponibles 2 de los 3 edificios; el tercero se reabastece.
 * Cada edificio actúa una sola vez por fase y cuesta 2 horas.
 */
export const EDIFICIOS_PUEBLO: NombreEdificio[] = [
  'Taller del Enano',
  'Catedral',
  'Campo de entrenamiento',
];

export interface DefinicionAccionPueblo {
  accion: AccionPueblo;
  edificio: NombreEdificio;
  titulo: string;
  descripcion: string;
}

export const ACCIONES_PUEBLO: DefinicionAccionPueblo[] = [
  {
    accion: 'reparar',
    edificio: 'Taller del Enano',
    titulo: 'Reparar defensa o joya',
    descripcion: 'Repara una defensa inutilizada (mitad de PV) o recupera una joya/habilidad gastada.',
  },
  {
    accion: 'curar',
    edificio: 'Catedral',
    titulo: 'Curar por completo',
    descripcion: 'Restaura todos los PV de un soldado herido.',
  },
  {
    accion: 'revivir',
    edificio: 'Catedral',
    titulo: 'Revivir con media vida',
    descripcion: 'Trae de vuelta un soldado del descarte con la mitad de sus PV.',
  },
  {
    accion: 'trascender',
    edificio: 'Catedral',
    titulo: 'Hacer Trascender',
    descripcion: 'Permite que 1 soldado permanezca en la próxima fase con un escudo de 4.',
  },
  {
    accion: 'reclutar',
    edificio: 'Campo de entrenamiento',
    titulo: 'Reclutar soldado',
    descripcion: 'Busca y añade un soldado del mazo directamente a tu mano.',
  },
  {
    accion: 'entregar_torre',
    edificio: 'Campo de entrenamiento',
    titulo: 'Entregar Torre',
    descripcion: 'Añade una defensa menor Torre (2h, 3 PV) directamente a tu mano.',
  },
];

export const DESCRIPCION_EDIFICIO: Record<NombreEdificio, string> = {
  'Taller del Enano': 'Repara defensas inutilizadas (mitad de PV) o recupera joyas gastadas.',
  Catedral: 'Cura por completo, revive con media vida o hace Trascender a un soldado.',
  'Campo de entrenamiento': 'Recluta un soldado del mazo o entrega una defensa menor (Torre).',
};
