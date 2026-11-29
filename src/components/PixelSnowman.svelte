<script lang="ts">
  /** Muñeco de nieve de bloques (diseño propio, estilo Minecraft). */
  import { SNOWMAN } from "../lib/pixelart";

  let { size = 64, wave = false }: { size?: number; wave?: boolean } = $props();
</script>

<svg
  class="snowman"
  width={(size * SNOWMAN.w) / SNOWMAN.h}
  height={size}
  viewBox={`0 0 ${SNOWMAN.w} ${SNOWMAN.h}`}
  shape-rendering="crispEdges"
  aria-hidden="true"
>
  {#each SNOWMAN.body as [x, y, w, h, fill]}
    <rect {x} {y} width={w} height={h} {fill} />
  {/each}
  <g class:wave>
    {#each SNOWMAN.arm as [x, y, w, h, fill]}
      <rect {x} {y} width={w} height={h} {fill} />
    {/each}
  </g>
</svg>

<style>
  .snowman {
    display: block;
    flex: none;
    overflow: visible;
    filter: drop-shadow(0 2px 2px rgb(0 0 0 / 0.35));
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
