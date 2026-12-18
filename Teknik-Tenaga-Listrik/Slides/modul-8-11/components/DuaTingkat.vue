<!-- DuaTingkat.vue — Modul 11, Persamaan 1: S = √3·VL·I. Gardu 250 kVA berbeban 200 kVA:
     5,77 A di sisi 20 kV, 288,7 A di sisi 400 V (50 kali). -->
<template>
  <div class="dua">
    <div>
      <canvas ref="el" class="kv" style="width:590px;height:290px"></canvas>
      <Geser v-model="S" label="beban gardu <i class='m'>S</i>" :min="40" :max="250" :step="10" :tampil="S + ' kVA'" />
    </div>
    <div class="sisi">
      <Angka label="arus JTM, 20 kV" :nilai="fx(S / (1.7321 * 20), 2)" satuan="A" />
      <Angka label="arus JTR, 400 V" :nilai="fx(S / (1.7321 * 0.4), 1)" satuan="A" status="gagal" />
      <div class="vonis">Arus JTR 50 kali lebih besar</div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useKanvas, fx, KUNING, ABU, MERAH, PUTIH } from '../lib/kanvas'
import { tulisK, denyut, rumah, trafo, titikKawat } from '../lib/listrik'
const S = ref(200)

const el = useKanvas(590, 290, (c, t) => {
  const gy = 210, s = S.value / 200
  // Gardu induk.
  c.fillStyle = '#3a3a3e'; c.beginPath(); c.roundRect(14, gy - 84, 70, 84, 8); c.fill()
  trafo(c, 49, gy - 46, 1.2); tulisK(c, 'GI', 49, gy + 20, 13, ABU, 'center', 700)
  // JTM 20 kV: panjang, arus kecil.
  const a = [84, 104], b = [330, 104]
  c.strokeStyle = '#9a9ba3'; c.lineWidth = 1.6; c.beginPath(); for (let i = 0; i <= 30; i++) { const p = titikKawat(a, b, 18, i / 30); i ? c.lineTo(...p) : c.moveTo(...p) } c.stroke()
  for (let j = 0; j < 3; j++) denyut(c, titikKawat(a, b, 18, (t * 0.3 + j / 3) % 1), 1, 2.4 + s)
  for (const x of [150, 260]) { c.strokeStyle = '#8a7b62'; c.lineWidth = 4; c.beginPath(); c.moveTo(x, gy); c.lineTo(x, titikKawat(a, b, 18, (x - 84) / 246)[1] - 4); c.stroke() }
  tulisK(c, 'JTM 20 kV, sampai 10–20 km', 207, 66, 13, PUTIH)
  // Gardu distribusi.
  c.strokeStyle = '#8a7b62'; c.lineWidth = 5; c.beginPath(); c.moveTo(352, gy); c.lineTo(352, 92); c.stroke()
  trafo(c, 352, 140, 1.1); tulisK(c, 'gardu', 352, gy + 20, 13, ABU, 'center', 700)
  // JTR 400 V: pendek, arus besar, kawat memanas.
  const p = [370, 150], q = [560, 150]
  c.save(); c.shadowColor = MERAH; c.shadowBlur = 10 * s; c.strokeStyle = `rgba(255,${Math.round(214 - 120 * s * 0.6)},10,1)`; c.lineWidth = 2 + 4 * s; c.beginPath(); c.moveTo(...p); c.lineTo(...q); c.stroke(); c.restore()
  const n = Math.round(4 + 14 * s); for (let j = 0; j < n; j++) denyut(c, [p[0] + ((t * 0.45 + j / n) % 1) * (q[0] - p[0]), p[1] + ((j % 3) - 1) * 2.2 * s], 1, 2.6)
  tulisK(c, 'JTR 400 V, ratusan meter', 465, 126, 13, PUTIH)
  for (const [i, x] of [396, 444, 492, 540].entries()) { c.strokeStyle = '#6b6c74'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(x, 150); c.lineTo(x, gy - 22); c.stroke(); rumah(c, x, gy, 30, 0.4 + 0.6 * Math.abs(Math.sin(t * 0.8 + i))) }
  c.fillStyle = '#1f1f22'; c.fillRect(0, gy, 590, 6)
  // Panah perbandingan arus.
  const lebar1 = 12, lebar2 = Math.min(230, 12 * 50 * 0.38)
  c.fillStyle = KUNING; c.beginPath(); c.roundRect(130, 252, lebar1 * s + 2, 14, 7); c.fill(); tulisK(c, 'JTM', 120, 264, 13, ABU, 'right')
  c.fillStyle = MERAH; c.beginPath(); c.roundRect(330, 252, lebar2 * s, 14, 7); c.fill(); tulisK(c, 'JTR', 320, 264, 13, ABU, 'right')
})
</script>
