<!-- Timbangan.vue — sama kaku, lebih ringan (Modul 10, Bagian 05 dan 07). Dua perbandingan:
     bentuk: persegi pejal 50 × 67,1 vs profil I 50 × 90 × 6 × 5 (3.354 vs 990 mm², massa 3,4 : 1);
     bahan: baja h = 12 (754 g) vs aluminium h = 17,3 (374 g), E·I sama. -->
<template>
  <div class="tb">
    <div class="pil tengah"><button v-for="(m, i) in M" :key="i" :class="{ on: i === n }" @click="pilih(i)">{{ m.nama }}</button></div>
    <div class="tb-r" v-html="tex(M[n].r)"></div>
    <canvas ref="el" class="kv" style="width:868px;height:306px"></canvas>
  </div>
</template>

<script setup>
import katex from 'katex'
import { ref } from 'vue'
import { useKanvas, halus, tulis, KUNING, PUTIH, ABU, rgb, BAJA } from '../lib/kanvas'
const tex = (t) => katex.renderToString(t, { throwOnError: false })
const M = [
  { nama: 'Ganti bentuk', a: ['Balok pejal', 'massa 3,4×'], b: ['Profil I', 'massa 1×'], s: 0.18, r: String.raw`I_x=\dfrac{B\cdot H^3-\left(B-t_w\right)\cdot\left(H-2\cdot t_f\right)^3}{12}` },
  { nama: 'Ganti bahan', a: ['Baja', '754 g'], b: ['Aluminium', '374 g'], s: 0.14, r: String.raw`h_{Al}=h_{baja}\cdot\sqrt[3]{\dfrac{E_{baja}}{E_{Al}}}` },
]
const n = ref(0)
let mulai = null, tahan = false, saat = 0
function pilih(i) { n.value = i; tahan = true; mulai = saat }
// Penampang diekstrusi ke kanan-atas agar tampak sebagai batang.
function batang(ctx, x, y, pts, warna, urut) {
  const ex = 58, ey = -30
  ctx.lineWidth = 0.8; ctx.strokeStyle = 'rgba(0,0,0,.45)'
  for (const i of urut) {
    const p = pts[i], q = pts[(i + 1) % pts.length], dx = q[0] - p[0], dy = q[1] - p[1]
    if (dy * ex - dx * ey <= 0) continue
    ctx.fillStyle = rgb(warna, Math.abs(dy) > Math.abs(dx) ? 0.6 : 1.12)
    ctx.beginPath(); ctx.moveTo(x + p[0], y + p[1]); ctx.lineTo(x + q[0], y + q[1]); ctx.lineTo(x + q[0] + ex, y + q[1] + ey); ctx.lineTo(x + p[0] + ex, y + p[1] + ey); ctx.closePath(); ctx.fill(); ctx.stroke()
  }
  ctx.fillStyle = rgb(warna, 0.9); ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(x + p[0], y + p[1]) : ctx.moveTo(x + p[0], y + p[1]))); ctx.closePath(); ctx.fill(); ctx.stroke()
}
const kotakP = (b, h) => [[-b / 2, 0], [-b / 2, -h], [b / 2, -h], [b / 2, 0]]
const profI = (B, H, tf, tw) => [[-B / 2, 0], [-B / 2, -tf], [-tw / 2, -tf], [-tw / 2, -H + tf], [-B / 2, -H + tf], [-B / 2, -H], [B / 2, -H], [B / 2, -H + tf], [tw / 2, -H + tf], [tw / 2, -tf], [B / 2, -tf], [B / 2, 0]]
const el = useKanvas(868, 306, (ctx, t) => {
  if (t < saat) mulai = null
  saat = t
  if (mulai === null) mulai = t
  if (!tahan && t - mulai > 5.5) { n.value = 1 - n.value; mulai = t }
  const m = M[n.value], u = t - mulai, miring = m.s * halus((u - 0.5) / 1.1) * (1 + 0.25 * Math.exp(-Math.max(0, u - 1.4) * 2) * Math.cos(u * 7))
  const cx = 434, cy = 178, W = 250
  ctx.fillStyle = '#55555b'; ctx.beginPath(); ctx.moveTo(cx - 12, 282); ctx.lineTo(cx - 5, cy); ctx.lineTo(cx + 5, cy); ctx.lineTo(cx + 12, 282); ctx.fill(); ctx.fillRect(cx - 66, 280, 132, 12)
  const ka = [cx - W * Math.cos(miring), cy + W * Math.sin(miring)], kb = [cx + W * Math.cos(miring), cy - W * Math.sin(miring)]
  ctx.strokeStyle = PUTIH; ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(...ka); ctx.lineTo(...kb); ctx.stroke()
  ctx.fillStyle = KUNING; ctx.beginPath(); ctx.arc(cx, cy, 11, 0, 7); ctx.fill()
  const isi = [[ka, m.a, BAJA], [kb, m.b, n.value ? [222, 228, 236] : [255, 214, 10]]]
  isi.forEach(([p, lb, w], i) => {
    ctx.fillStyle = '#d1d1d6'; ctx.beginPath(); ctx.roundRect(p[0] - 84, p[1] - 8, 168, 9, 5); ctx.fill()
    const bt = n.value ? kotakP(62, i ? 43 : 30) : i ? profI(50, 90, 6, 5) : kotakP(50, 67)
    // Muka belakang dulu: pada profil I, sayap bawah → badan → sayap atas.
    batang(ctx, p[0] - 26, p[1] - 8, bt, w, bt.length > 4 ? [1, 8, 9, 10, 6, 5] : [2, 1])
    const yl = i ? p[1] + 34 : p[1] + 30
    tulis(ctx, lb[0], p[0], yl, { besar: 18 }); tulis(ctx, lb[1], p[0], yl + 30, { besar: 28, tebal: 700, warna: i ? KUNING : PUTIH })
  })
})
</script>

<style scoped>
.tb { position: relative; }
/* Persamaan menempati ruang kosong di atas titik tumpu timbangan. */
.tb-r { position: absolute; left: 49%; top: 46px; transform: translateX(-50%); font-size: 16px; color: #fff; background: #1a1a1b; border: 1px solid #3a3a3e; border-radius: 16px; padding: 8px 18px; white-space: nowrap; }
</style>
