# Guía del Proyecto EQUINOX (Arquitectura)

Este proyecto separa **por completo** las reglas del juego de la interfaz visual para que sea fácil de leer, modificar y extender por personas o IAs.

## Estructura de carpetas

- `src/game/types.ts` — Tipos TypeScript de todo el juego (fuente única de verdad).
- `src/game/config.ts` — Constantes de balanceo (`REGLAS`): PV, horas, límites, bonos, escalado de líderes.
- `src/game/data/cards.ts` — Catálogo de cartas, premios del Equinoccio y receta exacta de mazo (30 cartas).
- `src/game/data/talismans.ts` — Definición de los 4 talismanes de prueba (extensible a 12).
- `src/game/data/pueblo.ts` — Residentes del pueblo (Taller, Catedral, Campo) y sus acciones.
- `src/components/CardArt.tsx` — Sprites pixel art 32-bit para todas las unidades clave (`Arquero`, `Guardián`, `Orión`, `Fronkr`/`Yekto`, `Resucitadora`, `Muralla`, `Torre`, `Ariete` y hadas con tinte cósmico) e ilustraciones luminosas para potenciadores.
- `src/game/engine/state.ts` — Creación de partidas, mazos, utilidades de fase y lectura de estado.
- `src/game/engine/combat.ts` — Cálculo de daño (-1 vs defensas salvo el enano Fronkr/Yekto), cobertura exclusiva de Guardián (6 PV cubriendo / 4 normal), fusión y ataque 3+3 de Arqueros gemelos, emisión de impactos físicos directos (`ataqueDirecto`), pasivos de talismanes, escudos y ataques.
- `src/game/engine/actions.ts` — Acciones jugables (invocar, sacrificio de emergencia por +1h, tributo, hada, ariete 3 daño/destruir, joya, Fronkr/Yekto, Resucitadora, edificios).
- `src/game/engine/phases.ts` — Flujo de turnos, rondas, cambio de fase, Trascender, Equinoccio y Batalla Astral entre legendarios con Piedra, Papel o Tijera (+2 PV cada 2 turnos).
- `src/game/engine/ai.ts` — Lógica de decisiones de la IA rival.
- `src/game/audio.ts` — Paisaje sonoro sintetizado medieval + cósmico (Web Audio API: arpa/laúd, acero, campanas, cuernos, tambores y toque lúgubre de sacrificio).

## Interfaz visual (estilo Hearthstone / TFT)

- `src/components/UnifiedArena.tsx` — Arena pixel art luminosa y cósmica a ancho completo con Castillos centrados cubiertos por los 3 edificios realistas sin bordes, choque físico carta-contra-carta con zamarreo (`eq-anim-zamarreo`), 5 soldados, 3 defensas, pueblos con botones `Ataque` y `Defensa`, semicírculos compactos de `Horas` en el borde izquierdo y ficha de estadísticas solo al mantener pulsado.
- `src/components/DeckModal.tsx` — Menú flotante para revisar el mazo restante (agrupado sin revelar el orden) y el descarte.
- `src/components/BuildingArt.tsx` — Ilustraciones realistas sin bordes de los edificios del pueblo (Taller del Enano, Catedral, Campo de entrenamiento) fundidas mediante máscara radial suave.
- `src/components/ClockTransition.tsx` — Reloj astrolabio cósmico lento tras elegir talismán (12 → 4 → 8 → 12) y resplandor épico prolongado (5.6s, con botón para saltar) de Equinoccio / Batalla Astral.
- `src/components/ActionSpotlight.tsx` — Destello rápido de ataque que se desvanece al centro únicamente en interacciones de combate.
- `src/components/PlayerInfoBar.tsx` — Barras de información en los extremos (retratos de Kopos y Neevas, PV del castillo, accesos clicables a `Mazo` y `Descarte`, talismán y joyas).
- `src/components/TalismanCrest.tsx` — Amuleto zodiacal artesanal con argolla, bisel metálico trenzado, 8 joyas del color de la fase actual y cabujón cósmico con constelación.
- `src/components/TalismanJewelsHud.tsx` — Talismán destacado, Joyas Ascendentes Solar y Lunar facetadas y botones explícitos `Activar Solar/Lunar (1h)`.
- `src/components/ActionTray.tsx` — Botón fijo flotante en la esquina inferior derecha (al alcance del pulgar derecho sin moverse con el scroll) que despliega la `Mano` (con arrastre hacia la arena) y el `Registro`.
- `src/components/GameModals.tsx` — Modales de inicio de partida, altar estético de talismanes, descarte, Equinoccio, escenario teatral de Batalla Astral (Kopos vs Neevas con astrolabio giratorio y barras segmentadas) y fin.
- `src/components/RulesModal.tsx` — Referencia interactiva del reglamento, talismanes y mazo (incluye `Torre` 2h/3 PV, `Muralla` 4h/6 PV y -1 daño a defensas salvo el enano).
- `src/hooks/useLongPress.ts` — Gesto de mantener presionado (ratón o táctil) para inspeccionar cartas y talismanes.

## Cómo añadir nuevo contenido

1. **Nueva carta**: Agrégala a `IdCarta` en `types.ts`, defínela en `data/cards.ts` y añade su SVG en `src/components/CardArt.tsx`.
2. **Nuevo talismán**: Agrégalo a `NombreTalisman` en `types.ts`, defínelo en `data/talismans.ts` y añade sus casos en `engine/actions.ts` (y pasivo en `engine/combat.ts` si aplica).
3. **Ajustar balanceo**: Edita solo `src/game/config.ts`.
