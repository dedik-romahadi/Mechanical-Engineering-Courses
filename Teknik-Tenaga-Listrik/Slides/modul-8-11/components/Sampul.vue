<!-- Sampul.vue — cover deck TTL Modul 8–11. Satu jaringan listrik bergiliran menampilkan isi deck:
     Transmisi (energi mengalir di saluran tegangan tinggi) → Model (saluran menjadi rangkaian π) →
     Kompensasi (kapasitor menaikkan tegangan ujung) → Distribusi (listrik sampai ke rumah). Tahap di kiri menyala serempak. -->
<template>
  <div class="sp">
    <div class="sp-kisi"></div>
    <canvas ref="el" class="sp-kv"></canvas>
    <header>
      <div class="sp-l"><img :src="logo" alt="Universitas Mercu Buana" /><span><b>Universitas Mercu Buana</b>Program Studi Teknik Mesin</span></div>
      <em>Teknik Tenaga Listrik</em>
    </header>
    <main>
      <div class="sp-tag"><i></i>Ringkasan Modul 8–11</div>
      <h1><span>Transmisi</span><span><small>sampai</small> <em>Distribusi</em></span></h1>
      <p>Mengirim listrik jauh dengan rugi kecil,<br>lalu membaginya sampai ke pelanggan.</p>
      <div class="sp-t">
        <div v-for="(n, i) in TAHAP_NAMA" :key="n" :class="{ on: i === tahap }"><b>{{ i + 8 }}</b>{{ n }}<u :style="{ width: i === tahap ? maju + '%' : 0 }"></u></div>
      </div>
      <div class="sp-a">Dedik Romahadi, S.T., M.Sc.</div>
    </main>
    <svg class="sp-rak" viewBox="0 0 980 14" aria-hidden="true"><path :d="rak" fill="#ffd60a" /></svg>
    <footer><span>Semester Gasal 2026/2027</span><div class="sp-b"><TombolPintasan /><TombolKamera terang /></div></footer>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useKanvas, halus, jepit, KUNING, HIJAU, MERAH } from '../lib/kanvas'
import logo from '../Logo/Logo-UMB.png'

const TAHAP_NAMA = ['Transmisi', 'Model', 'Kompensasi', 'Distribusi']
const TAHAP = 4.2, W = 620, H = 520, GY = 446, N = TAHAP_NAMA.length
const tahap = ref(0), maju = ref(0)
const rak = (() => { let d = 'M-24 14'; for (let x = -24; x < 1010; x += 12) d += `L${x} 8L${x + 2} 8L${x + 4} 1L${x + 8} 1L${x + 10} 8`; return d + 'V14Z' })()

// ---- geometri: menara A (dekat), menara B (jauh, lebih kecil), tiang distribusi, dua rumah ----
function menara(cx, s) {
  const h = 330 * s, top = GY - h, bw = 60 * s, tw = 9 * s, lv = [0.83, 0.7, 0.57], pj = [40, 58, 58].map((v) => v * s)
  const lebar = (y) => tw + ((bw - tw) * (y - top)) / h
  const lengan = lv.map((f, i) => ({ y: GY - h * f, p: pj[i] }))
  const ujung = []
  for (const sisi of [-1, 1]) for (const l of lengan) ujung.push([cx + sisi * l.p, l.y + 16 * s])
  return { cx, s, h, top, bw, tw, lebar, lengan, ujung }
}
const A = menara(236, 0.94), B = menara(432, 0.62)
const TIANG = { x: 548, top: GY - 158, arm: GY - 146 }
const RUMAH = [[506, 38], [586, 40]]
const KAWAT = A.ujung.map((p, i) => [p, B.ujung[i], 34 - (i % 3) * 4])
const DIST = [[B.ujung[2], [TIANG.x - 26, TIANG.arm], 16], [B.ujung[5], [TIANG.x + 26, TIANG.arm], 14]]
const titikKawat = ([a, b, sag], k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k + sag * 4 * k * (1 - k)]

const el = useKanvas(W, H, (c, t) => {
  const siklus = t / TAHAP, kini = Math.floor(siklus) % N, u = siklus % 1, dtk = u * TAHAP
  tahap.value = kini; maju.value = Math.round(u * 100)
  const sebelum = (kini + N - 1) % N, masuk = halus(dtk / 0.7), keluar = t > TAHAP ? 1 - halus(dtk / 0.5) : 0
  const kuat = (k) => (k === kini ? masuk : k === sebelum ? keluar : 0)

  // Tanah dan cahaya kota di kejauhan.
  const g = c.createLinearGradient(0, GY - 20, 0, H); g.addColorStop(0, 'rgba(255,214,10,0)'); g.addColorStop(0.2, 'rgba(255,214,10,.10)'); g.addColorStop(1, 'rgba(255,214,10,0)')
  c.fillStyle = g; c.fillRect(0, GY - 20, W, H - GY + 20)
  c.strokeStyle = 'rgba(255,214,10,.45)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(0, GY); c.lineTo(W, GY); c.stroke()

  for (const m of [B, A]) gambarMenara(c, m)
  gambarTiang(c, kuat(3))

  // Kawat transmisi + denyut energi (paling terang saat Transmisi dan Distribusi).
  const redup = 1 - 0.55 * kuat(1)
  for (const [i, k] of KAWAT.entries()) {
    c.strokeStyle = `rgba(214,215,222,${0.85 * redup})`; c.lineWidth = 1.6; c.beginPath()
    for (let j = 0; j <= 40; j++) { const p = titikKawat(k, j / 40); j ? c.lineTo(...p) : c.moveTo(...p) }
    c.stroke()
    for (let j = 0; j < 3; j++) denyut(c, titikKawat(k, (t * 0.32 + j / 3 + i * 0.07) % 1), redup * (0.55 + 0.45 * Math.max(kuat(0), kuat(3))))
  }
  for (const [i, k] of DIST.entries()) {
    c.strokeStyle = 'rgba(214,215,222,.8)'; c.lineWidth = 1.3; c.beginPath()
    for (let j = 0; j <= 20; j++) { const p = titikKawat(k, j / 20); j ? c.lineTo(...p) : c.moveTo(...p) }
    c.stroke()
    if (kuat(3) > 0) for (let j = 0; j < 2; j++) denyut(c, titikKawat(k, (t * 0.5 + j / 2 + i * 0.3) % 1), kuat(3))
  }
  gambarRumah(c, kuat(3), t)

  if (kuat(0) > 0) chip(c, 352, 120, 'Tegangan tinggi', kuat(0))
  if (kuat(1) > 0) gambarPi(c, kuat(1))
  if (kuat(2) > 0) gambarKompensasi(c, kuat(2), dtk, kini === 2)
  if (kuat(3) > 0) chip(c, 520, TIANG.top - 30, 'Ke pelanggan', kuat(3))
})

function gambarMenara(c, m) {
  const { cx, s, top, lebar, lengan } = m
  c.strokeStyle = '#9a9ba3'; c.lineWidth = 2.2 * s + 0.6; c.lineJoin = 'round'
  c.beginPath(); c.moveTo(cx - m.bw, GY); c.lineTo(cx - m.tw, top); c.lineTo(cx + m.tw, top); c.lineTo(cx + m.bw, GY); c.stroke()
  // Rangka silang.
  c.lineWidth = 1.1 * s + 0.3; c.strokeStyle = 'rgba(154,155,163,.8)'; c.beginPath()
  const n = 9
  for (let i = 0; i < n; i++) {
    const y0 = top + ((GY - top) * i) / n, y1 = top + ((GY - top) * (i + 1)) / n
    c.moveTo(cx - lebar(y0), y0); c.lineTo(cx + lebar(y1), y1); c.moveTo(cx + lebar(y0), y0); c.lineTo(cx - lebar(y1), y1)
    c.moveTo(cx - lebar(y1), y1); c.lineTo(cx + lebar(y1), y1)
  }
  c.stroke()
  // Lengan + isolator.
  for (const l of lengan) {
    const w = lebar(l.y)
    c.strokeStyle = '#9a9ba3'; c.lineWidth = 2 * s + 0.5; c.beginPath(); c.moveTo(cx - l.p, l.y); c.lineTo(cx + l.p, l.y); c.moveTo(cx - l.p, l.y); c.lineTo(cx - w, l.y + 14 * s); c.moveTo(cx + l.p, l.y); c.lineTo(cx + w, l.y + 14 * s); c.stroke()
    for (const sisi of [-1, 1]) {
      const x = cx + sisi * l.p
      c.strokeStyle = '#c7c8cf'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(x, l.y); c.lineTo(x, l.y + 16 * s); c.stroke()
      c.fillStyle = KUNING; for (let k = 1; k <= 3; k++) { c.beginPath(); c.ellipse(x, l.y + k * 4.2 * s, 3.6 * s, 1.5 * s, 0, 0, 6.283); c.fill() }
    }
  }
  // Kawat tanah di puncak.
  c.fillStyle = '#9a9ba3'; c.fillRect(cx - 3 * s, top - 10 * s, 6 * s, 10 * s)
}

function gambarTiang(c, a) {
  const { x, top, arm } = TIANG
  c.strokeStyle = '#8a7b62'; c.lineWidth = 5; c.beginPath(); c.moveTo(x, GY); c.lineTo(x, top); c.stroke()
  c.strokeStyle = '#9a9ba3'; c.lineWidth = 3; c.beginPath(); c.moveTo(x - 32, arm); c.lineTo(x + 32, arm); c.stroke()
  // Trafo distribusi di tiang.
  c.fillStyle = '#6b6c74'; c.beginPath(); c.roundRect(x - 13, arm + 18, 26, 30, 5); c.fill()
  c.fillStyle = `rgba(255,214,10,${0.35 + 0.65 * a})`; c.beginPath(); c.roundRect(x - 9, arm + 24, 18, 4, 2); c.fill()
}

function gambarRumah(c, a, t) {
  for (const [i, [x, w]] of RUMAH.entries()) {
    const h = w * 0.62, y = GY - h
    c.fillStyle = '#26262b'; c.strokeStyle = '#6b6c74'; c.lineWidth = 1.4
    c.beginPath(); c.rect(x - w / 2, y, w, h); c.fill(); c.stroke()
    c.beginPath(); c.moveTo(x - w / 2 - 5, y); c.lineTo(x, y - h * 0.62); c.lineTo(x + w / 2 + 5, y); c.closePath(); c.fillStyle = '#3a3a3e'; c.fill(); c.stroke()
    const nyala = a * (0.85 + 0.15 * Math.sin(t * 6 + i))
    for (const dx of [-0.24, 0.24]) {
      c.fillStyle = `rgba(255,214,10,${0.12 + 0.88 * nyala})`; c.fillRect(x + dx * w - 6, y + h * 0.25, 12, 11)
      if (nyala > 0.05) { c.shadowColor = KUNING; c.shadowBlur = 14 * nyala; c.fillRect(x + dx * w - 6, y + h * 0.25, 12, 11); c.shadowBlur = 0 }
    }
    // Sambungan rumah dari tiang.
    c.strokeStyle = `rgba(214,215,222,${0.35 + 0.5 * a})`; c.lineWidth = 1; c.beginPath(); c.moveTo(TIANG.x + (x < TIANG.x ? -12 : 12), TIANG.arm + 30); c.quadraticCurveTo((x + TIANG.x) / 2, y - 2, x, y - h * 0.3); c.stroke()
  }
}

function denyut(c, [x, y], a) {
  if (a <= 0.02) return
  c.save(); c.globalAlpha = a; c.fillStyle = KUNING; c.shadowColor = KUNING; c.shadowBlur = 12
  c.beginPath(); c.arc(x, y, 3.2, 0, 6.283); c.fill(); c.restore()
}

function chip(c, x, y, teks, a) {
  c.save(); c.globalAlpha = a; c.font = '700 14px Outfit, sans-serif'; const w = c.measureText(teks).width + 26
  c.fillStyle = KUNING; c.beginPath(); c.roundRect(x - w / 2, y - 14, w, 28, 14); c.fill()
  c.fillStyle = '#0a0a0a'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(teks, x, y + 1); c.restore()
}

// Saluran dimodelkan sebagai rangkaian π: R dan L seri, C/2 di kedua ujung.
function gambarPi(c, a) {
  const x0 = 262, x1 = 446, y0 = 250, y1 = 336
  c.save(); c.globalAlpha = a
  c.fillStyle = 'rgba(10,10,10,.92)'; c.strokeStyle = KUNING; c.lineWidth = 1.6; c.beginPath(); c.roundRect(x0 - 22, y0 - 40, x1 - x0 + 44, y1 - y0 + 62, 16); c.fill(); c.stroke()
  c.strokeStyle = '#f5f5f5'; c.lineWidth = 2.2; c.lineCap = 'round'; c.lineJoin = 'round'
  c.beginPath(); c.moveTo(x0, y0); c.lineTo(x0 + 44, y0)
  for (let i = 0; i < 6; i++) c.lineTo(x0 + 48 + i * 6, y0 + (i % 2 ? 7 : -7))
  c.lineTo(x0 + 86, y0); c.lineTo(x0 + 96, y0)
  for (let i = 0; i < 4; i++) c.arc(x0 + 103 + i * 13, y0, 6.5, Math.PI, 0)
  c.lineTo(x1, y0); c.stroke()
  c.beginPath(); c.moveTo(x0 - 10, y1); c.lineTo(x1 + 10, y1); c.stroke()
  for (const x of [x0 + 18, x1 - 18]) {
    c.beginPath(); c.moveTo(x, y0); c.lineTo(x, (y0 + y1) / 2 - 5); c.moveTo(x - 12, (y0 + y1) / 2 - 5); c.lineTo(x + 12, (y0 + y1) / 2 - 5)
    c.moveTo(x - 12, (y0 + y1) / 2 + 5); c.lineTo(x + 12, (y0 + y1) / 2 + 5); c.moveTo(x, (y0 + y1) / 2 + 5); c.lineTo(x, y1); c.stroke()
  }
  c.fillStyle = KUNING; for (const [x, y] of [[x0, y0], [x1, y0], [x0 - 10, y1], [x1 + 10, y1]]) { c.beginPath(); c.arc(x, y, 3.5, 0, 6.283); c.fill() }
  c.font = 'italic 700 17px "Times New Roman", serif'; c.textAlign = 'center'
  c.fillText('R', x0 + 63, y0 - 14); c.fillText('L', x0 + 122, y0 - 14)
  c.font = 'italic 700 15px "Times New Roman", serif'
  for (const x of [x0 + 18, x1 - 18]) c.fillText('C/2', x + (x < (x0 + x1) / 2 ? 24 : -24), (y0 + y1) / 2 + 5)
  c.font = '700 13px Outfit, sans-serif'; c.fillStyle = '#d1d1d6'; c.fillText('Model π', (x0 + x1) / 2, y1 + 18)
  c.restore()
}

// Kapasitor di ujung terima menaikkan tegangan: jarum bergerak dari rendah (merah) ke normal (hijau).
function gambarKompensasi(c, a, dtk, aktif) {
  const p = aktif ? halus((dtk - 0.8) / 1.6) : 1
  c.save(); c.globalAlpha = a
  // Bank kapasitor di dekat menara B.
  for (let i = 0; i < 3; i++) {
    const x = 478 + i * 15, y = GY - 36
    c.fillStyle = '#c7c8cf'; c.beginPath(); c.roundRect(x - 6, y, 12, 32, 4); c.fill()
    c.fillStyle = KUNING; c.fillRect(x - 6, y + 9, 12, 3); c.fillRect(x - 6, y + 17, 12, 3)
  }
  c.strokeStyle = 'rgba(214,215,222,.8)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(B.ujung[5][0], B.ujung[5][1]); c.quadraticCurveTo(500, 370, 493, GY - 36); c.stroke()
  // Pengukur tegangan ujung terima.
  const gx = 524, gy = 150, r = 50
  c.fillStyle = 'rgba(10,10,10,.92)'; c.strokeStyle = KUNING; c.lineWidth = 1.6; c.beginPath(); c.roundRect(gx - r - 22, gy - r - 14, 2 * r + 44, r + 70, 14); c.fill(); c.stroke()
  const sudut = (v) => Math.PI + ((v - 0.85) / 0.2) * Math.PI
  c.lineWidth = 8; c.lineCap = 'butt'
  c.strokeStyle = MERAH; c.beginPath(); c.arc(gx, gy, r - 8, sudut(0.85), sudut(0.95)); c.stroke()
  c.strokeStyle = HIJAU; c.beginPath(); c.arc(gx, gy, r - 8, sudut(0.95), sudut(1.05)); c.stroke()
  const v = 0.9 + 0.1 * p, s = sudut(v)
  c.strokeStyle = '#f5f5f5'; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); c.moveTo(gx, gy); c.lineTo(gx + (r - 14) * Math.cos(s), gy + (r - 14) * Math.sin(s)); c.stroke()
  c.fillStyle = '#f5f5f5'; c.beginPath(); c.arc(gx, gy, 4, 0, 6.283); c.fill()
  c.textAlign = 'center'; c.font = '600 12.5px Outfit, sans-serif'; c.fillStyle = '#d1d1d6'; c.fillText('Tegangan ujung', gx, gy + 24)
  c.font = '800 19px Outfit, sans-serif'; c.fillStyle = v > 0.95 ? HIJAU : MERAH; c.fillText(`${Math.round(v * 100)} %`, gx, gy + 46)
  c.restore()
}
</script>

<style scoped>
.sp { position: absolute; inset: 0; background: radial-gradient(620px 420px at 74% 48%, #26241a 0%, #121211 55%, #0a0a0a 100%); overflow: hidden; color: #f5f5f5; }
/* Kertas milimeter samar, memudar ke kiri. */
.sp-kisi { position: absolute; inset: 0; background-image: linear-gradient(rgba(255,214,10,.10) 1px, transparent 1px), linear-gradient(90deg, rgba(255,214,10,.10) 1px, transparent 1px); background-size: 35px 35px; -webkit-mask-image: linear-gradient(90deg, transparent 22%, #000 72%); mask-image: linear-gradient(90deg, transparent 22%, #000 72%); animation: sp-kisi 14s linear infinite; }
@keyframes sp-kisi { to { background-position: -35px 35px; } }
.sp-kv { position: absolute; right: -18px; top: 4px; width: 620px; height: 520px; }
header { position: absolute; left: 0; right: 0; top: 0; display: flex; justify-content: space-between; align-items: flex-start; }
.sp-l { display: flex; align-items: center; gap: 13px; padding: 14px 0 0 44px; } .sp-l img { height: 52px; } .sp-l span { font-size: 12.5px; line-height: 1.35; color: #a1a1a6; } .sp-l b { display: block; font-size: 15px; color: #fff; }
header em { font: 800 15px 'Outfit', sans-serif; letter-spacing: .03em; background: #ffd60a; color: #0a0a0a; padding: 12px 30px 12px 46px; clip-path: polygon(0 0, 100% 0, 100% 100%, 22px 100%); }
main { position: absolute; left: 44px; top: 92px; width: 520px; }
main > * { animation: sp-masuk .8s cubic-bezier(.22,1,.36,1) both; } main > :nth-child(2) { animation-delay: .1s; } main > :nth-child(3) { animation-delay: .2s; } main > :nth-child(4) { animation-delay: .3s; } main > :nth-child(5) { animation-delay: .4s; }
@keyframes sp-masuk { from { opacity: 0; transform: translateX(-26px); } }
.sp-tag { display: inline-flex; align-items: center; gap: 9px; font: 600 15px 'Outfit', sans-serif; color: #ffd60a; } .sp-tag i { width: 34px; height: 3px; background: #ffd60a; }
h1 { margin: 12px 0 14px !important; padding: 0 !important; border: 0 !important; color: #fff !important; font: 700 84px/.95 'Outfit', sans-serif !important; letter-spacing: -.045em; }
h1 span { display: block; white-space: nowrap; } h1 small { font-size: 34px; font-weight: 500; letter-spacing: -.02em; color: #d1d1d6; margin-right: 2px; } h1 em { font-style: normal; color: #ffd60a; }
main p { font-size: 19px; line-height: 1.45; color: #d1d1d6 !important; margin: 0 !important; }
.sp-t { display: flex; gap: 7px; margin-top: 24px; }
.sp-t div { position: relative; overflow: hidden; display: flex; align-items: center; gap: 9px; border: 1px solid #55555b; border-radius: 999px; padding: 6px 14px 6px 6px; font: 600 15px 'Outfit', sans-serif; color: #d1d1d6; background: rgba(10,10,10,.72); transition: border-color .3s, color .3s; }
.sp-t b { position: relative; z-index: 1; width: 29px; height: 29px; border-radius: 50%; display: grid; place-items: center; background: #3a3a3e; color: #fff; font-size: 14px; transition: all .3s; }
.sp-t u { position: absolute; left: 0; bottom: 0; height: 3px; background: #ffd60a; } .sp-t .on { border-color: #ffd60a; color: #fff; } .sp-t .on b { background: #ffd60a; color: #0a0a0a; }
.sp-a { margin-top: 24px; font-weight: 700; font-size: 16px; }
.sp-b { display: flex; gap: 8px; }
.sp-rak { position: absolute; left: 0; bottom: 33px; width: 100%; overflow: visible; animation: sp-rak .9s linear infinite; } @keyframes sp-rak { to { transform: translateX(-12px); } }
footer { position: absolute; left: 0; right: 0; bottom: 0; height: 34px; padding: 0 20px 0 44px; display: flex; align-items: center; justify-content: space-between; background: #ffd60a; color: #0a0a0a; font-size: 12.5px; font-weight: 700; }
</style>
