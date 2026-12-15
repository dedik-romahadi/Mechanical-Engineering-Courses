<!-- TombolPintasan.vue — hanya di cover: memasang deck sebagai aplikasi, sehingga ada pintasannya di komputer.
     Tidak tampil bila deck sudah dibuka dari pintasannya. -->
<template>
  <div v-if="!aplikasi" class="tp-w">
    <div v-if="pesan" class="tp-p" role="status">{{ pesan }}</div>
    <button class="tp" @click.stop="tekan" title="Buat pintasan slide di komputer ini">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5v10.5m0 0l-4.5-4.5m4.5 4.5l4.5-4.5M4 16v2.5a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V16" /></svg>
      Buat pintasan
    </button>
  </div>
</template>

<script setup>
import { onMounted, onUnmounted, ref } from 'vue'
import { tawaran, terpasang } from '../lib/pintasan.js'

const aplikasi = ref(false), pesan = ref('')
let jam
onMounted(() => { aplikasi.value = window.matchMedia('(display-mode: standalone)').matches })
onUnmounted(() => clearTimeout(jam))
function kabar(t) { pesan.value = t; clearTimeout(jam); jam = setTimeout(() => { pesan.value = '' }, 12000) }
async function tekan() {
  if (terpasang.value) return kabar('Pintasan sudah dibuat. Buka dari Desktop atau Start Menu.')
  const t = tawaran.value
  if (!t) return kabar('Kalau pintasan sudah ada, buka dari Start Menu. Kalau belum, buka menu ⋮ Chrome → Cast, save, and share → Install page as app.')
  tawaran.value = null // satu tawaran hanya bisa dipakai sekali
  t.prompt()
  if ((await t.userChoice).outcome === 'accepted') kabar('Pintasan dibuat. Buka dari Desktop atau Start Menu.')
}
</script>

<style scoped>
.tp-w { position: relative; }
.tp { display: flex; align-items: center; gap: 5px; height: 24px; padding: 0 11px 0 8px; border: 1.5px solid #0a0a0a; border-radius: 999px; color: #0a0a0a; background: transparent; font-size: 11.5px; font-weight: 700; cursor: pointer; transition: background .15s; }
.tp:hover { background: rgba(10,10,10,.12); }
.tp svg { display: block; width: 14px; height: 14px; fill: none; stroke: currentColor; stroke-width: 2.4; stroke-linecap: round; stroke-linejoin: round; }
.tp-p { position: absolute; right: 0; bottom: 42px; width: 300px; padding: 9px 13px; border: 1px solid #ffd60a; border-radius: 10px; background: #141414; color: #f2f2f2; font-size: 12px; font-weight: 500; line-height: 1.45; }
</style>
