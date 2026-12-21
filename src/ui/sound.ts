// Sound, made in the browser: no audio files. Effects are short synthesised hits and tones;
// ambience is filtered noise that drifts. Everything is quiet by design and can be switched off.

const KEY = 'thornwake.sound';
let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let noiseBuf: AudioBuffer | null = null;
let off = false;
try { off = localStorage.getItem(KEY) === 'off'; } catch { /* private mode: sound stays on for the session */ }

export const soundOn = () => !off;
export function toggleSound(): boolean {
  off = !off;
  try { localStorage.setItem(KEY, off ? 'off' : 'on'); } catch { /* ignore */ }
  if (master && ctx) master.gain.setTargetAtTime(off ? 0 : 0.55, ctx.currentTime, 0.05);
  if (!off) { ensure(); if (wantAmb) startAmbience(wantAmb); }
  return !off;
}

/** Browsers only allow sound after the player has touched the page, so the context is made on the first tap. */
function ensure(): AudioContext | null {
  if (ctx) { if (ctx.state === 'suspended') void ctx.resume(); return ctx; }
  const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return null;
  try {
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = off ? 0 : 0.55;
    master.connect(ctx.destination);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  } catch { ctx = null; }
  return ctx;
}

let armed = false;
export function initSound(): void {
  if (armed || typeof window === 'undefined') return;
  armed = true;
  const wake = () => { if (!off && ensure() && wantAmb && wantAmb !== playingAmb) startAmbience(wantAmb); };
  window.addEventListener('pointerdown', wake, { passive: true });
  window.addEventListener('keydown', wake);
  // A soft tick on every button, so the page answers the finger.
  document.addEventListener('click', e => {
    const b = (e.target as Element | null)?.closest?.('button');
    if (b && !(b as HTMLButtonElement).disabled) sfx('click');
  }, true);
  document.addEventListener('visibilitychange', () => {
    if (!ctx) return;
    if (document.hidden) void ctx.suspend(); else if (!off) void ctx.resume();
  });
}

// ---- Building blocks -------------------------------------------------------------

function tone(freq: number, dur: number, opts: { type?: OscillatorType; gain?: number; to?: number; at?: number; attack?: number } = {}): void {
  if (!ctx || !master) return;
  const t = ctx.currentTime + (opts.at ?? 0);
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = opts.type ?? 'triangle';
  o.frequency.setValueAtTime(freq, t);
  if (opts.to) o.frequency.exponentialRampToValueAtTime(Math.max(20, opts.to), t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(opts.gain ?? 0.2, t + (opts.attack ?? 0.008));
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(master);
  o.start(t);
  o.stop(t + dur + 0.05);
}

function burst(dur: number, opts: { type?: BiquadFilterType; freq?: number; to?: number; q?: number; gain?: number; at?: number } = {}): void {
  if (!ctx || !master || !noiseBuf) return;
  const t = ctx.currentTime + (opts.at ?? 0);
  const src = ctx.createBufferSource();
  src.buffer = noiseBuf;
  src.loop = true;
  const f = ctx.createBiquadFilter();
  f.type = opts.type ?? 'bandpass';
  f.frequency.setValueAtTime(opts.freq ?? 1200, t);
  if (opts.to) f.frequency.exponentialRampToValueAtTime(opts.to, t + dur);
  f.Q.value = opts.q ?? 1;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(opts.gain ?? 0.25, t + 0.006);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f).connect(g).connect(master);
  src.start(t, Math.random());
  src.stop(t + dur + 0.05);
}

// ---- Effects ---------------------------------------------------------------------

export type Sfx =
  | 'click' | 'page' | 'travel' | 'coin' | 'item' | 'levelup' | 'forge'
  | 'hit' | 'hurt' | 'block' | 'lunge' | 'win' | 'death' | 'heal'
  | 'dice' | 'land' | 'fail' | 'reveal' | 'rare';

const PLAY: Record<Sfx, () => void> = {
  click: () => tone(520, 0.035, { gain: 0.05, type: 'sine' }),
  page: () => burst(0.16, { type: 'highpass', freq: 1800, gain: 0.035 }),
  travel: () => { tone(90, 0.1, { gain: 0.16, to: 60 }); tone(84, 0.1, { gain: 0.13, to: 55, at: 0.19 }); burst(0.08, { type: 'lowpass', freq: 500, gain: 0.06 }); burst(0.08, { type: 'lowpass', freq: 500, gain: 0.05, at: 0.19 }); },
  coin: () => { tone(1568, 0.09, { gain: 0.09, type: 'sine' }); tone(2093, 0.16, { gain: 0.08, type: 'sine', at: 0.06 }); },
  item: () => { tone(740, 0.1, { gain: 0.08, type: 'sine' }); tone(988, 0.2, { gain: 0.08, type: 'sine', at: 0.08 }); },
  levelup: () => [392, 494, 587, 784].forEach((f, i) => tone(f, 0.28, { gain: 0.1, at: i * 0.09 })),
  forge: () => { tone(1760, 0.3, { gain: 0.1, type: 'triangle' }); tone(2637, 0.22, { gain: 0.05, type: 'sine' }); burst(0.05, { type: 'highpass', freq: 3000, gain: 0.12 }); },
  hit: () => { burst(0.11, { freq: 1700, q: 0.8, gain: 0.28 }); tone(150, 0.14, { gain: 0.3, to: 55 }); },
  hurt: () => { tone(120, 0.26, { type: 'sawtooth', gain: 0.2, to: 42 }); burst(0.2, { type: 'lowpass', freq: 380, gain: 0.3 }); },
  block: () => { tone(880, 0.2, { gain: 0.12 }); tone(1325, 0.14, { gain: 0.08, type: 'sine' }); burst(0.04, { type: 'highpass', freq: 3200, gain: 0.14 }); },
  lunge: () => burst(0.24, { freq: 300, to: 1400, q: 1.6, gain: 0.14 }),
  win: () => [294, 370, 440].forEach((f, i) => tone(f, 0.5, { gain: 0.1, at: i * 0.13, attack: 0.03 })),
  death: () => { tone(220, 1.3, { type: 'sawtooth', gain: 0.16, to: 40 }); tone(110, 1.5, { gain: 0.2, to: 30 }); burst(1.1, { type: 'lowpass', freq: 600, to: 80, gain: 0.2 }); },
  dice: () => { for (let i = 0; i < 7; i++) burst(0.03, { type: 'bandpass', freq: 2200 + (i % 3) * 500, q: 2, gain: 0.12, at: i * 0.1 }); },
  land: () => { burst(0.05, { type: 'bandpass', freq: 1400, q: 1.5, gain: 0.2 }); tone(300, 0.08, { gain: 0.08, type: 'sine' }); },
  fail: () => { tone(220, 0.3, { gain: 0.1, type: 'triangle', to: 150 }); },
  reveal: () => burst(0.35, { type: 'highpass', freq: 2500, to: 6000, gain: 0.05 }),
  rare: () => [659, 831, 988, 1319].forEach((f, i) => tone(f, 0.4, { gain: 0.06, type: 'sine', at: i * 0.07 })),
  heal: () => { tone(523, 0.18, { gain: 0.07, type: 'sine' }); tone(659, 0.26, { gain: 0.07, type: 'sine', at: 0.1 }); },
};

let lastClick = 0;
export function sfx(name: Sfx): void {
  if (off || !ensure() || !ctx || ctx.state !== 'running') return;
  if (name === 'click') { const now = performance.now(); if (now - lastClick < 40) return; lastClick = now; }
  try { PLAY[name](); } catch { /* a sound failing must never break the game */ }
}

// ---- Ambience --------------------------------------------------------------------

export type Ambience = 'wind' | 'water' | 'forest' | 'fire' | 'cave' | 'town';

interface Bed { gain: GainNode; stop: () => void }
let bed: Bed | null = null;
let wantAmb: Ambience | null = null;
let playingAmb: Ambience | null = null;

const BEDS: Record<Ambience, { type: BiquadFilterType; freq: number; q: number; gain: number; lfo: number; depth: number; extra?: 'crackle' | 'drip' | 'gust' }> = {
  wind: { type: 'bandpass', freq: 420, q: 0.7, gain: 0.075, lfo: 0.11, depth: 240, extra: 'gust' },
  water: { type: 'bandpass', freq: 900, q: 0.5, gain: 0.06, lfo: 0.37, depth: 320 },
  forest: { type: 'bandpass', freq: 1500, q: 0.4, gain: 0.04, lfo: 0.17, depth: 600, extra: 'gust' },
  fire: { type: 'lowpass', freq: 700, q: 0.3, gain: 0.07, lfo: 0.9, depth: 200, extra: 'crackle' },
  cave: { type: 'lowpass', freq: 160, q: 1.2, gain: 0.11, lfo: 0.05, depth: 60, extra: 'drip' },
  town: { type: 'bandpass', freq: 650, q: 0.4, gain: 0.045, lfo: 0.21, depth: 260 },
};

function startAmbience(kind: Ambience): void {
  if (!ctx || !master || !noiseBuf || ctx.state !== 'running') return;
  stopBed();
  const b = BEDS[kind];
  const t = ctx.currentTime;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuf;
  src.loop = true;
  const f = ctx.createBiquadFilter();
  f.type = b.type; f.frequency.value = b.freq; f.Q.value = b.q;
  const lfo = ctx.createOscillator();
  lfo.frequency.value = b.lfo;
  const depth = ctx.createGain();
  depth.gain.value = b.depth;
  lfo.connect(depth).connect(f.frequency);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(b.gain, t + 1.5);
  src.connect(f).connect(g).connect(master);
  src.start(t, Math.random());
  lfo.start(t);
  let timer = 0;
  if (b.extra) {
    const tick = () => {
      if (!off && ctx?.state === 'running') {
        if (b.extra === 'crackle') burst(0.03 + Math.random() * 0.04, { type: 'highpass', freq: 1500 + Math.random() * 2500, gain: 0.05 + Math.random() * 0.06 });
        else if (b.extra === 'drip') tone(900 + Math.random() * 700, 0.25, { type: 'sine', gain: 0.035, to: 500 });
        else burst(1.6, { freq: 300, to: 700 + Math.random() * 400, q: 1.2, gain: 0.03 });
      }
      timer = window.setTimeout(tick, b.extra === 'crackle' ? 120 + Math.random() * 500 : b.extra === 'drip' ? 2500 + Math.random() * 5000 : 5000 + Math.random() * 8000);
    };
    timer = window.setTimeout(tick, 800);
  }
  playingAmb = kind;
  bed = {
    gain: g,
    stop: () => {
      window.clearTimeout(timer);
      const now = ctx!.currentTime;
      g.gain.cancelScheduledValues(now);
      g.gain.setTargetAtTime(0.0001, now, 0.25);
      src.stop(now + 1.2); lfo.stop(now + 1.2);
    },
  };
}
function stopBed(): void { if (bed) { try { bed.stop(); } catch { /* already stopped */ } bed = null; playingAmb = null; } }

/** Ask for a background bed. It starts once the player has touched the page, and crossfades on change. */
export function setAmbience(kind: Ambience | null): void {
  wantAmb = kind;
  if (kind === playingAmb) return;
  if (!kind) { stopBed(); return; }
  if (!off && ctx && ctx.state === 'running') startAmbience(kind);
}

/** For checks: what the sound system is doing right now. */
export const soundState = () => ({ on: !off, context: ctx?.state ?? 'none', ambience: playingAmb, wanted: wantAmb });
