import React, { useId } from 'react';

export interface EstadoReloj {
  uid: number;
  desdeGrados: number;
  hastaGrados: number;
  horaTexto: string;
  subtitulo: string;
  esSolar: boolean;
  esEquinoccio?: boolean;
}

interface ClockTransitionProps {
  reloj: EstadoReloj | null;
}

/**
 * Reloj astrolabio cósmico transitorio al iniciar cada ronda (12 -> 4 -> 8 -> 12).
 * Diseño refinado de eclipse/brújula astral con alto contraste y movimiento fluido.
 */
export const ClockTransition: React.FC<ClockTransitionProps> = ({ reloj }) => {
  const uidPrefix = useId().replace(/:/g, '');
  if (!reloj) return null;

  const esEq = Boolean(reloj.esEquinoccio);
  const colorAcento = esEq ? '#fde68a' : reloj.esSolar ? '#fbbf24' : '#7dd3fc';
  const colorSec = esEq ? '#93c5fd' : reloj.esSolar ? '#f97316' : '#818cf8';
  const dialId = `clock-dial-${uidPrefix}`;
  const ringGradId = `clock-ring-${uidPrefix}`;

  const frameClass = esEq
    ? 'border-[#fde68a]/85 shadow-[0_24px_70px_rgba(0,0,0,0.72),0_0_42px_rgba(251,191,36,0.38)]'
    : reloj.esSolar
      ? 'border-[#fbbf24]/75 shadow-[0_24px_64px_rgba(0,0,0,0.68),0_0_36px_rgba(245,158,11,0.28)]'
      : 'border-[#7dd3fc]/75 shadow-[0_24px_64px_rgba(0,0,0,0.68),0_0_36px_rgba(56,189,248,0.28)]';

  const bgClass = esEq
    ? 'bg-[radial-gradient(ellipse_at_50%_20%,rgba(45,35,68,0.96),rgba(10,12,28,0.98))]'
    : reloj.esSolar
      ? 'bg-[radial-gradient(ellipse_at_50%_18%,rgba(66,38,16,0.96),rgba(16,12,18,0.98))]'
      : 'bg-[radial-gradient(ellipse_at_50%_18%,rgba(16,38,78,0.96),rgba(7,12,26,0.98))]';

  return (
    <div
      key={reloj.uid}
      className="fixed inset-0 z-50 pointer-events-none flex items-center justify-center p-4 eq-clock-fade"
      aria-live="polite"
    >
      <div
        className={`relative flex flex-col items-center gap-3.5 px-8 py-6 sm:px-10 sm:py-7 rounded-[28px] border backdrop-blur-md text-[#fff8eb] ${frameClass} ${bgClass}`}
      >
        {/* Esquinas ornamentales finas */}
        <span
          className="pointer-events-none absolute top-2.5 left-2.5 w-3.5 h-3.5 border-t border-l rounded-tl-md opacity-70"
          style={{ borderColor: colorAcento }}
          aria-hidden="true"
        />
        <span
          className="pointer-events-none absolute top-2.5 right-2.5 w-3.5 h-3.5 border-t border-r rounded-tr-md opacity-70"
          style={{ borderColor: colorAcento }}
          aria-hidden="true"
        />
        <span
          className="pointer-events-none absolute bottom-2.5 left-2.5 w-3.5 h-3.5 border-b border-l rounded-bl-md opacity-70"
          style={{ borderColor: colorAcento }}
          aria-hidden="true"
        />
        <span
          className="pointer-events-none absolute bottom-2.5 right-2.5 w-3.5 h-3.5 border-b border-r rounded-br-md opacity-70"
          style={{ borderColor: colorAcento }}
          aria-hidden="true"
        />

        <div className="relative w-36 h-36 sm:w-44 sm:h-44">
          <svg viewBox="0 0 160 160" className="w-full h-full block" aria-hidden="true">
            <defs>
              <radialGradient id={dialId} cx="50%" cy="35%" r="65%">
                <stop offset="0%" stopColor={esEq ? '#2a224d' : reloj.esSolar ? '#3b2412' : '#162c5e'} />
                <stop offset="62%" stopColor="#0f1429" />
                <stop offset="100%" stopColor="#060812" />
              </radialGradient>
              <linearGradient id={ringGradId} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor={colorAcento} />
                <stop offset="50%" stopColor="#fffdf5" />
                <stop offset="100%" stopColor={colorSec} />
              </linearGradient>
            </defs>

            {/* Anillo orbital exterior */}
            <g className="eq-astrolabe-spin" style={{ transformOrigin: '80px 80px' }}>
              <circle
                cx="80"
                cy="80"
                r="74"
                fill="none"
                stroke={`url(#${ringGradId})`}
                strokeWidth="1.2"
                strokeDasharray="10 6 2 6"
                opacity="0.72"
              />
              {[0, 60, 120, 180, 240, 300].map((deg) => {
                const rad = (deg * Math.PI) / 180;
                return (
                  <circle
                    key={deg}
                    cx={80 + Math.cos(rad) * 74}
                    cy={80 + Math.sin(rad) * 74}
                    r={deg % 120 === 0 ? 2.6 : 1.5}
                    fill={deg % 120 === 0 ? '#fffbeb' : colorAcento}
                  />
                );
              })}
            </g>

            {/* Esfera principal */}
            <circle
              cx="80"
              cy="80"
              r="64"
              fill={`url(#${dialId})`}
              stroke={`url(#${ringGradId})`}
              strokeWidth="2.4"
            />
            <circle
              cx="80"
              cy="80"
              r="55"
              fill="none"
              stroke={colorAcento}
              strokeWidth="0.9"
              strokeDasharray="2 4"
              opacity="0.5"
            />
            <circle
              cx="80"
              cy="80"
              r="24"
              fill="none"
              stroke={colorSec}
              strokeWidth="0.75"
              opacity="0.32"
            />

            {/* Constelación geométrica sutil */}
            <path
              d="M80 26L127 107L33 107Z"
              fill="none"
              stroke={colorAcento}
              strokeWidth="0.7"
              opacity="0.24"
            />
            <g fill="#ffffff" opacity="0.75">
              <circle cx="56" cy="52" r="1.2" />
              <circle cx="106" cy="56" r="1.1" />
              <circle cx="98" cy="110" r="1.2" />
              <circle cx="58" cy="108" r="1" />
            </g>

            {/* 12 marcas horarias */}
            {Array.from({ length: 12 }).map((_, i) => {
              const ang = (i * 30 - 90) * (Math.PI / 180);
              const mayor = i % 4 === 0;
              const r1 = mayor ? 50 : 54;
              const r2 = 61;
              return (
                <line
                  key={i}
                  x1={80 + Math.cos(ang) * r1}
                  y1={80 + Math.sin(ang) * r1}
                  x2={80 + Math.cos(ang) * r2}
                  y2={80 + Math.sin(ang) * r2}
                  stroke={mayor ? colorAcento : '#e2e8f0'}
                  strokeWidth={mayor ? 2.6 : 1}
                  opacity={mayor ? 1 : 0.48}
                />
              );
            })}

            {/* Números principales: 12, 4, 8 */}
            <text
              x="80"
              y="34"
              textAnchor="middle"
              dominantBaseline="central"
              fill="#fffbeb"
              fontSize="15"
              fontWeight="700"
              className="font-display"
            >
              12
            </text>
            <text
              x="119"
              y="102"
              textAnchor="middle"
              dominantBaseline="central"
              fill="#fffbeb"
              fontSize="15"
              fontWeight="700"
              className="font-display"
            >
              4
            </text>
            <text
              x="41"
              y="102"
              textAnchor="middle"
              dominantBaseline="central"
              fill="#fffbeb"
              fontSize="15"
              fontWeight="700"
              className="font-display"
            >
              8
            </text>

            {/* Aguja celestial */}
            <g
              className="eq-clock-hand"
              style={
                {
                  '--eq-clock-from': `${reloj.desdeGrados}deg`,
                  '--eq-clock-to': `${reloj.hastaGrados}deg`,
                  transformOrigin: '80px 80px',
                } as React.CSSProperties
              }
            >
              <line
                x1="80"
                y1="92"
                x2="80"
                y2="39"
                stroke="#ffffff"
                strokeWidth="2.8"
                strokeLinecap="round"
              />
              <polygon points="80,26 74,40 86,40" fill={colorAcento} />
              <circle cx="80" cy="48" r="2.2" fill={colorSec} />
            </g>

            {/* Núcleo central */}
            <circle cx="80" cy="80" r="6" fill={colorAcento} stroke="#fffbeb" strokeWidth="1.5" />
            <circle cx="80" cy="80" r="2.4" fill="#0c1020" />
          </svg>
        </div>

        <div className="text-center leading-tight">
          <div className="font-display text-3xl sm:text-[34px] font-bold tracking-[0.14em] tabular-nums text-[#fffbeb]">
            {reloj.horaTexto}
          </div>
          <div className="mt-1.5 text-[12.5px] font-semibold tracking-wide text-[#e2e8f0]">
            {reloj.subtitulo}
          </div>
        </div>
      </div>
    </div>
  );
};

interface EquinoxRadianceProps {
  activo: { uid: number; titulo: string; subtitulo: string } | null;
  onSaltar?: () => void;
}

/**
 * Transición cinematográfica de eclipse y astrolabio dorado/plateado al abrir
 * el Equinoccio o la Batalla Astral entre Kopos y Neevas.
 */
export const EquinoxRadiance: React.FC<EquinoxRadianceProps> = ({ activo, onSaltar }) => {
  const uidPrefix = useId().replace(/:/g, '');
  if (!activo) return null;

  return (
    <div
      key={activo.uid}
      className="fixed inset-0 z-[60] flex flex-col items-center justify-center overflow-hidden eq-equinox-radiance"
      aria-live="assertive"
    >
      {/* Lienzo nocturno profundo con convergencia Solar (izquierda) y Lunar (derecha) */}
      <div
        className="absolute inset-0 bg-[#050814]"
        aria-hidden="true"
      />
      <div
        className="absolute inset-0 bg-[radial-gradient(ellipse_62%_75%_at_18%_52%,rgba(245,158,11,0.42),transparent_68%),radial-gradient(ellipse_62%_75%_at_82%_48%,rgba(56,189,248,0.40),transparent_68%),radial-gradient(circle_at_center,rgba(255,244,200,0.22)_0%,transparent_52%)]"
        aria-hidden="true"
      />
      <div className="absolute inset-0 eq-starfield opacity-85 pointer-events-none" aria-hidden="true" />

      {/* Emblema geométrico de astrolabio y eclipse en SVG nítido (sin halos borrosos) */}
      <div
        className="pointer-events-none absolute inset-0 flex items-center justify-center"
        aria-hidden="true"
      >
        <svg
          viewBox="0 0 600 600"
          className="w-[460px] h-[460px] sm:w-[620px] sm:h-[620px] max-w-[92vw] max-h-[92vh] opacity-90"
        >
          <defs>
            <linearGradient id={`eq-solar-arc-${uidPrefix}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#fef08a" />
              <stop offset="55%" stopColor="#f59e0b" />
              <stop offset="100%" stopColor="#38bdf8" />
            </linearGradient>
          </defs>

          {/* Anillo exterior rotando en sentido horario */}
          <g className="eq-astrolabe-spin" style={{ transformOrigin: '300px 300px' }}>
            <circle
              cx="300"
              cy="300"
              r="258"
              fill="none"
              stroke={`url(#eq-solar-arc-${uidPrefix})`}
              strokeWidth="1.5"
              strokeDasharray="18 10 4 10"
              opacity="0.65"
            />
            {Array.from({ length: 12 }).map((_, i) => {
              const a = (i * 30 * Math.PI) / 180;
              return (
                <line
                  key={i}
                  x1={300 + Math.cos(a) * 246}
                  y1={300 + Math.sin(a) * 246}
                  x2={300 + Math.cos(a) * 268}
                  y2={300 + Math.sin(a) * 268}
                  stroke={i % 2 === 0 ? '#fde68a' : '#bae6fd'}
                  strokeWidth={i % 3 === 0 ? 2.4 : 1.1}
                  opacity="0.7"
                />
              );
            })}
          </g>

          {/* Anillo interior contrarrotante */}
          <g
            className="eq-astrolabe-spin-reverse"
            style={{ transformOrigin: '300px 300px' }}
          >
            <circle
              cx="300"
              cy="300"
              r="204"
              fill="none"
              stroke="#e2e8f0"
              strokeWidth="1"
              strokeDasharray="3 9"
              opacity="0.45"
            />
            <polygon
              points="300,104 470,398 130,398"
              fill="none"
              stroke="#fde68a"
              strokeWidth="0.9"
              opacity="0.28"
            />
            <polygon
              points="300,496 470,202 130,202"
              fill="none"
              stroke="#7dd3fc"
              strokeWidth="0.9"
              opacity="0.28"
            />
          </g>

          {/* Eclipse central nítido */}
          <circle
            cx="300"
            cy="300"
            r="142"
            fill="rgba(7, 10, 24, 0.78)"
            stroke={`url(#eq-solar-arc-${uidPrefix})`}
            strokeWidth="2.8"
          />
          <circle
            cx="300"
            cy="300"
            r="134"
            fill="none"
            stroke="#fffbeb"
            strokeWidth="0.8"
            opacity="0.45"
          />
        </svg>
      </div>

      {/* Ondas expansivas suaves */}
      <div
        className="pointer-events-none absolute w-48 h-48 rounded-full border-2 border-[#fde68a]/80 eq-astral-ring"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute w-40 h-40 rounded-full border-2 border-[#7dd3fc]/75 eq-astral-ring"
        style={{ animationDelay: '520ms' }}
        aria-hidden="true"
      />

      {/* Tipografía central con alto contraste garantizado */}
      <div className="relative z-10 text-center px-6 max-w-2xl eq-equinox-title">
        <div className="font-display text-[11px] sm:text-xs font-semibold tracking-[0.38em] uppercase text-[#fde68a]">
          Convergencia de los Astros
        </div>
        <div
          className="mt-2.5 flex items-center justify-center gap-3 opacity-80"
          aria-hidden="true"
        >
          <span className="h-px w-12 sm:w-20 bg-gradient-to-r from-transparent to-[#fde68a]" />
          <span className="w-2 h-2 rotate-45 bg-[#fffbeb]" />
          <span className="h-px w-12 sm:w-20 bg-gradient-to-l from-transparent to-[#7dd3fc]" />
        </div>
        <h2
          className="mt-3 font-display text-4xl sm:text-6xl font-bold tracking-[0.12em] text-[#fffdf5] drop-shadow-[0_6px_28px_rgba(0,0,0,0.85)]"
          style={{ textWrap: 'balance' }}
        >
          {activo.titulo}
        </h2>
        <p className="mt-3 font-sans text-sm sm:text-lg font-medium tracking-wide text-[#e2e8f0] drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)]">
          {activo.subtitulo}
        </p>
      </div>

      {onSaltar && (
        <button
          type="button"
          onClick={onSaltar}
          className="relative z-20 mt-8 px-5 py-2 rounded-full border border-[#fde68a]/55 bg-[#0c1228]/80 hover:bg-[#1a2346] text-[#fff8e6] text-[12px] font-semibold tracking-wider uppercase transition-colors cursor-pointer"
        >
          Saltar
        </button>
      )}
    </div>
  );
};
