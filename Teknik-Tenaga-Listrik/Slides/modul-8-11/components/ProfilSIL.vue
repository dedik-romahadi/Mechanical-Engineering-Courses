<!-- ProfilSIL.vue — Modul 9, Persamaan 9: saluran tanpa rugi 400 km, βℓ = 0,4271 rad, VS tetap.
     |V(x)| = VR·√(cos²βx + k²·sin²βx), beban k·SIL berfaktor daya 1. VR/VS: 1,099 (k = 0), 1,000 (k = 1), 0,813 (k = 2). -->
<template>
  <div class="dua">
    <div>
      <canvas ref="el" class="kv" style="width:590px;height:290px"></canvas>
      <Geser v-model="k" label="beban" :min="0" :max="2" :step="0.05" :tampil="fx(k, 2) + ' × SIL'" />
    </div>
    <div class="sisi">
      <Angka label="tegangan ujung terima <i class='m'>V<sub>R</sub></i> : <i class='m'>V<sub>S</sub></i>" :nilai="fx(rasio(k), 3)" :status="st" />
      <div class="vonis" :class="st">{{ st === 'ok' ? 'Profil rata: beban = SIL' : k < 1 ? 'Tegangan naik: pasang reaktor' : 'Tegangan turun: pasang kapasitor' }}</div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useKanvas, fx, KUNING, ABU, MERAH, HIJAU, PUTIH } from '../lib/kanvas'
import { tulisK, simbol, denyut, menara, kawat, titikKawat, panel, garisNyala, masuk, chipK } from '../lib/listrik'
const BL = 0.4271, k = ref(0.5)
const rasio = (q) => 1 / Math.sqrt(Math.cos(BL) ** 2 + q * q * Math.sin(BL) ** 2)
const st = computed(() => (Math.abs(k.value - 1) < 0.051 ? 'ok' : k.value < 1 ? 'awas' : 'gagal'))
let kk = 0.5

const el = useKanvas(590, 290, (c, t, dt) => {
  kk += (k.value - kk) * Math.min(1, dt * 6)
  // Saluran di atas: menara kirim dan terima, denyut energi.
  menara(c, 40, 74, 0.17); menara(c, 550, 74, 0.17)
  kawat(c, [52, 30], [538, 30], 10, { tebal: 1.8 })
  for (let j = 0; j < 7; j++) denyut(c, titikKawat([52, 30], [538, 30], 10, (t * 0.18 + j / 7) % 1), 1, 2.8)
  tulisK(c, 'ujung kirim', 64, 22, 13, ABU, 'left'); tulisK(c, 'ujung terima, 400 km', 526, 22, 13, ABU, 'right')
  // Grafik profil tegangan.
  panel(c, 22, 84, 546, 166)
  const x0 = 70, x1 = 500, y0 = 96, y1 = 236, Y = (v) => y1 - ((y1 - y0) * (v - 0.78)) / 0.36
  c.fillStyle = 'rgba(34,197,94,.10)'; c.fillRect(x0, Y(1.05), x1 - x0, Y(0.95) - Y(1.05))
  c.setLineDash([6, 5]); c.strokeStyle = PUTIH; c.globalAlpha = 0.6; c.lineWidth = 1.2; c.beginPath(); c.moveTo(x0, Y(1)); c.lineTo(x1, Y(1)); c.stroke(); c.setLineDash([]); c.globalAlpha = 1
  for (const v of [0.8, 0.9, 1, 1.1]) tulisK(c, fx(v, 1), x0 - 10, Y(v) + 5, 13, ABU, 'right')
  const VR = rasio(kk), V = (u) => VR * Math.sqrt(Math.cos(BL * (1 - u)) ** 2 + kk * kk * Math.sin(BL * (1 - u)) ** 2)
  const warna = Math.abs(kk - 1) < 0.051 ? HIJAU : kk < 1 ? KUNING : MERAH
  const titik = []; for (let i = 0; i <= 80; i++) { const u = i / 80; titik.push([x0 + (x1 - x0) * u, Y(V(u))]) }
  // Arsir beda terhadap 1,0: menonjolkan naik atau turun.
  c.fillStyle = warna; c.globalAlpha = 0.16; c.beginPath(); c.moveTo(x0, Y(1)); titik.forEach((p) => c.lineTo(...p)); c.lineTo(x1, Y(1)); c.closePath(); c.fill(); c.globalAlpha = 1
  const ujung = garisNyala(c, titik, warna, 3.4, masuk(t))
  for (let j = 0; j < 6; j++) { const u = (t * 0.22 + j / 6) % 1; if (u < masuk(t)) denyut(c, [x0 + (x1 - x0) * u, Y(V(u))], 1, 3.4, warna) }
  c.fillStyle = warna; c.beginPath(); c.arc(...ujung, 7 + Math.sin(t * 5), 0, 6.283); c.fill()
  // Nilai ujung ditulis di kanan titik ujung, di luar area kurva.
  c.globalAlpha = masuk(t); tulisK(c, fx(VR, 3), x1 + 14, ujung[1] + 5, 15, warna, 'left', 800); c.globalAlpha = 1
  // Neraca daya reaktif: C membangkitkan, L menyerap.
  const bx = 295, by = 272, lebar = 150, wC = lebar * 0.5, wL = lebar * Math.min(1, (kk * kk) / 2)
  c.fillStyle = '#26262b'; c.beginPath(); c.roundRect(bx - lebar - 4, by - 9, 2 * lebar + 8, 18, 9); c.fill()
  c.fillStyle = PUTIH; c.beginPath(); c.roundRect(bx - wC, by - 6, wC, 12, 6); c.fill(); c.fillStyle = KUNING; c.beginPath(); c.roundRect(bx, by - 6, wL, 12, 6); c.fill()
  c.fillStyle = '#0a0a0a'; c.fillRect(bx - 1, by - 10, 2, 20)
  tulisK(c, 'Q dari C', bx - lebar - 12, by + 5, 13.5, PUTIH, 'right', 700); tulisK(c, 'Q diserap L', bx + lebar + 12, by + 5, 13.5, KUNING, 'left', 700)
})
</script>
