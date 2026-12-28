"""Menyusun gambar modul Word: render Three.js (cetak.mjs) + judul, label, rumus, dan grafik vektor matplotlib.

    python scripts/model-3d/cetak/susun_word.py <folder-render> <folder-keluaran> [nomor ...]

Ukuran kanvas = ukuran cetak di Word (mm), jadi tata letak halaman tidak bergeser. Teks yang saling menimpa atau
keluar kanvas dilaporkan. Memasang ke docx: pasang_word.py.
"""
import json, os, sys
import numpy as np
from matplotlib.text import Text
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib.patches import FancyBboxPatch, FancyArrowPatch, Rectangle, Circle
from matplotlib.ticker import FuncFormatter
from PIL import Image

NAVY, BIRU, JINGGA, HIJAU, MERAH, UNGU, ABU, TOSKA = '#1F3864', '#2B5C9B', '#D9731A', '#23875A', '#B93746', '#7A4BA8', '#5B6470', '#1597A5'
DPI = 300
plt.rcParams.update({'font.family': 'DejaVu Sans', 'mathtext.fontset': 'dejavusans', 'font.size': 8, 'axes.linewidth': 0.7})
RENDER = KELUAR = None


class Papan:
    """Kanvas bersatuan mm, titik nol di kiri bawah."""
    def __init__(s, w, h, judul=None, sub=None):
        s.w, s.h, s.kotak = w, h, []
        s.f = plt.figure(figsize=(w / 25.4, h / 25.4), dpi=DPI, facecolor='white')
        s.a = s.f.add_axes([0, 0, 1, 1]); s.a.set_xlim(0, w); s.a.set_ylim(0, h); s.a.axis('off'); s.a.set_zorder(5); s.a.patch.set_alpha(0)
        s.b = s.f.add_axes([0, 0, 1, 1]); s.b.set_xlim(0, w); s.b.set_ylim(0, h); s.b.axis('off'); s.b.set_zorder(-5)
        if judul: s.t(w / 2, h - 3.4, judul, 10, NAVY, b=True)
        if sub: s.t(w / 2, h - 8.4, sub, 8.5, NAVY)

    def t(s, x, y, teks, p=8, w='#1b1e23', b=False, ha='center', va='center', latar=None, **k):
        if latar: k['bbox'] = dict(boxstyle='round,pad=0.3', fc=latar, ec=w, lw=0.6)
        return s.a.text(x, y, teks, fontsize=p, color=w, fontweight='bold' if b else 'normal', ha=ha, va=va, linespacing=1.25, zorder=9, **k)

    def kartu(s, x, y, w, h, isi='#F3F6FA', tepi='#D3DCE8', lapis=None):
        (lapis or s.b).add_patch(FancyBboxPatch((x + 1, y + 1), w - 2, h - 2, boxstyle='round,pad=0,rounding_size=1.8', mutation_aspect=1, fc=isi, ec=tepi, lw=0.6))

    def panah(s, a, b, w=MERAH, tebal=1.4, gaya='-|>', skala=9):
        s.a.add_patch(FancyArrowPatch(a, b, arrowstyle=gaya, mutation_scale=skala, lw=tebal, color=w, shrinkA=0, shrinkB=0, zorder=8))

    def garis(s, a, b, w=ABU, tebal=0.7, gaya='-'):
        s.a.plot([a[0], b[0]], [a[1], b[1]], color=w, lw=tebal, ls=gaya, zorder=7)

    def tunjuk(s, x, y, teks, ke, w='#1b1e23', p=8.5, b=True, ha='center', va='center', dari=None):
        """Label dengan garis penunjuk tipis ke titik benda."""
        s.garis(dari or (x, y - 1.8 if ke[1] < y else y + 1.8), ke, '#2b2f36', 0.7); s.a.add_patch(Circle(ke, 0.45, color='#2b2f36', zorder=8)); s.t(x, y, teks, p, w, b, ha, va)

    def render(s, nama, x, y, w, h, rapat=('c', 'c'), lapis=3):
        """Render dipasang supaya bingkai bendanya pas di kotak (x, y, w, h); mengembalikan letak titik jangkar dalam mm."""
        d = json.load(open(os.path.join(RENDER, nama + '.json'), encoding='utf8')); im = Image.open(os.path.join(RENDER, nama + '.png')).convert('RGBA')
        x0, y0, x1, y1 = d['kotak']; k = min(w / (x1 - x0), h / (y1 - y0)); W, H = (x1 - x0) * k, (y1 - y0) * k
        ox = x + {'l': 0, 'c': (w - W) / 2, 'r': w - W}[rapat[0]]; oy = y + {'b': 0, 'c': (h - H) / 2, 't': h - H}[rapat[1]]
        a = np.asarray(im).copy(); n, m = a.shape[:2]; pudar = lambda L: np.clip(np.minimum(np.arange(L), np.arange(L)[::-1]) / (0.05 * L), 0, 1)
        a[..., 3] = (a[..., 3] * np.outer(pudar(n), pudar(m))).astype('uint8'); L = ox - x0 * k; T = oy + H + y0 * k; px = DPI / 25.4
        b = Image.fromarray(a).convert('RGBa').resize((round(m * k * px), round(n * k * px)), Image.LANCZOS).convert('RGBA')  # alfa terkali dulu: tepi benda tetap bersih
        s.f.figimage(np.asarray(b), round(L * px), round((T - n * k) * px), origin='upper', zorder=lapis)
        P = lambda q: (L + q[0] * k, T - q[1] * k); J = {t: P(q) for t, q in d['titik'].items()}; J['kotak'] = (ox, oy, ox + W, oy + H); return J

    def grafik(s, x, y, w, h, xl=None, yl=None, p=8):
        g = s.f.add_axes([x / s.w, y / s.h, w / s.w, h / s.h], zorder=2); g.grid(color='#DCE3EC', lw=0.6); g.set_axisbelow(True); g.patch.set_alpha(0)
        for q in ('top', 'right'): g.spines[q].set_visible(False)
        g.tick_params(labelsize=p, width=0.6, length=2.5, pad=2); koma(g.xaxis); koma(g.yaxis)
        if xl: g.set_xlabel(xl, fontsize=p + 0.5, labelpad=2)
        if yl: g.set_ylabel(yl, fontsize=p + 0.5, labelpad=2.5)
        return g

    def simpan(s, nomor):
        s.f.canvas.draw(); r = s.f.canvas.get_renderer(); W, H = s.f.bbox.width, s.f.bbox.height; kotak = []
        for ax in s.f.axes:
            T = list(ax.texts) + [ax.title, ax.xaxis.label, ax.yaxis.label] + ([q for S, (lo, hi) in ((ax.xaxis, ax.get_xlim()), (ax.yaxis, ax.get_ylim())) for v, q in zip(S.get_ticklocs(), S.get_ticklabels()) if lo <= v <= hi and S.get_visible()] if ax.axison else []) + (ax.get_legend().get_texts() if ax.get_legend() else [])
            for t in T:
                if t.get_text().strip() and t.get_visible():
                    b = Text.get_window_extent(t, r); kotak.append((t.get_text().replace('\n', ' ')[:40], b))
                    if t.get_fontsize() < 7: print(f'  {nomor}: huruf {t.get_fontsize()} pt: {t.get_text()}')
        for i, (a, p) in enumerate(kotak):
            if p.x0 < 2 or p.y0 < 2 or p.x1 > W - 2 or p.y1 > H - 2: print(f'  {nomor}: keluar kanvas: {a}')
            for c, q in kotak[i + 1:]:
                if min(p.x1, q.x1) - max(p.x0, q.x0) > 1 and min(p.y1, q.y1) - max(p.y0, q.y0) > 2: print(f'  {nomor}: teks menimpa: {a!r} × {c!r}')
        for t, (x, y, w, h) in s.kotak:  # teks harus tinggal di dalam kotaknya
            b = Text.get_window_extent(t, r); q = s.a.transData.transform([(x + 1.9, y + 0.4), (x + w - 1.9, y + h - 0.4)])
            if b.x0 < q[0][0] or b.y0 < q[0][1] or b.x1 > q[1][0] or b.y1 > q[1][1]: print(f'  {nomor}: keluar kotak: {t.get_text()!r}')
        for ax in s.f.axes:  # garis data tidak boleh menembus teks
            if ax is s.b: continue
            D = [q for l in ax.lines if len(l.get_xdata()) > 1 and l.get_visible() and l.get_linestyle() not in ('None', '') for q in [l.get_transform().transform(np.column_stack([np.asarray(l.get_xdata(), float), np.asarray(l.get_ydata(), float)]))]]
            for t in list(ax.texts) + (ax.get_legend().get_texts() if ax.get_legend() else []):
                if not t.get_text().strip(): continue
                B = ax.bbox
                b = Text.get_window_extent(t, r)
                for q in D:
                    q = q[np.isfinite(q).all(1)]; q = np.c_[np.clip(q[:, 0], B.x0, B.x1), np.clip(q[:, 1], B.y0, B.y1)]; a, c = q[:-1], q[1:]; k = np.linspace(0, 1, 60)[:, None, None]; z = (a + (c - a) * k).reshape(-1, 2) if len(a) < 400 else q
                    if ((z[:, 0] > b.x0 + 2) & (z[:, 0] < b.x1 - 2) & (z[:, 1] > b.y0 + 3) & (z[:, 1] < b.y1 - 3)).any(): print(f'  {nomor}: garis menembus: {t.get_text()[:40]!r}'); break
        f = os.path.join(KELUAR, f'{nomor}.png'); s.f.savefig(f, dpi=DPI, facecolor='white'); plt.close(s.f)
        im = Image.open(f).convert('RGB'); im.save(f, optimize=True, dpi=(DPI, DPI))


def koma(sumbu, d=None):
    def f(v, _):
        t = f'{v:g}' if d is None else f'{v:.{d}f}'
        return t.replace('.', ',').replace('-', '−')
    sumbu.set_major_formatter(FuncFormatter(f))


def kartu6(p, isi, atas, kolom=3, sela=0):
    """Enam kartu analogi: judul, ikon Three.js, keterangan. isi = [(ikon, judul, warna, keterangan)]"""
    w = (p.w - 1) / kolom; h = (atas - 0.5) / 2
    for i, (ikon, judul, warna, ket) in enumerate(isi):
        x = 0.5 + (i % kolom) * w; y = 0.5 + (1 - i // kolom) * h; p.kartu(x, y, w, h)
        p.t(x + w / 2, y + h - 4.6, judul, 8.5, warna, b=True); n = ket.count('\n'); p.render(ikon, x + 4, y + 9.4 + 3.6 * n, w - 8, h - 18.4 - 3.6 * n); p.t(x + w / 2, y + 5.2 + 1.8 * n, ket, 8.5)


def benda_bebas(p, x, y, a, h, teks, gaya, warna='#FFC23D'):
    """Diagram benda bebas 2D: balok dan gaya [(dari, ke, teks, letak teks, perataan, warna)] relatif terhadap pusat."""
    p.a.add_patch(FancyBboxPatch((x - a / 2, y - h / 2), a, h, boxstyle='round,pad=0,rounding_size=1', fc=warna, ec='#1b1e23', lw=1, zorder=6)); p.t(x, y, teks, 10, b=True)
    for d, k, t, l, ha, w in gaya:
        p.panah((x + d[0], y + d[1]), (x + k[0], y + k[1]), w, 1.6, skala=10); p.t(x + l[0], y + l[1], t, 8.5, w, b=True, ha=ha)


G = {}
def nomor(n, w, h):
    def d(f):
        G[n] = (f, w, h); return f
    return d


# ── Kartu analogi ──────────────────────────────────────────────────────────
@nomor(7, 139, 94)
def _(p):
    p.t(p.w / 2, p.h - 3.4, 'Enam Analogi Persamaan Diferensial di Sekitar Kita', 10, NAVY, b=True)
    kartu6(p, [('ikon-mobil', 'Mobil Direm', BIRU, r'$dv/dt = -kv$'), ('ikon-kopi', 'Kopi Mendingin', JINGGA, r'$dT/dt = -k(T-T_\infty)$'), ('ikon-bakteri', 'Populasi Bakteri', HIJAU, r'$dN/dt = rN(1-N/K)$'),
               ('ikon-balok', 'Defleksi Balok', JINGGA, r"$EI\,y'''' = w(x)$"), ('ikon-rc', 'Kapasitor RC Mengisi', BIRU, r'$RC\,dV/dt + V = V_0$'), ('ikon-pegasmassa', 'Pegas-Massa', MERAH, r"$m\,x'' + kx = 0$")], 87)

@nomor(143, 136, 92)
def _(p):
    p.t(p.w / 2, p.h - 3.4, 'Enam Analogi Getaran di Sekitar Kita', 10, NAVY, b=True)
    kartu6(p, [('ikon-ayunan', 'Ayunan Taman', BIRU, r'$T = 2\pi\sqrt{L/g}$'), ('ikon-suspensi', 'Suspensi Mobil', JINGGA, r'$\zeta \approx 0{,}3$ (Optimal)'), ('ikon-drum', 'Drum Dipukul', MERAH, r'$f \propto \sqrt{\mathrm{Tegangan/Massa}}$'),
               ('ikon-jam', 'Jam Pendulum', JINGGA, r'$T = 2\pi\sqrt{L/g}$'), ('ikon-jembatan', 'Tacoma Narrows', MERAH, r'$\omega_{\mathrm{eksitasi}} \to \omega_n$'), ('ikon-gitar', 'Senar Gitar', HIJAU, r'$f = \frac{1}{2L}\sqrt{T/\mu}$')], 85)

@nomor(280, 136, 92)
def _(p):
    p.t(p.w / 2, p.h - 3.4, 'Enam Analogi Sampling dan Statistik Sinyal', 10, NAVY, b=True)
    kartu6(p, [('ikon-kamera', 'Burst Kamera HP', BIRU, 'fps = Sampling Rate'), ('ikon-tol', 'Lalu Lintas Tol', JINGGA, 'Pola Harian/Mingguan'), ('ikon-speaker', 'Loudness Spotify', HIJAU, 'Normalisasi via RMS'),
               ('ikon-vinyl', 'Vinyl vs MP3', JINGGA, 'Kuantisasi & Nyquist'), ('ikon-ekg', 'EKG Jantung', MERAH, 'Crest Factor Tinggi'), ('ikon-cuaca', 'Cuaca BMKG', BIRU, 'Multi-Resolusi Sensor')], 85)

@nomor(592, 150, 52)
def _(p):
    w = (p.w - 1) / 3; h = (p.h - 1) / 2
    for i, (ikon, judul, warna, ket) in enumerate([('ikon-shower', 'Shower Air Hangat', BIRU, 'Tangan =\nSensor'), ('ikon-setir', 'Mengemudi di Jalur', ABU, 'Mata =\nSensor'), ('ikon-oven', 'Oven Termostat', JINGGA, 'On–Off →\nRipple'),
                                                   ('ikon-cuci', 'Mesin Cuci Timer', HIJAU, 'Loop\nTERBUKA'), ('ikon-titian', 'Berjalan Seimbang', MERAH, 'Loop\nSangat Cepat'), ('ikon-anggaran', 'Anggaran Bulanan', UNGU, 'Sampling\nLambat')]):
        x = 0.5 + (i % 3) * w; y = 0.5 + (1 - i // 3) * h; p.kartu(x, y, w, h); p.render(ikon, x + 2.6, y + 2.4, 20, h - 9.4); p.t(x + w / 2, y + h - 4, judul, 8.5, warna, b=True); p.t(x + 35.4, y + 9.4, ket, 8)


# ── Rantai akuisisi ────────────────────────────────────────────────────────
def rantai(p, isi, y0, y1, ket=8):
    n = len(isi); w = (p.w - 1) / n
    for i, (ikon, warna, judul) in enumerate(isi):
        x = 0.5 + i * w; p.kartu(x, y0, w - 2.4, y1 - y0); p.render(ikon, x + 2.4, y0 + 10.6, w - 7.2, y1 - y0 - 13); p.t(x + (w - 2.4) / 2, y0 + 5.9, judul, ket, warna, b=True)
        if i < n - 1: p.panah((x + w - 3.6, (y0 + y1) / 2 + 3), (x + w + 1.3, (y0 + y1) / 2 + 3), NAVY, 1.6, skala=8)

@nomor(295, 152, 37)
def _(p):
    p.t(p.w / 2, p.h - 3.4, 'Pipeline Akuisisi Data: dari Sensor ke Analytics', 10, NAVY, b=True)
    rantai(p, [('opt-sensor', JINGGA, 'Sensor'), ('opt-kondisi', BIRU, 'Signal\nConditioning'), ('opt-adc', HIJAU, 'ADC'), ('opt-edge', NAVY, 'Edge Device\n& Bus'), ('opt-server', ABU, 'Storage/\nCloud'), ('opt-dasbor', MERAH, 'Analytics')], 0.5, p.h - 7, 7.5)

@nomor(373, 152, 42)
def _(p):
    p.t(p.w / 2, p.h - 3.4, 'Pipeline Akuisisi Data Industrial Monitoring', 10, NAVY, b=True)
    rantai(p, [('opt-sensor', JINGGA, 'Sensor\n(Transducer)'), ('opt-kondisi', BIRU, 'Signal\nConditioning'), ('opt-adc', HIJAU, 'ADC\n(Resolusi Bit)'), ('opt-edge', NAVY, 'DAQ/Edge\nGateway'), ('opt-dasbor', MERAH, 'Cloud/\nDashboard')], 0.5, p.h - 7)


# ── Matematika ─────────────────────────────────────────────────────────────
@nomor(45, 141, 87)
def _(p):
    p.t(p.w / 2, p.h - 3.6, 'Analogi Mekanik–Listrik: Persamaan Diferensial yang Sama', 10, NAVY, b=True)
    m = p.w / 2; p.kartu(0.5, 17, m - 1.5, 63); p.kartu(m + 1, 17, m - 1.5, 63); p.t(m / 2, 75.6, 'Pegas-Massa-Redaman', 9, BIRU, b=True); p.t(m * 1.5, 75.6, 'RLC Seri', 9, JINGGA, b=True)
    J = p.render('mat05-mekanik', 5, 28, m - 17, 36); p.t(*J['m'], '$m$', 11); p.tunjuk(J['k'][0], 68, '$k$', J['k'], p=10); p.tunjuk(J['c'][0], 27.6, '$c$', J['c'], p=10)
    x, y = J['kanan']; p.panah((x + 1, y), (x + 10, y)); p.t(x + 6, y + 3.6, '$x(t)$', 9, MERAH)
    J = p.render('mat05-rlc', m + 5, 29, m - 10, 34); p.tunjuk(J['L'][0], 69, '$L$', J['L'], p=10); p.tunjuk(J['R'][0], 69, '$R$', J['R'], p=10); q = J['C']; p.tunjuk(q[0] + 15, q[1] - 1, '$C$', (q[0] + 1, q[1] - 1), p=10, dari=(q[0] + 13, q[1] - 1))
    x0, y0, x1, y1 = J['kotak']; p.t(x1 - 13, y0 + 5.4, '$q(t)$', 9, MERAH)
    p.t(m / 2, 22.2, r"$m\,x'' + c\,x' + k\,x = 0$", 10, BIRU); p.t(m * 1.5, 22.2, r"$L\,q'' + R\,q' + q/C = 0$", 10, JINGGA)
    p.t(12, 8.6, 'Padanan:', 8.5, NAVY, b=True)
    for i, t in enumerate([r'$m \leftrightarrow L$', r'$c \leftrightarrow R$', r'$k \leftrightarrow 1/C$', r'$x(t) \leftrightarrow q(t)$']): p.kartu(23 + i * 29.2, 3, 28.4, 11.4, '#EAF1FA'); p.t(37.2 + i * 29.2, 8.6, t, 9.5, NAVY)

@nomor(74, 127, 78)
def _(p):
    p.t(p.w / 2, p.h - 3.6, 'Sistem Massa-Pegas-Redaman dengan Eksitasi Harmonik', 10, NAVY, b=True)
    J = p.render('mat08-paksa', 4, 15, p.w - 22, 50); p.t(*J['m'], '$m$', 13); k, c = J['k'], J['c']; p.tunjuk(k[0], 67, 'Pegas $k$', k); p.tunjuk(c[0] - 2, 15.6, 'Redaman $c$', c, dari=(c[0] - 2, 17.6))
    p.t(J['kotak'][2] + 2, J['F'][1] + 1.6, r'$F(t) = F_0\sin(\omega t)$', 9.5, MERAH); a = J['atas']; p.garis((a[0], a[1] + 2.5), (a[0], a[1] + 7)); p.panah((a[0], a[1] + 5), (a[0] + 11, a[1] + 5), NAVY); p.t(a[0] + 16, a[1] + 5, '$x(t)$', 9.5, NAVY)
    p.t(p.w / 2, 6, r"$m\,x'' + c\,x' + k\,x = F_0\sin(\omega t)$", 11, NAVY)

@nomor(84, 131, 81)
def _(p):
    p.t(p.w / 2, p.h - 3.6, 'Kompresor Sentrifugal #3 pada Fondasi Pegas-Redaman', 10, NAVY, b=True)
    J = p.render('mat09-kompresor', 24, 16, 82, 56); p.tunjuk(12, 34, 'Pegas $k$', J['k1'], dari=(19.6, 34)); p.tunjuk(12, 24, 'Redaman $c$', J['c'], dari=(21.6, 24)); p.t(10.5, 62, '$m = 50$ kg', 9, NAVY, b=True); p.garis((19.5, 62), J['motor']); p.a.add_patch(Circle(J['motor'], 0.45, color='#2b2f36', zorder=8))
    F = J['F']; p.t(F[0] + 3, F[1] + 2, r'$F_0\sin(\omega t)$', 9.5, MERAH, ha='left'); p.t(F[0] + 3, F[1] - 4, r'$\omega = 63$ rad/s', 8.5, MERAH, ha='left'); q = J['pelatKanan']; p.panah((q[0] + 9, q[1] - 11), (q[0] + 9, q[1] - 2), NAVY); p.t(q[0] + 11, q[1] - 8, '$x(t)$', 9, NAVY, ha='left')
    p.t(p.w / 2, 11, r'$\omega_n = \sqrt{k/m} \approx 63{,}25$ rad/s $\approx \omega$ Operasi (Near-Resonansi)', 8.5, MERAH); p.t(p.w / 2, 4.6, r'$L(D) = mD^2 + cD + k = 50D^2 + 200D + 2\times 10^5$', 9.5, NAVY)

@nomor(93, 133, 84)
def _(p):
    p.t(p.w / 2, p.h - 3.6, 'Sirkuit RLC Seri dengan Sumber Tegangan Step', 10, NAVY, b=True)
    J = p.render('mat10-rlc', 10, 17, p.w - 20, 50); y = 72.6
    p.tunjuk(J['R'][0], y, 'Resistor $R$', J['R']); p.tunjuk(J['L'][0], y, 'Induktor $L$', J['L']); q = J['C']; p.tunjuk(q[0] - 31, q[1] - 9, 'Kapasitor $C$', (q[0] - 8, q[1] - 3), dari=(q[0] - 21.6, q[1] - 7.6))
    q = J['V']; p.t(q[0] + 25, q[1] - 0.4, r'$V_0\,u(t)$', 10, HIJAU); p.garis((q[0] + 18.6, q[1] - 0.4), (q[0] + 1, q[1])); p.a.add_patch(Circle((q[0] + 1, q[1]), 0.45, color='#2b2f36', zorder=8))
    q = J['S']; p.tunjuk(q[0], q[1] - 12, 'Sakelar', q); q = J['i']; p.panah((q[0] - 8, q[1] - 6.5), (q[0] + 2, q[1] - 6.5)); p.t(q[0] - 3, q[1] - 10.5, r"$i(t) = q'(t)$", 9, MERAH)
    p.t(p.w / 2, 7.4, r"$L\,q'' + R\,q' + \dfrac{1}{C}\,q = V_0\,u(t)$", 11, NAVY)

@nomor(15, 135, 102)
def _(p):
    p.t(p.w / 2, p.h - 3.8, 'Hukum Pendinginan Newton: Bola Tembaga 100 °C ke 20 °C', 10, NAVY, b=True)
    g = p.grafik(14, 12, p.w - 18, 76, 'Waktu $t$ (menit)', 'Suhu $T$ (°C)'); t = np.linspace(0, 40, 400); g.plot(t, 20 + 80 * np.exp(-0.1 * t), color=JINGGA, lw=2.2, label=r'$T(t) = 20 + 80\,e^{-0{,}1t}$'); g.axhline(20, color=BIRU, ls='--', lw=1.4, label=r'Asimptot $T_m = 20$ °C')
    g.axvline(10, color=ABU, ls=':', lw=1); g.plot(10, 49.43, 'o', color=MERAH, ms=7); g.set_xlim(-1, 41); g.set_ylim(12, 104); g.text(10.6, 97, r'$\tau = 1/k = 10$ menit', fontsize=8.5, color=ABU); g.annotate(r'$T(10) \approx 49{,}43$ °C', (10.4, 50), (13, 60), fontsize=9, color=MERAH, arrowprops=dict(arrowstyle='-|>', color=MERAH, lw=1.2, shrinkB=3))
    g.legend(loc='upper center', bbox_to_anchor=(0.5, 1.1), ncol=2, fontsize=8.5, frameon=False); p.render('mat02-bola', 76, 44, 50, 42)

@nomor(36, 143, 104)
def _(p):
    p.t(p.w / 2, p.h - 3.8, 'Studi Kasus: Pendinginan Coran Aluminium (Die Casting)', 10, NAVY, b=True); p.t(p.w / 2, p.h - 9.4, r"$T' + kT = kT_\infty$, Tiga Skenario Percepatan Pendinginan", 8.5, NAVY)
    g = p.grafik(15, 12, p.w - 19, 72, 'Waktu $t$ (menit)', 'Suhu $T$ (°C)'); t = np.linspace(0, 90, 500)
    for k, w, n in ((0.04, MERAH, 'Alami $k=0{,}04$/menit'), (0.08, JINGGA, 'Kipas $k=0{,}08$/menit'), (0.12, HIJAU, 'Spray Mist $k=0{,}12$/menit')): g.plot(t, 30 + 420 * np.exp(-k * t), color=w, lw=2, label=n); g.plot(np.log(420 / 50) / k, 80, 'o', color=w, ms=6)
    g.axhline(80, color=ABU, ls='--', lw=1); g.axhline(30, color=ABU, ls=':', lw=1); g.set_xlim(-2, 92); g.set_ylim(5, 470); g.text(91.5, 86, r'$T_{\mathrm{aman}} = 80$ °C', ha='right', fontsize=8.5, color=ABU); g.text(91.5, 10.5, r'$T_\infty = 30$ °C', ha='right', fontsize=8.5, color=ABU)
    g.legend(loc='upper center', bbox_to_anchor=(0.48, 1.12), ncol=3, fontsize=8, frameon=False, handlelength=1.5, columnspacing=1.2); p.render('mat04-coran', 74, 35, 62, 46)

@nomor(46, 142, 111)
def _(p):
    p.t(p.w / 2, p.h - 3.8, 'Respons Suspensi Setelah Melewati Polisi Tidur', 10, NAVY, b=True); p.t(p.w / 2, p.h - 9.4, r"$m\,y''+c\,y'+k\,y=0$,  $m=400$ kg, $k=2500$ N/m, $y(0)=5$ cm, $y'(0)=0$", 8.5, NAVY)
    g = p.grafik(14, 12, p.w - 18, 84, 'Waktu $t$ (s)', 'Simpangan Bodi $y(t)$ (cm)'); t = np.linspace(0, 3, 500); m, k = 400, 2500
    for c, w, n in ((2400, JINGGA, 'A: $c=2400$ (Overdamped)'), (2000, UNGU, 'B: $c=2000$ (Critically Damped)'), (800, TOSKA, 'C: $c=800$ (Underdamped)')):
        a, d = c / 2 / m, (c / 2 / m) ** 2 - k / m; q = np.sqrt(abs(d)); y = 5 * np.exp(-a * t) * (1 + a * t if q < 1e-9 else np.cosh(q * t) + a / q * np.sinh(q * t) if d > 0 else np.cos(q * t) + a / q * np.sin(q * t)); g.plot(t, y, color=w, lw=2, label=n)
    g.axhline(0, color=ABU, ls='--', lw=0.8); g.set_xlim(-0.08, 3.1); g.set_ylim(-3.1, 5.3); g.legend(loc='lower right', fontsize=8.5, frameon=False); p.render('ikon-suspensi', 80, 50, 50, 43)

@nomor(56, 143, 104)
def _(p):
    p.t(p.w / 2, p.h - 3.8, 'Profil Temperatur Radial Pipa Uap Industri', 10, NAVY, b=True); p.t(p.w / 2, p.h - 9.4, r'Solusi Euler–Cauchy: $T(r) = c_1 + c_2\,\ln r$', 8.5, NAVY)
    g = p.grafik(15, 12, p.w - 19, 78, 'Radius $r$ (mm)', 'Temperatur $T(r)$ (°C)'); r = np.linspace(50, 100, 300); g.plot(r, 200 - 160 * np.log(r / 50) / np.log(2), color=MERAH, lw=2.2); g.plot([50, 100], [200, 40], 'o', color='#E0A400', ms=7); g.plot(75, 200 - 160 * np.log(1.5) / np.log(2), 'D', color=BIRU, ms=6)
    g.set_xlim(47, 102.5); g.set_ylim(28, 210); g.text(51.6, 201, r'$T(R_1) = 200$ °C (Dinding Dalam)', fontsize=8.5, va='center'); g.text(97.4, 37, r'$T(R_2) = 40$ °C (Dinding Luar)', fontsize=8.5, ha='right', va='center'); g.text(73.4, 101, r'$T(75\ \mathrm{mm}) \approx 106{,}4$ °C', fontsize=8.5, color=BIRU, ha='right', va='center')
    p.render('mat06-pipa', 86, 44, 48, 40)

@nomor(66, 152, 107)
def _(p):
    p.t(p.w / 2, p.h - 3.8, 'Sayap Pesawat Tirus: Empat Mode Basis Euler–Cauchy Orde 4', 10, NAVY, b=True); p.t(p.w / 2, p.h - 9.4, r"$x^4y^{(4)} + 8x^3y''' + 12x^2y'' = 0 \;\Rightarrow\; m = 0,\ 1,\ -1,\ -2$", 9, NAVY)
    g = p.grafik(17, 12, p.w - 22, 58, 'Jarak dari Titik Maya $x$ (m)', 'Nilai Mode Basis (Skala Log)'); x = np.linspace(0.3, 6, 500); g.set_yscale('log'); g.grid(which='minor', color='#EDF1F6', lw=0.4)
    for y, w, l, n in ((x * 0 + 1, BIRU, '-', '$1$  ($m=0$, Konstan)'), (x, JINGGA, '-', '$x$  ($m=1$, Regular)'), (1 / x, UNGU, '--', r'$x^{-1}$  ($m=-1$, Singular di $x \to 0$)'), (x ** -2, MERAH, '--', r'$x^{-2}$  ($m=-2$, Singular di $x \to 0$)')): g.plot(x, y, color=w, ls=l, lw=1.9, label=n)
    g.axvspan(0.3, 1, color='#FBEDEE', zorder=0); g.axvline(1, color='#C79A1C', ls=':', lw=1.4); g.set_xlim(0, 6.3); g.set_ylim(0.0012, 20); g.legend(loc='lower center', bbox_to_anchor=(0.56, 0.005), ncol=2, fontsize=8, frameon=False, handlelength=2)
    J = p.render('mat07-sayap', 34, 71.5, 84, 22.5); k = J['kotak']; p.t(k[0] - 2, J['ujung'][1], 'Ujung\n$x = 1$', 8, ABU, ha='right'); p.t(k[2] + 2, J['ujung'][1], 'Pangkal\n$x = 6$', 8, ABU, ha='left')

@nomor(114, 152, 83)
def _(p):
    p.t(p.w / 2, p.h - 3.8, 'Studi Kasus PWM: Duty 30% → 60% → 80% pada Motor DC', 10, NAVY, b=True); t = np.linspace(-0.3, 8, 2000); u = lambda a: (t >= a) * 1.0; W = 90
    a = p.grafik(13, 48, W, 23, None, r'$V_{avg}(t)$ (V)'); a.plot(t, 3.6 * u(0) + 3.6 * u(2) + 2.4 * u(5), color=BIRU, lw=1.8); a.axhline(9.6, color=ABU, ls='--', lw=0.8); a.set_xlim(-0.4, 8.2); a.set_ylim(-0.6, 11.4); a.set_xticklabels([]); a.text(-0.25, 9.3, '9,6 V (80% Duty)', fontsize=8, color=ABU, va='top')
    p.t(13 + W / 2, 73.4, r'$V_{avg}(t) = 3{,}6\,u(t) + 3{,}6\,u(t-2) + 2{,}4\,u(t-5)$', 8.5, BIRU)
    f = lambda A, d: A * 15 * (1 - np.exp(-np.maximum(t - d, 0) / 0.5)); b = p.grafik(13, 11, W, 28, 'Waktu $t$ (s)', r'$\omega(t)$ (rpm)'); b.plot(t, f(3.6, 0) + f(3.6, 2) + f(2.4, 5), color=JINGGA, lw=1.8); b.axhline(144, color=ABU, ls='--', lw=0.8); b.set_xlim(-0.4, 8.2); b.set_ylim(-8, 165); b.set_yticks([0, 50, 100, 150]); b.text(-0.25, 140, 'Kecepatan Akhir 144 rpm', fontsize=8, color=ABU, va='top')
    p.t(13 + W / 2, 42.4, r"$\tau\,\omega' + \omega = K\,V_{avg}(t)$,  $\tau = 0{,}5$ s", 8.5, JINGGA); p.kartu(106, 14, 45.5, 56); p.render('mat12-pwm', 108.5, 28, 40.5, 38); p.t(128.7, 21, 'Driver PWM\ndan Motor DC', 8.5, NAVY, b=True)

@nomor(133, 152, 94)
def _(p):
    p.t(p.w / 2, p.h - 3.8, 'Spektrum Getaran Pompa Sentrifugal 1500 rpm', 10, NAVY, b=True); f = np.arange(0, 150.01, 0.5); W = 92
    for y0, w, jd, pk in ((51.5, HIJAU, 'Mesin Sehat: Puncak Hanya di 1× dan 2×', {25: 1, 50: 0.4}), (11, MERAH, 'Bearing Rusak: Puncak Baru di BPFO ≈ 95 Hz', {25: 1, 50: 0.4, 95: 0.7})):
        g = p.grafik(13, y0, W, 29, 'Frekuensi (Hz)' if y0 < 20 else None, '$|X(f)|$'); g.plot(f, sum(a * np.maximum(0, 1 - abs(f - c) / 0.5) for c, a in pk.items()), color=w, lw=1.5); g.set_xlim(0, 150); g.set_ylim(-0.03, 1.12); g.set_yticks([0, 0.5, 1]); p.t(13 + W / 2, y0 + 32.6, jd, 8.5, w, b=True)
        if y0 > 20: g.set_xticklabels([])
        g.text(27, 0.94, '1× = 25 Hz', fontsize=8, va='center'); g.text(52, 0.4, '2× = 50 Hz', fontsize=8, va='center')
        if 95 in pk: g.text(97, 0.68, 'BPFO ≈ 95 Hz\n(Bearing Rusak)', fontsize=8, color=MERAH, va='center', fontweight='bold')
    p.kartu(108, 20, 43.5, 58); p.render('mat14-pompa', 110.5, 35, 38.5, 36); p.t(129.7, 28.4, 'Motor, Kopling,\nBearing, dan Pompa', 8.5, NAVY, b=True)


# ── Getaran ────────────────────────────────────────────────────────────────
@nomor(140, 122, 105)
def _(p):
    p.t(p.w / 2, p.h - 3.8, 'Getaran Bebas 1-DoF dan Free Body Diagram', 10, NAVY, b=True); J = p.render('get01-sdof', 6, 50, 96, 42); p.t(*J['m'], '$m$', 13); k, c = J['k'], J['c']; p.tunjuk(k[0], 95, 'Pegas $k$', k); p.tunjuk(c[0], 50.6, 'Redaman $c$', c, dari=(c[0], 52.6))
    a, b = J['seimbang0'], J['seimbang1']; p.garis((b[0], b[1] - 6), (b[0], b[1] + 1), NAVY, 0.9, '--'); p.panah((b[0], b[1] - 1.5), (b[0] + 11, b[1] - 1.5), NAVY); p.t(b[0] + 13, b[1] - 1.5, '$x(t)$', 9.5, NAVY, ha='left'); p.t(b[0] + 1, b[1] + 3.6, 'Posisi Keseimbangan', 8, NAVY)
    p.kartu(0.5, 11, p.w - 1, 36); benda_bebas(p, 61, 28, 22, 20, '$m$', [((-11, 5), (-27, 5), r'$kx$', (-31, 5), 'center', BIRU), ((-11, -5), (-27, -5), r'$c\dot{x}$', (-31, -5), 'center', HIJAU), ((14, 5), (30, 5), r'$\dot{x}$', (33, 5), 'center', ABU), ((14, -5), (30, -5), r'$\ddot{x}$', (33, -5), 'center', ABU)])
    p.t(5, 42, 'Free Body Diagram', 8.5, NAVY, b=True, ha='left'); p.t(p.w / 2, 5.4, r'$m\ddot{x} + c\dot{x} + kx = 0$', 11, NAVY)

def paksa(p, judul, F, pers, uraian=None):
    p.t(p.w / 2, p.h - 3.8, judul, 10, NAVY, b=True); m = p.w / 2; b = 12 if not uraian else 17; p.kartu(0.5, b, m - 1.5, p.h - b - 8); p.kartu(m + 1, b, m - 1.5, p.h - b - 8); y = p.h - 13; p.t(m / 2, y, 'Sistem 1-DoF', 9, BIRU, b=True); p.t(m * 1.5, y, 'Free Body Diagram', 9, JINGGA, b=True)
    J = p.render('get02-gantung', 7, b + 5, m - 24, y - b - 11); p.t(*J['m'], 'Massa $m$', 9, b=True); k, c = J['k'], J['c']; p.t(k[0] - 1.5, k[1], '$k$', 11, ha='right'); p.t(c[0] + 1.5, c[1], '$c$', 11, ha='left'); p.t(J['F'][0] + 2, J['F'][1], F, 9, MERAH, ha='left')
    a, z = J['x0'], J['x1']; p.garis((a[0] - 4, a[1]), (a[0] + 3, a[1])); p.panah(a, z, NAVY); p.t(a[0] + 2, (a[1] + z[1]) / 2, '$x(t)$', 9.5, NAVY, ha='left')
    c = (b + y - 4) / 2; benda_bebas(p, m * 1.5 - 2, c, 30, 24, '$m$', [((-9, 12), (-9, 34), r'$kx$', (-13.5, 26), 'center', BIRU), ((9, 12), (9, 34), r'$c\dot{x}$', (13.5, 26), 'center', HIJAU), ((0, -12), (0, -33), F, (2.4, -26), 'left', MERAH), ((22, 9), (22, -9), r'$\ddot{x}$', (25.5, 0), 'center', ABU)])
    p.t(p.w / 2, 5.4 if not uraian else 11.6, pers, 10.5, NAVY)
    if uraian: p.t(p.w / 2, 4.6, uraian, 9.5, NAVY)

@nomor(148, 145, 118)
def _(p): paksa(p, 'Tiga Elemen Dasar Sistem Getaran: Massa, Pegas, Peredam', '$F(t)$', r'$\Sigma F = m\ddot{x}$:   $m\ddot{x} = F(t) - c\dot{x} - kx$')

@nomor(168, 136, 125)
def _(p): paksa(p, 'Getaran Paksa 1-DoF dengan Eksitasi Harmonik', r'$F_0\sin(\omega t)$', r'$\Sigma F = m\ddot{x}$:   $F_0\sin(\omega t) - c\dot{x} - kx = m\ddot{x}$', r'$m\ddot{x} + c\dot{x} + kx = F_0\sin(\omega t)$')

@nomor(188, 152, 78)
def _(p):
    m = p.w / 2; p.kartu(0.5, 0.5, m - 1.5, p.h - 1); p.kartu(m + 1, 0.5, m - 1.5, p.h - 1); p.t(m / 2, p.h - 5.4, 'Base Motion (Pondasi Bergerak)', 9, BIRU, b=True); p.t(m * 1.5, p.h - 5.4, 'Rotating Unbalance', 9, JINGGA, b=True)
    J = p.render('get06-basis', 10, 17, m - 28, 47); p.t(*J['m'], '$m$', 12); p.t(J['k'][0] - 1.2, J['k'][1], '$k$', 10, ha='right'); p.t(J['c'][0] + 1.2, J['c'][1], '$c$', 10, ha='left'); q = J['dasar']; p.t(q[0] - 1, q[1] - 0.2, 'Pondasi', 8, b=True)
    q = J['xKanan']; x = 62; p.panah((x, q[1] - 5), (x, q[1] + 6), NAVY); p.t(x + 1.6, q[1], '$x(t)$', 9, NAVY, ha='left'); y = J['dasarKiri'][1] + 1; p.panah((x, y - 4), (x, y + 7), MERAH); p.t(x + 1.6, y + 1.6, '$y(t)$', 9, MERAH, ha='left'); p.t(m / 2, p.h - 10.4, r'$y(t) = Y\sin(\omega t)$', 8.5, MERAH)
    p.t(m / 2, 11.4, r'$m\ddot{x} + c(\dot{x}-\dot{y}) + k(x-y) = 0$', 8.5, NAVY); p.t(m / 2, 5.4, r'$m\ddot{x}+c\dot{x}+kx = kY\sin\omega t + cY\omega\cos\omega t$', 8, NAVY)
    J = p.render('get06-rotor', m + 13, 17, m - 28, 48); r = J['m0']; o = J['pusat']; p.tunjuk(m + 60, 60, '$m_0$', r, MERAH, 10, dari=(m + 57, 59.6)); p.panah(o, r, NAVY, 1.1, '<|-|>', 5); p.t(m + 13.5, o[1] + 6, '$e$', 10, NAVY); p.garis((m + 15, o[1] + 5.6), ((o[0] + r[0]) / 2, (o[1] + r[1]) / 2), ABU, 0.6)
    p.t(m + 65, o[1] + 0.6, r'$F = m_0 e\,\omega^2$', 8.5, MERAH); p.t(J['k1'][0] - 6.4, J['M'][1] + 1.6, '$M$', 10, ha='right'); p.t(J['k1'][0] - 5.4, J['k1'][1], r'$\frac{k}{2}$', 11, ha='right'); p.t(J['k2'][0] + 9.5, J['k2'][1], r'$\frac{k}{2}$', 11, ha='left'); q = J['xKanan']; p.panah((q[0] + 4, q[1] - 6), (q[0] + 4, q[1] + 4), NAVY); p.t(q[0] + 5.6, q[1] - 1.4, '$x(t)$', 9, NAVY, ha='left')
    p.t(m * 1.5, 8, r'$M\ddot{x} + c\dot{x} + kx = m_0 e\,\omega^2\sin(\omega t)$', 9, NAVY)

def dua(p, nama, x, y, w, h, red=False):
    J = p.render(nama, x, y, w, h)
    for i in (1, 2): p.t(*J[f'm{i}'], f'$m_{i}$', 11, 'white' if i == 1 else '#1b1e23')
    return J

@nomor(198, 152, 93)
def _(p):
    p.t(p.w / 2, p.h - 3.8, 'Sistem Referensi: Dua Massa, Tiga Pegas', 10, NAVY, b=True); p.t(p.w / 2, p.h - 9.2, '$m_1 = m_2 = 1$ kg,  $k_1 = k_2 = k_3 = 100$ N/m', 8.5, NAVY); J = dua(p, 'get07-referensi', 10, 39, p.w - 20, 34)
    for i in (1, 2, 3): p.t(J[f'k{i}'][0], J[f'k{i}'][1] + 2.6, f'$k_{i}$', 10)
    for i in (1, 2): q = J[f'a{i}']; p.garis((q[0], q[1] + 1.6), (q[0], q[1] + 6)); p.panah((q[0], q[1] + 4), (q[0] + 11, q[1] + 4), NAVY); p.t(q[0] + 14.4, q[1] + 4, f'$x_{i}$', 9.5, NAVY)
    m = p.w / 2; p.kartu(0.5, 0.5, m - 1.5, 36); p.kartu(m + 1, 0.5, m - 1.5, 36); p.t(m / 2, 32.4, 'FBD Massa 1 (untuk $x_1 > x_2 > 0$)', 8.5, BIRU, b=True); p.t(m * 1.5, 32.4, 'FBD Massa 2 (untuk $x_1 > x_2 > 0$)', 8.5, JINGGA, b=True)
    benda_bebas(p, 35, 19, 13, 12, '$m_1$', [((-6.5, 0), (-18, 0), r'$k_1x_1$', (-13, 4.4), 'center', BIRU), ((18, 0), (6.5, 0), r'$k_2(x_1-x_2)$', (18, 4.4), 'center', HIJAU)], '#C9CFD6'); benda_bebas(p, m + 40, 19, 13, 12, '$m_2$', [((-18, 0), (-6.5, 0), r'$k_2(x_1-x_2)$', (-18, 4.4), 'center', HIJAU), ((18, 0), (6.5, 0), r'$k_3x_2$', (13, 4.4), 'center', BIRU)])
    p.t(m / 2, 6.8, r'$m_1\ddot{x}_1 = -k_1x_1 - k_2(x_1-x_2)$', 9, NAVY); p.t(m * 1.5, 6.8, r'$m_2\ddot{x}_2 = -k_2(x_2-x_1) - k_3x_2$', 9, NAVY)

@nomor(200, 152, 51)
def _(p):
    m = p.w / 2
    for x0, nama, jd, w, arah, ket in ((0.5, 'get07-fase', r'Mode 1 (In-Phase): $\omega_1 = 10$ rad/s', HIJAU, (1, 1), 'Pegas Tengah Tidak Meregang/Menekan'), (m + 1, 'get07-lawan', r'Mode 2 (Anti-Phase): $\omega_2 \approx 17{,}32$ rad/s', MERAH, (1, -1), 'Pegas Tengah Meregang-Menekan 2 Kali')):
        p.kartu(x0, 0.5, m - 1.5, p.h - 1); c = x0 + (m - 1.5) / 2; p.t(c, p.h - 5.4, jd, 9, w, b=True); J = dua(p, nama, x0 + 4, 11, m - 9.5, 24)
        for i in (1, 2): q = J[f'a{i}']; s = arah[i - 1]; p.panah((q[0] - 5 * s, q[1] + 4), (q[0] + 6 * s, q[1] + 4), w)
        p.t(c, 6, ket, 8.5, w)

@nomor(151, 152, 54)
def _(p):
    p.t(p.w / 2, p.h - 3.6, 'Hierarki Derajat Kebebasan (DoF)', 10, NAVY, b=True); w = (p.w - 1) / 4
    for i, (n, jd, wr, ket) in enumerate((('get02-dof1', '1-DoF', BIRU, '1 Koordinat: $x$'), ('get02-dof2', '2-DoF', JINGGA, 'Quarter-Car'), ('get02-dofn', 'MDoF', HIJAU, 'Gedung $n$ Lantai'), ('get02-kontinu', 'Continuous ($\\infty$-DoF)', UNGU, 'Beam: $w(x,t)$'))):
        x = 0.5 + i * w; p.kartu(x, 0.5, w, p.h - 7.5); p.t(x + w / 2, p.h - 11, jd, 8.5, wr, b=True); J = p.render(n, x + 4, 9, w - (13 if i < 3 else 8), 31, ('l' if i < 3 else 'c', 'c')); p.t(x + w / 2, 5, ket, 8); k = J['kotak']
        if i == 0: q = J['kanan']; p.panah((k[2] + 2, q[1] + 4), (k[2] + 2, q[1] - 5), NAVY); p.t(k[2] + 5, q[1], '$x$', 9, NAVY)
        if i == 1: a, b = k[3] - 4, k[1] + 12; [p.panah((k[2] + 1.6, y - 3.5), (k[2] + 1.6, y + 4.5), NAVY) or p.t(k[2] + 5, y, t, 9, NAVY) for y, t in ((a, '$x_1$'), (b, '$x_2$'))]
        if i == 2: [p.t(k[2] + 3.4, J[f'x{j}'][1], f'$x_{j}$', 9, NAVY) for j in (1, 2, 3)]

@nomor(207, 152, 52)
def _(p):
    p.t(p.w / 2, p.h - 3.6, 'Sistem Referensi 2-DoF dengan Damper', 10, NAVY, b=True); p.t(p.w / 2, p.h - 8.6, '$m = 1$ kg,  $k = 100$ N/m,  $c = 0{,}5$ N·s/m (Semua Sama)', 8, NAVY); J = dua(p, 'get08-fbd', 1, 7, 95, 33)
    for i in (1, 2, 3): p.t(J[f'k{i}'][0], J[f'k{i}'][1] + 2.4, f'$k_{i}$', 9); p.t(J[f'c{i}'][0], J[f'c{i}'][1] - 1.5, f'$c_{i}$', 9)
    for i in (1, 2): q = J[f'a{i}']; p.panah((q[0] - 8, q[1] + 3), (q[0], q[1] + 3), NAVY); p.t(q[0] + 4.6, q[1] + 3.4, f'$x_{i}(t)$', 8, NAVY)
    p.kartu(98, 0.5, 53.5, 41)
    p.t(124.7, 37.6, 'Gaya Pegas untuk $x_1 > x_2 > 0$', 8, NAVY); kiri, kanan = ((-4.5, 0), (-15, 0)), ((15, 0), (4.5, 0))
    benda_bebas(p, 121, 27, 9, 7.6, '$m_1$', [(*kiri, r'$k_1x_1$', (-11, 3.8), 'center', BIRU), (*kanan, r'$k_2(x_1-x_2)$', (16, 3.8), 'center', HIJAU)], '#C9CFD6'); benda_bebas(p, 128.5, 14.4, 9, 7.6, '$m_2$', [((-15, 0), (-4.5, 0), r'$k_2(x_1-x_2)$', (-16, 3.8), 'center', HIJAU), (*kanan, r'$k_3x_2$', (11, 3.8), 'center', BIRU)])
    p.t(124.7, 6, r'Newton: $m_i\ddot{x}_i = \Sigma F_i$', 8.5, NAVY)

@nomor(209, 152, 86)
def _(p):
    p.t(p.w / 2, p.h - 3.8, 'Matriks Kekakuan [K] Langsung dari Connectivity', 10, NAVY, b=True); J = dua(p, 'get07-referensi', 14, 45, p.w - 28, 31); W = {1: BIRU, 2: HIJAU, 3: JINGGA}
    for i in (1, 2, 3): p.t(J[f'k{i}'][0], J[f'k{i}'][1] + 2.8, f'$k_{i}$', 10.5, W[i])
    y = 41.4; k = J['kotak']; p.t(k[0] + 3, y, 'Dinding', 8, ABU); p.t(k[2] - 3, y, 'Dinding', 8, ABU); p.t(J['m1'][0], y, 'Baris/Kolom 1', 8, ABU); p.t(J['m2'][0], y, 'Baris/Kolom 2', 8, ABU)
    p.t(9, 20, '$[K]$ =', 11, NAVY)
    for r in (0, 1):
        for c in (0, 1): p.kartu(17 + c * 33, 20 - r * 15.6, 33, 15.6, '#E6F0FA' if r == c else '#FBEDEE', BIRU if r == c else MERAH); p.t(33.5 + c * 33, 27.8 - r * 15.6, ('$K_{11} = k_1 + k_2$', '$K_{12} = -k_2$', '$K_{21} = -k_2$', '$K_{22} = k_2 + k_3$')[r * 2 + c], 8.5, BIRU if r == c else MERAH)
    p.t(88, 20, '=', 12, NAVY)
    for r in (0, 1):
        for c in (0, 1): p.t(100 + c * 15, 25 - r * 10, (('200', '−100'), ('−100', '200'))[r][c], 11, BIRU if r == c else MERAH, b=True)
    for x, s in ((91.6, 1), (123.4, -1)): p.a.plot([x + 1.6 * s, x, x, x + 1.6 * s], [30.6, 30.6, 9.4, 9.4], color=NAVY, lw=1.3)
    p.t(130, 20, 'N/m', 9.5, NAVY)

@nomor(217, 79, 125)
def _(p):
    p.t(p.w / 2, p.h - 4, 'Shear Building 3 Lantai', 10, NAVY, b=True); J = p.render('get09-gedung', 14, 32, 46, 82)
    for i in (1, 2, 3): p.t(J[f'l{i}'][0], J[f'l{i}'][1], '$m$', 9, 'white' if i < 3 else '#1b1e23', b=True); q = J[f'x{i}']; p.panah((3, q[1] + 1), (12, q[1] + 1), NAVY); p.t(7.4, q[1] + 4.6, f'$x_{i}$', 9.5, NAVY); q = J[f'k{i}']; p.t(71, q[1], '$k$', 10, BIRU); p.garis((69, q[1]), (q[0] + 1.4, q[1]), ABU, 0.6)
    p.t(p.w / 2, 27, r'$m = 5000$ kg,  $k = 8\times 10^6$ N/m', 9, NAVY); p.t(p.w / 2, 20, r'$[M]\{\ddot{x}\} + [K]\{x\} = \{0\}$,  $M = m\,I_3$', 9, NAVY); p.t(17, 8.6, '$K = k$', 10, NAVY)
    for r, B in enumerate(((2, -1, 0), (-1, 2, -1), (0, -1, 1))):
        for c, v in enumerate(B): p.t(32 + c * 10, 13.4 - r * 4.8, str(v).replace('-', '−'), 9.5, NAVY)
    for x, s in ((26, 1), (58, -1)): p.a.plot([x + 1.4 * s, x, x, x + 1.4 * s], [16, 16, 1.6, 1.6], color=NAVY, lw=1.2)

@nomor(227, 133, 81)
def _(p):
    p.t(p.w / 2, p.h - 3.8, 'Tuned Mass Damper (TMD) pada Struktur Utama', 10, NAVY, b=True); J = p.render('get10-tmd', 27, 3, 50, 70); L = lambda t, x, y, k, w='#1b1e23': (p.t(x, y, t, 9, w, ha='right' if x < 40 else 'left', b=True), p.garis((x + (1 if x < 40 else -1), y), k), p.a.add_patch(Circle(k, 0.45, color='#2b2f36', zorder=8)))
    p.t(*J['M'], '$M$', 12, 'white'); p.t(*J['ma'], '$m_a$', 10); L('Pegas TMD $k_a$', 26, J['ka'][1], J['ka']); L('Peredam TMD $c_a$', 77, J['ca'][1], J['ca']); L('Pegas $k$', 26, J['k'][1], J['k']); L('Peredam $c$', 77, J['c'][1], J['c']); p.t(*J['dasar'], 'Fondasi (Tetap)', 8, b=True)
    p.t(J['F'][0] - 2, J['F'][1] - 5.5, r'$F_0\sin(\omega t)$', 9.5, MERAH, ha='right'); a = J['makanan']; p.panah((a[0] + 6, a[1] - 4), (a[0] + 6, a[1] + 5), NAVY); p.t(a[0] + 8, a[1], '$x_a(t)$', 9.5, NAVY, ha='left'); y = J['M'][1]; x = J['kotak'][2]; p.panah((x + 2, y - 4), (x + 2, y + 5), NAVY); p.t(x + 4, y, '$x(t)$', 9.5, NAVY, ha='left')
    p.kartu(107, 40, 25.5, 30, '#EAF1FA'); p.t(119.7, 64, 'Rasio Desain', 8.5, NAVY, b=True); p.t(119.7, 56.5, r'$\mu = m_a/M$', 9.5, NAVY); p.t(119.7, 48, r'$\omega_a = \sqrt{k_a/m_a}$', 9.5, NAVY)

def dmf(r, z): return 1 / np.sqrt((1 - r * r) ** 2 + (2 * z * r) ** 2)

@nomor(173, 152, 96)
def _(p):
    p.t(p.w / 2, p.h - 3.8, 'Studi Kasus Punch Press: 1800 rpm (Lama) vs 2200 rpm (Baru)', 10, NAVY, b=True); g = p.grafik(13, 12, p.w - 17, 71, r'Rasio Frekuensi $r = \omega/\omega_n$', 'Dynamic Magnification Factor (DMF)'); r = np.linspace(0.05, 2.2, 1200); g.plot(r, dmf(r, 0.05), color=BIRU, lw=2, label=r'DMF Sistem Punch Press ($\zeta = 0{,}05$)'); g.axvline(1, color=ABU, ls=':', lw=0.9)
    g.set_xlim(0.05, 2.2); g.set_ylim(0, 12); g.plot(0.82, 2.97, 'o', color=HIJAU, ms=8); g.plot(1.003, 9.94, 'o', color=MERAH, ms=8); K = lambda w, f: dict(boxstyle='round,pad=0.35', fc=f, ec=w, lw=0.8)
    g.annotate('1800 rpm (Lama)\n$r = 0{,}820$; DMF = 2,97', (0.82, 2.97), (0.12, 6), fontsize=8.5, color=HIJAU, bbox=K(HIJAU, '#E8F6EF'), arrowprops=dict(arrowstyle='-', color=HIJAU, lw=0.9)); g.annotate('2200 rpm (Baru)\n$r = 1{,}003$; DMF = 9,94\n≈ Tepat Resonansi', (1.003, 9.94), (1.1, 9.3), fontsize=8.5, color=MERAH, bbox=K(MERAH, '#FBEAEC'), arrowprops=dict(arrowstyle='-', color=MERAH, lw=0.9)); g.legend(loc='lower center', bbox_to_anchor=(0.5, 0.985), ncol=2, fontsize=8.5, frameon=False); p.render('get04-press', 109, 28, 40, 50)

@nomor(183, 152, 91)
def _(p):
    p.t(p.w / 2, p.h - 3.8, 'Studi Kasus Blower: Sebelum vs Sesudah Kekakuan Fondasi Naik 50%', 10, NAVY, b=True); g = p.grafik(13, 12, p.w - 17, 66, r'Rasio Frekuensi $r = \omega/\omega_n$', 'Dynamic Magnification Factor (DMF)'); r = np.linspace(0.05, 2.2, 1400); g.plot(r, dmf(r, 0.05), color=BIRU, lw=2, label=r'DMF Awal ($\zeta = 0{,}050$)'); g.plot(r, dmf(r, 0.05 / np.sqrt(1.5)), color=HIJAU, lw=1.7, ls='--', label=r'DMF Setelah $k$ Naik 50% ($\zeta = 0{,}041$)'); g.axvline(1, color=ABU, ls=':', lw=0.9)
    g.set_xlim(0.05, 2.2); g.set_ylim(0, 13); g.plot(0.95, 7.35, 'o', color=MERAH, ms=8); g.plot(0.776, 2.48, 'o', color=HIJAU, ms=8); K = lambda w, f: dict(boxstyle='round,pad=0.35', fc=f, ec=w, lw=0.8)
    g.annotate('Kondisi Awal\n$r = 0{,}950$; DMF = 7,35\nSangat Dekat Resonansi', (0.95, 7.35), (0.12, 7), fontsize=8.5, color=MERAH, bbox=K(MERAH, '#FBEAEC'), arrowprops=dict(arrowstyle='-', color=MERAH, lw=0.9)); g.annotate('Setelah Mitigasi\n$r = 0{,}776$; DMF = 2,48', (0.776, 2.48), (0.12, 3.4), fontsize=8.5, color=HIJAU, bbox=K(HIJAU, '#E8F6EF'), arrowprops=dict(arrowstyle='-', color=HIJAU, lw=0.9)); g.legend(loc='lower center', bbox_to_anchor=(0.5, 0.985), ncol=2, fontsize=8.5, frameon=False); p.render('get05-blower', 90, 29, 56, 45)

@nomor(219, 152, 69)
def _(p):
    p.t(p.w / 2, p.h - 3.6, 'Mode Shape Gedung 3 Lantai', 10, NAVY, b=True); w = (p.w - 1) / 3
    for i, (F, o, f, wr, z) in enumerate((((0.445, 0.802, 1), '17,80', '2,83', HIJAU, 'Monotonic: 0 Zero-Crossing'), ((-1.247, -0.555, 1), '49,88', '7,94', JINGGA, '1 Zero-Crossing'), ((1.802, -2.247, 1), '72,08', '11,47', MERAH, '2 Zero-Crossing'))):
        x = 0.5 + i * w; p.kartu(x, 0.5, w, p.h - 7.5); p.t(x + w / 2, p.h - 10.8, f'Mode {i + 1}', 9, wr, b=True); p.t(x + w / 2, p.h - 15.4, f'$\\omega_{i + 1}$ = {o} rad/s,  $f_{i + 1}$ = {f} Hz', 8); J = p.render(f'get09-mode{i + 1}', x + 2.5, 14.5, 23.5, 34, ('c', 'b'))
        z0, z3 = J['n0'][1], J['n3'][1]; g = p.grafik(x + 28, z0 - 2, w - 31.5, z3 - z0 + 4, r'$\varphi$ ($\varphi_{\mathrm{atap}} = 1$)', None, 7.5); Y = [J[f'l{j}'][1] for j in range(4)]; g.set_ylim(z0 - 2, z3 + 2); g.set_yticks(Y); g.set_yticklabels([]); g.set_xlim(-2.7, 2.7); g.set_xticks([-2, 0, 2]); g.axvline(0, color=ABU, ls=':', lw=0.9); g.plot([0, *F], Y, 'o-', color=wr, lw=1.6, ms=4.5); p.t(x + w / 2, 4.6, z, 8, wr, b=True)

@nomor(260, 152, 97)
def _(p):
    p.t(p.w / 2, p.h - 3.8, 'Empat Frekuensi Karakteristik Bearing SKF 6205-2RS pada 1750 rpm', 10, NAVY, b=True); p.t(p.w / 2, p.h - 9.2, r'$n = 9$,  $d = 7{,}94$ mm,  $D = 39{,}04$ mm,  $\alpha = 0°$', 8.5, NAVY); g = p.grafik(14, 14.5, p.w - 18, 70, None, 'Frekuensi Karakteristik (Hz)'); v = [11.6, 68.7, 104.6, 157.9]; g.bar(range(4), v, 0.5, color=[UNGU, JINGGA, BIRU, MERAH], zorder=3); g.set_xlim(-0.5, 3.5); g.set_ylim(0, 206); g.grid(axis='x', visible=False)
    for i, q in enumerate(v): g.text(i, q + 3, f'{q:.1f} Hz'.replace('.', ','), ha='center', fontsize=9, color=NAVY, fontweight='bold')
    g.set_xticks(range(4)); g.set_xticklabels(['FTF\n(Cage)', 'BSF\n(Ball Spin)', 'BPFO\n(Outer Race)', 'BPFI\n(Inner Race)'], fontsize=8.5); g.axhline(29.17, color=ABU, ls=':', lw=1.1); g.text(-0.47, 33, r'$f_r = 29{,}17$ Hz', fontsize=8.5, color=ABU)
    g.text(1.5, 191, r'Envelope Terukur 157,9 Hz ≈ BPFI $\rightarrow$ Indikasi Cacat Inner Race', fontsize=8.5, color=MERAH, ha='center', va='center', bbox=dict(boxstyle='round,pad=0.4', fc='#FBEAEC', ec=MERAH, lw=0.8)); p.render('get13-bearing', 17, 41, 36.5, 34)

@nomor(371, 152, 54)
def _(p):
    p.t(p.w / 2, p.h - 3.6, 'Rentang Frekuensi Accelerometer: MEMS vs Piezoelectric', 10, NAVY, b=True); g = p.grafik(62, 10.5, 86, 35, 'Rentang Frekuensi (Hz, Skala Log)'); g.set_xscale('log'); g.set_xlim(0.05, 1e5); g.set_ylim(-0.5, 1.5); g.set_yticks([]); g.barh([1], [1000 - 0.1], 0.42, 0.1, color=JINGGA, zorder=3); g.barh([0], [30000 - 1], 0.42, 1, color=BIRU, zorder=3)
    g.xaxis.set_major_formatter(matplotlib.ticker.LogFormatterMathtext()); g.text(10, 1, '0,1–1000 Hz, Akurasi ±5%', fontsize=8, color='white', ha='center', va='center', fontweight='bold', zorder=5); g.text(173, 0, '1–30000 Hz, Akurasi ±2%', fontsize=8, color='white', ha='center', va='center', fontweight='bold', zorder=5)
    for y, n, t, w in ((36.7, 'opt-mems', 'MEMS\n(mis. ADXL355,\nMPU6050)', JINGGA), (19.2, 'opt-piezo', 'Piezoelectric\n(mis. PCB\n352C33)', BIRU)): p.render(n, 2, y - 8, 24, 16); p.t(44, y, t, 8, w, b=True)


# ── Grafik dan diagram 2D yang teksnya dahulu bertumpuk ────────────────────
def kotak_alur(p, x, y, w, h, teks, isi='#EAF1FA', tepi=BIRU, h_pt=8.5):
    p.a.add_patch(FancyBboxPatch((x + 1, y + 1), w - 2, h - 2, boxstyle='round,pad=0,rounding_size=1.6', fc=isi, ec=tepi, lw=1.1, zorder=6)); p.kotak.append((p.t(x + w / 2, y + h / 2, teks, h_pt, b=True), (x, y, w, h)))

@nomor(22, 145, 117)
def _(p):
    p.t(p.w / 2, p.h - 3.8, r'Uji Skala Fungsi Homogen $f(x,y) = 4x^2 - 3y^2$,  $t = 1{,}8$', 10, NAVY, b=True); p.t(p.w / 2, p.h - 9.4, r"$f(tP) = t^2\, f(P)$:   $42{,}12 = 1{,}8^2 \times 13{,}00$", 9, NAVY); g = p.grafik(13, 12, p.w - 17, 92, '$x$', '$y$'); g.set_xlim(-4.6, 5.6); g.set_ylim(-1.5, 4.6)
    for (x, y), w, a, b, fa, fb in (((2, 1), HIJAU, (2.15, 0.62), (3.8, 1.5), '13,00', '42,12'), ((-1.5, 1.8), UNGU, (-1.75, 1.6), (-2.5, 3.4), '−0,72', '−2,33')):
        q = lambda v: f'{v:g}'.replace('.', '{,}').replace('-', '-'); g.plot([0, 2.15 * x], [0, 2.15 * y], ls='--', color=w, lw=1.2, alpha=0.7); g.plot(x, y, 'o', color=w, ms=8); g.plot(1.8 * x, 1.8 * y, 's', color=w, ms=8)
        g.text(*a, f'$P({q(x)};\\ {q(y)})$\n$f(P)$ = {fa}', fontsize=8.5, color=w, va='center', ha='right' if x < 0 else 'left'); g.text(*b, f"$P'({q(round(1.8 * x, 2))};\\ {q(round(1.8 * y, 2))})$\n$f(P')$ = {fb}", fontsize=8.5, color=w, va='center')
    g.axhline(0, color=ABU, lw=0.8); g.axvline(0, color=ABU, lw=0.8); g.plot(0, 0, 'o', color=NAVY, ms=5); g.text(0.12, -0.25, 'O', fontsize=8.5, color=NAVY)
    g.text(-4.4, -0.98, "Lingkaran = titik $P$ asli\nKotak = titik $P' = tP$\nGaris putus = ray dari origin (rasio $y/x$ tetap)", fontsize=8, va='center', color='#1b1e23', bbox=dict(boxstyle='round,pad=0.4', fc='white', ec='#D3DCE8', lw=0.7))

@nomor(34, 152, 109)
def _(p):
    x = np.linspace(0, 12, 400); P = 10 / (1 + 9 * np.exp(-0.5 * x)); p.t(p.w / 2, p.h - 3.8, r"Kurva Asli $P(x)$: Bernoulli $n = 2$ (Pertumbuhan Logistik), $P' - rP = -(r/K)P^2$", 9, NAVY, b=True)
    a = p.grafik(14, 62, p.w - 18, 39, None, '$P(x)$ (Non-Linier)'); a.plot(x, P, color=JINGGA, lw=2.2); a.axhline(10, color=ABU, ls='--', lw=1); a.set_ylim(0, 11.6); a.text(0.1, 10.2, '$K = 10$ (Daya Dukung)', fontsize=8.5, color=ABU, va='bottom'); a.set_xticklabels([])
    p.t(p.w / 2, 54.6, r"Hasil Substitusi $z = P^{-1}$: $z' + rz = r/K$, Meluruh Mulus Menuju $1/K$", 9, NAVY, b=True); b = p.grafik(14, 12, p.w - 18, 38, '$x$', '$z(x) = P^{-1}$ (Linier)'); b.plot(x, 1 / P, color=BIRU, lw=2.2); b.axhline(0.1, color=ABU, ls='--', lw=1); b.set_ylim(0, 1.06); b.text(0.1, 0.085, '$1/K = 0{,}1$', fontsize=8.5, color=ABU, va='top')
    for g in (a, b): g.set_xlim(-0.3, 12.3)

@nomor(72, 141, 107)
def _(p):
    p.t(p.w / 2, p.h - 3.8, r"Dekomposisi $y'' + 0{,}4y' + 4y = 2\,\sin(1{,}5x)$,  $y(0) = 0$, $y'(0) = 0$", 9.5, NAVY, b=True); d = 1.75 ** 2 + 0.36; A, B = 3.5 / d, -1.2 / d; w = np.sqrt(3.96); c1 = -B; c2 = (0.2 * c1 - 1.5 * A) / w; x = np.linspace(0, 16, 900)
    h = np.exp(-0.2 * x) * (c1 * np.cos(w * x) + c2 * np.sin(w * x)); q = A * np.sin(1.5 * x) + B * np.cos(1.5 * x); g = p.grafik(14, 12, p.w - 18, 80, '$x$', '$y(x)$'); g.plot(x, h, color='#1E88D0', lw=1.6, ls='--', label='$y_h$: Transient (Meluruh)'); g.plot(x, q, color=JINGGA, lw=1.6, ls=':', label='$y_p$: Steady-State'); g.plot(x, h + q, color=NAVY, lw=2, label='$y = y_h + y_p$: Solusi Total')
    g.axhline(0, color=ABU, lw=0.8); g.set_xlim(-0.4, 16.4); g.set_ylim(-1.45, 1.45); g.legend(loc='lower center', bbox_to_anchor=(0.48, 0.99), ncol=3, fontsize=8.5, frameon=False, columnspacing=1.3, handlelength=2)

@nomor(124, 152, 100)
def _(p):
    p.t(p.w / 2, p.h - 3.8, 'Satu Teknik, Empat Domain Aplikasi Rekayasa', 10, NAVY, b=True); c = (p.w / 2, 46)
    for x, y, t, w, f in ((2, 62, 'Inversi Laplace\n(Solve PD Orde-$n$)', UNGU, '#F3EDFA'), (102, 62, 'Integral Fungsi\nRasional (Kalkulus)', TOSKA, '#E6F5F7'), (2, 6, 'Signal Processing\n(Z-Transform,\nFilter Design)', JINGGA, '#FCEFE2'), (102, 6, 'Control System\n(Modal Analysis,\nState-Space)', HIJAU, '#E8F6EF')):
        k = (x + (46.6 if x < 50 else 1.4), y + (1.4 if y > 40 else 22.6)); p.garis(c, k, '#8A93A0', 1.6); kotak_alur(p, x, y, 48, 24, t, f, w, 9)
    from matplotlib.patches import Ellipse
    p.a.add_patch(Ellipse(c, 46, 34, fc='#EAF1FA', ec=NAVY, lw=1.8, zorder=8)); p.t(*c, 'PFD\n(Dekomposisi\nPecahan Parsial)', 9, NAVY, b=True)

@nomor(239, 152, 98)
def _(p):
    p.t(p.w / 2, p.h - 3.8, 'Kompleksitas DFT vs FFT untuk $N$ Besar (Cooley–Tukey, 1965)', 10, NAVY, b=True); g = p.grafik(16, 12.5, p.w - 20, 73, 'Jumlah Sampel $N$', 'Jumlah Operasi (Skala Log)'); N = 2.0 ** np.arange(2, 18); F = N * np.log2(N); g.set_xscale('log', base=2); g.set_yscale('log'); g.plot(N, N * N, 'o-', color=MERAH, lw=1.8, ms=4.5, label='DFT: $O(N^2)$'); g.plot(N, F, 's-', color=HIJAU, lw=1.8, ms=4.5, label=r'FFT: $O(N\,\log_2 N)$'); g.set_xlim(3, 2 ** 17.6); g.set_ylim(3, 1e11)
    for n, t, y in ((1024, 'Speedup ≈ 102×', 3e8), (65536, 'Speedup ≈ 4096×', 4e3)): f = n * np.log2(n); g.plot([n, n], [f, n * n], color=NAVY, lw=1.1, ls=':'); e = n * n if y > 1e6 else f; g.annotate(f'$N = {n}$\n{t}', (n, e), (n / (9 if y > 1e6 else 1), y), ha='center', va='center', fontsize=8.5, color=NAVY, fontweight='bold', arrowprops=dict(arrowstyle='-', color=NAVY, lw=0.8, shrinkB=4))
    g.legend(loc='lower center', bbox_to_anchor=(0.5, 0.985), ncol=2, fontsize=8.5, frameon=False)

@nomor(258, 147, 125)
def _(p):
    p.t(p.w / 2, p.h - 3.8, 'Spektrum: Banyak Sideband Berspasi 25 Hz, Sulit Dihitung Manual', 9.5, NAVY, b=True); f = np.linspace(340, 660, 4000); X = sum(a * np.exp(-((f - 500 - s * 25 * k) / 1.7) ** 2) for k in range(1, 5) for s in (-1, 1) for a in [0.75 / k]) + np.exp(-((f - 500) / 1.7) ** 2)
    a = p.grafik(14, 74, p.w - 18, 42, 'Frekuensi (Hz)', 'Magnitudo $|X(f)|$'); a.plot(f, X, color=UNGU, lw=1.4); a.set_xlim(340, 660); a.set_ylim(-0.03, 1.12); a.annotate('GMF Carrier\n500 Hz', (501, 0.98), (560, 0.86), fontsize=8.5, color=NAVY, fontweight='bold', va='center', arrowprops=dict(arrowstyle='-|>', color=NAVY, lw=1))
    p.t(p.w / 2, 59.4, r'Cepstrum: Satu Puncak Jelas di Quefrency $1/f_r$', 9.5, NAVY, b=True); q = np.linspace(0, 120, 3000); C = 0.015 + np.exp(-((q - 40) / 1.1) ** 2) + 0.36 * np.exp(-((q - 80) / 1.5) ** 2); b = p.grafik(14, 12, p.w - 18, 43, r'Quefrency $\tau$ (ms)', r'Cepstrum $C(\tau)$'); b.plot(q, C, color=HIJAU, lw=1.6); b.set_xlim(-2, 122); b.set_ylim(-0.03, 1.14)
    b.annotate(r'$\tau = 1/f_r = 1/25$ s $= 40$ ms', (40.6, 0.97), (50, 0.8), fontsize=8.5, color=HIJAU, va='center', arrowprops=dict(arrowstyle='-|>', color=HIJAU, lw=1))

@nomor(604, 150, 69)
def _(p):
    p.t(p.w / 2, p.h - 3.8, 'Teorema Nilai Akhir: Satu Nilai untuk Tiga Kecepatan', 10, NAVY, b=True); g = p.grafik(14, 12, p.w - 18, 48, 'Waktu (detik)', '$y(t)$'); t = np.linspace(0, 14, 500)
    for k, w in ((1, HIJAU), (3, BIRU), (6, JINGGA)): g.plot(t, 2 * (1 - np.exp(-t / k)), color=w, lw=2, label=rf'$\tau = {k}$ s')
    g.axhline(2, color=MERAH, ls='--', lw=1.1); g.set_xlim(-0.3, 14.3); g.set_ylim(0, 2.45); g.text(14.1, 2.06, r'Nilai Akhir $= \lim_{s \to 0}\ s\,Y(s) = 2$', fontsize=8.5, color=MERAH, ha='right', va='bottom'); g.legend(loc='lower right', fontsize=8.5, frameon=False)

@nomor(617, 150, 50)
def _(p):
    p.t(p.w / 2, p.h - 3.8, 'Alur Kerja Perancangan Berbantuan Komputer', 10, NAVY, b=True); w = p.w / 5
    for i, (t, c, f) in enumerate((('Tulis Model\n$num$, $den$', JINGGA, '#FCEFE2'), ('Bentuk\nLingkar\nTertutup', BIRU, '#EAF1FA'), ('Hitung\nRespons Step\n/Frekuensi', UNGU, '#F3EDFA'), ('Ukur\nIndikator\n$M_p$, $t_s$, $e_{ss}$', HIJAU, '#E8F6EF'), ('Bandingkan\ndengan\nSpesifikasi', MERAH, '#FBEAEC'))):
        kotak_alur(p, i * w + 0.4, 21, w - 3.8, 20, t, f, c, 8)
        if i < 4: p.panah((i * w + w - 4.2, 31), (i * w + w + 1.2, 31), NAVY, 1.4, skala=8)
    a, b = w / 2 - 1.5, 4.5 * w - 1.5; p.garis((b, 21.8), (b, 14), MERAH, 1.4); p.garis((b, 14), (a, 14), MERAH, 1.4); p.panah((a, 14), (a, 21.6), MERAH, 1.4, skala=9); p.t(p.w / 2, 8, 'Selama Tidak Memenuhi Spesifikasi, Ubah Parameter lalu Ulangi', 8.5, MERAH)

@nomor(622, 150, 90)
def _(p):
    p.t(p.w / 2, p.h - 3.8, 'Membedakan Perubahan Setpoint dari Gangguan', 10, NAVY, b=True); g = p.grafik(15, 12, p.w - 19, 65, 'Waktu (detik)', 'Besaran Proses'); t = np.linspace(0, 40, 2000); d = np.maximum(t - 25, 0); y = 1 + 0.5 * (t >= 10) * (1 - np.exp(-np.maximum(t - 10, 0) / 2)) - 0.376 * (np.exp(-d / 3.1) - np.exp(-d / 0.59)) * (t >= 25)
    g.plot(t, 1 + 0.5 * (t >= 10), color=ABU, ls='--', lw=1.5, label='Setpoint'); g.plot(t, y, color=BIRU, lw=2.1, label='Keluaran Terukur'); g.axvline(10, color=HIJAU, ls=':', lw=1.2); g.axvline(25, color=MERAH, ls=':', lw=1.2); g.set_xlim(-0.8, 41); g.set_ylim(0.94, 1.6)
    g.text(11, 1.14, 'Setpoint Berubah:\nKeluaran Mengikuti', fontsize=8.5, color=HIJAU, va='center'); g.text(26, 1.14, 'Gangguan Masuk: Keluaran\nMenyimpang lalu Kembali', fontsize=8.5, color=MERAH, va='center'); g.legend(loc='lower center', bbox_to_anchor=(0.5, 0.985), ncol=2, fontsize=8.5, frameon=False)

@nomor(639, 150, 49)
def _(p):
    p.t(p.w / 2, p.h - 3.8, 'Kapan Aturan Mason Lebih Cepat', 10, NAVY, b=True)
    for x, t, f, w in ((0.4, 'Diagram Blok\nBertumpuk', '#FCEFE2', JINGGA), (56, 'Grafik Aliran\nSinyal', '#EAF1FA', BIRU), (111.6, r'$T = \Sigma P_k\Delta_k / \Delta$', '#E8F6EF', HIJAU)): kotak_alur(p, x, 23, 38, 16, t, f, w)
    for x, t in ((38, 'Digambar\nUlang'), (93.6, 'Aturan\nMason')): p.panah((x + 0.6, 31), (x + 18, 31), NAVY, 1.4); p.t(x + 9, 36, t, 8, NAVY)
    kotak_alur(p, 0.4, 2, 86, 16, 'Jalur Alternatif: Sederhanakan Blok\nSatu per Satu (Seri, Paralel, Umpan Balik)', '#FBEAEC', MERAH, 8.5); p.t(90, 10, 'Lebih Panjang Bila\nLoopnya Bersilang', 8.5, MERAH, ha='left'); p.garis((19.4, 24), (19.4, 17), MERAH, 1.2)

@nomor(652, 150, 72)
def _(p):
    p.t(p.w / 2, p.h - 3.8, 'Fungsi Keanggotaan: Satu Nilai Boleh Termasuk Dua Istilah', 10, NAVY, b=True); g = p.grafik(14, 12, p.w - 18, 46, 'Error Ternormalkan', 'Derajat Keanggotaan'); W = (MERAH, JINGGA, HIJAU, BIRU, UNGU)
    for i, (n, w) in enumerate(zip(('NB', 'NS', 'Z', 'PS', 'PB'), W)): c = -1 + 0.5 * i; X = np.clip([c - 0.5, c, c + 0.5], -1, 1); Y = [0 if abs(v - c) > 0.4 else 1 for v in X]; g.plot(X, Y, color=w, lw=1.9, label=n); g.fill_between(X, Y, color=w, alpha=0.12)
    g.axvline(0.28, color=NAVY, ls='--', lw=1.1); g.plot([0.28] * 2, [0.44, 0.56], 'o', color=NAVY, ms=4.5, zorder=6); g.set_xlim(-1.06, 1.06); g.set_ylim(0, 1.32); g.text(0.25, 1.18, 'Error = 0,28 Termasuk Z (0,44) dan PS (0,56)', fontsize=8.5, color=NAVY, va='center', ha='right'); g.legend(loc='lower center', bbox_to_anchor=(0.5, 0.97), ncol=5, fontsize=8.5, frameon=False)

@nomor(602, 150, 56)
def _(p):
    p.t(p.w / 2, p.h - 3.8, 'Mengapa Menempuh Jalan Memutar lewat Kawasan $s$', 10, NAVY, b=True)
    for x, y, t, f, w in ((2, 31, 'Kawasan Waktu:\nPersamaan Diferensial', '#FCEFE2', JINGGA), (100, 31, 'Kawasan $s$:\nPersamaan Aljabar', '#EAF1FA', BIRU), (2, 3, 'Jawaban $y(t)$', '#E8F6EF', HIJAU), (100, 3, '$Y(s)$ Hasil Aljabar', '#F3EDFA', UNGU)): kotak_alur(p, x, y, 48, 15, t, f, w)
    p.panah((50.4, 38.5), (100, 38.5), NAVY); p.t(75, 41.6, 'Transformasi Laplace', 8.5, NAVY); p.panah((99.6, 10.5), (50, 10.5), NAVY); p.t(75, 13.6, 'Transformasi Balik', 8.5, NAVY); p.panah((124, 31.6), (124, 17.4), NAVY); p.t(121.6, 24.6, 'Diselesaikan\nsecara Aljabar', 8.5, NAVY, ha='right'); p.panah((26, 31.6), (26, 17.4), MERAH); p.t(28.4, 24.6, 'Jalur Langsung: Sulit untuk\nSistem Orde Tinggi', 8.5, MERAH, ha='left')

@nomor(222, 152, 87)
def _(p):
    p.t(p.w / 2, p.h - 3.8, 'Frekuensi Pribadi Mode 1 Menurun seiring Skala Struktur', 10, NAVY, b=True); g = p.grafik(16, 14, p.w - 19, 47, None, 'Frekuensi Mode 1 (Hz, Skala Log)'); g.set_yscale('log'); v = (800, 25, 4, 0.12, 0.09); g.bar(range(5), v, 0.5, color=(MERAH, JINGGA, HIJAU, BIRU, NAVY), zorder=3); g.set_xlim(-0.5, 4.5); g.set_ylim(0.03, 6000); g.grid(axis='x', visible=False)
    for i, q in enumerate(v): g.text(i, q * 1.35, f'{q:g} Hz'.replace('.', ','), ha='center', va='bottom', fontsize=8.5, color=NAVY, fontweight='bold')
    g.set_xticks(range(5)); g.set_xticklabels(['Komponen Mesin\nKecil (Bracket)', 'Rangka\nKendaraan (NVH)', 'Sayap\nPesawat', 'Jembatan\nGantung Panjang', 'Gedung\nPencakar Langit'], fontsize=8)
    for i, n in enumerate(('ikon-bracket', 'ikon-mobil', 'mat07-sayap', 'ikon-jembatan', 'ikon-menara')): p.render(n, 16 + (p.w - 19) * (i + 0.5) / 5 - 12, 62.5, 24, 16)


def utama(isi=None):
    global RENDER, KELUAR
    RENDER, KELUAR = sys.argv[1:3]; os.makedirs(KELUAR, exist_ok=True); isi = isi or G; mau = [int(x) for x in sys.argv[3:]] or sorted(isi)
    for n in mau: f, w, h = isi[n]; p = Papan(w, h); f(p); p.simpan(n)
    print(len(mau), 'gambar')


if __name__ == '__main__': utama()
