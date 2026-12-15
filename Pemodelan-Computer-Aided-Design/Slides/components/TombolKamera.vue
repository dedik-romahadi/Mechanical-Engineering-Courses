<!-- TombolKamera.vue — tombol nyala/mati kamera, dipakai footer slide dan cover. `terang`: di atas footer kuning cover. -->
<template>
  <button class="tk" :class="{ on: camOn, terang }" @click.stop="toggleCam" :title="camOn ? 'Matikan kamera' : 'Nyalakan kamera'" :aria-pressed="camOn">
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path fill-rule="evenodd" d="M9.2 4h5.6l1.7 2.4h3A2.5 2.5 0 0 1 22 8.9v8.6a2.5 2.5 0 0 1-2.5 2.5h-15A2.5 2.5 0 0 1 2 17.5V8.9a2.5 2.5 0 0 1 2.5-2.5h3ZM12 8.3a4.7 4.7 0 1 0 0 9.4a4.7 4.7 0 1 0 0-9.4Z" />
      <circle cx="12" cy="13" r="2.7" />
    </svg>
  </button>
</template>

<script setup>
import { camOn, toggleCam } from '../useCamera'
defineProps({ terang: Boolean })
</script>

<style scoped>
.tk { display: grid; place-items: center; width: 34px; height: 24px; padding: 0; border: 1.5px solid #55555b; border-radius: 999px; color: #d1d1d6; background: transparent; cursor: pointer; pointer-events: auto; transition: color .15s, background .15s, border-color .15s; }
.tk svg { display: block; width: 16px; height: 16px; fill: currentColor; }
.tk:hover { border-color: #ffd60a; color: #ffd60a; } .tk.on { background: #ffd60a; border-color: #ffd60a; color: #0a0a0a; }
.tk.terang { border-color: #0a0a0a; color: #0a0a0a; } .tk.terang:hover { background: rgba(10,10,10,.12); } .tk.terang.on { background: #0a0a0a; color: #ffd60a; }
</style>
