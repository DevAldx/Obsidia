<script lang="ts">
  import { onMount } from "svelte";
  import { api } from "../lib/api";
  import { app } from "../lib/app.svelte";
  import { nav } from "../lib/nav.svelte";
  import { errorText, formatBytes, formatCount } from "../lib/format";
  import type { ModProject, MrVersion, ProjectMember, SearchHit } from "../lib/types";
  import Icon from "../components/Icon.svelte";
  import InstallModpackModal from "../components/InstallModpackModal.svelte";
  import { toasts } from "../lib/toast.svelte";

  type Tab = "descripcion" | "versiones" | "galeria";

  let project = $state<ModProject | null>(null);
  let members = $state<ProjectMember[]>([]);
  let versions = $state<MrVersion[]>([]);
  let loading = $state(true);
  let error = $state("");
  let tab = $state<Tab>("descripcion");
  /** Versión cuyo modal de instalación está abierto (null = cerrado). */
  let installingFor = $state<string | null>(null);
  let lightbox = $state<string | null>(null);

  const author = $derived(members[0]?.user.username ?? "Modrinth");
  const latest = $derived(versions.find((v) => v.version_type === "release") ?? versions[0] ?? null);
  const installingVersion = $derived(versions.find((v) => v.id === installingFor) ?? null);

  /** El modal usa un `SearchHit` para conocer el pack y sus versiones. */
  const hit = $derived<SearchHit | null>(
    project
      ? {
          project_id: project.id,
          slug: project.slug,
          title: project.title,
          description: project.description,
          author,
          icon_url: project.icon_url ?? null,
          downloads: project.downloads,
          follows: project.followers ?? 0,
          display_categories: project.categories,
          date_modified: project.updated,
          featured_gallery: project.gallery[0]?.url ?? null,
        }
      : null,
  );

  onMount(() => {
    const id = nav.modpackId;
    if (!id) {
      nav.go("discover");
      return;
    }
    void load(id);
  });

  async function load(id: string) {
    loading = true;
    error = "";
    try {
      const [p, m, v] = await Promise.all([
        api.modrinthProject(id),
        // Si el equipo falla, la ficha se muestra igualmente sin autor.
        api.modrinthProjectMembers(id).catch(() => [] as ProjectMember[]),
        api.modpackVersions(id),
      ]);
      project = p;
      members = m;
      versions = v;
    } catch (e) {
      error = errorText(e);
    } finally {
      loading = false;
    }
  }

  function openInstall(versionId: string) {
    if (app.activeInstall) {
      toasts.error(new Error("Ya hay una instalación en curso. Espera a que termine."));
      return;
    }
    installingFor = versionId;
  }

  function openLatest() {
    if (latest) openInstall(latest.id);
  }

  async function openModrinth() {
    if (!project) return;
    try {
      await api.openHttpsUrl(`https://modrinth.com/modpack/${project.slug}`);
    } catch (e) {
      toasts.error(e, "No se pudo abrir Modrinth");
    }
  }

  function versionSize(v: MrVersion): number {
    return v.files.reduce((total, f) => total + (f.size ?? 0), 0);
  }

  function formatDate(iso: string): string {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    return d.toLocaleDateString("es-ES", { day: "numeric", month: "short", year: "numeric" });
  }

  async function openUrl(url: string | null) {
    if (!url) return;
    try {
      await api.openHttpsUrl(url);
    } catch (e) {
      toasts.error(e, "No se pudo abrir el enlace");
    }
  }

  function onkeydown(e: KeyboardEvent) {
    if (e.key === "Escape") lightbox = null;
  }
</script>

<svelte:window onkeydown={onkeydown} />

<div class="pack-page">
  <button class="back" onclick={() => nav.go("discover")}>
    <Icon name="chevronLeft" size={16} /> Volver a Descubrir
  </button>

  {#if loading}
    <div class="hero skeleton-hero"></div>
    <div class="skeleton lines">
      {#each [1, 2, 3, 4, 5] as n (n)}<div class="skeleton line" style:height={`${18 + (n % 3) * 8}px`}></div>{/each}
    </div>
  {:else if error}
    <div class="state">
      <span class="state-icon facet"><Icon name="wifiOff" size={26} /></span>
      <h2 class="display">No se pudo abrir el modpack</h2>
      <p class="muted">{error}</p>
      <div class="actions">
        <button class="btn primary" onclick={() => nav.go("discover")}>Volver a Descubrir</button>
        <button class="btn" onclick={() => nav.modpackId && load(nav.modpackId)}>Reintentar</button>
      </div>
    </div>
  {:else if project}
    <header class="hero">
      <div class="identity">
        {#if project.icon_url}
          <img class="icon" src={project.icon_url} alt="" />
        {:else}
          <span class="icon placeholder"><Icon name="layers" size={34} /></span>
        {/if}
        <div class="identity-text">
          <div class="tags">
            <span class="tag">Modpack</span>
            {#each project.categories.slice(0, 4) as c (c)}
              <span class="tag">{c}</span>
            {/each}
            {#if project.license?.id}<span class="tag">{project.license.id}</span>{/if}
          </div>
          <h1 class="display">{project.title}</h1>
          <p class="by">
            {#if members[0]?.user.avatar_url}
              <img class="avatar" src={members[0].user.avatar_url} alt="" />
            {:else}
              <span class="avatar placeholder" aria-hidden="true">{author.slice(0, 1).toUpperCase()}</span>
            {/if}
            de {author}
          </p>
          <p class="summary">{project.description}</p>
          <div class="stats">
            <span><Icon name="download" size={14} /> {formatCount(project.downloads)} descargas</span>
            <span><Icon name="star" size={14} /> {formatCount(project.followers ?? 0)} seguidores</span>
            <span><Icon name="clock" size={14} /> Actualizado {formatDate(project.updated)}</span>
          </div>
          <div class="actions">
            <button class="btn primary" disabled={!latest || app.activeInstall !== null} onclick={openLatest}>
              <Icon name="download" size={16} />
              {app.activeInstall ? "Instalando…" : "Instalar"}
            </button>
            <button class="btn" onclick={openModrinth}>
              <Icon name="external" size={14} /> Abrir en Modrinth
            </button>
          </div>
        </div>
      </div>
    </header>

    <div class="tabs" role="tablist" aria-label="Secciones del modpack">
      <button
        role="tab"
        aria-selected={tab === "descripcion"}
        class:active={tab === "descripcion"}
        onclick={() => (tab = "descripcion")}
      >Descripción</button>
      <button
        role="tab"
        aria-selected={tab === "versiones"}
        class:active={tab === "versiones"}
        onclick={() => (tab = "versiones")}
      >Versiones ({versions.length})</button>
      <button
        role="tab"
        aria-selected={tab === "galeria"}
        class:active={tab === "galeria"}
        onclick={() => (tab = "galeria")}
      >Galería ({project.gallery.length})</button>
    </div>

    {#if tab === "descripcion"}
      <section class="panel">
        {#if project.body && project.body.trim()}
          <div class="body">{project.body}</div>
        {:else}
          <p class="muted">{project.description}</p>
        {/if}
        {#if project.categories.length > 0}
          <div class="tags">
            {#each project.categories as c (c)}<span class="tag">{c}</span>{/each}
          </div>
        {/if}
        {#if project.source_url || project.issues_url || project.wiki_url}
          <div class="links">
            {#if project?.source_url}
              <button class="btn sm" onclick={() => openUrl(project?.source_url ?? null)}>
                Código <Icon name="external" size={13} />
              </button>
            {/if}
            {#if project?.issues_url}
              <button class="btn sm" onclick={() => openUrl(project?.issues_url ?? null)}>
                Errores <Icon name="external" size={13} />
              </button>
            {/if}
            {#if project?.wiki_url}
              <button class="btn sm" onclick={() => openUrl(project?.wiki_url ?? null)}>
                Wiki <Icon name="external" size={13} />
              </button>
            {/if}
          </div>
        {/if}
      </section>
    {:else if tab === "versiones"}
      <section class="panel">
        <p class="hint">
          Elige una versión para instalar. Las versiones antiguas pueden no tener todos los mods
          actuales; la más reciente suele ser la mejor opción.
        </p>
        {#if versions.length === 0}
          <p class="hint">Este modpack no tiene versiones para Fabric.</p>
        {:else}
          <div class="versions">
            {#each versions as v (v.id)}
              <div class="version" class:latest={latest?.id === v.id}>
                <div class="v-main">
                  <div class="v-title">
                    <strong class="display">{v.version_number}</strong>
                    {#if latest?.id === v.id}<span class="tag accent">Recomendada</span>{/if}
                    <span class="tag">{v.version_type}</span>
                  </div>
                  <div class="v-meta">
                    MC {v.game_versions.join(", ")} · {v.loaders.join(", ")}
                  </div>
                  <div class="v-meta">
                    {formatDate(v.date_published)} · {formatBytes(versionSize(v))}
                    {#if v.downloads != null}· {formatCount(v.downloads)} descargas{/if}
                  </div>
                </div>
                <button
                  class="btn sm"
                  disabled={app.activeInstall !== null}
                  onclick={() => openInstall(v.id)}
                >
                  <Icon name="download" size={14} /> Instalar
                </button>
              </div>
            {/each}
          </div>
          {#if versions.length >= 60}
            <p class="hint small">Mostrando las 60 versiones más recientes.</p>
          {/if}
        {/if}
      </section>
    {:else}
      <section class="panel">
        {#if project.gallery.length === 0}
          <p class="hint">Este modpack no tiene galería.</p>
        {:else}
          <div class="gallery">
            {#each project.gallery as img, i (i)}
              <button class="shot" onclick={() => (lightbox = img.raw_url || img.url)} aria-label={img.title ? `Abrir ${img.title}` : "Abrir imagen"}>
                <img src={img.url} alt={img.title ?? ""} loading="lazy" decoding="async" />
              </button>
            {/each}
          </div>
        {/if}
      </section>
    {/if}

    {#if lightbox}
      <div
        class="lightbox"
        role="dialog"
        aria-label="Imagen de la galería"
        tabindex="-1"
        onclick={() => (lightbox = null)}
        onkeydown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            lightbox = null;
          }
        }}
      >
        <img src={lightbox} alt="" />
        <button class="lb-close" onclick={() => (lightbox = null)} aria-label="Cerrar">
          <Icon name="close" size={20} />
        </button>
      </div>
    {/if}
  {/if}
</div>

{#if hit && installingVersion}
  {#key installingVersion.id}
    <InstallModpackModal
      {hit}
      versions={versions}
      versionId={installingVersion.id}
      onclose={() => (installingFor = null)}
    />
  {/key}
{/if}

<style>
  .pack-page {
    max-width: 1080px;
    margin: 0 auto;
    padding: 22px 28px 48px;
  }
  .back {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    height: 32px;
    padding: 0 10px;
    margin-bottom: 14px;
    border-radius: 9px;
    border: 1px solid var(--border);
    background: rgb(255 255 255 / 0.03);
    color: var(--muted);
    cursor: pointer;
    font-size: 12.5px;
    font-weight: 600;
  }
  .back:hover {
    color: var(--text);
    border-color: var(--border-strong);
  }
  .hero {
    border: 1px solid var(--border);
    border-radius: var(--radius-lg);
    background: rgb(var(--surface) / var(--surface-alpha));
    padding: 22px;
  }
  .identity {
    display: flex;
    gap: 18px;
    align-items: flex-start;
  }
  .icon {
    width: 96px;
    height: 96px;
    flex: none;
    border-radius: 18px;
    object-fit: cover;
    border: 1px solid var(--border);
    background: rgb(255 255 255 / 0.05);
  }
  .placeholder {
    display: grid;
    place-items: center;
    color: var(--accent-hover);
  }
  .identity-text {
    min-width: 0;
    flex: 1;
  }
  .identity-text h1 {
    font-size: clamp(24px, 3vw, 34px);
    margin: 8px 0 2px;
  }
  .by {
    margin: 0;
    font-size: 13px;
    color: var(--muted);
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .avatar {
    width: 24px;
    height: 24px;
    border-radius: 50%;
    object-fit: cover;
    flex: none;
  }
  .avatar.placeholder {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 24px;
    height: 24px;
    border-radius: 50%;
    background: rgb(var(--accent) / 0.25);
    color: var(--text);
    font-size: 12px;
    font-weight: 700;
  }
  .summary {
    margin: 10px 0 0;
    font-size: 14px;
    color: var(--text-2);
    max-width: 78ch;
  }
  .stats {
    display: flex;
    flex-wrap: wrap;
    gap: 14px;
    margin-top: 12px;
    font-size: 12.5px;
    color: var(--muted);
  }
  .stats span {
    display: inline-flex;
    align-items: center;
    gap: 6px;
  }
  .actions {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin-top: 16px;
  }
  .tabs {
    display: flex;
    gap: 4px;
    margin: 18px 0 12px;
    border-bottom: 1px solid var(--border);
    overflow-x: auto;
  }
  .tabs button {
    height: 40px;
    padding: 0 14px;
    border: none;
    border-bottom: 2px solid transparent;
    background: none;
    color: var(--muted);
    cursor: pointer;
    font-size: 13.5px;
    font-weight: 600;
    white-space: nowrap;
  }
  .tabs button:hover {
    color: var(--text);
  }
  .tabs button.active {
    color: var(--text);
    border-bottom-color: var(--accent);
  }
  .panel {
    border: 1px solid var(--border);
    border-radius: var(--radius-lg);
    background: rgb(var(--surface) / var(--surface-alpha));
    padding: 22px;
  }
  .panel > * + * {
    margin-top: 14px;
  }
  .body {
    white-space: pre-line;
    font-size: 14px;
    line-height: 1.6;
    color: var(--text-2);
    max-width: 80ch;
  }
  .links {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }
  .versions {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .version {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 14px;
    padding: 12px 14px;
    border-radius: var(--radius);
    border: 1px solid var(--border);
    background: rgb(0 0 0 / 0.15);
  }
  .version:latest {
    border-color: color-mix(in srgb, var(--accent) 45%, transparent);
  }
  .v-main {
    min-width: 0;
  }
  .v-title {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 8px;
  }
  .v-title strong {
    font-size: 16px;
  }
  .v-meta {
    font-size: 12.5px;
    color: var(--muted);
    margin-top: 3px;
  }
  .gallery {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
    gap: 10px;
  }
  .shot {
    padding: 0;
    border: 1px solid var(--border);
    border-radius: var(--radius);
    overflow: hidden;
    background: rgb(0 0 0 / 0.2);
    cursor: zoom-in;
  }
  .shot img {
    display: block;
    width: 100%;
    aspect-ratio: 16 / 10;
    object-fit: cover;
  }
  .shot:hover img {
    filter: brightness(1.08);
  }
  .lightbox {
    position: fixed;
    inset: 0;
    z-index: 100;
    display: grid;
    place-items: center;
    padding: 40px;
    background: rgb(3 2 7 / 0.9);
    cursor: zoom-out;
  }
  .lightbox img {
    max-width: min(1400px, 100%);
    max-height: 100%;
    border-radius: var(--radius-lg);
    box-shadow: 0 30px 90px -20px rgb(0 0 0 / 0.9);
  }
  .lb-close {
    position: absolute;
    top: 20px;
    right: 20px;
    width: 42px;
    height: 42px;
    border-radius: 50%;
    border: 1px solid var(--border-strong);
    background: rgb(0 0 0 / 0.5);
    color: var(--text);
    cursor: pointer;
  }
  .state {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 10px;
    padding: 48px 20px;
    text-align: center;
  }
  .state-icon {
    width: 58px;
    height: 58px;
    display: grid;
    place-items: center;
    border-radius: 16px;
    background: rgb(255 255 255 / 0.06);
    color: var(--muted);
    margin-bottom: 6px;
  }
  .state .actions {
    justify-content: center;
  }
  .skeleton-hero {
    height: 240px;
  }
  .lines {
    display: flex;
    flex-direction: column;
    gap: 12px;
    margin-top: 22px;
  }
  .line {
    width: 100%;
    border-radius: 8px;
  }
  @media (max-width: 720px) {
    .pack-page {
      padding: 16px 14px 40px;
    }
    .identity {
      flex-direction: column;
    }
    .icon {
      width: 72px;
      height: 72px;
    }
    .version {
      flex-direction: column;
      align-items: flex-start;
    }
  }
</style>