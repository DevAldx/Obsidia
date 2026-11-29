// Sprites de Navidad en «píxeles» (bloques), estilo Minecraft, con diseño propio:
// muñeco de nieve, pinos nevados, árbol de Navidad, regalos y cabaña.
// Cada sprite es una lista de rectángulos [x, y, ancho, alto, color] en unidades
// de bloque; se dibujan con <rect> y shape-rendering="crispEdges".

export type Px = [x: number, y: number, w: number, h: number, fill: string];

const SNOW = "#f4f8ff";
const SHADE = "#d3e2f1";
const DEEP = "#b9cde3";
const COAL = "#1d1f26";
const RED = "#e0384a";
const GREEN = "#2fae66";
const CARROT = "#ff8a2a";
const STICK = "#6b4423";

// ── Muñeco de nieve (22 × 35) ──────────────────────────────────────────────

const ox = 2; // margen para los brazos
const s = (x: number, y: number, w: number, h: number, fill: string): Px => [x + ox, y, w, h, fill];

export const SNOWMAN = {
  w: 22,
  h: 35,
  body: [
    // Sombrero de copa con cinta roja
    s(6, 0, 6, 5, COAL),
    s(6, 3, 6, 1, RED),
    s(4, 5, 10, 1, COAL),
    // Cabeza
    s(5, 6, 8, 8, SNOW),
    s(11, 6, 2, 8, SHADE),
    s(5, 13, 8, 1, SHADE),
    s(7, 8, 1, 1, COAL),
    s(10, 8, 1, 1, COAL),
    s(9, 10, 2, 1, CARROT),
    s(11, 10, 2, 1, "#f07a1e"),
    s(13, 10, 1, 1, "#d9651a"),
    s(7, 11, 1, 1, COAL),
    s(8, 12, 1, 1, COAL),
    s(10, 12, 1, 1, COAL),
    s(11, 11, 1, 1, COAL),
    // Cuerpo
    s(4, 16, 10, 8, SNOW),
    s(12, 16, 2, 8, SHADE),
    s(4, 23, 10, 1, SHADE),
    s(8, 18, 2, 1, COAL),
    s(8, 21, 2, 1, COAL),
    // Base
    s(2, 24, 14, 11, SNOW),
    s(13, 24, 3, 11, SHADE),
    s(2, 34, 14, 1, DEEP),
    s(8, 27, 2, 1, COAL),
    s(8, 30, 2, 1, COAL),
    // Bufanda
    s(4, 14, 10, 2, RED),
    s(6, 14, 1, 2, GREEN),
    s(10, 14, 1, 2, GREEN),
    s(11, 16, 2, 4, RED),
    s(11, 18, 2, 1, GREEN),
    // Brazo izquierdo
    s(3, 19, 1, 1, STICK),
    s(2, 18, 1, 1, STICK),
    s(1, 17, 1, 1, STICK),
    s(1, 16, 1, 1, STICK),
    s(0, 17, 1, 1, STICK),
  ] as Px[],
  /** Brazo derecho (el que saluda); gira alrededor de `pivot`. */
  arm: [s(14, 19, 1, 1, STICK), s(15, 18, 1, 1, STICK), s(16, 17, 1, 1, STICK), s(17, 16, 1, 1, STICK), s(18, 15, 1, 1, STICK), s(19, 16, 1, 1, STICK)] as Px[],
  pivot: [14 + ox, 19.5] as [number, number],
};

// ── Pino nevado ────────────────────────────────────────────────────────────

/** Pino de `levels` pisos. Devuelve el sprite y su tamaño. */
export function pine(levels = 4, colors = { leaf: "#1f6b3e", dark: "#15502e", snow: SNOW }): { px: Px[]; w: number; h: number } {
  const w = 2 * (levels + 3) + 1;
  const cx = (w - 1) / 2;
  const px: Px[] = [];
  let y = 0;
  for (let i = 0; i < levels; i++) {
    for (let k = 0; k < 4; k++) {
      const half = i + k;
      px.push([cx - half, y, half * 2 + 1, 1, colors.leaf]);
      if (half > 0) px.push([cx + 1, y, half, 1, colors.dark]);
      if (k === 0) px.push([cx - half, y, half * 2 + 1, 1, colors.snow]);
      if (k === 3) {
        px.push([cx - half, y, 1, 1, colors.snow]);
        px.push([cx + half, y, 1, 1, colors.snow]);
      }
      y++;
    }
    y -= 1;
  }
  px.push([cx - 1, y + 1, 3, 3, "#5a3a22"]);
  px.push([cx + 1, y + 1, 1, 3, "#432a18"]);
  return { px, w, h: y + 4 };
}

/** Árbol de Navidad: pino con bolas de colores y estrella. */
export function christmasTree(levels = 5): { px: Px[]; w: number; h: number } {
  const t = pine(levels);
  const cx = (t.w - 1) / 2;
  const balls = ["#ff4d5e", "#ffd35c", "#5fb4ff", "#ff8a2a", "#f4f8ff"];
  const px = [...t.px.map(([x, y, w, h, f]): Px => [x, y + 2, w, h, f])];
  let n = 0;
  for (let i = 0; i < levels; i++) {
    const row = 2 + i * 3 + 3;
    const half = i + 2;
    for (let x = cx - half + 1; x <= cx + half - 1; x += 3) {
      px.push([x, row, 1, 1, balls[n++ % balls.length] ?? RED]);
    }
  }
  // Estrella
  px.push([cx - 1, 1, 3, 1, "#ffd35c"]);
  px.push([cx, 0, 1, 3, "#ffd35c"]);
  px.push([cx, 1, 1, 1, "#fff3b0"]);
  return { px, w: t.w, h: t.h + 2 };
}

/** Regalo de `w × h` con lazo. */
export function present(w: number, h: number, box: string, ribbon: string): Px[] {
  const mid = Math.floor(w / 2);
  return [
    [0, 1, w, h - 1, box],
    [w - 2, 1, 2, h - 1, "rgba(0,0,0,0.18)"],
    [0, 1, w, 1, "rgba(255,255,255,0.2)"],
    [mid, 1, 1, h - 1, ribbon],
    [0, Math.floor(h / 2), w, 1, ribbon],
    [mid - 1, 0, 1, 1, ribbon],
    [mid + 1, 0, 1, 1, ribbon],
  ];
}

/** Cabaña nevada con ventanas encendidas (26 × 22). */
export const CABIN: { px: Px[]; w: number; h: number; windows: Px[] } = (() => {
  const wood = "#7a4a2a";
  const woodDark = "#5c3620";
  const roof = "#8c2232";
  const px: Px[] = [];
  // Tejado escalonado
  for (let r = 0; r < 7; r++) px.push([6 - r + 3, 2 + r, 14 + r * 2 - 6 + 2, 1, roof]);
  // Nieve sobre el tejado
  for (let r = 0; r < 7; r++) px.push([6 - r + 3, 2 + r, 2, 1, SNOW]);
  px.push([9, 1, 10, 2, SNOW]);
  // Chimenea
  px.push([18, 0, 3, 5, "#4a4f5c"]);
  px.push([18, 0, 3, 1, SNOW]);
  // Paredes de troncos
  for (let r = 9; r < 22; r++) px.push([3, r, 22, 1, r % 2 ? wood : woodDark]);
  // Puerta
  px.push([12, 14, 4, 8, "#3a2214"]);
  px.push([15, 18, 1, 1, "#ffd35c"]);
  // Nieve al pie
  px.push([0, 21, 28, 1, SNOW]);
  const windows: Px[] = [
    [5, 12, 4, 4, "#ffd27a"],
    [19, 12, 4, 4, "#ffd27a"],
  ];
  return { px, w: 28, h: 22, windows };
})();
