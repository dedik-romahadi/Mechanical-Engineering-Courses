<!-- KuatKaku.vue — kuat belum tentu kaku (Modul 9, Bagian 03): F = 500 N, L = 200, b = 20 mm, baja.
     σ = 6FL/(bh²) ≤ 125 MPa (SF 2); δ = 4FL³/(Ebh³) ≤ L/250 = 0,8 mm. -->
<template>
  <div class="dua">
    <div>
      <canvas ref="el" class="kv" style="width:590px;height:290px"></canvas>
      <Geser v-model="h" label="tebal balok" :min="12" :max="24" :step="1" :tampil="h + ' mm'" />
    </div>
    <div class="sisi">
      <Angka label="Kuat? (tegangan)" :nilai="fx(sig, 0)" satuan="MPa" :status="sig <= 125 ? 'ok' : 'gagal'" ket="boleh sampai 125 MPa" />
      <Angka label="Kaku? (lendutan <i class='m'>δ</i>)" :nilai="fx(del, 2)" satuan="mm" :status="del <= 0.8 ? 'ok' : 'gagal'" ket="boleh sampai 0,80 mm" />
      <div class="vonis" :class="lolos ? 'ok' : 'gagal'">{{ lolos ? 'Lolos keduanya' : sig <= 125 ? 'Kuat, tetapi kurang kaku' : 'Belum kuat, belum kaku' }}</div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useKanvas, proj, balok, dinding, petaFem, lentur, panah, tulis, fx, KUNING } from '../lib/kanvas'
const h = ref(16)
const sig = computed(() => (6 * 500 * 200) / (20 * h.value ** 2))
const del = computed(() => (4 * 500 * 200 ** 3) / (210000 * 20 * h.value ** 3))
const lolos = computed(() => sig.value <= 125 && del.value <= 0.8)
const o = { ox: 90, oy: 150, s: 1.6 }, L = 225, b = 50
const el = useKanvas(590, 290, (ctx, t) => {
  const H = h.value * 1.7, d = del.value * 24 * (0.93 + 0.07 * Math.sin(t * 2.5))
  dinding(ctx, o, b, H)
  // Garis batas lendutan 0,8 mm (skala gambar sama dengan lendutan balok).
  const a = proj(o, L + 5, b, 0), batas = 0.8 * 24 * o.s
  balok(ctx, o, { L, b, h: H, nx: 40, ny: 2, nz: 6, uz: (x) => d * lentur(x, L), warna: (x, y, z) => petaFem((1 - x / L) * Math.abs((2 * z) / H - 1) * (sig.value / 250)) })
  ctx.strokeStyle = '#f5f5f5'; ctx.lineWidth = 2; ctx.setLineDash([5, 5]); ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(a[0] + 84, a[1]); ctx.stroke()
  ctx.strokeStyle = KUNING; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(a[0], a[1] + batas); ctx.lineTo(a[0] + 84, a[1] + batas); ctx.stroke(); ctx.setLineDash([])
  tulis(ctx, 'posisi awal', a[0] + 44, a[1] - 8, { besar: 13 }); tulis(ctx, 'batas 0,8 mm', a[0] + 44, a[1] + batas + 18, { besar: 14, warna: KUNING })
  const [px, py] = proj(o, L - 8, b / 2, H - d); panah(ctx, px, py - 52, px, py - 5, 8)
})
</script>
