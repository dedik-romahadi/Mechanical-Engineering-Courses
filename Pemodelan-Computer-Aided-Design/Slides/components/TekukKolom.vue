<!-- TekukKolom.vue — tekuk Euler (Modul 9, Persamaan 5): kolom sendi–sendi 20 × 10 × 500 mm baja, Pcr = 13,8 kN. -->
<template>
  <div class="dua">
    <div>
      <canvas ref="el" class="kv" style="width:590px;height:290px"></canvas>
      <Geser v-model="P" label="beban tekan" :min="2" :max="20" :step="0.5" :tampil="fx(P, 1) + ' kN'" />
    </div>
    <div class="sisi">
      <Angka label="beban kritis <i class='m'>P<sub>cr</sub></i>" nilai="13,8" satuan="kN" ket="lewat dari sini, kolom menekuk" />
      <Angka label="tegangan saat ini" :nilai="fx(P * 5, 0)" satuan="MPa" ket="baja kuat sampai 250 MPa" />
      <div class="vonis" :class="P <= Pcr ? 'ok' : 'gagal'">{{ P <= Pcr ? 'Masih lurus' : 'Menekuk tiba-tiba!' }}</div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useKanvas, panah, jepit, fx, tulis, rgb, BAJA, ABU } from '../lib/kanvas'
const Pcr = 13.8174, P = ref(8)
let q = 0
const el = useKanvas(590, 290, (ctx, t, dt) => {
  const tuju = P.value > Pcr ? 42 + Math.min(58, (P.value - Pcr) * 11) : 0
  q += (tuju - q) * Math.min(1, dt * 7)
  const x = 205, atas = 62 + q * 0.16, bawah = 262, n = 40, e = q + (q > 5 ? 2 * Math.sin(t * 5) : 0)
  const pt = (i) => [x + e * Math.sin((Math.PI * i) / n), atas + ((bawah - atas) * i) / n]
  for (let i = 0; i < n; i++) {
    const a = pt(i), b = pt(i + 1), k = 1.05 - 0.2 * Math.sin((Math.PI * i) / n) * (q / 100)
    ctx.fillStyle = rgb(BAJA, k); ctx.beginPath(); ctx.moveTo(a[0] - 9, a[1]); ctx.lineTo(a[0] + 9, a[1]); ctx.lineTo(b[0] + 9, b[1] + 0.6); ctx.lineTo(b[0] - 9, b[1] + 0.6); ctx.fill()
    ctx.fillStyle = rgb(BAJA, k * 0.6); ctx.beginPath(); ctx.moveTo(a[0] + 9, a[1]); ctx.lineTo(a[0] + 19, a[1] - 6); ctx.lineTo(b[0] + 19, b[1] - 5.4); ctx.lineTo(b[0] + 9, b[1] + 0.6); ctx.fill()
  }
  ctx.fillStyle = '#5c5c64'; ctx.fillRect(x - 70, bawah, 150, 14); ctx.fillRect(x - 46, atas - 12, 102, 11)
  panah(ctx, x + 5, 4, x + 5, atas - 15, 7 + P.value * 0.25)
  // Perbandingan: penggaris plastik yang ditekan dua jari.
  const c = 440, w = (0.5 - 0.5 * Math.cos(t * 1.5)) ** 2 * 52, pg = (i) => [c + w * Math.sin((Math.PI * i) / 30), 78 + w * 0.2 + ((176 - w * 0.2) * i) / 30]
  ctx.lineWidth = 13; ctx.strokeStyle = '#ffd60a'; ctx.beginPath(); for (let i = 0; i <= 30; i++) i ? ctx.lineTo(...pg(i)) : ctx.moveTo(...pg(i)); ctx.stroke()
  ctx.strokeStyle = '#0a0a0a'; ctx.lineWidth = 1.2; for (let i = 1; i < 30; i++) { const [u, v] = pg(i); ctx.beginPath(); ctx.moveTo(u - 6, v); ctx.lineTo(u - (i % 5 ? 2 : -2), v); ctx.stroke() }
  ctx.fillStyle = '#e9c3a0'; ctx.beginPath(); ctx.roundRect(c - 13, 34 + w * 0.2, 26, 42, 13); ctx.fill(); ctx.beginPath(); ctx.roundRect(c - 13, 256, 26, 34, 13); ctx.fill()
  tulis(ctx, 'seperti penggaris ditekan', c, 22, { besar: 15, warna: ABU, tebal: 500 })
})
</script>
