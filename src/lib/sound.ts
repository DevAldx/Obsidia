// Audio de Navidad sintetizado con Web Audio: villancicos de dominio público y
// sonidos de la interfaz, sin archivos de audio. Todo pasa por un compresor para
// que nada sature, y la música va por su propio bus para poder bajarla o pararla.

type Kind = "mel" | "bass" | "pad" | "sleigh";
interface Ev {
  t: number; // segundos desde el inicio de la canción
  kind: Kind;
  f: number[]; // frecuencias (vacío para los cascabeles)
  d: number; // duración en segundos
  v: number; // intensidad 0-1
}

interface Song {
  name: string;
  /** Pulsos por minuto del `beat` en el que están escritas las duraciones. */
  bpm: number;
  /** Semitonos de transposición de la melodía. */
  transpose: number;
  /** "Nota/duración" separadas por espacios; "-" es silencio. */
  melody: string;
  /** "Acorde/duración"; "-" es silencio. */
  chords: string;
  sleigh?: boolean;
  repeat?: number;
}

// ── Villancicos (dominio público) ──────────────────────────────────────────

const SONGS: Song[] = [
  {
    name: "Jingle Bells",
    bpm: 132,
    transpose: 12,
    sleigh: true,
    repeat: 2,
    melody: `
      E4/1 E4/1 E4/2  E4/1 E4/1 E4/2  E4/1 G4/1 C4/1.5 D4/.5  E4/4
      F4/1 F4/1 F4/1.5 F4/.5  F4/1 E4/1 E4/1 E4/.5 E4/.5  E4/1 D4/1 D4/1 E4/1  D4/2 G4/2
      E4/1 E4/1 E4/2  E4/1 E4/1 E4/2  E4/1 G4/1 C4/1.5 D4/.5  E4/4
      F4/1 F4/1 F4/1 F4/1  F4/1 E4/1 E4/1 E4/.5 E4/.5  G4/1 G4/1 F4/1 D4/1  C4/4`,
    chords: `C/4 C/4 C/4 C/4 F/4 C/4 D7/4 G7/4 C/4 C/4 C/4 C/4 F/4 C/4 G7/4 C/4`,
  },
  {
    name: "We Wish You a Merry Christmas",
    bpm: 150,
    transpose: 12,
    melody: `
      D4/1
      G4/1 G4/.5 A4/.5 G4/.5 F#4/.5  E4/1 E4/1 E4/1
      A4/1 A4/.5 B4/.5 A4/.5 G4/.5  F#4/1 D4/1 D4/1
      B4/1 B4/.5 C5/.5 B4/.5 A4/.5  G4/1 E4/1 D4/.5 D4/.5
      E4/1 A4/1 F#4/1  G4/3`,
    chords: `-/1 G/3 C/3 A7/3 D/3 B7/3 Em/3 C/1 D7/2 G/3`,
    repeat: 2,
  },
  {
    name: "Noche de paz",
    bpm: 150, // corcheas (6/8)
    transpose: 0,
    melody: `
      G4/3 A4/1 G4/2  E4/6  G4/3 A4/1 G4/2  E4/6
      D5/4 D5/2  B4/6  C5/4 C5/2  G4/6
      A4/4 A4/2  C5/3 B4/1 A4/2  G4/3 A4/1 G4/2  E4/6
      A4/4 A4/2  C5/3 B4/1 A4/2  G4/3 A4/1 G4/2  E4/6
      D5/4 D5/2  F5/3 D5/1 B4/2  C5/6  E5/6
      C5/3 G4/1 E4/2  G4/3 F4/1 D4/2  C4/9`,
    chords: `C/6 C/6 C/6 C/6 G7/6 G7/6 C/6 C/6 F/6 F/6 C/6 C/6 F/6 F/6 C/6 C/6 G7/6 G7/6 C/6 C/6 C/6 G7/6 C/9`,
  },
  {
    name: "Deck the Halls",
    bpm: 120,
    transpose: 12,
    melody: `
      G4/1.5 F4/.5 E4/1 D4/1  C4/1 D4/1 E4/1 C4/1  D4/.5 E4/.5 F4/.5 D4/.5 E4/1.5 D4/.5  C4/1 B3/1 C4/2
      G4/1.5 F4/.5 E4/1 D4/1  C4/1 D4/1 E4/1 C4/1  D4/.5 E4/.5 F4/.5 D4/.5 E4/1.5 D4/.5  C4/1 B3/1 C4/2
      D4/1.5 E4/.5 F4/1 D4/1  E4/1.5 F4/.5 G4/1 D4/1  E4/.5 F#4/.5 G4/1 A4/.5 B4/.5 C5/1  B4/1 A4/1 G4/2
      G4/1.5 F4/.5 E4/1 D4/1  C4/1 D4/1 E4/1 C4/1  A4/.5 A4/.5 A4/.5 A4/.5 G4/1.5 F4/.5  E4/1 D4/1 C4/2`,
    chords: `
      C/4 C/2 G/2 G7/4 C/1 G/1 C/2
      C/4 C/2 G/2 G7/4 C/1 G/1 C/2
      G/4 C/2 G/2 D/4 G/4
      C/4 C/2 G/2 F/2 C/2 G7/2 C/2`,
  },
];

// ── Notas y acordes ────────────────────────────────────────────────────────

const LETTER: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

/** Semitono de una letra con alteración ("F", "#") → 5 + 1. */
const pitchClass = (letter: string, accidental: string) =>
  (LETTER[letter] ?? 0) + (accidental === "#" ? 1 : accidental === "b" ? -1 : 0);

/** "F#4" → frecuencia en Hz (La4 = 440). */
export function noteFreq(name: string, transpose = 0): number {
  const m = /^([A-G])([#b]?)(-?\d)$/.exec(name);
  if (!m) throw new Error(`nota inválida: ${name}`);
  const [, letter = "C", acc = "", octave = "4"] = m;
  const midi = 12 * (Number(octave) + 1) + pitchClass(letter, acc) + transpose;
  return 440 * 2 ** ((midi - 69) / 12);
}

/** "D7" → raíz (MIDI en la octava 3) e intervalos. */
function chordNotes(sym: string): { root: number; intervals: number[] } {
  const m = /^([A-G])([#b]?)(m?)(7?)$/.exec(sym);
  if (!m) throw new Error(`acorde inválido: ${sym}`);
  const [, letter = "C", acc = "", minor = "", seventh = ""] = m;
  const root = 48 + pitchClass(letter, acc);
  const intervals = [0, minor ? 3 : 4, 7, ...(seventh ? [10] : [])];
  return { root, intervals };
}

const midiFreq = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

function tokens(s: string): [string, number][] {
  return s
    .trim()
    .split(/\s+/)
    .map((tok) => {
      const [a, b] = tok.split("/");
      const d = Number(b);
      if (!a || !(d > 0)) throw new Error(`figura inválida: ${tok}`);
      return [a, d];
    });
}

/** Convierte una canción en eventos con tiempos en segundos. */
export function compile(song: Song): { events: Ev[]; length: number } {
  const beat = 60 / song.bpm;
  const events: Ev[] = [];
  let t = 0;
  for (const [n, d] of tokens(song.melody)) {
    if (n !== "-") events.push({ t, kind: "mel", f: [noteFreq(n, song.transpose)], d: d * beat, v: 0.9 });
    t += d * beat;
  }
  const melodyLen = t;
  t = 0;
  for (const [sym, d] of tokens(song.chords)) {
    if (sym !== "-") {
      const { root, intervals } = chordNotes(sym);
      const len = d * beat;
      events.push({ t, kind: "bass", f: [midiFreq(root - 12)], d: Math.min(len, 2.4), v: 0.8 });
      if (d >= 4) events.push({ t: t + len / 2, kind: "bass", f: [midiFreq(root - 5)], d: Math.min(len / 2, 1.6), v: 0.6 });
      events.push({ t, kind: "pad", f: intervals.slice(0, 3).map((i) => midiFreq(root + 12 + i)), d: len, v: 0.5 });
    }
    t += d * beat;
  }
  const length = Math.max(melodyLen, t);
  if (song.sleigh) {
    for (let b = 0; b * beat < length - 0.01; b++) events.push({ t: b * beat, kind: "sleigh", f: [], d: 0.2, v: b % 2 ? 0.55 : 0.85 });
  }
  // Repeticiones.
  const reps = song.repeat ?? 1;
  const all: Ev[] = [];
  for (let r = 0; r < reps; r++) for (const e of events) all.push({ ...e, t: e.t + r * length });
  all.sort((a, b) => a.t - b.t);
  return { events: all, length: length * reps };
}

// ── Motor ──────────────────────────────────────────────────────────────────

let ctx: AudioContext | null = null;
let master: GainNode;
let musicBus: GainNode;
let sfxBus: GainNode;
let noise: AudioBuffer;
let sfxEnabled = false;
let musicVolume = 0.25;

/** Crea el contexto la primera vez. Si el navegador lo deja suspendido hasta
 *  que haya un clic o una tecla, se reanuda solo con el primer gesto. */
function audio(): AudioContext | null {
  if (ctx) return ctx;
  const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  ctx = new Ctor();
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -16;
  comp.ratio.value = 4;
  master = ctx.createGain();
  master.gain.value = 0.9;
  master.connect(comp).connect(ctx.destination);
  musicBus = ctx.createGain();
  musicBus.gain.value = volumeGain(musicVolume);
  musicBus.connect(master);
  sfxBus = ctx.createGain();
  sfxBus.gain.value = 0.42;
  sfxBus.connect(master);
  noise = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate);
  const data = noise.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  if (ctx.state === "suspended") {
    const resume = () => {
      void ctx?.resume();
      window.removeEventListener("pointerdown", resume, true);
      window.removeEventListener("keydown", resume, true);
    };
    window.addEventListener("pointerdown", resume, true);
    window.addEventListener("keydown", resume, true);
  }
  return ctx;
}

/** Volumen perceptivo: 25 % suena bajo pero se oye. */
const volumeGain = (v: number) => 0.85 * Math.pow(Math.max(0, Math.min(1, v)), 1.4);

// Instrumentos. `out` es el nodo al que se conectan.

/** Campana tipo celesta: parciales inarmónicos que se apagan rápido. */
function bell(c: AudioContext, out: AudioNode, t: number, f: number, v: number, decay = 1.4) {
  const partials: [number, number][] = [
    [1, 1],
    [2.0, 0.28],
    [2.76, 0.18],
    [5.4, 0.06],
  ];
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.22 * v, t + 0.006);
  g.gain.exponentialRampToValueAtTime(0.0001, t + decay);
  g.connect(out);
  for (const [ratio, amp] of partials) {
    const o = c.createOscillator();
    o.type = "sine";
    o.frequency.value = f * ratio;
    const pg = c.createGain();
    pg.gain.value = amp;
    o.connect(pg).connect(g);
    o.start(t);
    o.stop(t + decay + 0.05);
  }
}

function bass(c: AudioContext, out: AudioNode, t: number, f: number, d: number, v: number) {
  const o = c.createOscillator();
  o.type = "triangle";
  o.frequency.value = f;
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.32 * v, t + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  o.connect(g).connect(out);
  o.start(t);
  o.stop(t + d + 0.05);
}

/** Colchón suave de acordes, filtrado para que no tape la melodía. */
function pad(c: AudioContext, out: AudioNode, t: number, fs: number[], d: number, v: number) {
  const lp = c.createBiquadFilter();
  lp.type = "lowpass";
  lp.frequency.value = 1400;
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(0.045 * v, t + Math.min(0.25, d / 3));
  g.gain.setValueAtTime(0.045 * v, t + Math.max(0.3, d - 0.3));
  g.gain.linearRampToValueAtTime(0.0001, t + d);
  lp.connect(g).connect(out);
  for (const f of fs) {
    for (const detune of [-6, 6]) {
      const o = c.createOscillator();
      o.type = "triangle";
      o.frequency.value = f;
      o.detune.value = detune;
      o.connect(lp);
      o.start(t);
      o.stop(t + d + 0.05);
    }
  }
}

/** Cascabeles de trineo: ráfagas de ruido muy agudo. */
function sleigh(c: AudioContext, out: AudioNode, t: number, v: number, hits = 3) {
  for (let i = 0; i < hits; i++) {
    const s = c.createBufferSource();
    s.buffer = noise;
    const hp = c.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.value = 7000;
    const bp = c.createBiquadFilter();
    bp.type = "peaking";
    bp.frequency.value = 9500;
    bp.gain.value = 8;
    const g = c.createGain();
    const at = t + i * 0.028;
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(0.09 * v, at + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, at + 0.11);
    s.connect(hp).connect(bp).connect(g).connect(out);
    s.start(at, Math.random() * 0.3);
    s.stop(at + 0.13);
  }
}

// ── Música ─────────────────────────────────────────────────────────────────

const SONGS_FIRST: Song = SONGS[0] as Song;
const LOOKAHEAD_S = 0.35;
const GAP_S = 1.6;

class MusicPlayer {
  private timer: ReturnType<typeof setInterval> | null = null;
  private out: GainNode | null = null;
  private song = 0;
  private compiled = compile(SONGS_FIRST);
  private start = 0;
  private cursor = 0;

  get playing() {
    return this.timer !== null;
  }

  play() {
    const c = audio();
    if (!c || this.timer) return;
    this.out = c.createGain();
    this.out.gain.setValueAtTime(0.0001, c.currentTime);
    this.out.gain.exponentialRampToValueAtTime(1, c.currentTime + 1.2);
    this.out.connect(musicBus);
    this.start = c.currentTime + 0.15;
    this.cursor = 0;
    this.timer = setInterval(() => this.tick(), 60);
    this.tick();
  }

  /** Se apaga con un fundido; lo ya programado se corta con él. */
  stop() {
    if (!this.timer || !ctx || !this.out) return;
    clearInterval(this.timer);
    this.timer = null;
    const out = this.out;
    this.out = null;
    const now = ctx.currentTime;
    out.gain.cancelScheduledValues(now);
    out.gain.setValueAtTime(Math.max(out.gain.value, 0.0001), now);
    out.gain.exponentialRampToValueAtTime(0.0001, now + 0.5);
    setTimeout(() => out.disconnect(), 700);
    // La próxima vez sigue con la canción siguiente.
    this.next();
  }

  private next() {
    this.song = (this.song + 1) % SONGS.length;
    this.compiled = compile(SONGS[this.song] ?? SONGS_FIRST);
    this.cursor = 0;
  }

  private tick() {
    const c = ctx;
    if (!c || !this.out) return;
    // Con el contexto suspendido el tiempo no avanza: no se acumula nada.
    const horizon = c.currentTime + LOOKAHEAD_S;
    const { events, length } = this.compiled;
    for (let e = events[this.cursor]; e && this.start + e.t < horizon; e = events[++this.cursor]) {
      const at = Math.max(this.start + e.t, c.currentTime + 0.005);
      const f = e.f[0] ?? 440;
      if (e.kind === "mel") bell(c, this.out, at, f, e.v, Math.max(0.9, Math.min(2.2, e.d * 2.2)));
      else if (e.kind === "bass") bass(c, this.out, at, f, e.d, e.v);
      else if (e.kind === "pad") pad(c, this.out, at, e.f, e.d, e.v);
      else sleigh(c, this.out, at, e.v);
    }
    if (this.cursor >= events.length && c.currentTime > this.start + length) {
      const nextStart = this.start + length + GAP_S;
      this.next();
      this.start = nextStart;
    }
  }
}

const music = new MusicPlayer();

// ── API pública ────────────────────────────────────────────────────────────

export const sound = {
  /** Enciende o apaga la música (con fundido). */
  setMusic(on: boolean) {
    if (on) music.play();
    else music.stop();
  },
  get musicPlaying() {
    return music.playing;
  },
  /** Volumen de la música, 0-100. */
  setVolume(percent: number) {
    musicVolume = percent / 100;
    if (ctx) musicBus.gain.setTargetAtTime(volumeGain(musicVolume), ctx.currentTime, 0.08);
  },
  setSfx(on: boolean) {
    sfxEnabled = on;
  },

  // Efectos. No hacen nada si los sonidos están apagados.
  click() {
    const c = sfxEnabled ? audio() : null;
    if (!c) return;
    const notes = ["G6", "A6", "C7", "D7", "E7"];
    const note = notes[Math.floor(Math.random() * notes.length)] ?? "G6";
    bell(c, sfxBus, c.currentTime + 0.005, noteFreq(note), 0.45, 0.35);
  },
  /** Al pulsar «Jugar»: cascabeles y un arpegio que sube. */
  play() {
    const c = sfxEnabled ? audio() : null;
    if (!c) return;
    const t = c.currentTime + 0.01;
    for (let i = 0; i < 6; i++) sleigh(c, sfxBus, t + i * 0.07, 0.9 - i * 0.08, 4);
    ["C6", "E6", "G6", "C7"].forEach((n, i) => bell(c, sfxBus, t + 0.05 + i * 0.085, noteFreq(n), 0.8, 1.3));
  },
  /** Cambiar de pestaña: un destello corto. */
  page() {
    const c = sfxEnabled ? audio() : null;
    if (!c) return;
    const t = c.currentTime + 0.005;
    ["E7", "B6"].forEach((n, i) => bell(c, sfxBus, t + i * 0.05, noteFreq(n), 0.3, 0.4));
  },
  toggle(on: boolean) {
    const c = sfxEnabled ? audio() : null;
    if (!c) return;
    const t = c.currentTime + 0.005;
    const ns = on ? ["G5", "D6"] : ["D6", "G5"];
    ns.forEach((n, i) => bell(c, sfxBus, t + i * 0.07, noteFreq(n), 0.55, 0.6));
  },
  notify(kind: "success" | "error" | "info") {
    const c = sfxEnabled ? audio() : null;
    if (!c) return;
    const t = c.currentTime + 0.005;
    const ns = kind === "success" ? ["C6", "E6", "G6"] : kind === "error" ? ["E5", "C5"] : ["A5", "E6"];
    ns.forEach((n, i) => bell(c, sfxBus, t + i * 0.09, noteFreq(n), kind === "error" ? 0.5 : 0.6, 0.9));
  },
};

export const SONG_NAMES = SONGS.map((s) => s.name);

/** Para comprobar que todos los villancicos se leen bien (pruebas). */
export const songs: readonly Song[] = SONGS;
