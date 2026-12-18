<!-- DuaPertiga.vue — Modul 10, Persamaan 4: beban reaktif merata, satu kapasitor berukuran c·Qbeban di a·ℓ.
     Pengurangan rugi reaktif = 3·[2c(a − a²/2) − c²a] → 8/9 (88,9 %) pada c = a = 2/3; di ujung atau 100 % → 66,7 %. -->
<template>
  <div class="dua">
    <div>
      <canvas ref="el" class="kv" style="width:590px;height:250px"></canvas>
      <Geser v-model="a" label="letak" :min="0" :max="1" :step="0.01" :tampil="fx(a, 2) + ' ℓ'" />
      <Geser v-model="cq" label="ukuran" :min="0" :max="1" :step="0.01" :tampil="fx(cq, 2) + ' Q'" />
    </div>
    <div class="sisi">
      <Angka label="rugi reaktif berkurang" :nilai="fx(hemat * 100, 1)" satuan="%" ket="paling besar 88,9 %" :status="hemat > 0.87 ? 'ok' : hemat < 0 ? 'gagal' : ''" />
      <div class="vonis" :class="hemat > 0.87 ? 'ok' : hemat < 0 ? 'gagal' : ''">{{ hemat > 0.87 ? 'Optimum: ⅔ ukuran di ⅔ panjang' : hemat < 0 ? 'Terlalu besar: rugi malah naik' : 'Belum optimum' }}</div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useKanvas, fx, KUNING, ABU, HIJAU, MERAH, PUTIH } from '../lib/kanvas'
import { tulisK, simbol, kapasitor, denyut, panel, garisNyala, masuk } from '../lib/listrik'
const a = ref(0.4), cq = ref(0.4)
const hemat = computed(() => 3 * (2 * cq.value * (a.value - a.value ** 2 / 2) - cq.value ** 2 * a.value))

const el = useKanvas(590, 250, (c, t) => {
  const x0 = 70, x1 = 540, X = (u) => x0 + (x1 - x0) * u, fy = 40
  // Penyulang dengan beban merata (motor kecil).
  c.fillStyle = '#3a3a3e'; c.fillRect(x0 - 40, fy - 16, 34, 32); tulisK(c, 'gardu', x0 - 23, fy + 32, 12, ABU)
  c.strokeStyle = '#9a9ba3'; c.lineWidth = 3; c.beginPath(); c.moveTo(x0 - 6, fy); c.lineTo(x1, fy); c.stroke()
  for (let i = 1; i <= 10; i++) { const x = X(i / 10) - 4; c.strokeStyle = '#6b6c74'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(x, fy); c.lineTo(x, fy + 12); c.stroke(); c.fillStyle = '#3a3a3e'; c.beginPath(); c.arc(x, fy + 18, 6, 0, 6.283); c.fill() }
  // Denyut arus reaktif di penyulang: makin rapat makin besar arusnya; merah = arus berbalik.
  const i = (u) => (u < a.value ? 1 - u - cq.value : 1 - u)
  for (let j = 0; j < 36; j++) { const u = (j / 36 + t * 0.12) % 1, v = i(u); denyut(c, [X(u), fy], Math.min(1, Math.abs(v) * 1.6), 3, v < 0 ? MERAH : KUNING) }
  const xc = X(a.value); c.strokeStyle = KUNING; c.lineWidth = 2; c.beginPath(); c.moveTo(xc, fy); c.lineTo(xc, fy - 4); c.stroke()
  c.save(); c.translate(0, -36); kapasitor(c, xc, fy + 6, 0.9 + 0.5 * cq.value, KUNING); c.restore()
  // Grafik arus reaktif sepanjang penyulang: rugi ∝ luas kuadratnya.
  panel(c, 22, 80, 546, 156)
  const gy0 = 110, gy1 = 222, Y = (v) => (gy0 + gy1) / 2 - ((gy1 - gy0) / 2) * v
  c.strokeStyle = '#6b6c74'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(x0, gy0); c.lineTo(x0, gy1); c.moveTo(x0, Y(0)); c.lineTo(x1, Y(0)); c.stroke()
  c.setLineDash([5, 5]); c.strokeStyle = ABU; c.beginPath(); c.moveTo(X(0), Y(1)); c.lineTo(X(1), Y(0)); c.stroke(); c.setLineDash([])
  c.fillStyle = 'rgba(255,214,10,.22)'; c.beginPath(); c.moveTo(X(0), Y(0))
  for (let k = 0; k <= 200; k++) { const u = k / 200; c.lineTo(X(u), Y(i(u))) } c.lineTo(X(1), Y(0)); c.closePath(); c.fill()
  const titik = []; for (let k = 0; k <= 200; k++) { const u = k / 200; titik.push([X(u), Y(i(u))]) }
  garisNyala(c, titik, KUNING, 3.2, masuk(t))
  c.setLineDash([3, 4]); c.strokeStyle = 'rgba(255,214,10,.5)'; c.lineWidth = 1; c.beginPath(); c.moveTo(xc, fy + 26); c.lineTo(xc, gy1); c.stroke(); c.setLineDash([])
  for (const f of [1 / 3, 2 / 3]) { c.fillStyle = ABU; c.beginPath(); c.arc(X(f), Y(0), 2.5, 0, 6.283); c.fill() }
  tulisK(c, '⅔ ℓ', X(2 / 3), gy1 + 24, 14, HIJAU, 'center', 700); tulisK(c, 'arus reaktif', x1 - 4, 99, 13, ABU, 'right', 700)
  // Legenda di baris atas panel, tidak menumpuk kurva.
  c.setLineDash([5, 5]); c.strokeStyle = ABU; c.lineWidth = 1.4; c.beginPath(); c.moveTo(x0 + 4, 95); c.lineTo(x0 + 28, 95); c.stroke(); c.setLineDash([])
  tulisK(c, 'tanpa kapasitor', x0 + 34, 99, 12.5, ABU, 'left')
  c.strokeStyle = KUNING; c.lineWidth = 3; c.beginPath(); c.moveTo(x0 + 150, 95); c.lineTo(x0 + 174, 95); c.stroke()
  tulisK(c, 'dengan kapasitor', x0 + 180, 99, 12.5, KUNING, 'left')
})
</script>
