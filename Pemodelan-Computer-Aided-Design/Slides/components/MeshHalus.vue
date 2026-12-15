<!-- MeshHalus.vue — mesh makin halus → hasil makin dekat nilai sebenarnya (Modul 8 & 9, tabel konvergensi pelat berlubang). -->
<template>
  <div class="dua">
    <canvas ref="el" class="kv" style="width:590px;height:330px"></canvas>
    <div class="sisi">
      <div class="pil"><button v-for="(d, i) in D" :key="i" :class="{ on: i === n }" @click="pilih(i)">{{ d.h }} mm</button></div>
      <Angka label="tegangan hasil simulasi" :nilai="fx(D[n].s, 1)" satuan="MPa" :status="n === 3 ? 'ok' : ''" :ket="'nilai rumus: ' + fx(53.83, 1) + ' MPa'" />
      <Angka label="selisih dari rumus" :nilai="fx(D[n].e, 1)" satuan="%" :status="n === 3 ? 'ok' : ''" />
      <Angka label="jumlah elemen" :nilai="D[n].N" ket="makin banyak = makin lama dihitung" />
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useKanvas, petaFem, fx, jepit } from '../lib/kanvas'
const D = [{ h: 8, N: '900', s: 45.76, e: 15.0, k: 3, r: 2 }, { h: 4, N: '3.600', s: 50.55, e: 6.1, k: 6, r: 4 }, { h: 2, N: '21.000', s: 52.5, e: 2.5, k: 12, r: 8 }, { h: 1, N: '150.000', s: 53.29, e: 1.0, k: 24, r: 16 }]
const n = ref(0)
let tahan = false
function pilih(i) { n.value = i; tahan = true }
const cx = 295, cy = 165, R = 62, B = 270, T = 150
// Titik mesh: dari tepi lubang (u = 0) ke tepi pelat (u = 1), k ruas tiap seperempat keliling.
function titik(i, j, d) {
  const sisi = Math.floor(i / d.k) % 4, v = (i % d.k) / d.k, u = Math.pow(j / d.r, 1.35), a = ((sisi - 0.5 + v) * Math.PI) / 2
  const S = [[B, -T], [B, T], [-B, T], [-B, -T]], p = S[sisi], q = S[(sisi + 1) % 4]
  const lx = p[0] + (q[0] - p[0]) * v, ly = p[1] + (q[1] - p[1]) * v, dx = R * Math.cos(a), dy = R * Math.sin(a)
  return [cx + dx + (lx - dx) * u, cy + dy + (ly - dy) * u]
}
// Tegangan mendatar di sekitar lubang (solusi Kirsch, ditarik ke kiri-kanan).
function tegangan(x, y) {
  const dx = x - cx, dy = y - cy, r = Math.max(R, Math.hypot(dx, dy)), a = Math.atan2(dy, dx), k = (R / r) ** 2
  return 1 - k * (1.5 * Math.cos(2 * a) + Math.cos(4 * a)) + 1.5 * k * k * Math.cos(4 * a)
}
const el = useKanvas(590, 330, (ctx, t) => {
  if (!tahan) n.value = Math.min(3, Math.floor(t / 2.2) % 5)
  const d = D[n.value], g = 4 * d.k
  for (let i = 0; i < g; i++) for (let j = 0; j < d.r; j++) {
    const p = [titik(i, j, d), titik(i + 1, j, d), titik(i + 1, j + 1, d), titik(i, j + 1, d)]
    const mx = (p[0][0] + p[1][0] + p[2][0] + p[3][0]) / 4, my = (p[0][1] + p[1][1] + p[2][1] + p[3][1]) / 4
    const c = petaFem(jepit(tegangan(mx, my) / 3)).map(Math.round)
    ctx.beginPath(); p.forEach((q, m) => (m ? ctx.lineTo(...q) : ctx.moveTo(...q))); ctx.closePath()
    ctx.fillStyle = `rgb(${c})`; ctx.fill(); ctx.strokeStyle = `rgba(10,10,10,${n.value === 3 ? 0.35 : 0.7})`; ctx.lineWidth = n.value === 3 ? 0.5 : 1.2; ctx.stroke()
  }
})
</script>
