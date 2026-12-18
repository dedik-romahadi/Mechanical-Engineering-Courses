<!-- Korona.vue — Modul 8, Persamaan 5: r = 1,05 cm, D = 500 cm, m = 0,87, δ = 1.
     Vc tunggal 118,8 kV; berkas 2 (s = 40 cm) 672,8 kV. Dibandingkan dengan tegangan fasa, bukan tegangan saluran. -->
<template>
  <div class="dua">
    <div>
      <canvas ref="el" class="kv" style="width:590px;height:290px"></canvas>
      <div class="pil tengah"><button v-for="(p, i) in PIL" :key="p" :class="{ on: i === k }" @click="k = i">{{ p }}</button></div>
    </div>
    <div class="sisi">
      <Angka label="tegangan fasa <i class='m'>V<sub>L</sub></i> / √3" :nilai="fx(D[k].vf, 1)" satuan="kV" />
      <Angka label="tegangan kritis <i class='m'>V<sub>c</sub></i>" :nilai="fx(D[k].vc, 1)" satuan="kV" />
      <div class="vonis" :class="D[k].kor ? 'gagal' : 'ok'">{{ D[k].kor ? 'Berkorona: rugi 13,2 kW tiap km tiap fasa' : 'Aman, tanpa korona' }}</div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useKanvas, fx, KUNING, ABU, MERAH, HIJAU, PUTIH } from '../lib/kanvas'
import { tulisK, simbol } from '../lib/listrik'
const PIL = ['150 kV, tunggal', '275 kV, tunggal', '275 kV, berkas 2']
const D = [{ vf: 86.6, vc: 118.8, kor: false, n: 1 }, { vf: 158.8, vc: 118.8, kor: true, n: 1 }, { vf: 158.8, vc: 672.8, kor: false, n: 2 }]
const k = ref(0)
let pisah = 0, nyala = 0

const el = useKanvas(590, 290, (c, t, dt) => {
  const d = D[k.value]
  pisah += ((d.n === 2 ? 1 : 0) - pisah) * Math.min(1, dt * 5); nyala += ((d.kor ? 1 : 0) - nyala) * Math.min(1, dt * 4)
  const cy = 118, cx = 295, r = 30 - 8 * pisah, jarak = 74 * pisah
  const pusat = [[cx - jarak, cy], [cx + jarak, cy]].slice(0, pisah > 0.02 ? 2 : 1)
  if (pusat.length === 1) pusat[0] = [cx, cy]
  // Medan listrik di permukaan: makin pekat makin kuat.
  for (const [x, y] of pusat) {
    const kuat = d.vf / (pisah > 0.5 ? 2.4 : 1) / 160
    for (let i = 5; i >= 1; i--) { c.fillStyle = `rgba(255,214,10,${0.05 * kuat * (6 - i)})`; c.beginPath(); c.arc(x, y, r + i * 11, 0, 6.283); c.fill() }
  }
  // Korona: pendar ungu, percik, dan bunyi desis.
  if (nyala > 0.02) for (const [x, y] of pusat) {
    c.save(); c.globalAlpha = nyala
    const g = c.createRadialGradient(x, y, r, x, y, r + 46); g.addColorStop(0, 'rgba(178,132,255,.85)'); g.addColorStop(1, 'rgba(178,132,255,0)')
    c.fillStyle = g; c.beginPath(); c.arc(x, y, r + 46 + 4 * Math.sin(t * 23), 0, 6.283); c.fill()
    c.strokeStyle = '#e3d4ff'; c.lineWidth = 1.4
    for (let i = 0; i < 14; i++) { const a = i * 0.449 + t * 0.7, l = 10 + 14 * Math.abs(Math.sin(t * 17 + i * 3)); c.beginPath(); c.moveTo(x + r * Math.cos(a), y + r * Math.sin(a)); c.lineTo(x + (r + l * 0.5) * Math.cos(a + 0.08), y + (r + l * 0.5) * Math.sin(a + 0.08)); c.lineTo(x + (r + l) * Math.cos(a - 0.05), y + (r + l) * Math.sin(a - 0.05)); c.stroke() }
    for (let i = 0; i < 3; i++) { const u = (t * 0.9 + i / 3) % 1; c.strokeStyle = `rgba(227,212,255,${0.5 * (1 - u)})`; c.lineWidth = 2; c.beginPath(); c.arc(x, y, r + 50 + u * 60, -0.5, 0.5); c.stroke(); c.beginPath(); c.arc(x, y, r + 50 + u * 60, Math.PI - 0.5, Math.PI + 0.5); c.stroke() }
    c.restore()
  }
  // Penampang konduktor ACSR: untaian aluminium, inti baja.
  for (const [x, y] of pusat) {
    c.fillStyle = '#c7c8cf'; c.beginPath(); c.arc(x, y, r, 0, 6.283); c.fill()
    c.strokeStyle = '#8e8e96'; c.lineWidth = 1; for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283; c.beginPath(); c.arc(x + r * 0.68 * Math.cos(a), y + r * 0.68 * Math.sin(a), r * 0.27, 0, 6.283); c.stroke() }
    c.fillStyle = '#6b6c74'; c.beginPath(); c.arc(x, y, r * 0.36, 0, 6.283); c.fill()
  }
  if (pisah > 0.5) { c.strokeStyle = ABU; c.lineWidth = 1.2; c.beginPath(); c.moveTo(cx - jarak + r + 4, cy + r + 14); c.lineTo(cx + jarak - r - 4, cy + r + 14); c.stroke(); tulisK(c, 'satu fasa, dua kawat', cx, cy + r + 32, 12.5, ABU) }
  // Mistar: tegangan fasa dibanding tegangan kritis.
  const x0 = 70, x1 = 520, y = 256, skala = (v) => x0 + ((x1 - x0) * Math.min(v, 200)) / 200
  c.fillStyle = '#26262b'; c.beginPath(); c.roundRect(x0, y - 7, x1 - x0, 14, 7); c.fill()
  c.fillStyle = d.kor ? MERAH : HIJAU; c.beginPath(); c.roundRect(x0, y - 7, skala(d.vf) - x0, 14, 7); c.fill()
  const xc = skala(d.vc)
  c.strokeStyle = KUNING; c.lineWidth = 3; c.beginPath(); c.moveTo(xc, y - 16); c.lineTo(xc, y + 16); c.stroke()
  simbol(c, 'V', 'c', xc, y - 22, 16, KUNING)
  tulisK(c, '0', x0, y + 28, 12, ABU)
  // Bila Vc melewati ujung mistar, nilai ditulis menggantikan label 200 kV agar tidak bertumpuk.
  if (d.vc > 200) tulisK(c, '672,8 kV, di luar mistar →', x1, y + 28, 12.5, KUNING, 'right', 700)
  else tulisK(c, '200 kV', x1 - 30, y + 28, 12, ABU)
})
</script>
