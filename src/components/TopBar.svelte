<script lang="ts">
  import { getCurrentWindow, type Window } from "@tauri-apps/api/window";
  import { app } from "../lib/app.svelte";
  import { holidayActive } from "../lib/holiday";
  import { nav, type Page } from "../lib/nav.svelte";
  import { sound } from "../lib/sound";
  import { toasts } from "../lib/toast.svelte";
  import Icon, { type IconName } from "./Icon.svelte";
  import Logo from "./Logo.svelte";
  import AccountMenu from "./AccountMenu.svelte";

  const items: { id: Page; label: string; icon: IconName; xmas: IconName }[] = [
    { id: "home", label: "Inicio", icon: "home", xmas: "tree" },
    { id: "instances", label: "Instancias", icon: "library", xmas: "gift" },
    { id: "discover", label: "Descubrir", icon: "compass", xmas: "star" },
    { id: "settings", label: "Ajustes", icon: "settings", xmas: "snowflake" },
  ];

  // En un navegador normal (vite dev sin Tauri) no hay ventana que controlar.
  const win: Window | null = (() => {
    try {
      return getCurrentWindow();
    } catch {
      return null;
    }
  })();

  /** Primer juego activo: se muestra como indicador en la barra. */
  const activity = $derived.by(() => {
    const entry = Object.entries(app.games)[0];
    if (!entry) return null;
    const [id, state] = entry;
    const inst = app.list.instances.find((i) => i.id === id);
    const p = app.progress[id];
    const pct = p && p.total > 0 ? Math.min(100, Math.round((p.done / p.total) * 100)) : null;
    return { id, state, name: inst?.name ?? id, phase: p?.phase ?? "Preparando", pct };
  });

  // Navidad: gorro en el logo y botón para silenciar la música.
  const holiday = $derived(holidayActive(app.settings?.ui));
  const musicOn = $derived(!!app.settings?.ui.holiday_music);

  /** Instalación en segundo plano (modpack o código por importación). */
  const install = $derived(app.activeInstall);
  const installProgress = $derived(install ? app.progress[install.token] : undefined);
  const installPct = $derived(
    installProgress && installProgress.total > 0
      ? Math.min(100, Math.round((installProgress.done / installProgress.total) * 100))
      : null,
  );
  async function toggleMusic() {
    const on = !musicOn;
    sound.toggle(on);
    try {
      await app.setHolidayMusic(on);
    } catch (e) {
      toasts.error(e, "No se pudo guardar");
    }
  }
</script>

<header class="topbar" data-tauri-drag-region>
  <button class="brand" onclick={() => nav.go("home")} title="Obsidia">
    <span class="logo-wrap">
      <Logo size={26} custom={app.launcherIcon} />
      {#if holiday && app.launcherIcon}
        <!-- Gorro de Papá Noel sobre el icono propio (el de Obsidia ya trae el suyo) -->
        <svg class="santa-hat" viewBox="0 0 32 26" aria-hidden="true">
          <path d="M4 20 C6 9 13 3 21 4 C25 4.5 28 8 27 13 L24 11 C23 15 22 18 22 20 Z" fill="#e0384a" />
          <path d="M9 9 C13 5 18 4 22 5" fill="none" stroke="#ff7a86" stroke-width="1.5" stroke-linecap="round" opacity=".7" />
          <rect x="2" y="18.5" width="23" height="6" rx="3" fill="#f4f1ea" />
          <circle cx="27" cy="13.5" r="3.4" fill="#f4f1ea" />
        </svg>
      {/if}
    </span>
    <span class="wordmark">OBSIDIA</span>
    {#if holiday}<span class="flake"><Icon name="snowflake" size={13} /></span>{/if}
  </button>

  <nav aria-label="Secciones">
    {#each items as item (item.id)}
      <button
        class:active={nav.page === item.id || (item.id === "discover" && nav.page === "modpack")}
        onclick={() => nav.go(item.id)}
        aria-current={nav.page === item.id || (item.id === "discover" && nav.page === "modpack") ? "page" : undefined}
      >
        <Icon name={holiday ? item.xmas : item.icon} size={16} />
        <span>{item.label}</span>
      </button>
    {/each}
  </nav>

  <div class="drag" data-tauri-drag-region></div>

  {#if install}
    <button
      class="activity install"
      onclick={() => (install.modpackId ? nav.openModpack(install.modpackId) : nav.go("discover"))}
      title="Ver la instalación"
    >
      <span class="dot" class:busy={true}></span>
      <span class="act-text">
        Instalando <strong>{install.name}</strong>{installPct !== null ? ` · ${installPct}%` : ""}
      </span>
      <Icon name="download" size={14} />
    </button>
    <div class="installbar" style:width={`${installPct ?? 0}%`}></div>
  {/if}

  {#if activity && !install}
    <button class="activity" onclick={() => nav.openInstance(activity.id, "logs")} title="Ver registros">
      <span class="dot" class:live={activity.state === "running"} class:busy={activity.state !== "running"}></span>
      <span class="act-text">
        {#if activity.state === "running"}
          Jugando · <strong>{activity.name}</strong>
        {:else}
          {activity.phase}{activity.pct !== null ? ` · ${activity.pct}%` : "…"}
        {/if}
      </span>
      <Icon name="terminal" size={14} />
    </button>
  {/if}

  {#if holiday}
    <button
      class="music-btn"
      class:muted={!musicOn}
      onclick={toggleMusic}
      data-no-click-sound
      title={musicOn ? "Silenciar la música de Navidad" : "Poner la música de Navidad"}
      aria-label={musicOn ? "Silenciar la música de Navidad" : "Poner la música de Navidad"}
      aria-pressed={musicOn}
    >
      <Icon name={musicOn ? "music" : "musicOff"} size={16} />
      {#if musicOn}<span class="eq" aria-hidden="true"><i></i><i></i><i></i></span>{/if}
    </button>
  {/if}

  {#if app.account?.kind === "microsoft"}
    <button
      class="skin-btn"
      class:active={nav.page === "settings" && nav.settingsSection === "skin"}
      onclick={() => nav.openSettings("skin")}
      title="Skin y capa"
    >
      <Icon name="shirt" size={16} />
      <span>Skin</span>
    </button>
  {/if}
  <AccountMenu />

  {#if win}
    <div class="window-controls">
      <button onclick={() => win?.minimize()} aria-label="Minimizar"><Icon name="minus" size={15} /></button>
      <button onclick={() => win?.toggleMaximize()} aria-label="Maximizar"><Icon name="square" size={12} /></button>
      <button class="close" onclick={() => win?.close()} aria-label="Cerrar"><Icon name="close" size={15} /></button>
    </div>
  {/if}
</header>

<style>
  .topbar {
    position: relative;
    z-index: 20;
    display: flex;
    align-items: center;
    gap: 6px;
    height: var(--topbar-h);
    min-width: 0;
    /* Reserva el espacio de los botones de ventana para que nunca queden
       recortados cuando el contenido no cabe en un ventana angosta. */
    padding: 0 148px 0 14px;
    background: rgb(var(--surface) / 0.86);
    border-bottom: 1px solid var(--border);
    user-select: none;
    overflow: hidden;
  }
  .brand {
    display: flex;
    align-items: center;
    gap: 10px;
    min-width: 0;
    padding: 6px 8px 6px 4px;
    margin-right: 14px;
    background: none;
    border: none;
    cursor: pointer;
    color: var(--text);
  }
  .logo-wrap {
    position: relative;
    display: block;
  }
  .santa-hat {
    position: absolute;
    top: -9px;
    left: -6px;
    width: 26px;
    height: 21px;
    transform: rotate(-14deg);
    filter: drop-shadow(0 1px 1px rgb(0 0 0 / 0.5));
    pointer-events: none;
    animation: hat-sway 4s ease-in-out infinite;
    transform-origin: 30% 90%;
  }
  @keyframes hat-sway {
    0%, 100% { transform: rotate(-14deg); }
    50% { transform: rotate(-8deg); }
  }
  .flake {
    display: grid;
    margin-left: -4px;
    color: #cfe8ff;
    animation: flake-spin 9s linear infinite;
  }
  @keyframes flake-spin {
    to { transform: rotate(360deg); }
  }
  .music-btn {
    position: relative;
    display: grid;
    place-items: center;
    width: 36px;
    height: 36px;
    margin-right: 6px;
    border-radius: 10px;
    border: 1px solid var(--border);
    background: rgb(255 255 255 / 0.03);
    color: var(--accent-hover);
    cursor: pointer;
    transition: background var(--ease), border-color var(--ease), color var(--ease);
  }
  .music-btn:hover {
    border-color: var(--border-strong);
    background: rgb(255 255 255 / 0.08);
  }
  .music-btn.muted {
    color: var(--muted);
  }
  .eq {
    position: absolute;
    right: 4px;
    bottom: 4px;
    display: flex;
    align-items: flex-end;
    gap: 1px;
    height: 7px;
  }
  .eq i {
    width: 2px;
    background: var(--holiday-gold, #f4c55c);
    border-radius: 1px;
    animation: eq 0.9s ease-in-out infinite;
  }
  .eq i:nth-child(2) { animation-delay: -0.3s; }
  .eq i:nth-child(3) { animation-delay: -0.6s; }
  @keyframes eq {
    0%, 100% { height: 2px; }
    50% { height: 7px; }
  }
  .wordmark {
    font-family: var(--font-display);
    font-weight: 700;
    font-size: 15px;
    letter-spacing: 0.24em;
  }
  nav {
    display: flex;
    align-items: center;
    gap: 2px;
    height: 100%;
    min-width: 0;
  }
  nav button {
    position: relative;
    display: flex;
    align-items: center;
    gap: 8px;
    min-width: 0;
    height: 100%;
    padding: 0 14px;
    background: none;
    border: none;
    cursor: pointer;
    color: var(--muted);
    font-size: 13px;
    font-weight: 600;
    transition: color var(--ease);
  }
  nav button:hover {
    color: var(--text);
  }
  nav button.active {
    color: var(--text);
  }
  nav button::after {
    content: "";
    position: absolute;
    left: 12px;
    right: 12px;
    bottom: -1px;
    height: 3px;
    background: var(--accent);
    clip-path: polygon(3px 0, 100% 0, calc(100% - 3px) 100%, 0 100%);
    transform: scaleX(0);
    transition: transform var(--ease);
  }
  nav button.active::after {
    transform: scaleX(1);
  }
  .drag {
    flex: 1;
    min-width: 24px;
    align-self: stretch;
  }
  .skin-btn {
    display: flex;
    align-items: center;
    gap: 7px;
    min-width: 0;
    height: 36px;
    padding: 0 12px;
    margin-right: 6px;
    border-radius: 10px;
    border: 1px solid var(--border);
    background: rgb(255 255 255 / 0.03);
    color: var(--text-2);
    cursor: pointer;
    font-size: 13px;
    font-weight: 600;
    transition: background var(--ease), border-color var(--ease), color var(--ease);
  }
  .skin-btn:hover,
  .skin-btn.active {
    color: var(--text);
    border-color: var(--border-strong);
    background: rgb(255 255 255 / 0.07);
  }
  .skin-btn.active :global(svg) {
    color: var(--accent-hover);
  }
  .activity {
    display: flex;
    align-items: center;
    gap: 8px;
    min-width: 0;
    height: 32px;
    padding: 0 12px;
    margin-right: 6px;
    border-radius: 8px;
    border: 1px solid var(--border-strong);
    background: rgb(0 0 0 / 0.25);
    cursor: pointer;
    color: var(--text-2);
    font-size: 12px;
    max-width: 280px;
  }
  .activity:hover {
    color: var(--text);
    border-color: rgb(255 255 255 / 0.25);
  }
  .activity.install {
    position: relative;
    overflow: hidden;
  }
  .act-text {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .installbar {
    position: absolute;
    left: 0;
    bottom: 0;
    height: 2px;
    background: var(--accent);
    transition: width 0.3s ease;
    pointer-events: none;
  }
  .window-controls {
    position: absolute;
    top: 0;
    right: 0;
    bottom: 0;
    display: flex;
    align-items: stretch;
    flex: 0 0 auto;
    margin-left: 0;
  }
  .window-controls button {
    width: 46px;
    flex: 0 0 46px;
    display: grid;
    place-items: center;
    background: none;
    border: none;
    color: var(--muted);
    cursor: pointer;
    transition: background var(--ease), color var(--ease);
  }
  .window-controls button:hover {
    background: rgb(255 255 255 / 0.07);
    color: var(--text);
  }
  .window-controls .close:hover {
    background: #e5484d;
    color: #fff;
  }
  @media (max-width: 1120px) {
    .wordmark {
      display: none;
    }
    .brand {
      margin-right: 4px;
    }
    .activity {
      max-width: 190px;
    }
  }
  @media (max-width: 1080px) {
    nav button span {
      display: none;
    }
  }
  @media (max-width: 1000px) {
    /* El indicador de partida es secundario: mejor ocultarlo que tapar
       los botones de ventana. */
    .activity {
      display: none;
    }
  }
  @media (max-width: 900px) {
    .skin-btn {
      display: none;
    }
  }
</style>
