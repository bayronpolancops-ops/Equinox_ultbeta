import React, { useId } from 'react';
import { IdCarta, Naturaleza } from '../game/types';

interface CardArtProps {
  id: IdCarta;
  naturalezaLider?: Naturaleza;
  className?: string;
}

const PIXEL_SPRITES: Partial<Record<IdCarta, string>> = {
  lancero: '/src/assets/images/pixel_sprite_arquero_1798410259315.jpg',
  guardian: '/src/assets/images/pixel_sprite_guardian_1798404764534.jpg',
  campeon: '/src/assets/images/pixel_sprite_campeon_1798404766435.jpg',
  orin: '/src/assets/images/pixel_sprite_orin_1798404765556.jpg',
  resucitadora: '/src/assets/images/pixel_sprite_resucitadora_1798406942108.jpg',
  muralla: '/src/assets/images/pixel_sprite_muralla_1798406947008.jpg',
  torre: '/src/assets/images/pixel_sprite_torre_1798406947273.jpg',
  ariete: '/src/assets/images/pixel_sprite_ariete_1798406945623.jpg',
  helia: '/src/assets/images/pixel_sprite_hada_1798406947947.jpg',
  brisol: '/src/assets/images/pixel_sprite_hada_1798406947947.jpg',
  nyra: '/src/assets/images/pixel_sprite_hada_1798406947947.jpg',
  lunet: '/src/assets/images/pixel_sprite_hada_1798406947947.jpg',
};

const SPRITE_FILTERS: Partial<Record<IdCarta, { imgClass: string; overlayClass?: string }>> = {
  torre: {
    imgClass: 'scale-[1.24] object-center',
  },
  helia: {
    imgClass: 'hue-rotate-[-165deg] saturate-[1.35] brightness-[1.1]',
    overlayClass: 'bg-gradient-to-t from-[#ff7a18]/30 via-transparent to-[#ffe87a]/22',
  },
  brisol: {
    imgClass: 'hue-rotate-[-140deg] saturate-[1.25] brightness-[1.15]',
    overlayClass: 'bg-gradient-to-t from-[#f2a900]/28 via-transparent to-[#fff4b8]/25',
  },
  nyra: {
    imgClass: 'hue-rotate-[28deg] saturate-[1.15] brightness-[1.08]',
    overlayClass: 'bg-gradient-to-t from-[#6b5ce7]/30 via-transparent to-[#e0e3ff]/20',
  },
  lunet: {
    imgClass: 'hue-rotate-[-22deg] saturate-[1.2] brightness-[1.12]',
    overlayClass: 'bg-gradient-to-t from-[#38a3d1]/26 via-transparent to-[#c9f4ff]/24',
  },
};

interface PaletaCarta {
  bg1: string;
  bg2: string;
  glow: string;
  ring: string;
  star: string;
}

const PALETAS: Record<IdCarta, PaletaCarta> = {
  lancero: {
    bg1: '#3a2b69',
    bg2: '#141736',
    glow: '#ffba66',
    ring: '#ffd88a',
    star: '#fff1c9',
  },
  guardian: {
    bg1: '#1d5673',
    bg2: '#0b1e33',
    glow: '#7be0ff',
    ring: '#b2ecff',
    star: '#e5f8ff',
  },
  campeon: {
    bg1: '#692a54',
    bg2: '#1f0d2b',
    glow: '#ffcf5c',
    ring: '#ffe599',
    star: '#fff5d1',
  },
  orin: {
    bg1: '#4c2c6b',
    bg2: '#171029',
    glow: '#d4a6ff',
    ring: '#ebd4ff',
    star: '#f6ebff',
  },
  resucitadora: {
    bg1: '#165257',
    bg2: '#081f29',
    glow: '#6ff0c8',
    ring: '#a8f7de',
    star: '#e2fff5',
  },
  muralla: {
    bg1: '#2f3d70',
    bg2: '#11162e',
    glow: '#a1b4ff',
    ring: '#cad5ff',
    star: '#edf0ff',
  },
  torre: {
    bg1: '#354f7a',
    bg2: '#121f38',
    glow: '#ffd285',
    ring: '#c9e0ff',
    star: '#fff0cc',
  },
  ariete: {
    bg1: '#4d234a',
    bg2: '#180d26',
    glow: '#ff8a4c',
    ring: '#7ce3ff',
    star: '#ffe6b8',
  },
  intercambio: {
    bg1: '#234a6e',
    bg2: '#0c1830',
    glow: '#7de8ff',
    ring: '#c4f5ff',
    star: '#eefcff',
  },
  despojo: {
    bg1: '#4a1b3d',
    bg2: '#14081a',
    glow: '#f472b6',
    ring: '#c084fc',
    star: '#fde4f5',
  },
  sopor: {
    bg1: '#2b2466',
    bg2: '#0d0c28',
    glow: '#a5b4fc',
    ring: '#c4b5fd',
    star: '#eef2ff',
  },
  trascender_carta: {
    bg1: '#5c4112',
    bg2: '#1c1205',
    glow: '#ffe07d',
    ring: '#fff2b8',
    star: '#fffbe6',
  },
  helia: {
    bg1: '#994316',
    bg2: '#2e1005',
    glow: '#ffe073',
    ring: '#ffb84d',
    star: '#fff4c2',
  },
  brisol: {
    bg1: '#8c6111',
    bg2: '#291a04',
    glow: '#fff2a3',
    ring: '#ffd65c',
    star: '#fff9d9',
  },
  nyra: {
    bg1: '#2b2d80',
    bg2: '#0c0d30',
    glow: '#b0b8ff',
    ring: '#d2d6ff',
    star: '#f0f2ff',
  },
  lunet: {
    bg1: '#165278',
    bg2: '#071b2e',
    glow: '#9ce6ff',
    ring: '#c9f2ff',
    star: '#ebfaff',
  },
  aumento: {
    bg1: '#852236',
    bg2: '#2b0912',
    glow: '#ffb847',
    ring: '#ff7d3b',
    star: '#fff0c2',
  },
  proteccion: {
    bg1: '#145278',
    bg2: '#071d30',
    glow: '#7de0ff',
    ring: '#c2f0ff',
    star: '#edfaff',
  },
};

function obtenerPaleta(id: IdCarta, naturalezaLider?: Naturaleza): PaletaCarta {
  if (id === 'orin') {
    return naturalezaLider === 'Día'
      ? {
          bg1: '#7d3f0d',
          bg2: '#261104',
          glow: '#ffc459',
          ring: '#ffe099',
          star: '#fff3cf',
        }
      : {
          bg1: '#203f78',
          bg2: '#0a1633',
          glow: '#8fc8ff',
          ring: '#c4e2ff',
          star: '#ebf5ff',
        };
  }
  return PALETAS[id];
}

function renderFigura(id: IdCarta, uid: string, naturalezaLider?: Naturaleza): React.ReactNode {
  switch (id) {
    case 'lancero':
      return (
        <g>
          {/* Capa dinámica al viento */}
          <path d="M12 58c3-18 11-23 20-23s17 5 20 23z" fill={`url(#${uid}-cloak)`} />
          <path d="M15 41c-7 2-11 7-12 13 6-2 11-2 15-1z" fill="#b84c2c" opacity="0.9" />
          {/* Hombreras solares */}
          <path d="M17 40l6-4 5 7-7 4zM47 40l-6-4-5 7 7 4z" fill="#e6a847" stroke="#4f290a" strokeWidth="1" />
          {/* Yelmo con alas doradas */}
          <path d="M21 24C6 20 8 6 20 8c-7 3-6 10 4 10M43 24c15-4 13-18 1-16 7 3 6 10-4 10" fill="#ffd97a" stroke="#75410e" strokeWidth="0.9" />
          <circle cx="32" cy="28" r="11.5" fill="#ffd1a6" stroke="#85451d" strokeWidth="1" />
          <path d="M20.5 26C21 15 43 15 43.5 26c-4-3-7-4-11.5-4s-7.5 1-11.5 4z" fill="#d4883b" stroke="#fff0b8" strokeWidth="0.8" />
          <circle cx="27.5" cy="28" r="2.1" fill="#171433" />
          <circle cx="36.5" cy="28" r="2.1" fill="#171433" />
          <circle cx="28.1" cy="27.3" r="0.7" fill="#fff" />
          <circle cx="37.1" cy="27.3" r="0.7" fill="#fff" />
          <path d="M28.5 34.5q3.5 2.4 7 0" stroke="#7a3b18" strokeWidth="1.6" fill="none" strokeLinecap="round" />
          {/* Lanza de luz estelar */}
          <path d="M51 12L46 58" stroke="#f5e6c4" strokeWidth="2.8" strokeLinecap="round" />
          <path d="M51 12L46 58" stroke="#8a5624" strokeWidth="0.9" strokeLinecap="round" opacity="0.55" />
          <path d="M51.5 3l5.5 12-5.5 3-4.5-3.5z" fill="#fff7cc" stroke="#d99a26" strokeWidth="1" />
          <circle cx="51.5" cy="11" r="1.8" fill="#ffffff" />
        </g>
      );
    case 'guardian':
      return (
        <g>
          {/* Silueta acorazada */}
          <path d="M10 60c2-20 10-28 22-28s20 8 22 28z" fill="#1f4f6b" stroke="#6cc2e0" strokeWidth="1" />
          <path d="M22 18c2-8 18-8 20 0l-2 9H24z" fill="#467a99" stroke="#bceeff" strokeWidth="1.1" />
          {/* Escudo torre rúnico */}
          <path
            d="M32 16L15 24v16c0 13 17 20 17 20s17-7 17-20V24z"
            fill={`url(#${uid}-shield)`}
            stroke="#c9f3ff"
            strokeWidth="2"
          />
          <path d="M32 20L19 26v13c0 9 13 15 13 15s13-6 13-15V26z" fill="none" stroke="#18435e" strokeWidth="1.3" opacity="0.7" />
          <path d="M32 20v34M19 34h26" stroke="#e5f8ff" strokeWidth="2" strokeLinecap="round" />
          {/* Gema central dorada */}
          <path d="M32 28l6 6-6 6-6-6z" fill="#ffd97a" stroke="#fff9db" strokeWidth="1" />
          <circle cx="32" cy="34" r="2.2" fill="#ffffff" />
        </g>
      );
    case 'campeon':
      return (
        <g>
          {/* Resplandor solar de fondo */}
          <path
            d="M32 4l6 12 13-3-3 13 11 6-10 8 4 13-13-1-8 10-8-10-13 1 4-13-10-8 11-6-3-13 13 3z"
            fill={`url(#${uid}-gold)`}
            stroke="#fff0b8"
            strokeWidth="1.4"
          />
          {/* Corona real de astrólogo */}
          <path d="M21 24l3-9 5 5 3-7 3 7 5-5 3 9z" fill="#ffe17a" stroke="#7d4a08" strokeWidth="1" />
          {/* Manto y armadura */}
          <path d="M15 60c2-16 8-22 17-22s15 6 17 22z" fill="#5e1d4a" stroke="#ffd87a" strokeWidth="1.2" />
          {/* Rostro y visera */}
          <circle cx="32" cy="32" r="11" fill="#f7d58b" stroke="#7d450d" strokeWidth="1.1" />
          <path d="M32 16l3.5 14-3.5 5-3.5-5z" fill="#fff9db" stroke="#c9851e" strokeWidth="0.9" />
          <circle cx="28" cy="31" r="2" fill="#2d1433" />
          <circle cx="36" cy="31" r="2" fill="#2d1433" />
          <path d="M27.5 37.5q4.5 2.5 9 0" stroke="#5e2a14" strokeWidth="1.8" fill="none" strokeLinecap="round" />
          {/* Espada vertical radiante */}
          <path d="M51 10v34M46 37h10" stroke="#fff4c9" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M51 5l3 8h-6z" fill="#ffffff" />
        </g>
      );
    case 'orin': {
      const esSolar = naturalezaLider === 'Día';
      const capa = esSolar ? '#b85b14' : '#2e62a6';
      const yelmo = esSolar ? '#6e340b' : '#1d3266';
      const bordeYelmo = esSolar ? '#ffd470' : '#a8d6ff';
      const martillo = esSolar ? '#ffd36b' : '#b8e0ff';
      const mango = esSolar ? '#d9a452' : '#96a8c4';
      const runa = esSolar ? '#ff6a1a' : '#57beff';
      return (
        <g>
          {/* Hombros anchos enanos */}
          <path d="M10 60c0-16 9-23 20-23s20 7 20 23z" fill={capa} stroke={bordeYelmo} strokeWidth="1.2" />
          <circle cx="28" cy="28" r="11.5" fill="#e0cab8" stroke="#6b4428" strokeWidth="1" />
          {/* Barba trenzada majestuosa */}
          <path d="M17 31q2 24 11 25t11-25q-5 7-11 7t-11-7z" fill="#f2e9e0" stroke="#8c7a6b" strokeWidth="0.9" />
          <path d="M24 41l4 13M32 41l-4 13" stroke="#b5a395" strokeWidth="1.2" opacity="0.7" />
          <rect x="24" y="47" width="8" height="3" rx="1" fill={bordeYelmo} />
          {/* Yelmo con cuernos cortos y cresta rúnica */}
          <path d="M16 23C17 9 39 9 40 23z" fill={yelmo} stroke={bordeYelmo} strokeWidth="1.3" />
          <path d="M17 20L10 15M39 20l7-5" stroke={bordeYelmo} strokeWidth="2.4" strokeLinecap="round" />
          <path d="M28 11v12" stroke={runa} strokeWidth="2" strokeLinecap="round" />
          <circle cx="24" cy="27" r="2" fill="#1b1433" />
          <circle cx="32" cy="27" r="2" fill="#1b1433" />
          {/* Martillo rúnico de batalla */}
          <path d="M51 58V24" stroke={mango} strokeWidth="4" strokeLinecap="round" />
          <rect x="42" y="13" width="18" height="13" rx="2.5" fill={martillo} stroke="#1a1208" strokeWidth="1.6" />
          <path d="M46 19.5h10M51 15.5v8" stroke={runa} strokeWidth="1.8" strokeLinecap="round" />
        </g>
      );
    }
    case 'resucitadora':
      return (
        <g>
          {/* Alas etéreas esmeralda */}
          <path
            d="M32 34C8 6 2 22 9 37c4 10 14 7 23 2zM32 34c24-28 30-12 23 3-4 10-14 7-23 2z"
            fill={`url(#${uid}-wing)`}
            stroke="#c7ffec"
            strokeWidth="1.2"
          />
          {/* Túnica astral */}
          <path d="M20 60c1-18 5-27 12-27s11 9 12 27z" fill="#6f4eb8" stroke="#c8b0ff" strokeWidth="1.1" />
          <path d="M28 37l4 23 4-23" fill="#9df7d8" opacity="0.5" />
          <circle cx="32" cy="26" r="10.5" fill="#f0e8ff" stroke="#8563c9" strokeWidth="1" />
          <circle cx="28.5" cy="25.5" r="1.9" fill="#171433" />
          <circle cx="35.5" cy="25.5" r="1.9" fill="#171433" />
          <path d="M29 30.5q3 1.8 6 0" stroke="#5b3e96" strokeWidth="1.4" fill="none" strokeLinecap="round" />
          {/* Halo de estrella resurrección */}
          <path d="M32 3l2.6 5.4L40 11l-5.4 2.6L32 19l-2.6-5.4L24 11l5.4-2.6z" fill="#fff6b8" stroke="#e0a826" strokeWidth="0.8" />
        </g>
      );
    case 'muralla':
      return (
        <g>
          {/* Muralla cristalina escalonada */}
          <path
            d="M4 58l5-28 9 5 5-27 11 17 7-21 9 29 8-5 2 30z"
            fill={`url(#${uid}-crystal)`}
            stroke="#e0e7ff"
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
          <path d="M23 8l2 50M41 4l-4 54M12 31l9 27M50 33l-6 25" stroke="#c9d5ff" strokeWidth="1.3" opacity="0.72" />
          <path d="M18 35l5-27 11 17z" fill="#a8b8ff" opacity="0.32" />
          <path d="M41 4l9 29-13 25z" fill="#ffffff" opacity="0.22" />
        </g>
      );
    case 'torre':
      return (
        <g>
          {/* Base de piedra */}
          <path d="M17 58l4-31h22l4 31z" fill={`url(#${uid}-stone)`} stroke="#dbe9ff" strokeWidth="1.6" />
          <path d="M20 44h24M21 35h22" stroke="#182442" strokeWidth="1.1" opacity="0.55" />
          {/* Almenas fortificadas */}
          <path d="M15 27h34v-9h-6v4h-6v-4h-10v4h-6v-4h-6z" fill="#89a8d9" stroke="#eef5ff" strokeWidth="1.5" strokeLinejoin="round" />
          {/* Portón y farol */}
          <path d="M26 58V44a6 6 0 0 1 12 0v14z" fill="#172038" stroke="#9ab8e8" strokeWidth="1" />
          <rect x="28.5" y="30" width="7" height="8" rx="3.5" fill="#ffd98a" stroke="#fff5d1" strokeWidth="1" />
          {/* Estandarte solar */}
          <path d="M32 6v12" stroke="#ffe59e" strokeWidth="2" strokeLinecap="round" />
          <path d="M32 6l12 4-12 4z" fill="#ff9e4a" stroke="#ffe59e" strokeWidth="1" />
        </g>
      );
    case 'ariete':
      return (
        <g>
          {/* Estelas de impacto cósmico */}
          <path
            d="M3 20c15 1 23 6 30 12M3 34c13-1 19 1 27 3M5 47c12-2 19-5 25-9"
            stroke="#7fe4ff"
            strokeWidth="3.2"
            strokeLinecap="round"
            fill="none"
          />
          <path d="M4 26c11 1 17 4 23 7" stroke="#ffffff" strokeWidth="1.4" strokeLinecap="round" opacity="0.85" />
          {/* Cabeza de ariete forjada */}
          <circle cx="42" cy="34" r="14.5" fill={`url(#${uid}-ram)`} stroke="#ffe099" strokeWidth="1.8" />
          <path
            d="M36 22c-12-12 2-19 9-10M49 23c13-6 13 12 3 13"
            stroke="#ffd36b"
            strokeWidth="3"
            fill="none"
            strokeLinecap="round"
          />
          <circle cx="38.5" cy="33" r="2.2" fill="#1c1124" />
          <circle cx="46.5" cy="33" r="2.2" fill="#1c1124" />
          <path d="M40 39h5" stroke="#fff0b8" strokeWidth="1.6" strokeLinecap="round" />
        </g>
      );
    case 'intercambio':
      return (
        <g>
          {/* Dos cartas astrales cruzándose en órbita */}
          <rect x="12" y="16" width="20" height="28" rx="3" transform="rotate(-12 22 30)" fill="#1d3557" stroke="#7de8ff" strokeWidth="1.8" />
          <circle cx="20" cy="29" r="4" fill="#ffd97a" />
          <rect x="32" y="18" width="20" height="28" rx="3" transform="rotate(12 42 32)" fill="#2b2d6e" stroke="#ffe599" strokeWidth="1.8" />
          <path d="M42 26l2.5 5 5 2.5-5 2.5-2.5 5-2.5-5-5-2.5 5-2.5z" fill="#7de8ff" />
          {/* Flechas circulares de trueque */}
          <path d="M18 14C28 4 42 6 48 15" fill="none" stroke="#c4f5ff" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M49 10l-1 6-6-1" fill="none" stroke="#c4f5ff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M46 50C36 60 22 58 16 49" fill="none" stroke="#ffe599" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M15 54l1-6 6 1" fill="none" stroke="#ffe599" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      );
    case 'despojo':
      return (
        <g>
          {/* Eclipse mental con grietas violetas */}
          <circle cx="32" cy="30" r="16" fill="#0d0514" stroke="#f472b6" strokeWidth="2" />
          <path d="M22 14a16 16 0 1 1 24 26A14 14 0 0 0 22 14z" fill="#c084fc" opacity="0.65" />
          {/* Carta fracturándose y cayendo */}
          <path d="M23 18l9 2-3 14-10-4z" fill="#fde4f5" stroke="#be185d" strokeWidth="1.3" />
          <path d="M35 24l11 3-3 17-10-3z" fill="#f9a8d4" stroke="#9d174d" strokeWidth="1.3" />
          <path d="M32 10l-2 16 6 4-4 22" fill="none" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M11 45l6-5M49 48l-5-7M14 22l-5-3" stroke="#f472b6" strokeWidth="1.8" strokeLinecap="round" />
        </g>
      );
    case 'sopor':
      return (
        <g>
          {/* Creciente de sueño con niebla índigo */}
          <path d="M39 11a18 18 0 1 0 12 29A14.5 14.5 0 0 1 39 11z" fill="#c4b5fd" stroke="#eef2ff" strokeWidth="1.4" />
          {/* Nube estelar */}
          <ellipse cx="30" cy="48" rx="18" ry="7" fill="#4338ca" opacity="0.6" />
          <ellipse cx="34" cy="45" rx="14" ry="5" fill="#818cf8" opacity="0.5" />
          {/* Zzz ascendentes */}
          <text x="34" y="29" fill="#fef08a" fontSize="14" fontWeight="900" fontFamily="serif">Z</text>
          <text x="44" y="20" fill="#e0e7ff" fontSize="11" fontWeight="900" fontFamily="serif">z</text>
          <text x="51" y="13" fill="#c7d2fe" fontSize="8" fontWeight="900" fontFamily="serif">z</text>
          <circle cx="15" cy="18" r="1.8" fill="#fef08a" />
          <circle cx="22" cy="11" r="1.3" fill="#eef2ff" />
        </g>
      );
    case 'trascender_carta':
      return (
        <g>
          {/* Halo doble de ascensión */}
          <circle cx="32" cy="30" r="22" fill="none" stroke="#ffe07d" strokeWidth="1.5" strokeDasharray="3 2" />
          <circle cx="32" cy="30" r="15" fill="#fff2b8" fillOpacity="0.22" stroke="#fff7d6" strokeWidth="1.6" />
          {/* Alas de luz */}
          <path d="M32 34C14 26 8 18 12 12c6 6 12 10 20 14M32 34c18-8 24-16 20-22-6 6-12 10-20 14" fill="#ffe07d" stroke="#fffbeb" strokeWidth="1.2" />
          {/* Sello/Estrella de ocho puntas central */}
          <path d="M32 6l4 15 15 4-15 4-4 15-4-15-15-4 15-4z" fill="#fff9db" stroke="#d97706" strokeWidth="1.3" />
          <path d="M24 52l8-9 8 9" fill="none" stroke="#fde68a" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      );
    case 'helia':
      // Mia — hada solar de ataque (+2 a 1)
      return (
        <g>
          <path d="M32 34C10 8 2 22 10 38c6 9 14 6 22 1zM32 34c22-26 30-12 22 4-6 9-14 6-22 1z" fill={`url(#${uid}-wing)`} stroke="#fff3ba" strokeWidth="1.2" />
          <path d="M23 60c0-15 4-24 9-24s9 9 9 24z" fill="#ff6a29" stroke="#ffe180" strokeWidth="1" />
          <circle cx="32" cy="28" r="10.5" fill="#ffe6cc" stroke="#b35617" strokeWidth="0.9" />
          <path d="M22 25c2-8 18-8 20 0-4-3-6-4-10-4s-6 1-10 4z" fill="#ffbe3b" />
          <circle cx="28.5" cy="28" r="1.9" fill="#2b1708" />
          <circle cx="35.5" cy="28" r="1.9" fill="#2b1708" />
          <circle cx="32" cy="10" r="5" fill="#ffe878" stroke="#fff9d6" strokeWidth="1" />
          <path d="M32 2v3M24 10h3M37 10h3" stroke="#fff6b8" strokeWidth="1.6" strokeLinecap="round" />
        </g>
      );
    case 'brisol':
      // Lua — hada solar de ataque (+1 a 2)
      return (
        <g>
          <path d="M32 34C10 8 2 22 10 38c6 9 14 6 22 1zM32 34c22-26 30-12 22 4-6 9-14 6-22 1z" fill={`url(#${uid}-wing)`} stroke="#fff8c9" strokeWidth="1.2" />
          <path d="M23 60c0-15 4-24 9-24s9 9 9 24z" fill="#d98b14" stroke="#fff0b5" strokeWidth="1" />
          <circle cx="32" cy="28" r="10.5" fill="#ffebd6" stroke="#9e630d" strokeWidth="0.9" />
          <path d="M22 25c2-8 18-8 20 0-4-3-6-4-10-4s-6 1-10 4z" fill="#ffe066" />
          <circle cx="28.5" cy="28" r="1.9" fill="#2b1708" />
          <circle cx="35.5" cy="28" r="1.9" fill="#2b1708" />
          <path d="M32 3l2.4 5L39.5 10l-5.1 2.4L32 17.5l-2.4-5.1L24.5 10l5.1-2z" fill="#fff7bf" stroke="#ffd24d" strokeWidth="0.8" />
        </g>
      );
    case 'nyra':
      // Midna — hada lunar de protección (+2 a 1)
      return (
        <g>
          <path d="M32 34C10 8 2 22 10 38c6 9 14 6 22 1zM32 34c22-26 30-12 22 4-6 9-14 6-22 1z" fill={`url(#${uid}-wing)`} stroke="#e0e3ff" strokeWidth="1.2" />
          <path d="M23 60c0-15 4-24 9-24s9 9 9 24z" fill="#5e43b5" stroke="#c7c9ff" strokeWidth="1" />
          <circle cx="32" cy="28" r="10.5" fill="#eae6ff" stroke="#483685" strokeWidth="0.9" />
          <path d="M22 25c2-8 18-8 20 0-4-3-6-4-10-4s-6 1-10 4z" fill="#9da4ff" />
          <circle cx="28.5" cy="28" r="1.9" fill="#171433" />
          <circle cx="35.5" cy="28" r="1.9" fill="#171433" />
          <path d="M36 3a8 8 0 1 0 5.5 12.8A6.5 6.5 0 0 1 36 3z" fill="#f5f7ff" />
        </g>
      );
    case 'lunet':
      // Nina — hada lunar de protección (+1 a 2)
      return (
        <g>
          <path d="M32 34C10 8 2 22 10 38c6 9 14 6 22 1zM32 34c22-26 30-12 22 4-6 9-14 6-22 1z" fill={`url(#${uid}-wing)`} stroke="#d9f6ff" strokeWidth="1.2" />
          <path d="M23 60c0-15 4-24 9-24s9 9 9 24z" fill="#2373a8" stroke="#b5eeff" strokeWidth="1" />
          <circle cx="32" cy="28" r="10.5" fill="#e6f7ff" stroke="#1b547a" strokeWidth="0.9" />
          <path d="M22 25c2-8 18-8 20 0-4-3-6-4-10-4s-6 1-10 4z" fill="#82dcff" />
          <circle cx="28.5" cy="28" r="1.9" fill="#10253b" />
          <circle cx="35.5" cy="28" r="1.9" fill="#10253b" />
          <path d="M36 3a8 8 0 1 0 5.5 12.8A6.5 6.5 0 0 1 36 3z" fill="#eefbff" />
        </g>
      );
    case 'aumento':
      return (
        <g>
          <circle cx="32" cy="32" r="24" fill="#ffb847" fillOpacity="0.22" stroke="#ffe599" strokeWidth="1.2" strokeDasharray="3 2" />
          <path d="M10 56c6-22 15-31 26-38l14 14c-11 13-22 21-40 24z" fill="#ff732e" stroke="#ffe8a6" strokeWidth="1.4" />
          <path d="M14 53c5-14 12-22 21-28l8 8c-7 9-16 16-29 20z" fill="#ffd24d" />
          <circle cx="40" cy="22" r="14" fill="#ffe270" stroke="#fff9d6" strokeWidth="1.6" />
          <path d="M40 10l3.2 7.2 7.2 3.2-7.2 3.2L40 31l-3.2-7.4-7.2-3.2 7.2-3.2z" fill="#ffffff" />
          <circle cx="19" cy="18" r="1.8" fill="#fff8d6" />
          <circle cx="52" cy="44" r="1.6" fill="#ffd970" />
        </g>
      );
    case 'proteccion':
      return (
        <g>
          <circle cx="32" cy="32" r="24" fill="#63d8ff" fillOpacity="0.28" stroke="#c9f4ff" strokeWidth="1.8" />
          <path
            d="M32 10l17 7.5v15.5c0 10.5-17 20-17 20S15 43.5 15 33V17.5z"
            fill={`url(#${uid}-shield)`}
            stroke="#f0fbff"
            strokeWidth="2"
          />
          <path d="M32 18v26M21 30h22" stroke="#d9f7ff" strokeWidth="2.4" strokeLinecap="round" opacity="0.9" />
          <circle cx="32" cy="30" r="3.4" fill="#ffffff" />
          <circle cx="13" cy="15" r="1.6" fill="#e6f9ff" />
          <circle cx="51" cy="17" r="1.8" fill="#ffffff" />
        </g>
      );
  }
}

export const CardArt: React.FC<CardArtProps> = ({ id, naturalezaLider, className = '' }) => {
  const uid = useId().replace(/:/g, '');
  const p = obtenerPaleta(id, naturalezaLider);
  const esHadaSolar = id === 'helia' || id === 'brisol';
  const esHadaLunar = id === 'nyra' || id === 'lunet';
  const spriteUrl = PIXEL_SPRITES[id];

  if (spriteUrl) {
    const esYekto = id === 'orin' && naturalezaLider === 'Noche';
    const fx = SPRITE_FILTERS[id];
    const objPos = id === 'torre' ? 'object-center' : 'object-top';
    const filterClass = esYekto
      ? 'brightness-[1.04] hue-rotate-[190deg] saturate-[1.12]'
      : fx?.imgClass ?? 'brightness-[1.05]';
    return (
      <div
        className={`relative w-full h-full overflow-hidden ${className}`}
        style={{ background: `radial-gradient(circle at 50% 34%, ${p.bg1}, ${p.bg2})` }}
      >
        <img
          src={spriteUrl}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          className={`w-full h-full object-cover ${objPos} eq-pixelated ${filterClass}`}
        />
        {esYekto && (
          <div
            className="absolute inset-0 pointer-events-none bg-gradient-to-t from-[#0b1f48]/40 via-transparent to-[#94d4ff]/20"
            aria-hidden="true"
          />
        )}
        {fx?.overlayClass && (
          <div
            className={`absolute inset-0 pointer-events-none ${fx.overlayClass}`}
            aria-hidden="true"
          />
        )}
      </div>
    );
  }

  return (
    <svg
      viewBox="0 0 64 64"
      aria-hidden="true"
      shapeRendering="crispEdges"
      className={`block w-full h-full eq-pixelated ${className}`}
    >
      <defs>
        <radialGradient id={`${uid}-bg`} cx="50%" cy="34%" r="74%">
          <stop offset="0%" stopColor={p.bg1} />
          <stop offset="100%" stopColor={p.bg2} />
        </radialGradient>
        <radialGradient id={`${uid}-aura`} cx="50%" cy="44%" r="48%">
          <stop offset="0%" stopColor={p.glow} stopOpacity="0.52" />
          <stop offset="65%" stopColor={p.glow} stopOpacity="0.12" />
          <stop offset="100%" stopColor={p.glow} stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${uid}-cloak`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#f09a59" />
          <stop offset="100%" stopColor="#a64324" />
        </linearGradient>
        <linearGradient id={`${uid}-shield`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#94e6ff" />
          <stop offset="55%" stopColor="#2c769e" />
          <stop offset="100%" stopColor="#143c5c" />
        </linearGradient>
        <linearGradient id={`${uid}-gold`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffdb6e" />
          <stop offset="100%" stopColor="#a85e14" />
        </linearGradient>
        <linearGradient id={`${uid}-crystal`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#b0c1ff" />
          <stop offset="50%" stopColor="#5a6ec2" />
          <stop offset="100%" stopColor="#28346e" />
        </linearGradient>
        <linearGradient id={`${uid}-stone`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#8eabdb" />
          <stop offset="100%" stopColor="#35486e" />
        </linearGradient>
        <linearGradient id={`${uid}-ram`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ffab61" />
          <stop offset="100%" stopColor="#9c3214" />
        </linearGradient>
        <linearGradient id={`${uid}-wing`} x1="0" y1="0" x2="0" y2="1">
          <stop
            offset="0%"
            stopColor={
              esHadaSolar
                ? '#fff4b0'
                : esHadaLunar
                  ? '#d6eaff'
                  : '#a3ffdf'
            }
          />
          <stop
            offset="100%"
            stopColor={
              esHadaSolar
                ? '#ff9d33'
                : esHadaLunar
                  ? '#5e7be6'
                  : '#34b592'
            }
          />
        </linearGradient>
      </defs>

      {/* Fondo radial profundo */}
      <rect width="64" height="64" fill={`url(#${uid}-bg)`} />

      {/* Aura de luz detrás del personaje */}
      <circle cx="32" cy="30" r="28" fill={`url(#${uid}-aura)`} />

      {/* Anillo astrolabe fino */}
      <circle
        cx="32"
        cy="32"
        r="25"
        fill="none"
        stroke={p.ring}
        strokeWidth="0.6"
        strokeDasharray="2.5 3"
        opacity="0.45"
      />

      {/* Constelación discreta */}
      <path
        d="M8 12L21 5L38 9L56 10"
        stroke={p.star}
        strokeWidth="0.55"
        opacity="0.42"
        fill="none"
      />
      <g fill={p.star} opacity="0.88">
        <circle cx="8" cy="12" r="1.1" />
        <circle cx="21" cy="5" r="0.9" />
        <circle cx="56" cy="10" r="1.2" />
        <circle cx="57" cy="48" r="0.95" />
        <circle cx="7" cy="47" r="0.95" />
      </g>

      {renderFigura(id, uid, naturalezaLider)}

      {/* Viñeta sutil inferior para dar volumen */}
      <rect
        y="48"
        width="64"
        height="16"
        fill="#000000"
        opacity="0.16"
      />
    </svg>
  );
};
