<!-- LubangAliran.vue — konsentrasi tegangan di tepi lubang (Modul 9, Persamaan 4; Kt Peterson).
     Garis gaya digambar seperti aliran air di sekitar batu (ilustrasi); angka dari rumus, pelat 60 × 5 mm, F = 5000 N. -->
<template>
  <div class="dua">
    <div>
      <canvas ref="el" class="kv" style="width:590px;height:290px"></canvas>
      <Geser v-model="d" label="diameter lubang" :min="6" :max="30" :step="1" :tampil="d + ' mm'" />
    </div>
    <div class="sisi">
      <Angka label="tegangan rata-rata" :nilai="fx(nom, 1)" satuan="MPa" />
      <Angka label="tegangan di tepi lubang" :nilai="fx(kt * nom, 1)" satuan="MPa" />
      <Angka label="berlipat <i class='m'>K<sub>t</sub></i>" :nilai="fx(kt, 2)" satuan="×" ket="lubang kecil pun hampir 3 kali" />
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useKanvas, petaFem, panah, jepit, fx, tulis, PUTIH, KUNING } from '../lib/kanvas'
const d = ref(15)
const kt = computed(() => { const r = d.value / 60; return 3 - 3.13 * r + 3.66 * r * r - 1.53 * r ** 3 })
const nom = computed(() => 5000 / ((60 - d.value) * 5))
const x0 = 62, x1 = 528, cx = 295, cy = 145, S = 3.5 // px per mm, pelat 60 mm
const el = useKanvas(590, 290, (ctx, t) => {
  const R = (d.value / 2) * S, H = 30 * S
  ctx.fillStyle = '#2b2b2e'; ctx.fillRect(x0, cy - H, x1 - x0, 2 * H)
  const jarakGaris = H / 8.5
  for (let i = -8; i <= 8; i++) {
    const c = i * jarakGaris || 0.01, pt = []
    // Di penampang lubang garis dirapatkan ke sisa lebar; pengaruhnya hilang menjauhi lubang.
    const jauh = (x) => Math.exp(-(((x - cx) / (R * 1.35)) ** 2))
    for (let x = x0; x <= x1; x += 5) {
      const rapat = Math.sign(c) * (R + (Math.abs(c) / H) * (H - R))
      pt.push([x, cy + c + (rapat - c) * jauh(x)])
    }
    const dekat = 1 - (Math.abs(c) / H)
    for (let k = 0; k < pt.length - 1; k++) {
      const v = 0.3 + 0.7 * jauh(pt[k][0]) * dekat ** 1.2
      ctx.strokeStyle = `rgb(${petaFem(v).map(Math.round)})`; ctx.lineWidth = 2 + 2.2 * v
      ctx.beginPath(); ctx.moveTo(...pt[k]); ctx.lineTo(...pt[k + 1]); ctx.stroke()
    }
    ctx.fillStyle = PUTIH
    for (let m = 0; m < 3; m++) { const q = pt[Math.floor(((t * 0.16 + m / 3 + ((i + 8) % 4) * 0.08) % 1) * (pt.length - 1))]; ctx.beginPath(); ctx.arc(q[0], q[1], 2.4, 0, 7); ctx.fill() }
  }
  ctx.fillStyle = '#0a0a0a'; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.fill(); ctx.strokeStyle = PUTIH; ctx.lineWidth = 2; ctx.stroke()
  const g = 5 * Math.sin(t * 3); panah(ctx, 48 - 0, cy, 8 - g * 0.6, cy, 9); panah(ctx, 542, cy, 582 + g * 0.6, cy, 9)
  ctx.strokeStyle = KUNING; ctx.lineWidth = 2.5
  for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(cx, cy + s * (R + 4), 13 + 2.5 * Math.sin(t * 4), 0, 7); ctx.stroke() }
  tulis(ctx, 'garis gaya berdesakan di sini', cx, 24, { besar: 17, warna: KUNING })
})
</script>
