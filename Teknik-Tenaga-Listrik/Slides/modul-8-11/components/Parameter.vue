<!-- Parameter.vue — Modul 9, Persamaan 1 dan 3: ACSR 240 (r = 1,09 cm), susunan mendatar D = 6 m, GMD = 7,56 m.
     Berkas 2 dengan s = 40 cm. Angka L, C, Zc, SIL (150 kV) sama dengan contoh modul. -->
<template>
  <div class="dua">
    <div>
      <canvas ref="el" class="kv" style="width:590px;height:290px"></canvas>
      <div class="pil tengah"><button v-for="(p, i) in ['Satu kawat tiap fasa', 'Berkas 2 kawat']" :key="p" :class="{ on: i === k }" @click="k = i">{{ p }}</button></div>
    </div>
    <div class="sisi">
      <Angka label="induktansi <i class='m'>L</i>" :nilai="D[k].L" satuan="mH/km" :ket="k ? 'turun 28 %' : ''" :status="k ? 'ok' : ''" />
      <Angka label="kapasitansi <i class='m'>C</i>" :nilai="D[k].C" satuan="nF/km" :ket="k ? 'naik 38 %' : ''" />
      <Angka label="beban alami <i class='m'>SIL</i> pada 150 kV" :nilai="D[k].sil" satuan="MW" :ket="'<i class=m>Z<sub>c</sub></i> = ' + D[k].zc + ' Ω'" :status="k ? 'ok' : ''" />
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useKanvas, KUNING, ABU, PUTIH } from '../lib/kanvas'
import { tulisK, simbol } from '../lib/listrik'
const D = [{ L: '1,358', C: '8,50', sil: '56,3', zc: '400' }, { L: '0,973', C: '11,74', sil: '78,1', zc: '288' }]
const k = ref(0)
let pisah = 0

const el = useKanvas(590, 290, (c, t, dt) => {
  pisah += (k.value - pisah) * Math.min(1, dt * 5)
  const y = 92, gy = 262, xs = [125, 295, 465], r = 11
  // Tanah sebagai pasangan kapasitor.
  c.fillStyle = '#1f1f22'; c.fillRect(0, gy, 590, 28); c.fillStyle = '#3a3a3e'; c.fillRect(0, gy, 590, 3)
  for (const [i, x] of xs.entries()) {
    const sub = pisah > 0.02 ? [x - 16 * pisah, x + 16 * pisah] : [x]
    // C: garis medan listrik ke tanah, titik muatan mengalir.
    for (let j = -2; j <= 2; j++) {
      const x0 = x + j * 9, x1 = x + j * (30 + 10 * pisah)
      c.strokeStyle = `rgba(209,209,214,${0.22 + 0.12 * pisah})`; c.lineWidth = 1; c.setLineDash([4, 5]); c.beginPath(); c.moveTo(x0, y + r + 4); c.quadraticCurveTo(x0, (y + gy) / 2, x1, gy); c.stroke(); c.setLineDash([])
      const u = (t * 0.5 + (j + 2) * 0.2) % 1, px = x0 + (x1 - x0) * u * u, py = y + r + 4 + (gy - y - r - 4) * u
      c.fillStyle = `rgba(245,245,245,${0.8 * Math.sin(u * Math.PI)})`; c.beginPath(); c.arc(px, py, 2.2 + pisah, 0, 6.283); c.fill()
    }
    // L: garis gaya magnet melingkar, berputar mengikuti arus.
    const fluks = 4 - Math.round(pisah)
    for (let j = 1; j <= fluks; j++) {
      c.strokeStyle = `rgba(255,214,10,${0.75 - j * 0.13})`; c.lineWidth = 1.6; c.setLineDash([10, 6]); c.lineDashOffset = -t * 18 * (i === 1 ? -1 : 1)
      c.beginPath(); c.ellipse(x, y, 16 + 16 * pisah + j * 11, 13 + 8 * pisah + j * 9, 0, 0, 6.283); c.stroke(); c.setLineDash([])
    }
    for (const sx of sub) { c.fillStyle = '#c7c8cf'; c.beginPath(); c.arc(sx, y, r, 0, 6.283); c.fill(); c.fillStyle = '#6b6c74'; c.beginPath(); c.arc(sx, y, 3.4, 0, 6.283); c.fill() }
    tulisK(c, ['a', 'b', 'c'][i], x, y - 50 - 4 * pisah, 15, PUTIH, 'center', 700)
  }
  // Jarak antarfasa.
  c.strokeStyle = ABU; c.lineWidth = 1.2
  for (const [a, b] of [[xs[0], xs[1]], [xs[1], xs[2]]]) { c.beginPath(); c.moveTo(a, 178); c.lineTo(b, 178); c.moveTo(a, 172); c.lineTo(a, 184); c.moveTo(b, 172); c.lineTo(b, 184); c.stroke(); tulisK(c, '6 m', (a + b) / 2, 172, 13, ABU) }
  c.fillStyle = '#0a0a0a'; c.fillRect(176, 188, 238, 24); tulisK(c, 'GMD = ∛(6 · 6 · 12) = 7,56 m', 295, 205, 13.5, PUTIH)
  tulisK(c, 'magnet → L', 580, 24, 13, KUNING, 'right'); tulisK(c, 'medan listrik ke tanah → C', 48, 240, 13, ABU, 'left')
})
</script>
