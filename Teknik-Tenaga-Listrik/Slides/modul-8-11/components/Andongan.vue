<!-- Andongan.vue — Modul 8, Persamaan 4: w = 9 N/m, gawang 350 m, H = 30 m.
     Tarikan turun dari 25 kN (30 °C) ke 21 kN (75 °C) karena kawat memuai; angka sama dengan contoh modul. -->
<template>
  <div class="dua">
    <div>
      <canvas ref="el" class="kv" style="width:590px;height:290px"></canvas>
      <Geser v-model="suhu" label="suhu kawat" :min="30" :max="75" :step="1" :tampil="suhu + ' °C'" />
    </div>
    <div class="sisi">
      <Angka label="gaya tarik <i class='m'>T</i>" :nilai="fx(T / 1000, 1)" satuan="kN" ket="kawat memuai, tarikan mengendur" />
      <Angka label="andongan <i class='m'>S</i>" :nilai="fx(S, 2)" satuan="m" />
      <Angka label="jarak bebas ke tanah" :nilai="fx(30 - S, 1)" satuan="m" ket="syarat SUTT 150 kV: 8–9 m" status="ok" />
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useKanvas, fx, KUNING, ABU, MERAH, HIJAU, PUTIH } from '../lib/kanvas'
import { menara, kawat, titikKawat, tulisK, simbol } from '../lib/listrik'
const suhu = ref(30)
const T = computed(() => 25000 - ((suhu.value - 30) / 45) * 4000)
const S = computed(() => (9 * 350 ** 2) / (8 * T.value))
let s = 5.5

const el = useKanvas(590, 290, (c, t, dt) => {
  s += (S.value - s) * Math.min(1, dt * 6)
  const gy = 262, m = 6.6, xa = 96, xb = 494, panas = (suhu.value - 30) / 45
  // Tanah, jalan, dan truk di bawah kawat.
  c.fillStyle = '#1f1f22'; c.fillRect(0, gy, 590, 28); c.fillStyle = '#3a3a3e'; c.fillRect(0, gy, 590, 3)
  c.setLineDash([14, 10]); c.strokeStyle = 'rgba(255,214,10,.5)'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, gy + 16); c.lineTo(590, gy + 16); c.stroke(); c.setLineDash([])
  const tx = 210 + ((t * 40) % 260)
  c.fillStyle = '#6b6c74'; c.fillRect(tx, gy - 26, 46, 22); c.fillStyle = '#9a9ba3'; c.fillRect(tx + 46, gy - 18, 16, 14)
  c.fillStyle = '#0a0a0a'; for (const x of [tx + 10, tx + 50]) { c.beginPath(); c.arc(x, gy - 3, 5, 0, 6.283); c.fill() }
  // Batas jarak bebas minimum 9 m.
  const yMin = gy - 9 * m
  c.setLineDash([5, 5]); c.strokeStyle = HIJAU; c.lineWidth = 1.4; c.beginPath(); c.moveTo(150, yMin); c.lineTo(440, yMin); c.stroke(); c.setLineDash([])
  tulisK(c, 'batas aman 9 m', 295, yMin - 7, 12.5, HIJAU)
  const a = menara(c, xa, gy, 0.62), b = menara(c, xb, gy, 0.62)
  const p = [xa + 36, gy - 30 * m], q = [xb - 36, gy - 30 * m]
  // Bayangan andongan saat dingin sebagai pembanding.
  kawat(c, p, q, (137812.5 / 25000) * m, { warna: 'rgba(161,161,166,.45)', tebal: 1.2 })
  kawat(c, p, q, s * m, { warna: `rgb(255,${Math.round(214 - 90 * panas)},${Math.round(10 + 0 * panas)})`, tebal: 2.6 })
  c.fillStyle = PUTIH; for (const r of [p, q]) { c.beginPath(); c.arc(...r, 3.5, 0, 6.283); c.fill() }
  // Ukuran andongan S di tengah gawang.
  const mx = (p[0] + q[0]) / 2, yb = titikKawat(p, q, s * m, 0.5)[1]
  c.setLineDash([3, 4]); c.strokeStyle = ABU; c.lineWidth = 1; c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(q[0], q[1]); c.stroke(); c.setLineDash([])
  c.strokeStyle = KUNING; c.lineWidth = 2; c.beginPath(); c.moveTo(mx, p[1]); c.lineTo(mx, yb); c.stroke()
  simbol(c, 'S', '', mx + 14, (p[1] + yb) / 2 + 6, 18, KUNING, 'left')
  // Gawang L di atas.
  c.strokeStyle = ABU; c.lineWidth = 1.2; c.beginPath(); c.moveTo(p[0], 30); c.lineTo(q[0], 30); c.moveTo(p[0], 24); c.lineTo(p[0], 36); c.moveTo(q[0], 24); c.lineTo(q[0], 36); c.stroke()
  c.fillStyle = '#0a0a0a'; c.fillRect(mx - 52, 20, 104, 20); simbol(c, 'L', '', mx - 30, 36, 16, PUTIH, 'left'); tulisK(c, '= 350 m', mx - 18, 35, 13, PUTIH, 'left')
  // Matahari makin terik.
  c.save(); c.shadowColor = KUNING; c.shadowBlur = 10 + 30 * panas; c.fillStyle = `rgba(255,214,10,${0.35 + 0.6 * panas})`; c.beginPath(); c.arc(548, 46, 13 + 5 * panas, 0, 6.283); c.fill(); c.restore()
})
</script>
