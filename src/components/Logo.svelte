<script lang="ts">
  /** Marca de Obsidia en línea (sin petición de imagen). Si el usuario eligió
   *  un icono propio en Apariencia, se muestra ese. En Navidad, el cubo lleva
   *  nieve, gorro y vetas de luces (como icons/obsidia-navidad.svg). */
  import { app } from "../lib/app.svelte";
  import { holidayActive } from "../lib/holiday";

  let {
    size = 30,
    custom = null,
    holiday: forced = undefined,
  }: { size?: number; custom?: string | null; holiday?: boolean } = $props();

  // `holiday` lo fuerza la ventana de bienvenida, que no tiene `app.settings`.
  const holiday = $derived(forced ?? holidayActive(app.settings?.ui));
</script>

{#if custom}
  <img class="custom" src={custom} alt="" width={size} height={size} />
{:else if holiday}
  <svg width={size} height={size} viewBox="190 140 606 700" aria-hidden="true">
    <defs>
      <linearGradient id="obx-snow" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#ffffff" />
        <stop offset="1" stop-color="#cfe2f5" />
      </linearGradient>
      <linearGradient id="obx-vein" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#ffe08a" />
        <stop offset="0.55" stop-color="#ff6a5a" />
        <stop offset="1" stop-color="#e0384a" />
      </linearGradient>
      <linearGradient id="obx-hat" x1="0" y1="1" x2="1" y2="0">
        <stop offset="0" stop-color="#b8283a" />
        <stop offset="0.6" stop-color="#e0384a" />
        <stop offset="1" stop-color="#ff5c6c" />
      </linearGradient>
    </defs>
    <polygon points="238,354 512,512 512,828 238,670" fill="#1b1230" />
    <polygon points="512,512 786,354 786,670 512,828" fill="#2c1b4c" />
    <path d="M300 430 L344 455 L344 505 L388 530 L388 600 L432 625" fill="none" stroke="url(#obx-vein)" stroke-width="28" stroke-linecap="square" />
    <path d="M556 700 L600 675 L600 625 L644 600 L644 545 L688 520 L688 470 L736 443" fill="none" stroke="url(#obx-vein)" stroke-width="28" stroke-linecap="square" />
    <path
      d="M512,196 L786,354 L786,372 C772,388 758,372 748,392 C738,414 722,400 716,420 C708,446 690,430 684,452 L674,440 L512,534 L494,522 C486,548 468,536 462,520 C452,500 438,512 430,494 C420,474 404,486 396,466 C388,448 372,458 364,440 L238,372 L238,354 Z"
      fill="url(#obx-snow)"
    />
    <polygon points="786,372 786,670 512,828 238,670 238,372" fill="none" stroke="#d9c2ff" stroke-opacity="0.3" stroke-width="10" stroke-linejoin="round" />
    <!-- Gorro ladeado sobre la esquina superior izquierda -->
    <g transform="translate(300 318) rotate(-28) scale(0.84)">
      <path d="M-126,-7 C-112,-107 -2,-187 118,-161 C178,-147 226,-107 238,-45 L190,-67 C178,-25 168,-7 128,5 Z" fill="url(#obx-hat)" />
      <rect x="-150" y="-31" width="300" height="62" rx="31" fill="#f8f5ef" />
      <circle cx="248" cy="-43" r="42" fill="#f8f5ef" />
    </g>
  </svg>
{:else}
  <svg width={size} height={size} viewBox="220 180 584 664" aria-hidden="true">
    <defs>
      <linearGradient id="ob-top" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#7a52cc" />
        <stop offset="1" stop-color="#3a2468" />
      </linearGradient>
    </defs>
    <polygon points="512,196 786,354 512,512 238,354" fill="url(#ob-top)" />
    <polygon points="238,354 512,512 512,828 238,670" fill="#1b1230" />
    <polygon points="512,512 786,354 786,670 512,828" fill="#2c1b4c" />
    <polygon points="512,268 660,354 512,440 364,354" fill="#9a74e6" opacity="0.55" />
    <path d="M300 430 L344 455 L344 505 L388 530 L388 600 L432 625" fill="none" stroke="var(--accent-hover)" stroke-width="26" stroke-linecap="square" />
    <path d="M556 700 L600 675 L600 625 L644 600 L644 545 L688 520 L688 470 L736 443" fill="none" stroke="var(--accent)" stroke-width="26" stroke-linecap="square" />
    <polygon points="512,196 786,354 786,670 512,828 238,670 238,354" fill="none" stroke="#d9c2ff" stroke-opacity="0.35" stroke-width="10" stroke-linejoin="round" />
  </svg>
{/if}

<style>
  svg, .custom { display: block; flex: none; }
  .custom { border-radius: 8px; object-fit: cover; }
</style>
