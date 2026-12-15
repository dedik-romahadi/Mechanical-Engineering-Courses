<!-- RusukTumbuh.vue — rusuk menaikkan kekakuan (Modul 10, Persamaan 2 dan Tabel 3).
     Pelat kantilever 70 × 8, L = 200, F = 400 N, rusuk 6 mm sepanjang L; δ = FL³/(3EI). -->
<template>
  <div class="dua">
    <div>
      <canvas ref="el" class="kv" style="width:590px;height:290px"></canvas>
      <Geser v-model="hr" label="tinggi rusuk" :min="0" :max="30" :step="1" :tampil="hr + ' mm'" />
    </div>
    <div class="sisi">
      <Angka label="lendutan ujung <i class='m'>δ</i>" :nilai="fx(del, 2)" satuan="mm" :status="del <= 0.8 ? 'ok' : 'gagal'" ket="boleh sampai 0,80 mm" />
      <Angka label="lebih kaku" :nilai="fx(I / I0, 1)" satuan="×" />
      <Angka label="tambahan massa" :nilai="'+' + fx(((6 * hr) / 560) * 100, 0)" satuan="%" ket="pelat 2× lebih tebal: 8× kaku,<br>massanya +100%" />
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useKanvas, proj, balok, dinding, kotak, petaFem, lentur, panah, fx, jepit, campur, BAJA } from '../lib/kanvas'
const hr = ref(0)
const I0 = (70 * 8 ** 3) / 12
const I = computed(() => {
  const A1 = 560, A2 = 6 * hr.value, y2 = 8 + hr.value / 2, yb = (A1 * 4 + A2 * y2) / (A1 + A2)
  return I0 + A1 * (4 - yb) ** 2 + (6 * hr.value ** 3) / 12 + A2 * (y2 - yb) ** 2
})
const del = computed(() => (400 * 200 ** 3) / (3 * 210000 * I.value))
const o = { ox: 96, oy: 142, s: 1.7 }, L = 210, b = 72
let d = 0
const el = useKanvas(590, 290, (ctx, t, dt) => {
  d += (del.value * 28 * (0.95 + 0.05 * Math.sin(t * 2.5)) - d) * Math.min(1, dt * 8)
  const uz = (x) => d * lentur(x, L), k = jepit(del.value / 1.7)
  dinding(ctx, o, b, 14, 1, 14, 26)
  balok(ctx, o, { L, b, h: 12, nx: 30, ny: 2, nz: 1, uz, warna: (x) => campur(BAJA, petaFem(0.95 * (1 - x / L)), 0.85 * k) })
  // Rusuk di tengah lebar pelat, ikut melengkung bersama pelat.
  if (hr.value > 0) {
    const H = hr.value * 1.45, n = 24, p = (i, z, y) => proj(o, (i * L) / n, y, z - uz((i * L) / n)), y = b / 2 - 4, y2 = b / 2 + 4
    for (let i = n - 1; i >= 0; i--) { ctx.fillStyle = '#fff0a0'; ctx.beginPath(); ctx.moveTo(...p(i, 12 + H, y)); ctx.lineTo(...p(i + 1, 12 + H, y)); ctx.lineTo(...p(i + 1, 12 + H, y2)); ctx.lineTo(...p(i, 12 + H, y2)); ctx.fill() }
    ctx.fillStyle = '#a88c00'; ctx.beginPath(); ctx.moveTo(...p(n, 12, y)); ctx.lineTo(...p(n, 12 + H, y)); ctx.lineTo(...p(n, 12 + H, y2)); ctx.lineTo(...p(n, 12, y2)); ctx.fill()
    ctx.fillStyle = '#ffd60a'; ctx.beginPath(); for (let i = 0; i <= n; i++) i ? ctx.lineTo(...p(i, 12 + H, y)) : ctx.moveTo(...p(i, 12 + H, y)); for (let i = n; i >= 0; i--) ctx.lineTo(...p(i, 12, y)); ctx.fill()
  }
  const [px, py] = proj(o, L - 6, b / 2, 12 + hr.value * 1.45 - d); panah(ctx, px, py - 62, px, py - 5, 8)
})
</script>
