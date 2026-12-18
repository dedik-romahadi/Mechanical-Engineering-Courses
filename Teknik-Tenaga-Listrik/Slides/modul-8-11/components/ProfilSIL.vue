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
import { tulisK, simbol, denyut } from '../lib/listrik'
const BL = 0.4271, k = ref(0.5)
const rasio = (q) => 1 / Math.sqrt(Math.cos(BL) ** 2 + q * q * Math.sin(BL) ** 2)
const st = computed(() => (Math.abs(k.value - 1) < 0.051 ? 'ok' : k.value < 1 ? 'awas' : 'gagal'))
let kk = 0.5

const el = useKanvas(590, 290, (c, t, dt) => {
  kk += (k.value - kk) * Math.min(1, dt * 6)
  const x0 = 70, x1 = 530, y0 = 46, y1 = 226, Y = (v) => y1 - ((y1 - y0) * (v - 0.75)) / 0.4
  // Pita ±5 % sebagai batas wajar.
  c.fillStyle = 'rgba(34,197,94,.09)'; c.fillRect(x0, Y(1.05), x1 - x0, Y(0.95) - Y(1.05))
  c.strokeStyle = '#6b6c74'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x0, y1); c.lineTo(x1, y1); c.stroke()
  c.setLineDash([5, 5]); c.strokeStyle = ABU; c.lineWidth = 1; c.beginPath(); c.moveTo(x0, Y(1)); c.lineTo(x1, Y(1)); c.stroke(); c.setLineDash([])
  for (const v of [0.8, 1, 1.1]) tulisK(c, fx(v, 1), x0 - 8, Y(v) + 4, 12, ABU, 'right')
  const VR = rasio(kk), V = (u) => VR * Math.sqrt(Math.cos(BL * (1 - u)) ** 2 + kk * kk * Math.sin(BL * (1 - u)) ** 2)
  const warna = Math.abs(kk - 1) < 0.051 ? HIJAU : kk < 1 ? KUNING : '#ff5c5c'
  c.strokeStyle = warna; c.lineWidth = 3.2; c.beginPath(); for (let i = 0; i <= 60; i++) { const u = i / 60, x = x0 + (x1 - x0) * u; i ? c.lineTo(x, Y(V(u))) : c.moveTo(x, Y(V(u))) } c.stroke()
  for (let j = 0; j < 6; j++) { const u = (t * 0.22 + j / 6) % 1; denyut(c, [x0 + (x1 - x0) * u, Y(V(u))], 1, 3.2, warna) }
  c.fillStyle = warna; c.beginPath(); c.arc(x1, Y(VR), 6, 0, 6.283); c.fill()
  simbol(c, 'V', 'S', x0 + 4, y1 + 22, 16, PUTIH, 'left'); simbol(c, 'V', 'R', x1 - 4, y1 + 22, 16, PUTIH, 'right')
  tulisK(c, 'ujung kirim', x0 + 34, y1 + 21, 12.5, ABU, 'left'); tulisK(c, 'ujung terima', x1 - 34, y1 + 21, 12.5, ABU, 'right'); tulisK(c, '400 km', (x0 + x1) / 2, y1 + 21, 12.5, ABU)
  // Neraca daya reaktif: C membangkitkan, L menyerap.
  const qc = 1, ql = kk * kk, bx = (x0 + x1) / 2, by = 272
  c.fillStyle = '#26262b'; c.beginPath(); c.roundRect(bx - 150, by - 8, 300, 16, 8); c.fill()
  const lebar = 140, wC = lebar * Math.min(1, qc / 2), wL = lebar * Math.min(1, ql / 2)
  c.fillStyle = PUTIH; c.beginPath(); c.roundRect(bx - wC, by - 6, wC, 12, 6); c.fill(); c.fillStyle = KUNING; c.beginPath(); c.roundRect(bx, by - 6, wL, 12, 6); c.fill()
  tulisK(c, 'Q dari C', bx - 160, by + 5, 12.5, PUTIH, 'right'); tulisK(c, 'Q diserap L', bx + 160, by + 5, 12.5, KUNING, 'left')
})
</script>
