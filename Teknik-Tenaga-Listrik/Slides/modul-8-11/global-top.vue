<!-- global-top.vue — header slide 2+: panel kuning (logo), lencana modul + judul, dan roda gigi padat
     yang menggerakkan batang gigi (rack) di tepi bawah header. Geometri giginya sungguhan: modul m sama
     untuk semua roda dan rack, putaran berbanding terbalik dengan jumlah gigi, laju rack = laju keliling roda. -->
<template>
  <div v-if="currentPage !== 1" class="gh">
    <div class="gh-l"><img src="/Only-Logo-UMB.png" alt="UMB" /><span>TENAGA LISTRIK</span></div>
    <transition name="gh-swap" mode="out-in">
      <div class="gh-t" :key="currentPage"><b v-if="bagian.length > 1">{{ bagian[0] }}</b>{{ bagian[bagian.length - 1] }}</div>
    </transition>
    <svg class="gh-svg" viewBox="0 0 980 56" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>
        <linearGradient id="gh-k" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#ffe873" /><stop offset=".5" stop-color="#ffd60a" /><stop offset="1" stop-color="#c79a00" /></linearGradient>
        <linearGradient id="gh-p" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#ffffff" /><stop offset=".5" stop-color="#d1d1d6" /><stop offset="1" stop-color="#85868f" /></linearGradient>
        <linearGradient id="gh-a" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#8e8e96" /><stop offset="1" stop-color="#4a4a50" /></linearGradient>
      </defs>
      <g class="gh-rack" :style="{ '--p': `${-p}px`, animationDuration: `${T / N[0]}s` }"><path :d="rack" fill="#ffd60a" /></g>
      <g v-for="(g, i) in roda" :key="i" :transform="`translate(${g.x} ${g.y}) rotate(${g.fase})`">
        <g class="gh-putar" :style="{ animationDuration: `${g.T}s`, animationDirection: i ? 'reverse' : 'normal' }">
          <path :d="g.d" :fill="g.isi" fill-rule="evenodd" stroke="#0a0a0a" stroke-width=".7" />
          <circle :r="g.rf * 0.3" fill="#0a0a0a" /><circle :r="g.rf * 0.17" :fill="g.isi" />
        </g>
      </g>
    </svg>
  </div>
</template>

<script setup>
import { computed, onMounted, onBeforeUnmount } from 'vue'
import { useNav } from '@slidev/client'
const { currentPage, currentSlideRoute } = useNav()
const bagian = computed(() => (currentSlideRoute.value?.meta?.slide?.title || '').split(' · '))

// Slidev mengabaikan tombol panah selama sebuah tombol atau slider berfokus. Lepaskan fokusnya setelah
// dipakai dengan mouse, supaya panah langsung memindahkan slide lagi.
const lepas = (e) => { const t = e.target.closest?.('button, input[type=range]'); if (t && (e.type === 'change' || e.detail)) setTimeout(() => t.blur()) }
onMounted(() => { for (const n of ['click', 'change']) document.addEventListener(n, lepas, true) })
onBeforeUnmount(() => { for (const n of ['click', 'change']) document.removeEventListener(n, lepas, true) })

const m = 2.5, p = Math.PI * m, T = 12 // modul gigi (px), jarak antargigi, waktu satu putaran roda utama (detik)
const N = [15, 11, 9]
const yRack = 45 // garis jarak bagi rack

// Roda padat: luar bergigi, di dalamnya lubang-lubang ringan (evenodd).
function profil(n) {
  const rp = (m * n) / 2, ra = rp + m, rf = rp - 1.2 * m, s = (2 * Math.PI) / n, t = []
  for (let i = 0; i < n; i++)
    for (const [a, r] of [[-0.5, rf], [-0.33, rf], [-0.16, ra], [0.16, ra], [0.33, rf]]) t.push(`${(r * Math.cos((i + a) * s)).toFixed(2)} ${(r * Math.sin((i + a) * s)).toFixed(2)}`)
  let d = 'M' + t.join('L') + 'Z'
  const k = 5, rl = rf * 0.17, j = rf * 0.63
  for (let i = 0; i < k; i++) {
    const x = j * Math.cos((i * 2 * Math.PI) / k), y = j * Math.sin((i * 2 * Math.PI) / k)
    d += `M${(x - rl).toFixed(2)} ${y.toFixed(2)}a${rl} ${rl} 0 1 0 ${2 * rl} 0a${rl} ${rl} 0 1 0 ${-2 * rl} 0Z`
  }
  return { d, rp, rf }
}
const A = profil(N[0]), x0 = 910, y0 = yRack - A.rp
// Roda utama menekan rack: celahnya harus tepat di bawah (sudut 90°).
const faseA = 90 - 180 / N[0]
// Roda pasangan pada arah sudut q: celahnya menghadap gigi roda utama.
function pasangan(n, q, isi) {
  const g = profil(n), r = (q * Math.PI) / 180, l = A.rp + g.rp
  const sisa = (((q - faseA) % (360 / N[0])) + 360 / N[0]) % (360 / N[0]) // letak garis pusat terhadap gigi roda utama
  return { ...g, x: x0 + l * Math.cos(r), y: y0 + l * Math.sin(r), fase: q + 180 + (sisa * N[0]) / n + 180 / n, T: (T * n) / N[0], isi }
}
const roda = [{ ...A, x: x0, y: y0, fase: faseA, T, isi: 'url(#gh-p)' }, pasangan(N[1], 197, 'url(#gh-k)'), pasangan(N[2], -28, 'url(#gh-a)')]
// Gigi rack: satu gigi tepat di x0 (masuk ke celah roda utama), lalu berulang sejauh lebar header.
const rack = (() => {
  let d = `M${-p} 56`
  for (let i = Math.floor(-x0 / p) - 1; x0 + i * p < 980 + 2 * p; i++) {
    const c = x0 + i * p
    for (const [a, y] of [[-0.5, yRack + 1.2 * m], [-0.33, yRack + 1.2 * m], [-0.16, yRack - m], [0.16, yRack - m], [0.33, yRack + 1.2 * m]]) d += `L${(c + a * p).toFixed(2)} ${y}`
  }
  return d + `V${yRack + 5.5}H${-2 * p}V56Z`
})()
</script>

<style scoped>
.gh { position: fixed; top: 0; left: 0; right: 0; height: 51px; z-index: 100; background: linear-gradient(90deg, #0a0a0a, #1a1a1b 45%, #141414); overflow: hidden; }
.gh-l { position: absolute; left: 0; top: 0; height: 43px; width: 214px; display: flex; align-items: center; gap: 10px; padding-left: 20px; background: #ffd60a; clip-path: polygon(0 0, 100% 0, calc(100% - 24px) 100%, 0 100%); font: 800 14.5px 'Outfit', sans-serif; letter-spacing: .05em; color: #0a0a0a; }
.gh-l img { height: 26px; filter: brightness(0); }
.gh-t { position: absolute; left: 230px; right: 160px; top: 0; height: 42px; display: flex; align-items: center; justify-content: center; gap: 11px; font: 600 20px 'Outfit', sans-serif; letter-spacing: -.01em; color: #fff; white-space: nowrap; }
.gh-t b { font: 700 13px 'Outfit', sans-serif; letter-spacing: .02em; color: #ffd60a; border: 1.5px solid #ffd60a; border-radius: 999px; padding: 3px 11px; }
.gh-svg { position: absolute; left: 0; top: 0; width: 100%; height: auto; }
.gh-putar { animation: gh-putar linear infinite; } @keyframes gh-putar { to { transform: rotate(360deg); } }
.gh-rack { animation: gh-rack linear infinite; } @keyframes gh-rack { to { transform: translateX(var(--p)); } }
.gh-swap-enter-active, .gh-swap-leave-active { transition: opacity .25s, transform .25s; } .gh-swap-enter-from { opacity: 0; transform: translateY(10px); } .gh-swap-leave-to { opacity: 0; transform: translateY(-10px); }
</style>
