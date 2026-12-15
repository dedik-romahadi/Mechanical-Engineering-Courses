<!-- Penutup.vue — slide terakhir: satu balok melewati tiga tahap (Uji, Baca, Perbaiki), panah siklus "ulangi", lalu penutup.
     Warna tegangan memakai peta FEM yang sama dengan slide Baca Warna; ilustrasi, bukan hasil hitungan. -->
<template>
  <div class="pn">
    <div class="pn-baris">
      <div class="pn-k"><canvas ref="c1" class="pn-c" /><b><i>1</i>Uji</b><span>Potong jadi mesh, beri tumpuan dan beban, lalu hitung</span></div>
      <svg class="pn-p" viewBox="0 0 28 28" aria-hidden="true"><path d="M9 5l9 9-9 9" /></svg>
      <div class="pn-k"><canvas ref="c2" class="pn-c" /><b><i>2</i>Baca</b><span>Cari titik merah, cek kuat, kaku, dan tekuk</span></div>
      <svg class="pn-p" viewBox="0 0 28 28" aria-hidden="true"><path d="M9 5l9 9-9 9" /></svg>
      <div class="pn-k"><canvas ref="c3" class="pn-c" /><b><i>3</i>Perbaiki</b><span>Fillet, rusuk, bentuk, atau bahan, satu per satu</span></div>
    </div>

    <div class="pn-ulang">
      <svg viewBox="0 0 866 40" aria-hidden="true">
        <path id="pn-jalur" d="M731 3 C731 42 135 42 135 3" />
        <polygon points="128,12 135,1 142,12" />
        <circle r="4.5"><animateMotion dur="4.5s" repeatCount="indefinite" keyPoints="0;1" keyTimes="0;1" calcMode="linear"><mpath href="#pn-jalur" /></animateMotion></circle>
      </svg>
      <span>ulangi</span>
    </div>

    <div class="pn-tutup">
      <RodaGigi :a="18" :b="10" :sudut="-12" :periode="30" />
      <div><strong>Terima kasih</strong><small>Selamat berlatih di FreeCAD</small></div>
    </div>
  </div>
</template>

<script setup>
import { useKanvas, KUNING, HIJAU, MERAH, GARIS, BAJA, halus, jepit, petaFem, rgb } from '../lib/kanvas.js'
import RodaGigi from './RodaGigi.vue'

const W = 240, H = 120, X0 = 34, Y0 = 38, BL = 188, BT = 58, NX = 12, NY = 5, DUR = 7
const jeda = (t, a, b) => halus((t - a) / (b - a))

// Tegangan tiap sel: tinggi di pangkal (kiri) sisi tarik, sedang di sisi tekan, turun menjauhi tumpuan.
function tegangan(u, v) { return jepit(0.1 + 0.9 * Math.exp(-(u * u * 9 + v * v * 4)) + 0.5 * Math.exp(-(u * u * 9 + (1 - v) * (1 - v) * 4))) }

function tumpuan(c) {
  c.fillStyle = '#2b2b30'; c.fillRect(X0 - 9, Y0 - 8, 9, BT + 16)
  c.strokeStyle = '#6b6b72'; c.lineWidth = 1.2; c.beginPath()
  for (let y = Y0 - 6; y < Y0 + BT + 12; y += 8) { c.moveTo(X0 - 9, y + 6); c.lineTo(X0 - 15, y) }
  c.stroke()
}
function beban(c, t) {
  const g = Math.sin(t * 3.2) * 1.5
  c.strokeStyle = KUNING; c.fillStyle = KUNING; c.lineWidth = 2.2; c.lineCap = 'round'
  for (const x of [X0 + 90, X0 + 126, X0 + 162]) {
    c.beginPath(); c.moveTo(x, Y0 - 28 + g); c.lineTo(x, Y0 - 8 + g); c.stroke()
    c.beginPath(); c.moveTo(x - 5, Y0 - 12 + g); c.lineTo(x, Y0 - 3 + g); c.lineTo(x + 5, Y0 - 12 + g); c.closePath(); c.fill()
  }
}
function sel(c, kuat, alfa, tinggi) {
  const cw = BL / NX, ch = tinggi / NY
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
    c.fillStyle = rgb(petaFem(kuat(i / (NX - 1), j / (NY - 1))), 1, alfa)
    c.fillRect(X0 + i * cw - 0.3, Y0 + j * ch - 0.3, cw + 0.6, ch + 0.6)
  }
}

// 1 · Uji: mesh makin rapat.
const c1 = useKanvas(W, H, (c, t) => {
  const tt = t % DUR, p = jeda(tt, 0.4, 3.2), n = Math.round(3 + 9 * p), m = Math.round(2 + 3 * p)
  c.fillStyle = rgb(BAJA, 1, 1); c.fillRect(X0, Y0, BL, BT)
  c.strokeStyle = 'rgba(30,30,36,.75)'; c.lineWidth = 0.9; c.beginPath()
  for (let i = 1; i < n; i++) { const x = X0 + (BL * i) / n; c.moveTo(x, Y0); c.lineTo(x, Y0 + BT) }
  for (let j = 1; j < m; j++) { const y = Y0 + (BT * j) / m; c.moveTo(X0, y); c.lineTo(X0 + BL, y) }
  c.stroke(); c.strokeStyle = '#8e8e96'; c.lineWidth = 1.2; c.strokeRect(X0, Y0, BL, BT)
  tumpuan(c); beban(c, t)
})

// 2 · Baca: warna tegangan muncul, titik merah berdenyut.
const c2 = useKanvas(W, H, (c, t) => {
  const tt = t % DUR, a = jeda(tt, 0.3, 1.5)
  c.fillStyle = rgb(BAJA, 1, 1); c.fillRect(X0, Y0, BL, BT)
  sel(c, tegangan, a, BT)
  c.strokeStyle = '#8e8e96'; c.lineWidth = 1.2; c.strokeRect(X0, Y0, BL, BT)
  tumpuan(c); beban(c, t)
  const r = 7 + ((tt * 1.6) % 1) * 13
  c.save(); c.beginPath(); c.rect(X0, Y0, BL, BT); c.clip()
  c.strokeStyle = rgb([255, 92, 92], 1, a * (1 - ((tt * 1.6) % 1))); c.lineWidth = 2
  for (const y of [Y0 + 3, Y0 + BT - 3]) { c.beginPath(); c.arc(X0 + 6, y, r, 0, 6.2832); c.stroke() }
  c.restore()
  c.fillStyle = MERAH; c.globalAlpha = a; c.font = '700 10px Outfit, sans-serif'; c.textAlign = 'left'; c.fillText('σ maks', X0 + 2, Y0 + BT + 15); c.globalAlpha = 1
})

// 3 · Perbaiki: rusuk tumbuh di bawah, tegangan turun, tanda aman muncul.
const c3 = useKanvas(W, H, (c, t) => {
  const tt = t % DUR, p = jeda(tt, 0.6, 3.4), ok = jeda(tt, 3.4, 4.2), rusuk = 15 * p
  c.fillStyle = rgb(BAJA, 1, 1); c.fillRect(X0, Y0, BL, BT)
  sel(c, (u, v) => tegangan(u, v) * (1 - 0.55 * p), 1, BT)
  c.fillStyle = '#c9c9cf'; c.fillRect(X0, Y0 + BT, BL, rusuk)
  c.strokeStyle = KUNING; c.lineWidth = 1.6; c.strokeRect(X0, Y0 + BT, BL, rusuk)
  c.strokeStyle = '#8e8e96'; c.lineWidth = 1.2; c.strokeRect(X0, Y0, BL, BT)
  tumpuan(c); beban(c, t)
  if (ok > 0) {
    c.globalAlpha = ok; c.fillStyle = HIJAU; c.beginPath(); c.arc(X0 + BL + 4, Y0 - 10, 10 * (0.6 + 0.4 * ok), 0, 6.2832); c.fill()
    c.strokeStyle = '#06210f'; c.lineWidth = 2.2; c.beginPath(); c.moveTo(X0 + BL - 0.5, Y0 - 10); c.lineTo(X0 + BL + 2.5, Y0 - 7); c.lineTo(X0 + BL + 8.5, Y0 - 14); c.stroke(); c.globalAlpha = 1
  }
})
</script>

<style scoped>
.pn { display: flex; flex-direction: column; align-items: stretch; margin-top: 14px; width: 100%; }
.pn-baris { display: grid; grid-template-columns: 1fr 28px 1fr 28px 1fr; align-items: center; }
.pn-k { background: var(--kartu); border: 1px solid var(--garis); border-radius: 20px; padding: 10px 16px 14px; display: grid; gap: 3px; justify-items: center; text-align: center; animation: naik .6s cubic-bezier(.22,1,.36,1) both; }
.pn-baris > .pn-k:nth-of-type(2) { animation-delay: .2s; } .pn-baris > .pn-k:nth-of-type(3) { animation-delay: .4s; }
.pn-c { width: 100%; max-width: 240px; aspect-ratio: 240 / 120; }
.pn-k b { display: flex; align-items: center; gap: 9px; font: 700 23px 'Outfit', sans-serif; color: #fff; }
.pn-k i { width: 28px; height: 28px; border-radius: 50%; background: var(--kuning); color: var(--hitam); display: grid; place-items: center; font: 800 16px 'Outfit', sans-serif; font-style: normal; }
.pn-k span { font-size: 14px; line-height: 1.4; color: var(--abu); }
.pn-p { width: 28px; height: 28px; fill: none; stroke: var(--kuning); stroke-width: 3; stroke-linecap: round; stroke-linejoin: round; animation: pn-dorong 1.4s ease-in-out infinite; }
@keyframes pn-dorong { 0%, 100% { transform: translateX(-2px); opacity: .55; } 50% { transform: translateX(3px); opacity: 1; } }
.pn-ulang { position: relative; height: 40px; margin-top: 2px; animation: masuk .6s .7s both; }
.pn-ulang svg { width: 100%; height: 40px; overflow: visible; }
.pn-ulang path { fill: none; stroke: var(--kuning); stroke-width: 2.2; stroke-dasharray: 3 7; stroke-linecap: round; opacity: .8; }
.pn-ulang polygon, .pn-ulang circle { fill: var(--kuning); }
.pn-ulang span { position: absolute; left: 50%; top: 18px; transform: translateX(-50%); padding: 1px 13px; border-radius: 999px; background: var(--kuning); color: var(--hitam); font: 700 13px/1.5 'Outfit', sans-serif; }
.pn-tutup { display: flex; align-items: center; justify-content: center; gap: 22px; margin-top: 6px; animation: masuk .7s 1s both; }
.pn-tutup :deep(svg) { width: 118px; }
.pn-tutup strong { display: block; font: 800 40px/1.05 'Outfit', sans-serif; color: var(--kuning); letter-spacing: -.01em; }
.pn-tutup small { display: block; margin-top: 3px; font-size: 15px; color: var(--abu); }
</style>
