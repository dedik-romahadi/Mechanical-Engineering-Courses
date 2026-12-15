<!-- KamusSimbol.vue — arti setiap simbol di deck, 15 per slide. prop `bagian`: 'ukuran' | 'beban' | 'hasil'.
     Empat gambar di atas, kartu simbol di bawah; simbol yang menyala di kartu ikut menyala di gambarnya.
     Berjalan bergiliran; klik kartu untuk berhenti di simbol itu, klik lagi untuk melanjutkan. -->
<template>
  <div>
    <canvas ref="el" class="kv" style="width:868px;height:164px"></canvas>
    <div class="ks">
      <button v-for="(s, i) in isi" :key="i" :class="{ on: i === kini, kunci2: tahan && i === kini }" @click="pilih(i)">
        <span class="ks-s" v-html="tex(s[0])"></span><span class="ks-t"><b>{{ s[1] }}</b><small>{{ s[2] }}</small></span>
      </button>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import katex from 'katex'
import { useKanvas, proj, balok, kotak, dinding, petaFem, lentur, panah, campur, rgb, KUNING, PUTIH, ABU, GARIS, BAJA } from '../lib/kanvas'
const props = defineProps({ bagian: { type: String, default: 'ukuran' } })
const tex = (t) => katex.renderToString(t, { throwOnError: false })
const R = String.raw
// [simbol, arti, satuan atau catatan, nomor gambar, kunci sorotan di gambar]
const DATA = {
  ukuran: [
    ['L', 'panjang', 'mm', 0, 'L'], ['b', 'lebar balok', 'mm', 0, 'b'], ['h', 'tebal balok', 'mm', 0, 'h'], ['A', 'luas penampang', 'mm²', 0, 'A'], ['I', 'momen inersia', 'kekakuan bentuk, mm⁴', 0, 'A'],
    ['W', 'lebar pelat', 'mm', 1, 'W'], ['t', 'tebal pelat', 'mm', 1, 't'], ['d', 'diameter lubang', 'mm', 1, 'd'], ['r', 'radius fillet', 'mm', 2, 'r'], ['h', 'tinggi undakan', 'pada rumus fillet, mm', 2, 'h'],
    [R`B,\,H`, 'lebar, tinggi profil I', 'mm', 3, 'BH'], [R`t_f,\,t_w`, 'tebal sayap, badan', 'mm', 3, 't'], ['I_x', 'momen inersia profil I', 'mm⁴', 3, 'x'], [R`I_i,\,A_i`, 'inersia, luas satu bagian', 'mm⁴, mm²', 3, 'i'], ['d_i', 'jarak ke garis tengah', 'mm', 3, 'd'],
  ],
  beban: [
    ['F', 'gaya', 'N (newton)', 0, 'F'], [R`\{F\}`, 'gaya di semua titik mesh', 'N', 0, 'f'], [R`[K]`, 'kekakuan seluruh mesh', 'N/mm', 0, 'K'], [R`\{u\}`, 'pergeseran semua titik', 'mm', 0, 'u'], ['K', 'faktor tumpuan', '1 = kedua ujung berengsel', 3, 'K'],
    ['E', 'kekakuan bahan', 'modulus elastisitas, MPa', 1, 'E'], [R`E_{baja}\atop E_{Al}`, 'baja, aluminium', '210.000 dan 70.000 MPa', 1, 'E'], [R`\rho`, 'massa jenis', 'berat tidaknya bahan, kg/m³', 1, 'r'], ['k', 'daya hantar kalor', 'W/(m·K)', 2, 'k'], [R`\Delta T`, 'beda suhu dua ujung', 'K (kelvin)', 2, 'T'],
    [R`\pi`, 'tetapan lingkaran', '≈ 3,14', -1, ''], [R`\sum`, 'jumlahkan semua bagian', 'sigma besar', -1, ''], [R`\approx`, 'kira-kira sama', 'rumus pendekatan', -1, ''], [R`\leq\ \geq`, 'paling banyak, paling sedikit', 'tanda batas', -1, ''], [R`\text{MPa}`, 'megapascal', '1 MPa = 1 N tiap mm²', -1, ''],
  ],
  hasil: [
    [R`\sigma`, 'tegangan', 'gaya tiap luas, MPa', 0, 's'], [R`\sigma_{maks}`, 'tegangan terbesar', 'titik merah, MPa', 0, 'm'], [R`\sigma_{nom}`, 'tegangan rata-rata', 'jauh dari lubang, MPa', 1, 'n'], [R`\sigma_y`, 'batas luluh bahan', 'mulai rusak, baja 250 MPa', 0, 'm'], [R`\sigma_{izin}`, 'tegangan yang dibolehkan', 'batas luluh : SF, MPa', 0, 'm'],
    ['SF', 'faktor keamanan', 'berapa kali lebih kuat', 0, 'm'], ['K_t', 'kelipatan tegangan', 'di lubang atau sudut', 1, 'k'], [R`\delta`, 'lendutan ujung', 'turun berapa, mm', 0, 'd'], ['P_{cr}', 'beban kritis tekuk', 'N atau kN', 2, 'P'], ['q', 'laju kalor', 'watt', 3, 'q'],
    ['f_1', 'frekuensi alami pertama', 'getaran per detik, Hz', 3, 'f'], [R`\beta_1`, 'tetapan getar balok jepit', '1,875', 3, 'f'], ['e', 'selisih simulasi dari rumus', '%', -1, ''], ['h_{perlu}', 'tebal minimum agar kuat', 'mm', 0, 'h'], [R`h_{baja}\atop h_{Al}`, 'tebal baja, aluminium', 'agar sama kaku, mm', -1, ''],
  ],
}
const isi = DATA[props.bagian], kini = ref(0), tahan = ref(false)
let geser = 0, saat = 0
function pilih(i) { if (tahan.value && kini.value === i) { tahan.value = false; geser = saat - i * 1.8 } else { kini.value = i; tahan.value = true } }

// Simbol miring dengan indeks, mis. 't_f'.
function simbol(ctx, s, x, y, on, besar = 19) {
  const [a, b] = s.split('_'); ctx.fillStyle = on ? KUNING : PUTIH; ctx.textAlign = 'left'
  ctx.font = `italic ${on ? 700 : 400} ${besar}px KaTeX_Math, 'Times New Roman', serif`; const w = ctx.measureText(a).width
  ctx.font = `italic ${besar * 0.68}px KaTeX_Math, 'Times New Roman', serif`; const v = b ? ctx.measureText(b).width : 0
  if (b) ctx.fillText(b, x - (w + v) / 2 + w, y + 4)
  ctx.font = `italic ${on ? 700 : 400} ${besar}px KaTeX_Math, 'Times New Roman', serif`; ctx.fillText(a, x - (w + v) / 2, y)
}
// Garis ukur dengan dua ujung tegak.
function ukur(ctx, x1, y1, x2, y2, s, dx, dy, on) {
  ctx.strokeStyle = on ? KUNING : ABU; ctx.lineWidth = on ? 3 : 1.3; const l = Math.hypot(x2 - x1, y2 - y1), nx = ((y2 - y1) / l) * 4, ny = (-(x2 - x1) / l) * 4
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.moveTo(x1 - nx, y1 - ny); ctx.lineTo(x1 + nx, y1 + ny); ctx.moveTo(x2 - nx, y2 - ny); ctx.lineTo(x2 + nx, y2 + ny); ctx.stroke()
  simbol(ctx, s, (x1 + x2) / 2 + dx, (y1 + y2) / 2 + dy, on)
}
const bingkai = (ctx, x, on) => { ctx.beginPath(); ctx.roundRect(x + 4, 3, 209, 158, 18); ctx.fillStyle = '#141414'; ctx.fill(); ctx.strokeStyle = on ? KUNING : GARIS; ctx.lineWidth = on ? 2.4 : 1; ctx.stroke() }
const cincin = (ctx, x, y, r, t) => { ctx.strokeStyle = KUNING; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(x, y, r + 2 * Math.sin(t * 5), 0, 7); ctx.stroke() }

const GAMBAR = {
  ukuran: [
    (ctx, x, s) => {
      const o = { ox: x + 40, oy: 84, s: 0.8 }, L = 150, b = 56, h = 34; balok(ctx, o, { L, b, h, nx: 1, ny: 1, nz: 1, garis: 'rgba(10,10,10,.5)' })
      if (s === 'A') { ctx.fillStyle = KUNING; ctx.beginPath(); [[L, 0, 0], [L, b, 0], [L, b, h], [L, 0, h]].forEach((p, i) => { const q = proj(o, ...p); i ? ctx.lineTo(...q) : ctx.moveTo(...q) }); ctx.fill() }
      simbol(ctx, 'A', ...proj(o, L, b / 2, h / 2 - 8), false, 17); if (s === 'A') { ctx.fillStyle = '#0a0a0a'; ctx.font = "italic 700 18px KaTeX_Math, serif"; const q = proj(o, L, b / 2, h / 2 - 8); ctx.fillText('A', q[0] - 6, q[1]) }
      const p = proj(o, 0, 0, -12), q = proj(o, L, 0, -12), c = proj(o, L + 8, 0, -6), d = proj(o, L + 8, b, -6), e = proj(o, -9, 0, 0), f = proj(o, -9, 0, h)
      ukur(ctx, ...p, ...q, 'L', 0, 19, s === 'L'); ukur(ctx, ...c, ...d, 'b', 13, 12, s === 'b'); ukur(ctx, ...e, ...f, 'h', -9, 6, s === 'h')
    },
    (ctx, x, s) => {
      ctx.fillStyle = rgb(BAJA, 0.6); ctx.fillRect(x + 160, 34, 9, 92); ctx.fillStyle = rgb(BAJA); ctx.fillRect(x + 44, 34, 116, 92)
      ctx.fillStyle = '#141414'; ctx.beginPath(); ctx.arc(x + 102, 80, 23, 0, 7); ctx.fill()
      ukur(ctx, x + 32, 34, x + 32, 126, 'W', -13, 6, s === 'W'); ukur(ctx, x + 79, 80, x + 125, 80, 'd', 0, -5, s === 'd'); ukur(ctx, x + 160, 138, x + 169, 138, 't', 13, 5, s === 't')
    },
    (ctx, x, s, t) => {
      const X = x + 108, y = 88, r = 24; ctx.beginPath(); ctx.moveTo(x + 26, 40); ctx.lineTo(X, 40); ctx.lineTo(X, y - r); ctx.arc(X + r, y - r, r, Math.PI, Math.PI / 2, true); ctx.lineTo(x + 192, y); ctx.lineTo(x + 192, 138); ctx.lineTo(x + 26, 138); ctx.closePath(); ctx.fillStyle = rgb(BAJA); ctx.fill()
      ctx.strokeStyle = s === 'r' ? KUNING : '#0a0a0a'; ctx.lineWidth = s === 'r' ? 5 : 1; ctx.beginPath(); ctx.arc(X + r, y - r, r, Math.PI, Math.PI / 2, true); ctx.stroke()
      ctx.strokeStyle = s === 'r' ? KUNING : ABU; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(X + r, y - r); ctx.lineTo(X + r - r * 0.7, y - r + r * 0.7); ctx.stroke(); simbol(ctx, 'r', X + r + 8, y - r + 1, s === 'r')
      ctx.setLineDash([3, 3]); ctx.strokeStyle = ABU; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(X, 40); ctx.lineTo(x + 182, 40); ctx.stroke(); ctx.setLineDash([])
      ukur(ctx, x + 176, 40, x + 176, y, 'h', 12, 6, s === 'h')
    },
    (ctx, x, s) => {
      const c = x + 104, a = 30, b = 134, B = 38, f = 13, w = 6
      ctx.fillStyle = rgb(BAJA); ctx.fillRect(c - B, a, 2 * B, f); ctx.fillRect(c - B, b - f, 2 * B, f); ctx.fillRect(c - w, a, 2 * w, b - a)
      if (s === 'i') { ctx.fillStyle = KUNING; ctx.fillRect(c - B, a, 2 * B, f) }
      ctx.setLineDash([7, 4]); ctx.strokeStyle = s === 'x' ? KUNING : ABU; ctx.lineWidth = s === 'x' ? 3 : 1.2; ctx.beginPath(); ctx.moveTo(x + 40, 82); ctx.lineTo(x + 174, 82); ctx.stroke(); ctx.setLineDash([])
      ukur(ctx, c - B, 20, c + B, 20, 'B', 50, 6, s === 'BH'); ukur(ctx, x + 34, a, x + 34, b, 'H', -13, 6, s === 'BH')
      ukur(ctx, x + 152, b - f, x + 152, b, 't_f', 14, 5, s === 't'); ukur(ctx, c - w, 108, c + w, 108, 't_w', 20, 5, s === 't'); ukur(ctx, x + 164, a + f / 2, x + 164, 82, 'd_i', 14, 4, s === 'd')
    },
  ],
  beban: [
    (ctx, x, s, t) => {
      const o = { ox: x + 34, oy: 92, s: 0.82 }, L = 160, b = 44, h = 34, w = 14 * (0.5 - 0.5 * Math.cos(t * 2)), uz = (q) => w * lentur(q, L), n = 6
      dinding(ctx, o, b, h, 1, 10, 14); balok(ctx, o, { L, b, h, nx: n, ny: 2, nz: 2, uz, garis: s === 'K' ? '#0a0a0a' : 'rgba(10,10,10,.45)', warna: () => (s === 'K' ? [255, 214, 10] : BAJA) })
      const on = s === 'u'; for (let i = 1; i <= n; i++) for (const z of [0, h / 2, h]) { const q = proj(o, (i * L) / n, 0, z - uz((i * L) / n)); ctx.fillStyle = on ? KUNING : '#0a0a0a'; ctx.beginPath(); ctx.arc(...q, on ? 3.6 : 1.8, 0, 7); ctx.fill() }
      if (s === 'f') for (let i = 1; i <= n; i++) { const q = proj(o, (i * L) / n - 4, b / 2, h - uz((i * L) / n)); panah(ctx, q[0], q[1] - 24, q[0], q[1] - 2, 3) }
      else { const q = proj(o, L - 5, b / 2, h - uz(L)); panah(ctx, q[0], q[1] - 36, q[0], q[1] - 3, s === 'F' ? 7 : 4, s === 'F' ? KUNING : PUTIH); simbol(ctx, 'F', q[0] - 15, q[1] - 24, s === 'F') }
      simbol(ctx, 'u', ...proj(o, L + 12, 0, -14 - w / 2), on)
    },
    (ctx, x, s, t) => {
      // Gaya sama: baja memanjang sedikit, aluminium tiga kali lebih banyak.
      const w = 0.5 - 0.5 * Math.cos(t * 2); ctx.fillStyle = '#5c5c64'; ctx.fillRect(x + 22, 22, 172, 9)
      ;[['baja', 66, 5, [150, 151, 160]], ['aluminium', 148, 15, [222, 228, 236]]].forEach(([n, q, d, c]) => {
        const H = 44 + d * w * 1.4; ctx.fillStyle = rgb(c); ctx.fillRect(x + q - 13, 31, 26, H); ctx.fillStyle = rgb(c, 0.6); ctx.fillRect(x + q + 13, 31, 6, H)
        panah(ctx, x + q, 33 + H, x + q, 55 + H, 5, s ? KUNING : PUTIH); ctx.fillStyle = s === 'r' || s === 'E' ? KUNING : PUTIH; ctx.font = "600 13px Outfit, sans-serif"; ctx.textAlign = 'center'; ctx.fillText(n, x + q, 138)
        ctx.fillStyle = ABU; ctx.font = "500 11.5px Outfit, sans-serif"; ctx.fillText(s === 'r' ? (q > 100 ? '2.700 kg/m³' : '7.850 kg/m³') : q > 100 ? 'lebih lentur' : 'lebih kaku', x + q, 152)
      })
    },
    (ctx, x, s, t) => {
      const o = { ox: x + 26, oy: 94, s: 0.86 }, L = 148, b = 46, h = 24; balok(ctx, o, { L, b, h, nx: 30, ny: 1, nz: 1, warna: (q) => petaFem(1 - q / L) })
      ctx.fillStyle = PUTIH; for (let i = 0; i < 9; i++) { const q = (i / 9 + t * 0.25) % 1, p = proj(o, q * L, b / 2 + ((i % 3) - 1) * 12, h); ctx.globalAlpha = Math.sin(q * Math.PI); ctx.beginPath(); ctx.arc(...p, s === 'k' ? 4 : 2.6, 0, 7); ctx.fill() } ctx.globalAlpha = 1
      ukur(ctx, ...proj(o, 0, 0, -14), ...proj(o, L, 0, -14), 'ΔT', 0, 21, s === 'T'); if (s === 'k') simbol(ctx, 'k', x + 108, 42, true, 23)
      ctx.font = "600 14px Outfit, sans-serif"; ctx.fillStyle = PUTIH; ctx.textAlign = 'left'; ctx.fillText('panas', x + 34, 34); ctx.fillText('dingin', x + 148, 44)
    },
    (ctx, x, s, t) => {
      const on = s === 'K'; [[62, '1', 1], [112, '2', 2], [162, '0,5', 0.5]].forEach(([q, n, k]) => {
        const w = 9 * (0.6 + 0.4 * Math.sin(t * 2)), a = 34, b = 122; ctx.strokeStyle = on && k === 1 ? KUNING : rgb(BAJA); ctx.lineWidth = 6; ctx.beginPath()
        for (let i = 0; i <= 30; i++) { const u = i / 30, dx = k === 1 ? Math.sin(Math.PI * u) : k === 2 ? 1.4 * (1 - Math.sin((Math.PI * u) / 2)) : 0.5 * (1 - Math.cos(2 * Math.PI * u)); i ? ctx.lineTo(x + q + w * dx, a + (b - a) * u) : ctx.moveTo(x + q + w * dx, a) } ctx.stroke()
        ctx.fillStyle = '#5c5c64'; if (k !== 1) ctx.fillRect(x + q - 16, b, 32, 7); if (k === 0.5) ctx.fillRect(x + q - 16, a - 7, 32, 7)
        if (k === 1) for (const y of [a, b]) { ctx.fillStyle = PUTIH; ctx.beginPath(); ctx.arc(x + q, y, 5, 0, 7); ctx.fill() }
        ctx.fillStyle = on ? KUNING : PUTIH; ctx.font = "700 15px Outfit, sans-serif"; ctx.textAlign = 'center'; ctx.fillText(n, x + q, 149)
      }); simbol(ctx, 'K', x + 26, 149, on)
    },
  ],
  hasil: [
    (ctx, x, s, t) => {
      const o = { ox: x + 34, oy: 82, s: 0.82 }, L = 158, b = 42, h = 30, d = 24, uz = (q) => d * lentur(q, L)
      dinding(ctx, o, b, h, 1, 10, 14); balok(ctx, o, { L, b, h, nx: 34, ny: 2, nz: 6, uz, warna: (q, y, z) => petaFem((1 - q / L) * Math.abs((2 * z) / h - 1)) })
      const p = proj(o, 8, 5, h); if (s === 'm') { cincin(ctx, ...p, 12, t); simbol(ctx, 'σ_maks', p[0] + 46, 28, true, 18); ctx.beginPath(); ctx.moveTo(p[0] + 8, p[1] - 11); ctx.lineTo(p[0] + 20, 32); ctx.stroke() } else if (s === 's') simbol(ctx, 'σ', x + 112, 34, true, 26)
      const a = proj(o, L + 7, b, 0); ctx.setLineDash([3, 3]); ctx.strokeStyle = ABU; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(a[0] - 9, a[1]); ctx.lineTo(a[0] + 9, a[1]); ctx.stroke(); ctx.setLineDash([]); ukur(ctx, a[0] + 3, a[1], a[0] + 3, a[1] + d * o.s, 'δ', 12, 6, s === 'd')
      if (s === 'h') ukur(ctx, ...proj(o, 60, 0, -uz(60)), ...proj(o, 60, 0, h - uz(60)), 'h', 12, 6, true)
    },
    (ctx, x, s, t) => {
      const c = x + 108, y = 82, r = 20; ctx.fillStyle = '#2b2b2e'; ctx.fillRect(x + 22, 36, 172, 92)
      for (let i = -5; i <= 5; i++) { const g = i * 8.6 || 0.01; for (let q = x + 22; q < x + 194; q += 4) { const f = (u) => { const j = Math.exp(-(((u - c) / 27) ** 2)), p = Math.sign(g) * (r + (Math.abs(g) / 46) * (46 - r)); return [y + g + (p - g) * j, j * (1 - Math.abs(g) / 46)] }, a = f(q), b = f(q + 4); ctx.strokeStyle = rgb(petaFem(0.3 + 0.7 * a[1])); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(q, a[0]); ctx.lineTo(q + 4, b[0]); ctx.stroke() } }
      ctx.fillStyle = '#141414'; ctx.beginPath(); ctx.arc(c, y, r, 0, 7); ctx.fill()
      if (s === 'k') { cincin(ctx, c, y - r - 3, 10, t); cincin(ctx, c, y + r + 3, 10, t); simbol(ctx, 'K_t', c, 27, true, 20) }
      if (s === 'n') { ctx.strokeStyle = KUNING; ctx.lineWidth = 2.5; ctx.strokeRect(x + 28, 40, 24, 84); simbol(ctx, 'σ_nom', x + 52, 27, true, 18) }
    },
    (ctx, x, s, t) => {
      const on = s === 'P', w = on ? 26 * (0.75 + 0.25 * Math.sin(t * 3)) : 4; ctx.strokeStyle = rgb(BAJA); ctx.lineWidth = 11; ctx.beginPath(); for (let i = 0; i <= 30; i++) { const u = i / 30, q = [x + 100 + w * Math.sin(Math.PI * u), 50 + 80 * u]; i ? ctx.lineTo(...q) : ctx.moveTo(...q) } ctx.stroke()
      ctx.fillStyle = '#5c5c64'; ctx.fillRect(x + 62, 130, 78, 8); ctx.fillRect(x + 74, 42, 54, 7); panah(ctx, x + 101, 12, x + 101, 41, on ? 8 : 5, on ? KUNING : PUTIH); simbol(ctx, 'P_cr', x + 130, 30, on, 20)
    },
    (ctx, x, s, t) => {
      const f = s === 'f', o = { ox: x + 34, oy: 96, s: 0.82 }, L = 150, b = 40, h = 20, w = f ? 16 * Math.sin(t * 9) : 0
      if (f) dinding(ctx, o, b, h, 1, 10, 14)
      balok(ctx, o, { L, b, h, nx: 30, ny: 1, nz: 1, uz: (q) => w * lentur(q, L), warna: (q) => (f ? BAJA : petaFem(1 - q / L)) })
      if (f) { simbol(ctx, 'f_1', x + 118, 36, true, 22) } else { const p = proj(o, 30, b / 2, h), q = proj(o, L - 22, b / 2, h); panah(ctx, ...p, ...q, s === 'q' ? 7 : 4, PUTIH); simbol(ctx, 'q', x + 116, 50, s === 'q', 22) }
    },
  ],
}
const el = useKanvas(868, 164, (ctx, t) => {
  if (t < saat) { geser = 0 }
  saat = t
  if (!tahan.value) kini.value = Math.floor(Math.max(0, t - geser) / 1.8) % 15
  const [, , , g, s] = isi[kini.value]
  GAMBAR[props.bagian].forEach((f, i) => { const x = i * 217; bingkai(ctx, x, i === g); ctx.save(); f(ctx, x, i === g ? s : '', t); ctx.restore() })
})
</script>

<style scoped>
.ks { display: grid; grid-template-columns: repeat(5, 1fr); gap: 7px; margin-top: 9px; }
.ks button { display: grid; grid-template-columns: 54px 1fr; align-items: center; gap: 6px; height: 71px; text-align: left; background: #1a1a1b; border: 1px solid #3a3a3e; border-radius: 14px; padding: 0 8px 0 6px; transition: background .2s, border-color .2s; }
.ks-s { text-align: center; font-size: 19px; color: #ffd60a; white-space: nowrap; }
.ks-t b { display: block; font: 600 13.5px/1.2 'Outfit', sans-serif; color: #fff; } .ks-t small { display: block; font-size: 11px; line-height: 1.25; color: #a1a1a6; margin-top: 2px; }
.ks .on { background: #ffd60a; border-color: #ffd60a; } .ks .on .ks-s, .ks .on b { color: #0a0a0a; } .ks .on small { color: #3a3a3e; } .ks .kunci2 { outline: 2px solid #fff; }
</style>
