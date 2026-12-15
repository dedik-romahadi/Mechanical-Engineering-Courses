<!-- Sampul.vue — cover deck. Sepasang roda gigi 3D menjalani isi deck: Uji (mesh) → Baca (kontur tegangan)
     → Perbaiki (lubang peringan terbuka), digilir garis pemindai. Tahap di kiri menyala bersamaan.
     Tegangan adalah ilustrasi: tertinggi di kaki gigi yang sedang menekan gigi pasangannya. -->
<template>
  <div class="sp">
    <div class="sp-kisi"></div>
    <canvas ref="el" class="sp-kv"></canvas>
    <header>
      <div class="sp-l"><img :src="logo" alt="Universitas Mercu Buana" /><span><b>Universitas Mercu Buana</b>Program Studi Teknik Mesin</span></div>
      <em>Pemodelan CAD</em>
    </header>
    <main>
      <div class="sp-tag"><i></i>Ringkasan Modul 8–10</div>
      <h1><span>Simulasi</span><span><small>sampai</small> <em>Optimasi</em></span></h1>
      <p>Uji di komputer, baca hasilnya,<br>perbaiki desainnya.</p>
      <div class="sp-t">
        <div v-for="(n, i) in ['Uji', 'Baca', 'Perbaiki']" :key="n" :class="{ on: i === tahap }"><b>{{ i + 8 }}</b>{{ n }}<u :style="{ width: i === tahap ? maju + '%' : 0 }"></u></div>
      </div>
      <div class="sp-a">Dedik Romahadi, S.T., M.Sc.</div>
    </main>
    <svg class="sp-rak" viewBox="0 0 980 14" aria-hidden="true"><path :d="rak" fill="#ffd60a" /></svg>
    <footer><span>Semester Gasal 2026/2027</span><div class="sp-b"><TombolJendela terang /><TombolKamera terang /></div></footer>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useKanvas, petaFem, halus, jepit, campur, rgb, KUNING } from '../lib/kanvas'
import logo from '../Logo/Logo-UMB.png'

const TAHAP = 4.2, W = 620, H = 520
const tahap = ref(0), maju = ref(0)
const rak = (() => { let d = 'M-24 14'; for (let x = -24; x < 1010; x += 12) d += `L${x} 8L${x + 2} 8L${x + 4} 1L${x + 8} 1L${x + 10} 8`; return d + 'V14Z' })()

// ---- geometri roda gigi: modul gigi sama, jadi keduanya benar-benar berkait ----
const M = 17, TEBAL = 46, PI2 = Math.PI * 2
function roda(n, x, y, lubang) {
  const rp = (M * n) / 2, g = { n, x, y, rp, ra: rp + M * 0.95, rf: rp - M * 1.15, rb: rp * 0.2, lubang, tepi: [], sel: [] }
  const p = PI2 / n, akar = [-0.34, -0.12, 0.12, 0.34], ujung = [-0.17, -0.06, 0.06, 0.17], cincin = n > 12 ? 7 : 4
  for (let i = 0; i < n; i++) {
    for (const [a, r] of [[-0.5, g.rf], [-0.34, g.rf], [-0.17, g.ra], [0.17, g.ra], [0.34, g.rf]]) g.tepi.push([(i + a) * p, r])
    const s = [-0.5, ...akar, 0.5]
    for (let k = 0; k < 5; k++) for (let j = 0; j < cincin; j++) {
      const r0 = g.rb + ((g.rf - g.rb) * j) / cincin, r1 = g.rb + ((g.rf - g.rb) * (j + 1)) / cincin
      g.sel.push([[(i + s[k]) * p, r0], [(i + s[k + 1]) * p, r0], [(i + s[k + 1]) * p, r1], [(i + s[k]) * p, r1]])
    }
    for (let k = 0; k < 3; k++) for (let j = 0; j < 2; j++) {
      const t = (q, u) => [(i + akar[q] + (ujung[q] - akar[q]) * u) * p, g.rf + (g.ra - g.rf) * u]
      g.sel.push([t(k, j / 2), t(k + 1, j / 2), t(k + 1, (j + 1) / 2), t(k, (j + 1) / 2)])
    }
  }
  return g
}
const A = roda(18, 0, 0, true), SUDUT = 2.5, JARAK = (M * 28) / 2
const B = roda(10, Math.cos(SUDUT) * JARAK, Math.sin(SUDUT) * JARAK, false)

const el = useKanvas(W, H, (ctx, t) => {
  const siklus = t / TAHAP, kini = Math.floor(siklus) % 3, u = siklus % 1
  tahap.value = kini; maju.value = Math.round(u * 100)
  const sebelum = (kini + 2) % 3, pindai = jepit((u * TAHAP) / 1.25), xPindai = -30 + halus(pindai) * (W + 60)
  const buka = kini === 2 ? halus((u * TAHAP - 0.9) / 1.1) : kini === 0 && t > TAHAP ? 1 - halus((u * TAHAP) / 0.7) : 0
  // Kamera: menoleh perlahan; putaran gigi saling berlawanan sesuai perbandingan jumlah gigi.
  const yaw = -0.5 + 0.16 * Math.sin(t * 0.45), tunduk = 0.26 + 0.05 * Math.sin(t * 0.33), cy = Math.cos(yaw), sy = Math.sin(yaw), cx = Math.cos(tunduk), sx = Math.sin(tunduk)
  const putar = t * 0.22
  const ke = (x, y, z) => { const X = x * cy + z * sy, Z = -x * sy + z * cy, Y = y * cx - Z * sx, D = y * sx + Z * cx, f = 1080 / (1150 - D); return [376 + X * f, 232 + Y * f, D] }
  const arah = (nx, ny, nz) => { const Z = -nx * sy + nz * cy; return ny * sx + Z * cx }
  const gigi = [[B, -putar * 1.8 + SUDUT + Math.PI + Math.PI / 10 + 1.8 * ((SUDUT % (PI2 / 18))), [214, 215, 222]], [A, putar, [255, 214, 10]]]
  const kilau = 372 + Math.sin(t * 0.7) * 330

  const tegangan = (g, a, r, fasa) => {
    const hub = g === A ? SUDUT : SUDUT + Math.PI, d = Math.atan2(Math.sin(a + fasa - hub), Math.cos(a + fasa - hub)), lengkung = Math.exp(-(((d * g.rp) / 34) ** 2))
    return 0.1 + 0.95 * lengkung * Math.exp(-(((r - g.rf) / 26) ** 2)) + 0.5 * Math.exp(-((r - g.rb) / 20)) + 0.28 * Math.exp(-(((d * g.rp) / 90) ** 2)) * jepit(r / g.rf)
  }
  const mode = (x) => (x < xPindai ? kini : t < TAHAP && kini === 0 ? 2 : sebelum)
  const cat = (g, dasar, a, r, fasa, x, y, terang) => {
    const m = mode(x), s = 0.2 * Math.exp(-(((x + y * 0.35 - kilau) / 70) ** 2))
    if (m === 0) return [rgb([196, 198, 206], terang * (0.82 + s)), 'rgba(10,10,10,.72)']
    if (m === 1) return [rgb(petaFem(tegangan(g, a, r, fasa)), terang * (0.94 + s * 0.6)), null]
    return [rgb(campur(dasar, [255, 255, 255], s * 1.6), terang * 0.92), null]
  }
  const titik = (g, a, r, z, fasa) => ke(g.x + r * Math.cos(a + fasa), g.y + r * Math.sin(a + fasa), z)
  const isi = (p, warna, garis) => { ctx.beginPath(); p.forEach((q, i) => (i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]))); ctx.closePath(); ctx.fillStyle = warna; ctx.fill(); ctx.strokeStyle = garis || warna; ctx.lineWidth = garis ? 0.9 : 0.8; ctx.stroke() }

  // Bayangan lembut di lantai.
  ctx.save(); ctx.translate(372, 492); ctx.scale(1, 0.09); const b = ctx.createRadialGradient(0, 0, 10, 0, 0, 230); b.addColorStop(0, 'rgba(0,0,0,.75)'); b.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = b; ctx.fillRect(-240, -240, 480, 480); ctx.restore()

  // 1) dinding luar yang menghadap kamera, dari yang terjauh.
  const dinding = []
  for (const [g, f, w] of gigi) for (let i = 0; i < g.tepi.length; i++) {
    const [a0, r0] = g.tepi[i], [a1, r1] = g.tepi[(i + 1) % g.tepi.length], p0 = [r0 * Math.cos(a0 + f), r0 * Math.sin(a0 + f)], p1 = [r1 * Math.cos(a1 + f), r1 * Math.sin(a1 + f)]
    const l = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]), nx = (p1[1] - p0[1]) / l, ny = -(p1[0] - p0[0]) / l, h = arah(nx, ny, 0)
    if (h <= 0) continue
    const q = [ke(g.x + p0[0], g.y + p0[1], TEBAL / 2), ke(g.x + p1[0], g.y + p1[1], TEBAL / 2), ke(g.x + p1[0], g.y + p1[1], -TEBAL / 2), ke(g.x + p0[0], g.y + p0[1], -TEBAL / 2)]
    const c = cat(g, w, (a0 + (a1 < a0 ? a1 + PI2 : a1)) / 2, (r0 + r1) / 2, f, q[0][0], q[0][1], 0.34 + 0.42 * jepit(0.5 - 0.5 * ny + 0.35 * nx))
    dinding.push([q[2][2] + q[0][2], q, c])
  }
  dinding.sort((p, q) => p[0] - q[0]).forEach(([, q, c]) => isi(q, ...c))

  // 2) muka depan, lalu lubang dipotong dan dinding dalamnya digambar.
  for (const [g, f, w] of gigi) {
    for (const s of g.sel) { const p = s.map(([a, r]) => titik(g, a, r, TEBAL / 2, f)), a = (s[0][0] + s[1][0]) / 2, r = (s[0][1] + s[2][1]) / 2; isi(p, ...cat(g, w, a, r, f, (p[0][0] + p[2][0]) / 2, (p[0][1] + p[2][1]) / 2, 1)) }
    // Alur melingkar pada muka roda.
    for (const k of [0.36, 0.88]) { ctx.beginPath(); for (let i = 0; i <= 60; i++) { const q = titik(g, (i / 60) * PI2, g.rf * k, TEBAL / 2, 0); i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]) } ctx.strokeStyle = 'rgba(10,10,10,.4)'; ctx.lineWidth = 1.6; ctx.stroke() }
    const bolong = [[0, 0, g.rb]]
    if (g.lubang && buka > 0.02) for (let i = 0; i < 6; i++) { const a = (i / 6) * PI2 + f; bolong.push([g.rf * 0.62 * Math.cos(a), g.rf * 0.62 * Math.sin(a), g.rf * 0.185 * buka]) }
    for (const [x, y, r] of bolong) {
      const n = 30, lingkar = (z) => Array.from({ length: n }, (_, i) => ke(g.x + x + r * Math.cos((i / n) * PI2), g.y + y + r * Math.sin((i / n) * PI2), z)), d = lingkar(TEBAL / 2), l = lingkar(-TEBAL / 2)
      const jalur = () => { ctx.beginPath(); d.forEach((q, i) => (i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]))); ctx.closePath() }
      ctx.save(); ctx.globalCompositeOperation = 'destination-out'; jalur(); ctx.fillStyle = '#000'; ctx.fill(); ctx.restore()
      ctx.save(); jalur(); ctx.clip()
      for (let i = 0; i < n; i++) { const a = ((i + 0.5) / n) * PI2, h = arah(-Math.cos(a), -Math.sin(a), 0); if (h <= 0) continue; const j = (i + 1) % n; isi([d[i], d[j], l[j], l[i]], rgb(mode(d[i][0]) === 2 ? w : [150, 151, 160], 0.28 + 0.5 * h)) }
      ctx.restore(); jalur(); ctx.strokeStyle = 'rgba(10,10,10,.65)'; ctx.lineWidth = 1.4; ctx.stroke()
    }
  }
  // 3) garis pemindai.
  if (pindai > 0 && pindai < 1) { ctx.globalAlpha = Math.sin(pindai * Math.PI) ** 0.4; ctx.strokeStyle = KUNING; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(xPindai, 34); ctx.lineTo(xPindai, 486); ctx.stroke(); ctx.fillStyle = KUNING; for (const [y, s] of [[34, 1], [486, -1]]) { ctx.beginPath(); ctx.moveTo(xPindai - 8, y - 5 * s); ctx.lineTo(xPindai + 8, y - 5 * s); ctx.lineTo(xPindai, y + 9 * s); ctx.fill() } ctx.globalAlpha = 1 }
})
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
main { position: absolute; left: 44px; top: 92px; width: 470px; }
main > * { animation: sp-masuk .8s cubic-bezier(.22,1,.36,1) both; } main > :nth-child(2) { animation-delay: .1s; } main > :nth-child(3) { animation-delay: .2s; } main > :nth-child(4) { animation-delay: .3s; } main > :nth-child(5) { animation-delay: .4s; }
@keyframes sp-masuk { from { opacity: 0; transform: translateX(-26px); } }
.sp-tag { display: inline-flex; align-items: center; gap: 9px; font: 600 15px 'Outfit', sans-serif; color: #ffd60a; } .sp-tag i { width: 34px; height: 3px; background: #ffd60a; }
h1 { margin: 12px 0 14px !important; padding: 0 !important; border: 0 !important; color: #fff !important; font: 700 84px/.95 'Outfit', sans-serif !important; letter-spacing: -.045em; }
h1 span { display: block; white-space: nowrap; } h1 small { font-size: 34px; font-weight: 500; letter-spacing: -.02em; color: #d1d1d6; margin-right: 2px; } h1 em { font-style: normal; color: #ffd60a; }
main p { font-size: 19px; line-height: 1.45; color: #d1d1d6 !important; margin: 0 !important; }
.sp-t { display: flex; gap: 9px; margin-top: 24px; }
.sp-t div { position: relative; overflow: hidden; display: flex; align-items: center; gap: 9px; border: 1px solid #55555b; border-radius: 999px; padding: 6px 18px 6px 7px; font: 600 16px 'Outfit', sans-serif; color: #d1d1d6; background: rgba(10,10,10,.72); transition: border-color .3s, color .3s; }
.sp-t b { position: relative; z-index: 1; width: 29px; height: 29px; border-radius: 50%; display: grid; place-items: center; background: #3a3a3e; color: #fff; font-size: 14px; transition: all .3s; }
.sp-t u { position: absolute; left: 0; bottom: 0; height: 3px; background: #ffd60a; } .sp-t .on { border-color: #ffd60a; color: #fff; } .sp-t .on b { background: #ffd60a; color: #0a0a0a; }
.sp-a { margin-top: 24px; font-weight: 700; font-size: 16px; }
.sp-b { display: flex; gap: 8px; }
.sp-rak { position: absolute; left: 0; bottom: 33px; width: 100%; overflow: visible; animation: sp-rak .9s linear infinite; } @keyframes sp-rak { to { transform: translateX(-12px); } }
footer { position: absolute; left: 0; right: 0; bottom: 0; height: 34px; padding: 0 20px 0 44px; display: flex; align-items: center; justify-content: space-between; background: #ffd60a; color: #0a0a0a; font-size: 12.5px; font-weight: 700; }
</style>
