<script lang="ts">
  /** Fondo de Navidad: noche estrellada, aurora, montañas, pinos, cabaña,
   *  árbol con regalos y muñecos de nieve de bloques. Todo vectorial. */
  import { CABIN, SNOWMAN, christmasTree, pine, present, type Px } from "../lib/pixelart";

  // Estrellas con una semilla fija: siempre el mismo cielo.
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const stars = Array.from({ length: 90 }, () => ({
    x: rnd() * 1600,
    y: rnd() * 470,
    r: 0.8 + rnd() * 1.8,
    twinkle: rnd() < 0.3,
    delay: rnd() * 4,
  }));

  const far = pine(3, { leaf: "#1b3a3a", dark: "#163030", snow: "#c9d8ec" });
  const mid = pine(4, { leaf: "#1a4f35", dark: "#143e2a", snow: "#e4eef9" });
  const near = pine(5);
  const tree = christmasTree(5);

  /** Sprites colocados: [sprite, x, y (base), escala en px por bloque]. */
  const farTrees: [number, number][] = [
    [60, 640], [150, 652], [700, 628], [780, 640], [1010, 636], [1490, 646], [1555, 632],
  ];
  const midTrees: [number, number][] = [
    [330, 720], [870, 716], [960, 730], [1270, 722], [1530, 728],
  ];
  const nearTrees: [number, number][] = [
    [40, 860], [1560, 868],
  ];
  const gifts: [Px[], number, number][] = [
    [present(6, 5, "#e0384a", "#ffd35c"), 300, 838],
    [present(5, 6, "#2fae66", "#f4f8ff"), 352, 838],
    [present(7, 4, "#5fb4ff", "#e0384a"), 396, 838],
  ];
  const place = (px: Px[], w: number, h: number, x: number, base: number, k: number) => ({ px, x: x - (w * k) / 2, y: base - h * k, k });
  const cab = place(CABIN.px, CABIN.w, CABIN.h, 1140, 748, 6);
  const xt = place(tree.px, tree.w, tree.h, 230, 845, 10);
  const snowmen: [number, number, number, boolean][] = [
    [560, 846, 5, true],
    [1400, 852, 4, false],
    [760, 792, 3, false],
  ];
</script>

<div class="scene" aria-hidden="true">
  <svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMax slice">
    <defs>
      <linearGradient id="hs-sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#070b1c" />
        <stop offset="0.55" stop-color="#101a38" />
        <stop offset="1" stop-color="#1c2a4c" />
      </linearGradient>
      <linearGradient id="hs-aurora" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stop-color="#2fe0a0" stop-opacity="0" />
        <stop offset="0.35" stop-color="#2fe0a0" stop-opacity="0.55" />
        <stop offset="0.7" stop-color="#5fb4ff" stop-opacity="0.4" />
        <stop offset="1" stop-color="#9a6bff" stop-opacity="0" />
      </linearGradient>
      <radialGradient id="hs-moon" cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stop-color="#fffbe8" stop-opacity="0.35" />
        <stop offset="1" stop-color="#fffbe8" stop-opacity="0" />
      </radialGradient>
      <radialGradient id="hs-window" cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stop-color="#ffd27a" stop-opacity="0.55" />
        <stop offset="1" stop-color="#ffd27a" stop-opacity="0" />
      </radialGradient>
      <filter id="hs-blur" x="-10%" y="-50%" width="120%" height="200%"><feGaussianBlur stdDeviation="22" /></filter>
    </defs>

    <rect width="1600" height="900" fill="url(#hs-sky)" />

    <!-- Aurora -->
    <g filter="url(#hs-blur)" opacity="0.32">
      <path d="M-50 210 C 250 120, 520 260, 820 170 S 1350 110, 1650 200 L 1650 250 C 1350 170, 1100 300, 820 230 S 250 190, -50 270 Z" fill="url(#hs-aurora)" />
      <path d="M100 300 C 400 230, 700 330, 1000 260 S 1400 230, 1600 290 L 1600 320 C 1350 270, 1050 350, 900 310 S 350 280, 100 330 Z" fill="url(#hs-aurora)" opacity="0.6" />
    </g>

    <!-- Estrellas -->
    {#each stars as s}
      <circle cx={s.x} cy={s.y} r={s.r} fill="#ffffff" class:twinkle={s.twinkle} style:animation-delay={`${s.delay}s`} opacity="0.85" />
    {/each}

    <!-- Luna -->
    <circle cx="1340" cy="150" r="130" fill="url(#hs-moon)" />
    <circle cx="1340" cy="150" r="56" fill="#f6f1da" />
    <circle cx="1322" cy="138" r="11" fill="#e3dcbf" />
    <circle cx="1356" cy="170" r="8" fill="#e3dcbf" />
    <circle cx="1352" cy="128" r="5" fill="#e3dcbf" />

    <!-- Montañas al fondo con cumbres nevadas -->
    <path d="M0 640 L120 520 L210 590 L330 470 L460 600 L560 540 L700 640 L820 500 L930 590 L1060 460 L1190 600 L1300 530 L1420 620 L1520 540 L1600 600 L1600 900 L0 900 Z" fill="#1a2645" />
    <path d="M330 470 L372 512 L350 508 L332 524 L312 506 L292 512 Z M820 500 L858 538 L838 534 L820 548 L802 534 L784 540 Z M1060 460 L1104 504 L1080 500 L1060 516 L1040 500 L1016 506 Z M120 520 L150 550 L132 548 L118 560 L104 548 L92 552 Z M1520 540 L1548 568 L1532 566 L1520 576 L1508 566 L1494 568 Z" fill="#dfe8f5" opacity="0.85" />

    <!-- Pinos lejanos -->
    {#each farTrees as [x, base]}
      {@const p = place(far.px, far.w, far.h, x, base, 5)}
      <g transform={`translate(${p.x} ${p.y}) scale(${p.k})`} shape-rendering="crispEdges">
        {#each p.px as [rx, ry, rw, rh, f]}<rect x={rx} y={ry} width={rw} height={rh} fill={f} />{/each}
      </g>
    {/each}

    <!-- Colinas nevadas -->
    <path d="M0 700 C 200 650, 380 690, 560 670 S 900 640, 1100 680 S 1420 650, 1600 690 L1600 900 L0 900 Z" fill="#5d7092" />
    <path d="M0 740 C 220 700, 420 745, 640 720 S 1000 700, 1200 735 S 1450 710, 1600 740 L1600 900 L0 900 Z" fill="#71849f" />

    <!-- Pinos medios -->
    {#each midTrees as [x, base]}
      {@const p = place(mid.px, mid.w, mid.h, x, base, 6)}
      <g transform={`translate(${p.x} ${p.y}) scale(${p.k})`} shape-rendering="crispEdges">
        {#each p.px as [rx, ry, rw, rh, f]}<rect x={rx} y={ry} width={rw} height={rh} fill={f} />{/each}
      </g>
    {/each}

    <!-- Cabaña con humo -->
    <g class="smoke">
      <circle cx="1255" cy="610" r="10" fill="#c9d3e2" opacity="0.35" />
      <circle cx="1268" cy="585" r="14" fill="#c9d3e2" opacity="0.25" />
      <circle cx="1284" cy="556" r="18" fill="#c9d3e2" opacity="0.15" />
    </g>
    <circle cx={1140 - 50} cy={748 - 60} r="70" fill="url(#hs-window)" class="glow" />
    <circle cx={1140 + 34} cy={748 - 60} r="70" fill="url(#hs-window)" class="glow" />
    <g transform={`translate(${cab.x} ${cab.y}) scale(${cab.k})`} shape-rendering="crispEdges">
      {#each cab.px as [rx, ry, rw, rh, f]}<rect x={rx} y={ry} width={rw} height={rh} fill={f} />{/each}
      {#each CABIN.windows as [rx, ry, rw, rh, f]}<rect x={rx} y={ry} width={rw} height={rh} fill={f} class="window" />{/each}
    </g>

    <!-- Suelo delantero -->
    <path d="M0 800 C 260 770, 520 810, 800 790 S 1300 770, 1600 805 L1600 900 L0 900 Z" fill="#8798b3" />
    <path d="M0 850 C 300 830, 640 860, 960 842 S 1400 835, 1600 855 L1600 900 L0 900 Z" fill="#9aabc4" />

    <!-- Árbol de Navidad con regalos -->
    <g transform={`translate(${xt.x} ${xt.y}) scale(${xt.k})`} shape-rendering="crispEdges">
      {#each xt.px as [rx, ry, rw, rh, f]}<rect x={rx} y={ry} width={rw} height={rh} fill={f} />{/each}
    </g>
    {#each gifts as [px, x, base]}
      <g transform={`translate(${x} ${base - 6 * 7}) scale(7)`} shape-rendering="crispEdges">
        {#each px as [rx, ry, rw, rh, f]}<rect x={rx} y={ry} width={rw} height={rh} fill={f} />{/each}
      </g>
    {/each}

    <!-- Pinos cercanos -->
    {#each nearTrees as [x, base]}
      {@const p = place(near.px, near.w, near.h, x, base, 9)}
      <g transform={`translate(${p.x} ${p.y}) scale(${p.k})`} shape-rendering="crispEdges">
        {#each p.px as [rx, ry, rw, rh, f]}<rect x={rx} y={ry} width={rw} height={rh} fill={f} />{/each}
      </g>
    {/each}

    <!-- Muñecos de nieve -->
    {#each snowmen as [x, base, k, waving]}
      {@const p = place(SNOWMAN.body, SNOWMAN.w, SNOWMAN.h, x, base, k)}
      <g transform={`translate(${p.x} ${p.y}) scale(${p.k})`} shape-rendering="crispEdges">
        {#each SNOWMAN.body as [rx, ry, rw, rh, f]}<rect x={rx} y={ry} width={rw} height={rh} fill={f} />{/each}
        <g class:wave={waving}>
          {#each SNOWMAN.arm as [rx, ry, rw, rh, f]}<rect x={rx} y={ry} width={rw} height={rh} fill={f} />{/each}
        </g>
      </g>
    {/each}
  </svg>
  <!-- Oscurece un poco para que la interfaz se lea bien encima -->
  <div class="dim"></div>
</div>

<style>
  .scene {
    position: fixed;
    inset: 0;
    z-index: 0;
    pointer-events: none;
    background: #0b1228;
  }
  svg {
    width: 100%;
    height: 100%;
    display: block;
  }
  .dim {
    position: absolute;
    inset: 0;
    background: linear-gradient(180deg, rgb(5 6 14 / 0.35), rgb(5 6 14 / 0.12) 45%, rgb(5 6 14 / 0.5) 100%);
  }
  .twinkle {
    animation: twinkle 3.2s ease-in-out infinite;
  }
  @keyframes twinkle {
    50% { opacity: 0.2; }
  }
  .window {
    animation: flicker 4s ease-in-out infinite;
  }
  .glow {
    animation: flicker 4s ease-in-out infinite;
  }
  @keyframes flicker {
    0%, 100% { opacity: 1; }
    40% { opacity: 0.85; }
    60% { opacity: 0.95; }
  }
  .smoke {
    animation: smoke 6s ease-in-out infinite;
  }
  @keyframes smoke {
    0%, 100% { transform: translate(0, 0); opacity: 1; }
    50% { transform: translate(8px, -10px); opacity: 0.7; }
  }
  /* El brazo gira desde el hombro: esquina inferior izquierda de su caja. */
  .wave {
    transform-box: fill-box;
    transform-origin: 0% 90%;
    animation: wave 1.6s ease-in-out infinite;
  }
  @keyframes wave {
    0%, 100% { transform: rotate(0deg); }
    50% { transform: rotate(-28deg); }
  }
</style>
