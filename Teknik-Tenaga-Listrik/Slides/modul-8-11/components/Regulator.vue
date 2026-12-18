<!-- Regulator.vue — Modul 10, Persamaan 5: tiap tingkat 0,625 %, n = −16…+16. Penyulang 12 km:
     rel 19,4 kV, ujung 18,9 kV sebelum diatur (contoh modul: 8 tingkat → ujung ≈ 19,8 kV, rel ≈ 20,4 kV). Batas 19–21 kV. -->
<template>
  <div class="dua">
    <div>
      <canvas ref="el" class="kv" style="width:590px;height:290px"></canvas>
      <Geser v-model="n" label="tingkat <i class='m'>n</i>" :min="-16" :max="16" :step="1" :tampil="(n > 0 ? '+' : '') + n" />
    </div>
    <div class="sisi">
      <Angka label="tegangan rel" :nilai="fx(19.4 * f, 2)" satuan="kV" :status="19.4 * f > 21 ? 'gagal' : ''" />
      <Angka label="tegangan ujung" :nilai="fx(18.9 * f, 2)" satuan="kV" :status="18.9 * f < 19 ? 'gagal' : 'ok'" />
      <div class="vonis" :class="aman ? 'ok' : 'gagal'">{{ aman ? 'Seluruh penyulang dalam 19–21 kV' : 19.4 * f > 21 ? 'Rel terlalu tinggi' : 'Ujung masih terlalu rendah' }}</div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useKanvas, fx, KUNING, ABU, HIJAU, MERAH, PUTIH } from '../lib/kanvas'
import { tulisK, simbol, denyut, panel, garisNyala, masuk, chipK } from '../lib/listrik'
const n = ref(0)
const f = computed(() => 1 + 0.00625 * n.value)
const aman = computed(() => 18.9 * f.value >= 19 && 19.4 * f.value <= 21)
let ff = 1

const el = useKanvas(590, 290, (c, t, dt) => {
  ff += (f.value - ff) * Math.min(1, dt * 6)
  const x0 = 150, x1 = 560, y0 = 58, y1 = 250, Y = (v) => y1 - ((y1 - y0) * (v - 17)) / 5
  const V = (u, g) => (19.4 - 0.5 * (2 * u - u * u)) * g
  panel(c, 104, 22, 476, 240)
  c.fillStyle = 'rgba(34,197,94,.1)'; c.fillRect(x0, Y(21), x1 - x0, Y(19) - Y(21))
  c.setLineDash([5, 5]); c.strokeStyle = HIJAU; c.lineWidth = 1.2; for (const v of [19, 21]) { c.beginPath(); c.moveTo(x0, Y(v)); c.lineTo(x1, Y(v)); c.stroke() } c.setLineDash([])
  c.strokeStyle = '#6b6c74'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x0, y1); c.lineTo(x1, y1); c.stroke()
  for (const v of [17, 18, 19, 20, 21, 22]) tulisK(c, v + ' kV', x0 - 10, Y(v) + 5, 13, ABU, 'right')
  // Legenda batas aman di baris atas panel, di luar area kurva.
  c.fillStyle = 'rgba(34,197,94,.35)'; c.fillRect(x1 - 156, 32, 18, 12)
  tulisK(c, 'batas aman 19–21 kV', x1 - 132, 43, 13, HIJAU, 'left', 700)
  // Profil sebelum (abu) dan sesudah diatur (kuning); bentuknya sama, hanya bergeser.
  c.setLineDash([5, 5]); c.strokeStyle = ABU; c.lineWidth = 1.6; c.beginPath(); for (let i = 0; i <= 40; i++) { const u = i / 40; i ? c.lineTo(x0 + (x1 - x0) * u, Y(V(u, 1))) : c.moveTo(x0, Y(V(0, 1))) } c.stroke(); c.setLineDash([])
  const ok = aman.value, w = ok ? KUNING : MERAH
  const titik = []; for (let i = 0; i <= 60; i++) { const u = i / 60; titik.push([x0 + (x1 - x0) * u, Y(V(u, ff))]) }
  const ujung = garisNyala(c, titik, w, 3.4, masuk(t))
  c.fillStyle = w; c.beginPath(); c.arc(...titik[0], 6, 0, 6.283); c.fill(); c.beginPath(); c.arc(...ujung, 6, 0, 6.283); c.fill()
  // Panah geser: seluruh profil naik atau turun bersama.
  if (Math.abs(ff - 1) > 0.004) { const xm = x0 + (x1 - x0) * 0.5, ya = Y(V(0.5, 1)), yb = Y(V(0.5, ff)); c.strokeStyle = PUTIH; c.fillStyle = PUTIH; c.lineWidth = 2; c.beginPath(); c.moveTo(xm, ya); c.lineTo(xm, yb + (yb < ya ? 8 : -8)); c.stroke(); c.beginPath(); c.moveTo(xm, yb); c.lineTo(xm - 6, yb + (yb < ya ? 10 : -10)); c.lineTo(xm + 6, yb + (yb < ya ? 10 : -10)); c.closePath(); c.fill() }
  for (let j = 0; j < 6; j++) { const u = (t * 0.2 + j / 6) % 1; if (u < masuk(t)) denyut(c, [x0 + (x1 - x0) * u, Y(V(u, ff))], 1, 3.4, w) }
  // Regulator: lingkaran tap di pangkal.
  const rx = 46, ry = 140
  c.fillStyle = '#3a3a3e'; c.beginPath(); c.roundRect(rx - 30, ry - 34, 60, 68, 10); c.fill()
  c.strokeStyle = '#6b6c74'; c.lineWidth = 1.2; c.beginPath(); c.arc(rx, ry, 20, 0, 6.283); c.stroke()
  const s = -Math.PI / 2 + (n.value / 16) * 2.4; c.strokeStyle = KUNING; c.lineWidth = 3; c.beginPath(); c.moveTo(rx, ry); c.lineTo(rx + 17 * Math.cos(s), ry + 17 * Math.sin(s)); c.stroke()
  tulisK(c, 'regulator', rx, ry + 52, 13, ABU)
  chipK(c, rx, ry - 50, (n.value > 0 ? '+' : '') + n.value, 1, { besar: 14 })
  tulisK(c, 'rel', x0 + 6, y1 + 34, 13, ABU, 'left'); tulisK(c, 'ujung, 12 km', x1, y1 + 34, 13, ABU, 'right')
  tulisK(c, 'rugi tidak berubah', (x0 + x1) / 2, y1 + 34, 13.5, PUTIH, 'center', 700)
})
</script>
