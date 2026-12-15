<!-- SatuSel.vue — model parametrik (Modul 10, Bagian 06): satu sel Spreadsheet mengubah model dan semua hasil.
     F = 800 N, L = 240, b = 20 mm, baja: σ ≤ 125 MPa dan δ ≤ L/250 = 0,96 mm → h = 23 mm. -->
<template>
  <div class="ss">
    <div class="ss-t">
      <div class="ss-h"><span>Alias</span><span>Isi sel</span></div>
      <div><span>gaya</span><b>800</b></div><div><span>L</span><b>240</b></div><div><span>b</span><b>20</b></div>
      <div class="ss-a"><span>tinggi</span><b>{{ h }}</b><em><button @click="ubah(-1)">−</button><button @click="ubah(1)">+</button></em></div>
      <p>mm dan newton</p>
    </div>
    <canvas ref="el" class="kv" style="width:372px;height:300px"></canvas>
    <div class="sisi">
      <Angka label="tegangan" :nilai="fx(sig, 0)" satuan="MPa" :status="sig <= 125 ? 'ok' : 'gagal'" ket="batas 125 MPa" />
      <Angka label="lendutan" :nilai="fx(del, 2)" satuan="mm" :status="del <= 0.96 ? 'ok' : 'gagal'" ket="batas 0,96 mm" />
      <Angka label="massa" :nilai="fx(0.00785 * 240 * 20 * h, 0)" satuan="gram" :ket="h === 23 ? 'paling ringan yang lolos' : h > 23 ? 'lolos, tetapi boros bahan' : 'ringan, tetapi belum lolos'" />
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useKanvas, proj, balok, dinding, petaFem, lentur, panah, fx, jepit } from '../lib/kanvas'
const URUT = [14, 17, 20, 22, 23]
const h = ref(14)
let tahan = false, d = 0, H = 14
function ubah(n) { tahan = true; h.value = jepit(h.value + n, 12, 30) }
const sig = computed(() => (6 * 800 * 240) / (20 * h.value ** 2))
const del = computed(() => (4 * 800 * 240 ** 3) / (210000 * 20 * h.value ** 3))
const o = { ox: 58, oy: 160, s: 1.12 }, L = 210, b = 44
const el = useKanvas(372, 300, (ctx, t, dt) => {
  if (!tahan) h.value = URUT[Math.min(4, Math.floor(t / 1.7))]
  H += (h.value * 1.9 - H) * Math.min(1, dt * 7); d += (del.value * 13 - d) * Math.min(1, dt * 7)
  dinding(ctx, o, b, H)
  balok(ctx, o, { L, b, h: H, nx: 34, ny: 2, nz: 6, uz: (x) => d * lentur(x, L), warna: (x, y, z) => petaFem((1 - x / L) * Math.abs((2 * z) / H - 1) * (sig.value / 250)) })
  const [px, py] = proj(o, L - 6, b / 2, H - d); panah(ctx, px, py - 54, px, py - 5, 7)
})
</script>

<style scoped>
.ss { display: grid; grid-template-columns: 210px 372px 1fr; gap: 14px; align-items: center; }
.ss-t { background: #141414; border: 1px solid #3a3a3e; border-radius: 18px; overflow: hidden; font-size: 16px; }
.ss-t > div { display: grid; grid-template-columns: 88px 1fr; border-bottom: 1px solid #3a3a3e; } .ss-t span, .ss-t b { padding: 8px 13px; color: #d1d1d6; } .ss-t b { border-left: 1px solid #3a3a3e; color: #fff; font-family: 'Outfit', sans-serif; }
.ss-t .ss-h { background: #ffd60a; } .ss-t .ss-h span { color: #0a0a0a; font-weight: 800; font-size: 14px; }
.ss-t .ss-a { position: relative; outline: 2.5px solid #ffd60a; outline-offset: -2px; } .ss-a b { font-size: 25px; line-height: 1.1; color: #ffd60a !important; }
.ss-a em { position: absolute; right: 9px; top: 8px; display: flex; gap: 5px; } .ss-a button { width: 25px; height: 25px; border-radius: 50%; background: #ffd60a; color: #0a0a0a; font-weight: 800; line-height: 1; }
.ss-t p { font-size: 12px; color: #a1a1a6 !important; margin: 0 !important; padding: 7px 13px; }
</style>
