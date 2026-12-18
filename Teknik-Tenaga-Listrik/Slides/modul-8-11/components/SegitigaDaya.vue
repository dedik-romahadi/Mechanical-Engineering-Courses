<!-- SegitigaDaya.vue — Modul 10, Persamaan 2: penyulang 20 kV, beban 4 MW cos φ1 = 0,8 di ujung, R = 3,2 Ω.
     cos φ2 = 0,95 → QC = 1685 kVAR, I 144,3 → 121,5 A, rugi 200 → 141,8 kW (angka modul). -->
<template>
  <div class="dua">
    <div>
      <canvas ref="el" class="kv" style="width:590px;height:290px"></canvas>
      <Geser v-model="pf" label="faktor daya tujuan cos φ<sub>2</sub>" :min="0.8" :max="1" :step="0.01" :tampil="fx(pf, 2)" />
    </div>
    <div class="sisi">
      <Angka label="kapasitor <i class='m'>Q<sub>C</sub></i>" :nilai="fmt(Qc)" satuan="kVAR" />
      <Angka label="arus <i class='m'>I</i><sub>2</sub>" :nilai="fx(I2, 1)" satuan="A" ket="semula 144,3 A" />
      <Angka label="rugi penyulang" :nilai="fx(rugi, 1)" satuan="kW" :ket="'turun ' + fx(200 - rugi, 1) + ' kW dari 200 kW'" :status="pf > 0.805 ? 'ok' : ''" />
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useKanvas, fx, KUNING, ABU, HIJAU, PUTIH } from '../lib/kanvas'
import { tulisK, simbol, denyut, kapasitor } from '../lib/listrik'
const P = 4000, pf = ref(0.95)
const tan = (c) => Math.sqrt(1 - c * c) / c
const Qc = computed(() => P * (tan(0.8) - tan(pf.value)))
const I2 = computed(() => (144.3 * 0.8) / pf.value)
const rugi = computed(() => 200 * (0.8 / pf.value) ** 2)
const fmt = (v) => Math.round(v).toLocaleString('id-ID')
let q2 = 1315

const el = useKanvas(590, 290, (c, t, dt) => {
  q2 += (P * tan(pf.value) - q2) * Math.min(1, dt * 6)
  // Segitiga daya: P mendatar, Q tegak, S miring.
  const ox = 70, oy = 248, s = 0.066, px = ox + P * s, q1y = oy - 3000 * s, q2y = oy - q2 * s
  c.setLineDash([5, 5]); c.strokeStyle = ABU; c.lineWidth = 1.4; c.beginPath(); c.moveTo(ox, oy); c.lineTo(px, q1y); c.lineTo(px, oy); c.stroke(); c.setLineDash([])
  tulisK(c, 'sebelum', (ox + px) / 2 - 40, (oy + q1y) / 2 - 8, 12.5, ABU)
  c.fillStyle = 'rgba(255,214,10,.12)'; c.beginPath(); c.moveTo(ox, oy); c.lineTo(px, q2y); c.lineTo(px, oy); c.closePath(); c.fill()
  c.lineWidth = 4; c.lineCap = 'round'
  c.strokeStyle = KUNING; c.beginPath(); c.moveTo(ox, oy); c.lineTo(px, oy); c.stroke()
  c.strokeStyle = PUTIH; c.beginPath(); c.moveTo(px, oy); c.lineTo(px, q2y); c.stroke()
  c.strokeStyle = '#d1d1d6'; c.lineWidth = 3; c.beginPath(); c.moveTo(ox, oy); c.lineTo(px, q2y); c.stroke()
  // Bagian Q yang kini dipasok kapasitor setempat.
  c.strokeStyle = HIJAU; c.lineWidth = 6; c.beginPath(); c.moveTo(px + 14, q1y); c.lineTo(px + 14, q2y); c.stroke()
  if (q2y - q1y > 26) simbol(c, 'Q', 'C', px + 26, (q1y + q2y) / 2 + 6, 17, HIJAU, 'left')
  simbol(c, 'P', '', (ox + px) / 2 - 10, oy + 22, 18, KUNING); tulisK(c, '= 4 MW', (ox + px) / 2 + 2, oy + 21, 13, ABU, 'left')
  if (oy - q2y > 18) simbol(c, 'Q', '', px - 14, (oy + q2y) / 2 + 6, 18, PUTIH, 'right')
  simbol(c, 'S', '', (ox + px) / 2 - 14, (oy + q2y) / 2 - 6, 18, '#d1d1d6', 'right')
  c.strokeStyle = PUTIH; c.lineWidth = 1.4; c.beginPath(); c.arc(ox, oy, 38, -Math.atan2(oy - q2y, px - ox), 0); c.stroke()
  simbol(c, 'φ', '2', ox + 46, oy - 6, 15, PUTIH, 'left')
  // Penyulang mini: arus reaktif berputar setempat antara kapasitor dan motor.
  const fx0 = 420, fy = 70
  c.strokeStyle = '#6b6c74'; c.lineWidth = 3; c.beginPath(); c.moveTo(fx0, fy); c.lineTo(575, fy); c.stroke()
  const n = Math.round(6 * I2.value / 144.3)
  for (let j = 0; j < n; j++) denyut(c, [fx0 + ((t * 0.35 + j / n) % 1) * 120, fy], 1, 3)
  c.fillStyle = '#3a3a3e'; c.beginPath(); c.arc(560, fy + 46, 18, 0, 6.283); c.fill(); tulisK(c, 'M', 560, fy + 51, 14, PUTIH, 'center', 700)
  c.strokeStyle = '#6b6c74'; c.lineWidth = 2; c.beginPath(); c.moveTo(560, fy); c.lineTo(560, fy + 28); c.moveTo(512, fy); c.lineTo(512, fy + 32); c.stroke()
  kapasitor(c, 512, fy + 46, 1, HIJAU)
  if (Qc.value > 50) { c.strokeStyle = 'rgba(34,197,94,.7)'; c.lineWidth = 2; c.setLineDash([4, 4]); c.lineDashOffset = -t * 20; c.beginPath(); c.ellipse(536, fy + 46, 34, 14, 0, 0, 6.283); c.stroke(); c.setLineDash([]) }
  tulisK(c, 'arus di penyulang', 497, fy - 16, 12.5, ABU)
})
</script>
