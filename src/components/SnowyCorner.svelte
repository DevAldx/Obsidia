<script lang="ts">
  /** Rincón nevado para el pie de las columnas laterales: muñeco de nieve que
   *  saluda, un pino y un regalo sobre un montón de nieve. Solo en Navidad. */
  import { app } from "../lib/app.svelte";
  import { holidayActive } from "../lib/holiday";
  import { SNOWMAN, pine, present } from "../lib/pixelart";

  let { label = "" }: { label?: string } = $props();

  const holiday = $derived(holidayActive(app.settings?.ui));
  const tree = pine(3);
  const gift = present(5, 5, "#e0384a", "#ffd35c");
</script>

{#if holiday}
  <div class="corner" aria-hidden={label ? undefined : "true"}>
    <svg viewBox="0 0 64 44" shape-rendering="crispEdges">
      <!-- Montón de nieve -->
      <path d="M0 44 C 6 36, 18 34, 32 36 S 56 34, 64 40 L64 44 Z" fill="#e6eef9" shape-rendering="auto" />
      <g transform="translate(2 {44 - 3 - tree.h * 1.1}) scale(1.1)">
        {#each tree.px as [x, y, w, h, f]}<rect {x} {y} width={w} height={h} fill={f} />{/each}
      </g>
      <g transform="translate(46 34) scale(1.2)">
        {#each gift as [x, y, w, h, f]}<rect {x} {y} width={w} height={h} fill={f} />{/each}
      </g>
      <g transform="translate(22 6) scale(1)">
        {#each SNOWMAN.body as [x, y, w, h, f]}<rect {x} {y} width={w} height={h} fill={f} />{/each}
        <g class="wave">
          {#each SNOWMAN.arm as [x, y, w, h, f]}<rect {x} {y} width={w} height={h} fill={f} />{/each}
        </g>
      </g>
    </svg>
    {#if label}<p>{label}</p>{/if}
  </div>
{/if}

<style>
  .corner {
    margin-top: auto;
    padding-top: 18px;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 6px;
    pointer-events: none;
  }
  svg {
    width: 100%;
    max-width: 200px;
    height: auto;
    overflow: visible;
    filter: drop-shadow(0 3px 4px rgb(0 0 0 / 0.35));
  }
  p {
    font-family: var(--font-display);
    font-size: 12px;
    font-weight: 700;
    letter-spacing: 0.08em;
    color: var(--holiday-gold, #f4c55c);
    text-align: center;
  }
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
