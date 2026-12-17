<script lang="ts">
  import { api } from "../lib/api";
  import { app } from "../lib/app.svelte";
  import { nav } from "../lib/nav.svelte";
  import { errorText, formatCount } from "../lib/format";
  import { toasts } from "../lib/toast.svelte";
  import type { CatalogEntry, SearchHit, SearchSort } from "../lib/types";
  import Icon from "./Icon.svelte";
  import InstallModpackModal from "./InstallModpackModal.svelte";
  import ImportByCodeModal from "./ImportByCodeModal.svelte";

  type Tab = "modrinth" | "community";
  let tab = $state<Tab>("modrinth");

  // ───── Modrinth ─────
  let query = $state("");
  let sort = $state<SearchSort>("downloads");
  let hits = $state<SearchHit[]>([]);
  let total = $state(0);
  let page = $state(1);
  let loading = $state(false);
  let error = $state("");
  let seq = 0;
  const PAGE = 18;
  // Modrinth limita el offset a 10000 resultados.
  const MAX_OFFSET = 10000;
  const maxReachable = $derived(Math.min(total, MAX_OFFSET));
  const totalPages = $derived(Math.max(1, Math.ceil(maxReachable / PAGE)));

  async function search(target?: number) {
    const mine = ++seq;
    const targetPage = target ?? 1;
    loading = true;
    error = "";
    try {
      if (target === undefined) {
        page = 1;
        total = 0;
      }
      const offset = (targetPage - 1) * PAGE;
      if (offset >= MAX_OFFSET) {
        if (mine !== seq) return;
        hits = [];
        page = Math.max(1, Math.ceil(Math.min(total, MAX_OFFSET) / PAGE));
        loading = false;
        return;
      }
      const res = await api.modrinthSearch({
        query,
        project_type: "modpack",
        loader: "fabric",
        offset,
        limit: PAGE,
        sort,
      });
      if (mine !== seq) return;

      // Deduplicar dentro de la misma página (claves repetidas rompen la lista).
      // Para "página llena" usamos el conteo crudo de la API (no el deduplicado).
      const rawCount = res.hits.length;
      const seen = new Set<string>();
      const fresh = res.hits.filter((h) => {
        if (seen.has(h.project_id)) return false;
        seen.add(h.project_id);
        return true;
      });

      if (fresh.length === 0) {
        if (targetPage > 1) {
          // Pasamos el final real: ajustar al último rango conocido y recargar.
          const last = Math.min(total > 0 ? total : offset, offset);
          total = last;
          const lastPage = Math.max(1, Math.ceil(last / PAGE));
          if (lastPage !== targetPage) {
            page = lastPage;
            seq++; // cancelar este ciclo; recargar
            loading = false;
            void search(lastPage);
            return;
          }
          page = lastPage;
        } else {
          total = 0;
          page = 1;
        }
        hits = [];
        return;
      }

      // total_hits de Modrinth puede ser inconsistente entre páginas.
      // Lo mantenemos estable: en búsqueda nueva confiamos en el reportado;
      // al navegar solo lo dejamos crecer (nunca bajar), para que no "bailen" los botones.
      const minTotal = offset + rawCount;
      const reported = Math.min(Math.max(0, res.total_hits ?? 0), MAX_OFFSET);
      if (rawCount < PAGE) {
        // Esta página no está llena: el final real es aquí.
        total = offset + rawCount;
      } else if (target === undefined) {
        // Búsqueda/filtro nuevo: tomar el total reportado.
        total = Math.max(reported, minTotal + 1);
      } else {
        // Navegación: no reducir el total conocido (evita que "salten" los botones).
        const floor = Math.max(total, minTotal + 1);
        total = reported < floor ? floor : Math.max(floor, Math.min(reported, MAX_OFFSET));
      }

      total = Math.min(total, MAX_OFFSET);
      hits = fresh;
      page = targetPage;
    } catch (e) {
      if (mine !== seq) return;
      error = errorText(e);
    } finally {
      if (mine === seq) loading = false;
    }
  }

  $effect(() => {
    query;
    sort;
    const t = setTimeout(() => void search(undefined), 300);
    return () => clearTimeout(t);
  });

  function goPage(p: number) {
    if (p < 1 || p > totalPages || p === page || loading) return;
    page = p;
    void search(page);
  }

  function prevPage() {
    goPage(page - 1);
  }

  function nextPage() {
    goPage(page + 1);
  }

  /** Genera números de página con elipsis para la barra de paginación. */
  function paginationPages(): (number | '...')[] {
    const total = totalPages;
    const current = page;
    if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
    const pages: (number | '...')[] = [1];
    if (current > 3) pages.push('...');
    const start = Math.max(2, current - 1);
    const end = Math.min(total - 1, current + 1);
    for (let i = start; i <= end; i++) pages.push(i);
    if (current < total - 2) pages.push('...');
    pages.push(total);
    return pages;
  }

  // ───── Comunidad ─────
  let catalog = $state<CatalogEntry[] | null>(null);
  let catalogError = $state("");
  let communityQuery = $state("");
  let busy = $state<string | null>(null);

  async function loadCatalog() {
    catalogError = "";
    try {
      catalog = await api.catalogList();
    } catch (e) {
      catalogError = errorText(e);
      catalog = [];
    }
  }

  $effect(() => {
    if (tab === "community" && catalog === null) void loadCatalog();
  });

  const myUuid = $derived(app.account?.uuid?.replace(/-/g, "").toLowerCase() ?? "");
  const packs = $derived(
    (catalog ?? []).filter(
      (e) =>
        e.kind === "pack" &&
        (!communityQuery.trim() ||
          `${e.name} ${e.description ?? ""} ${e.author} ${e.minecraft_version}`
            .toLowerCase()
            .includes(communityQuery.trim().toLowerCase())),
    ),
  );

  async function removeEntry(entry: CatalogEntry) {
    busy = entry.id;
    try {
      await api.catalogDelete(entry.id);
      catalog = (catalog ?? []).filter((e) => e.id !== entry.id);
      toasts.success("Publicación borrada");
    } catch (e) {
      toasts.error(e, "No se pudo borrar");
    } finally {
      busy = null;
    }
  }

  // ───── Instalar ─────
  let installFile = $state<File | null>(null);
  let importCode = $state<string | null>(null);
  let fileInput = $state<HTMLInputElement | null>(null);

  function onFileChosen(e: Event) {
    const input = e.currentTarget as HTMLInputElement;
    const f = input.files?.[0] ?? null;
    input.value = "";
    if (f) installFile = f;
  }

  function closeInstall() {
    installFile = null;
    if (app.importedId) nav.openInstance(app.importedId);
  }
</script>

<section class="catalog">
  <div class="section-head">
    <h3 class="display">Modpacks</h3>
    <div class="head-actions">
      <div class="tabs" role="tablist">
        <button role="tab" aria-selected={tab === "modrinth"} class:active={tab === "modrinth"} onclick={() => (tab = "modrinth")}>Modrinth</button>
        <button role="tab" aria-selected={tab === "community"} class:active={tab === "community"} onclick={() => (tab = "community")}>Comunidad</button>
      </div>
      <input bind:this={fileInput} type="file" accept=".mrpack" hidden onchange={onFileChosen} />
      <button class="btn sm" onclick={() => fileInput?.click()}><Icon name="upload" size={14} /> Instalar .mrpack</button>
    </div>
  </div>

  {#if tab === "modrinth"}
    <div class="bar">
      <div class="search">
        <Icon name="search" size={15} />
        <input class="input" bind:value={query} placeholder="Buscar modpacks de Fabric…" aria-label="Buscar modpacks" />
      </div>
      <select class="input" bind:value={sort} aria-label="Ordenar">
        <option value="downloads">Más descargados</option>
        <option value="relevance">Relevancia</option>
        <option value="follows">Seguidores</option>
        <option value="updated">Actualizados</option>
        <option value="newest">Nuevos</option>
      </select>
    </div>
    {#if error}<div class="alert info"><Icon name="wifiOff" size={16} /><span>No se pudo buscar en Modrinth. {error}</span></div>{/if}

    <div class="grid">
      {#each hits as hit (hit.project_id)}
        <button class="card-pack" onclick={() => nav.openModpack(hit.project_id)}>
          <span class="cover" style:background-image={hit.featured_gallery ? `url("${hit.featured_gallery}")` : undefined}>
            {#if hit.icon_url}<img class="pack-icon" src={hit.icon_url} alt="" loading="lazy" />{/if}
          </span>
          <span class="card-body">
            <strong>{hit.title}</strong>
            <span class="by">de {hit.author}</span>
            <span class="desc">{hit.description}</span>
            <span class="meta"><Icon name="download" size={12} /> {formatCount(hit.downloads)}<span class="more">Ver pack <Icon name="chevronRight" size={12} /></span></span>
          </span>
        </button>
      {:else}
        {#if loading}
          {#each [1, 2, 3, 4, 5, 6] as n (n)}<div class="skeleton" style="height: 230px"></div>{/each}
        {:else if !error}
          <p class="hint">No hay modpacks que coincidan.</p>
        {/if}
      {/each}
    </div>
    {#if hits.length > 0 && totalPages > 1}
      <nav class="pagination" aria-label="Paginación de modpacks">
        <button class="btn sm" onclick={prevPage} disabled={page <= 1 || loading}><Icon name="chevronLeft" size={14} /> Anterior</button>
        <div class="pages">
          {#each paginationPages() as p, i (p === '...' ? `ellipsis-${i}` : p)}
            {#if p === '...'}
              <span class="ellipsis">…</span>
            {:else if p === page}
              <button class="btn sm active" aria-current="page">{p}</button>
            {:else}
              <button class="btn sm" onclick={() => goPage(p)}>{p}</button>
            {/if}
          {/each}
        </div>
        <button class="btn sm" onclick={nextPage} disabled={page >= totalPages || loading}>Siguiente <Icon name="chevronRight" size={14} /></button>
      </nav>
      <p class="pagination-info">{hits.length} de {total} modpacks · Página {page} de {totalPages}</p>
    {/if}
  {:else}
    <div class="bar">
      <div class="search">
        <Icon name="search" size={15} />
        <input class="input" bind:value={communityQuery} placeholder="Buscar packs de la comunidad…" aria-label="Buscar en la comunidad" />
      </div>
      <button class="btn icon" title="Actualizar" onclick={loadCatalog}><Icon name="refresh" size={15} /></button>
    </div>
    <p class="hint">
      Packs que comparten otros jugadores. Para publicar el tuyo: <strong>Instancias › Compartir</strong> y, con el código
      generado, <strong>Publicar en la comunidad</strong>.
    </p>
    {#if catalogError}<div class="alert"><Icon name="alert" size={16} /><span>{catalogError}</span></div>{/if}

    <div class="grid">
      {#if catalog === null}
        {#each [1, 2, 3] as n (n)}<div class="skeleton" style="height: 230px"></div>{/each}
      {:else}
        {#each packs as entry (entry.id)}
          <div class="card-pack community">
            <button class="hit-area" aria-label={`Instalar ${entry.name}`} onclick={() => (importCode = entry.code)}></button>
            <span class="cover obsidia-bg" style:background-image={entry.image_url ? `url("${entry.image_url}")` : undefined}></span>
            <span class="card-body">
              <strong>{entry.name}</strong>
              <span class="by">de {entry.author}</span>
              {#if entry.description}<span class="desc">{entry.description}</span>{/if}
              <span class="meta">
                <span class="tag">MC {entry.minecraft_version}</span>
                <span class="tag">{entry.loader === "fabric" ? "Fabric" : "Vanilla"}</span>
                {#if entry.mod_count}<span class="tag">{entry.mod_count} mods</span>{/if}
              </span>
            </span>
            {#if entry.owner === myUuid}
              <button class="btn sm ghost icon remove" title="Borrar mi publicación" disabled={busy !== null} onclick={() => removeEntry(entry)}><Icon name="trash" size={15} /></button>
            {/if}
          </div>
        {:else}
          <p class="hint">Todavía no hay packs publicados. ¡Sé el primero!</p>
        {/each}
      {/if}
    </div>
  {/if}
</section>

{#if installFile}
  <InstallModpackModal file={installFile} onclose={closeInstall} />
{/if}
{#if importCode}
  <ImportByCodeModal
    initialCode={importCode}
    onclose={() => {
      importCode = null;
      if (app.importedId) nav.openInstance(app.importedId);
    }}
  />
{/if}

<style>
  .catalog {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  .section-head h3 {
    font-size: 18px;
  }
  .head-actions {
    display: flex;
    align-items: center;
    gap: 10px;
  }
  .bar {
    display: flex;
    gap: 8px;
    align-items: center;
  }
  .search {
    position: relative;
    flex: 1;
    max-width: 480px;
    display: flex;
    align-items: center;
  }
  .search :global(svg) {
    position: absolute;
    left: 10px;
    color: var(--muted);
  }
  .search input {
    width: 100%;
    padding-left: 32px;
    height: 36px;
  }
  select.input {
    height: 36px;
    width: auto;
  }
  .hint {
    margin: 0;
  }
  .grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
    gap: 14px;
  }
  .card-pack {
    position: relative;
    display: flex;
    flex-direction: column;
    padding: 0;
    overflow: hidden;
    text-align: left;
    color: var(--text);
    border-radius: var(--radius-lg);
    border: 1px solid var(--border);
    background: rgb(var(--surface) / var(--surface-alpha));
    cursor: pointer;
    transition: border-color var(--ease), transform var(--ease);
  }
  .card-pack:hover {
    border-color: color-mix(in srgb, var(--accent) 50%, transparent);
    transform: translateY(-2px);
  }
  .hit-area {
    position: absolute;
    inset: 0;
    z-index: 1;
    border: none;
    background: none;
    cursor: pointer;
  }
  .remove {
    position: absolute;
    top: 8px;
    right: 8px;
    z-index: 2;
    background: rgb(0 0 0 / 0.55);
  }
  .cover {
    position: relative;
    height: 104px;
    background: linear-gradient(135deg, color-mix(in srgb, var(--accent) 35%, transparent), rgb(var(--surface-3) / 1));
    background-size: cover;
    background-position: center;
  }
  .pack-icon {
    position: absolute;
    left: 14px;
    bottom: -20px;
    width: 48px;
    height: 48px;
    border-radius: 12px;
    object-fit: cover;
    border: 2px solid rgb(var(--surface) / 1);
    background: rgb(var(--surface-2) / 1);
  }
  .card-body {
    display: flex;
    flex-direction: column;
    gap: 4px;
    padding: 26px 14px 14px;
  }
  .community .card-body {
    padding-top: 12px;
  }
  .card-body strong {
    font-size: 14.5px;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .by {
    font-size: 12px;
    color: var(--muted);
  }
  .desc {
    font-size: 12.5px;
    color: var(--text-2);
    display: -webkit-box;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }
  .meta {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 4px;
    margin-top: 4px;
    font-size: 11.5px;
    color: var(--muted);
  }
  .meta .more {
    display: inline-flex;
    align-items: center;
    gap: 2px;
    margin-left: auto;
    color: var(--accent-hover);
    font-weight: 600;
  }
  .pagination {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    margin-top: 16px;
    flex-wrap: wrap;
  }
  .pages {
    display: flex;
    align-items: center;
    gap: 4px;
  }
  .pages .btn {
    min-width: 36px;
    height: 32px;
    padding: 0 8px;
  }
  .pages .btn.active {
    background: var(--accent);
    color: var(--accent-ink);
    border-color: var(--accent);
  }
  .pages .ellipsis {
    color: var(--muted);
    padding: 0 4px;
  }
  .pagination-info {
    width: 100%;
    text-align: center;
    margin: 8px 0 0;
    font-size: 12px;
    color: var(--muted);
  }
</style>
