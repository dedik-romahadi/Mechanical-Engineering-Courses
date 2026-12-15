<!-- FilletKt.vue — fillet menurunkan tegangan puncak (Modul 10, Persamaan 1): Kt ≈ 1 + 0,5√(h/r), h = 5 mm, σnom = 90 MPa, izin 125 MPa. -->
<template>
  <div class="dua">
    <div>
      <canvas ref="el" class="kv" style="width:590px;height:290px"></canvas>
      <Geser v-model="r" label="radius fillet <i class='m'>r</i>" :min="0.5" :max="14" :step="0.5" :tampil="fx(r, 1) + ' mm'" />
    </div>
    <div class="sisi">
      <Angka label="tegangan puncak" :nilai="fx(sig, 0)" satuan="MPa" :status="sig <= 125 ? 'ok' : 'gagal'" ket="boleh sampai 125 MPa" />
      <Angka label="berlipat <i class='m'>K<sub>t</sub></i>" :nilai="fx(kt, 2)" satuan="×" ket="dari tegangan rata-rata 90 MPa" />
      <div class="vonis" :class="sig <= 125 ? 'ok' : 'gagal'">{{ sig <= 125 ? 'Lolos' : 'Sudut masih terlalu tajam' }}</div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useKanvas, petaFem, panah, tulis, fx, jepit, KUNING, ABU } from '../lib/kanvas'
const r = ref(1)
const kt = computed(() => 1 + 0.5 * Math.sqrt(5 / r.value))
const sig = computed(() => 90 * kt.value)
// Poros bertingkat D = 60 → d = 50 pada gambar; tinggi bahu 5 mm, 1 mm = 13 px supaya fillet terlihat jelas.
const S = 13, xb = 250, atas = 62, bawah = 262
const el = useKanvas(590, 290, (ctx, t) => {
  const h = 5 * S, R = Math.min(r.value * S, 14 * S), y = atas + h
  // Fillet lebih besar dari tinggi bahu memakai busur yang terpotong di muka atas bahu.
  const jalur = () => {
    ctx.beginPath(); ctx.moveTo(30, atas)
    if (R <= h) { ctx.lineTo(xb, atas); ctx.lineTo(xb, y - R); ctx.arc(xb + R, y - R, R, Math.PI, Math.PI / 2, true) }
    else { const a = Math.acos((R - h) / R), cx = xb + R * Math.sin(a); ctx.lineTo(xb, atas); ctx.arc(cx, y - R, R, Math.PI / 2 + a, Math.PI / 2, true) }
    ctx.lineTo(560, y); ctx.lineTo(560, bawah); ctx.lineTo(30, bawah); ctx.closePath()
  }
  ctx.save(); jalur(); ctx.clip()
  const g = ctx.createLinearGradient(0, atas, 0, bawah); g.addColorStop(0, '#d6d7dd'); g.addColorStop(1, '#85868f'); ctx.fillStyle = g; ctx.fillRect(0, 0, 590, 290)
  // Titik merah: makin besar Kt makin merah dan pekat, makin besar r makin menyebar.
  const px = xb + (R <= h ? R * 0.42 : R * 0.55), py = y - (R <= h ? R * 0.3 : R * 0.12), k = jepit((kt.value - 1.2) / 0.95), besar = 46 + R * 0.45
  const p = ctx.createRadialGradient(px, py, 2, px, py, besar * (1 + 0.04 * Math.sin(t * 4)))
  const a = 0.35 + 0.65 * k
  p.addColorStop(0, `rgba(${petaFem(0.62 + 0.38 * k).map(Math.round)},${a})`); p.addColorStop(0.35, `rgba(${petaFem(0.45 + 0.3 * k).map(Math.round)},${a * 0.8})`); p.addColorStop(0.7, `rgba(${petaFem(0.3).map(Math.round)},${a * 0.45})`); p.addColorStop(1, 'rgba(63,191,90,0)')
  ctx.fillStyle = p; ctx.fillRect(0, 0, 590, 290); ctx.restore()
  jalur(); ctx.strokeStyle = '#f5f5f5'; ctx.lineWidth = 2.2; ctx.stroke()
  ctx.strokeStyle = KUNING; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(px + 22, py - 18); ctx.lineTo(px + 60, 46); ctx.stroke()
  tulis(ctx, kt.value > 1.5 ? 'sudut tajam = titik merah' : 'makin bulat, makin menyebar', Math.min(px + 64, 322), 36, { besar: 17, warna: KUNING, rata: 'left' })
  tulis(ctx, 'poros bertingkat', 130, 238, { besar: 15, warna: '#141414' })
})
</script>
