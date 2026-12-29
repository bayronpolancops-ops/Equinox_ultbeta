import { DefinicionCarta, IdCarta, Naturaleza, NombreLider, SignoEquinoccio, SignoPpt } from '../types';

/**
 * EQUINOX — Catálogo de cartas y recetas de mazo.
 *
 * Mazo por defecto por jugador = 30 cartas:
 * - Soldados (16): 6 Arqueros + 4 Guardianes + 4 Campeones (Orión) + 1 Enano + 1 Resucitadora
 * - Defensas (4): 2 Murallas + 2 Torres
 * - Especiales (10): 2 Arietes + 4 Hadas (según la naturaleza del líder) + 1 Trueque Astral + 1 Eclipse Mental + 1 Canto de Sopor + 1 Sello de Trascender
 *   Total = 16 + 4 + 10 = 30 cartas exactas.
 */
export const CARTAS: Record<IdCarta, DefinicionCarta> = {
  lancero: {
    id: 'lancero',
    nombre: 'Arquero',
    tipo: 'soldado',
    coste: 1,
    ataque: 2,
    pv: 3,
    descripcion: 'Arquero (a distancia, alcanza voladoras). Fusiona 2 arqueros (en campo o directo desde tu mano) para formar Arqueros gemelos permanentes: 6 de daño, 3 y 3 o Lluvia de flechas (2 de daño a todo un carril).',
    copiasEnMazo: 6,
  },
  guardian: {
    id: 'guardian',
    nombre: 'Guardián',
    tipo: 'soldado',
    coste: 2,
    ataque: 2,
    pv: 4,
    descripcion: 'Única unidad que puede cubrir a un aliado (puede entrar al campo cubriendo). Mientras cubre en su carril tiene 6 PV; si presta escudo al carril adyacente da 3 de absorción.',
    copiasEnMazo: 4,
  },
  campeon: {
    id: 'campeon',
    nombre: 'Orión',
    tipo: 'soldado',
    coste: 3,
    ataque: 3,
    pv: 6,
    descripcion: 'Campeón estelar (Orión, Altair, Sirio, Cástor...): hace 3 de daño. Habilidad (1h): invoca un hada de su naturaleza directo al campo.',
    copiasEnMazo: 4,
  },
  orin: {
    id: 'orin',
    nombre: 'Fronkr / Yekto',
    tipo: 'soldado',
    coste: 2,
    ataque: 1,
    pv: 4,
    descripcion: 'Enano guerrero (Fronkr solar / Yekto lunar). +3 daño a defensas. Martillo (1h): repara defensa o recupera joya; duerme.',
    copiasEnMazo: 1,
  },
  resucitadora: {
    id: 'resucitadora',
    nombre: 'Aurelia / Selena',
    tipo: 'soldado',
    coste: 3,
    ataque: 1,
    pv: 4,
    descripcion: 'Hada voladora (Aurelia solar / Selena lunar). Solo unidades a distancia la dañan. Habilidad (1h): duerme 1 enemigo (2R) o duerme 1 aliado (1R) para curarlo +3 PV.',
    copiasEnMazo: 1,
  },
  muralla: {
    id: 'muralla',
    nombre: 'Muralla',
    tipo: 'defensa',
    coste: 4,
    ataque: 0,
    pv: 6,
    descripcion: 'Defensa mayor. Mientras esté operativa, tus soldados reciben 1 daño menos y tu pueblo está protegido.',
    copiasEnMazo: 2,
  },
  torre: {
    id: 'torre',
    nombre: 'Torre',
    tipo: 'defensa',
    coste: 2,
    ataque: 0,
    pv: 3,
    descripcion: 'Defensa menor de despliegue rápido. Protege tu pueblo y reduce en 1 el daño recibido.',
    copiasEnMazo: 2,
  },
  ariete: {
    id: 'ariete',
    nombre: 'Kragor',
    tipo: 'especial',
    coste: 2,
    descripcion: 'Ariete Kragor: inflige 3 de daño a una defensa rival operativa sin destruirla, o la destruye definitivamente si ya está inutilizada (0 PV).',
    copiasEnMazo: 2,
  },
  intercambio: {
    id: 'intercambio',
    nombre: 'Trueque Astral',
    tipo: 'especial',
    coste: 1,
    descripcion: 'Devuelve una carta de tu mano al mazo y elige otra carta de tu mazo para llevarla a la mano.',
    copiasEnMazo: 1,
  },
  despojo: {
    id: 'despojo',
    nombre: 'Eclipse Mental',
    tipo: 'especial',
    coste: 2,
    descripcion: 'Descarta de la mano del rival su carta con mayor ataque (empate: mayor coste).',
    copiasEnMazo: 1,
  },
  sopor: {
    id: 'sopor',
    nombre: 'Canto de Sopor',
    tipo: 'especial',
    coste: 2,
    descripcion: 'Duerme a una unidad enemiga durante 2 rondas (no puede atacar ni usar habilidades).',
    copiasEnMazo: 1,
  },
  trascender_carta: {
    id: 'trascender_carta',
    nombre: 'Sello de Trascender',
    tipo: 'especial',
    coste: 2,
    descripcion: 'Marca a un soldado aliado para que trascienda al próximo cambio de fase con escudo celestial.',
    copiasEnMazo: 1,
  },
  helia: {
    id: 'helia',
    nombre: 'Mia',
    tipo: 'hada',
    raza: 'Día',
    coste: 1,
    ataque: 1,
    pv: 2,
    valorBendicion: 2,
    objetivosHada: 2,
    descripcion: 'Hada Solar voladora (Mia): solo unidades a distancia la dañan. Al entrar: 2 daño a 1 enemigo, 1+1 a 2 o solo colócala en su carril. En campo (1h): cura +2 PV a un aliado.',
    copiasEnMazo: 2,
  },
  brisol: {
    id: 'brisol',
    nombre: 'Lua',
    tipo: 'hada',
    raza: 'Día',
    coste: 1,
    ataque: 1,
    pv: 2,
    valorBendicion: 2,
    objetivosHada: 2,
    descripcion: 'Hada Solar voladora (Lua): solo unidades a distancia la dañan. Al entrar: 2 daño a 1 enemigo, 1+1 a 2 o solo colócala en su carril. En campo (1h): cura +2 PV a un aliado.',
    copiasEnMazo: 2,
  },
  nyra: {
    id: 'nyra',
    nombre: 'Midna',
    tipo: 'hada',
    raza: 'Noche',
    coste: 1,
    ataque: 1,
    pv: 2,
    valorBendicion: 2,
    objetivosHada: 2,
    descripcion: 'Hada Lunar voladora (Midna): solo unidades a distancia la dañan. Al entrar: 2 daño a 1 enemigo, 1+1 a 2 o solo colócala en su carril. En campo (1h): cura +2 PV a un aliado.',
    copiasEnMazo: 2,
  },
  lunet: {
    id: 'lunet',
    nombre: 'Nina',
    tipo: 'hada',
    raza: 'Noche',
    coste: 1,
    ataque: 1,
    pv: 2,
    valorBendicion: 2,
    objetivosHada: 2,
    descripcion: 'Hada Lunar voladora (Nina): solo unidades a distancia la dañan. Al entrar: 2 daño a 1 enemigo, 1+1 a 2 o solo colócala en su carril. En campo (1h): cura +2 PV a un aliado.',
    copiasEnMazo: 2,
  },
  aumento: {
    id: 'aumento',
    nombre: 'Aumento',
    tipo: 'tributo',
    coste: 0,
    descripcion: 'Gratis: suma +1 de ataque a un soldado (o +1 al líder en el cielo).',
    copiasEnMazo: 0,
  },
  proteccion: {
    id: 'proteccion',
    nombre: 'Protección',
    tipo: 'tributo',
    coste: 0,
    descripcion: 'Gratis: absorbe 1 de daño en una unidad o defensa (o en tu líder en el cielo).',
    copiasEnMazo: 0,
  },
};

/** Nombres propios únicos para cada copia en mesa de cartas no comunes. */
export const NOMBRES_PROPIOS_POOL: Partial<Record<IdCarta, { sol: string[]; luna: string[] }>> = {
  campeon: {
    sol: ['Orión', 'Altair', 'Sirio', 'Cástor', 'Vega', 'Rígel'],
    luna: ['Orión', 'Altair', 'Sirio', 'Cástor', 'Vega', 'Rígel'],
  },
  orin: {
    sol: ['Fronkr', 'Baldr', 'Durin'],
    luna: ['Yekto', 'Nyxor', 'Kaldor'],
  },
  resucitadora: {
    sol: ['Aurelia', 'Solaire', 'Hespera'],
    luna: ['Selena', 'Vespera', 'Lyra'],
  },
  ariete: {
    sol: ['Kragor', 'Bramador', 'Tundrak', 'Rompeastros'],
    luna: ['Kragor', 'Bramador', 'Tundrak', 'Rompeastros'],
  },
  helia: {
    sol: ['Mia', 'Lumina', 'Solis', 'Ámbar'],
    luna: ['Mia', 'Lumina', 'Solis', 'Ámbar'],
  },
  brisol: {
    sol: ['Lua', 'Celia', 'Aira', 'Fulgor'],
    luna: ['Lua', 'Celia', 'Aira', 'Fulgor'],
  },
  nyra: {
    sol: ['Midna', 'Umbra', 'Caelia', 'Selenia'],
    luna: ['Midna', 'Umbra', 'Caelia', 'Selenia'],
  },
  lunet: {
    sol: ['Nina', 'Astra', 'Noctis', 'Bruma'],
    luna: ['Nina', 'Astra', 'Noctis', 'Bruma'],
  },
};

/** Máximo de copias seleccionables en el constructor de mazo (pool > 30 cartas). */
export const MAX_COPIAS_EN_POOL: Partial<Record<IdCarta, number>> = {
  lancero: 10,
  guardian: 8,
  campeon: 6,
  orin: 3,
  resucitadora: 3,
  muralla: 3,
  torre: 3,
  ariete: 4,
  intercambio: 2,
  despojo: 2,
  sopor: 2,
  trascender_carta: 2,
  helia: 4,
  brisol: 4,
  nyra: 4,
  lunet: 4,
};

/** Naturaleza correspondiente a cada líder legendario. */
export const NATURALEZA_LIDER: Record<NombreLider, Naturaleza> = {
  Kopos: 'Día',
  Neevas: 'Noche',
};

/** Premio de cartas al ganar el Equinoccio según el líder. */
export const PREMIOS_EQUINOCCIO: Record<NombreLider, IdCarta[]> = {
  Kopos: ['aumento', 'aumento', 'aumento'],
  Neevas: ['aumento', 'aumento', 'proteccion'],
};

/** Reglas del desafío piedra-papel-tijera del Equinoccio. */
export const SIGNOS_EQUINOCCIO: SignoEquinoccio[] = ['Sol', 'Luna', 'Estrella'];

export const SIGNO_VENCE_A: Record<SignoEquinoccio, SignoEquinoccio> = {
  Sol: 'Estrella',
  Estrella: 'Luna',
  Luna: 'Sol',
};

/** Piedra, Papel o Tijera en la Batalla Astral entre jefes. */
export const SIGNOS_PPT: SignoPpt[] = ['Piedra', 'Papel', 'Tijera'];

export const PPT_VENCE_A: Record<SignoPpt, SignoPpt> = {
  Piedra: 'Tijera',
  Papel: 'Piedra',
  Tijera: 'Papel',
};

export const LISTA_CARTAS_MAZO: IdCarta[] = Object.values(CARTAS)
  .filter((c) => c.copiasEnMazo > 0)
  .map((c) => c.id);

/** Devuelve los IDs elegibles en el constructor de mazo para una naturaleza dada. */
export function cartasElegiblesParaMazo(naturaleza: Naturaleza): IdCarta[] {
  return LISTA_CARTAS_MAZO.filter((id) => {
    const raza = CARTAS[id].raza;
    return !raza || raza === naturaleza;
  });
}

/** Construye un conteo de mazo por defecto (30 cartas exactas). */
export function recetaMazoPorDefecto(naturaleza: Naturaleza): Record<IdCarta, number> {
  const rec = {} as Record<IdCarta, number>;
  for (const id of Object.keys(CARTAS) as IdCarta[]) {
    const c = CARTAS[id];
    if (c.copiasEnMazo <= 0 || (c.raza && c.raza !== naturaleza)) {
      rec[id] = 0;
    } else {
      rec[id] = c.copiasEnMazo;
    }
  }
  return rec;
}

/** Convierte un mapa de cantidades en la lista plana de IDs del mazo. */
export function expandirRecetaMazo(receta: Partial<Record<IdCarta, number>>): IdCarta[] {
  const out: IdCarta[] = [];
  for (const id of LISTA_CARTAS_MAZO) {
    const cant = receta[id] ?? 0;
    for (let i = 0; i < cant; i++) out.push(id);
  }
  return out;
}

/**
 * Devuelve el nombre visible de una carta según la naturaleza de su líder.
 * Las cartas no comunes tienen nombres propios únicos.
 */
export function nombreCarta(id: IdCarta, naturaleza?: Naturaleza): string {
  if (id === 'orin') {
    if (naturaleza === 'Día') return 'Fronkr';
    if (naturaleza === 'Noche') return 'Yekto';
    return 'Fronkr / Yekto';
  }
  if (id === 'resucitadora') {
    if (naturaleza === 'Día') return 'Aurelia';
    if (naturaleza === 'Noche') return 'Selena';
    return 'Aurelia / Selena';
  }
  return CARTAS[id].nombre;
}

/** Devuelve un nombre propio libre para una instancia de carta no común. */
export function asignarNombrePropio(
  id: IdCarta,
  naturaleza: Naturaleza,
  usados: Set<string>
): string | undefined {
  const entry = NOMBRES_PROPIOS_POOL[id];
  if (!entry) return undefined;
  const lista = naturaleza === 'Día' ? entry.sol : entry.luna;
  const libre = lista.find((n) => !usados.has(n));
  return libre ?? `${lista[0]} ${usados.size + 1}`;
}

/** Indica si una carta actúa como unidad combatiente en la fila de soldados (incluye hadas). */
export function esUnidadSoldado(id: IdCarta): boolean {
  const t = CARTAS[id].tipo;
  return t === 'soldado' || t === 'hada';
}
