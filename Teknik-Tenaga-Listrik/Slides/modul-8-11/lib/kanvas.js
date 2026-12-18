// Pustaka kanvas deck (disalin dari deck CAD): putaran animasi, peta warna FEM, dan balok 3D sederhana.
import { ref, onMounted, onBeforeUnmount } from 'vue'

export const KUNING = '#ffd60a'
export const PUTIH = '#f5f5f5'
export const ABU = '#a1a1a6'
export const GARIS = '#3a3a3e'
export const MERAH = '#ff5c5c'
export const HIJAU = '#22c55e'

const SKALA = 2.5 // kanvas dirender lebih rapat agar tetap tajam saat slide diperbesar

// gambar(ctx, t, dt): t = detik sejak slide tampil (mulai dari 0 lagi tiap kali slide dibuka).
export function useKanvas(W, H, gambar) {
  const el = ref(null)
  let raf = 0, t0 = 0, lalu = 0
  function langkah(now) {
    raf = requestAnimationFrame(langkah)
    const c = el.value
    if (!c || !c.offsetWidth) return
    if (now - lalu > 600) t0 = now
    const dt = Math.min(0.05, (now - lalu) / 1000)
    lalu = now
    if (c.width !== W * SKALA) { c.width = W * SKALA; c.height = H * SKALA }
    const ctx = c.getContext('2d')
    ctx.setTransform(SKALA, 0, 0, SKALA, 0, 0)
    ctx.clearRect(0, 0, W, H)
    ctx.lineJoin = 'round'
    gambar(ctx, (now - t0) / 1000, dt)
  }
  onMounted(() => { raf = requestAnimationFrame(langkah) })
  onBeforeUnmount(() => cancelAnimationFrame(raf))
  return el
}

export const jepit = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
export const halus = (v) => { const x = jepit(v); return x * x * (3 - 2 * x) }
export const fx = (v, d) => v.toFixed(d).replace('.', ',')

// Peta warna hasil FEM (biru = rendah, merah = tinggi), sama seperti kontur FreeCAD.
const PETA = [[43, 91, 215], [33, 184, 199], [63, 191, 90], [255, 214, 10], [229, 53, 43]]
export function petaFem(v) {
  const x = jepit(v) * (PETA.length - 1), i = Math.min(PETA.length - 2, Math.floor(x)), f = x - i
  return PETA[i].map((a, k) => a + (PETA[i + 1][k] - a) * f)
}
export const campur = (a, b, f) => a.map((v, k) => v + (b[k] - v) * f)
export const rgb = (c, k = 1, a = 1) => `rgba(${c.map((v) => Math.round(Math.min(255, v * k))).join(',')},${a})`
export const BAJA = [198, 199, 206]

// Proyeksi miring: x ke kanan, y menjauh, z ke atas.
export const proj = (o, x, y, z) => [o.ox + o.s * (x * 0.95 + y * 0.5), o.oy + o.s * (x * 0.1 - y * 0.32 - z)]

function sisi(ctx, o, titik, isi, garis) {
  ctx.beginPath()
  titik.forEach((p, i) => { const q = proj(o, ...p); i ? ctx.lineTo(...q) : ctx.moveTo(...q) })
  ctx.closePath()
  if (isi) { ctx.fillStyle = isi; ctx.fill() }
  ctx.strokeStyle = garis || isi; ctx.lineWidth = garis ? 0.9 : 0.6; ctx.stroke()
}

// Kotak tunggal (tiga muka yang terlihat).
export function kotak(ctx, o, [x0, x1, y0, y1, z0, z1], warna, garis, a = 1) {
  sisi(ctx, o, [[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]], rgb(warna, 0.62, a), garis)
  sisi(ctx, o, [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], rgb(warna, 1.08, a), garis)
  sisi(ctx, o, [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], rgb(warna, 0.86, a), garis)
}

// Balok bermesh: uz(x) = lendutan ke bawah, warna(x, y, z) = [r, g, b], garis = warna garis mesh.
export function balok(ctx, o, { L, b, h, nx = 24, ny = 3, nz = 4, uz = () => 0, warna = () => BAJA, garis = null, z0 = 0, y0 = 0 }) {
  const X = (i) => (i * L) / nx, Y = (j) => y0 + (j * b) / ny, Z = (k) => (k * h) / nz
  const p = (x, y, z) => [x, y, z0 + z - uz(x)]
  for (let j = ny - 1; j >= 0; j--) for (let k = 0; k < nz; k++)
    sisi(ctx, o, [p(L, Y(j), Z(k)), p(L, Y(j + 1), Z(k)), p(L, Y(j + 1), Z(k + 1)), p(L, Y(j), Z(k + 1))],
      rgb(warna(L, (Y(j) + Y(j + 1)) / 2, (Z(k) + Z(k + 1)) / 2), 0.62), garis)
  for (let j = ny - 1; j >= 0; j--) for (let i = 0; i < nx; i++)
    sisi(ctx, o, [p(X(i), Y(j), h), p(X(i + 1), Y(j), h), p(X(i + 1), Y(j + 1), h), p(X(i), Y(j + 1), h)],
      rgb(warna((X(i) + X(i + 1)) / 2, 0, h), 1.08), garis)
  for (let k = 0; k < nz; k++) for (let i = 0; i < nx; i++)
    sisi(ctx, o, [p(X(i), y0, Z(k)), p(X(i + 1), y0, Z(k)), p(X(i + 1), y0, Z(k + 1)), p(X(i), y0, Z(k + 1))],
      rgb(warna((X(i) + X(i + 1)) / 2, 0, (Z(k) + Z(k + 1)) / 2), 0.9), garis)
}

// Dinding jepit di x < 0 (digambar sebelum balok).
export function dinding(ctx, o, b, h, a = 1, tebal = 14, lebih = 22) {
  kotak(ctx, o, [-tebal, 0, -lebih * 0.7, b + lebih * 0.7, -lebih, h + lebih], [92, 92, 100], 'rgba(0,0,0,.35)', a)
}

// Lendutan kantilever berbeban ujung, ternormalisasi: 0 di jepitan, 1 di ujung.
export const lentur = (x, L) => { const u = x / L; return (u * u * (3 - u)) / 2 }

export function panah(ctx, x1, y1, x2, y2, tebal = 5, warna = KUNING) {
  const a = Math.atan2(y2 - y1, x2 - x1), k = tebal * 2.6
  if (Math.hypot(x2 - x1, y2 - y1) < k) return
  ctx.strokeStyle = ctx.fillStyle = warna; ctx.lineWidth = tebal; ctx.lineCap = 'butt'
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2 - Math.cos(a) * k * 0.8, y2 - Math.sin(a) * k * 0.8); ctx.stroke()
  ctx.beginPath(); ctx.moveTo(x2, y2)
  ctx.lineTo(x2 - k * Math.cos(a - 0.5), y2 - k * Math.sin(a - 0.5)); ctx.lineTo(x2 - k * Math.cos(a + 0.5), y2 - k * Math.sin(a + 0.5))
  ctx.closePath(); ctx.fill()
}

export function tulis(ctx, s, x, y, { besar = 14, warna = PUTIH, rata = 'center', tebal = 600, miring = false } = {}) {
  ctx.font = `${miring ? 'italic ' : ''}${tebal} ${besar}px ${miring ? "KaTeX_Math, 'Times New Roman', serif" : "Outfit, 'Plus Jakarta Sans', sans-serif"}`
  ctx.textAlign = rata; ctx.fillStyle = warna; ctx.fillText(s, x, y)
}
