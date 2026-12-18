// Gambar bersama deck TTL Modul 8–11: menara, kawat berandongan, denyut energi, rumah, trafo, kapasitor, plot.
import { KUNING, PUTIH, ABU, GARIS, fx } from './kanvas'

export const BAJA_M = '#9a9ba3'

// Menara rangka: cx, tanah gy, skala s. Mengembalikan titik gantung konduktor (kiri lalu kanan, atas ke bawah).
export function menara(c, cx, gy, s = 1, { warna = BAJA_M } = {}) {
  const h = 330 * s, top = gy - h, bw = 60 * s, tw = 9 * s, lv = [0.83, 0.7, 0.57], pj = [40, 58, 58].map((v) => v * s)
  const lebar = (y) => tw + ((bw - tw) * (y - top)) / h
  c.save(); c.lineJoin = 'round'; c.lineCap = 'round'
  c.strokeStyle = warna; c.lineWidth = 2.2 * s + 0.6
  c.beginPath(); c.moveTo(cx - bw, gy); c.lineTo(cx - tw, top); c.lineTo(cx + tw, top); c.lineTo(cx + bw, gy); c.stroke()
  c.lineWidth = 1.1 * s + 0.3; c.globalAlpha = 0.8; c.beginPath()
  for (let i = 0, n = 9; i < n; i++) {
    const y0 = top + ((gy - top) * i) / n, y1 = top + ((gy - top) * (i + 1)) / n
    c.moveTo(cx - lebar(y0), y0); c.lineTo(cx + lebar(y1), y1); c.moveTo(cx + lebar(y0), y0); c.lineTo(cx - lebar(y1), y1)
    c.moveTo(cx - lebar(y1), y1); c.lineTo(cx + lebar(y1), y1)
  }
  c.stroke(); c.globalAlpha = 1
  const ujung = []
  lv.forEach((f, i) => {
    const y = gy - h * f, p = pj[i], w = lebar(y)
    c.strokeStyle = warna; c.lineWidth = 2 * s + 0.5; c.beginPath(); c.moveTo(cx - p, y); c.lineTo(cx + p, y); c.moveTo(cx - p, y); c.lineTo(cx - w, y + 14 * s); c.moveTo(cx + p, y); c.lineTo(cx + w, y + 14 * s); c.stroke()
    for (const k of [-1, 1]) {
      const x = cx + k * p
      c.strokeStyle = '#c7c8cf'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + 16 * s); c.stroke()
      c.fillStyle = KUNING; for (let j = 1; j <= 3; j++) { c.beginPath(); c.ellipse(x, y + j * 4.2 * s, 3.6 * s, 1.5 * s, 0, 0, 6.283); c.fill() }
    }
  })
  c.fillStyle = warna; c.fillRect(cx - 3 * s, top - 10 * s, 6 * s, 10 * s)
  c.restore()
  for (const k of [-1, 1]) lv.forEach((f, i) => ujung.push([cx + k * pj[i], gy - h * f + 16 * s]))
  return ujung
}

// Titik pada kawat berandongan (parabola) dari a ke b dengan andongan sag, k = 0..1.
export const titikKawat = (a, b, sag, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k + sag * 4 * k * (1 - k)]

export function kawat(c, a, b, sag, { warna = 'rgba(214,215,222,.85)', tebal = 1.6, n = 40 } = {}) {
  c.strokeStyle = warna; c.lineWidth = tebal; c.beginPath()
  for (let j = 0; j <= n; j++) { const p = titikKawat(a, b, sag, j / n); j ? c.lineTo(...p) : c.moveTo(...p) }
  c.stroke()
}

export function denyut(c, [x, y], a = 1, r = 3.2, warna = KUNING) {
  if (a <= 0.02) return
  c.save(); c.globalAlpha = Math.min(1, a); c.fillStyle = warna; c.shadowColor = warna; c.shadowBlur = 12
  c.beginPath(); c.arc(x, y, r, 0, 6.283); c.fill(); c.restore()
}

// Rumah: x tengah, gy tanah, w lebar, nyala 0..1.
export function rumah(c, x, gy, w, nyala = 0) {
  const h = w * 0.62, y = gy - h
  c.fillStyle = '#26262b'; c.strokeStyle = '#6b6c74'; c.lineWidth = 1.3
  c.beginPath(); c.rect(x - w / 2, y, w, h); c.fill(); c.stroke()
  c.beginPath(); c.moveTo(x - w / 2 - 4, y); c.lineTo(x, y - h * 0.62); c.lineTo(x + w / 2 + 4, y); c.closePath(); c.fillStyle = '#3a3a3e'; c.fill(); c.stroke()
  const s = Math.max(6, w * 0.2)
  for (const dx of [-0.24, 0.24]) {
    c.fillStyle = `rgba(255,214,10,${0.1 + 0.9 * nyala})`
    if (nyala > 0.05) { c.shadowColor = KUNING; c.shadowBlur = 12 * nyala }
    c.fillRect(x + dx * w - s / 2, y + h * 0.25, s, s * 0.9); c.shadowBlur = 0
  }
}

// Trafo: kotak abu dengan dua lilitan; label opsional di bawah.
export function trafo(c, x, y, s = 1, label = '') {
  c.fillStyle = '#4a4a50'; c.strokeStyle = '#8e8e96'; c.lineWidth = 1.2
  c.beginPath(); c.roundRect(x - 18 * s, y - 20 * s, 36 * s, 40 * s, 6 * s); c.fill(); c.stroke()
  c.strokeStyle = KUNING; c.lineWidth = 1.8 * s
  for (const k of [-1, 1]) { c.beginPath(); c.arc(x + k * 6 * s, y, 8 * s, 0, 6.283); c.stroke() }
  if (label) tulisK(c, label, x, y + 36 * s, 12.5, ABU)
}

// Kapasitor (dua pelat) dengan kaki atas-bawah.
export function kapasitor(c, x, y, s = 1, warna = PUTIH) {
  c.strokeStyle = warna; c.lineWidth = 2.2 * s; c.lineCap = 'round'
  c.beginPath(); c.moveTo(x, y - 14 * s); c.lineTo(x, y - 4 * s); c.moveTo(x - 11 * s, y - 4 * s); c.lineTo(x + 11 * s, y - 4 * s)
  c.moveTo(x - 11 * s, y + 4 * s); c.lineTo(x + 11 * s, y + 4 * s); c.moveTo(x, y + 4 * s); c.lineTo(x, y + 14 * s); c.stroke()
}

export function tulisK(c, s, x, y, besar = 13, warna = PUTIH, rata = 'center', tebal = 600) {
  c.font = `${tebal} ${besar}px Outfit, 'Plus Jakarta Sans', sans-serif`; c.textAlign = rata; c.textBaseline = 'alphabetic'; c.fillStyle = warna; c.fillText(s, x, y)
}
// Simbol miring (KaTeX_Math) dengan subskrip opsional.
export function simbol(c, s, sub, x, y, besar = 15, warna = PUTIH, rata = 'center') {
  c.font = `italic 500 ${besar}px KaTeX_Math, 'Times New Roman', serif`
  const w1 = c.measureText(s).width; c.font = `italic 500 ${besar * 0.7}px KaTeX_Main, 'Times New Roman', serif`
  const w2 = sub ? c.measureText(sub).width : 0, w = w1 + w2, x0 = rata === 'center' ? x - w / 2 : rata === 'right' ? x - w : x
  c.textAlign = 'left'; c.fillStyle = warna; c.textBaseline = 'alphabetic'
  c.font = `italic 500 ${besar}px KaTeX_Math, 'Times New Roman', serif`; c.fillText(s, x0, y)
  if (sub) { c.font = `${besar * 0.7}px KaTeX_Main, 'Times New Roman', serif`; c.fillText(sub, x0 + w1, y + besar * 0.25) }
}

export function chipK(c, x, y, teks, a = 1, { isi = KUNING, warna = '#0a0a0a', besar = 13 } = {}) {
  c.save(); c.globalAlpha = a; c.font = `700 ${besar}px Outfit, sans-serif`; const w = c.measureText(teks).width + 22, h = besar + 13
  c.fillStyle = isi; c.beginPath(); c.roundRect(x - w / 2, y - h / 2, w, h, h / 2); c.fill()
  c.fillStyle = warna; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(teks, x, y + 1); c.restore()
}

// Sumbu plot sederhana: kotak [x0,y0,x1,y1] dengan garis bantu.
export function sumbu(c, [x0, y0, x1, y1], { gx = 4, gy = 4 } = {}) {
  c.strokeStyle = GARIS; c.lineWidth = 1
  for (let i = 1; i < gy; i++) { const y = y0 + ((y1 - y0) * i) / gy; c.beginPath(); c.moveTo(x0, y); c.lineTo(x1, y); c.stroke() }
  for (let i = 1; i < gx; i++) { const x = x0 + ((x1 - x0) * i) / gx; c.beginPath(); c.moveTo(x, y0); c.lineTo(x, y1); c.stroke() }
  c.strokeStyle = '#6b6c74'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x0, y1); c.lineTo(x1, y1); c.stroke()
}

export { fx }

// Panel gelap berbingkai untuk grafik, agar bidang plot terbaca tegas.
export function panel(c, x, y, w, h, r = 14) {
  c.fillStyle = '#141416'; c.strokeStyle = '#2e2e33'; c.lineWidth = 1
  c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); c.stroke()
}
// Garis bercahaya: digambar dua kali, lebar redup di bawah dan tajam di atas.
export function garisNyala(c, titik, warna, tebal = 3, sampai = 1) {
  const n = Math.max(2, Math.round(titik.length * sampai))
  for (const [lebar, alfa] of [[tebal * 3.2, 0.18], [tebal, 1]]) {
    c.save(); c.globalAlpha = alfa; c.strokeStyle = warna; c.lineWidth = lebar; c.lineCap = 'round'; c.lineJoin = 'round'
    c.beginPath(); for (let i = 0; i < n; i++) i ? c.lineTo(...titik[i]) : c.moveTo(...titik[i]); c.stroke(); c.restore()
  }
  return titik[n - 1]
}
// Faktor masuk 0..1 untuk menggambar kurva bertahap saat slide dibuka.
export const masuk = (t, lama = 1.2) => { const x = Math.min(1, Math.max(0, t / lama)); return x * x * (3 - 2 * x) }
