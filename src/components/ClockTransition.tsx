import React from 'react';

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
 * Reloj astrolabio cósmico transitorio al iniciar cada ronda (tras elegir talismán: 12 -> 4 -> 8 -> 12).
 * Más lento y con estética de nebulosa y constelaciones luminosas.
 */
export const ClockTransition: React.FC<ClockTransitionProps> = ({ reloj }) => {
  if (!reloj) return null;

  const colorAcento = reloj.esEquinoccio
    ? '#fff4c4'
    : reloj.esSolar
      ? '#ffd873'
      : '#9ee0ff';
  const colorSec = reloj.esSolar ? '#ff9d3b' : '#b29cff';
  const colorBorde = reloj.esEquinoccio
    ? 'border-[#fff2b8] shadow-[0_0_72px_rgba(255,222,126,0.78)]'
    : reloj.esSolar
      ? 'border-[#ffda78]/90 shadow-[0_0_58px_rgba(255,172,56,0.58)]'
      : 'border-[#a6dcff]/90 shadow-[0_0_58px_rgba(122,188,255,0.62)]';
  const bg = reloj.esSolar
    ? 'bg-gradient-to-b from-[#3d214f]/92 via-[#2b1b36]/94 to-[#4a2612]/92 text-[#fff8e6]'
    : 'bg-gradient-to-b from-[#1a2766]/92 via-[#231d59]/94 to-[#0f2e5c]/92 text-[#eef8ff]';

  return (
    <div
      key={reloj.uid}
      className="fixed inset-0 z-50 pointer-events-none flex items-center justify-center p-4 eq-clock-fade"
      aria-live="polite"
    >
      {/* Halo cósmico radial detrás del reloj */}
      <div
        className={`absolute w-[340px] h-[340px] sm:w-[420px] sm:h-[420px] rounded-full blur-3xl opacity-55 ${
          reloj.esSolar
            ? 'bg-[radial-gradient(circle,#ffcf6e_0%,#b84dff_48%,transparent_72%)]'
            : 'bg-[radial-gradient(circle,#8ad6ff_0%,#8e5cff_48%,transparent_72%)]'
        }`}
        aria-hidden="true"
      />

      <div
        className={`relative flex flex-col items-center gap-3 px-8 py-6 rounded-3xl border-2 backdrop-blur-md ${colorBorde} ${bg}`}
      >
        <div className="relative w-36 h-36 sm:w-44 sm:h-44">
          <svg viewBox="0 0 140 140" className="w-full h-full block" aria-hidden="true">
            <defs>
              <radialGradient id="cosmicClockDial" cx="50%" cy="38%" r="62%">
                <stop offset="0%" stopColor={reloj.esSolar ? '#592c63' : '#254291'} />
                <stop offset="56%" stopColor={reloj.esSolar ? '#28173d' : '#191f5c'} />
                <stop offset="100%" stopColor="#0d1130" />
              </radialGradient>
            </defs>

            {/* Anillo orbital exterior giratorio */}
            <g className="eq-astrolabe-spin" style={{ transformOrigin: '70px 70px' }}>
              <circle
                cx="70"
                cy="70"
                r="66"
                fill="none"
                stroke={colorAcento}
                strokeWidth="1.2"
                strokeDasharray="6 4 2 4"
                opacity="0.72"
              />
              {[0, 90, 180, 270].map((deg) => {
                const rad = (deg * Math.PI) / 180;
                return (
                  <circle
                    key={deg}
                    cx={70 + Math.cos(rad) * 66}
                    cy={70 + Math.sin(rad) * 66}
                    r="2.6"
                    fill="#ffffff"
                  />
                );
              })}
            </g>

            {/* Esfera nebulosa */}
            <circle
              cx="70"
              cy="70"
              r="58"
              fill="url(#cosmicClockDial)"
              stroke={colorAcento}
              strokeWidth="2.8"
            />
            <circle
              cx="70"
              cy="70"
              r="50"
              fill="none"
              stroke={colorSec}
              strokeWidth="1.1"
              strokeDasharray="2 3.5"
              opacity="0.7"
            />

            {/* Constelaciones y estrellas internas */}
            <g fill="#ffffff" opacity="0.88">
              <circle cx="48" cy="44" r="1.4" />
              <circle cx="96" cy="46" r="1.2" />
              <circle cx="88" cy="96" r="1.3" />
              <circle cx="44" cy="88" r="1.1" />
              <circle cx="70" cy="46" r="1" />
              <circle cx="56" cy="68" r="0.9" />
              <circle cx="86" cy="66" r="1" />
            </g>
            <path
              d="M48 44L70 46L96 46M44 88L56 68L86 66L88 96"
              fill="none"
              stroke={colorAcento}
              strokeWidth="0.65"
              opacity="0.35"
            />

            {/* 12 marcas horarias */}
            {Array.from({ length: 12 }).map((_, i) => {
              const ang = (i * 30 - 90) * (Math.PI / 180);
              const mayor = i % 4 === 0;
              const r1 = mayor ? 45 : 49;
              const r2 = 55;
              return (
                <line
                  key={i}
                  x1={70 + Math.cos(ang) * r1}
                  y1={70 + Math.sin(ang) * r1}
                  x2={70 + Math.cos(ang) * r2}
                  y2={70 + Math.sin(ang) * r2}
                  stroke={colorAcento}
                  strokeWidth={mayor ? 2.8 : 1.2}
                  opacity={mayor ? 1 : 0.62}
                />
              );
            })}

            {/* Números cósmicos principales: 12, 4 y 8 */}
            <text
              x="70"
              y="30"
              textAnchor="middle"
              dominantBaseline="central"
              fill={colorAcento}
              fontSize="14.5"
              fontWeight="800"
              className="font-display"
            >
              12
            </text>
            <text
              x="106"
              y="91"
              textAnchor="middle"
              dominantBaseline="central"
              fill={colorAcento}
              fontSize="14.5"
              fontWeight="800"
              className="font-display"
            >
              4
            </text>
            <text
              x="34"
              y="91"
              textAnchor="middle"
              dominantBaseline="central"
              fill={colorAcento}
              fontSize="14.5"
              fontWeight="800"
              className="font-display"
            >
              8
            </text>

            {/* Manecilla celestial */}
            <g
              className="eq-clock-hand"
              style={
                {
                  '--eq-clock-from': `${reloj.desdeGrados}deg`,
                  '--eq-clock-to': `${reloj.hastaGrados}deg`,
                  transformOrigin: '70px 70px',
                } as React.CSSProperties
              }
            >
              <line
                x1="70"
                y1="78"
                x2="70"
                y2="34"
                stroke="#ffffff"
                strokeWidth="3.2"
                strokeLinecap="round"
              />
              <polygon points="70,22 64.5,35 75.5,35" fill={colorAcento} />
              <circle cx="70" cy="40" r="2.2" fill={colorSec} />
            </g>

            {/* Eje central estelar */}
            <circle cx="70" cy="70" r="6" fill={colorAcento} stroke="#ffffff" strokeWidth="1.5" />
            <circle cx="70" cy="70" r="2.5" fill="#1a112b" />
          </svg>
        </div>

        <div className="text-center leading-tight">
          <div className="font-display text-3xl font-bold tracking-widest tabular-nums drop-shadow-[0_0_12px_rgba(255,244,200,0.6)]">
            {reloj.horaTexto}
          </div>
          <div className="text-[12.5px] font-semibold opacity-90 mt-1 tracking-wide">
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
 * Resplandor épico en toda la pantalla (3× más largo: ~5.6s) que anuncia el Equinoccio
 * y la apertura teatral de la Batalla Astral entre Kopos y Neevas.
 */
export const EquinoxRadiance: React.FC<EquinoxRadianceProps> = ({ activo, onSaltar }) => {
  if (!activo) return null;

  return (
    <div
      key={activo.uid}
      className="fixed inset-0 z-[60] flex flex-col items-center justify-center overflow-hidden eq-equinox-radiance"
      aria-live="assertive"
    >
      {/* Fondo cósmico dividido: convergencia Solar (izquierda) y Lunar (derecha) */}
      <div
        className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(255,253,234,0.98)_0%,rgba(255,214,118,0.82)_24%,rgba(146,112,255,0.62)_52%,rgba(92,184,255,0.48)_78%,rgba(16,20,58,0.86)_100%)]"
        aria-hidden="true"
      />
      {/* Rayos astrales convergentes */}
      <div
        className="absolute inset-0 bg-[conic-gradient(from_0deg,rgba(255,240,180,0.34)_0deg,transparent_18deg,rgba(138,214,255,0.32)_36deg,transparent_54deg,rgba(255,232,168,0.32)_72deg,transparent_90deg,rgba(168,142,255,0.3)_108deg,transparent_126deg,rgba(255,240,180,0.34)_180deg,transparent_198deg,rgba(138,214,255,0.32)_216deg,transparent_234deg,rgba(255,232,168,0.32)_252deg,transparent_270deg,rgba(168,142,255,0.3)_288deg,transparent_306deg)] eq-astrolabe-spin opacity-65"
        aria-hidden="true"
      />
      <div className="absolute inset-0 eq-starfield pointer-events-none" aria-hidden="true" />

      {/* Doble anillo expansivo astral */}
      <div
        className="absolute w-48 h-48 rounded-full border-4 border-[#fff6cc] shadow-[0_0_40px_rgba(255,240,180,0.9)] eq-astral-ring"
        aria-hidden="true"
      />
      <div
        className="absolute w-32 h-32 rounded-full border-2 border-[#a8e2ff] shadow-[0_0_32px_rgba(128,206,255,0.9)] eq-astral-ring"
        style={{ animationDelay: '900ms' }}
        aria-hidden="true"
      />

      {/* Título teatral central */}
      <div className="relative z-10 text-center px-6 max-w-2xl">
        <div className="font-display text-xs sm:text-sm font-bold tracking-[0.42em] uppercase text-[#4a2b06]/85 mb-2">
          ✦ Convergencia de los Astros ✦
        </div>
        <div className="font-display text-4xl sm:text-6xl font-bold tracking-[0.12em] text-[#211203] drop-shadow-[0_0_32px_rgba(255,252,224,0.98)]">
          {activo.titulo}
        </div>
        <div className="mt-3 font-display text-base sm:text-xl font-bold tracking-wider text-[#2e1b08]/95 drop-shadow-[0_1px_12px_rgba(255,250,224,0.85)]">
          {activo.subtitulo}
        </div>
      </div>

      {onSaltar && (
        <button
          type="button"
          onClick={onSaltar}
          className="relative z-20 mt-8 px-4 py-1.5 rounded-full border border-[#2b1a07]/45 bg-white/55 hover:bg-white/80 text-[#261504] text-[12px] font-bold tracking-wide backdrop-blur-sm transition-colors cursor-pointer"
        >
          Saltar animación
        </button>
      )}
    </div>
  );
};
