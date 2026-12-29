import React from 'react';
import { NombreTalisman } from '../game';

interface TalismanCrestProps {
  nombre: NombreTalisman | null;
  esSolar: boolean;
  tamano?: 'sm' | 'md' | 'lg';
}

const CONSTELACION: Record<
  NombreTalisman,
  { puntos: [number, number][]; lineas: [number, number][] }
> = {
  Aries: {
    puntos: [
      [21, 36],
      [29, 30],
      [41, 33],
      [47, 42],
    ],
    lineas: [
      [0, 1],
      [1, 2],
      [2, 3],
    ],
  },
  Tauro: {
    puntos: [
      [20, 27],
      [29, 37],
      [39, 37],
      [48, 26],
      [34, 46],
    ],
    lineas: [
      [0, 1],
      [1, 2],
      [2, 3],
      [1, 4],
      [2, 4],
    ],
  },
  Cáncer: {
    puntos: [
      [34, 24],
      [34, 38],
      [22, 47],
      [46, 46],
      [23, 30],
    ],
    lineas: [
      [0, 1],
      [1, 2],
      [1, 3],
      [1, 4],
    ],
  },
  Leo: {
    puntos: [
      [20, 46],
      [27, 36],
      [38, 38],
      [45, 29],
      [37, 23],
      [30, 26],
    ],
    lineas: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [4, 5],
      [5, 1],
    ],
  },
};

const GLIFO: Record<NombreTalisman, string> = {
  Aries: '♈',
  Tauro: '♉',
  Cáncer: '♋',
  Leo: '♌',
};

/**
 * Amuleto/talismán artesanal ornamentado:
 * argolla colgante, bisel trenzado de oro/plata, 8 joyas facetadas engastadas,
 * cabujón cósmico luminoso con constelación y glifo zodiacal grabado.
 */
export const TalismanCrest: React.FC<TalismanCrestProps> = ({
  nombre,
  esSolar,
  tamano = 'md',
}) => {
  const dim =
    tamano === 'lg'
      ? 'w-[74px] h-[82px]'
      : tamano === 'sm'
        ? 'w-11 h-12'
        : 'w-14 h-[60px]';

  const uid = `amulet-${nombre ?? 'empty'}-${esSolar ? 's' : 'l'}-${tamano}`;
  const metalA = esSolar ? '#fff0b3' : '#e8f4ff';
  const metalB = esSolar ? '#e0a238' : '#7baeff';
  const metalC = esSolar ? '#78460b' : '#234278';
  const gemaA = esSolar ? '#fff4b8' : '#e0f7ff';
  const gemaB = esSolar ? '#ff9924' : '#4a98ff';
  const gemaC = esSolar ? '#9e2a00' : '#1b3599';
  const gemaAltA = esSolar ? '#d9f4ff' : '#fff0b8';
  const gemaAltB = esSolar ? '#52b8ff' : '#ffb838';
  const gemaAltC = esSolar ? '#164599' : '#8f3f00';
  const esmalteTop = esSolar ? '#6e3410' : '#1b2f70';
  const esmalteMid = esSolar ? '#3d1924' : '#2a1b66';
  const esmalteBot = esSolar ? '#1d0d29' : '#0b1236';

  return (
    <div
      className={`relative shrink-0 ${dim} flex items-center justify-center ${
        esSolar
          ? 'drop-shadow-[0_0_12px_rgba(255,186,64,0.62)]'
          : 'drop-shadow-[0_0_12px_rgba(116,190,255,0.68)]'
      }`}
      aria-hidden="true"
    >
      <svg viewBox="0 0 68 76" className="w-full h-full">
        <defs>
          <linearGradient id={`${uid}-metal`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={metalA} />
            <stop offset="48%" stopColor={metalB} />
            <stop offset="100%" stopColor={metalC} />
          </linearGradient>
          <radialGradient id={`${uid}-cabochon`} cx="38%" cy="30%" r="70%">
            <stop offset="0%" stopColor={esmalteTop} />
            <stop offset="56%" stopColor={esmalteMid} />
            <stop offset="100%" stopColor={esmalteBot} />
          </radialGradient>
          <radialGradient id={`${uid}-gem-main`} cx="35%" cy="30%" r="70%">
            <stop offset="0%" stopColor={gemaA} />
            <stop offset="52%" stopColor={gemaB} />
            <stop offset="100%" stopColor={gemaC} />
          </radialGradient>
          <radialGradient id={`${uid}-gem-alt`} cx="35%" cy="30%" r="70%">
            <stop offset="0%" stopColor={gemaAltA} />
            <stop offset="52%" stopColor={gemaAltB} />
            <stop offset="100%" stopColor={gemaAltC} />
          </radialGradient>
          <linearGradient id={`${uid}-gloss`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.42" />
            <stop offset="55%" stopColor="#ffffff" stopOpacity="0.06" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Argolla superior artesanal y broche de suspensión */}
        <circle
          cx="34"
          cy="6.5"
          r="5"
          fill="none"
          stroke={`url(#${uid}-metal)`}
          strokeWidth="2.6"
        />
        <path
          d="M29.5 10.5L34 8l4.5 2.5-1.5 5h-6z"
          fill={`url(#${uid}-metal)`}
          stroke="#211509"
          strokeWidth="0.9"
        />

        {/* Dije inferior en lágrima */}
        <path
          d="M34 65.5l4.2 4.8L34 74.5l-4.2-4.2z"
          fill={`url(#${uid}-gem-main)`}
          stroke={metalA}
          strokeWidth="1.2"
        />

        {/* Cuerpo exterior ornamentado del medallón */}
        <circle
          cx="34"
          cy="39"
          r="28"
          fill={`url(#${uid}-metal)`}
          stroke="#241508"
          strokeWidth="1.3"
        />

        {/* Filigrana trenzada / puntas cardinales */}
        <circle
          cx="34"
          cy="39"
          r="25.2"
          fill="#1b1429"
          stroke={metalA}
          strokeWidth="0.9"
          strokeDasharray="2 1.6"
        />
        <circle
          cx="34"
          cy="39"
          r="21.5"
          fill={`url(#${uid}-metal)`}
          stroke="#1f1408"
          strokeWidth="0.9"
        />

        {/* Cabujón cósmico interior */}
        <circle
          cx="34"
          cy="39"
          r="19.2"
          fill={`url(#${uid}-cabochon)`}
          stroke={metalA}
          strokeWidth="1"
        />

        {/* 8 joyas facetadas engastadas alrededor del bisel */}
        {[0, 45, 90, 135, 180, 225, 270, 315].map((ang, i) => {
          const rad = (ang * Math.PI) / 180;
          const x = 34 + Math.cos(rad) * 24.4;
          const y = 39 + Math.sin(rad) * 24.4;
          const esCardinal = i % 2 === 0;
          const radio = esCardinal ? 3.2 : 2.3;
          return (
            <g key={ang}>
              <circle
                cx={x}
                cy={y}
                r={radio + 0.9}
                fill={metalA}
                stroke={metalC}
                strokeWidth="0.7"
              />
              <circle
                cx={x}
                cy={y}
                r={radio}
                fill={`url(#${uid}-gem-main)`}
              />
              <circle cx={x - radio * 0.3} cy={y - radio * 0.3} r={radio * 0.32} fill="#ffffff" opacity="0.88" />
            </g>
          );
        })}

        {/* Destellos internos de nebulosa */}
        <circle cx="24" cy="30" r="0.9" fill="#ffffff" opacity="0.85" />
        <circle cx="45" cy="48" r="0.8" fill="#ffeec2" opacity="0.8" />
        <circle cx="23" cy="47" r="0.7" fill="#c7e8ff" opacity="0.75" />
        <circle cx="46" cy="31" r="0.85" fill="#ffffff" opacity="0.8" />

        {nombre ? (
          <>
            {/* Líneas de la constelación */}
            {CONSTELACION[nombre].lineas.map(([a, b], idx) => {
              const pA = CONSTELACION[nombre].puntos[a];
              const pB = CONSTELACION[nombre].puntos[b];
              return (
                <line
                  key={idx}
                  x1={pA[0]}
                  y1={pA[1]}
                  x2={pB[0]}
                  y2={pB[1]}
                  stroke={esSolar ? '#ffe7a6' : '#c7e9ff'}
                  strokeWidth="1.2"
                  strokeOpacity="0.62"
                />
              );
            })}
            {/* Estrellas engastadas */}
            {CONSTELACION[nombre].puntos.map(([x, y], idx) => (
              <circle
                key={idx}
                cx={x}
                cy={y}
                r="1.9"
                fill="#ffffff"
                opacity="0.92"
              />
            ))}
            {/* Símbolo zodiacal principal en relieve metálico */}
            <text
              x="34"
              y="46"
              textAnchor="middle"
              fill={esSolar ? '#fff2bd' : '#e6f5ff'}
              stroke={esSolar ? '#783c05' : '#0f2866'}
              strokeWidth="0.9"
              paintOrder="stroke"
              fontSize="21"
              fontWeight="800"
              style={{ fontFamily: 'Cinzel, Georgia, serif' }}
            >
              {GLIFO[nombre]}
            </text>
          </>
        ) : (
          <text
            x="34"
            y="45"
            textAnchor="middle"
            fill={metalA}
            fontSize="17"
            opacity="0.72"
          >
            ✧
          </text>
        )}

        {/* Reflejo cristalino del cabujón */}
        <ellipse cx="30" cy="31" rx="11" ry="6.5" fill={`url(#${uid}-gloss)`} />
      </svg>
    </div>
  );
};
