<!-- ModelPanjang.vue — Modul 9: model menurut panjang (pendek < 80 km, menengah 80–250 km, panjang > 250 km).
     ACSR 240 pada 150 kV: β = 1,068·10⁻³ rad/km, b = 2,672 µS/km. Kenaikan tegangan tanpa beban = 1/cos βℓ − 1
     (400 km → 9,87 %); arus pengisian I_C = (V_L/√3)·b·ℓ (200 km → 46,3 A). -->
<template>
  <div class="dua">
    <div>
      <canvas ref="el" class="kv" style="width:590px;height:290px"></canvas>
      <Geser v-model="pj" label="panjang saluran" :min="20" :max="500" :step="10" :tampil="pj + ' km'" />
    </div>
    <div class="sisi">
      <div class="vonis">{{ NAMA[jenis] }}</div>
      <Angka label="arus pengisian oleh <i class='m'>C</i>" :nilai="fx(0.2314 * pj, 1)" satuan="A" ket="mengalir walau beban nol" />
      <Angka label="tegangan ujung saat tanpa beban" :nilai="'+' + fx(naik(pj), 1)" satuan="%" ket="efek Ferranti" :status="naik(pj) > 5 ? 'gagal' : ''" />
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useKanvas, fx, halus, KUNING, ABU, MERAH, PUTIH } from '../lib/kanvas'
import { tulisK, simbol, kapasitor, denyut, panel, garisNyala, masuk } from '../lib/listrik'
const NAMA = ['Pendek: cukup R dan L', 'Menengah: model nominal-π', 'Panjang: parameter tersebar']
const pj = ref(200), B = 1.068e-3
const naik = (l) => (1 / Math.cos(B * l) - 1) * 100
const jenis = computed(() => (pj.value < 80 ? 0 : pj.value <= 250 ? 1 : 2))
let m = [0, 1, 0]

function seri(c, x0, x1, y) {
  const w = x1 - x0, a = x0 + w * 0.12, b = a + w * 0.28, d = b + w * 0.06, e = d + w * 0.4
  c.beginPath(); c.moveTo(x0, y); c.lineTo(a, y)
  for (let i = 0; i < 6; i++) c.lineTo(a + ((b - a) * (i + 0.5)) / 6, y + (i % 2 ? 6 : -6))
  c.lineTo(b, y); c.lineTo(d, y)
  const n = 4, rr = (e - d) / n / 2
  for (let i = 0; i < n; i++) c.arc(d + rr + i * 2 * rr, y, rr, Math.PI, 0)
  c.lineTo(x1, y); c.stroke()
}
function pi(c, x0, x1, y, yb, s, a) {
  seri(c, x0, x1, y)
  if (a > 0.02) { c.save(); c.globalAlpha = a; for (const x of [x0, x1]) { c.beginPath(); c.moveTo(x, y); c.lineTo(x, (y + yb) / 2 - 10 * s); c.moveTo(x, (y + yb) / 2 + 10 * s); c.lineTo(x, yb); c.stroke(); kapasitor(c, x, (y + yb) / 2, s, c.strokeStyle) } c.restore() }
}

const el = useKanvas(590, 290, (c, t, dt) => {
  m = m.map((v, i) => v + ((i === jenis.value ? 1 : 0) - v) * Math.min(1, dt * 6))
  const x0 = 70, x1 = 520, y = 54, yb = 132
  c.strokeStyle = PUTIH; c.lineWidth = 2.2; c.lineCap = 'round'; c.lineJoin = 'round'
  c.beginPath(); c.moveTo(x0 - 20, yb); c.lineTo(x1 + 20, yb); c.stroke()
  if (m[0] > 0.02) { c.save(); c.globalAlpha = m[0]; seri(c, x0, x1, y); c.restore() }
  if (m[1] > 0.02) { c.save(); c.globalAlpha = m[1]; pi(c, x0 + 40, x1 - 40, y, yb, 1, 1); c.beginPath(); c.moveTo(x0, y); c.lineTo(x0 + 40, y); c.moveTo(x1 - 40, y); c.lineTo(x1, y); c.stroke(); c.restore() }
  if (m[2] > 0.02) { c.save(); c.globalAlpha = m[2]; const n = 4, w = (x1 - x0) / n; for (let i = 0; i < n; i++) pi(c, x0 + i * w, x0 + (i + 1) * w, y, yb, 0.7, 1); c.restore() }
  // Energi mengalir di jalur seri; arus pengisian naik-turun di kapasitor shunt.
  for (let j = 0; j < 8; j++) denyut(c, [x0 + ((t * 0.22 + j / 8) % 1) * (x1 - x0), y], 1, 3)
  const shunt = jenis.value === 1 ? [x0 + 40, x1 - 40] : jenis.value === 2 ? [0, 1, 2, 3, 4].map((i) => x0 + (i * (x1 - x0)) / 4) : []
  for (const x of shunt) denyut(c, [x, y + 8 + (yb - y - 16) * (0.5 + 0.5 * Math.sin(t * 4 + x * 0.05))], 1, 2.8, PUTIH)
  c.fillStyle = KUNING; for (const [x, yy] of [[x0, y], [x1, y], [x0 - 20, yb], [x1 + 20, yb]]) { c.beginPath(); c.arc(x, yy, 4, 0, 6.283); c.fill() }
  simbol(c, 'V', 'S', x0 - 30, (y + yb) / 2 + 5, 17, KUNING); simbol(c, 'V', 'R', x1 + 32, (y + yb) / 2 + 5, 17, KUNING)
  // Grafik kenaikan tegangan tanpa beban terhadap panjang.
  panel(c, 20, 156, 550, 132)
  const gx0 = 70, gx1 = 520, gy0 = 168, gy1 = 262, X = (l) => gx0 + ((gx1 - gx0) * l) / 500, Y = (v) => gy1 - ((gy1 - gy0) * v) / 16
  c.fillStyle = 'rgba(255,214,10,.07)'; c.fillRect(X(80), gy0, X(250) - X(80), gy1 - gy0)
  c.strokeStyle = '#3a3a3e'; c.lineWidth = 1; for (const l of [80, 250]) { c.beginPath(); c.moveTo(X(l), gy0); c.lineTo(X(l), gy1); c.stroke() }
  c.strokeStyle = '#6b6c74'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(gx0, gy0); c.lineTo(gx0, gy1); c.lineTo(gx1, gy1); c.stroke()
  const titik = []; for (let l = 0; l <= 500; l += 5) titik.push([X(l), Y(naik(l))])
  garisNyala(c, titik, KUNING, 3, masuk(t))
  tulisK(c, 'kenaikan tegangan ujung tanpa beban', gx0 + 8, gy0 + 6, 13, ABU, 'left')
  const px = X(pj.value), py = Y(naik(pj.value)); c.fillStyle = KUNING; c.beginPath(); c.arc(px, py, 6 + Math.sin(t * 5), 0, 6.283); c.fill()
  tulisK(c, 'pendek', X(40), gy1 + 20, 13, jenis.value === 0 ? KUNING : ABU); tulisK(c, 'menengah', X(165), gy1 + 20, 13, jenis.value === 1 ? KUNING : ABU); tulisK(c, 'panjang', X(375), gy1 + 20, 13, jenis.value === 2 ? KUNING : ABU)
  tulisK(c, '+16 %', gx0 - 6, gy0 + 4, 12, ABU, 'right'); tulisK(c, '0', gx0 - 6, gy1 + 4, 12, ABU, 'right')
})
</script>
