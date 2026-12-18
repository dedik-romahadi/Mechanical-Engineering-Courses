<!-- Keandalan.vue — Modul 11, Persamaan 3: gangguan di seksi 2 dari 4 seksi (6 rumah tiap seksi).
     Radial: hilir padam sampai perbaikan; loop: titik NO menutup, hanya seksi rusak yang padam lama.
     Ilustrasi alur trip → isolasi → pemulihan; semua pelanggan sempat padam, jadi SAIFI sama. -->
<template>
  <div class="dua">
    <div>
      <canvas ref="el" class="kv" style="width:590px;height:290px"></canvas>
      <div class="pil tengah"><button v-for="(p, i) in ['Radial', 'Loop dengan titik NO']" :key="p" :class="{ on: i === k }" @click="k = i">{{ p }}</button></div>
    </div>
    <div class="sisi">
      <Angka label="rumah sempat padam" nilai="24" satuan="rumah" ket="sama: SAIFI tidak berubah" />
      <Angka label="padam sampai perbaikan" :nilai="k ? '6' : '18'" satuan="rumah" :status="k ? 'ok' : 'gagal'" :ket="k ? 'SAIDI turun' : 'seksi 2, 3, dan 4'" />
    </div>
  </div>
</template>

<script setup>
import { ref, watch } from 'vue'
import { useKanvas, halus, KUNING, ABU, MERAH, HIJAU, PUTIH } from '../lib/kanvas'
import { tulisK, chipK, rumah, denyut } from '../lib/listrik'
const k = ref(0)
let mulai = 0, sekarang = 0
watch(k, () => { mulai = sekarang })
const SIKLUS = 9

const el = useKanvas(590, 290, (c, t) => {
  sekarang = t
  const u = (t - mulai) % SIKLUS, x0 = 70, x1 = 520, y = 104, w = (x1 - x0) / 4, loop = k.value === 1
  const tahap = u < 1.6 ? 0 : u < 3.4 ? 1 : u < 5.2 ? 2 : 3
  // Status tiap seksi: menyala atau padam.
  const nyala2 = (s) => (tahap === 0 ? 1 : tahap === 1 ? 0 : s === 0 ? 1 : tahap === 3 && loop && s > 1 ? 1 : 0)
  // Sumber utama dan cadangan.
  c.fillStyle = '#3a3a3e'; c.beginPath(); c.roundRect(14, y - 24, 44, 48, 8); c.fill(); tulisK(c, 'GI', 36, y + 5, 13, PUTIH, 'center', 700)
  const pmt = tahap === 1 ? 1 : 0
  c.fillStyle = pmt ? MERAH : HIJAU; c.fillRect(58, y - 6, 12, 12); tulisK(c, 'PMT', 64, y - 14, 11.5, ABU)
  for (let s = 0; s < 4; s++) {
    const a = x0 + s * w, b = a + w, on = nyala2(s)
    c.strokeStyle = on ? KUNING : '#3a3a3e'; c.lineWidth = 3; c.beginPath(); c.moveTo(a + 6, y); c.lineTo(b - 6, y); c.stroke()
    if (on) for (let j = 0; j < 2; j++) denyut(c, [a + 6 + ((t * 0.5 + j / 2) % 1) * (w - 12), y], 1, 2.6)
    for (let r = 0; r < 6; r++) rumah(c, a + 24 + (r % 3) * ((w - 48) / 2), y + 52 + Math.floor(r / 3) * 34, 22, on)
    tulisK(c, 'seksi ' + (s + 1), (a + b) / 2, y + 108, 13, s === 1 && tahap > 0 ? MERAH : ABU)
    // Saklar seksi (LBS) di antara seksi.
    if (s > 0) { const buka = tahap >= 2 && (s === 1 || s === 2); c.strokeStyle = buka ? MERAH : PUTIH; c.lineWidth = 2.4; c.beginPath(); c.moveTo(a - 6, y); c.lineTo(a + 6, buka ? y - 10 : y); c.stroke() }
  }
  // Gangguan di seksi 2: kilat.
  if (tahap >= 1) { const gx = x0 + w * 1.5, a2 = tahap === 1 ? 0.6 + 0.4 * Math.sin(u * 30) : 0.7; c.save(); c.globalAlpha = a2; c.fillStyle = MERAH; c.beginPath(); c.moveTo(gx + 6, y - 44); c.lineTo(gx - 6, y - 18); c.lineTo(gx + 2, y - 18); c.lineTo(gx - 6, y - 2); c.lineTo(gx + 10, y - 26); c.lineTo(gx + 2, y - 26); c.closePath(); c.fill(); c.restore() }
  // Jalur cadangan untuk loop: dari penyulang lain lewat titik NO.
  if (loop) {
    const tutup = tahap === 3
    c.strokeStyle = tutup ? KUNING : '#3a3a3e'; c.lineWidth = 3; c.beginPath(); c.moveTo(x1, y); c.lineTo(x1 + 30, y); c.lineTo(x1 + 30, 30); c.lineTo(x0 - 30 + 20, 30); c.lineTo(x0 - 10, 30); c.stroke()
    c.fillStyle = '#3a3a3e'; c.beginPath(); c.roundRect(14, 14, 44, 32, 8); c.fill(); tulisK(c, 'GI lain', 36, 35, 11.5, PUTIH, 'center', 700)
    c.fillStyle = tutup ? HIJAU : '#0a0a0a'; c.strokeStyle = tutup ? HIJAU : PUTIH; c.lineWidth = 2; c.beginPath(); c.rect(x1 + 24, 52, 12, 12); c.fill(); c.stroke()
    tulisK(c, 'NO', x1 + 44, 63, 12.5, tutup ? HIJAU : PUTIH, 'left', 700)
  }
  // Penanda tahap: tiga titik di atas label.
  for (let i = 1; i <= 3; i++) { c.fillStyle = i <= tahap ? KUNING : '#3a3a3e'; c.beginPath(); c.arc(265 + (i - 1) * 30, 238, 6, 0, 6.283); c.fill() }
  const label = ['Normal', '1 · Gangguan: PMT trip, semua padam', '2 · Seksi 2 dipisah, PMT masuk lagi', loop ? '3 · Pemulihan dari dua arah' : '3 · Pemulihan hanya dari hulu']
  chipK(c, 295, 264, label[tahap], 1, { isi: tahap === 0 ? '#3a3a3e' : tahap === 3 ? KUNING : '#3a3a3e', warna: tahap === 3 ? '#0a0a0a' : PUTIH, besar: 14 })
})
</script>
