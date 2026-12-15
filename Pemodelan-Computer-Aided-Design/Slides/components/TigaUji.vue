<!-- TigaUji.vue — tiga pertanyaan yang dijawab simulasi (Modul 8): kuat/kaku, panas, getar. Balok contoh 180 × 30 × 15 mm baja. -->
<template>
  <div class="tu">
    <div v-for="(u, i) in U" :key="i" class="tu-k">
      <canvas :ref="(e) => (kv[i].value = e)" class="kv" style="width:276px;height:210px"></canvas>
      <h3>{{ u.n }}</h3><p>{{ u.k }}</p>
      <div class="tu-r" v-html="tex(u.r)"></div>
      <div class="tu-v">{{ u.v }}<small> {{ u.s }}</small></div>
    </div>
  </div>
</template>

<script setup>
import katex from 'katex'
import { useKanvas, proj, balok, dinding, petaFem, lentur, panah, campur, tulis, BAJA, PUTIH } from '../lib/kanvas'
const tex = (t) => katex.renderToString(t, { throwOnError: false })
const U = [
  { n: 'Seberapa melengkung?', k: 'analisis statik · beban 500 N', r: String.raw`\delta=\dfrac{F\cdot L^3}{3\cdot E\cdot I}`, v: '0,55', s: 'mm' },
  { n: 'Seberapa cepat panas mengalir?', k: 'analisis termal · beda suhu 80 K', r: String.raw`q=\dfrac{k\cdot A\cdot\Delta T}{L}`, v: '10', s: 'watt' },
  { n: 'Kapan ikut bergetar?', k: 'analisis frekuensi · tanpa beban', r: String.raw`f_1=\dfrac{\beta_1^2}{2\cdot\pi\cdot L^2}\cdot\sqrt{\dfrac{E\cdot I}{\rho\cdot A}}`, v: '387', s: 'getaran/detik' },
]
const o = { ox: 46, oy: 140, s: 0.92 }, L = 180, b = 50, h = 24
const statik = useKanvas(276, 210, (ctx, t) => {
  const w = 0.5 - 0.5 * Math.cos(t * 1.8); dinding(ctx, o, b, h)
  balok(ctx, o, { L, b, h, nx: 30, ny: 2, nz: 6, uz: (x) => 34 * w * lentur(x, L), warna: (x, y, z) => campur(BAJA, petaFem((1 - x / L) * Math.abs((2 * z) / h - 1)), w) })
  const [px, py] = proj(o, L - 6, b / 2, h - 34 * w); panah(ctx, px, py - 52, px, py - 5, 7)
})
const termal = useKanvas(276, 210, (ctx, t) => {
  balok(ctx, o, { L, b, h, nx: 40, ny: 2, nz: 2, warna: (x) => petaFem(1 - x / L) })
  ctx.fillStyle = PUTIH
  for (let i = 0; i < 12; i++) { const q = (i / 12 + t * 0.22) % 1, [x, y] = proj(o, q * L, b / 2 + ((i % 3) - 1) * 13, h); ctx.globalAlpha = Math.sin(q * Math.PI); ctx.beginPath(); ctx.arc(x, y, 3.2, 0, 7); ctx.fill() }
  ctx.globalAlpha = 1
  tulis(ctx, 'panas', ...proj(o, 4, b, h + 22), { besar: 15 }); tulis(ctx, 'dingin', ...proj(o, L, b, h + 20), { besar: 15 })
})
const getar = useKanvas(276, 210, (ctx, t) => {
  dinding(ctx, o, b, h); const w = Math.sin(t * 9)
  ctx.globalAlpha = 0.16; for (const s of [-1, 1]) balok(ctx, o, { L, b, h, nx: 16, ny: 1, nz: 1, uz: (x) => 24 * s * lentur(x, L) })
  ctx.globalAlpha = 1; balok(ctx, o, { L, b, h, nx: 24, ny: 1, nz: 2, uz: (x) => 24 * w * lentur(x, L), warna: (x) => petaFem(Math.abs(w) * lentur(x, L)) })
})
const kv = [statik, termal, getar]
</script>

<style scoped>
.tu { display: grid; grid-template-columns: repeat(3, 1fr); gap: 14px; }
.tu-k { background: #141414; border: 1px solid #3a3a3e; border-radius: 22px; padding: 4px 4px 14px; text-align: center; }
.tu-k h3 { font: 700 18px 'Outfit', sans-serif; color: #fff !important; margin: 0 !important; }
.tu-k p { font-size: 13px; color: #a1a1a6 !important; margin: 2px 0 4px !important; }
.tu-k .kv { margin: -26px auto -24px; }
.tu-r { height: 52px; display: grid; place-items: center; font-size: 16px; color: #fff; }
.tu-v { font: 700 32px/1.1 'Outfit', sans-serif; color: #ffd60a; } .tu-v small { margin-left: 5px; font-size: 15px; font-weight: 500; color: #d1d1d6; }
</style>
