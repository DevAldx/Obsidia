<script lang="ts">
  /** Navidad: nieve, guirnalda de luces, música y sonidos de la interfaz.
   *  Solo hace algo cuando la decoración está activa (Ajustes → Apariencia). */
  import { api } from "../lib/api";
  import { app, applyUi } from "../lib/app.svelte";
  import { holidayActive } from "../lib/holiday";
  import { nav } from "../lib/nav.svelte";
  import { sound } from "../lib/sound";
  import HolidayScene from "./HolidayScene.svelte";

  const ui = $derived(app.settings?.ui);

  // La fecha se revisa cada media hora: el 1 de diciembre se enciende sola.
  let now = $state(new Date());
  $effect(() => {
    const id = setInterval(() => (now = new Date()), 30 * 60 * 1000);
    return () => clearInterval(id);
  });
  const active = $derived(holidayActive(ui, now));
  $effect(() => {
    if (ui) {
      void active;
      applyUi(ui);
    }
  });

  // ── Música: suena salvo que esté silenciada, estés jugando o el launcher
  // esté minimizado. ──
  let visible = $state(typeof document === "undefined" || document.visibilityState === "visible");
  $effect(() => {
    const onVis = () => (visible = document.visibilityState === "visible");
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  });
  const playingMinecraft = $derived(Object.values(app.games).includes("running"));
  const musicOn = $derived(active && !!ui?.holiday_music && !playingMinecraft && visible);

  // Icono de la barra de tareas. También al quitar el icono propio (Apariencia).
  $effect(() => {
    if (!ui) return;
    void app.launcherIcon;
    api.setHolidayIcon(active).catch(() => {});
  });

  $effect(() => sound.setVolume(ui?.holiday_volume ?? 25));
  $effect(() => sound.setSfx(active && !!ui?.holiday_sounds));
  $effect(() => sound.setMusic(musicOn));
  $effect(() => () => sound.setMusic(false));

  // ── Sonidos de clic. «Jugar» tiene el suyo; las pestañas suenan al cambiar. ──
  $effect(() => {
    if (!active) return;
    const onClick = (e: MouseEvent) => {
      const el = (e.target as Element | null)?.closest?.(
        "button, a[href], [role='button'], [role='tab'], select, input[type='checkbox'], input[type='radio']",
      );
      if (!el || (el as HTMLButtonElement).disabled) return;
      if (el.closest(".play.go")) sound.play();
      else if (el.closest(".topbar nav") || el.closest("[data-no-click-sound]")) return;
      else sound.click();
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  });
  let lastPage = nav.page;
  $effect(() => {
    if (nav.page !== lastPage) {
      lastPage = nav.page;
      sound.page();
    }
  });

  // ── Nieve ──
  const snowing = $derived(active && ui?.animations !== false);
  let canvas = $state<HTMLCanvasElement | null>(null);

  interface Flake {
    x: number;
    y: number;
    r: number;
    speed: number;
    drift: number;
    phase: number;
    alpha: number;
  }

  $effect(() => {
    const cv = canvas;
    if (!snowing || !cv) return;
    const g = cv.getContext("2d");
    if (!g) return;
    let w = 0;
    let h = 0;
    let flakes: Flake[] = [];
    const make = (top = false): Flake => ({
      x: Math.random() * w,
      y: top ? -10 : Math.random() * h,
      r: 0.8 + Math.random() * 2.4,
      speed: 18 + Math.random() * 42,
      drift: 8 + Math.random() * 22,
      phase: Math.random() * Math.PI * 2,
      alpha: 0.35 + Math.random() * 0.55,
    });
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth;
      h = window.innerHeight;
      cv.width = w * dpr;
      cv.height = h * dpr;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.min(140, Math.round((w * h) / 14000));
      flakes = Array.from({ length: count }, () => make());
    };
    resize();
    window.addEventListener("resize", resize);

    let raf = 0;
    let last = performance.now();
    const frame = (t: number) => {
      const dt = Math.min(0.05, (t - last) / 1000);
      last = t;
      g.clearRect(0, 0, w, h);
      g.fillStyle = "#fff";
      for (const f of flakes) {
        f.y += f.speed * dt;
        f.phase += dt * 0.9;
        const x = f.x + Math.sin(f.phase) * f.drift;
        if (f.y - f.r > h) Object.assign(f, make(true));
        g.globalAlpha = f.alpha;
        g.beginPath();
        g.arc(x, f.y, f.r, 0, Math.PI * 2);
        g.fill();
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
    };
  });

  // ── Guirnalda: bombillas colgando de un cable ondulado ──
  const BULBS = 34;
  const sag = (i: number) => Math.sin((i / BULBS) * Math.PI * 2 * 5) * 5 + 7;
  const wire = Array.from({ length: 201 }, (_, k) => {
    const i = (k / 200) * BULBS;
    return `${(k / 200) * 1000},${sag(i - 0.5).toFixed(2)}`;
  }).join(" ");
</script>

{#if active}
  <!-- Fondo navideño, salvo que el jugador haya puesto su propio fondo -->
  {#if !app.launcherBackground}<HolidayScene />{/if}
  {#if snowing}
    <canvas class="snow" bind:this={canvas} aria-hidden="true"></canvas>
  {/if}
  <div class="garland" aria-hidden="true">
    <svg viewBox="0 0 1000 20" preserveAspectRatio="none"><polyline points={wire} /></svg>
    {#each Array(BULBS) as _, i}
      <span class="bulb c{i % 4}" style:left={`${((i + 0.5) / BULBS) * 100}%`} style:top={`${sag(i) - 1}px`} style:animation-delay={`${(i * 0.37) % 2.4}s`}></span>
    {/each}
  </div>
{/if}

<style>
  .snow {
    position: fixed;
    inset: 0;
    width: 100%;
    height: 100%;
    z-index: 15;
    pointer-events: none;
  }
  .garland {
    position: fixed;
    top: calc(var(--topbar-h) - 2px);
    left: 0;
    right: 0;
    height: 26px;
    z-index: 19;
    pointer-events: none;
  }
  .garland svg {
    position: absolute;
    inset: 0 0 auto 0;
    width: 100%;
    height: 20px;
    overflow: visible;
  }
  .garland polyline {
    fill: none;
    stroke: #1d3a26;
    stroke-width: 1.6;
    vector-effect: non-scaling-stroke;
  }
  .bulb {
    position: absolute;
    width: 7px;
    height: 11px;
    margin-left: -3.5px;
    border-radius: 45% 45% 50% 50% / 35% 35% 65% 65%;
    background: var(--bulb);
    box-shadow: 0 0 6px 1px var(--bulb), 0 0 14px 2px color-mix(in srgb, var(--bulb) 45%, transparent);
    animation: twinkle 2.4s ease-in-out infinite;
  }
  /* Casquillo */
  .bulb::before {
    content: "";
    position: absolute;
    top: -3px;
    left: 1.5px;
    width: 4px;
    height: 4px;
    border-radius: 1px;
    background: #4a5a4c;
  }
  .c0 { --bulb: #ff4d5e; }
  .c1 { --bulb: #ffd35c; }
  .c2 { --bulb: #4ee08a; }
  .c3 { --bulb: #5fb4ff; }
  @keyframes twinkle {
    0%, 100% { opacity: 1; filter: brightness(1.15); }
    50% { opacity: 0.45; filter: brightness(0.7); box-shadow: 0 0 2px 0 var(--bulb); }
  }
</style>
