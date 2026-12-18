<!-- RugiTegangan.vue — Modul 8, Persamaan 1: PLTU 300 MW, cos φ 0,9, 120 km, R = 9,6 Ω per fasa.
     Arus dan rugi dihitung langsung dari rumus; angkanya sama dengan contoh di modul. -->
<template>
  <div class="dua">
    <div>
      <canvas ref="el" class="kv" style="width:590px;height:268px"></canvas>
      <div class="pil tengah"><button v-for="(v, i) in V" :key="v" :class="{ on: i === k }" @click="k = i">{{ v }} kV</button></div>
    </div>
    <div class="sisi">
      <Angka label="arus tiap fasa <i class='m'>I</i>" :nilai="fx(I(k), 0)" satuan="A" />
      <Angka label="rugi <i class='m'>P<sub>rugi</sub></i>" :nilai="fx(rugi(k), 1)" satuan="MW" :ket="'= ' + fx((rugi(k) / 300) * 100, 1) + ' % dari daya kirim'" :status="k >= 2 ? 'ok' : k === 0 ? 'gagal' : ''" />
      <div class="vonis" :class="k >= 2 ? 'ok' : k === 0 ? 'gagal' : ''">{{ k === 0 ? 'Hampir ¾ daya hilang di jalan' : k === 1 ? 'Masih boros untuk 300 MW' : 'Rugi kecil, layak dikirim' }}</div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useKanvas, fx, halus, KUNING, ABU, MERAH, PUTIH } from '../lib/kanvas'
import { menara, kawat, titikKawat, denyut, rumah, tulisK, panel } from '../lib/listrik'
const V = [70, 150, 275, 500], P = 300e6, PF = 0.9, R = 9.6
const I = (i) => P / (Math.sqrt(3) * V[i] * 1e3 * PF)
const rugi = (i) => (3 * I(i) ** 2 * R) / 1e6
const k = ref(1)
let tampil = rugi(1), arus = I(1)

const el = useKanvas(590, 268, (c, t, dt) => {
  tampil += (rugi(k.value) - tampil) * Math.min(1, dt * 5); arus += (I(k.value) - arus) * Math.min(1, dt * 5)
  const panas = Math.min(1, tampil / 120), gy = 132
  // Pembangkit di kiri, kota di kanan.
  c.fillStyle = '#3a3a3e'; c.fillRect(14, gy - 46, 54, 46); c.fillRect(24, gy - 78, 12, 32); c.fillRect(44, gy - 70, 12, 24)
  for (let i = 0; i < 3; i++) { const u = (t * 0.4 + i / 3) % 1; c.fillStyle = `rgba(209,209,214,${0.35 * (1 - u)})`; c.beginPath(); c.arc(30 + u * 14, gy - 84 - u * 30, 6 + u * 10, 0, 6.283); c.fill() }
  tulisK(c, '300 MW', 41, gy + 14, 13, ABU, 'center', 700)
  const a = menara(c, 120, gy, 0.3), b = menara(c, 470, gy, 0.3)
  for (let i = 0; i < 3; i++) {
    const p = a[3 + i], q = b[i], sag = 16
    kawat(c, p, q, sag, { warna: `rgba(${255},${Math.round(214 - 150 * panas)},${Math.round(222 - 200 * panas)},${0.55 + 0.4 * panas})`, tebal: 1.4 + 3 * panas })
    if (panas > 0.05) { c.save(); c.shadowColor = MERAH; c.shadowBlur = 16 * panas; kawat(c, p, q, sag, { warna: `rgba(255,92,92,${0.5 * panas})`, tebal: 2 }); c.restore() }
    const n = Math.round(2 + arus / 300)
    for (let j = 0; j < n; j++) denyut(c, titikKawat(p, q, sag, (t * 0.25 + j / n + i * 0.11) % 1), 1, 2.6)
  }
  for (const [i, x] of [528, 556, 582].entries()) rumah(c, x, gy, 22, 0.25 + 0.75 * (1 - tampil / 300))
  // Gelombang panas yang naik dari kawat.
  for (let j = 0; j < Math.round(panas * 9); j++) { const u = (t * 0.6 + j * 0.37) % 1, x = 170 + ((j * 97) % 260); c.fillStyle = `rgba(255,92,92,${0.5 * (1 - u)})`; c.beginPath(); c.arc(x, 66 - u * 40, 2.2, 0, 6.283); c.fill() }
  // Grafik batang rugi untuk empat tegangan.
  panel(c, 20, 152, 550, 116)
  const x0 = 140, y0 = 244, tinggi = 76
  c.strokeStyle = '#3a3a3e'; c.lineWidth = 1; c.beginPath(); c.moveTo(60, y0); c.lineTo(540, y0); c.stroke()
  tulisK(c, 'rugi daya', 34, 172, 13, ABU, 'left', 700)
  V.forEach((v, i) => {
    const x = x0 + i * 112, h = Math.max(2, (rugi(i) / 217.7) * tinggi), on = i === k.value
    c.fillStyle = on ? KUNING : '#3a3a3e'; c.beginPath(); c.roundRect(x - 22, y0 - h * halus(Math.min(1, t * 1.5)), 44, h * halus(Math.min(1, t * 1.5)), [6, 6, 0, 0]); c.fill()
    tulisK(c, `${fx(rugi(i), 1)} MW`, x + 28, y0 - Math.max(h, 8) + 12, 13, on ? KUNING : ABU, 'left', on ? 800 : 600)
    tulisK(c, `${v} kV`, x, y0 + 17, 13, on ? KUNING : PUTIH, 'center', 700)
  })
})
</script>
