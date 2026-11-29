<script lang="ts">
  import { onMount } from "svelte";
  import { listen, type UnlistenFn } from "@tauri-apps/api/event";
  import { api } from "./lib/api";
  import { applyUi } from "./lib/app.svelte";
  import type { StartupProgress } from "./lib/types";
  import Logo from "./components/Logo.svelte";
  import PixelSnowman from "./components/PixelSnowman.svelte";
  import { holidayActive } from "./lib/holiday";

  let holiday = $state(false);
  // Copos de la pantalla de carga (CSS, sin canvas).
  const flakes = Array.from({ length: 40 }, (_, i) => ({
    left: (i * 37) % 100,
    delay: -((i * 1.37) % 8),
    dur: 6 + ((i * 7) % 6),
    size: 2 + (i % 3),
  }));

  const stepNames = ["Configuración", "Actualización", "Java", "Instancias", "Listo"];

  let progress = $state<StartupProgress>({
    step: 0,
    total: stepNames.length,
    percent: 4,
    label: "Iniciando Obsidia",
    detail: "Preparando la ventana de bienvenida…",
    done: false,
    version: "",
  });
  let icon = $state<string | null>(null);

  onMount(() => {
    let disposed = false;
    let unlisten: UnlistenFn | undefined;

    // La ventana nace oculta para no verse vacía; se muestra con el contenido
    // ya montado. (requestAnimationFrame no corre en ventanas ocultas.)
    setTimeout(() => {
      if (!disposed) void api.splashReady().catch(() => {});
    }, 0);

    void (async () => {
      // Primero escuchamos y después pedimos el estado: si el arranque ya
      // avanzó, `getStartupProgress` devuelve el último paso conocido.
      try {
        unlisten = await listen<StartupProgress>("startup-progress", (event) => {
          if (!disposed) progress = event.payload;
        });
        if (disposed) {
          unlisten();
          return;
        }
        const current = await api.getStartupProgress();
        if (!disposed && current.step >= progress.step) progress = current;
      } catch {
        // La animación sigue con el estado local; el fallback de Rust abrirá
        // la ventana principal aunque este comando falle.
      }

      try {
        const settings = await api.getSettings();
        if (!disposed) {
          applyUi(settings.ui);
          holiday = holidayActive(settings.ui);
        }
      } catch {
        // Tema predeterminado.
      }

      try {
        const custom = await api.getLauncherIcon();
        if (!disposed && custom) {
          icon = `data:${custom.mime};base64,${custom.data_base64}`;
        }
      } catch {
        // Icono predeterminado.
      }
    })();

    return () => {
      disposed = true;
      unlisten?.();
    };
  });
</script>

<div class="splash" class:xmas={holiday}>
  <div class="veins" aria-hidden="true"></div>
  {#if holiday}
    <div class="flakes" aria-hidden="true">
      {#each flakes as f}
        <i style:left={`${f.left}%`} style:width={`${f.size}px`} style:height={`${f.size}px`} style:animation-delay={`${f.delay}s`} style:animation-duration={`${f.dur}s`}></i>
      {/each}
    </div>
    <div class="ground" aria-hidden="true">
      <span class="buddy"><PixelSnowman size={86} wave /></span>
    </div>
  {/if}

  <div class="stage">
    <div class="mark">
      <Logo size={76} custom={icon} {holiday} />
    </div>

    <h1>OBSIDIA</h1>
    <p class="tagline">{holiday ? "¡Feliz Navidad!" : "Forjado para jugar"}</p>

    <div class="status" aria-live="polite">
      <div class="status-line">
        <span class="label">{progress.label}</span>
        <span class="percent">{Math.round(progress.percent)}%</span>
      </div>
      <div
        class="track"
        role="progressbar"
        aria-label="Progreso de inicio"
        aria-valuemin="0"
        aria-valuemax="100"
        aria-valuenow={Math.round(progress.percent)}
      >
        <div class="fill" style:width={`${progress.percent}%`}></div>
      </div>
      <div class="steps" aria-hidden="true">
        {#each stepNames as name, index}
          <span
            class="step"
            class:done={progress.step > index + 1}
            class:current={progress.step === index + 1}
            title={name}
          ></span>
        {/each}
        <span class="detail">{progress.detail ?? "Preparando Obsidia…"}</span>
      </div>
    </div>
  </div>

  <footer>
    <span>v{progress.version || "…"}</span>
    <span>© 2026 Obsidia · No afiliado a Mojang Studios</span>
  </footer>
</div>

<style>
  .splash {
    position: relative;
    display: flex;
    flex-direction: column;
    height: 100%;
    overflow: hidden;
    background:
      radial-gradient(420px 260px at 50% 38%, rgb(160 107 255 / 0.2), transparent 70%),
      linear-gradient(170deg, #110d1a 0%, #09080d 60%, #060509 100%);
    color: var(--text);
    user-select: none;
    border: 1px solid rgb(255 255 255 / 0.06);
  }
  /* Vetas isométricas fijas: sin animación ni desenfoque. */
  .veins {
    position: absolute;
    inset: 0;
    opacity: 0.6;
    background-image:
      repeating-linear-gradient(30deg, rgb(255 255 255 / 0.025) 0 1px, transparent 1px 38px),
      repeating-linear-gradient(150deg, rgb(255 255 255 / 0.025) 0 1px, transparent 1px 38px);
    mask-image: radial-gradient(circle at 50% 45%, #000 0%, transparent 70%);
    pointer-events: none;
  }
  .stage {
    position: relative;
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding: 0 48px;
  }
  .mark {
    margin-bottom: 16px;
    animation: hover 3.6s ease-in-out infinite;
  }
  h1 {
    font-family: var(--font-display);
    font-size: 30px;
    font-weight: 700;
    letter-spacing: 0.32em;
    margin-right: -0.32em;
  }
  .tagline {
    margin-top: 4px;
    font-size: 11px;
    letter-spacing: 0.26em;
    text-transform: uppercase;
    color: var(--muted);
  }
  .status {
    width: min(400px, 100%);
    margin-top: 30px;
  }
  .status-line {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    margin-bottom: 8px;
    font-size: 12px;
  }
  .label {
    font-weight: 600;
  }
  .percent {
    font-variant-numeric: tabular-nums;
    color: var(--accent-hover);
    font-weight: 600;
  }
  .track {
    height: 4px;
    background: rgb(255 255 255 / 0.08);
    overflow: hidden;
  }
  .fill {
    height: 100%;
    background: var(--accent);
    transition: width 360ms cubic-bezier(0.2, 0.7, 0.2, 1);
  }
  .steps {
    display: flex;
    align-items: center;
    gap: 5px;
    margin-top: 10px;
  }
  .step {
    width: 6px;
    height: 6px;
    background: rgb(255 255 255 / 0.15);
    transition: background 200ms ease;
  }
  .step.done {
    background: var(--accent);
  }
  .step.current {
    background: var(--accent-hover);
    animation: blink 900ms ease-in-out infinite;
  }
  .detail {
    margin-left: 8px;
    font-size: 11px;
    color: var(--muted);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  footer {
    position: relative;
    display: flex;
    justify-content: space-between;
    padding: 12px 18px;
    font-size: 10px;
    letter-spacing: 0.06em;
    color: rgb(255 255 255 / 0.35);
  }
  @keyframes hover {
    50% { transform: translateY(-4px); }
  }
  @keyframes blink {
    50% { opacity: 0.4; }
  }

  /* ── Navidad ── */
  .splash.xmas {
    background:
      radial-gradient(420px 260px at 50% 36%, rgb(224 56 74 / 0.22), transparent 70%),
      radial-gradient(500px 300px at 80% 100%, rgb(47 174 102 / 0.16), transparent 70%),
      linear-gradient(170deg, #0d1630 0%, #0a0f22 60%, #070a16 100%);
  }
  .xmas .veins {
    opacity: 0.25;
  }
  .xmas .tagline {
    color: var(--holiday-gold, #f4c55c);
  }
  .xmas .fill {
    background: repeating-linear-gradient(-45deg, #e0384a 0 6px, #fdf2ea 6px 12px);
  }
  .xmas .step.done,
  .xmas .step.current {
    background: #2fae66;
  }
  .flakes {
    position: absolute;
    inset: 0;
    pointer-events: none;
    overflow: hidden;
  }
  .flakes i {
    position: absolute;
    top: -6px;
    border-radius: 50%;
    background: #fff;
    opacity: 0.8;
    animation: fall linear infinite;
  }
  @keyframes fall {
    to { transform: translate(18px, 110vh); }
  }
  .ground {
    position: absolute;
    left: 0;
    right: 0;
    bottom: 0;
    height: 46px;
    background: radial-gradient(120% 90px at 50% 100%, #e6eef9 60%, transparent 61%);
    pointer-events: none;
  }
  .buddy {
    position: absolute;
    right: 28px;
    bottom: 40px;
  }
  /* El pie queda sobre la nieve: texto oscuro para que se lea. */
  .xmas footer {
    position: relative;
    z-index: 1;
    color: rgb(36 52 84 / 0.85);
    font-weight: 600;
  }
</style>
