/**
 * EQUINOX — Efectos de sonido medievales y cósmicos sintetizados con Web Audio API.
 * Mezcla timbres de laúd/arpa, tambores, acero y cuernos con armónicos celestiales.
 */

let contextoAudio: AudioContext | null = null;
let musicMasterGain: GainNode | null = null;
let musicTimerId: number | null = null;
let musicActivo = false;
let musicEsDia = true;
let musicEsEpica = false;
let musicStep = 0;
let musicPadNodes: OscillatorNode[] = [];
let visibilityListenerAdded = false;

function obtenerContexto(crearSiFalta = true): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!contextoAudio && crearSiFalta) {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    try {
      contextoAudio = new AudioCtx();
    } catch {
      return null;
    }
  }
  return contextoAudio;
}

function asegurarMusicGain(ctx: AudioContext): GainNode {
  if (!musicMasterGain) {
    musicMasterGain = ctx.createGain();
    musicMasterGain.gain.setValueAtTime(0.0001, ctx.currentTime);
    musicMasterGain.connect(ctx.destination);
  }
  return musicMasterGain;
}

function limpiarPadNodes(): void {
  const ctx = obtenerContexto(false);
  const now = ctx?.currentTime ?? 0;
  for (const osc of musicPadNodes) {
    try {
      osc.stop(now + 0.12);
    } catch {
      // Ya estaba detenido.
    }
    try {
      osc.disconnect();
    } catch {
      // Ignorar.
    }
  }
  musicPadNodes = [];
}

function iniciarPad(
  ctx: AudioContext,
  dest: AudioNode,
  esDiaTema: boolean,
  esEpica = false
): void {
  limpiarPadNodes();
  const now = ctx.currentTime;
  const freqs = esEpica
    ? [73.42, 110.0, 146.83, 174.61] // Re menor épico (D2, A2, D3, F3)
    : esDiaTema
      ? [146.83, 220.0, 293.66] // Re mayor/modal cálido Solar (D3, A3, D4)
      : [110.0, 164.81, 261.63]; // La menor cósmico Lunar (A2, E3, C4)

  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(esEpica ? 760 : esDiaTema ? 520 : 390, now);
  filter.Q.setValueAtTime(esEpica ? 1.4 : 0.7, now);

  const padGain = ctx.createGain();
  padGain.gain.setValueAtTime(0.0001, now);
  padGain.gain.linearRampToValueAtTime(esEpica ? 0.34 : 0.26, now + (esEpica ? 0.7 : 1.4));

  filter.connect(padGain);
  padGain.connect(dest);

  freqs.forEach((f, idx) => {
    const osc = ctx.createOscillator();
    osc.type = esEpica ? (idx === 0 ? 'sawtooth' : 'triangle') : idx === 0 ? 'sine' : 'triangle';
    osc.frequency.setValueAtTime(f, now);
    osc.detune.setValueAtTime((idx - 1.5) * (esEpica ? 7 : 4), now);
    osc.connect(filter);
    osc.start(now);
    musicPadNodes.push(osc);
  });
}

function tocarTimpani(ctx: AudioContext, dest: AudioNode, freq: number, vol: number): void {
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(freq * 1.45, now);
  osc.frequency.exponentialRampToValueAtTime(Math.max(38, freq * 0.62), now + 0.26);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(vol, now + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);

  osc.connect(gain);
  gain.connect(dest);
  osc.start(now);
  osc.stop(now + 0.45);
}

function tocarPulsoPercusion(ctx: AudioContext, dest: AudioNode, vol: number): void {
  const now = ctx.currentTime;
  const dur = 0.09;
  const bufferSize = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) {
    data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
  }
  const src = ctx.createBufferSource();
  src.buffer = buffer;

  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(1600, now);
  filter.Q.setValueAtTime(1.1, now);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(vol, now + 0.005);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

  src.connect(filter);
  filter.connect(gain);
  gain.connect(dest);
  src.start(now);
  src.stop(now + dur + 0.02);
}

function tocarAcordeBrass(
  ctx: AudioContext,
  dest: AudioNode,
  freqs: number[],
  dur: number,
  vol: number
): void {
  const now = ctx.currentTime;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(420, now);
  filter.frequency.exponentialRampToValueAtTime(1900, now + 0.14);
  filter.frequency.exponentialRampToValueAtTime(520, now + dur);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(vol, now + 0.055);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

  filter.connect(gain);
  gain.connect(dest);

  freqs.forEach((f, idx) => {
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(f, now);
    osc.detune.setValueAtTime((idx - 1) * 8, now);
    osc.connect(filter);
    osc.start(now);
    osc.stop(now + dur + 0.05);
  });
}

function tocarNotaArpa(ctx: AudioContext, dest: AudioNode, freq: number, dur: number, vol: number): void {
  const safeDur = Math.max(0.08, dur);
  const safeVol = Math.max(0.001, Math.min(0.4, vol));
  const now = ctx.currentTime;

  const osc = ctx.createOscillator();
  const shimmer = ctx.createOscillator();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();

  osc.type = 'triangle';
  osc.frequency.setValueAtTime(Math.max(40, freq), now);
  shimmer.type = 'sine';
  shimmer.frequency.setValueAtTime(Math.max(80, freq * 2), now);

  const shimmerGain = ctx.createGain();
  shimmerGain.gain.setValueAtTime(0.18, now);

  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(musicEsDia ? 1650 : 1200, now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(safeVol, now + 0.035);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + safeDur);

  osc.connect(filter);
  shimmer.connect(shimmerGain);
  shimmerGain.connect(filter);
  filter.connect(gain);
  gain.connect(dest);

  osc.start(now);
  shimmer.start(now);
  osc.stop(now + safeDur + 0.08);
  shimmer.stop(now + safeDur + 0.08);
}

function programarLoopMusica(): void {
  if (musicTimerId !== null) {
    window.clearInterval(musicTimerId);
    musicTimerId = null;
  }

  // Motivos pentatónicos medievales-cósmicos (Solar D lydian/major vs Lunar A minor/ethereal)
  const patronSolar = [
    293.66, 369.99, 440.0, 587.33, 554.37, 440.0, 369.99, 329.63,
    293.66, 440.0, 587.33, 659.25, 587.33, 493.88, 440.0, 369.99,
  ];
  const patronLunar = [
    220.0, 261.63, 329.63, 392.0, 440.0, 392.0, 329.63, 293.66,
    220.0, 329.63, 493.88, 440.0, 392.0, 329.63, 261.63, 246.94,
  ];

  // Progresión épica de Batalla Astral (Dm - Bb - C - A7 con arpegio heroico y timpani)
  const acordesEpicos: number[][] = [
    [146.83, 220.0, 293.66, 349.23],
    [116.54, 174.61, 233.08, 293.66],
    [130.81, 196.0, 261.63, 329.63],
    [110.0, 164.81, 220.0, 277.18],
  ];
  const melodiaEpica = [
    293.66, 440.0, 523.25, 587.33, 440.0, 587.33, 698.46, 587.33,
    466.16, 587.33, 698.46, 783.99, 587.33, 698.46, 587.33, 466.16,
    523.25, 659.25, 783.99, 880.0, 659.25, 783.99, 659.25, 523.25,
    440.0, 554.37, 659.25, 880.0, 659.25, 587.33, 554.37, 440.0,
  ];

  const intervaloMs = musicEsEpica ? 235 : 760;

  musicTimerId = window.setInterval(() => {
    if (!musicActivo) return;
    if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
    const ctx = obtenerContexto(false);
    if (!ctx || ctx.state !== 'running') return;

    const dest = asegurarMusicGain(ctx);

    if (musicEsEpica) {
      const idxBar = Math.floor(musicStep / 8) % acordesEpicos.length;
      const posEnBar = musicStep % 8;
      const nota = melodiaEpica[musicStep % melodiaEpica.length];

      // Arpegio heroico rápido + octava ocasional
      tocarNotaArpa(ctx, dest, nota, posEnBar % 2 === 0 ? 0.42 : 0.28, posEnBar === 0 ? 0.26 : 0.16);
      if (posEnBar === 0 || posEnBar === 3 || posEnBar === 6) {
        tocarTimpani(ctx, dest, acordesEpicos[idxBar][0], posEnBar === 0 ? 0.42 : 0.26);
      }
      if (posEnBar === 2 || posEnBar === 4 || posEnBar === 6) {
        tocarPulsoPercusion(ctx, dest, 0.11);
      }
      if (posEnBar === 0) {
        tocarAcordeBrass(ctx, dest, acordesEpicos[idxBar], 1.45, 0.13);
      }
      if (posEnBar === 4) {
        tocarNotaArpa(ctx, dest, nota * 1.5, 0.52, 0.11);
      }
      musicStep += 1;
      return;
    }

    const patron = musicEsDia ? patronSolar : patronLunar;
    const nota = patron[musicStep % patron.length];
    const esAcento = musicStep % 4 === 0;
    tocarNotaArpa(ctx, dest, nota, esAcento ? 2.1 : 1.55, esAcento ? 0.24 : 0.16);

    if (musicStep % 8 === 0) {
      tocarNotaArpa(ctx, dest, nota * 0.5, 3.0, 0.14);
    }
    if (musicStep % 16 === 12) {
      tocarNotaArpa(ctx, dest, nota * 2, 2.4, 0.08);
    }
    musicStep += 1;
  }, intervaloMs);
}

/** Desbloquea el AudioContext en el primer gesto del usuario y reanuda la música si está activa. */
export function desbloquearAudio(): void {
  const ctx = obtenerContexto(true);
  if (!ctx) return;
  const volObjetivo = musicEsEpica ? 0.125 : 0.085;
  if (ctx.state === 'suspended') {
    ctx
      .resume()
      .then(() => {
        if (musicActivo && musicMasterGain) {
          const now = ctx.currentTime;
          if (musicPadNodes.length === 0) {
            iniciarPad(ctx, musicMasterGain, musicEsDia, musicEsEpica);
          }
          musicMasterGain.gain.cancelScheduledValues(now);
          musicMasterGain.gain.setTargetAtTime(volObjetivo, now, 0.35);
          if (musicTimerId === null) programarLoopMusica();
        }
      })
      .catch(() => {});
  } else if (musicActivo && ctx.state === 'running') {
    const dest = asegurarMusicGain(ctx);
    if (musicPadNodes.length === 0) {
      iniciarPad(ctx, dest, musicEsDia, musicEsEpica);
    }
    dest.gain.cancelScheduledValues(ctx.currentTime);
    dest.gain.setTargetAtTime(volObjetivo, ctx.currentTime, 0.35);
    if (musicTimerId === null) programarLoopMusica();
  }
}

/** Inicia o silencia suavemente la música de fondo procedural medieval-cósmica. */
export function iniciarMusicaFondo(
  habilitado: boolean,
  esDiaTema: boolean,
  esEpica = false
): void {
  if (typeof window === 'undefined') return;
  const cambioTema = musicEsDia !== esDiaTema || musicEsEpica !== esEpica;
  musicEsDia = esDiaTema;
  musicEsEpica = esEpica;

  if (!visibilityListenerAdded && typeof document !== 'undefined') {
    visibilityListenerAdded = true;
    document.addEventListener('visibilitychange', () => {
      const ctx = obtenerContexto(false);
      if (!ctx || !musicMasterGain) return;
      const now = ctx.currentTime;
      musicMasterGain.gain.cancelScheduledValues(now);
      if (document.visibilityState === 'hidden') {
        musicMasterGain.gain.setTargetAtTime(0.0001, now, 0.2);
      } else if (musicActivo && ctx.state === 'running') {
        musicMasterGain.gain.setTargetAtTime(musicEsEpica ? 0.125 : 0.085, now, 0.4);
      }
    });
  }

  if (!habilitado) {
    detenerMusicaFondo();
    return;
  }

  musicActivo = true;
  const ctx = obtenerContexto(true);
  if (!ctx) return;

  const dest = asegurarMusicGain(ctx);
  if (ctx.state === 'running') {
    if (cambioTema || musicPadNodes.length === 0) {
      iniciarPad(ctx, dest, musicEsDia, musicEsEpica);
    }
    dest.gain.cancelScheduledValues(ctx.currentTime);
    dest.gain.setTargetAtTime(musicEsEpica ? 0.125 : 0.085, ctx.currentTime, 0.4);
    if (cambioTema || musicTimerId === null) programarLoopMusica();
  } else if (cambioTema || musicTimerId === null) {
    programarLoopMusica();
  }
}

/** Cambia el acorde y motivo entre Día (Solar) y Noche (Lunar) sin cortar el ritmo. */
export function actualizarTemaMusica(esDiaTema: boolean): void {
  if (musicEsDia === esDiaTema) return;
  musicEsDia = esDiaTema;
  if (!musicActivo || musicEsEpica) return;
  const ctx = obtenerContexto(false);
  if (!ctx || ctx.state !== 'running') return;
  const dest = asegurarMusicGain(ctx);
  iniciarPad(ctx, dest, musicEsDia, false);
}

/** Activa o desactiva la música orquestal épica durante la Batalla Astral. */
export function actualizarModoMusicaEpica(epica: boolean): void {
  if (musicEsEpica === epica) return;
  musicEsEpica = epica;
  musicStep = 0;
  if (!musicActivo) return;
  const ctx = obtenerContexto(false);
  if (ctx && ctx.state === 'running') {
    const dest = asegurarMusicGain(ctx);
    iniciarPad(ctx, dest, musicEsDia, musicEsEpica);
    dest.gain.cancelScheduledValues(ctx.currentTime);
    dest.gain.setTargetAtTime(musicEsEpica ? 0.125 : 0.085, ctx.currentTime, 0.3);
  }
  programarLoopMusica();
}

/** Detiene y limpia la música de fondo sin dejar osciladores ni temporizadores activos. */
export function detenerMusicaFondo(): void {
  musicActivo = false;
  if (musicTimerId !== null) {
    window.clearInterval(musicTimerId);
    musicTimerId = null;
  }
  const ctx = obtenerContexto(false);
  if (ctx && musicMasterGain) {
    const now = ctx.currentTime;
    musicMasterGain.gain.cancelScheduledValues(now);
    musicMasterGain.gain.setTargetAtTime(0.0001, now, 0.12);
  }
  limpiarPadNodes();
}

/** Pulso con envolvente suave (arpa/laúd/campana cósmica). */
function tono(
  frecuencia: number,
  duracion: number,
  tipo: OscillatorType = 'sine',
  volumen = 0.05,
  retraso = 0,
  frecuenciaFinal?: number,
  filtroHz?: number
): void {
  const ctx = obtenerContexto(true);
  if (!ctx) return;
  if (ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }

  const safeFreq = Math.max(20, frecuencia);
  const safeDur = Math.max(0.03, duracion);
  const safeVol = Math.max(0.0005, Math.min(0.25, volumen));
  const inicio = ctx.currentTime + Math.max(0, retraso);
  const ataque = Math.min(0.014, safeDur * 0.35);

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = tipo;
  osc.frequency.setValueAtTime(safeFreq, inicio);
  if (frecuenciaFinal !== undefined) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, frecuenciaFinal), inicio + safeDur);
  }

  gain.gain.setValueAtTime(0.0001, inicio);
  gain.gain.linearRampToValueAtTime(safeVol, inicio + ataque);
  gain.gain.exponentialRampToValueAtTime(0.0001, inicio + safeDur);

  if (filtroHz) {
    const filtro = ctx.createBiquadFilter();
    filtro.type = 'lowpass';
    filtro.frequency.setValueAtTime(Math.max(60, filtroHz), inicio);
    osc.connect(filtro);
    filtro.connect(gain);
  } else {
    osc.connect(gain);
  }

  gain.connect(ctx.destination);
  osc.start(inicio);
  osc.stop(inicio + safeDur + 0.04);
}

/** Ruido corto filtrado (golpe de espada, brasa cósmica o pergamino). */
function ruido(
  duracion: number,
  frecuencia: number,
  q = 2,
  volumen = 0.035,
  retraso = 0,
  tipoFiltro: BiquadFilterType = 'bandpass'
): void {
  const ctx = obtenerContexto(true);
  if (!ctx) return;
  if (ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }

  const safeDur = Math.max(0.02, duracion);
  const safeVol = Math.max(0.0005, Math.min(0.2, volumen));
  const bufferSize = Math.max(1, Math.floor(ctx.sampleRate * safeDur));
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) {
    data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
  }

  const src = ctx.createBufferSource();
  src.buffer = buffer;

  const inicio = ctx.currentTime + Math.max(0, retraso);
  const filtro = ctx.createBiquadFilter();
  filtro.type = tipoFiltro;
  filtro.frequency.setValueAtTime(Math.max(60, frecuencia), inicio);
  filtro.Q.setValueAtTime(Math.max(0.1, q), inicio);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, inicio);
  gain.gain.linearRampToValueAtTime(safeVol, inicio + Math.min(0.008, safeDur * 0.3));
  gain.gain.exponentialRampToValueAtTime(0.0001, inicio + safeDur);

  src.connect(filtro);
  filtro.connect(gain);
  gain.connect(ctx.destination);
  src.start(inicio);
  src.stop(inicio + safeDur + 0.03);
}

export type SonidoJuego =
  | 'seleccionar'
  | 'invocar'
  | 'ataque'
  | 'dano'
  | 'escudo'
  | 'curar'
  | 'talisman'
  | 'fase'
  | 'sacrificio'
  | 'victoria'
  | 'derrota'
  | 'choque_astral'
  | 'ppt_golpe'
  | 'bounce_astral'
  | 'obstaculo_roto'
  | 'golpe_astro'
  | 'poder_astral'
  | 'explosion_astro';

export function reproducirSonido(sonido: SonidoJuego, habilitado: boolean): void {
  if (!habilitado) return;
  try {
    switch (sonido) {
      case 'seleccionar':
        tono(622, 0.08, 'sine', 0.025);
        tono(932, 0.09, 'triangle', 0.014, 0.02);
        break;

      case 'invocar':
        tono(293.66, 0.28, 'triangle', 0.048, 0, undefined, 1600);
        tono(440, 0.3, 'triangle', 0.04, 0.05, undefined, 1900);
        tono(880, 0.36, 'sine', 0.022, 0.09);
        tono(1174.66, 0.32, 'sine', 0.014, 0.14);
        break;

      case 'ataque':
        tono(115, 0.22, 'triangle', 0.075, 0, 48);
        ruido(0.14, 2400, 3.2, 0.045, 0.01, 'bandpass');
        tono(740, 0.18, 'sawtooth', 0.022, 0.015, 390, 2100);
        tono(1480, 0.2, 'sine', 0.015, 0.03, 980);
        break;

      case 'dano':
        tono(130, 0.18, 'triangle', 0.06, 0, 56);
        ruido(0.1, 680, 1.5, 0.032);
        break;

      case 'escudo':
        tono(392, 0.34, 'triangle', 0.042, 0, undefined, 1400);
        tono(587.33, 0.38, 'sine', 0.036, 0.03);
        tono(1174.66, 0.42, 'sine', 0.02, 0.06);
        break;

      case 'curar':
        tono(392, 0.24, 'sine', 0.038, 0);
        tono(493.88, 0.26, 'sine', 0.036, 0.06);
        tono(587.33, 0.28, 'sine', 0.036, 0.12);
        tono(783.99, 0.4, 'triangle', 0.03, 0.18, undefined, 2200);
        tono(1174.66, 0.44, 'sine', 0.018, 0.22);
        break;

      case 'talisman':
        tono(196, 0.56, 'triangle', 0.055, 0, 192, 950);
        tono(293.66, 0.52, 'sine', 0.038, 0.04);
        tono(587.33, 0.62, 'sine', 0.028, 0.08);
        tono(880, 0.55, 'sine', 0.016, 0.14);
        ruido(0.28, 3200, 4, 0.015, 0.04, 'highpass');
        break;

      case 'fase':
        tono(146.83, 0.68, 'sawtooth', 0.032, 0, 148, 620);
        tono(220, 0.72, 'triangle', 0.045, 0.08, undefined, 1100);
        tono(440, 0.78, 'sine', 0.03, 0.16);
        tono(659.25, 0.8, 'sine', 0.018, 0.24);
        break;

      case 'sacrificio':
        tono(293.66, 0.34, 'triangle', 0.045, 0, 220, 1000);
        tono(146.83, 0.46, 'sine', 0.048, 0.06, 110);
        ruido(0.26, 980, 1.4, 0.026, 0.04, 'bandpass');
        tono(880, 0.28, 'sine', 0.015, 0.12, 659.25);
        break;

      case 'victoria':
        tono(293.66, 0.24, 'triangle', 0.048, 0, undefined, 1600);
        tono(369.99, 0.24, 'triangle', 0.046, 0.11, undefined, 1800);
        tono(440, 0.26, 'triangle', 0.046, 0.22, undefined, 2000);
        tono(587.33, 0.6, 'sine', 0.052, 0.33);
        tono(880, 0.68, 'sine', 0.028, 0.38);
        break;

      case 'derrota':
        tono(293.66, 0.3, 'triangle', 0.045, 0, undefined, 900);
        tono(261.63, 0.34, 'triangle', 0.042, 0.15, undefined, 800);
        tono(220, 0.42, 'sine', 0.044, 0.3);
        tono(146.83, 0.6, 'sine', 0.04, 0.44);
        break;

      case 'choque_astral':
        tono(92, 0.36, 'sawtooth', 0.065, 0, 42, 520);
        ruido(0.28, 1950, 1.8, 0.06, 0.01, 'bandpass');
        tono(587.33, 0.24, 'triangle', 0.042, 0.02, 293.66, 2400);
        tono(1174.66, 0.32, 'sine', 0.028, 0.04, 783.99);
        break;

      case 'ppt_golpe':
        tono(110, 0.32, 'triangle', 0.08, 0, 44);
        ruido(0.2, 2800, 2.4, 0.055, 0.01, 'bandpass');
        tono(440, 0.22, 'sawtooth', 0.036, 0.02, 880, 2200);
        tono(880, 0.36, 'sine', 0.028, 0.09);
        break;

      case 'bounce_astral':
        tono(260, 0.11, 'triangle', 0.05, 0, 420);
        tono(520, 0.09, 'sine', 0.03, 0.015, 760);
        break;

      case 'obstaculo_roto':
        tono(320, 0.13, 'sawtooth', 0.035, 0, 140, 1800);
        ruido(0.11, 2400, 2.2, 0.045, 0, 'bandpass');
        tono(960, 0.16, 'sine', 0.022, 0.02, 620);
        break;

      case 'golpe_astro':
        tono(196, 0.18, 'triangle', 0.065, 0, 98);
        tono(587.33, 0.22, 'sine', 0.04, 0.01, 880);
        ruido(0.09, 3200, 2.8, 0.035, 0, 'highpass');
        break;

      case 'poder_astral':
        tono(330, 0.22, 'triangle', 0.045, 0, 660);
        tono(659.25, 0.28, 'sine', 0.035, 0.04, 1174.66);
        tono(987.77, 0.3, 'sine', 0.02, 0.08);
        break;

      case 'explosion_astro':
        tono(88, 0.9, 'sawtooth', 0.08, 0, 28, 520);
        ruido(0.75, 920, 0.8, 0.085, 0, 'lowpass');
        tono(440, 0.55, 'triangle', 0.045, 0.05, 110, 1600);
        tono(880, 0.72, 'sine', 0.03, 0.08, 220);
        break;
    }
  } catch {
    // Si el navegador bloquea el audio, ignoramos silenciosamente.
  }
}

/**
 * Narrador desactivado a petición del usuario.
 */
export function narrarTexto(_texto: string, _habilitado: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    if (window.speechSynthesis && window.speechSynthesis.speaking) {
      window.speechSynthesis.cancel();
    }
  } catch {
    // Ignora si el navegador no soporta síntesis de voz.
  }
}

