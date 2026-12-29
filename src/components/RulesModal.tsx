import React from 'react';
import { X } from 'lucide-react';
import { CARTAS, NOMBRES_TALISMANES, REGLAS, TALISMANES } from '../game';

interface RulesModalProps {
  abierto: boolean;
  onCerrar: () => void;
}

export const RulesModal: React.FC<RulesModalProps> = ({ abierto, onCerrar }) => {
  if (!abierto) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 eq-anim-fade"
      role="dialog"
      aria-modal="true"
      aria-label="Reglamento de EQUINOX"
    >
      <div className="w-full max-w-[780px] max-h-[88dvh] overflow-y-auto eq-scroll rounded-2xl border border-[var(--eq-border-strong)] bg-[var(--eq-surface-elevated)] text-[var(--eq-text)] p-5 sm:p-6">
        <div className="flex items-center justify-between gap-4 border-b border-[var(--eq-border)] pb-3">
          <h2 className="font-display text-2xl font-bold">Reglamento de EQUINOX</h2>
          <button
            type="button"
            onClick={onCerrar}
            className="p-2 rounded-lg hover:bg-white/10"
            aria-label="Cerrar reglamento"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="mt-5 space-y-5 text-[14px] leading-relaxed">
          <section>
            <h3 className="font-semibold text-[var(--eq-accent)] text-[15px] mb-1.5">
              Objetivo y fases
            </h3>
            <p className="text-[var(--eq-text-muted)]">
              Cada reino protege su Castillo ilustrado ({REGLAS.pvPuebloInicial} PV), que solo puede
              ser atacado cuando no quedan defensas operativas. La partida dura {REGLAS.totalFases}{' '}
              fases alternadas entre Día y Noche ({REGLAS.rondasPorFase} rondas por fase). Recibes{' '}
              {REGLAS.horasPorRonda} horas por ronda (máximo {REGLAS.horasMaximas} acumulables). El
              líder afín a la fase otorga +{REGLAS.bonoLiderEnFase} de ataque y reduce en{' '}
              {REGLAS.bonoLiderEnFase} el daño recibido en tierra. Todos los soldados excepto el
              enano (Fronkr/Yekto) infligen -{REGLAS.penalizacionNoEnanoVsDefensa} de daño a las
              defensas.
            </p>
          </section>

          <section>
            <h3 className="font-semibold text-[var(--eq-accent)] text-[15px] mb-1.5">
              Cambio de fase, Equinoccio y Batalla Astral
            </h3>
            <p className="text-[var(--eq-text-muted)]">
              Cada fase dura 12 horas en 3 rondas de 4h (tras elegir el talismán, el reloj cósmico
              avanza de 12 a 4, 8 y 12). Al completar las 12h estalla el Equinoccio (Sol vence a
              Estrella, Estrella a Luna, Luna a Sol). Luego se desata la{' '}
              <strong>Batalla Astral en tiempo real</strong> (estilo <em>Tennis for Two</em>):
              ambos legendarios actúan como trampolines, lanzan una estrella entre obstáculos
              destructibles hacia el Sol o la Luna del centro y usan poderes (Cometa, Gemelas y
              Trampolín+). Cuando el astro explota,{' '}
              <strong>gana quien le haya impactado más veces</strong> (no quien dé el último golpe)
              e inflige hasta {REGLAS.maxDanioTerritorioLider} de daño al castillo rival. Un soldado
              marcado con Trascender conserva sus PV y gana un escudo de {REGLAS.escudoTrascender}{' '}
              al iniciar la nueva fase.
            </p>
          </section>

          <section>
            <h3 className="font-semibold text-[var(--eq-accent)] text-[15px] mb-1.5">
              Cobertura de Guardián, Hadas, Arqueros gemelos y categorías
            </h3>
            <p className="text-[var(--eq-text-muted)]">
              Solo los Guardianes pueden cubrir a un aliado: al cubrir obtienen 6 PV (4 PV si no
              cubren) y absorben el golpe sin traspasar daño sobrante. Las Hadas (Mia, Lua, Midna y
              Nina) entran al campo (1 ATQ / 2 PV) y reparten 2 de daño entre hasta 2 rivales
              (1+1). Dos Arqueros despiertos pueden unirse en Arqueros gemelos (6 de daño a un
              objetivo o 3+3 repartido entre 2 rivales). Kragor (Ariete) causa{' '}
              {REGLAS.danioArieteOperativa} de daño sin destruir defensas activas, y destruye
              definitivamente defensas en 0 PV. Antes de jugar puedes armar tu mazo de{' '}
              {REGLAS.tamanoMazo} cartas (con menos defensas por defecto) y alternar entre la arena
              3D y 2D en cualquier momento.
            </p>
          </section>

          <section>
            <h3 className="font-semibold text-[var(--eq-accent)] text-[15px] mb-2">
              Talismanes de prueba (pasivos y joyas)
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {NOMBRES_TALISMANES.map((nombre) => {
                const t = TALISMANES[nombre];
                return (
                  <div
                    key={nombre}
                    className="rounded-xl border border-[var(--eq-border)] bg-[var(--eq-surface-soft)] p-3 text-[12px]"
                  >
                    <div className="font-semibold text-[13px]">
                      {t.simbolo} {t.nombre} · Tributo: {t.tributoPorTurno === 'aumento' ? 'Ataque' : 'Protección'}
                    </div>
                    <p className="mt-1 text-[var(--eq-text-muted)]">
                      Pasivo: {t.pasivoDescripcion}
                    </p>
                    <p className="mt-1 text-[var(--eq-text-muted)]">
                      Solar (Día): {t.solarDescripcion}
                    </p>
                    <p className="mt-1 text-[var(--eq-text-muted)]">
                      Lunar (Noche): {t.lunarDescripcion}
                    </p>
                  </div>
                );
              })}
            </div>
          </section>

          <section>
            <h3 className="font-semibold text-[var(--eq-accent)] text-[15px] mb-2">
              Cartas del mazo (30 por jugador)
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[12px] border-collapse tabular-nums">
                <thead>
                  <tr className="border-b border-[var(--eq-border)] text-[var(--eq-text-muted)]">
                    <th className="py-1.5 pr-3">Carta</th>
                    <th className="py-1.5 pr-3">Tipo</th>
                    <th className="py-1.5 pr-3">Coste</th>
                    <th className="py-1.5 pr-3">ATQ / PV</th>
                    <th className="py-1.5 pr-3">Copias</th>
                    <th className="py-1.5">Efecto</th>
                  </tr>
                </thead>
                <tbody>
                  {Object.values(CARTAS)
                    .filter((c) => c.copiasEnMazo > 0)
                    .map((c) => (
                      <tr key={c.id} className="border-b border-[var(--eq-border)]/40">
                        <td className="py-1.5 pr-3 font-medium">{c.nombre}</td>
                        <td className="py-1.5 pr-3 capitalize text-[var(--eq-text-muted)]">{c.tipo}</td>
                        <td className="py-1.5 pr-3">{c.coste}h</td>
                        <td className="py-1.5 pr-3">
                          {c.ataque !== undefined ? `${c.ataque} / ${c.pv}` : '—'}
                        </td>
                        <td className="py-1.5 pr-3">{c.copiasEnMazo}</td>
                        <td className="py-1.5 text-[var(--eq-text-muted)]">{c.descripcion}</td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
