<!-- QuizAnim.vue — animasi pendamping slide kuis; prop `jenis` memilih gambar yang sesuai soalnya.
     Gambar hanya ilustrasi konsep dan tidak membocorkan pilihan jawaban. -->
<template>
  <div class="qa-k"><canvas ref="el" style="width:300px;height:300px"></canvas><span>{{ JUDUL[jenis] }}</span></div>
</template>

<script setup>
import { useKanvas, halus, fx, KUNING, ABU, MERAH, HIJAU, PUTIH } from '../lib/kanvas'
import { menara, kawat, titikKawat, denyut, rumah, kapasitor, trafo, tulisK, simbol, chipK } from '../lib/listrik'
const props = defineProps({ jenis: String })
const JUDUL = {
  rugi: 'Tegangan naik dua kali', berkas: 'Satu kawat atau berkas?', sil: 'Beban tepat sebesar SIL', ferranti: 'Saluran 400 km tanpa beban',
  duapertiga: 'Di mana kapasitor dipasang?', segitiga: 'Kapasitor dipasang', trafo: 'Ukuran trafo untuk 80 rumah', loop: 'Radial menjadi loop',
}
const W = 300, H = 300

// Kawat mendatar dengan denyut energi; n = jumlah denyut, panas 0..1.
function saluran(c, y, t, n, panas, label) {
  c.save(); if (panas > 0) { c.shadowColor = MERAH; c.shadowBlur = 14 * panas }
  c.strokeStyle = panas > 0 ? `rgba(255,${Math.round(214 - 150 * panas)},${Math.round(10 + 40 * panas)},1)` : '#9a9ba3'; c.lineWidth = 2 + 4 * panas
  c.beginPath(); c.moveTo(40, y); c.lineTo(260, y); c.stroke(); c.restore()
  for (let j = 0; j < n; j++) denyut(c, [40 + ((t * 0.35 + j / n) % 1) * 220, y], 1, 3)
  tulisK(c, label, 150, y - 16, 14, PUTIH, 'center', 700)
}

const GAMBAR = {
  rugi(c, t) {
    saluran(c, 70, t, 8, 0.9, 'V'); saluran(c, 170, t, 4, 0.25, '2 · V')
    const p = halus((t % 6) / 2)
    tulisK(c, 'rugi saat V', 40, 232, 13, ABU, 'left'); c.fillStyle = MERAH; c.beginPath(); c.roundRect(40, 240, 220 * p, 12, 6); c.fill()
    tulisK(c, 'rugi saat 2 · V', 40, 274, 13, ABU, 'left'); tulisK(c, '?', 150, 280, 22, KUNING, 'center', 800)
  },
  berkas(c, t) {
    for (const [cx, n, kor] of [[80, 1, 1], [220, 2, 0]]) {
      const pusat = n === 1 ? [[cx, 120]] : [[cx - 22, 120], [cx + 22, 120]]
      for (const [x, y] of pusat) {
        if (kor) { const g = c.createRadialGradient(x, y, 14, x, y, 60); g.addColorStop(0, 'rgba(178,132,255,.85)'); g.addColorStop(1, 'rgba(178,132,255,0)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, 60 + 4 * Math.sin(t * 23), 0, 6.283); c.fill() }
        c.fillStyle = '#c7c8cf'; c.beginPath(); c.arc(x, y, n === 1 ? 16 : 12, 0, 6.283); c.fill(); c.fillStyle = '#6b6c74'; c.beginPath(); c.arc(x, y, 5, 0, 6.283); c.fill()
      }
      tulisK(c, n === 1 ? 'satu kawat' : 'berkas 2', cx, 200, 14, PUTIH, 'center', 700)
    }
    tulisK(c, 'sama-sama 275 kV', 150, 250, 13, ABU)
  },
  sil(c, t) {
    const x0 = 40, x1 = 260, y = 150
    c.strokeStyle = '#6b6c74'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(x0, 60); c.lineTo(x0, 230); c.lineTo(x1, 230); c.stroke()
    const k = [0, 1, 2][Math.floor(t / 2.5) % 3], tanya = Math.floor(t / 2.5) % 3 === 1
    const V = (u) => { const b = 0.4271 * (1 - u), vr = 1 / Math.sqrt(Math.cos(0.4271) ** 2 + k * k * Math.sin(0.4271) ** 2); return vr * Math.sqrt(Math.cos(b) ** 2 + k * k * Math.sin(b) ** 2) }
    if (tanya) { tulisK(c, '?', 150, y + 10, 44, KUNING, 'center', 800) }
    else { c.strokeStyle = ABU; c.lineWidth = 2.6; c.beginPath(); for (let i = 0; i <= 40; i++) { const u = i / 40, yy = y - (V(u) - 1) * 300; i ? c.lineTo(x0 + (x1 - x0) * u, yy) : c.moveTo(x0, yy) } c.stroke() }
    tulisK(c, tanya ? 'beban = SIL' : k === 0 ? 'beban ringan' : 'beban berat', 150, 270, 14, tanya ? KUNING : ABU, 'center', 700)
    simbol(c, 'V', 'S', x0, 250, 15, PUTIH); simbol(c, 'V', 'R', x1, 250, 15, PUTIH)
  },
  ferranti(c, t) {
    const x0 = 40, x1 = 260
    c.strokeStyle = '#9a9ba3'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(x0, 90); c.lineTo(x1, 90); c.stroke()
    for (let i = 0; i < 5; i++) { const x = x0 + 20 + i * 45; c.strokeStyle = '#6b6c74'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(x, 90); c.lineTo(x, 106); c.stroke(); kapasitor(c, x, 118, 0.6, KUNING) }
    const p = halus((t % 5) / 2.5)
    for (let i = 0; i < 6; i++) { const x = x0 + (i * (x1 - x0)) / 5, h = 60; if (i < 5) { c.fillStyle = '#3a3a3e'; c.beginPath(); c.roundRect(x - 9, 250 - h, 18, h, 5); c.fill() } else { c.setLineDash([4, 4]); c.strokeStyle = KUNING; c.lineWidth = 1.6; c.beginPath(); c.roundRect(x - 9, 250 - h - 30 * p, 18, h + 30 * p, 5); c.stroke(); c.setLineDash([]) } }
    tulisK(c, 'tegangan sepanjang saluran', 150, 280, 13, ABU); tulisK(c, 'beban nol', x1, 76, 13, ABU, 'right'); tulisK(c, '?', x1, 226, 20, KUNING, 'center', 800)
  },
  duapertiga(c, t) {
    const x0 = 40, x1 = 260, y = 120
    c.strokeStyle = '#9a9ba3'; c.lineWidth = 3; c.beginPath(); c.moveTo(x0, y); c.lineTo(x1, y); c.stroke()
    c.fillStyle = '#3a3a3e'; c.fillRect(14, y - 16, 26, 32)
    for (let i = 1; i <= 8; i++) { const x = x0 + (i * (x1 - x0)) / 8 - 6; c.strokeStyle = '#6b6c74'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + 14); c.stroke(); c.fillStyle = '#3a3a3e'; c.beginPath(); c.arc(x, y + 20, 6, 0, 6.283); c.fill() }
    const u = 0.5 - 0.5 * Math.cos(t * 0.9), x = x0 + (x1 - x0) * u
    kapasitor(c, x, y - 34, 1.1, KUNING); c.strokeStyle = KUNING; c.lineWidth = 1.4; c.setLineDash([3, 3]); c.beginPath(); c.moveTo(x, y - 20); c.lineTo(x, y); c.stroke(); c.setLineDash([])
    tulisK(c, '?', x, y - 56, 20, KUNING, 'center', 800); tulisK(c, 'beban merata', 150, 200, 14, ABU)
  },
  segitiga(c, t) {
    const ox = 50, oy = 230, P = 180, q1 = 135, p = halus((t % 5) / 2), q = q1 - 76 * p
    c.setLineDash([5, 5]); c.strokeStyle = ABU; c.lineWidth = 1.2; c.beginPath(); c.moveTo(ox, oy); c.lineTo(ox + P, oy - q1); c.stroke(); c.setLineDash([])
    c.lineWidth = 4; c.lineCap = 'round'; c.strokeStyle = KUNING; c.beginPath(); c.moveTo(ox, oy); c.lineTo(ox + P, oy); c.stroke()
    c.strokeStyle = PUTIH; c.beginPath(); c.moveTo(ox + P, oy); c.lineTo(ox + P, oy - q); c.stroke(); c.strokeStyle = '#d1d1d6'; c.lineWidth = 3; c.beginPath(); c.moveTo(ox, oy); c.lineTo(ox + P, oy - q); c.stroke()
    c.strokeStyle = HIJAU; c.lineWidth = 5; c.beginPath(); c.moveTo(ox + P + 14, oy - q1); c.lineTo(ox + P + 14, oy - q); c.stroke()
    simbol(c, 'P', '', ox + P / 2, oy + 24, 17, KUNING); simbol(c, 'Q', '', ox + P - 12, oy - q / 2 + 6, 17, PUTIH, 'right'); simbol(c, 'S', '', ox + P / 2 - 10, oy - q / 2 - 8, 17, '#d1d1d6', 'right'); simbol(c, 'Q', 'C', ox + P + 24, oy - (q1 + q) / 2 + 6, 16, HIJAU, 'left')
    tulisK(c, 'cos φ: 0,8 → 0,95', 150, 50, 14, ABU)
  },
  trafo(c, t) {
    for (let i = 0; i < 40; i++) { const x = 22 + (i % 10) * 28, y = 46 + Math.floor(i / 10) * 30, on = Math.sin(t * 1.3 + i * 2.17) > 0.35; rumah(c, x, y, 17, on ? 1 : 0.05) }
    tulisK(c, '+ 40 rumah lagi', 278, 170, 12.5, ABU, 'right')
    trafo(c, 150, 226, 1.3); tulisK(c, '? kVA', 150, 286, 16, KUNING, 'center', 800)
  },
  loop(c, t) {
    const y = 90, x0 = 40, x1 = 260, w = (x1 - x0) / 4, u = t % 6, gangguan = u > 1.5
    c.fillStyle = '#3a3a3e'; c.beginPath(); c.roundRect(8, y - 18, 28, 36, 6); c.fill()
    for (let s = 0; s < 4; s++) {
      const a = x0 + s * w, on = !gangguan
      c.strokeStyle = on ? KUNING : '#3a3a3e'; c.lineWidth = 3; c.beginPath(); c.moveTo(a + 4, y); c.lineTo(a + w - 4, y); c.stroke()
      for (let r = 0; r < 2; r++) rumah(c, a + 14 + r * 27, y + 50, 17, on)
    }
    if (gangguan) { const gx = x0 + w * 1.5; c.fillStyle = MERAH; c.beginPath(); c.moveTo(gx + 5, y - 36); c.lineTo(gx - 5, y - 14); c.lineTo(gx + 2, y - 14); c.lineTo(gx - 5, y - 1); c.lineTo(gx + 9, y - 21); c.lineTo(gx + 2, y - 21); c.closePath(); c.fill() }
    c.setLineDash([5, 5]); c.strokeStyle = '#6b6c74'; c.lineWidth = 2; c.beginPath(); c.moveTo(x1, y); c.lineTo(x1 + 20, y); c.lineTo(x1 + 20, 200); c.lineTo(x0 - 20, 200); c.lineTo(x0 - 20, y + 30); c.stroke(); c.setLineDash([])
    chipK(c, 150, 200, 'NO', 1, { isi: '#3a3a3e', warna: PUTIH, besar: 13 })
    tulisK(c, 'SAIFI ?   SAIDI ?', 150, 262, 15, KUNING, 'center', 800)
  },
}
const el = useKanvas(W, H, (c, t) => GAMBAR[props.jenis](c, t))
</script>

<style scoped>
.qa-k { background: var(--kartu); border: 1px solid var(--garis); border-radius: 20px; padding: 10px 10px 12px; display: grid; justify-items: center; gap: 4px; animation: naik .6s cubic-bezier(.22,1,.36,1) both; }
.qa-k span { font: 600 15px 'Outfit', sans-serif; color: var(--kuning); text-align: center; }
</style>
