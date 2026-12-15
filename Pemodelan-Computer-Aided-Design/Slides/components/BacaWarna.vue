<!-- BacaWarna.vue — kontur von Mises dan faktor keamanan (Modul 9, Persamaan 1 dan 3).
     Kantilever 20 × 20 × 200 mm, baja S235: σ = 6FL/(bh²) = 0,15·F MPa; batas luluh 250 MPa. -->
<template>
  <div class="dua">
    <div>
      <canvas ref="el" class="kv" style="width:590px;height:290px"></canvas>
      <Geser v-model="F" label="beban" :min="100" :max="2000" :step="50" :tampil="F + ' N'" />
    </div>
    <div class="sisi">
      <Angka label="tegangan terbesar <i class='m'>σ</i>" :nilai="fx(sig, 0)" satuan="MPa" ket="batas baja sebelum rusak: 250 MPa" />
      <Angka label="faktor keamanan <i class='m'>SF</i>" :nilai="fx(sf, 1)" satuan="×" :status="sf >= 2 ? 'ok' : sf < 1 ? 'gagal' : ''" />
      <div class="vonis" :class="sf >= 2 ? 'ok' : sf < 1 ? 'gagal' : ''">{{ sf >= 2 ? 'Aman' : sf < 1 ? 'Bengkok permanen' : 'Terlalu mepet' }}</div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useKanvas, proj, balok, dinding, petaFem, lentur, panah, tulis, fx, ABU, KUNING } from '../lib/kanvas'
const F = ref(500)
const sig = computed(() => 0.15 * F.value)
const sf = computed(() => 250 / sig.value)
const o = { ox: 100, oy: 152, s: 1.5 }, L = 230, b = 54, h = 40
const el = useKanvas(590, 290, (ctx, t) => {
  const w = 0.9 + 0.1 * Math.sin(t * 2.5), d = 0.02 * F.value * w
  dinding(ctx, o, b, h)
  balok(ctx, o, { L, b, h, nx: 46, ny: 2, nz: 10, uz: (x) => d * lentur(x, L), warna: (x, y, z) => petaFem((1 - x / L) * Math.abs((2 * z) / h - 1)) })
  const [px, py] = proj(o, L - 8, b / 2, h - d); panah(ctx, px, py - 34 - F.value * 0.02, px, py - 5, 8)
  // Penunjuk daerah kritis: permukaan atas di dekat jepitan.
  const [qx, qy] = proj(o, 10, 6, h)
  ctx.strokeStyle = KUNING; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(qx, qy, 17 + 3 * Math.sin(t * 4), 0, 7); ctx.stroke()
  ctx.beginPath(); ctx.moveTo(qx + 12, qy - 13); ctx.lineTo(qx + 46, 42); ctx.lineTo(qx + 62, 42); ctx.stroke()
  tulis(ctx, 'paling rawan: dekat jepitan', qx + 70, 47, { besar: 17, rata: 'left' })
  for (let i = 0; i < 60; i++) { ctx.fillStyle = `rgb(${petaFem(i / 59).map(Math.round)})`; ctx.fillRect(90 + i * 4, 262, 4.6, 12) }
  tulis(ctx, '0', 80, 273, { besar: 13, warna: ABU }); tulis(ctx, fx(sig.value, 0) + ' MPa', 340, 273, { besar: 13, warna: ABU, rata: 'left' })
})
</script>
