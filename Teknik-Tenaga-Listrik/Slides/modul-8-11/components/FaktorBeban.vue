<!-- FaktorBeban.vue — Modul 11, Persamaan 4: d = 1,3 kW per rumah, F_krg = 2,0, cos φ = 0,9.
     80 rumah → 57,8 kVA → trafo 100 kVA, pembebanan awal 58 % (contoh modul). Kurva harian hanya ilustrasi bentuk. -->
<template>
  <div class="dua">
    <div>
      <canvas ref="el" class="kv" style="width:590px;height:290px"></canvas>
      <Geser v-model="n" label="jumlah rumah <i class='m'>n</i>" :min="10" :max="120" :step="10" :tampil="n + ' rumah'" />
    </div>
    <div class="sisi">
      <Angka label="puncak serempak" :nilai="fx(Ps, 1)" satuan="kW" :ket="'bukan ' + fx(n * 1.3, 0) + ' kW'" />
      <Angka label="daya semu gardu" :nilai="fx(Sg, 1)" satuan="kVA" />
      <Angka label="trafo dipilih" :nilai="tr" satuan="kVA" :ket="'pembebanan ' + fx((Sg / tr) * 100, 0) + ' %'" status="ok" />
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useKanvas, fx, KUNING, ABU, PUTIH } from '../lib/kanvas'
import { tulisK, rumah } from '../lib/listrik'
const n = ref(80)
const Ps = computed(() => (n.value * 1.3) / 2)
const Sg = computed(() => Ps.value / 0.9)
const tr = computed(() => [25, 50, 100, 160, 200, 250].find((v) => v >= Sg.value))
// Bentuk beban rumah tangga: puncak malam.
const bentuk = (h) => 0.28 + 0.12 * Math.exp(-(((h - 7) / 1.6) ** 2)) + 0.72 * Math.exp(-(((h - 19.2) / 2.3) ** 2))

const el = useKanvas(590, 290, (c, t) => {
  // Deret rumah: lampu menyala bergiliran, tidak serempak.
  const kol = 20, tampil = Math.min(n.value, 40)
  for (let i = 0; i < tampil; i++) { const x = 30 + (i % kol) * 27, y = 34 + Math.floor(i / kol) * 34, on = Math.sin(t * 1.3 + i * 2.17) > 0.35; rumah(c, x, y + 12, 17, on ? 1 : 0.05) }
  if (n.value > 40) tulisK(c, `+ ${n.value - 40} rumah lagi`, 560, 96, 12.5, ABU, 'right')
  // Kurva beban harian gabungan.
  const x0 = 60, x1 = 560, y0 = 118, y1 = 262, maks = 156, Y = (kw) => y1 - ((y1 - y0) * kw) / maks, X = (h) => x0 + ((x1 - x0) * h) / 24
  c.strokeStyle = '#6b6c74'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x0, y1); c.lineTo(x1, y1); c.stroke()
  const semua = n.value * 1.3
  c.setLineDash([6, 5]); c.strokeStyle = ABU; c.lineWidth = 1.4; c.beginPath(); c.moveTo(x0, Y(semua)); c.lineTo(x1, Y(semua)); c.stroke(); c.setLineDash([])
  tulisK(c, 'jika semua rumah puncak bersamaan', x1 - 4, Y(semua) - 6, 12, ABU, 'right')
  const skala = Ps.value / bentuk(19.2)
  c.fillStyle = 'rgba(255,214,10,.16)'; c.beginPath(); c.moveTo(X(0), y1); for (let h = 0; h <= 24; h += 0.25) c.lineTo(X(h), Y(bentuk(h) * skala)); c.lineTo(X(24), y1); c.closePath(); c.fill()
  c.strokeStyle = KUNING; c.lineWidth = 3; c.beginPath(); for (let h = 0; h <= 24; h += 0.25) { h ? c.lineTo(X(h), Y(bentuk(h) * skala)) : c.moveTo(X(h), Y(bentuk(h) * skala)) } c.stroke()
  const jam = (t * 2) % 24; c.fillStyle = KUNING; c.beginPath(); c.arc(X(jam), Y(bentuk(jam) * skala), 5, 0, 6.283); c.fill()
  c.fillStyle = PUTIH; c.beginPath(); c.arc(X(19.2), Y(Ps.value), 4, 0, 6.283); c.fill(); tulisK(c, 'puncak serempak', X(19.2), Y(Ps.value) - 10, 12.5, PUTIH)
  for (const h of [0, 6, 12, 18, 24]) tulisK(c, String(h).padStart(2, '0') + '.00', X(h), y1 + 18, 12, ABU)
})
</script>
