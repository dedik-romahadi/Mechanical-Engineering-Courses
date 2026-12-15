<!-- LimaLangkah.vue — resep simulasi di FEM Workbench (Modul 8): material → mesh → tumpuan → beban → hitung.
     Berjalan sendiri; klik langkah untuk berhenti di sana. -->
<template>
  <div class="tg">
    <canvas ref="el" class="kv" style="width:868px;height:270px;margin-top:-30px"></canvas>
    <div class="ll">
      <button v-for="(s, i) in L5" :key="i" :class="{ on: i === kini, lewat: i < kini }" @click="pilih(i)"><i>{{ i + 1 }}</i><span><b>{{ s[0] }}</b><small>{{ s[1] }}</small></span></button>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useKanvas, proj, kotak, balok, dinding, petaFem, lentur, panah, halus, jepit, tulis, campur, BAJA, ABU } from '../lib/kanvas'
const L5 = [['Material', 'baja, aluminium, …'], ['Mesh', 'potong kecil-kecil'], ['Tumpuan', 'bagian yang dijepit'], ['Beban', 'gaya yang bekerja'], ['Hitung', 'CalculiX bekerja']]
const DUR = 2.6
const kini = ref(0)
let mulai = null, tahan = false, saat = 0
function pilih(i) { kini.value = i; tahan = true; mulai = saat }
const o = { ox: 190, oy: 190, s: 1.75 }, L = 250, b = 70, h = 34
const el = useKanvas(868, 270, (ctx, t) => {
  if (t < saat) { mulai = null; if (!tahan) kini.value = 0 }
  saat = t
  if (mulai === null) mulai = t
  if (!tahan && t - mulai > (kini.value === 4 ? DUR * 1.7 : DUR)) { kini.value = (kini.value + 1) % 5; mulai = t }
  const k = kini.value, u = halus((t - mulai) / 1.1)
  const nx = 10, ny = 3, nz = 2
  if (k >= 2) dinding(ctx, { ...o, ox: o.ox - (k === 2 ? (1 - u) * 80 : 0) }, b, h, k === 2 ? Math.max(0.15, u) : 1, 16, 20)
  if (k === 0) {
    const w = campur([58, 58, 62], BAJA, u); kotak(ctx, o, [0, L, 0, b, 0, h], w, 'rgba(255,255,255,.55)')
  } else if (k === 1) {
    // Keping merenggang lalu menyatu lagi: benda = kumpulan elemen.
    const r = 9 * Math.sin(Math.PI * jepit((t - mulai) / 2.2))
    for (let j = ny - 1; j >= 0; j--) for (let q = 0; q < nz; q++) for (let i = 0; i < nx; i++) {
      const x = (i * L) / nx + (i - nx / 2 + 0.5) * r * 0.55, y = (j * b) / ny + (j - 1) * r, z = (q * h) / nz + (q - 0.5) * r
      kotak(ctx, o, [x, x + L / nx, y, y + b / ny, z, z + h / nz], BAJA, 'rgba(10,10,10,.75)')
    }
  } else {
    const d = k === 4 ? 30 * u * (0.82 + 0.18 * Math.cos(t * 2.4)) : 0, c = k === 4 ? u : 0
    balok(ctx, o, { L, b, h, nx: k === 4 ? 40 : nx, ny, nz: k === 4 ? 8 : nz, uz: (x) => d * lentur(x, L), garis: k === 4 ? null : 'rgba(10,10,10,.6)',
      warna: (x, y, z) => campur(BAJA, petaFem((1 - x / L) * Math.abs((2 * z) / h - 1)), c) })
    if (k >= 3) {
      const [px, py] = proj(o, L - 8, b / 2, h - d), n = k === 3 ? (1 - u) * 40 : 0
      panah(ctx, px, py - 74 - n, px, py - 6 - n, 9)
      tulis(ctx, 'F', px + 20, py - 52 - n, { besar: 24, miring: true, warna: '#ffd60a', tebal: 400 })
    }
  }
  if (k === 4) {
    const x = 812, y = 48, H = 150
    for (let i = 0; i < 50; i++) { const c = petaFem(1 - i / 49); ctx.fillStyle = `rgb(${c.map(Math.round)})`; ctx.fillRect(x, y + (i * H) / 50, 16, H / 50 + 0.6) }
    tulis(ctx, 'tegangan', x + 8, 30, { besar: 13, warna: ABU, tebal: 500 }); tulis(ctx, 'tinggi', x - 8, y + 11, { besar: 13, rata: 'right' }); tulis(ctx, 'rendah', x - 8, y + H, { besar: 13, rata: 'right' })
  }
})
</script>

<style scoped>
.ll { display: grid; grid-template-columns: repeat(5, 1fr); gap: 10px; margin-top: 6px; }
.ll button { display: flex; align-items: center; gap: 10px; text-align: left; background: #1a1a1b; border: 1px solid #3a3a3e; border-radius: 18px; padding: 9px 12px; color: #d1d1d6; cursor: pointer; transition: all .25s; }
.ll i { flex: none; width: 28px; height: 28px; border-radius: 50%; display: grid; place-items: center; font: 700 15px 'Outfit', sans-serif; background: #3a3a3e; color: #fff; }
.ll b { display: block; font: 700 17px/1.1 'Outfit', sans-serif; color: #fff; } .ll small { font-size: 11.5px; line-height: 1.2; display: block; margin-top: 2px; }
.ll .lewat i { background: #ffd60a; color: #0a0a0a; }
.ll .on { background: #ffd60a; border-color: #ffd60a; color: #0a0a0a; } .ll .on b { color: #0a0a0a; } .ll .on i { background: #0a0a0a; color: #ffd60a; }
</style>
