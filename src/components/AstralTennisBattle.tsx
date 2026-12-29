import React, { useEffect, useRef, useState } from 'react';
import { Flame, Sparkles, Shield, Play, RotateCw, Zap, Star } from 'lucide-react';
import {
  EstadoPartida,
  IdCarta,
  REGLAS,
  ataqueLiderActual,
  bonoFaseDeLider,
  esDia,
  estadisticasLiderActual,
  reproducirSonido,
  vidaAstroBatalla,
} from '../game';

const ARENA_W = 960;
const ARENA_H = 500;
const PADDLE_X_LEFT = 72;
const PADDLE_X_RIGHT = ARENA_W - 72;
const PADDLE_BASE_H = 104;
const PADDLE_BOOST_H = 166;
const PADDLE_W = 16;
const ASTRO_X = ARENA_W / 2;
const ASTRO_Y = ARENA_H / 2;
const ASTRO_RADIUS = 52;
const STAR_RADIUS = 11;
const GRAVITY = 96; // Sutil arco parabólico estilo Tennis for Two
const MIN_SPEED = 370;
const MAX_SPEED = 740;

const COSTO_COMETA = 35;
const COSTO_GEMELAS = 55;
const COSTO_ESCUDO = 45;

const RETRATO_LIDER_MODAL: Record<string, string> = {
  Kopos: '/src/assets/images/kopos_astral_realistic_1798516136022.jpg',
  Neevas: '/src/assets/images/neevas_astral_realistic_1798516136269.jpg',
};

const ASTRAL_ARENA_BG = '/src/assets/images/astral_sky_arena_1798516134839.jpg';

interface StarEntity {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  owner: 0 | 1;
  cometa: boolean;
  pierceLeft: number;
  extra: boolean;
  life: number;
  trail: Array<{ x: number; y: number; cometa: boolean }>;
  hitCooldownAstro: number;
  hitCooldownPad: [number, number];
}

interface Obstacle {
  id: number;
  x: number;
  y: number;
  w: number;
  h: number;
  hp: number;
  maxHp: number;
  lado: 0 | 1;
  hitFlash: number;
  kind: 'monolito' | 'cristal';
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
  ring?: boolean;
}

interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
  big?: boolean;
}

export interface ResultadoBatallaAstral {
  golpesHumano: number;
  golpesRival: number;
  ultimoGolpeador: 0 | 1;
  obstaculosRotos: number;
  vidaAstroMax: number;
}

interface AstralTennisBattleProps {
  estado: EstadoPartida;
  sonidoActivo: boolean;
  reducirAnimaciones?: boolean;
  onCartaCielo: (id: IdCarta) => void;
  onFinalizar: (resultado: ResultadoBatallaAstral) => void;
}

function crearObstaculosIniciales(): Obstacle[] {
  const obs: Obstacle[] = [];
  let id = 1;
  const ringR = 132;
  const angles = [-1.08, -0.54, 0, 0.54, 1.08];

  // Barrera de cristales interiores simétricos alrededor del Sol/Luna
  for (const lado of [0, 1] as const) {
    const sign = lado === 0 ? -1 : 1;
    angles.forEach((ang, idx) => {
      const dist = idx === 2 ? ringR - 6 : ringR + (idx === 0 || idx === 4 ? 10 : 0);
      const ox = ASTRO_X + sign * Math.cos(ang) * dist;
      const oy = ASTRO_Y + Math.sin(ang) * (dist + 30);
      const esCentro = idx === 2;
      obs.push({
        id: id++,
        x: ox,
        y: oy,
        w: esCentro ? 24 : 20,
        h: esCentro ? 64 : 50,
        hp: esCentro ? 2 : 1,
        maxHp: esCentro ? 2 : 1,
        lado,
        hitFlash: 0,
        kind: esCentro ? 'cristal' : 'monolito',
      });
    });

    // Dos pilares exteriores altos y bajos que invitan a usar ángulos y rebotes
    for (const dy of [-148, 148]) {
      obs.push({
        id: id++,
        x: ASTRO_X + sign * 242,
        y: ASTRO_Y + dy,
        w: 22,
        h: 72,
        hp: 2,
        maxHp: 2,
        lado,
        hitFlash: 0,
        kind: 'cristal',
      });
    }
  }
  return obs;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export const AstralTennisBattle: React.FC<AstralTennisBattleProps> = ({
  estado,
  sonidoActivo,
  reducirAnimaciones = false,
  onCartaCielo,
  onFinalizar,
}) => {
  const humano = estado.jugadores[0];
  const rival = estado.jugadores[1];
  const esSolarAstro = esDia(estado);
  const nombreAstro: 'Sol' | 'Luna' = esSolarAstro ? 'Sol' : 'Luna';
  const vidaAstroMax = estado.batalla?.vidaAstroMax ?? vidaAstroBatalla(estado);
  const ventajaEquinoccio: 0 | 1 = estado.batalla?.turno ?? 0;

  const colorHumano = humano.lider === 'Kopos' ? '#fbbf24' : '#38bdf8';
  const colorHumanoSoft = humano.lider === 'Kopos' ? '#fef08a' : '#bae6fd';
  const colorRival = rival.lider === 'Kopos' ? '#fbbf24' : '#38bdf8';
  const colorRivalSoft = rival.lider === 'Kopos' ? '#fef08a' : '#bae6fd';
  const colorAstro = esSolarAstro ? '#f59e0b' : '#7dd3fc';
  const colorAstroCore = esSolarAstro ? '#fef3c7' : '#f0f9ff';

  const danioCastilloPotencial = (idxGanador: 0 | 1) => {
    const j = estado.jugadores[idxGanador];
    return Math.min(
      REGLAS.maxDanioTerritorioLider,
      estadisticasLiderActual(estado).ataque + bonoFaseDeLider(estado, j)
    );
  };

  const cantAumento = humano.mano.filter((id) => id === 'aumento').length;
  const cantProteccion = humano.mano.filter((id) => id === 'proteccion').length;

  const [etapa, setEtapa] = useState<'LISTO' | 'JUGANDO' | 'EXPLOSION' | 'RESULTADO'>('LISTO');
  const [hud, setHud] = useState({
    vidaAstro: vidaAstroMax,
    golpes0: 0,
    golpes1: 0,
    energia0: 40,
    energia1: 25,
    obstaculosRestantes: 14,
    obstaculosRotos: 0,
    cometaListo0: false,
    escudoTiempo0: 0,
    gemelasActivas: false,
    ultimoGolpeador: ventajaEquinoccio,
  });

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const bgImgRef = useRef<HTMLImageElement | null>(null);
  const portraitLeftRef = useRef<HTMLImageElement | null>(null);
  const portraitRightRef = useRef<HTMLImageElement | null>(null);
  const sonidoRef = useRef(sonidoActivo);
  const reducirRef = useRef(reducirAnimaciones);
  const etapaRef = useRef<'LISTO' | 'JUGANDO' | 'EXPLOSION' | 'RESULTADO'>('LISTO');
  const faseRef = useRef(estado.fase);

  sonidoRef.current = sonidoActivo;
  reducirRef.current = reducirAnimaciones;
  faseRef.current = estado.fase;

  const gameRef = useRef({
    stars: [] as StarEntity[],
    obstacles: crearObstaculosIniciales(),
    particles: [] as Particle[],
    texts: [] as FloatingText[],
    bgStars: Array.from({ length: 78 }, (_, i) => ({
      x: ((i * 197.3) % 1) * ARENA_W,
      y: ((i * 353.7) % 1) * ARENA_H,
      r: 0.8 + ((i * 29) % 10) * 0.14,
      tw: i * 0.71,
    })),
    nextStarId: 1,
    paddleY: [ASTRO_Y, ASTRO_Y] as [number, number],
    paddleTargetY: ASTRO_Y,
    paddleRecoil: [0, 0] as [number, number],
    paddleShield: [0, 0] as [number, number],
    cometaArmado: [false, false] as [boolean, boolean],
    energia: [40, 25] as [number, number],
    golpes: [0, 0] as [number, number],
    vidaAstro: vidaAstroMax,
    obstaculosRotos: 0,
    ultimoGolpeador: ventajaEquinoccio as 0 | 1,
    astroFlash: 0,
    astroPulse: 0,
    shake: 0,
    hitStop: 0,
    explosionTimer: 0,
    aiWander: 0,
    aiTimer: 0,
    keys: { up: false, down: false },
    pointerActive: false,
    time: 0,
    lastHudSync: 0,
    flashAlpha: 0,
    starsSplitTimer: 0,
  });

  // Precarga ligera de imágenes de fondo y retratos para el lienzo
  useEffect(() => {
    const bg = new Image();
    bg.referrerPolicy = 'no-referrer';
    bg.src = ASTRAL_ARENA_BG;
    bg.onload = () => {
      bgImgRef.current = bg;
    };

    const pL = new Image();
    pL.referrerPolicy = 'no-referrer';
    pL.src = RETRATO_LIDER_MODAL[humano.lider];
    pL.onload = () => {
      portraitLeftRef.current = pL;
    };

    const pR = new Image();
    pR.referrerPolicy = 'no-referrer';
    pR.src = RETRATO_LIDER_MODAL[rival.lider];
    pR.onload = () => {
      portraitRightRef.current = pR;
    };
  }, [humano.lider, rival.lider]);

  const spawnStar = (owner: 0 | 1, extra = false, baseX?: number, baseY?: number, vyBias = 0) => {
    const g = gameRef.current;
    const dir = owner === 0 ? 1 : -1;
    const speed = extra ? 470 : 420;
    const angle = vyBias !== 0 ? vyBias : (Math.random() - 0.5) * 0.62;
    const star: StarEntity = {
      id: g.nextStarId++,
      x: baseX ?? (owner === 0 ? PADDLE_X_LEFT + 34 : PADDLE_X_RIGHT - 34),
      y: baseY ?? g.paddleY[owner],
      vx: Math.cos(angle) * speed * dir,
      vy: Math.sin(angle) * speed,
      owner,
      cometa: false,
      pierceLeft: 0,
      extra,
      life: extra ? 7.5 : 99999,
      trail: [],
      hitCooldownAstro: 0,
      hitCooldownPad: [0, 0],
    };
    g.stars.push(star);
    return star;
  };

  const spawnBurst = (
    x: number,
    y: number,
    color: string,
    count: number,
    speedMin: number,
    speedMax: number,
    withRing = false
  ) => {
    const g = gameRef.current;
    const mult = reducirRef.current ? 0.45 : 1;
    const total = Math.max(4, Math.round(count * mult));
    if (withRing) {
      g.particles.push({
        x,
        y,
        vx: 0,
        vy: 0,
        size: 16,
        color,
        alpha: 0.9,
        life: 0.42,
        maxLife: 0.42,
        ring: true,
      });
    }
    for (let i = 0; i < total; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = speedMin + Math.random() * (speedMax - speedMin);
      const maxLife = 0.35 + Math.random() * 0.45;
      g.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        size: 2.2 + Math.random() * 4.2,
        color,
        alpha: 1,
        life: maxLife,
        maxLife,
      });
    }
  };

  const spawnFloatingText = (
    x: number,
    y: number,
    text: string,
    color: string,
    big = false
  ) => {
    gameRef.current.texts.push({
      x,
      y,
      vy: big ? -58 : -44,
      text,
      color,
      life: big ? 1.15 : 0.85,
      maxLife: big ? 1.15 : 0.85,
      big,
    });
  };

  const syncHud = () => {
    const g = gameRef.current;
    setHud({
      vidaAstro: Math.max(0, Math.ceil(g.vidaAstro)),
      golpes0: g.golpes[0],
      golpes1: g.golpes[1],
      energia0: Math.round(g.energia[0]),
      energia1: Math.round(g.energia[1]),
      obstaculosRestantes: g.obstacles.filter((o) => o.hp > 0).length,
      obstaculosRotos: g.obstaculosRotos,
      cometaListo0: g.cometaArmado[0],
      escudoTiempo0: g.paddleShield[0],
      gemelasActivas: g.stars.some((s) => s.extra),
      ultimoGolpeador: g.ultimoGolpeador,
    });
  };

  const iniciarDuelo = () => {
    if (etapaRef.current !== 'LISTO') return;
    const g = gameRef.current;
    g.stars = [];
    spawnStar(ventajaEquinoccio, false, undefined, ASTRO_Y - 12, -0.22);
    etapaRef.current = 'JUGANDO';
    setEtapa('JUGANDO');
    reproducirSonido('fase', sonidoRef.current);
    syncHud();
  };

  const activarCometa = (jugador: 0 | 1, gratis = false) => {
    const g = gameRef.current;
    if (etapaRef.current !== 'JUGANDO') return;
    if (!gratis && g.energia[jugador] < COSTO_COMETA) return;
    if (!gratis) g.energia[jugador] = Math.max(0, g.energia[jugador] - COSTO_COMETA);

    // Si hay una estrella del jugador en vuelo, la convierte en Cometa inmediato; además arma el próximo golpe.
    let potenciadas = 0;
    for (const s of g.stars) {
      if (s.owner === jugador && !s.cometa) {
        s.cometa = true;
        s.pierceLeft = 1;
        const mag = Math.hypot(s.vx, s.vy);
        const target = Math.min(MAX_SPEED, Math.max(mag * 1.38, 620));
        if (mag > 1) {
          s.vx = (s.vx / mag) * target;
          s.vy = (s.vy / mag) * target;
        }
        spawnBurst(s.x, s.y, jugador === 0 ? colorHumanoSoft : colorRivalSoft, 14, 70, 210, true);
        potenciadas += 1;
      }
    }
    if (potenciadas === 0) {
      g.cometaArmado[jugador] = true;
    }
    reproducirSonido('poder_astral', sonidoRef.current);
    spawnFloatingText(
      jugador === 0 ? PADDLE_X_LEFT + 76 : PADDLE_X_RIGHT - 76,
      g.paddleY[jugador] - 46,
      potenciadas > 0 ? '¡COMETA!' : 'Cometa listo',
      jugador === 0 ? colorHumanoSoft : colorRivalSoft,
      true
    );
    syncHud();
  };

  const activarGemelas = (jugador: 0 | 1) => {
    const g = gameRef.current;
    if (etapaRef.current !== 'JUGANDO') return;
    if (g.energia[jugador] < COSTO_GEMELAS) return;
    if (g.stars.length >= 3) return;
    g.energia[jugador] = Math.max(0, g.energia[jugador] - COSTO_GEMELAS);

    const base = g.stars[0];
    const bx = base ? base.x : jugador === 0 ? PADDLE_X_LEFT + 34 : PADDLE_X_RIGHT - 34;
    const by = base ? base.y : g.paddleY[jugador];
    const vyDir = base && base.vy > 0 ? -0.42 : 0.42;
    const extra = spawnStar(jugador, true, bx, by, vyDir);
    extra.cometa = false;
    g.starsSplitTimer = 7.5;
    spawnBurst(bx, by, jugador === 0 ? colorHumano : colorRival, 18, 60, 240, true);
    reproducirSonido('poder_astral', sonidoRef.current);
    spawnFloatingText(bx, by - 26, '¡ESTRELLA GEMELA!', jugador === 0 ? colorHumanoSoft : colorRivalSoft, true);
    syncHud();
  };

  const activarEscudo = (jugador: 0 | 1, gratis = false) => {
    const g = gameRef.current;
    if (etapaRef.current !== 'JUGANDO') return;
    if (!gratis && g.energia[jugador] < COSTO_ESCUDO) return;
    if (!gratis) g.energia[jugador] = Math.max(0, g.energia[jugador] - COSTO_ESCUDO);
    g.paddleShield[jugador] = 6.5;
    const px = jugador === 0 ? PADDLE_X_LEFT : PADDLE_X_RIGHT;
    spawnBurst(px, g.paddleY[jugador], jugador === 0 ? colorHumanoSoft : colorRivalSoft, 16, 40, 170, true);
    reproducirSonido('escudo', sonidoRef.current);
    spawnFloatingText(
      jugador === 0 ? px + 76 : px - 76,
      g.paddleY[jugador] - 58,
      '¡TRAMPOLÍN +!',
      jugador === 0 ? colorHumanoSoft : colorRivalSoft
    );
    syncHud();
  };

  const usarSobrecargaCarta = (id: 'aumento' | 'proteccion') => {
    if (etapaRef.current !== 'JUGANDO') return;
    if (id === 'aumento' && cantAumento > 0) {
      onCartaCielo('aumento');
      gameRef.current.energia[0] = Math.min(100, gameRef.current.energia[0] + 45);
      activarCometa(0, true);
    } else if (id === 'proteccion' && cantProteccion > 0) {
      onCartaCielo('proteccion');
      gameRef.current.energia[0] = Math.min(100, gameRef.current.energia[0] + 35);
      activarEscudo(0, true);
    }
  };

  // Teclas de control: W/S o Flechas, Q/1 Cometa, E/2 Gemelas, Espacio/3 Escudo, Enter para iniciar
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (k === 'arrowup' || k === 'w') {
        e.preventDefault();
        gameRef.current.keys.up = true;
        gameRef.current.pointerActive = false;
      } else if (k === 'arrowdown' || k === 's') {
        e.preventDefault();
        gameRef.current.keys.down = true;
        gameRef.current.pointerActive = false;
      } else if (k === 'enter' && etapaRef.current === 'LISTO') {
        e.preventDefault();
        iniciarDuelo();
      } else if (k === 'q' || k === '1') {
        activarCometa(0);
      } else if (k === 'e' || k === '2') {
        activarGemelas(0);
      } else if (k === ' ' || k === '3') {
        e.preventDefault();
        activarEscudo(0);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (k === 'arrowup' || k === 'w') gameRef.current.keys.up = false;
      if (k === 'arrowdown' || k === 's') gameRef.current.keys.down = false;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  });

  // Bucle principal de física y renderizado a 60fps
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = ARENA_W * dpr;
      canvas.height = ARENA_H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    let rafId = 0;
    let lastTime = performance.now();

    const triggerAstroExplosion = () => {
      const g = gameRef.current;
      etapaRef.current = 'EXPLOSION';
      setEtapa('EXPLOSION');
      g.explosionTimer = reducirRef.current ? 1.15 : 2.15;
      g.flashAlpha = 0.92;
      g.shake = reducirRef.current ? 6 : 22;
      g.stars = [];
      spawnBurst(ASTRO_X, ASTRO_Y, colorAstroCore, 52, 80, 480, true);
      spawnBurst(ASTRO_X, ASTRO_Y, colorAstro, 58, 120, 560, true);
      spawnBurst(ASTRO_X, ASTRO_Y, '#ffffff', 32, 40, 320, false);
      reproducirSonido('explosion_astro', sonidoRef.current);
      syncHud();
    };

    const hitAstro = (star: StarEntity) => {
      const g = gameRef.current;
      const owner = star.owner;
      const impactos = star.cometa ? 2 : 1;
      const aplicados = Math.min(g.vidaAstro, impactos);
      g.vidaAstro = Math.max(0, g.vidaAstro - aplicados);
      g.golpes[owner] += aplicados;
      g.ultimoGolpeador = owner;
      g.energia[owner] = Math.min(100, g.energia[owner] + 12 * aplicados);
      g.astroFlash = 1;
      g.astroPulse = 1;
      g.shake = Math.max(g.shake, reducirRef.current ? 3 : star.cometa ? 12 : 7);
      g.hitStop = reducirRef.current ? 0 : star.cometa ? 0.045 : 0.025;

      const color = owner === 0 ? colorHumanoSoft : colorRivalSoft;
      spawnBurst(star.x, star.y, color, star.cometa ? 26 : 16, 70, 290, true);
      spawnFloatingText(
        ASTRO_X + (owner === 0 ? -18 : 18) + (Math.random() - 0.5) * 20,
        ASTRO_Y - ASTRO_RADIUS - 12,
        `+${aplicados}`,
        color,
        true
      );
      reproducirSonido('golpe_astro', sonidoRef.current);

      // El cometa se consume al impactar al astro
      star.cometa = false;
      star.pierceLeft = 0;

      if (g.vidaAstro <= 0) {
        triggerAstroExplosion();
        return;
      }
      syncHud();
    };

    const update = (rawDt: number) => {
      const g = gameRef.current;
      const dt = Math.min(0.032, rawDt);
      g.time += dt;

      if (g.hitStop > 0) {
        g.hitStop = Math.max(0, g.hitStop - dt);
        return;
      }

      g.shake = Math.max(0, g.shake - dt * 34);
      g.flashAlpha = Math.max(0, g.flashAlpha - dt * 1.15);
      g.astroFlash = Math.max(0, g.astroFlash - dt * 3.8);
      g.astroPulse = Math.max(0, g.astroPulse - dt * 2.8);
      g.paddleRecoil[0] = Math.max(0, g.paddleRecoil[0] - dt * 6);
      g.paddleRecoil[1] = Math.max(0, g.paddleRecoil[1] - dt * 6);

      // Actualiza partículas y textos flotantes en todas las etapas
      for (let i = g.particles.length - 1; i >= 0; i--) {
        const p = g.particles[i];
        p.life -= dt;
        if (p.life <= 0) {
          g.particles.splice(i, 1);
          continue;
        }
        if (p.ring) {
          p.size += dt * (etapaRef.current === 'EXPLOSION' ? 380 : 190);
          p.alpha = p.life / p.maxLife;
        } else {
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.vx *= 0.96;
          p.vy *= 0.96;
          p.alpha = p.life / p.maxLife;
        }
      }

      for (let i = g.texts.length - 1; i >= 0; i--) {
        const t = g.texts[i];
        t.life -= dt;
        if (t.life <= 0) {
          g.texts.splice(i, 1);
          continue;
        }
        t.y += t.vy * dt;
        t.vy *= 0.94;
      }

      for (const o of g.obstacles) {
        if (o.hitFlash > 0) o.hitFlash = Math.max(0, o.hitFlash - dt * 5);
      }

      if (etapaRef.current === 'EXPLOSION') {
        g.explosionTimer -= dt;
        if (Math.random() < (reducirRef.current ? 0.12 : 0.35) && g.explosionTimer > 0.6) {
          spawnBurst(
            ASTRO_X + (Math.random() - 0.5) * 90,
            ASTRO_Y + (Math.random() - 0.5) * 90,
            Math.random() < 0.5 ? colorAstro : colorAstroCore,
            6,
            40,
            240
          );
        }
        if (g.explosionTimer <= 0) {
          etapaRef.current = 'RESULTADO';
          setEtapa('RESULTADO');
          syncHud();
        }
        return;
      }

      if (etapaRef.current !== 'JUGANDO') return;

      // Energía pasiva y duraciones de escudo
      g.energia[0] = Math.min(100, g.energia[0] + dt * 6.8);
      g.energia[1] = Math.min(100, g.energia[1] + dt * (5.4 + faseRef.current * 0.7));
      g.paddleShield[0] = Math.max(0, g.paddleShield[0] - dt);
      g.paddleShield[1] = Math.max(0, g.paddleShield[1] - dt);

      // Movimiento humano (teclado o puntero)
      const padH0 = g.paddleShield[0] > 0 ? PADDLE_BOOST_H : PADDLE_BASE_H;
      const keySpeed = 520;
      if (g.keys.up) g.paddleTargetY = g.paddleY[0] - keySpeed * dt;
      if (g.keys.down) g.paddleTargetY = g.paddleY[0] + keySpeed * dt;
      g.paddleTargetY = clamp(g.paddleTargetY, padH0 / 2 + 12, ARENA_H - padH0 / 2 - 12);
      g.paddleY[0] += (g.paddleTargetY - g.paddleY[0]) * Math.min(1, dt * (g.pointerActive ? 22 : 28));

      // IA rival (escala suavemente según fase, con reacción orgánica y uso de poderes)
      const padH1 = g.paddleShield[1] > 0 ? PADDLE_BOOST_H : PADDLE_BASE_H;
      g.aiTimer -= dt;
      if (g.aiTimer <= 0) {
        g.aiTimer = 0.42;
        g.aiWander = (Math.random() - 0.5) * Math.max(22, 56 - faseRef.current * 10);
        // IA ocasionalmente activa poderes
        if (g.energia[1] >= COSTO_COMETA && Math.random() < 0.36) {
          activarCometa(1);
        } else if (g.energia[1] >= COSTO_ESCUDO && g.paddleShield[1] <= 0 && Math.random() < 0.24) {
          activarEscudo(1);
        } else if (g.energia[1] >= COSTO_GEMELAS && g.stars.length < 2 && Math.random() < 0.22) {
          activarGemelas(1);
        }
      }

      let tracked = g.stars[0] ?? null;
      let bestScore = Infinity;
      for (const s of g.stars) {
        const dist = s.vx > 0 ? PADDLE_X_RIGHT - s.x : (PADDLE_X_RIGHT - s.x) + 460;
        if (dist < bestScore) {
          bestScore = dist;
          tracked = s;
        }
      }
      const aiTarget = tracked ? tracked.y + g.aiWander : ASTRO_Y;
      const aiSpeed = 290 + faseRef.current * 36;
      const diff = aiTarget - g.paddleY[1];
      g.paddleY[1] += clamp(diff, -aiSpeed * dt, aiSpeed * dt);
      g.paddleY[1] = clamp(g.paddleY[1], padH1 / 2 + 12, ARENA_H - padH1 / 2 - 12);

      // Actualización de estrellas (bola Tennis for Two)
      for (let i = g.stars.length - 1; i >= 0; i--) {
        const s = g.stars[i];
        s.hitCooldownAstro = Math.max(0, s.hitCooldownAstro - dt);
        s.hitCooldownPad[0] = Math.max(0, s.hitCooldownPad[0] - dt);
        s.hitCooldownPad[1] = Math.max(0, s.hitCooldownPad[1] - dt);

        if (s.extra) {
          s.life -= dt;
          if (s.life <= 0) {
            spawnBurst(s.x, s.y, '#e2e8f0', 10, 30, 120);
            g.stars.splice(i, 1);
            continue;
          }
        }

        // Gravedad ligera estilo Tennis for Two
        s.vy += GRAVITY * dt;
        const speed = Math.hypot(s.vx, s.vy);
        const cap = s.cometa ? MAX_SPEED + 80 : MAX_SPEED;
        if (speed > cap) {
          s.vx = (s.vx / speed) * cap;
          s.vy = (s.vy / speed) * cap;
        } else if (speed < MIN_SPEED) {
          s.vx = (s.vx / Math.max(speed, 1)) * MIN_SPEED;
          s.vy = (s.vy / Math.max(speed, 1)) * MIN_SPEED;
        }

        s.x += s.vx * dt;
        s.y += s.vy * dt;

        // Estela brillante
        s.trail.push({ x: s.x, y: s.y, cometa: s.cometa });
        if (s.trail.length > (s.cometa ? 22 : 14)) s.trail.shift();

        // Rebote elástico en techo y suelo
        if (s.y - STAR_RADIUS < 12) {
          s.y = 12 + STAR_RADIUS;
          s.vy = Math.abs(s.vy) * 0.96;
          spawnBurst(s.x, 12, s.owner === 0 ? colorHumanoSoft : colorRivalSoft, 6, 30, 110);
        } else if (s.y + STAR_RADIUS > ARENA_H - 12) {
          s.y = ARENA_H - 12 - STAR_RADIUS;
          s.vy = -Math.abs(s.vy) * 0.96;
          spawnBurst(s.x, ARENA_H - 12, s.owner === 0 ? colorHumanoSoft : colorRivalSoft, 6, 30, 110);
        }

        // Campo de fuerza exterior atrás de cada trampolín (no se corta el duelo; el rival gana posesión)
        if (s.x - STAR_RADIUS < 14) {
          s.x = 14 + STAR_RADIUS;
          s.vx = Math.abs(s.vx) * 0.92;
          s.owner = 1;
          s.cometa = false;
          spawnBurst(16, s.y, colorRival, 10, 40, 150);
        } else if (s.x + STAR_RADIUS > ARENA_W - 14) {
          s.x = ARENA_W - 14 - STAR_RADIUS;
          s.vx = -Math.abs(s.vx) * 0.92;
          s.owner = 0;
          s.cometa = false;
          spawnBurst(ARENA_W - 16, s.y, colorHumano, 10, 40, 150);
        }

        // Colisión con trampolines Legendarios (Jugador 0 izquierda, Rival 1 derecha)
        for (const pIdx of [0, 1] as const) {
          if (s.hitCooldownPad[pIdx] > 0) continue;
          const px = pIdx === 0 ? PADDLE_X_LEFT : PADDLE_X_RIGHT;
          const py = g.paddleY[pIdx];
          const ph = g.paddleShield[pIdx] > 0 ? PADDLE_BOOST_H : PADDLE_BASE_H;
          const movingToward = pIdx === 0 ? s.vx < 0 : s.vx > 0;
          if (!movingToward) continue;

          if (
            Math.abs(s.x - px) <= PADDLE_W / 2 + STAR_RADIUS + 4 &&
            Math.abs(s.y - py) <= ph / 2 + STAR_RADIUS + 2
          ) {
            const rel = clamp((s.y - py) / (ph / 2), -1, 1);
            let outAngle = rel * 0.78;
            // El escudo imanta ligeramente hacia el centro (Sol/Luna) para tiros limpios
            if (g.paddleShield[pIdx] > 0) {
              const toAstroAngle = Math.atan2(ASTRO_Y - s.y, (pIdx === 0 ? 1 : -1) * (ASTRO_X - s.x));
              outAngle = outAngle * 0.45 + clamp(toAstroAngle, -0.58, 0.58) * 0.55;
            }
            const boostSpeed = Math.min(
              MAX_SPEED,
              Math.max(MIN_SPEED + 70, Math.hypot(s.vx, s.vy) * 1.08)
            );
            const dir = pIdx === 0 ? 1 : -1;
            s.x = px + dir * (PADDLE_W / 2 + STAR_RADIUS + 6);
            s.vx = Math.cos(outAngle) * boostSpeed * dir;
            s.vy = Math.sin(outAngle) * boostSpeed;
            s.owner = pIdx;
            s.hitCooldownPad[pIdx] = 0.14;
            g.paddleRecoil[pIdx] = 1;
            g.energia[pIdx] = Math.min(100, g.energia[pIdx] + 7);

            if (g.cometaArmado[pIdx]) {
              g.cometaArmado[pIdx] = false;
              s.cometa = true;
              s.pierceLeft = 1;
              s.vx *= 1.32;
              s.vy *= 1.24;
              spawnFloatingText(px + dir * 48, py - 24, '¡COMETA!', pIdx === 0 ? colorHumanoSoft : colorRivalSoft, true);
            }

            spawnBurst(s.x, s.y, pIdx === 0 ? colorHumanoSoft : colorRivalSoft, 12, 50, 200, true);
            reproducirSonido('bounce_astral', sonidoRef.current);
          }
        }

        // Colisión con obstáculos destructibles
        for (const o of g.obstacles) {
          if (o.hp <= 0) continue;
          const closestX = clamp(s.x, o.x - o.w / 2, o.x + o.w / 2);
          const closestY = clamp(s.y, o.y - o.h / 2, o.y + o.h / 2);
          const dx = s.x - closestX;
          const dy = s.y - closestY;
          if (dx * dx + dy * dy <= STAR_RADIUS * STAR_RADIUS) {
            const dmg = s.cometa ? 2 : 1;
            o.hp = Math.max(0, o.hp - dmg);
            o.hitFlash = 1;

            if (o.hp <= 0) {
              g.obstaculosRotos += 1;
              g.energia[s.owner] = Math.min(100, g.energia[s.owner] + 10);
              spawnBurst(o.x, o.y, o.kind === 'cristal' ? '#bae6fd' : '#fcd34d', 18, 60, 260, true);
              reproducirSonido('obstaculo_roto', sonidoRef.current);
            } else {
              spawnBurst(closestX, closestY, '#e2e8f0', 8, 40, 140);
              reproducirSonido('bounce_astral', sonidoRef.current);
            }

            if (s.cometa && s.pierceLeft > 0) {
              s.pierceLeft -= 1;
              spawnFloatingText(o.x, o.y - 16, '¡Perfora!', colorAstroCore);
            } else {
              const overlapX = o.w / 2 + STAR_RADIUS - Math.abs(s.x - o.x);
              const overlapY = o.h / 2 + STAR_RADIUS - Math.abs(s.y - o.y);
              if (overlapX < overlapY) {
                s.vx = -s.vx;
                s.x += (s.x < o.x ? -1 : 1) * (overlapX + 2);
              } else {
                s.vy = -s.vy;
                s.y += (s.y < o.y ? -1 : 1) * (overlapY + 2);
              }
            }
            break;
          }
        }

        // Colisión con el Sol / Luna central
        if (s.hitCooldownAstro <= 0) {
          const dx = s.x - ASTRO_X;
          const dy = s.y - ASTRO_Y;
          const minDist = ASTRO_RADIUS + STAR_RADIUS;
          const distSq = dx * dx + dy * dy;
          if (distSq <= minDist * minDist) {
            const dist = Math.max(1, Math.sqrt(distSq));
            const nx = dx / dist;
            const ny = dy / dist;
            const dot = s.vx * nx + s.vy * ny;
            s.vx = (s.vx - 2 * dot * nx) * 1.03;
            s.vy = (s.vy - 2 * dot * ny) * 1.03;
            s.x = ASTRO_X + nx * (minDist + 3);
            s.y = ASTRO_Y + ny * (minDist + 3);
            s.hitCooldownAstro = 0.22;
            hitAstro(s);
            if (etapaRef.current !== 'JUGANDO') return;
          }
        }
      }

      if (g.time - g.lastHudSync > 0.08) {
        g.lastHudSync = g.time;
        syncHud();
      }
    };

    const drawStarShape = (
      x: number,
      y: number,
      outerR: number,
      innerR: number,
      rot: number,
      fill: string,
      glow: string
    ) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.shadowColor = glow;
      ctx.shadowBlur = 18;
      ctx.fillStyle = fill;
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = (i * Math.PI) / 5;
        const r = i % 2 === 0 ? outerR : innerR;
        if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    };

    const drawPaddle = (pIdx: 0 | 1) => {
      const g = gameRef.current;
      const x = pIdx === 0 ? PADDLE_X_LEFT : PADDLE_X_RIGHT;
      const y = g.paddleY[pIdx];
      const shield = g.paddleShield[pIdx] > 0;
      const ph = shield ? PADDLE_BOOST_H : PADDLE_BASE_H;
      const recoil = g.paddleRecoil[pIdx] * (pIdx === 0 ? -9 : 9);
      const col = pIdx === 0 ? colorHumano : colorRival;
      const colSoft = pIdx === 0 ? colorHumanoSoft : colorRivalSoft;
      const img = pIdx === 0 ? portraitLeftRef.current : portraitRightRef.current;
      const dir = pIdx === 0 ? 1 : -1;

      ctx.save();
      ctx.translate(x + recoil, y);

      // Medallón del Legendario detrás del trampolín
      const portX = -dir * 30;
      ctx.save();
      ctx.beginPath();
      ctx.arc(portX, 0, 22, 0, Math.PI * 2);
      ctx.fillStyle = '#070b18';
      ctx.fill();
      ctx.clip();
      if (img) {
        if ((pIdx === 0 && humano.lider === 'Neevas') || (pIdx === 1 && rival.lider === 'Kopos')) {
          ctx.translate(portX, 0);
          ctx.scale(-1, 1);
          ctx.drawImage(img, -22, -22, 44, 44);
        } else {
          ctx.drawImage(img, portX - 22, -22, 44, 44);
        }
      }
      ctx.restore();
      ctx.strokeStyle = col;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(portX, 0, 22, 0, Math.PI * 2);
      ctx.stroke();

      // Arco elástico de trampolín astral
      ctx.shadowColor = col;
      ctx.shadowBlur = shield ? 28 : g.cometaArmado[pIdx] ? 24 : 16;
      const curve = dir * (16 + g.paddleRecoil[pIdx] * 10);

      // Cuerda trasera luminosa
      ctx.strokeStyle = `${col}88`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-dir * 4, -ph / 2);
      ctx.lineTo(-dir * 4, ph / 2);
      ctx.stroke();

      // Superficie curva de rebote
      const grad = ctx.createLinearGradient(0, -ph / 2, 0, ph / 2);
      grad.addColorStop(0, col);
      grad.addColorStop(0.5, g.cometaArmado[pIdx] ? '#ffffff' : colSoft);
      grad.addColorStop(1, col);
      ctx.strokeStyle = grad;
      ctx.lineWidth = shield ? 10 : 8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-dir * 2, -ph / 2);
      ctx.quadraticCurveTo(curve, 0, -dir * 2, ph / 2);
      ctx.stroke();

      // Anillo de escudo extra cuando el poder está activo
      if (shield) {
        ctx.strokeStyle = `${colSoft}aa`;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(dir * 8, -ph / 2 - 4);
        ctx.quadraticCurveTo(curve + dir * 12, 0, dir * 8, ph / 2 + 4);
        ctx.stroke();
      }
      ctx.restore();
    };

    const drawAstroCore = () => {
      const g = gameRef.current;
      if (etapaRef.current === 'EXPLOSION' || etapaRef.current === 'RESULTADO') {
        // Resto incandescente / nebulosa tras explotar
        if (etapaRef.current === 'EXPLOSION') {
          const glowR = 90 + (1 - clamp(g.explosionTimer / 2.1, 0, 1)) * 180;
          const rg = ctx.createRadialGradient(ASTRO_X, ASTRO_Y, 6, ASTRO_X, ASTRO_Y, glowR);
          rg.addColorStop(0, 'rgba(255,255,255,0.7)');
          rg.addColorStop(0.35, esSolarAstro ? 'rgba(251,191,36,0.42)' : 'rgba(56,189,248,0.42)');
          rg.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = rg;
          ctx.beginPath();
          ctx.arc(ASTRO_X, ASTRO_Y, glowR, 0, Math.PI * 2);
          ctx.fill();
        }
        return;
      }

      const pct = clamp(g.vidaAstro / vidaAstroMax, 0, 1);
      const pulse = 1 + Math.sin(g.time * 4) * 0.03 + g.astroPulse * 0.14;
      const r = ASTRO_RADIUS * pulse;

      // Corona / Aura
      const coronaR = r * (2.15 + (1 - pct) * 0.45);
      const corona = ctx.createRadialGradient(ASTRO_X, ASTRO_Y, r * 0.4, ASTRO_X, ASTRO_Y, coronaR);
      if (esSolarAstro) {
        corona.addColorStop(0, 'rgba(254, 243, 199, 0.92)');
        corona.addColorStop(0.34, 'rgba(245, 158, 11, 0.48)');
        corona.addColorStop(0.7, 'rgba(217, 119, 6, 0.12)');
        corona.addColorStop(1, 'rgba(0,0,0,0)');
      } else {
        corona.addColorStop(0, 'rgba(240, 249, 255, 0.92)');
        corona.addColorStop(0.35, 'rgba(56, 189, 248, 0.46)');
        corona.addColorStop(0.7, 'rgba(30, 58, 138, 0.16)');
        corona.addColorStop(1, 'rgba(0,0,0,0)');
      }
      ctx.fillStyle = corona;
      ctx.beginPath();
      ctx.arc(ASTRO_X, ASTRO_Y, coronaR, 0, Math.PI * 2);
      ctx.fill();

      // Anillos astrolábicos giratorios
      ctx.save();
      ctx.translate(ASTRO_X, ASTRO_Y);
      ctx.rotate(g.time * 0.35);
      ctx.strokeStyle = esSolarAstro ? 'rgba(253,224,71,0.34)' : 'rgba(186,230,253,0.34)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([8, 10]);
      ctx.beginPath();
      ctx.arc(0, 0, r + 18, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      // Esfera del Sol o la Luna
      ctx.save();
      const sphere = ctx.createRadialGradient(
        ASTRO_X - r * 0.25,
        ASTRO_Y - r * 0.28,
        r * 0.12,
        ASTRO_X,
        ASTRO_Y,
        r
      );
      if (g.astroFlash > 0.25) {
        sphere.addColorStop(0, '#ffffff');
        sphere.addColorStop(1, colorAstroCore);
      } else if (esSolarAstro) {
        sphere.addColorStop(0, '#fffbeb');
        sphere.addColorStop(0.45, '#fbbf24');
        sphere.addColorStop(0.85, '#d97706');
        sphere.addColorStop(1, '#92400e');
      } else {
        sphere.addColorStop(0, '#f8fafc');
        sphere.addColorStop(0.48, '#bae6fd');
        sphere.addColorStop(0.85, '#3b82f6');
        sphere.addColorStop(1, '#1e3a8a');
      }
      ctx.fillStyle = sphere;
      ctx.beginPath();
      ctx.arc(ASTRO_X, ASTRO_Y, r, 0, Math.PI * 2);
      ctx.fill();

      // Cráteres sutiles si es Luna
      if (!esSolarAstro && g.astroFlash <= 0.25) {
        ctx.fillStyle = 'rgba(30,58,138,0.22)';
        ctx.beginPath();
        ctx.arc(ASTRO_X - 18, ASTRO_Y - 12, 9, 0, Math.PI * 2);
        ctx.arc(ASTRO_X + 14, ASTRO_Y + 14, 12, 0, Math.PI * 2);
        ctx.arc(ASTRO_X + 16, ASTRO_Y - 16, 6, 0, Math.PI * 2);
        ctx.fill();
      }

      // Grietas luminosas a medida que pierde vida
      if (pct < 0.78) {
        const crackCount = pct < 0.25 ? 6 : pct < 0.5 ? 4 : 2;
        ctx.strokeStyle = esSolarAstro ? '#fffbeb' : '#ffffff';
        ctx.lineWidth = 2.2;
        for (let c = 0; c < crackCount; c++) {
          const ang = (c / 6) * Math.PI * 2 + 0.4;
          ctx.beginPath();
          ctx.moveTo(ASTRO_X + Math.cos(ang) * (r * 0.18), ASTRO_Y + Math.sin(ang) * (r * 0.18));
          ctx.lineTo(
            ASTRO_X + Math.cos(ang + 0.2) * (r * 0.56),
            ASTRO_Y + Math.sin(ang + 0.2) * (r * 0.56)
          );
          ctx.lineTo(ASTRO_X + Math.cos(ang - 0.12) * (r * 0.94), ASTRO_Y + Math.sin(ang - 0.12) * (r * 0.94));
          ctx.stroke();
        }
      }

      // Anillo de resistencia del astro
      ctx.strokeStyle = 'rgba(5,8,20,0.65)';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(ASTRO_X, ASTRO_Y, r + 9, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = pct > 0.45 ? colorAstroCore : pct > 0.2 ? '#fbbf24' : '#fb7185';
      ctx.lineWidth = 4.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(ASTRO_X, ASTRO_Y, r + 9, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * pct);
      ctx.stroke();

      // Número de impactos restantes sobre el Sol/Luna
      ctx.fillStyle = '#070b18';
      ctx.font = '700 28px "Cinzel", Georgia, serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(Math.ceil(g.vidaAstro)), ASTRO_X, ASTRO_Y + 1);
      ctx.font = '600 10px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = 'rgba(7,11,24,0.78)';
      ctx.fillText(nombreAstro.toUpperCase(), ASTRO_X, ASTRO_Y + 23);
      ctx.restore();
    };

    const draw = () => {
      const g = gameRef.current;
      ctx.save();

      if (g.shake > 0.3 && !reducirRef.current) {
        const sx = (Math.random() - 0.5) * g.shake;
        const sy = (Math.random() - 0.5) * g.shake;
        ctx.translate(sx, sy);
      }

      // Fondo espacial profundo + arte celestial sutil
      ctx.fillStyle = '#050814';
      ctx.fillRect(0, 0, ARENA_W, ARENA_H);
      if (bgImgRef.current) {
        ctx.save();
        ctx.globalAlpha = 0.42;
        ctx.drawImage(bgImgRef.current, 0, 0, ARENA_W, ARENA_H);
        ctx.restore();
      }
      const vignette = ctx.createRadialGradient(
        ASTRO_X,
        ASTRO_Y,
        90,
        ASTRO_X,
        ASTRO_Y,
        ARENA_W * 0.62
      );
      vignette.addColorStop(
        0,
        esSolarAstro ? 'rgba(245,158,11,0.16)' : 'rgba(56,189,248,0.16)'
      );
      vignette.addColorStop(1, 'rgba(3,5,14,0.78)');
      ctx.fillStyle = vignette;
      ctx.fillRect(0, 0, ARENA_W, ARENA_H);

      // Campo de estrellas titilantes
      for (const st of g.bgStars) {
        const a = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(g.time * 1.9 + st.tw));
        ctx.fillStyle = `rgba(241,245,249,${a.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Líneas finas de cancha Tennis for Two
      ctx.strokeStyle = 'rgba(255,255,255,0.14)';
      ctx.lineWidth = 2;
      ctx.strokeRect(12, 12, ARENA_W - 24, ARENA_H - 24);

      ctx.save();
      ctx.setLineDash([7, 9]);
      ctx.strokeStyle = 'rgba(253,230,138,0.16)';
      ctx.beginPath();
      ctx.moveTo(ASTRO_X, 16);
      ctx.lineTo(ASTRO_X, ARENA_H - 16);
      ctx.stroke();
      ctx.restore();

      // Líneas sutiles de zona de trampolines
      ctx.strokeStyle = `${colorHumano}2a`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(PADDLE_X_LEFT + 18, 16);
      ctx.lineTo(PADDLE_X_LEFT + 18, ARENA_H - 16);
      ctx.stroke();

      ctx.strokeStyle = `${colorRival}2a`;
      ctx.beginPath();
      ctx.moveTo(PADDLE_X_RIGHT - 18, 16);
      ctx.lineTo(PADDLE_X_RIGHT - 18, ARENA_H - 16);
      ctx.stroke();

      // Obstáculos destructibles (monolitos / cristales)
      for (const o of g.obstacles) {
        if (o.hp <= 0) continue;
        ctx.save();
        ctx.translate(o.x, o.y);
        const rx = -o.w / 2;
        const ry = -o.h / 2;
        const isCristal = o.kind === 'cristal';

        const og = ctx.createLinearGradient(rx, ry, rx + o.w, ry + o.h);
        if (o.hitFlash > 0.2) {
          og.addColorStop(0, '#ffffff');
          og.addColorStop(1, '#fef08a');
        } else if (isCristal) {
          og.addColorStop(0, '#e0f2fe');
          og.addColorStop(0.55, '#38bdf8');
          og.addColorStop(1, '#1e3a8a');
        } else {
          og.addColorStop(0, '#fde68a');
          og.addColorStop(0.55, '#b45309');
          og.addColorStop(1, '#451a03');
        }

        ctx.shadowColor = isCristal ? '#38bdf8' : '#f59e0b';
        ctx.shadowBlur = o.hp === o.maxHp ? 10 : 6;
        ctx.fillStyle = og;
        ctx.beginPath();
        ctx.roundRect(rx, ry, o.w, o.h, 6);
        ctx.fill();

        ctx.strokeStyle = o.hp < o.maxHp ? '#ffffff' : 'rgba(255,255,255,0.48)';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        // Grietas visibles cuando queda 1 PV de 2
        if (o.hp < o.maxHp) {
          ctx.strokeStyle = '#070b18';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(rx + 3, -10);
          ctx.lineTo(0, 2);
          ctx.lineTo(rx + o.w - 3, 12);
          ctx.moveTo(0, 2);
          ctx.lineTo(rx + o.w - 4, -14);
          ctx.stroke();
        }
        ctx.restore();
      }

      // Sol o Luna central
      drawAstroCore();

      // Trampolines de ambos Legendarios
      drawPaddle(0);
      drawPaddle(1);

      // Estrellas en vuelo con estela luminosa
      for (const s of g.stars) {
        const col = s.owner === 0 ? colorHumano : colorRival;
        const soft = s.owner === 0 ? colorHumanoSoft : colorRivalSoft;

        for (let t = 0; t < s.trail.length; t++) {
          const pt = s.trail[t];
          const frac = (t + 1) / s.trail.length;
          ctx.fillStyle = pt.cometa ? '#fde047' : col;
          ctx.globalAlpha = frac * (pt.cometa ? 0.56 : 0.34);
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, STAR_RADIUS * frac * (pt.cometa ? 1.15 : 0.86), 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;

        drawStarShape(
          s.x,
          s.y,
          s.cometa ? STAR_RADIUS + 6 : STAR_RADIUS + 2.5,
          s.cometa ? STAR_RADIUS * 0.65 : STAR_RADIUS * 0.52,
          g.time * (s.cometa ? 9 : 4.2),
          s.cometa ? '#ffffff' : soft,
          s.cometa ? '#fde047' : col
        );
      }

      // Partículas y ondas
      for (const p of g.particles) {
        ctx.save();
        ctx.globalAlpha = clamp(p.alpha, 0, 1);
        if (p.ring) {
          ctx.strokeStyle = p.color;
          ctx.lineWidth = 3.5;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.stroke();
        } else {
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // Textos flotantes de impacto y poderes
      for (const t of g.texts) {
        ctx.save();
        ctx.globalAlpha = clamp(t.life / t.maxLife, 0, 1);
        ctx.font = t.big
          ? '700 22px "Cinzel", Georgia, serif'
          : '700 15px "Plus Jakarta Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = 'rgba(0,0,0,0.75)';
        ctx.fillText(t.text, t.x + 1.5, t.y + 1.5);
        ctx.fillStyle = t.color;
        ctx.fillText(t.text, t.x, t.y);
        ctx.restore();
      }

      // Destello blanco de explosión del astro
      if (g.flashAlpha > 0.01) {
        ctx.fillStyle = `rgba(255,252,235,${g.flashAlpha.toFixed(3)})`;
        ctx.fillRect(0, 0, ARENA_W, ARENA_H);
      }

      ctx.restore();
    };

    const tick = (now: number) => {
      const dt = (now - lastTime) / 1000;
      lastTime = now;
      update(dt);
      draw();
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, [colorAstro, colorAstroCore, colorHumano, colorHumanoSoft, colorRival, colorRivalSoft, esSolarAstro, nombreAstro, vidaAstroMax]);

  const moverTrampolinDesdePuntero = (clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    if (rect.height <= 0) return;
    const y = ((clientY - rect.top) / rect.height) * ARENA_H;
    gameRef.current.paddleTargetY = y;
    gameRef.current.pointerActive = true;
  };

  const pctAstro = Math.max(0, Math.min(100, (hud.vidaAstro / vidaAstroMax) * 100));
  const empateImpactos = hud.golpes0 === hud.golpes1;
  const ganadorIndice: 0 | 1 = empateImpactos
    ? ventajaEquinoccio
    : hud.golpes0 > hud.golpes1
      ? 0
      : 1;
  const ganoHumano = ganadorIndice === 0;
  const danioFinal = danioCastilloPotencial(ganadorIndice);

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-2 sm:p-4 bg-[#040712]/94 eq-anim-fade"
      role="dialog"
      aria-modal="true"
      aria-label="Batalla Astral en tiempo real"
    >
      <div className="relative w-full max-w-[1000px] max-h-[96dvh] flex flex-col rounded-2xl border border-[#fde68a]/40 bg-[#060a16] text-white shadow-[0_24px_80px_rgba(0,0,0,0.85)] overflow-hidden">
        {/* Marcador superior limpio sin píldoras */}
        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 px-4 py-2.5 border-b border-white/10 bg-[#080d1d]">
          {/* Izquierda: Humano */}
          <div className="flex items-center gap-2.5 min-w-0">
            <img
              src={RETRATO_LIDER_MODAL[humano.lider]}
              alt={humano.lider}
              referrerPolicy="no-referrer"
              className="w-9 h-9 sm:w-10 sm:h-10 rounded-full object-cover shrink-0 border-2"
              style={{ borderColor: colorHumano }}
            />
            <div className="min-w-0">
              <div className="font-display text-xs sm:text-sm font-bold truncate leading-tight">
                {humano.lider}
              </div>
              <div className="text-[11px] text-slate-400 leading-tight">Tú · Energía {hud.energia0}</div>
            </div>
            <div
              className="ml-auto font-display text-2xl sm:text-3xl font-bold tabular-nums leading-none"
              style={{ color: colorHumanoSoft }}
              title="Impactos tuyos al astro"
            >
              {hud.golpes0}
            </div>
          </div>

          {/* Centro: Astro objetivo (Sol o Luna) */}
          <div className="text-center px-2 sm:px-5 min-w-[128px] sm:min-w-[200px]">
            <div className="text-[11px] sm:text-xs font-semibold text-[#fde68a] tracking-wide whitespace-nowrap tabular-nums">
              {nombreAstro} · {hud.vidaAstro} / {vidaAstroMax} PV
            </div>
            <div className="mt-1.5 h-2 rounded-full bg-white/10 overflow-hidden">
              <div
                className="h-full transition-all duration-150"
                style={{
                  width: `${pctAstro}%`,
                  background: esSolarAstro
                    ? 'linear-gradient(90deg, #f59e0b, #fef08a)'
                    : 'linear-gradient(90deg, #3b82f6, #e0f2fe)',
                }}
              />
            </div>
          </div>

          {/* Derecha: Rival */}
          <div className="flex items-center justify-end gap-2.5 min-w-0">
            <div
              className="mr-auto font-display text-2xl sm:text-3xl font-bold tabular-nums leading-none"
              style={{ color: colorRivalSoft }}
              title="Impactos rivales al astro"
            >
              {hud.golpes1}
            </div>
            <div className="min-w-0 text-right">
              <div className="font-display text-xs sm:text-sm font-bold truncate leading-tight">
                {rival.lider}
              </div>
              <div className="text-[11px] text-slate-400 leading-tight">Rival · {hud.obstaculosRestantes} obst.</div>
            </div>
            <img
              src={RETRATO_LIDER_MODAL[rival.lider]}
              alt={rival.lider}
              referrerPolicy="no-referrer"
              className="w-9 h-9 sm:w-10 sm:h-10 rounded-full object-cover shrink-0 border-2"
              style={{ borderColor: colorRival }}
            />
          </div>
        </div>

        {/* Lienzo principal de juego en tiempo real */}
        <div
          className="relative w-full aspect-[960/500] max-h-[66dvh] bg-[#050814] select-none"
          style={{ touchAction: 'none' }}
          onPointerDown={(e) => {
            if (etapaRef.current === 'JUGANDO') moverTrampolinDesdePuntero(e.clientY);
          }}
          onPointerMove={(e) => {
            if (etapaRef.current === 'JUGANDO') moverTrampolinDesdePuntero(e.clientY);
          }}
        >
          <canvas
            ref={canvasRef}
            className="w-full h-full block cursor-ns-resize"
            aria-label={`Arena astral contra ${rival.lider}`}
          />

          {/* Overlay inicial: reglas claras y botón de inicio */}
          {etapa === 'LISTO' && (
            <div className="absolute inset-0 flex items-center justify-center bg-[#040712]/66 p-4">
              <div className="max-w-[460px] w-full rounded-2xl border border-[#fde68a]/45 bg-[#080e20]/94 p-5 sm:p-6 text-center shadow-2xl">
                <div className="text-xs font-semibold tracking-wider text-[#fde68a]">
                  Batalla Astral · Fase {estado.fase + 1}
                </div>
                <h2 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-white text-balance">
                  Rompe el {nombreAstro}
                </h2>
                <p className="mt-2.5 text-sm leading-relaxed text-slate-300">
                  Mueve tu trampolín legendario con el ratón, dedo o teclas{' '}
                  <strong className="text-white">W/S</strong>. Destruye los obstáculos para abrir
                  paso y golpea la estrella contra el {nombreAstro}.{' '}
                  <strong className="text-[#fde68a]">
                    Gana quien logre más impactos antes de que explote
                  </strong>
                  , no quien dé el último golpe.
                </p>
                <div className="mt-4 text-xs text-slate-400">
                  Ventaja de empate (Equinoccio):{' '}
                  <span className="text-white font-semibold">
                    {estado.jugadores[ventajaEquinoccio].lider}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={iniciarDuelo}
                  className="mt-5 inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-[#f59e0b] hover:bg-[#fbbf24] text-[#140a02] font-display text-sm font-bold transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Play className="w-4 h-4 fill-current" />
                  Iniciar duelo
                </button>
              </div>
            </div>
          )}

          {/* Overlay final tras la explosión del Sol o la Luna */}
          {etapa === 'RESULTADO' && (
            <div className="absolute inset-0 flex items-center justify-center bg-[#040712]/74 p-4 eq-anim-fade">
              <div className="max-w-[440px] w-full rounded-2xl border border-[#fde68a]/55 bg-[#080e20]/96 p-5 sm:p-6 text-center shadow-2xl">
                <div className="text-xs font-semibold tracking-wider text-[#fde68a]">
                  ¡El {nombreAstro} explotó!
                </div>
                <h2
                  className={`mt-1 font-display text-2xl sm:text-3xl font-bold ${
                    ganoHumano ? 'text-[#fef08a]' : 'text-[#fb7185]'
                  }`}
                >
                  {ganoHumano ? `Victoria de ${humano.lider}` : `Victoria de ${rival.lider}`}
                </h2>

                <div className="mt-4 grid grid-cols-2 gap-3 py-3 border-y border-white/12">
                  <div>
                    <div className="text-xs text-slate-400">{humano.lider} (Tú)</div>
                    <div
                      className="mt-0.5 font-display text-3xl font-bold tabular-nums"
                      style={{ color: colorHumanoSoft }}
                    >
                      {hud.golpes0}
                    </div>
                    <div className="text-[11px] text-slate-400">impactos</div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-400">{rival.lider} (Rival)</div>
                    <div
                      className="mt-0.5 font-display text-3xl font-bold tabular-nums"
                      style={{ color: colorRivalSoft }}
                    >
                      {hud.golpes1}
                    </div>
                    <div className="text-[11px] text-slate-400">impactos</div>
                  </div>
                </div>

                <p className="mt-3 text-xs leading-relaxed text-slate-300">
                  {hud.ultimoGolpeador !== ganadorIndice ? (
                    <>
                      {estado.jugadores[hud.ultimoGolpeador].lider} dio el último golpe, pero{' '}
                      <strong className="text-white">
                        {estado.jugadores[ganadorIndice].lider} ganó por mayor cantidad de impactos
                      </strong>
                      .
                    </>
                  ) : empateImpactos ? (
                    <>Empate en impactos: decide la ventaja de Equinoccio.</>
                  ) : (
                    <>
                      Obstáculos destruidos:{' '}
                      <span className="tabular-nums text-white font-semibold">
                        {hud.obstaculosRotos}
                      </span>
                      .
                    </>
                  )}
                </p>

                <p className="mt-1.5 text-sm font-semibold text-[#fde68a]">
                  Daño al castillo de {estado.jugadores[ganadorIndice === 0 ? 1 : 0].nombre}: -
                  {danioFinal} PV
                </p>

                <button
                  type="button"
                  onClick={() =>
                    onFinalizar({
                      golpesHumano: hud.golpes0,
                      golpesRival: hud.golpes1,
                      ultimoGolpeador: hud.ultimoGolpeador,
                      obstaculosRotos: hud.obstaculosRotos,
                      vidaAstroMax,
                    })
                  }
                  className="mt-5 inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-[#f59e0b] hover:bg-[#fbbf24] text-[#140a02] font-display text-sm font-bold transition-colors cursor-pointer whitespace-nowrap"
                >
                  Continuar
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Barra inferior de poderes y sobrecarga de cartas */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-3 sm:px-4 py-2.5 border-t border-white/10 bg-[#080d1d]">
          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              disabled={etapa !== 'JUGANDO' || hud.energia0 < COSTO_COMETA}
              onClick={() => activarCometa(0)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#fbbf24]/60 bg-[#451a03]/80 hover:bg-[#78350f] text-[#fef3c7] text-xs font-semibold disabled:opacity-40 transition-colors cursor-pointer whitespace-nowrap min-h-[40px]"
            >
              <Flame className="w-3.5 h-3.5 text-[#fbbf24]" />
              Cometa ({COSTO_COMETA}) · Q
            </button>
            <button
              type="button"
              disabled={etapa !== 'JUGANDO' || hud.energia0 < COSTO_GEMELAS}
              onClick={() => activarGemelas(0)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#38bdf8]/60 bg-[#0c4a6e]/80 hover:bg-[#075985] text-[#e0f2fe] text-xs font-semibold disabled:opacity-40 transition-colors cursor-pointer whitespace-nowrap min-h-[40px]"
            >
              <Star className="w-3.5 h-3.5 text-[#7dd3fc]" />
              Gemelas ({COSTO_GEMELAS}) · E
            </button>
            <button
              type="button"
              disabled={etapa !== 'JUGANDO' || hud.energia0 < COSTO_ESCUDO}
              onClick={() => activarEscudo(0)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#34d399]/60 bg-[#064e3b]/80 hover:bg-[#065f46] text-[#d1fae5] text-xs font-semibold disabled:opacity-40 transition-colors cursor-pointer whitespace-nowrap min-h-[40px]"
            >
              <Shield className="w-3.5 h-3.5 text-[#6ee7b7]" />
              Trampolín+ ({COSTO_ESCUDO}) · Esp
            </button>
          </div>

          <div className="flex items-center gap-2">
            {cantAumento > 0 && (
              <button
                type="button"
                disabled={etapa !== 'JUGANDO'}
                onClick={() => usarSobrecargaCarta('aumento')}
                title="Gasta 1 carta de Ataque gratuita para cargar +45 de energía y disparar un Cometa"
                className="inline-flex items-center gap-1 px-2.5 py-2 rounded-lg border border-[#fb7185]/60 bg-[#4c0519]/80 hover:bg-[#881337] text-[#ffe4e6] text-xs font-semibold disabled:opacity-40 cursor-pointer whitespace-nowrap min-h-[40px]"
              >
                <Zap className="w-3.5 h-3.5 text-[#fda4af]" />
                Carta +ATQ ({cantAumento})
              </button>
            )}
            {cantProteccion > 0 && (
              <button
                type="button"
                disabled={etapa !== 'JUGANDO'}
                onClick={() => usarSobrecargaCarta('proteccion')}
                title="Gasta 1 carta de Protección gratuita para cargar +35 de energía y ampliar tu trampolín"
                className="inline-flex items-center gap-1 px-2.5 py-2 rounded-lg border border-[#6ee7b7]/55 bg-[#022c22]/85 hover:bg-[#065f46] text-[#d1fae5] text-xs font-semibold disabled:opacity-40 cursor-pointer whitespace-nowrap min-h-[40px]"
              >
                <Sparkles className="w-3.5 h-3.5 text-[#6ee7b7]" />
                Carta Escudo ({cantProteccion})
              </button>
            )}
            {cantAumento === 0 && cantProteccion === 0 && (
              <span className="inline-flex items-center gap-1 text-[11px] text-slate-400 whitespace-nowrap">
                <RotateCw className="w-3 h-3" />
                {hud.escudoTiempo0 > 0
                  ? `Escudo ${hud.escudoTiempo0.toFixed(1)}s`
                  : hud.cometaListo0
                    ? 'Cometa armado'
                    : hud.gemelasActivas
                      ? '2 estrellas activas'
                      : 'Ratón / dedo / W-S'}
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
