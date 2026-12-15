<!-- TombolJendela.vue — buka deck di jendela terpisah seluas layar, tanpa tab dan bookmark browser (bukan layar penuh),
     mulai dari slide yang sedang dibuka. Di jendela itu sendiri tombol ini menutupnya. `terang`: di footer kuning cover. -->
<template>
  <button class="tj" :class="{ terang }" @click.stop="tekan" :title="dalam ? 'Tutup jendela ini' : 'Jendela penuh (tanpa tab browser)'">
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <rect x="2.5" y="4" width="19" height="16" rx="2.5" /><path d="M2.5 8.5h19" />
      <path :d="dalam ? 'M9.5 11.8l5 5m0-5l-5 5' : 'M9 17.2v-3.2m0 3.2h3.2m-3.2 0l6-5.2m0 3.2v-3.2h-3.2'" />
    </svg>
  </button>
</template>

<script setup>
import { onMounted, ref } from 'vue'
defineProps({ terang: Boolean })
const NAMA = 'slide-cad-jendela-penuh'
const dalam = ref(false)
onMounted(() => { dalam.value = window.name === NAMA })
function tekan() {
  if (dalam.value) return window.close()
  const s = window.screen
  const w = window.open(location.href, NAMA, `popup=yes,left=${s.availLeft || 0},top=${s.availTop || 0},width=${s.availWidth},height=${s.availHeight}`)
  if (w) w.focus()
  else alert('Jendela diblokir browser. Izinkan pop-up untuk situs ini, lalu klik lagi.')
}
</script>

<style scoped>
.tj { display: grid; place-items: center; width: 34px; height: 24px; padding: 0; border: 1.5px solid #55555b; border-radius: 999px; color: #d1d1d6; background: transparent; cursor: pointer; pointer-events: auto; transition: color .15s, background .15s, border-color .15s; }
.tj svg { display: block; width: 16px; height: 16px; fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
.tj:hover { border-color: #ffd60a; color: #ffd60a; } .tj.terang { border-color: #0a0a0a; color: #0a0a0a; } .tj.terang:hover { background: rgba(10,10,10,.12); }
</style>
