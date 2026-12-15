<!-- SiklusDesain.vue — peta tiga modul sebagai lingkaran: Uji (M8) → Baca (M9) → Perbaiki (M10) → Uji lagi. -->
<template>
  <canvas ref="el" class="kv" style="width:868px;height:340px"></canvas>
</template>

<script setup>
import { useKanvas, proj, balok, dinding, petaFem, lentur, panah, tulis, kotak, KUNING, GARIS, BAJA, PUTIH, ABU } from '../lib/kanvas'
const P = [[150, 'Uji', 'Modul 8'], [434, 'Baca', 'Modul 9'], [718, 'Perbaiki', 'Modul 10']]
const o = (x) => ({ ox: x - 78, oy: 150, s: 0.8 })
const el = useKanvas(868, 340, (ctx, t) => {
  const aktif = Math.floor(t / 2) % 3
  P.forEach(([x, nama, modul], i) => {
    const on = i === aktif
    ctx.beginPath(); ctx.roundRect(x - 122, 22, 244, 238, 26)
    ctx.fillStyle = '#1a1a1b'; ctx.fill(); ctx.lineWidth = on ? 3 : 1.2; ctx.strokeStyle = on ? KUNING : GARIS; ctx.stroke()
    const L = 180, b = 50, h = 26, w = on ? 0.5 - 0.5 * Math.cos(t * Math.PI) : 0.6
    if (i === 0) {
      dinding(ctx, o(x), b, h); balok(ctx, o(x), { L, b, h, nx: 14, ny: 3, nz: 2, uz: (q) => 22 * w * lentur(q, L), garis: 'rgba(10,10,10,.5)' })
      const [px, py] = proj(o(x), L - 6, b / 2, h - 22 * w); panah(ctx, px, py - 46, px, py - 4, 6)
    } else if (i === 1) {
      dinding(ctx, o(x), b, h)
      balok(ctx, o(x), { L, b, h, nx: 40, ny: 2, nz: 8, uz: (q) => 12 * lentur(q, L), warna: (q, y, z) => petaFem((1 - q / L) * Math.abs(2 * z / h - 1) * (0.75 + 0.25 * w)) })
      ctx.strokeStyle = PUTIH; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(x - 60, 122, 34, 0, 7); ctx.stroke()
      ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(x - 36, 146); ctx.lineTo(x - 12, 170); ctx.stroke()
    } else {
      dinding(ctx, o(x), b, h); balok(ctx, o(x), { L, b, h: 14, nx: 1, ny: 1, nz: 1 })
      const hr = 4 + 34 * w, oo = o(x), a = [[0, 14], [L * 0.85, 14], [0, 14 + hr]].map(([q, z]) => proj(oo, q, b / 2 - 6, z)), c = proj(oo, 0, b / 2 + 6, 14 + hr), d = proj(oo, L * 0.85, b / 2 + 6, 14)
      ctx.fillStyle = '#b89a00'; ctx.beginPath(); ctx.moveTo(...a[2]); ctx.lineTo(...c); ctx.lineTo(...d); ctx.lineTo(...a[1]); ctx.fill()
      ctx.fillStyle = KUNING; ctx.beginPath(); a.forEach((q, k) => (k ? ctx.lineTo(...q) : ctx.moveTo(...q))); ctx.fill()
    }
    tulis(ctx, nama, x, 222, { besar: 27, warna: on ? KUNING : PUTIH, tebal: 700 }); tulis(ctx, modul, x, 246, { besar: 15, warna: ABU, tebal: 500 })
  })
  for (const x of [292, 576]) panah(ctx, x - 14, 141, x + 14, 141, 5)
  // Jalur balik: hasil perbaikan diuji lagi.
  ctx.setLineDash([8, 8]); ctx.lineDashOffset = -t * 30; ctx.strokeStyle = KUNING; ctx.lineWidth = 3
  ctx.beginPath(); ctx.moveTo(718, 266); ctx.lineTo(718, 290); ctx.arcTo(718, 306, 700, 306, 16); ctx.lineTo(168, 306); ctx.arcTo(150, 306, 150, 290, 16); ctx.lineTo(150, 278); ctx.stroke(); ctx.setLineDash([])
  panah(ctx, 150, 284, 150, 264, 4)
  ctx.fillStyle = '#0a0a0a'; ctx.fillRect(330, 290, 208, 34); tulis(ctx, 'ulangi sampai lolos', 434, 312, { besar: 19 })
})
</script>
