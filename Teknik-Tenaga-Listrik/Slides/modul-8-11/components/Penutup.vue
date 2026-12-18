<!-- Penutup.vue — slide terakhir: perjalanan listrik dalam empat langkah (kirim, modelkan, kompensasi, bagi), lalu penutup.
     Gambar kecil hanya ilustrasi, bukan hasil hitungan. -->
<template>
  <div class="pn">
    <div class="pn-baris">
      <template v-for="(k, i) in KARTU" :key="k[0]">
        <div class="pn-k" :style="{ animationDelay: i * 0.18 + 's' }"><canvas :ref="(e) => (kv[i] = e)" class="pn-c" /><b><i>{{ i + 8 }}</i>{{ k[0] }}</b><span>{{ k[1] }}</span></div>
        <svg v-if="i < 3" class="pn-p" viewBox="0 0 28 28" aria-hidden="true"><path d="M9 5l9 9-9 9" /></svg>
      </template>
    </div>
    <div class="pn-tutup">
      <RodaGigi :a="18" :b="10" :sudut="-12" :periode="30" />
      <div><strong>Terima kasih</strong><small>Listrik sampai ke rumah dengan rugi kecil dan tegangan yang pas</small></div>
    </div>
  </div>
</template>

<script setup>
import { reactive, onMounted, onBeforeUnmount } from 'vue'
import { KUNING, HIJAU, MERAH, PUTIH, ABU } from '../lib/kanvas.js'
import { menara, kawat, titikKawat, denyut, rumah, kapasitor, trafo } from '../lib/listrik.js'
import RodaGigi from './RodaGigi.vue'

const KARTU = [['Kirim', 'Tegangan tinggi, arus kecil, rugi kecil'], ['Modelkan', 'R, L, C jadi rangkaian π; beban dibanding SIL'], ['Kompensasi', 'Kapasitor untuk Q dan rugi, regulator untuk tegangan'], ['Bagi', 'JTM, gardu, JTR, lalu rumah yang andal']]
const W = 200, H = 110, SK = 2.5, kv = reactive([])
const GAMBAR = [
  (c, t) => { const a = menara(c, 40, 100, 0.24), b = menara(c, 160, 100, 0.24); for (let i = 0; i < 3; i++) { kawat(c, a[3 + i], b[i], 8); denyut(c, titikKawat(a[3 + i], b[i], 8, (t * 0.4 + i / 3) % 1), 1, 2.4) } },
  (c, t) => {
    const x0 = 34, x1 = 166, y = 40, yb = 88, g = 0.5 + 0.5 * Math.sin(t * 2)
    c.strokeStyle = PUTIH; c.lineWidth = 1.8; c.lineCap = 'round'; c.beginPath(); c.moveTo(x0, y); c.lineTo(x0 + 30, y)
    for (let i = 0; i < 5; i++) c.lineTo(x0 + 33 + i * 5, y + (i % 2 ? 5 : -5)); c.lineTo(x0 + 62, y)
    for (let i = 0; i < 3; i++) c.arc(x0 + 68 + i * 11, y, 5.5, Math.PI, 0); c.lineTo(x1, y); c.stroke()
    c.beginPath(); c.moveTo(x0 - 6, yb); c.lineTo(x1 + 6, yb); c.stroke()
    for (const x of [x0 + 8, x1 - 8]) { c.beginPath(); c.moveTo(x, y); c.lineTo(x, 56); c.moveTo(x, 72); c.lineTo(x, yb); c.stroke(); kapasitor(c, x, 64, 0.62, KUNING) }
    c.fillStyle = `rgba(255,214,10,${0.4 + 0.6 * g})`; c.font = "italic 700 13px KaTeX_Math, serif"; c.textAlign = 'center'; c.fillText('π', 100, 76)
  },
  (c, t) => {
    const p = 0.5 - 0.5 * Math.cos(t * 1.4), x = 100, y = 64, r = 40, s = (v) => Math.PI + ((v - 0.88) / 0.2) * Math.PI
    c.lineWidth = 7; c.strokeStyle = MERAH; c.beginPath(); c.arc(x, y + 22, r, s(0.88), s(0.95)); c.stroke(); c.strokeStyle = HIJAU; c.beginPath(); c.arc(x, y + 22, r, s(0.95), s(1.08)); c.stroke()
    const a = s(0.9 + 0.1 * p); c.strokeStyle = PUTIH; c.lineWidth = 2.6; c.beginPath(); c.moveTo(x, y + 22); c.lineTo(x + 32 * Math.cos(a), y + 22 + 32 * Math.sin(a)); c.stroke()
    kapasitor(c, 34, 60, 0.9, KUNING); kapasitor(c, 166, 60, 0.9, KUNING)
  },
  (c, t) => { trafo(c, 30, 54, 0.8); c.strokeStyle = KUNING; c.lineWidth = 2.4; c.beginPath(); c.moveTo(46, 54); c.lineTo(190, 54); c.stroke(); for (let i = 0; i < 4; i++) { const x = 70 + i * 34; c.strokeStyle = '#6b6c74'; c.lineWidth = 1; c.beginPath(); c.moveTo(x, 54); c.lineTo(x, 76); c.stroke(); rumah(c, x, 100, 20, 0.5 + 0.5 * Math.sin(t * 2 + i)) } for (let j = 0; j < 4; j++) denyut(c, [46 + ((t * 0.4 + j / 4) % 1) * 144, 54], 1, 2.4) },
]
let raf = 0
const t0 = performance.now()
function putar(now) {
  raf = requestAnimationFrame(putar)
  kv.forEach((e, i) => {
    if (!e || !e.offsetWidth) return
    if (e.width !== W * SK) { e.width = W * SK; e.height = H * SK }
    const c = e.getContext('2d'); c.setTransform(SK, 0, 0, SK, 0, 0); c.clearRect(0, 0, W, H); c.lineJoin = 'round'; GAMBAR[i](c, (now - t0) / 1000)
  })
}
onMounted(() => { raf = requestAnimationFrame(putar) })
onBeforeUnmount(() => cancelAnimationFrame(raf))
</script>

<style scoped>
.pn { display: flex; flex-direction: column; align-items: stretch; margin-top: 10px; width: 100%; }
.pn-baris { display: grid; grid-template-columns: 1fr 22px 1fr 22px 1fr 22px 1fr; align-items: center; }
.pn-k { background: var(--kartu); border: 1px solid var(--garis); border-radius: 20px; padding: 10px 12px 14px; display: grid; gap: 4px; justify-items: center; text-align: center; animation: naik .6s cubic-bezier(.22,1,.36,1) both; min-height: 232px; align-content: start; }
.pn-c { width: 100%; max-width: 200px; aspect-ratio: 200 / 110; }
.pn-k b { display: flex; align-items: center; gap: 8px; font: 700 21px 'Outfit', sans-serif; color: #fff; }
.pn-k i { width: 27px; height: 27px; border-radius: 50%; background: var(--kuning); color: var(--hitam); display: grid; place-items: center; font: 800 14px 'Outfit', sans-serif; font-style: normal; }
.pn-k span { font-size: 13.5px; line-height: 1.4; color: var(--abu); }
.pn-p { width: 22px; height: 22px; fill: none; stroke: var(--kuning); stroke-width: 3; stroke-linecap: round; stroke-linejoin: round; animation: pn-dorong 1.4s ease-in-out infinite; }
@keyframes pn-dorong { 0%, 100% { transform: translateX(-2px); opacity: .55; } 50% { transform: translateX(3px); opacity: 1; } }
.pn-tutup { display: flex; align-items: center; justify-content: center; gap: 22px; margin-top: 22px; animation: masuk .7s 1s both; }
.pn-tutup :deep(svg) { width: 110px; }
.pn-tutup strong { display: block; font: 800 40px/1.05 'Outfit', sans-serif; color: var(--kuning); letter-spacing: -.01em; }
.pn-tutup small { display: block; margin-top: 4px; font-size: 15px; color: var(--abu); }
</style>
