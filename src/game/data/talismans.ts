import { DefinicionTalisman, NombreTalisman } from '../types';

/**
 * EQUINOX — Talismanes de prueba (4 de los 12 previstos).
 *
 * Cada talismán se usa una sola vez por partida.
 * - Pasivo: activo mientras sea tu talismán de la fase.
 * - Tributo por turno: carta gratuita entregada al inicio de cada ronda.
 * - Joya Solar (Día) / Lunar (Noche): habilidad de 1 solo uso (cuesta 1 hora).
 */
export const TALISMANES: Record<NombreTalisman, DefinicionTalisman> = {
  Aries: {
    nombre: 'Aries',
    simbolo: '♈',
    tributoPorTurno: 'aumento',
    pasivoDescripcion: 'Tu primer ataque de cada ronda suma +1 de daño.',
    solarDescripcion: 'Un soldado que ya atacó puede atacar otra vez.',
    lunarDescripcion: 'Inflige 2 de daño a un soldado rival.',
  },
  Tauro: {
    nombre: 'Tauro',
    simbolo: '♉',
    tributoPorTurno: 'proteccion',
    pasivoDescripcion: 'Tus defensas tienen +2 PV máximos.',
    solarDescripcion: 'Repara una defensa por completo.',
    lunarDescripcion: 'Una defensa no recibe daño hasta la próxima ronda.',
  },
  Cáncer: {
    nombre: 'Cáncer',
    simbolo: '♋',
    tributoPorTurno: 'proteccion',
    pasivoDescripcion: 'Cura 1 PV a tu soldado más herido al inicio de cada ronda.',
    solarDescripcion: 'Cura 4 PV a un soldado aliado.',
    lunarDescripcion: 'Revive un soldado del descarte con la mitad de sus PV.',
  },
  Leo: {
    nombre: 'Leo',
    simbolo: '♌',
    tributoPorTurno: 'aumento',
    pasivoDescripcion: 'Tus soldados tienen +1 PV máximo.',
    solarDescripcion: 'Todos tus soldados suman +1 de ataque esta ronda.',
    lunarDescripcion: 'Duerme a un soldado rival (pierde su siguiente acción).',
  },
};

export const NOMBRES_TALISMANES: NombreTalisman[] = ['Aries', 'Tauro', 'Cáncer', 'Leo'];
