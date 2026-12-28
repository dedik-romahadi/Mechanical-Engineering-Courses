"""Diagram dan grafik 2D modul Word yang teksnya dahulu bertumpuk, keluar kotak, atau terpotong (datanya sama).

    python scripts/model-3d/cetak/susun_2d.py <folder-render> <folder-keluaran> [nomor ...]

Memakai kanvas, warna, dan pemeriksa teks susun_word.py. Memasang ke docx: pasang_word.py.
"""
import susun_word as S
from susun_word import *

G = {}
def nomor(n, w, h):
    def d(f):
        G[n] = (f, w, h); return f
    return d

LEMBUT = {BIRU: '#EAF1FA', JINGGA: '#FCEFE2', HIJAU: '#E8F6EF', UNGU: '#F3EDFA', MERAH: '#FBEAEC', TOSKA: '#E6F5F7', ABU: '#F1F3F6'}
URUT = (BIRU, JINGGA, HIJAU, UNGU, MERAH, TOSKA)
pi, sin, cos, exp, sqrt = np.pi, np.sin, np.cos, np.exp, np.sqrt
kotak = lambda p, x, y, w, h, t, c=BIRU, pt=8: S.kotak_alur(p, x, y, w, h, t, LEMBUT[c], c, pt)
def judul(p, a, b=None, pt=10):
    p.t(p.w / 2, p.h - 3.8, a, pt, NAVY, b=True)
    if b: p.t(p.w / 2, p.h - 9, b, 8.5, NAVY)
def leg(g, n, pt=8, y=0.985, **k): g.legend(loc='lower center', bbox_to_anchor=(0.5, y), ncol=n, fontsize=pt, frameon=False, columnspacing=1.2, handlelength=1.9, handletextpad=0.5, **k)
def satu(p, a, b=None, xl=None, yl=None, baris=1, kiri=14, kanan=4, bawah=11):
    """Judul, satu grafik, dan ruang legenda `baris` baris di atasnya."""
    judul(p, a, b); return p.grafik(kiri, bawah, p.w - kiri - kanan, p.h - bawah - 7.5 - (5 if b else 0) - 4.6 * baris, xl, yl)
def berdua(p, a, t, xl, yl, baris=1, kiri=13, sela=14):
    """Dua grafik berdampingan: t = judul panel."""
    atas = 7.5 if a else 1
    if a: judul(p, a)
    w = (p.w - 2 * kiri - 4 - (sela - 13)) / 2; n = max(q.count('\n') for q in t) + 1; h = p.h - 11 - atas - 4.2 * n - 4.6 * baris - 0.8; O = []
    for i in range(2):
        x = kiri + i * (w + sela); g = p.grafik(x, 11, w, h, xl if isinstance(xl, str) else xl[i], yl if isinstance(yl, str) else yl[i]); p.t(x + w / 2, p.h - atas - 2.1 * n - 0.4, t[i], 8.5, NAVY, b=True); O.append(g)
    return O
def lengkung(p, a, b, rad, w=NAVY, tebal=1.3, skala=9): p.a.add_patch(FancyArrowPatch(a, b, connectionstyle=f'arc3,rad={rad}', arrowstyle='-|>', mutation_scale=skala, lw=tebal, color=w, shrinkA=0, shrinkB=0, zorder=8))
def catat(g, t, ke, di, w=NAVY, pt=8, **k): g.annotate(t, ke, di, fontsize=pt, color=w, fontweight='bold', va=k.pop('va', 'center'), ha=k.pop('ha', 'center'), arrowprops=dict(arrowstyle='-|>', color=w, lw=0.9, mutation_scale=8, shrinkB=3), **k)
garis0 = lambda g: g.axhline(0, color=ABU, lw=0.8, ls='--')

# ── Donat bobot tugas ───────────────────────────────────────────────────────
def donat(n):
    def f(p):
        judul(p, f'Distribusi Bobot Tugas Pertemuan {n}'); g = p.f.add_axes([5 / p.w, 3 / p.h, 60 / p.w, 60 / p.h]); W = (BIRU, JINGGA, MERAH)
        g.pie((10, 20, 20), colors=W, startangle=90, wedgeprops=dict(width=0.42, edgecolor='white', linewidth=1.6)); g.set_xlim(-1.03, 1.03); g.set_ylim(-1.03, 1.03); p.t(35, 33, '50\\nPoin'.replace('\\n', '\n'), 13, NAVY, b=True)
        for i, (a, b) in enumerate((('Pilihan Ganda', '10 × 1 = 10 Poin (20%)'), ('Komputasi Easy-Medium', '10 × 2 = 20 Poin (40%)'), ('Komputasi Hard', '5 × 4 = 20 Poin (40%)'))):
            y = 49 - 16 * i; p.a.add_patch(FancyBboxPatch((76, y - 3), 6, 6, boxstyle='round,pad=0,rounding_size=1', fc=W[i], ec='none')); p.t(87, y + 2.4, a, 10, NAVY, b=True, ha='left'); p.t(87, y - 2.9, b, 9, ha='left')
    return f
for q, n in {9: 1, 145: 1, 155: 2, 165: 3, 175: 4, 185: 5, 195: 6, 204: 7, 224: 10, 244: 12, 253: 13, 263: 14, 273: 15, 293: 2, 303: 3, 313: 4, 323: 5, 330: 6, 339: 7, 348: 9, 357: 10, 366: 11, 375: 12, 384: 13, 393: 14, 402: 15}.items(): G[q] = (donat(n), 152, 73)

# ── Posisi pertemuan ────────────────────────────────────────────────────────
def posisi(n, w, h, jdl, isi, aktif, kolom, pt=8, sela=5, penuh=True):
    """Alur berbaris: kiri ke kanan, lalu baris berikutnya kanan ke kiri. Biru = sudah, jingga = modul ini, abu-abu = berikutnya."""
    def f(p):
        atas = 1
        if jdl: judul(p, jdl); atas = 8.5
        b = -(-len(isi) // kolom); a = (w - 2 - sela * (kolom - 1)) / kolom; t = (h - atas - 1 - sela * (b - 1)) / b; P = []
        for i, q in enumerate(isi):
            r, c = divmod(i, kolom); c = c if r % 2 == 0 else kolom - 1 - c; x = 1 + c * (a + sela); y = h - atas - t - r * (t + sela); P.append((x, y)); warna = JINGGA if i == aktif else BIRU if i < aktif else ABU
            if i == aktif and t > 18: q += '\n(Modul Ini)'
            S.kotak_alur(p, x, y, a, t, q, {JINGGA: '#FBD9B8', BIRU: '#DCE8F6', ABU: '#F1F3F6'}[warna], warna, pt)
        for (x, y), (u, v) in zip(P, P[1:]):
            if y != v: p.panah((x + a / 2, y + 0.8), (x + a / 2, v + t - 0.8), NAVY, 1.4, skala=8)
            else: k = 1 if u > x else 0; p.panah((x + (a - 0.8 if k else 0.8), y + t / 2), (u + (0.8 if k else a - 0.8), y + t / 2), NAVY, 1.4, skala=8)
    G[n] = (f, w, h)
posisi(1, 111, 114, 'Posisi Pertemuan 1 dalam Alur Matematika 4', ['1. Pengenalan &\nPD Orde 1 (P1–3)', '2. PD Linier Orde-N\n& Euler-Cauchy\n(P4–7)', '3. PD Non-Homogen\n& Transformasi\nLaplace (P9–12)', '4. Fungsi Khusus &\nDeret Fourier\n(P13–15)'], 0, 2, 9.5, 8)
posisi(11, 108, 103, None, ['P1. Pengenalan\nPersamaan\nDiferensial', 'P2. PD Variabel\nTerpisah', 'P3. PD Homogen\n& Eksak', 'P4. PD Linier\nOrde N'], 1, 2, 9.5, 8)
posisi(21, 108, 103, None, ['P1. Pengenalan\nPersamaan\nDiferensial', 'P2. PD Variabel\nTerpisah', 'P3. PD Homogen\n& Eksak', 'P4. PD Linier\nOrde N'], 2, 2, 9.5, 8)
posisi(30, 118, 103, None, ['P1. Pengenalan\nPersamaan\nDiferensial', 'P2. PD Variabel\nTerpisah', 'P3. PD Homogen\n& Eksak', 'P4. PD Linier\nOrde N, Bernoulli\n& Reduksi'], 3, 2, 9.5, 8)
posisi(40, 113, 103, None, ['P3. PD Homogen\n& Eksak', 'P4. PD Linier\nOrde 1, Bernoulli\n& Reduksi', 'P5. PD Orde 2\nHomogen\nKoef. Konstan', 'P6. Persamaan\nEuler-Cauchy\nHomogen'], 2, 2, 9.5, 8)
posisi(50, 112, 107, None, ['P4. PD Linier\nOrde Satu, Bernoulli\n& Reduksi Orde', 'P5. PD Homogen\nOrde 2 Koefisien\nKonstan', 'P6. Euler-Cauchy\nHomogen', 'P7. Euler-Cauchy\nOrde Tinggi\nHomogen'], 2, 2, 9.5, 8)
posisi(60, 113, 107, None, ['P5. PD Homogen\nOrde 2 Koefisien\nKonstan', 'P6. Euler-Cauchy\nOrde 2 Homogen', 'P7. Euler-Cauchy\nOrde Tinggi\n(n ≥ 3)', 'P8. Persamaan\nDiferensial\nNon-Homogen'], 2, 2, 9.5, 8)
posisi(88, 112, 107, None, ['P9–10. PD Non-\nHomogen, Reduksi\nOrde & Invers\nOperator', 'P11. Transformasi\nLaplace', 'P12. Penerapan\nLaplace pada PD', 'Aplikasi Lanjut:\nKendali, Sirkuit RLC,\nGetaran, Sinyal\nDiskontinu'], 1, 2, 9.5, 8)
posisi(118, 112, 107, None, ['P11–13. Laplace\nDasar, Aplikasi &\nPD Orde Tinggi\nvia Laplace', 'P14. Metode\nJumlah Pecahan\nParsial (PFD)', 'Workflow Inversi:\nCover-Up Rule &\n3 Kasus Faktorisasi', 'P15+. Deret Fourier\n& Sinyal Periodik\n(Domain Frekuensi)'], 1, 2, 9.5, 8)
posisi(70, 112, 107, None, ['P6–7. Persamaan\nEuler-Cauchy\nHomogen', 'P8. UTS', 'P9. PD Non-Homogen\n(Solusi Khusus\n& Umum)', 'P10. Reduksi Orde\n& Invers Operator'], 2, 2, 9.5, 8)
posisi(79, 112, 107, None, ['P8. UTS\n(Ujian Tengah\nSemester)', 'P9. PD Non-Homogen\n(UC & VoP)', 'P10. Reduksi Orde\n& Invers Operator', 'P11. Transformasi\nLaplace'], 2, 2, 9.5, 8)
posisi(98, 112, 107, None, ['P9–11. PD Non-\nHomogen, Invers\nOperator & Trans-\nformasi Laplace', 'P12. Penerapan\nLaplace pada PD', 'Aplikasi Lanjut:\nKendali, Sirkuit,\nVibrasi, Robotika', 'P13+. Deret &\nPersamaan\nDiferensial Parsial\n(PDP)'], 1, 2, 9.5, 8)
posisi(108, 112, 107, None, ['P11. Transformasi\nLaplace (Definisi,\nShift, Invers)', 'P12. Penerapan\nLaplace pada PD\n(IVP, Sistem)', 'P13. Fungsi Tangga\nSatuan (Heaviside)', 'Aplikasi Lanjut:\nSwitching Power,\nPWM, Digital Comm'], 2, 2, 9.5, 8)
posisi(128, 112, 107, None, ['P11–12. Transformasi\nLaplace &\nSifat-Sifatnya', 'P13–14. Fungsi\nTangga Heaviside &\nPecahan Parsial (PFD)', 'P15. Deret Fourier\n& Fungsi Periodik', 'UAS. Ujian Akhir\nSemester\nMatematika 4'], 2, 2, 9, 8)
posisi(137, 108, 114, 'Posisi Pertemuan 1 dalam Alur Getaran Mekanik', ['1. Konsep Dasar\nGetaran (P1)', '2. SDOF Bebas\n& Paksa (P2–6)', '3. 2 DoF &\nAnalisis Modal\n(P7–11)', '4. Sinyal &\nDiagnostik\n(P12–15)'], 0, 2, 9.5, 8)
g1, g2, g3, g4, g6, g9 = 'P1\nKonsep Dasar\nGetaran Mesin', 'P2\nSistem Getaran\n& Klasifikasi', 'P3\nGetaran Bebas\nTeredam', 'P4–P5\nGetaran Paksa &\nResonansi', 'P6–P8\nMDoF & UTS', 'P9–P15\nAnalisis Modal\n& UAS'
jg = lambda n: f'Posisi Pertemuan {n} dalam Alur Mata Kuliah Getaran Mekanik'
posisi(147, 152, 44, jg(2), [g1, g2, g3, g4, g6, g9], 1, 3); posisi(157, 152, 44, jg(3), [g1, g2, g3, g4, g6, g9], 2, 3)
s7 = [g1, g2, g3, 'P4\nGetaran Paksa\n& Resonansi', 'P5\nResonansi, DMF &\nTransmissibility', g6, g9]
posisi(167, 152, 40, jg(4), s7, 3, 4, 7.5); posisi(177, 152, 40, jg(5), s7, 4, 4, 7.5)
posisi(187, 152, 37.46, jg(6), ['P1\nKonsep Dasar\nGetaran', 'P2\nSistem &\nKlasifikasi', g3, 'P4\nGetaran Paksa', 'P5\nResonansi,\nDMF & Td', 'P6\nBase Motion &\nRot. Unbalance', 'P7–P8\n2-DoF & UTS', 'P9–P15\nModal, FFT\n& UAS'], 5, 4, 7.5, 4)
posisi(197, 152, 34, jg(7), ['P1\nKonsep Dasar', 'P2\nSistem &\nKlasifikasi', 'P3\nBebas Teredam', 'P4\nGetaran Paksa', 'P5–P6\nResonansi, Td &\nEksitasi Basis', 'P7\nFrek. Pribadi\nSistem 2-DoF', 'P8\nUTS', 'P9–P11\n2-DoF Lanjutan,\nModal & Isolasi', 'P12–P15\nFFT, Monitoring\n& UAS'], 5, 5, 7, 3.4)
m = {7: 'P7\nFrekuensi Pribadi\nSistem 2-DoF', 8: 'P8\nUTS', 9: 'P9\nPersamaan Gerak\n& Matriks', 10: 'P10\nAnalisis Modal:\nNatural Freq &\nMode Shape', 11: 'P11\nVibration Absorber\n& Isolasi Getaran', 12: 'P12\nTransformasi\nFourier & FFT', 13: 'P13\nIndikator Getaran\nTime-Domain &\nISO 10816', 14: 'P14\nDiagnosis Spektrum:\nOrder Tracking &\nEnvelope Analysis', 15: 'P15\nCondition Monitoring\n& Diagnosis\nKerusakan', 16: 'P16\nUjian Akhir\nSemester (UAS)'}
posisi(206, 141, 89, None, [m[i] for i in range(7, 13)], 2, 3, 8.5, 7); posisi(216, 141, 89, None, [m[i] for i in range(8, 13)] + ['P13–P15\nIndikator, Diagnosis\n& Monitoring'], 2, 3, 8.5, 7)
posisi(226, 141, 86, None, [m[i] for i in range(9, 13)] + ['P13\nIndikator &\nDiagnosis', 'P14–P15\nMonitoring &\nProject Akhir'], 2, 3, 8.5, 7); posisi(236, 141, 89, None, [m[i] for i in range(10, 16)], 2, 3, 8.5, 7)
posisi(246, 141, 89, None, [m[i] for i in range(11, 16)], 2, 3, 8.5, 7); posisi(255, 141, 89, None, [m[i] for i in range(11, 16)], 3, 3, 8.5, 7); posisi(265, 141, 89, None, [m[i] for i in range(12, 17)], 3, 3, 8.5, 7)
posisi(285, 121, 50, None, ['P1\nPengantar\nTime\nSeries', 'P2\nFilter &\nSmoothing', 'P3\nVisualisasi\n& Akuisisi', 'P4–5\nPrepro-\ncessing', 'P6–7\nEkstraksi\nFitur'], 1, 5, 7.5, 4)
jo = lambda n: f'Posisi Pertemuan {n} dalam Alur Mata Kuliah Optimalisasi & Otomasi'
posisi(315, 152, 36, None, ['P3\nAkuisisi &\nVisualisasi', 'P4\nPembersihan\nData', 'P5\nTransformasi\n& Dekom-\nposisi', 'P6\nFitur Domain\nWaktu', 'P7\nFitur Domain\nFrekuensi'], 2, 5, 7.5)
posisi(325, 152, 36, None, ['P3\nAkuisisi &\nVisualisasi', 'P4–5\nPreprocessing', 'P6\nFitur Domain\nWaktu', 'P7\nFitur Domain\nFrekuensi', 'P9–13\nOtomasi\n& ML'], 2, 5, 7.5)
posisi(332, 152, 43, jo(7), ['P3\nAkuisisi', 'P4–5\nPrepro-\ncessing', 'P6\nFitur Waktu', 'P7\nFitur\nFrekuensi', 'P9–13\nOptimasi\n& ML'], 3, 5, 8)
posisi(341, 152, 43, jo(9), ['P1–P7\nSignal\nAnalysis', 'P8\nUTS', 'P9\nLinear\nProgramming', 'P10\nNon-Linear', 'P11–P15\nMetaheuristik,\nMonitoring,\nML'], 2, 5, 7.5)
posisi(350, 152, 43, jo(10), ['P8\nUTS', 'P9\nLinear\nProgramming', 'P10\nOptimasi\nNon-Linear', 'P11\nMetaheuristik\n(GA/PSO)', 'P12–P15\nMonitoring\n& ML'], 2, 5, 7.5)
posisi(359, 152, 43, jo(11), ['P9\nLinear\nProgramming', 'P10\nOptimasi\nNon-Linear', 'P11\nOptimasi\nBerbasis\nANOVA', 'P12–P13\nMonitoring\n& Alarm', 'P14–P15\nMachine\nLearning'], 2, 5, 7.5)
posisi(377, 152, 43, jo(13), ['P11\nOptimasi\nBerbasis\nANOVA', 'P12\nMonitoring\nSensor & ISO\n10816', 'P13\nTier Alarm,\nFSM & ANSI/\nISA 18.2', 'P14\nML: LogReg\n& Evaluasi', 'P15\nML: RF, SVM\n& Tuning'], 2, 5, 7.5)
posisi(368, 152, 43, jo(12), ['P10\nOptimasi\nNon-Linear', 'P11\nOptimasi\nBerbasis\nANOVA', 'P12\nMonitoring\nSensor & ISO\n10816', 'P13\nTier Alarm\n& FSM', 'P14–P15\nMachine\nLearning'], 2, 5, 8)
posisi(386, 152, 43, jo(14), ['P12\nMonitoring\nSensor', 'P13\nTier Alarm\n& FSM', 'P14\nSupervised\nLearning &\nLogReg', 'P15\nRandom\nForest, SVM\n& Tuning', 'Capstone\nProject'], 2, 5, 7.5)
posisi(395, 152, 43, 'Posisi Pertemuan 15 dalam Alur Mata Kuliah: Modul Terakhir', ['P13\nTier Alarm\n& FSM', 'P14\nSupervised\nLearning\n& LogReg', 'P15\nRandom Forest,\nSVM & Hyper-\nparameter Tuning', 'Capstone\nProject'], 2, 4, 8)
skc = ['P1–P2\nPengantar &\nPerancangan', 'P3–P4\nLaplace &\nFungsi\nTransfer', 'P5–P7\nSimulasi\nKomputasi', 'P9–P11\nRespons &\nKontrol PID', 'P12–P15\nKendali\nCerdas (Fuzzy,\nANN, GA)']
for q, n, i, w, h in ((586, 1, 0, 150, 41), (596, 2, 0, 150, 43), (601, 3, 1, 150, 44), (606, 4, 1, 150, 44), (611, 5, 2, 150, 44), (616, 6, 2, 150, 44), (621, 7, 2, 150, 44), (626, 8, 3, 150, 44), (631, 9, 3, 150, 44), (636, 10, 3, 150, 44), (641, 11, 4, 150, 44), (646, 12, 4, 150, 44), (651, 13, 4, 150, 44), (656, 14, 4, 150, 44)): posisi(q, w, h, f'Posisi Modul {n} dalam Alur Mata Kuliah Sistem Kendali Cerdas', skc, i, 5, 7.5)

# ── Rantai langkah ──────────────────────────────────────────────────────────
def rantai(n, w, h, jdl, isi, pt=8, isi_pt=8, sela=5):
    def f(p):
        atas = 1
        if jdl: judul(p, jdl); atas = 9
        k = len(isi); a = (w - 2 - sela * (k - 1)) / k; t = h - atas - 1.5
        for i, (u, v) in enumerate(isi):
            x = 1 + i * (a + sela); c = URUT[i]; S.kotak_alur(p, x, 1.5, a, t, '', LEMBUT[c], c); y = 1.5 + t
            p.kotak += [(p.t(x + a / 2, y - 0.27 * t, u, pt, NAVY, b=True), (x, 1.5 + t / 2, a, t / 2)), (p.t(x + a / 2, 1.5 + 0.28 * t, v, isi_pt), (x, 1.5, a, t * 0.56))]
            if i < k - 1: p.panah((x + a - 0.7, 1.5 + t / 2), (x + a + sela + 0.7, 1.5 + t / 2), NAVY, 1.4, skala=8)
    G[n] = (f, w, h)
rantai(12, 135, 54, None, [('1. Pisahkan', '$g(y)\\,dy = f(x)\\,dx$'), ('2. Integrasikan', '$\\int g(y)\\,dy$\n$= \\int f(x)\\,dx + C$'), ('3. Sederhanakan', '$y = \\ldots$\n(Eksplisit/Implisit)')], 10, 10, 6)
rantai(23, 133, 54, None, [('1. Misalkan\n$y = ux$', '$dy = u\\,dx + x\\,du$'), ('2. Bagi\ndengan $x^n$', '$dx/x + P(u)\\,du = 0$'), ('3. Integralkan', 'Ganti Balik\n$u = y/x$')], 10, 9.5, 6)
rantai(31, 152, 39, None, [('1. Bentuk\nBaku', "$y' + P(x)y$\n$= Q(x)$"), ('2. Hitung\n$\\int P\\,dx$', 'Tanpa\nKonstanta'), ('3. Faktor\nIntegrasi', '$u = e^{\\int P\\,dx}$'), ('4. Integral-\nkan', '$\\int Q\\,u\\,dx$'), ('5. Solusi\nUmum', '$y\\,u =$\n$\\int Q\\,u\\,dx + c$')], 8.5, 8.5)
rantai(51, 152, 39, None, [('1. Ansatz', '$y = x^m$'), ('2. Turunan', "$y' = mx^{m-1}$\n$y'' = m(m-1)$\n$\\times\\,x^{m-2}$"), ('3. Substitusi', '$x^m[am(m-1)$\n$+\\,bm + c] = 0$'), ('4. Bagi $x^m$', '$x^m \\neq 0$\n$(x > 0)$'), ('5. Persamaan\nKarakteristik', '$am(m-1)$\n$+\\,bm + c = 0$')], 8, 7.5, 4)
rantai(80, 152, 41, None, [('1. Asumsi', '$y_2 = u(x)\\,y_1(x)$\n$u(x)$ Belum\nDiketahui'), ('2. Substitusi\nke PD', "$y_1u'' + (2y_1' + py_1)u' = 0$\nSuku tanpa\nTurunan $u$ Lenyap"), ('3. Reduksi\nke Orde 1', "$v = u'$\n$v'/v = -(2y_1'/y_1 + p)$\nPD Separable"), ('4. Integrasi 2×', '$u = \\int (e^{-\\int p\\,dx}/y_1^2)\\,dx$\n$y_2 = u\\,y_1$\n(Basis Kedua)')], 8.5, 7, 3.6)
rantai(91, 152, 34, None, [('PD + IVP', "$ay'' + by' + cy = f(t)$\n$y(0)$, $y'(0)$ Diketahui"), ('1. Transformasi', '$L\\{\\cdot\\}$ Kedua Sisi;\nIVP Otomatis Masuk'), ('2–3. Aljabar &\nPecahan Parsial', '$Y(s) = R(s)/P(s)$\n$= \\Sigma A_i/(s - r_i)$'), ('4. Invers Laplace', 'Tiap Term via Tabel\n→ $y(t)$ Langsung')], 8.5, 7.5)
rantai(113, 152, 34, None, [('PD + Input\nSwitching', "$y'' + by' + cy = f(t)$\n$f(t) = \\Sigma$ Term Heaviside"), ('1. Transformasi', 'Tiap Turunan → $sY - y(0)$\nTiap $H(t-a)$ → $e^{-as}/s$'), ('2. Aljabar', '$P(s)\\,Y(s) = R(s)$\ndengan Term $e^{-as}$'), ('3–4. Pecahan\nParsial & Invers', '$y(t) = \\Sigma g(t-a)H(t-a)$\nvia Second Shift')], 8, 7, 3.6)
rantai(182, 152, 44, 'Workflow Desain Isolator Industri: 5 Langkah dari Spesifikasi ke Material', [('1. Input\nSpesifikasi', '$m$, $\\omega$, $F_0$,\n$T_{r,target}$'), ('2. Hitung\n$r_{required}$', '$r = \\sqrt{1 + 1/T_r}$'), ('3. Tentukan\n$\\omega_{n,iso}$', '$\\omega_{n,iso} = \\omega/r$'), ('4. Hitung\n$k_{iso}$', '$k_{iso} = m\\,\\omega_{n,iso}^2$'), ('5. Pilih\nMaterial', 'dari $\\delta_{st}$:\nRubber/\nSpring/Air')], 8, 8)

@nomor(71, 152, 44)
def _(p):
    kotak(p, 0.5, 11, 31, 22, 'Aturan Dasar:\nCocokkan $f(x)$\ndengan Tabel\n→ Tebak $y_p$', BIRU, 7.5); kotak(p, 37, 11, 31, 22, 'Cek Overlap:\n$y_p$ Tebakan\nTermasuk Suku\ndi $y_h$?', JINGGA, 7.5)
    kotak(p, 80, 25, 36, 18, 'Tidak Overlap:\nPakai $y_p$ Tebakan\nLangsung (Aman)', HIJAU, 7.5); kotak(p, 80, 1, 36, 18, 'Overlap (Resonansi):\nKalikan $y_p$ dengan $x$\n($x^2$ Bila Berulang)', MERAH, 7.5); kotak(p, 122, 11, 29.5, 22, 'Superposisi:\n$f = f_1 + f_2 + \\ldots$\n$y_p = y_{p1} + y_{p2}$\n$+ \\ldots$', UNGU, 7.5)
    p.panah((30.8, 22), (37.8, 22), NAVY); p.panah((67.2, 26), (80.8, 33), HIJAU); p.panah((67.2, 18), (80.8, 11), MERAH); p.t(71, 33, 'Tidak', 8, HIJAU, b=True); p.t(71.5, 11, 'Ya', 8, MERAH, b=True); p.panah((115.2, 33), (122.8, 26), NAVY); p.panah((115.2, 11), (122.8, 18), NAVY)

# ── Matematika 4 ────────────────────────────────────────────────────────────
@nomor(6, 128, 125)
def _(p):
    g = satu(p, "Solusi Umum $y = x^2 + C$ dari PD $y' = 2x$", 'Keluarga Kurva Parabola; Satu Syarat Awal Memilih $C = 5$', '$x$', '$y$', 1, 12); x = np.linspace(-3, 3, 200)
    for i, c in enumerate((-4, -2, 0, 2, 4)): g.plot(x, x * x + c, color='#7C9CC4', lw=1.3, label='$C = -4, -2, 0, 2, 4$' if i == 0 else None)
    g.plot(x, x * x + 5, color=MERAH, lw=2.2, label='$C = 5$ (Solusi Khusus)'); g.plot(0, 5, 'o', color=MERAH, ms=7); g.set_xlim(-3.3, 3.3); g.set_ylim(-5, 10); catat(g, '$y(0) = 5$\n(Syarat Awal)', (0, 5), (0, 8), MERAH, 8.5); leg(g, 2, 8.5)
@nomor(13, 141, 102)
def _(p):
    g = satu(p, 'Slope Field $dy/dx = xy$ dan Kurva Solusi $y = C_1e^{x^2/2}$', None, '$x$', '$y$'); X, Y = np.meshgrid(np.linspace(-2.4, 2.4, 19), np.linspace(-2, 2, 13)); U = 1 / sqrt(1 + (X * Y) ** 2); g.quiver(X, Y, U, X * Y * U, color='#A9B4C8', width=0.003, scale=32, pivot='mid'); x = np.linspace(-2.5, 2.5, 400)
    for c, w in ((0.5, JINGGA), (-0.5, HIJAU), (0.12, UNGU)): g.plot(x, c * exp(x * x / 2), color=w, lw=2, label=f'$C_1 = {c:g}$'.replace('.', '{,}'))
    g.set_xlim(-2.5, 2.5); g.set_ylim(-2.2, 2.2); leg(g, 3, 8.5)
@nomor(14, 130, 101)
def _(p):
    g = satu(p, 'Keluarga Solusi $y = Ce^{kx}$ untuk PD $dy/dx = ky$', '$k = 0{,}3$ (tanpa Syarat Awal)', '$x$', '$y(x)$', 2); x = np.linspace(0, 3, 100)
    for c, w in ((-2, MERAH), (-1, JINGGA), (-0.4, '#C9A227'), (0.4, HIJAU), (1, BIRU), (2, UNGU)): g.plot(x, c * exp(0.3 * x), color=w, lw=2, label=f'$C = {c:+g}$'.replace('.', '{,}'))
    garis0(g); leg(g, 3, 8.5)
@nomor(24, 136, 113)
def _(p):
    g = satu(p, 'Keluarga Solusi Contoh 3.1: $(4x^2 + y^2)^2 = c\\,x^3$', 'Kurva Self-Similar, Skala Berbanding Lurus dengan $c$', '$x$', '$y$'); 
    for c, w in ((10, BIRU), (25, HIJAU), (55, JINGGA), (110, UNGU), (210, MERAH)):
        a = np.linspace(0, c / 16, 3000); b = sqrt(np.maximum(sqrt(c * a ** 3) - 4 * a * a, 0)); g.plot(np.r_[a, a[::-1]], np.r_[b, -b[::-1]], color=w, lw=1.8, label=f'$c = {c}$')
    g.set_xlim(0, 3.4); g.set_ylim(-4.2, 4.2); leg(g, 5, 8.5)
@nomor(32, 139, 105)
def _(p):
    g = satu(p, "Keluarga Kurva Solusi PD Linier $y' + 3y = e^{2x}$", '$y = \\frac{1}{5}e^{2x} + Ce^{-3x}$', '$x$', '$y(x)$', 2); x = np.linspace(-1, 2, 400)
    for c, w in ((-2, MERAH), (-1, JINGGA), (0, '#8A93A0'), (1, HIJAU), (2, BIRU), (3, UNGU)): g.plot(x, exp(2 * x) / 5 + c * exp(-3 * x), color=w, lw=2.6 if c == 0 else 1.8, label='$C = 0$ (Partikular)' if c == 0 else f'$C = {c:+d}$')
    g.set_xlim(-1.1, 2.1); g.set_ylim(-5, 10); leg(g, 3, 8.5)
@nomor(53, 121, 123)
def _(p):
    g = satu(p, 'Akar $m$ Beberapa Contoh PD Euler-Cauchy', 'di Bidang Kompleks', 'Re$(m)$', 'Im$(m)$', 3)
    for X, Y, w, k, t in (((4, -1), (0, 0), JINGGA, 'o', '$D>0$: $m = 4, -1$'), ((-2,), (0,), UNGU, 's', '$D=0$: $m = -2$ (Ganda)'), ((0, 0), (2, -2), TOSKA, '^', '$D<0$: $m = 0 \\pm 2i$'), ((-3, -3), (4, -4), BIRU, 'D', '$D<0$: $m = -3 \\pm 4i$'), ((3, 3), (2, -2), MERAH, 'P', '$D<0$: $m = 3 \\pm 2i$')): g.plot(X, Y, k, color=w, ms=7, label=t)
    g.axhline(0, color=ABU, lw=0.8); g.axvline(0, color='#C9A227', ls='--', lw=1.3, label='Re$(m) = 0$ (Osilasi Murni)'); g.set_xlim(-6, 6); g.set_ylim(-5.5, 5.5); leg(g, 2, 8)
@nomor(61, 133, 102)
def _(p):
    for y, n, a, b, r in ((52, 3, '$m(m-1)(m-2) = m^3 - 3m^2 + 2m$', '\\{1, −3, 2\\}', ['$b_3 = a_3$', '$b_2 = a_2 - 3a_3$', '$b_1 = a_1 - a_2 + 2a_3$', '$b_0 = a_0$']), (1, 4, '$m(m-1)(m-2)(m-3) = m^4 - 6m^3 + 11m^2 - 6m$', '\\{1, −6, 11, −6\\}', ['$b_4 = a_4$', '$b_3 = a_3 - 6a_4$', '$b_2 = a_2 - 3a_3 + 11a_4$', '$b_1 = a_1 - a_2 + 2a_3 - 6a_4$', '$b_0 = a_0$'])):
        p.t(p.w / 2, y + 46.2, f'Orde {n}', 11, NAVY, b=True); kotak(p, 4, y + 26, 125, 17, f'Turunan ke-{n}: {a}\nKoefisien {b.replace(chr(92), "")} Adalah Asal Angka Konversi Orde {n}', BIRU, 8.5); p.panah((p.w / 2, y + 26.8), (p.w / 2, y + 23), JINGGA); kotak(p, 4, y, 125, 23.6, '', HIJAU)
        q = len(r); [p.t(6 + 121 * ((i % 3) + (0.5 if i < 3 else (0.5 if q == 4 else 0.5) + (1 if q == 4 else 0.5))) / 3 if q == 4 or i < 3 else 6 + 121 * (i - 3 + 0.5) / 2, y + (16.5 if i < 3 else 7), z, 9.5, NAVY) for i, z in enumerate(r)]
@nomor(65, 136, 97)
def _(p):
    judul(p, 'Pembagian Sintetis (Horner): $(m^3 - 3m^2 - 6m + 8) \\div (m - 1)$'); X = [18 + 24 * i for i in range(4)]
    for x, e, a, k, b in zip(X, ('$m^3$', '$m^2$', '$m^1$', '$m^0$'), ('1', '−3', '−6', '8'), (None, '+1', '−2', '−8'), ('1', '−2', '−8', '0')):
        p.t(x + 10, 85, e, 9, ABU); kotak(p, x, 70, 20, 12, a, BIRU, 11)
        if k: p.t(x + 10, 60, k, 11, JINGGA, b=True)
        kotak(p, x, 38, 20, 12, b, MERAH if b == '0' else HIJAU, 11)
    for i in range(3): p.panah((X[i] + 17.5, 49.2), (X[i + 1] + 5, 58.2), JINGGA, 1.2, skala=8)
    p.t(8.5, 60, '$m = 1$', 10, JINGGA, b=True); p.garis((18, 54.4), (112, 54.4), ABU, 0.8) if False else None; p.t(125, 44, 'Sisa = 0:\n$m = 1$ Akar', 8.5, MERAH, b=True); p.t(66, 32.5, 'Panah: Kalikan Hasil dengan $m = 1$, Tulis di Kolom Berikutnya, lalu Jumlahkan ke Bawah', 7.5, ABU); p.t(66, 20, 'Hasil Bagi: $m^2 - 2m - 8 = (m - 4)(m + 2)$', 10, NAVY, b=True); p.t(66, 10, 'Akar Lengkap: $m = 1,\\ 4,\\ -2$', 10, UNGU, b=True)
def bidang_s(g, x0, x1, y1, kiri='Stabil', kanan='Tak Stabil'):
    g.axvspan(x0, 0, color='#E4F5EC', zorder=0); g.axvspan(0, x1, color='#FBE6E8', zorder=0); g.axhline(0, color=ABU, lw=0.8); g.axvline(0, color=NAVY, lw=0.9); g.set_xlim(x0, x1); g.set_ylim(-y1, y1)
    if kiri: g.text(x0 + 0.04 * (x1 - x0), -0.88 * y1, kiri, fontsize=8, color=HIJAU, fontweight='bold'); g.text(x1 - 0.04 * (x1 - x0), -0.88 * y1, kanan, fontsize=8, color=MERAH, fontweight='bold', ha='right')
@nomor(89, 152, 72)
def _(p):
    a, b = berdua(p, None, ('Lokasi Pole di Bidang $s$\nMenentukan Karakter $y(t)$', 'Respons $y(t)$ pada Domain Waktu\nSesuai Posisi Pole'), ('Re$(s) = \\alpha$', '$t$'), ('Im$(s) = \\beta$', '$y(t) = e^{\\alpha t}\\cos 2t$')); bidang_s(a, -3, 3, 3.6, 'Meluruh', 'Tumbuh'); t = np.linspace(0, 6, 400)
    for q, w, n in ((-1, HIJAU, '$\\alpha = -1$ (Stabil)'), (0, '#B08900', '$\\alpha = 0$ (Marginal)'), (0.6, MERAH, '$\\alpha = 0{,}6$ (Tak Stabil)')): a.plot([q, q], [2, -2], 'x', color=w, ms=8, mew=2); b.plot(t, exp(q * t) * cos(2 * t), color=w, lw=1.6, label=n)
    b.set_ylim(-4, 4); garis0(b); p.f.legend(*b.get_legend_handles_labels(), loc='center', bbox_to_anchor=(0.5, 1 - 11.6 / p.h), ncol=3, fontsize=8, frameon=False)
@nomor(90, 152, 68)
def _(p):
    a, b = berdua(p, None, ('$L\\{e^{at}f(t)\\} = F(s-a)$\nFirst Shift: Kalikan $e^{at}$ → Geser Pole', '$L\\{f(t-a)H(t-a)\\} = e^{-as}F(s)$\nSecond Shift: Tunda → Faktor $e^{-as}$'), ('Re$(s)$', '$t$'), ('Im$(s)$', 'Amplitudo'))
    a.axhline(0, color=ABU, lw=0.8); a.axvline(0, color=NAVY, lw=0.9); a.plot([0, 0], [2, -2], 'o', color=BIRU, ms=7, label='Pole $F(s)$: $\\pm 2i$'); a.plot([1, 1], [2, -2], 'o', color=JINGGA, ms=7, label='Pole $F(s-1)$: $1 \\pm 2i$'); a.set_xlim(-2, 3); a.set_ylim(-3, 3); leg(a, 2, 7.5)
    for y in (2, -2): a.annotate('', (0.87, y), (0.13, y), arrowprops=dict(arrowstyle='-|>', color=JINGGA, lw=1.3))
    a.text(1.35, 0.6, 'Geser $a = 1$', fontsize=8, color=JINGGA, fontweight='bold', va='center'); b.plot([-1, 0, 0, 6], [0, 0, 1, 1], color=BIRU, lw=1.8, label='$u(t)$'); b.plot([-1, 2, 2, 6], [0, 0, 1, 1], color=JINGGA, lw=1.8, ls='--', label='$u(t-2)$, Delay $a = 2$'); b.set_ylim(-0.2, 1.3); b.annotate('', (1.95, 0.4), (0.05, 0.4), arrowprops=dict(arrowstyle='<|-|>', color=ABU, lw=1)); b.text(1, 0.5, 'Delay $a$', fontsize=8, ha='center', color=ABU); leg(b, 2, 7.5)
@nomor(100, 152, 72)
def _(p):
    a, b = berdua(p, None, ('Dirac Delta $\\delta(t-a)$ sebagai Limit\nRectangular Pulse Menyempit', 'Impulse Response $h(t) = \\frac{1}{3}e^{-2t}\\sin 3t$\n(Hammer Test: Underdamped Ringing)'), '$t$', ('Amplitudo', '$h(t)$'), 1.5)
    for e, w in ((0.9, '#C9D8EC'), (0.4, '#8FAFD6'), (0.15, UNGU)): a.bar(1.5, 1 / e, e, color=w, ec=UNGU, lw=0.8)
    a.set_xlim(0, 3.2); a.set_ylim(0, 7.4); a.text(1.75, 5.6, '$\\delta(t - 1{,}5)$\nLuas $= 1$', fontsize=8.5, color=UNGU); a.text(0.08, 4.1, 'Lebar → 0\nTinggi → ∞', fontsize=8, color=ABU); t = np.linspace(0, 5, 400); b.plot(t, exp(-2 * t) * sin(3 * t) / 3, color=JINGGA, lw=2, label='$h(t)$')
    b.plot(t, exp(-2 * t) / 3, color=ABU, ls='--', lw=1, label='Amplop $\\pm\\frac{1}{3}e^{-2t}$'); b.plot(t, -exp(-2 * t) / 3, color=ABU, ls='--', lw=1); leg(b, 2, 8); b.text(2.2, 0.2, "$y'' + 4y' + 13y = \\delta(t)$\nPole $s = -2 \\pm 3j$", fontsize=8.5, color=NAVY); b.set_ylim(-0.37, 0.37)
@nomor(104, 152, 74)
def _(p):
    p.t(36, p.h - 3.8, 'Signal-Flow Sistem PD Coupled', 9, NAVY, b=True); p.t(36, p.h - 9, "$x' = 2x + y$,  $y' = 3x + 4y$", 8.5, NAVY); p.t(36, p.h - 14, '$x(0) = 1$, $y(0) = 0$;  $(sI - A)X(s) = X(0) + F(s)$', 7.5, NAVY)
    for x, t, w, l, k in ((14, '$x(t)$', BIRU, '$2x$', -1), (58, '$y(t)$', JINGGA, '$4y$', 1)): p.a.add_patch(Circle((x, 28), 7, fc=LEMBUT[w], ec=w, lw=1.5, zorder=8)); p.t(x, 28, t, 10, w, b=True); lengkung(p, (x - 3.2, 34.2), (x + 3.2, 34.2), -1.7, w); p.t(x, 45, l, 9, w, b=True)
    p.panah((20.5, 31), (51.5, 31), NAVY); p.t(36, 34.4, '$3x$ (Masuk ke $y\\,\')$'.replace("y\\,'", "y'"), 8.5, NAVY); p.panah((51.5, 25), (20.5, 25), NAVY); p.t(36, 21.4, "$1y$ (Masuk ke $x'$)", 8.5, NAVY)
    g = p.grafik(88, 11, 60, 46, '$t$', 'Amplitudo'); p.t(118, p.h - 3.8, 'Solusi Sistem 2×2', 9, NAVY, b=True); p.t(118, p.h - 9, 'Eigenvalue $\\lambda = 1, 5$ dari det$(sI - A)$', 8, NAVY); t = np.linspace(0, 1, 200); g.plot(t, 0.75 * exp(t) + 0.25 * exp(5 * t), color=BIRU, lw=2, label='$x = \\frac{3}{4}e^t + \\frac{1}{4}e^{5t}$'); g.plot(t, -0.75 * exp(t) + 0.75 * exp(5 * t), color=JINGGA, lw=2, label='$y = -\\frac{3}{4}e^t + \\frac{3}{4}e^{5t}$'); g.legend(loc='upper left', fontsize=9, frameon=False)
@nomor(109, 152, 65)
def _(p):
    a, b = berdua(p, None, ('$H(t-a) = 0$ $(t<a)$, $1$ $(t \\geq a)$\nStep Naik Vertikal Tepat di $t = a$', 'Pulse = Selisih Dua Heaviside\nAktif Hanya pada Interval $[1, 3)$'), '$t$', 'Amplitudo')
    for q, w, s in ((0, BIRU, '-'), (2, JINGGA, '--')): a.plot([-1, q, q, 5], [0, 0, 1, 1], color=w, lw=1.9, ls=s, label='$H(t)$' if q == 0 else '$H(t-2)$'); a.plot(q, 1, 'o', color=w, ms=5); a.plot(q, 0, 'o', color=w, mfc='white', ms=5)
    b.plot([-1, 1, 1, 5], [0, 0, 1, 1], color=BIRU, lw=1.1, ls='--', label='$H(t-1)$'); b.plot([-1, 3, 3, 5], [0, 0, -1, -1], color=MERAH, lw=1.1, ls='--', label='$-H(t-3)$'); b.plot([-1, 1, 1, 3, 3, 5], [0, 0, 1, 1, 0, 0], color=HIJAU, lw=2.2, label='$p(t)$ = Jumlah'); a.set_ylim(-0.2, 1.3); b.set_ylim(-1.3, 1.3); leg(a, 2); leg(b, 3, 7.5)
@nomor(112, 152, 65)
def _(p):
    g = p.grafik(13, 11, 66, 38, '$t$', 'Amplitudo'); p.t(46, p.h - 3.8, 'Square Wave $A = 1$, $T = 2$, Duty 50%', 8.5, NAVY, b=True); p.t(46, p.h - 8.8, '$f_0(t) = A[H(t) - H(t - T/2)]$ per Periode', 8, NAVY); X, Y = [-0.4], [0]
    for k in range(4): X += [2 * k, 2 * k, 2 * k + 1, 2 * k + 1]; Y += [0, 1, 1, 0]
    g.plot(X + [7.4], Y + [0], color=BIRU, lw=2); g.axvspan(0, 1, color='#FCEFE2', zorder=0); g.set_xlim(-0.5, 7.5); g.set_ylim(-0.75, 1.6); g.annotate('', (2, 1.2), (0, 1.2), arrowprops=dict(arrowstyle='<|-|>', color=ABU, lw=1)); g.text(1, 1.28, 'Periode $T$', fontsize=8, ha='center', color=ABU); catat(g, 'Diintegral\ndi Sini', (0.5, 0.3), (1.6, -0.45), JINGGA, 8)
    p.t(117, p.h - 3.8, 'Periodicity Theorem', 8.5, NAVY, b=True); kotak(p, 88, 34, 60, 17, '$F(s) = F_0(s)\\,/\\,(1 - e^{-Ts})$', BIRU, 11); p.t(118, 27, '$F_0(s) = L\\{f(t),\\ 0 \\leq t < T\\}$\n(Transformasi Satu Periode Saja)', 8.5); kotak(p, 84, 4, 67, 15, '$1/(1 - e^{-Ts}) = 1 + e^{-Ts} + e^{-2Ts} + \\ldots$\nDeret Geometri = Repetisi Tak Hingga', HIJAU, 8)
@nomor(119, 152, 60)
def _(p):
    for i, (t, X, Y, w, a, b) in enumerate((('Kasus 1: Linear Berbeda', (-3, -2, -1), (0, 0, 0), BIRU, '$Q = (s-a_1)(s-a_2)(s-a_3)$', 'Suku: $A_i/(s - a_i)$'), ('Kasus 2: Linear Berulang', (-2, -2), (0.12, -0.12), JINGGA, '$Q = (s-a)^k$, Contoh $(s+2)^2$', 'Suku: $A_1/(s-a) + A_2/(s-a)^2$'), ('Kasus 3: Kuadratik', (-1.5, -1.5), (1.4, -1.4), UNGU, '$Q = s^2 + ps + q$, $\\Delta < 0$', 'Suku: $(As+B)/(s^2+ps+q)$'))):
        x = 11 + 48.5 * i; g = p.grafik(x, 16, 40, 28, 'Re$(s)$', 'Im$(s)$' if i == 0 else None); g.axhline(0, color=ABU, lw=0.8); g.axvline(0, color=NAVY, lw=0.9); g.plot(X, Y, 'x', color=w, ms=8, mew=2); g.set_xlim(-4.2, 1); g.set_ylim(-2, 2); p.t(x + 20, p.h - 3.6, t, 8.5, w, b=True); p.t(x + 20, p.h - 9, a, 7.5); p.t(x + 20, 4.2, b, 7.5, w, b=True)
@nomor(120, 152, 73)
def _(p):
    p.t(35, p.h - 3.8, 'Mekanisme Cover-Up Rule\n(Heaviside Method)'.split('\n')[0], 9, NAVY, b=True); p.t(35, p.h - 9, '(Heaviside Method)', 8.5, NAVY); p.t(35, 55, '$F(s) = 1\\,/\\,[(s-1)(s+2)(s+3)]$', 9.5, NAVY); kotak(p, 6, 36, 25, 12, 'Tutup $(s-1)$', MERAH, 8.5); p.t(33, 42, '$\\times\\ (s+2)(s+3)$', 10, BIRU, ha='left'); p.panah((35, 35.5), (35, 29.5), JINGGA); p.t(35, 26, 'Substitusi $s = 1$ (Akar Faktor Tertutup)', 8, JINGGA, b=True); kotak(p, 8, 8, 54, 12, '$A = 1/[(1+2)(1+3)] = 1/12$', MERAH, 9.5)
    g = p.grafik(86, 13, 62, 46, None, 'Nilai Residu'); p.t(117, p.h - 3.8, 'Hasil Cover-Up: Tiga Residu', 9, NAVY, b=True); p.t(117, p.h - 9, '$F = A/(s-1) + B/(s+2) + C/(s+3)$', 8, NAVY); v = (1 / 12, -1 / 3, 1 / 4); g.bar(range(3), v, 0.55, color=(BIRU, JINGGA, UNGU), zorder=3); g.axhline(0, color=ABU, lw=0.8); g.set_ylim(-0.42, 0.34)
    for i, q in enumerate(v): g.text(i, q + (0.012 if q > 0 else -0.012), f'{q:.3f}'.replace('.', ',').replace('-', '−'), ha='center', va='bottom' if q > 0 else 'top', fontsize=8.5, color=NAVY, fontweight='bold')
    g.set_xticks(range(3)); g.set_xticklabels(['$A$\n($s = 1$)', '$B$\n($s = -2$)', '$C$\n($s = -3$)'])
def persegi(t, N): return sum(4 / pi * sin((2 * k + 1) * t) / (2 * k + 1) for k in range(N))
@nomor(131, 152, 101)
def _(p):
    g = satu(p, 'Fenomena Gibbs di Sekitar Diskontinuitas $t = \\pi$', '(Square Wave, Partial Sum $N$ Harmonik)', '$t$ (rad)', 'Amplitudo $S_N(t)$'); t = np.linspace(2.24, 4.04, 4000); g.plot([2.24, pi, pi, 4.04], [1, 1, -1, -1], color=ABU, ls='--', lw=1, label='Target $f(t)$')
    for N, w in ((10, '#8FAFD6'), (50, BIRU), (200, JINGGA)): g.plot(t, persegi(t, N // 2), color=w, lw=1.4, label=f'$N = {N}$')
    g.axhline(1.179, color=MERAH, ls=':', lw=1); g.set_ylim(-1.35, 1.6); g.text(2.26, 1.42, 'Overshoot ≈ 8,9% dari Lompatan (Konstanta Gibbs), Tidak Hilang saat $N \\to \\infty$', fontsize=8, color=MERAH, va='center'); leg(g, 4, 8.5)

@nomor(130, 152, 107)
def _(p):
    judul(p, 'Sintesis Fourier Square Wave: Konvergensi Bertahap saat $N$ Bertambah', '$f(t) = \\frac{4}{\\pi}\\Sigma\\,\\sin(nt)/n$, $n$ Ganjil', pt=9.5); t = np.linspace(0, 4 * pi, 6000); T, K = [0], [0]
    for k in range(4): T += [k * pi, (k + 1) * pi]; K += [1 - 2 * (k % 2)] * 2
    for i, N in enumerate((1, 5, 25, 100)):
        x, y = 13 + 71 * (i % 2), 11 + 41.5 * (1 - i // 2); g = p.grafik(x, y, 64, 31, '$t$ (rad)' if i > 1 else None, 'Amplitudo' if i % 2 == 0 else None); g.plot(T, K, color=ABU, ls='--', lw=1, label='Target (Square Wave)'); g.plot(t, persegi(t, N), color=BIRU, lw=1.1, label='Jumlah Parsial $N$ Harmonik Ganjil'); g.set_ylim(-1.45, 1.45); p.t(x + 32, y + 33.6, f'$N = {N}$ (Harmonik Tertinggi {2 * N - 1})', 8.5, NAVY, b=True)
        if i < 2: g.set_xticklabels([])
    p.f.legend(*g.get_legend_handles_labels(), loc='center', bbox_to_anchor=(0.5, 1 - 14 / p.h), ncol=2, fontsize=8, frameon=False)

# ── Getaran Mekanik ─────────────────────────────────────────────────────────
def bebas(z, t, x0=0.05, w=20):
    """Respons bebas SDOF: perpindahan dan kecepatan (v0 = 0)."""
    if abs(z - 1) < 1e-9: return x0 * (1 + w * t) * exp(-w * t), -x0 * w * w * t * exp(-w * t)
    r = np.sqrt(complex(z * z - 1)); a, b = w * (-z + r), w * (-z - r); A, B = -b * x0 / (a - b), a * x0 / (a - b); return (A * exp(a * t) + B * exp(b * t)).real, (a * A * exp(a * t) + b * B * exp(b * t)).real
@nomor(138, 148, 125)
def _(p):
    judul(p, 'Tiga Parameter Getaran $x(t) = A\\sin\\omega t$', 'Perpindahan, Kecepatan, dan Percepatan (Turunan Berurutan)'); t = np.linspace(0, 0.5, 400); w = 20
    for i, (y, c, l, s) in enumerate(((0.1 * sin(w * t), NAVY, '$x(t)$ [m]', '$A = 0{,}1$ m'), (2 * cos(w * t), HIJAU, '$v(t)$ [m/s]', '$v_{max} = A\\omega = 2$ m/s'), (-40 * sin(w * t), MERAH, '$a(t)$ [m/s$^2$]', '$a_{max} = A\\omega^2 = 40$ m/s$^2$'))):
        g = p.grafik(16, 11 + (2 - i) * 34.5, p.w - 20, 25, 'Waktu $t$ (s)' if i == 2 else None, l); g.plot(t, y, color=c, lw=2); garis0(g); g.set_xlim(-0.01, 0.51); p.t(p.w / 2, 39 + (2 - i) * 34.5, ('Perpindahan: ', 'Kecepatan: ', 'Percepatan: ')[i] + s, 8.5, c, b=True)
        if i < 2: g.set_xticklabels([])
@nomor(139, 137, 116)
def _(p):
    judul(p, 'Klasifikasi Getaran: Dua Dimensi', '(Ada/Tidak Gaya Eksitasi, Ada/Tidak Elemen Redaman)')
    for i, t in enumerate(('Getaran Bebas', 'Getaran Paksa')): p.t(40 + 65 * i, 99, t, 10, ABU, b=True)
    for i, t in enumerate(('Tak Teredam', 'Teredam')): p.t(4, 73 - 48 * i, t, 10, ABU, b=True, rotation=90)
    for i, j, t, r, k, c in ((0, 0, 'Bebas + Tak Teredam', '$m\\ddot{x} + kx = 0$', 'Pendulum Ideal', BIRU), (1, 0, 'Paksa + Tak Teredam', '$m\\ddot{x} + kx = F_0\\sin\\omega t$', 'Resonansi Ideal', HIJAU), (0, 1, 'Bebas + Teredam', '$m\\ddot{x} + c\\dot{x} + kx = 0$', 'Ayunan Taman', UNGU), (1, 1, 'Paksa + Teredam', '$m\\ddot{x} + c\\dot{x} + kx = F_0\\sin\\omega t$', 'Motor Unbalance', JINGGA)):
        x, y = 8 + 65 * i, 50 - 48 * j; kotak(p, x, y, 63, 46, '', c); p.t(x + 31.5, y + 34, t, 10, NAVY, b=True); p.t(x + 31.5, y + 21, r, 10); p.t(x + 31.5, y + 10, 'Contoh: ' + k, 9)
@nomor(149, 152, 75)
def _(p):
    judul(p, 'Tiga Sumbu Klasifikasi Sistem Getaran yang Saling Independen')
    for i, (t, I) in enumerate((('Sumbu 1: Eksitasi', (('Bebas: $F(t) = 0$', 'Pendulum Jam (Idealisasi)', BIRU), ('Paksa: $F(t) \\neq 0$', 'Mesin AC, Kompresor Industri', JINGGA), ('Self-Excited/Parametrik:\n$F = f(x, \\dot{x})$ atau $k(t)$', 'Aeroelastic Flutter, Belt Drive', UNGU))), ('Sumbu 2: Linearitas', (('Linear:\n$F_k \\propto x$, $F_c \\propto \\dot{x}$', 'Mayoritas Analisis Pertemuan 2–7', BIRU), ('Nonlinear:\n$F_k = kx + \\alpha x^3$', 'Pegas Keras/Lunak, Gesekan Kering', JINGGA))), ('Sumbu 3: Redaman', (('Tak Teredam:\n$\\zeta = 0$ ($c = 0$)', 'Idealisasi Analisis Awal', BIRU), ('Teredam:\n$\\zeta > 0$ ($c > 0$)', 'Under/Critical/Overdamped (P3)', JINGGA))))):
        x = 0.5 + 50.7 * i; p.t(x + 24.7, 64, t, 9, NAVY, b=True); h = 60 / len(I)
        for j, (a, b, c) in enumerate(I): y = 61 - (j + 1) * h; kotak(p, x, y + 5, 49.5, h - 5, a, c, 8); p.t(x + 24.7, y + 3.1, b, 7, ABU)
def redaman(n, jdl, Z, h=94):
    @nomor(n, 152, h)
    def _(p):
        g = satu(p, jdl, 'Kondisi Awal $x_0 = 0{,}05$ m ($m = 5$ kg, $k = 2000$ N/m, $\\omega_n = 20$ rad/s)', 'Waktu $t$ (s)', 'Perpindahan $x(t)$ (m)', 2, 15); t = np.linspace(0, 3, 1200)
        for (z, l), w in zip(Z, (BIRU, UNGU, HIJAU, MERAH)): g.plot(t, bebas(z, t)[0], color=w, lw=1.6, label=f'{l} ($\\zeta = {z:g}$)'.replace('0.', '0{,}'))
        garis0(g); leg(g, 2, 8)
redaman(150, 'Respons Getaran Bebas: 4 Klasifikasi Redaman', ((0, 'Tak Teredam'), (0.1, 'Underdamped'), (1, 'Critical Damped'), (2, 'Overdamped')))
redaman(159, 'Respons Getaran Bebas Teredam: Empat Regim', ((0, 'Tak Teredam'), (0.2, 'Underdamped'), (1, 'Critical Damped'), (2, 'Overdamped')))
def fase(n, w, h, jdl, z2, T):
    @nomor(n, w, h)
    def _(p):
        judul(p, jdl, pt=9.5); t = np.linspace(0, 3, 6000); a = (w - 34) / 2; b = (h - 50) / 2
        for i, (z, c) in enumerate(zip((0, z2, 1, 2), (BIRU, UNGU, HIJAU, MERAH))):
            x, y = 16 + (i % 2) * (a + 16), 11 + (1 - i // 2) * (b + 16); g = p.grafik(x, y, a, b, '$x$ (m)', '$\\dot{x}/\\omega_n$ (m)', 7.5); X, V = bebas(z, t); g.plot(X, V / 20, color=c, lw=1.5); g.plot(0.05, 0, 'o', color='#1b1e23', ms=5, label='Kondisi Awal'); g.plot(0, 0, '+', color=MERAH, ms=9, mew=1.8, label='Origin'); p.t(x + a / 2, y + b + 3.4, T[i], 8, c, b=True); g.margins(0.08)
        p.f.legend(*g.get_legend_handles_labels(), loc='center', bbox_to_anchor=(0.5, 1 - 9.6 / h), ncol=2, fontsize=8, frameon=False)
fase(152, 142, 125, 'Phase Portrait: Klasifikasi Topologis Sistem 1-DoF Berdasarkan $\\zeta$', 0.1, ('Tak Teredam ($\\zeta = 0$): Center', 'Underdamped ($\\zeta = 0{,}1$): Spiral', 'Critical ($\\zeta = 1$): Critical Node', 'Overdamped ($\\zeta = 2$): Stable Node'))
fase(161, 152, 121, 'Diagram Fase: Klasifikasi Topologis Getaran Bebas Teredam Berdasarkan $\\zeta$', 0.2, ('Tak Teredam ($\\zeta = 0$)\nCenter: Orbit Tertutup', 'Underdamped ($\\zeta = 0{,}2$)\nStable Focus: Spiral → 0', 'Critical ($\\zeta = 1$)\nCritical Node: Lurus → 0', 'Overdamped ($\\zeta = 2$)\nStable Node: 2 Eigenvektor'))
@nomor(153, 152, 65)
def _(p):
    O = berdua(p, 'Validasi Energi: Konservasi (Tak Teredam) vs Disipasi (Teredam)', ('$\\zeta = 0$: Energi Total Konstan', '$\\zeta = 0{,}15$: Energi Total Menurun'), '$t$ (s)', ('Energi (J)', None)); t = np.linspace(0, 2, 1500)
    for g, z in zip(O, (0, 0.15)): x, v = bebas(z, t); T, U = 2.5 * v * v, 1000 * x * x; g.plot(t, T, color=BIRU, lw=1, label='$T$ (Kinetik)'); g.plot(t, U, color=UNGU, lw=1, label='$U$ (Potensial)'); g.plot(t, T + U, color=HIJAU if z == 0 else MERAH, ls='--', lw=1.6, label='$E = T + U$'); leg(g, 3, 7.5)
@nomor(158, 152, 115)
def _(p):
    g = satu(p, 'Lintasan Akar $s^2 + 2\\zeta\\omega_n s + \\omega_n^2 = 0$', 'saat $\\zeta$ Membesar dari 0 hingga 3 ($\\omega_n = 20$ rad/s)', 'Re$(s)$ (1/s)', 'Im$(s)$ (rad/s)'); a = np.linspace(pi / 2, 3 * pi / 2, 200); g.plot(20 * cos(a), 20 * sin(a), color=BIRU, lw=2.2, label='$0 \\leq \\zeta < 1$ (Akar Kompleks, $|s| = \\omega_n$)'); g.plot([-66, 0], [0, 0], color=MERAH, lw=2.2, label='$\\zeta > 1$ (Akar Real, Cabang Cepat & Lambat)')
    for z, d in ((0, (4, 0.6)), (0.2, (-3, 2.6)), (0.5, (-4, 2.4)), (0.7, (-4, 2.2))): x, y = -20 * z, 20 * sqrt(1 - z * z); g.plot([x, x], [y, -y], 'o', color=JINGGA, ms=6, zorder=5); g.annotate(f'$\\zeta = {z:g}$'.replace('0.', '0{,}'), (x, y), (x + d[0], y + d[1]), fontsize=8.5, ha='left' if d[0] > 0 else 'right', va='center', color=NAVY)
    for z, y in ((1, -6), (1.5, 6), (2, -6), (3, 6)):
        r = 20 * sqrt(z * z - 1); X = (-20 * z + r, -20 * z - r); g.plot(X, (0, 0), 'o', color=JINGGA, ms=6, zorder=5, ls='none'); t = f'$\\zeta = {z:g}$'.replace('1.', '1{,}') + (' (Critical)' if z == 1 else '')
        for q in ((X[0],) if z == 1 else X):
            if q > -66: dx = {1: -9, 1.5: -3, 2: 0, 3: 10}[z] if q > -20.1 else 0; g.annotate(t, (q, 0), (q + dx, y * (1.5 if z == 3 and q > -20 else 1)), fontsize=8, ha='center', va='center', color=NAVY, arrowprops=dict(arrowstyle='-', color=ABU, lw=0.6, shrinkB=3))
    g.axvline(0, color=ABU, lw=0.8); g.set_xlim(-66, 12); g.set_ylim(-25, 25); leg(g, 2, 8)
@nomor(169, 152, 79)
def _(p):
    g = satu(p, 'Build-Up Respons Getaran Paksa: $r = 0{,}95$, $\\zeta = 0{,}08$', '(Dekat Resonansi, Redaman Kecil: Build-Up Awal Melampaui Amplop Steady-State)', 'Waktu $t$ (s)', 'Perpindahan $x(t)$ (m)'); from scipy.integrate import solve_ivp
    t = np.linspace(0, 8, 2500); y = solve_ivp(lambda t, u: (u[1], 20 * sin(19 * t) - 3.2 * u[1] - 400 * u[0]), (0, 8), (0, 0), t_eval=t, rtol=1e-8).y[0]; g.plot(t, y, color=HIJAU, lw=1.1, label='$x(t)$ = Transien + Steady-State'); X = 0.05 / sqrt((1 - 0.95 ** 2) ** 2 + (0.16 * 0.95) ** 2)
    for q in (X, -X): g.axhline(q, color=MERAH, ls='--', lw=1.2, label=f'Amplop Steady-State $\\pm X$ = {X:.4f} m'.replace('.', ',') if q > 0 else None)
    leg(g, 2)
dmf = lambda r, z: 1 / sqrt((1 - r * r) ** 2 + (2 * z * r) ** 2)
tdr = lambda r, z: sqrt(1 + (2 * z * r) ** 2) * dmf(r, z)
@nomor(170, 152, 91)
def _(p):
    g = satu(p, 'Kurva DMF dan Sudut Fase terhadap Rasio Frekuensi $r$', '($m = 5$ kg, $k = 2000$ N/m, Tiga Nilai $\\zeta$)', 'Rasio Frekuensi $r = \\omega/\\omega_n$', 'Dynamic Magnification Factor (DMF)', 1, 13, 15); r = np.linspace(0.001, 2.5, 1200)
    for z, w in ((0.05, BIRU), (0.2, JINGGA), (0.5, MERAH)): g.plot(r, dmf(r, z), color=w, lw=1.8, label=f'DMF, $\\zeta = {z:g}$'.replace('0.', '0{,}'))
    g.set_ylim(0, 8); g.set_xlim(0, 2.5); g.axvline(1, color=MERAH, ls='--', lw=0.9); g.axvline(sqrt(2), color=HIJAU, ls='--', lw=0.9); k = g.twinx(); k.xaxis.set_visible(False); k.plot(r, np.degrees(np.arctan2(0.4 * r, 1 - r * r)), color=ABU, ls=':', lw=1.3); g.plot([], [], color=ABU, ls=':', lw=1.3, label='Fase $\\varphi$ ($\\zeta = 0{,}2$)'); k.set_ylim(0, 180); k.set_yticks(range(0, 181, 30)); k.set_ylabel('Sudut Fase $\\varphi$ (Derajat)', fontsize=8.5); k.tick_params(labelsize=8, width=0.6, length=2.5); k.spines['top'].set_visible(False)
    g.plot(0.9, dmf(0.9, 0.2), 'o', color=NAVY, ms=5); catat(g, 'Contoh: $r = 0{,}9$, $\\zeta = 0{,}2$\nDMF = 2,457', (0.9, 2.457), (0.42, 4.6)); g.text(1.44, 4.4, 'Batas Isolasi\n$r = \\sqrt{2}$', fontsize=8, color=HIJAU, va='center'); catat(g, 'Resonansi $r = 1$', (1, 7.4), (0.42, 7.4), MERAH); leg(g, 4, 7.5)
@nomor(171, 152, 84)
def _(p):
    g = satu(p, 'Gaya Eksitasi vs Respons Steady-State: $r = 0{,}9$, $\\zeta = 0{,}2$', 'DMF = 2,457, Sudut Fase $\\varphi = 62{,}2°$ (Respons Tertinggal)', 'Waktu $t$ (ms)', 'Amplitudo Ternormalisasi'); t = np.linspace(0, 1047, 800); f = np.arctan2(0.36, 0.19); g.plot(t, sin(0.018 * t), color=JINGGA, lw=1.8, label='$F(t)/F_0$ (Gaya Eksitasi)'); g.plot(t, 2.457 * sin(0.018 * t - f), color=BIRU, lw=1.8, label='$x(t)/X_{st}$ (Respons Steady-State)'); garis0(g); leg(g, 2)
def zona(g, x1, y, a, b, xa=0.05):
    g.axvspan(0, sqrt(2), color='#FDF1F2', zorder=0); g.axvspan(sqrt(2), x1, color='#EFF9F4', zorder=0); g.axvline(sqrt(2), color=HIJAU, ls='--', lw=1.1, label='$r = \\sqrt{2}$ (Batas)'); g.axhline(1, color=ABU, lw=0.6)
    g.text(xa, y, a, fontsize=8, color=MERAH, fontweight='bold', va='center'); g.text((sqrt(2) + x1) / 2, y, b, fontsize=8, color=HIJAU, fontweight='bold', va='center', ha='center')
@nomor(172, 152, 90)
def _(p):
    g = satu(p, 'Kurva Transmissibility vs $r$: Efektivitas Isolasi Getaran', None, 'Rasio Frekuensi $r = \\omega/\\omega_n$', 'Transmissibility $T_r$'); r = np.linspace(0.05, 5, 1500)
    for z, w in ((0.05, BIRU), (0.15, JINGGA), (0.3, MERAH)): g.plot(r, tdr(r, z), color=w, lw=1.9, label=f'$\\zeta = {z:g}$'.replace('0.', '0{,}'))
    g.set_xlim(0, 5); g.set_ylim(0, 4); zona(g, 5, 3.4, 'Zona\nAmplifikasi\n($T_r > 1$)', 'Zona Isolasi ($T_r < 1$)'); leg(g, 4)
@nomor(189, 152, 100)
def _(p):
    g = satu(p, 'Kurva Transmissibility $T_d(r, \\zeta)$: Base Motion', '(Kurva Universal untuk Semua Aplikasi Isolasi Pondasi Bergerak)', 'Rasio Frekuensi $r = \\omega/\\omega_n$', 'Displacement Transmissibility $T_d = X/Y$'); r = np.linspace(0.01, 5, 2000)
    for z, w in ((0.05, BIRU), (0.1, UNGU), (0.2, JINGGA), (0.3, HIJAU), (0.5, MERAH)): g.plot(r, tdr(r, z), color=w, lw=1.7, label=f'$\\zeta = {z:g}$'.replace('0.', '0{,}'))
    g.set_xlim(0, 5); g.set_ylim(0, 6); zona(g, 5, 5.2, 'Zona\nAmplifikasi\n($T_d > 1$)', 'Zona Isolasi ($T_d < 1$)'); g.axvline(1, color=MERAH, ls='--', lw=0.9); g.plot(2.418, 0.34, 'o', color=NAVY, ms=6); catat(g, 'Suspensi 60 km/h:\n$r = 2{,}418$, $\\zeta = 0{,}289$\n$T_d = 0{,}340$', (2.418, 0.34), (3.4, 2.4)); catat(g, 'Crossover: $T_d = 1$\nuntuk Semua $\\zeta$', (sqrt(2), 1), (2.35, 3.7), HIJAU); catat(g, 'Resonansi\n$r = 1$', (1, 3.6), (0.33, 3.6), MERAH); leg(g, 6, 7.5)
@nomor(190, 152, 82)
def _(p):
    g = satu(p, 'Base Motion pada $r = 0{,}8$ (Mendekati Resonansi): $T_d = 1{,}881$', 'Massa Beramplitudo Lebih Besar dari Pondasi (Zona Amplifikasi)', 'Waktu $t$ (ms)', 'Perpindahan (mm)'); w = 0.8 * sqrt(75) / 1000; t = np.linspace(0, 3 * 2 * pi / w, 800); a = 2 * 0.289 * 0.8; f = np.arctan2(a, 0.36) - np.arctan(a); g.plot(t, 50 * sin(w * t), color=JINGGA, lw=1.8, label='$y(t)$ (Gerakan Pondasi)'); g.plot(t, 94.05 * sin(w * t - f), color=BIRU, lw=1.8, label='$x(t)$ (Respons Massa)'); garis0(g); leg(g, 2)
@nomor(191, 152, 97)
def _(p):
    g = satu(p, 'Faktor Pembesaran $R(r, \\zeta)$: Rotating Unbalance', '($R \\to 0$ di $r$ Kecil, $R \\to 1$ di $r$ Besar; Berbeda dari DMF Biasa)', 'Rasio Frekuensi $r = \\omega/\\omega_n$', 'Faktor Pembesaran $R = XM/(m_0e)$'); r = np.linspace(0.001, 5, 2000)
    for z, w in ((0.05, BIRU), (0.1, UNGU), (0.2, JINGGA), (0.3, MERAH)): g.plot(r, r * r * dmf(r, z), color=w, lw=1.8, label=f'$\\zeta = {z:g}$'.replace('0.', '0{,}'))
    g.axhline(1, color=HIJAU, ls=':', lw=1.3, label='$R \\to 1$ (Asimtot)'); g.set_xlim(0, 5); g.set_ylim(0, 6); g.axvline(1, color=MERAH, ls='--', lw=0.9); g.plot(1.71, 1.505, 'o', color=NAVY, ms=6); catat(g, 'Mesin Cuci 800 rpm:\n$r = 1{,}710$, $\\zeta = 0{,}08$\n$R = 1{,}505$', (1.71, 1.505), (3, 3.8)); catat(g, 'Resonansi\n$r = 1$', (1, 5), (0.4, 5), MERAH); leg(g, 5, 7.5)
@nomor(192, 152, 95)
def _(p):
    g = satu(p, 'Perbandingan Langsung: $T_d$ (Base Motion) vs $R$ (Rotating Unbalance)', 'Perbedaan Asimtot di $r \\gg 1$ Menentukan Strategi Desain', 'Rasio Frekuensi $r = \\omega/\\omega_n$', '$T_d$ atau $R$'); r = np.linspace(0.001, 5, 1500); g.plot(r, tdr(r, 0.15), color=BIRU, lw=2, label='$T_d(r)$: Base Motion ($\\zeta = 0{,}15$)'); g.plot(r, r * r * dmf(r, 0.15), color=JINGGA, lw=2, label='$R(r)$: Rotating Unbalance ($\\zeta = 0{,}15$)')
    g.set_xlim(0, 5); g.set_ylim(0, 4.6); g.axvline(1, color=MERAH, ls='--', lw=0.9); g.text(1.05, 4.2, '$r = 1$', fontsize=8, color=MERAH, va='center'); g.text(3.4, 1.85, '$R \\to 1$ (Limit Fundamental,\nTidak Pernah Nol)', fontsize=8.5, color=JINGGA, fontweight='bold', va='center', ha='center'); g.text(3.4, 0.55, '$T_d \\to 0$ (Isolasi Tuntas)', fontsize=8.5, color=BIRU, fontweight='bold', va='center', ha='center'); leg(g, 2)
@nomor(202, 152, 86)
def _(p):
    g = satu(p, 'Studi Kasus Vibration Absorber: Amplitudo Massa Utama', 'Sebelum vs Sesudah Penambahan Absorber Tuned', 'Frekuensi Eksitasi $\\omega$ (rad/s)', 'Amplitudo $|X_1(\\omega)|$ (m)', 1, 15); w = np.linspace(6, 14, 1600); D = 1e5 - 1000 * w ** 2 + 600j * w
    X = 500 / (D + 5000 + 2j * w - (5000 + 2j * w) ** 2 / (5000 - 50 * w ** 2 + 37j * w)); g.plot(w, np.abs(500 / D), color=MERAH, ls='--', lw=1.7, label='Tanpa Absorber (1-DoF)'); g.plot(w, np.abs(X), color=HIJAU, lw=2, label='dengan Absorber ($m_a = 50$ kg)'); g.axvline(10, color=ABU, ls=':', lw=1.3, label='$\\omega_{drive} = 10$ rad/s'); g.set_ylim(0, 0.092)
    leg(g, 3, 7.5); m = w < 10; print('  202: puncak', abs(X[m]).max().round(4), abs(X[~m]).max().round(4), 'tanpa', np.abs(500 / D).max().round(4))
@nomor(208, 137, 108)
def _(p):
    p.t(34, 103.5, 'Newton (Vektor Gaya)', 10, BIRU, b=True); p.t(103, 103.5, 'Lagrange (Energi Skalar)', 10, HIJAU, b=True)
    for x, c, I in ((4, BIRU, ('1. Free Body\nDiagram (FBD)', '2. Tulis $\\Sigma F = ma$\nper Massa', '3. Substitusi Gaya\nPegas & Damper', '4. Rearrange ke\n$[M]\\ddot{x} + [K]x = 0$')), (73, HIJAU, ('1. Energi Kinetik\n$T = \\frac{1}{2}\\Sigma m_i\\dot{x}_i^2$', '2. Energi Potensial\n$V = \\frac{1}{2}\\Sigma k_j\\Delta x_j^2$', '3. Lagrangian\n$L = T - V$', '4. Euler-Lagrange:\n$\\frac{d}{dt}\\frac{\\partial L}{\\partial\\dot{q}} - \\frac{\\partial L}{\\partial q} = Q$'))):
        for i, t in enumerate(I):
            y = 83 - 20.5 * i; kotak(p, x, y, 60, 16, t, c, 9)
            if i < 3: p.panah((x + 30, y + 0.8), (x + 30, y - 3.8), c)
        p.panah((x + 30, 22.2), (x + 30, 15.6), NAVY)
    kotak(p, 4, 1, 129, 15, 'Persamaan Gerak Identik: $\\ddot{x}_1 = -200x_1 + 100x_2$ (Sistem Referensi)', JINGGA, 9)
@nomor(210, 145, 72)
def _(p):
    for x, t, s, c in ((29, 'Koordinat Fisik $\\{x_1, x_2\\}$', 'Coupled', MERAH), (116, 'Koordinat Modal $\\{\\eta_1, \\eta_2\\}$', 'Decoupled', HIJAU)): p.t(x, 68, t, 9.5, c, b=True); p.t(x, 62, s, 9, c, b=True)
    for x, t, c in ((4, '$x_1$', BIRU), (40, '$x_2$', BIRU), (91, '$\\eta_1$', HIJAU), (127, '$\\eta_2$', HIJAU)): kotak(p, x, 40, 14, 14, t, c, 11)
    X = np.linspace(17.5, 40.5, 14); p.a.plot(X, [47] + [47 + (1.8 if i % 2 else -1.8) for i in range(12)] + [47], color=MERAH, lw=1.5, zorder=7); p.panah((22, 52), (36, 52), MERAH, 1.2); p.panah((36, 55), (22, 55), MERAH, 1.2); p.panah((60, 42), (86, 42), JINGGA, 2, skala=12); p.t(73, 47.5, '$\\{x\\} = [\\Phi]\\{\\eta\\}$', 9.5, JINGGA, b=True); p.t(73, 36.5, '(Pertemuan 10)', 8, JINGGA)
    kotak(p, 5, 16, 48, 18, '$\\ddot{x}_1 = -200x_1 + 100x_2$\n$\\ddot{x}_2 = 100x_1 - 200x_2$', BIRU, 9); kotak(p, 92, 16, 48, 18, '$\\ddot{\\eta}_1 = -\\omega_1^2\\,\\eta_1$\n$\\ddot{\\eta}_2 = -\\omega_2^2\\,\\eta_2$', HIJAU, 9); p.t(29, 9, 'Tidak Bisa Menyelesaikan\n$x_1$ tanpa $x_2$', 8.5); p.t(116, 9, 'Masalah 1-DoF yang\nSaling Independen', 8.5)
@nomor(228, 147, 106)
def _(p):
    g = satu(p, 'FRF Struktur Utama: Tanpa TMD vs dengan TMD Optimal', '($m = 1$ kg, $k = 100$ N/m, $\\omega_n = 10$ rad/s)', 'Frequency Ratio $r = \\omega/\\omega_n$', '$|X/F|\\cdot k$ (Magnitudo Ternormalisasi)'); r = np.linspace(0.3, 2.25, 2500); mu, f, za = 0.05, 1 / 1.05, sqrt(0.15 / (8 * 1.05 ** 3)); D = 1 - r * r + 0.04j * r; A = f * f + 2j * za * f * r; Y = np.abs(1 / (D - mu * r * r * A / (A - r * r)))
    g.plot(r, np.abs(1 / D), color=MERAH, lw=2, label='Tanpa TMD ($\\zeta = 0{,}02$)'); g.plot(r, Y, color=HIJAU, lw=2, label='dengan TMD ($\\mu = 0{,}05$, Den Hartog Optimal)'); g.set_yscale('log'); g.set_ylim(0.25, 60); g.axvline(1, color=ABU, ls='--', lw=0.9); g.axvline(f, color=HIJAU, ls=':', lw=1); m = r < 0.97; a, b = r[m][Y[m].argmax()], r[~m][Y[~m].argmax()]
    for q in (a, b): g.plot(q, np.interp(q, r, Y), 'o', color=HIJAU, ms=5)
    catat(g, '2 Puncak Baru\n(Hampir Sama Tinggi)', (b, np.interp(b, r, Y)), (1.65, 11), HIJAU); catat(g, 'Anti-Resonance\n$f_{opt} = 0{,}952$', (f, 0.5), (0.6, 0.5), HIJAU); catat(g, 'Resonansi Struktur\nAsli $r = 1$', (1, 32), (0.6, 32), MERAH); leg(g, 2)
@nomor(232, 152, 92)
def _(p):
    judul(p, 'Rentang Target TR Isolator di Berbagai Aplikasi Industri', 'Tiga Orde Magnitudo dari HVAC hingga Lithography'); g = p.grafik(33, 12, 115, 67, 'Target Transmissibility TR (Skala Log, Makin Kecil Makin Ketat)'); I = (('Vehicle\nSuspension', 0.3, '1,5', BIRU), ('HVAC AHU\n(Rooftop)', 0.05, '4', HIJAU), ('Kompresor\nIndustri', 0.1, '7,5', JINGGA), ('Lab AFM/\nPresisi', 0.05, '1,5', UNGU), ('Semiconductor\nLithography (EUV)', 0.001, '0,3', MERAH)); g.barh(range(5), [q[1] for q in I], 0.55, color=[q[3] for q in I], left=0, zorder=3); g.set_xscale('log'); g.set_xlim(3e-4, 12); g.set_yticks(range(5)); g.set_yticklabels([q[0] for q in I]); g.grid(axis='y', visible=False)
    for i, q in enumerate(I): g.text(q[1] * 1.25, i, f'TR = {q[1]:g}, '.replace('.', ',') + f'$f_n$ ≈ {q[2]} Hz', fontsize=8.5, color=NAVY, fontweight='bold', va='center')
@nomor(238, 152, 78)
def _(p):
    g = satu(p, 'Dekomposisi Fourier Series Square Wave', 'Semakin Banyak Harmonik Ganjil, Semakin Tajam Corner (Gibbs Phenomenon)', 'Waktu $t/T$ (Periode Ternormalisasi)', 'Amplitudo $x(t)$', 2); t = np.linspace(-0.02, 1.02, 2500); g.plot([-0.02, 0, 0, 0.5, 0.5, 1, 1, 1.02], [-1, -1, 1, 1, -1, -1, 1, 1], color='#8A93A0', ls='--', lw=1.4, label='Square Wave Ideal')
    for N, w in ((1, BIRU), (2, HIJAU), (4, JINGGA), (25, MERAH)): g.plot(t, persegi(2 * pi * t, N), color=w, lw=1.2, label=f'{N} Harmonik (hingga $n = {2 * N - 1}$)')
    g.set_xlim(-0.02, 1.02); g.set_ylim(-1.4, 1.4); catat(g, 'Overshoot ≈ 9% (Gibbs),\nTak Hilang Walau $n \\to \\infty$', (0.49, 1.17), (0.75, 0.75), MERAH); leg(g, 3, 7.5)
@nomor(241, 131, 125)
def _(p):
    judul(p, 'Bentuk Window Function di Domain Waktu'); a = p.grafik(14, 74, 113, 38, '$n/N$ (Posisi Ternormalisasi dalam Window)', 'Bobot $w[n]$'); u = np.linspace(0, 1, 500); C = {'Rectangular': (1,), 'Hann': (0.5, 0.5), 'Hamming': (0.54, 0.46), 'Flat-Top': (0.21557895, 0.41663158, 0.277263158, 0.083578947, 0.006947368)}
    for (n, c), w in zip(C.items(), (BIRU, HIJAU, JINGGA, MERAH)): a.plot(u, sum((-1) ** k * q * cos(2 * pi * k * u) for k, q in enumerate(c)) + 0 * u, color=w, lw=1.7, label=n)
    leg(a, 4); p.t(p.w / 2, 59, 'Spectral Leakage: Rectangular Bocor Jauh Lebih Lebar daripada Hann', 9, NAVY, b=True); b = p.grafik(14, 11, 113, 39, 'Frekuensi (Hz)', 'Magnitudo (dB)'); N, fs = 256, 1024; n = np.arange(N); x = sin(2 * pi * 40.5 * n / fs); F = np.fft.rfftfreq(16384, 1 / fs)
    for l, w, c in (('Rectangular (Sidelobe ≈ −13 dB)', np.ones(N), BIRU), ('Hann (Sidelobe ≈ −31 dB)', 0.5 - 0.5 * cos(2 * pi * n / N), HIJAU)): M = np.abs(np.fft.rfft(x * w, 16384)); b.plot(F, 20 * np.log10(M / M.max() + 1e-9), color=c, lw=1.3, label=l)
    b.set_xlim(0, 150); b.set_ylim(-80, 5); leg(b, 2)

# ── Optimalisasi dan Otomasi ────────────────────────────────────────────────
@nomor(296, 152, 75)
def _(p):
    O = berdua(p, None, ('Kuantisasi 3-Bit', 'Kuantisasi 8-Bit'), 'Waktu (a.u.)', ('Amplitudo', None), 1, 15); t = np.linspace(0, 1, 1500); x = 0.92 * sin(4 * pi * t) + 0.08 * sin(28 * pi * t)
    for g, n, w in zip(O, (3, 8), (JINGGA, HIJAU)): q = 2 / 2 ** n; g.plot(t, x, color='#A9B4C8', lw=1.6, label='Sinyal Analog'); g.plot(t, np.round(x / q) * q, color=w, lw=1.4, label=f'{n}-Bit ({2 ** n} Level)'); leg(g, 2)
@nomor(297, 152, 86)
def _(p):
    t = np.linspace(0, 2, 1000)
    for y, a, fs, w, l in ((50, 'fs > 2 × fsinyal: Rekonstruksi Benar', 12, HIJAU, 'Sampling fs = 12 Hz (Nyquist OK)'), (11, 'fs < 2 × fsinyal (fs = 4 Hz): Sinyal Tampak sebagai Alias', 4, MERAH, 'Alias Tampak 1 Hz')):
        p.t(p.w / 2, y + 33, a, 9, NAVY, b=True); g = p.grafik(14, y, p.w - 18, 25.5 if y > 20 else 25, 'Waktu (s)' if y < 20 else None, 'Amplitudo'); g.plot(t, sin(6 * pi * t), color='#A9B4C8', lw=1.3, label='Sinyal Asli 3 Hz'); n = np.arange(0, 2.001, 1 / fs)
        if fs == 12: g.plot(n, sin(6 * pi * n), 'o-', color=w, lw=1.3, ms=3.5, label=l); g.set_xticklabels([])
        else: g.plot(t, -sin(2 * pi * t), '--', color=w, lw=1.4, label=l); g.plot(n, sin(6 * pi * n), 'o', color=w, ms=4.5)
        leg(g, 2)
@nomor(310, 152, 84)
def _(p):
    a, b = berdua(p, None, ('Downsampling (fs = 20 Hz, Dekat Nyquist)', 'Upsampling (Interpolasi)'), 'Waktu (s)', ('Amplitudo', None), 1, 15); t = np.linspace(0, 1, 1200); n = np.arange(0, 1, 0.05)
    for g in (a, b): g.plot(t, sin(16 * pi * t), color='#A9B4C8', lw=1.5 if g is a else 3, label='Sinyal Asli 8 Hz')
    a.plot(n, sin(16 * pi * n), 'o-', color=MERAH, lw=1.3, ms=3.5, label='Downsample 20 Hz'); b.plot(t, sin(16 * pi * t), color=HIJAU, lw=1.2, label='Upsample 400 Hz'); leg(a, 2, 7.5); leg(b, 2, 7.5)
@nomor(342, 152, 115)
def _(p):
    g = satu(p, 'Daerah Feasibel dan Iso-Profit Lines: Max $Z = 40x_A + 30x_B$', None, '$x_A$ (Unit Bracket A)', '$x_B$ (Unit Bracket B)', 2); x = np.array([0, 40.]); g.fill([0, 30, 20, 0], [0, 0, 20, 80 / 3], color='#CDE9DB', zorder=0, label='Daerah Feasibel'); g.plot(x, 60 - 2 * x, color=BIRU, lw=1.8, label='$2x_A + x_B = 60$ (CNC)'); g.plot(x, (80 - x) / 3, color=MERAH, lw=1.8, label='$x_A + 3x_B = 80$ (Welding)')
    for z in (600, 900, 1200): g.plot(x, (z - 40 * x) / 30, color=UNGU, lw=1, ls=':', label='Iso-Profit $Z = 600, 900, 1200$' if z == 600 else None)
    g.plot(x, (1400 - 40 * x) / 30, color=UNGU, lw=1.9, label='Iso-Profit $Z = 1400$'); g.plot([0, 30, 0], [0, 0, 80 / 3], 'o', color=NAVY, ms=5); g.plot(20, 20, '*', color=JINGGA, mec=NAVY, ms=13, zorder=6); catat(g, 'Optimal (20, 20)\n$Z = 1400$', (20, 20), (28, 25.5), NAVY, 8.5); g.set_xlim(0, 34); g.set_ylim(0, 30); leg(g, 3, 7.5)
@nomor(345, 152, 71)
def _(p):
    g = satu(p, 'Sensitivity Analysis: $Z^*(b_{CNC})$ Piecewise Linear', None, 'Kapasitas CNC $b_1$ (Jam)', '$Z$ Optimal (Rp Ribu)', 0, 16); g.plot([20, 80 / 3, 120], [600, 800, 2480], color=NAVY, lw=2); g.axvline(60, color=JINGGA, ls='--', lw=1.3); g.plot(60, 1400, 'o', color=JINGGA, ms=6); g.text(58.5, 2250, '$b_{CNC} = 60$\n(Kondisi Awal)', fontsize=8.5, color=JINGGA, fontweight='bold', ha='right', va='center'); catat(g, 'Slope = Shadow Price CNC = 18\n(Rp Ribu/Jam)', (80, 1760), (97, 950), MERAH, 8.5); g.set_ylim(450, 2600)
@nomor(360, 152, 90)
def _(p):
    g = satu(p, 'Partisi Varians ANOVA: $SS_{total} = SS_{between} + SS_{within}$', None, 'Cutting Speed', 'Surface Roughness $R_a$ (μm)', 0); D = ([2.5, 2.4, 2.6, 2.3, 2.2], [1.8, 1.7, 1.9, 1.8, 1.6], [2.0, 2.2, 2.1, 2.3, 1.9]); M = sum(map(sum, D)) / 15
    for i, (d, w) in enumerate(zip(D, (BIRU, JINGGA, HIJAU))): g.boxplot([d], positions=[i], widths=0.4, patch_artist=True, boxprops=dict(fc=LEMBUT[w], ec=w), medianprops=dict(color=w, lw=1.8), whiskerprops=dict(color=w), capprops=dict(color=w), showfliers=False); g.plot([i] * 5, d, 'o', color=w, ms=4.5, zorder=5)
    g.axhline(M, color=MERAH, ls='--', lw=1.3); g.text(3.55, M + 0.035, 'Grand Mean = 2,09', fontsize=8.5, color=MERAH, fontweight='bold', ha='right'); g.set_xlim(-0.95, 3.6); g.set_ylim(1.45, 2.75); g.set_xticks(range(3)); g.set_xticklabels(['80 m/min', '100 m/min', '120 m/min'])
    g.annotate('', (-0.33, 2.2), (-0.33, 2.6), arrowprops=dict(arrowstyle='<|-|>', color=NAVY, lw=1.1)); g.text(-0.92, 1.83, 'Variasi dalam Grup\n($SS_{within}$, Noise)', fontsize=8.5, color=NAVY, fontweight='bold', va='center'); g.annotate('', (0.67, 1.76), (0.67, M), arrowprops=dict(arrowstyle='<|-|>', color=MERAH, lw=1.1)); g.annotate('', (-0.36, 2.35), (-0.55, 1.93), arrowprops=dict(arrowstyle='-', color=NAVY, lw=0.8)); g.text(0.7, 2.5, 'Variasi antar Grup\n($SS_{between}$, Efek Faktor)', fontsize=8.5, color=MERAH, fontweight='bold', va='center'); g.annotate('', (0.67, 1.95), (0.85, 2.41), arrowprops=dict(arrowstyle='-', color=MERAH, lw=0.8))
@nomor(363, 152, 89)
def _(p):
    g = satu(p, 'Interaction Plot: Tekanan × Suhu', '($F_{AB} = 5{,}8$; $p = 0{,}012$; Interaksi Signifikan)', 'Suhu Mold (°C)', 'Defect Rate (%)')
    for n, v, w in ((80, (2.8, 2.3, 2.9), BIRU), (100, (2.0, 1.2, 1.6), JINGGA), (120, (2.2, 1.5, 0.9), MERAH)): g.plot((50, 70, 90), v, 'o-', color=w, lw=1.9, ms=6, label=f'Tekanan Injeksi {n} MPa')
    g.set_xticks((50, 70, 90)); g.set_ylim(0.5, 3.2); leg(g, 3)
def batang(g, v, L, W, t): g.bar(range(len(v)), v, 0.5, color=W, zorder=3); g.set_xticks(range(len(v))); g.set_xticklabels(L); g.set_xlim(-0.6, len(v) - 0.4); g.grid(axis='x', visible=False); [g.text(i, q + max(v) * 0.015, s, ha='center', va='bottom', fontsize=9.5, color=NAVY, fontweight='bold') for i, (q, s) in enumerate(zip(v, t))]
@nomor(364, 152, 102)
def _(p):
    g = satu(p, 'Taguchi Orthogonal Array L9: Efisiensi vs Full Factorial', '(4 Faktor × 3 Level)', None, 'Jumlah Trial Eksperimen', 0, bawah=13); batang(g, (81, 9), ('Full Factorial\n($3^4 = 81$ Trial)', 'Taguchi L9\n(9 Trial)'), ('#9FB3CF', HIJAU), ('81', '9')); g.set_ylim(0, 95); g.annotate('', (1, 17), (1, 81), arrowprops=dict(arrowstyle='-|>', color=MERAH, lw=1.6)); g.plot([0.27, 1.12], [81, 81], color=MERAH, ls=':', lw=1); g.text(0.95, 48, 'Reduksi 88,9%', fontsize=10, color=MERAH, fontweight='bold', ha='right', va='center')
@nomor(372, 152, 101)
def _(p):
    t = np.linspace(0, 1, 1500)
    for y, a, fs, w in ((60, 'Sampling Memenuhi Nyquist (fs > 2 × fsinyal): Rekonstruksi Akurat', 50, HIJAU), (11, 'Sampling Melanggar Nyquist (fs < 2 × fsinyal): Aliasing', 10, MERAH)):
        p.t(p.w / 2, y + 37.4, a, 9, NAVY, b=True); g = p.grafik(14, y, p.w - 18, 30, 'Waktu (s)' if y < 20 else None, 'Amplitudo'); g.plot(t, sin(16 * pi * t), color='#A9B4C8', lw=1.2, label='Sinyal Asli 8 Hz'); n = np.arange(0, 0.999, 1 / fs)
        if fs == 10: g.plot(t, -sin(4 * pi * t), '--', color=w, lw=1.4, label='Alias Teramati 2 Hz')
        else: g.set_xticklabels([])
        g.plot(n, sin(16 * pi * n), 'o', color=w, ms=4.5, label=f'Sampel fs = {fs} Hz'); leg(g, 3)
@nomor(378, 152, 82)
def _(p):
    judul(p, 'Arsitektur Tier Alarm 4-Level: Normal → Warning → Alert → Critical')
    for i, (n, z, a, w, c) in enumerate((('Critical', '> 4,5 mm/s (Zone D)', 'Auto-Shutdown + Page Operator', 74, '#D6418C'), ('Alert', '2,8–4,5 mm/s (Zone C)', 'SMS Supervisor + Work Order', 86, '#D98A10'), ('Warning', '1,4–2,8 mm/s (Zone B)', 'Log + Email', 98, '#1597B5'), ('Normal', '≤ 1,4 mm/s (Zone A)', 'Tidak Ada Aksi', 110, '#23875A'))):
        y = 57 - 18.4 * i; p.a.add_patch(FancyBboxPatch((2, y), w, 14, boxstyle='round,pad=0,rounding_size=1.5', fc=c, ec='none')); p.t(6, y + 7, n, 10, 'white', b=True, ha='left'); p.t(w - 1, y + 7, z, 8.5, 'white', ha='right'); p.t(w + 5, y + 7, a, 8.5, NAVY, ha='left')
@nomor(379, 152, 89)
def _(p):
    from matplotlib.patches import Ellipse
    judul(p, 'Finite State Machine Monitoring: 5 State, Debouncing & Hysteresis'); N = {'Normal': (17, 62, '#23875A'), 'Warning': (70, 62, '#1597B5'), 'Alert': (125, 62, '#D98A10'), 'Critical': (125, 14, '#D6418C'), 'Fault': (52, 14, UNGU)}
    for n, (x, y, c) in N.items(): p.a.add_patch(Ellipse((x, y), 27, 17, fc=c, ec=NAVY, lw=1, zorder=8)); p.t(x, y, n, 9.5, 'white', b=True)
    for a, b, u, v in ((30.6, 56.6, 'rms > 1,4\n(N = 5)', 'rms < $T_{off}$\n(N = 10)'), (83.6, 111.6, 'rms > 2,8 atau\nPersist > 5 min', 'rms < $T_{off}$')): p.panah((a, 65), (b, 65), MERAH); p.t((a + b) / 2, 71, u, 8, MERAH); p.panah((b, 59), (a, 59), HIJAU); p.t((a + b) / 2, 53.4 if '\n' in v else 55, v, 8, HIJAU)
    p.panah((121, 54), (121, 22), MERAH); p.t(118.5, 38, 'rms > 4,5 atau\nPersist > 10 min', 8, MERAH, ha='right'); p.panah((129, 22), (129, 54), HIJAU); p.t(131.5, 38, 'rms < $T_{off}$', 8, HIJAU, ha='left'); p.panah((111.4, 14), (65.6, 14), UNGU); p.t(88.5, 18.5, 'Sensor Timeout > 30 s', 8, UNGU); p.t(33, 36, 'Merah = Eskalasi\nHijau = Pemulihan (Hysteresis)', 8, ABU)
@nomor(380, 152, 91)
def _(p):
    g = satu(p, 'Alarm Flood: Sebelum vs Sesudah Rasionalisasi', None, None, 'Jumlah Alarm per 10 Menit', 0, bawah=13); batang(g, (100, 8), ('Sebelum\nRasionalisasi', 'Sesudah Rasionalisasi\n(ANSI/ISA 18.2)'), (MERAH, HIJAU), ('100 Alarm', '')); g.set_ylim(0, 115); g.axhline(10, color=NAVY, ls='--', lw=1.2); g.text(1, 4, '8 Alarm', fontsize=9.5, color='white', fontweight='bold', ha='center', va='center', zorder=6); g.text(1.58, 13, 'Batas ANSI/ISA 18.2 (≤ 10 Alarm/10 Menit)', fontsize=8.5, color=NAVY, ha='right', va='bottom')
@nomor(396, 152, 73)
def _(p):
    judul(p, 'Random Forest: Bootstrap Aggregating + Random Feature Subset + Voting', pt=9.5); kotak(p, 52, 55, 48, 10, 'Dataset Asli ($N$)', BIRU, 9); kotak(p, 43, 1, 66, 10, 'Majority Voting = Prediksi Final', MERAH, 9)
    for i in range(4): x = 2 + 38 * i; c = x + 17; kotak(p, x, 37, 34, 12, f'Bootstrap\nSample {i + 1}', HIJAU, 8.5); kotak(p, x, 18, 34, 13, f'Tree {i + 1}\n($\\sqrt{{d}}$ Fitur Random)', JINGGA, 8); p.panah((62 + 9.3 * i, 55.6), (c, 48.4), NAVY, 1.1, skala=8); p.panah((c, 37.6), (c, 30.4), NAVY, 1.1, skala=8); p.panah((c, 18.6), (60 + 10.7 * i, 10.4), NAVY, 1.1, skala=8)

# ── Sistem Kendali Cerdas ───────────────────────────────────────────────────
def jumlah(p, x, y, r=3.6): p.a.add_patch(Circle((x, y), r, fc='#FFF4D6', ec=JINGGA, lw=1.3, zorder=8)); p.t(x, y, 'Σ', 10, b=True)
@nomor(587, 150, 56)
def _(p):
    judul(p, 'Struktur Baku Sistem Kontrol Loop Tertutup'); y = 37; jumlah(p, 24, y); kotak(p, 41, 29, 31, 16, 'Controller\n$C(s) = K_p$', BIRU, 9); kotak(p, 87, 29, 36, 16, 'Plant\n$G(s) = K/(\\tau s + 1)$', JINGGA, 9); kotak(p, 64, 4, 32, 12, 'Sensor $H(s)$', HIJAU, 9)
    for a, b, t in ((4, 20.4, '$r(t)$'), (27.6, 41.8, '$e(t)$'), (71.2, 87.8, '$u(t)$'), (122.2, 147, '$y(t)$')): p.panah((a, y), (b, y), NAVY); p.t((a + b) / 2 - (3 if b == 147 else 0), y + 4, t, 9)
    p.garis((138, y), (138, 10), NAVY, 1.4); p.panah((138, 10), (95.2, 10), NAVY); p.garis((64.8, 10), (24, 10), NAVY, 1.4); p.panah((24, 10), (24, 33.4), NAVY); p.t(20, 30, '−', 12, MERAH, b=True)
@nomor(588, 150, 52)
def _(p):
    y = 32
    def baris(x, tutup):
        q = x + 2
        if tutup: p.panah((q, y), (q + 7.4, y), NAVY); p.t(q + 3, y + 4, '$r$', 9); jumlah(p, q + 10.4, y, 3); q += 13.4
        p.panah((q, y), (q + 8, y), NAVY); p.t(q + 3.6, y + 4, '$e$' if tutup else '$r$', 9); kotak(p, q + 7.4, 25, 20, 14, 'Controller', BIRU, 8); p.panah((q + 26.8, y), (q + 35, y), NAVY); p.t(q + 30.7, y + 4, '$u$', 9); kotak(p, q + 34.4, 25, 14, 14, 'Plant', JINGGA, 8.5); e = q + (57 if tutup else 60); p.panah((q + 47.8, y), (e, y), NAVY); p.t(q + 51, y + 4, '$y$', 9)
        if tutup: z = q + 53; u = x + 12.4; p.garis((z, y), (z, 15), NAVY, 1.4); p.garis((z, 15), (u, 15), NAVY, 1.4); p.panah((u, 15), (u, 29), NAVY); p.t(u - 3.4, 26.4, '−', 11, MERAH, b=True)
    baris(2, False); baris(76, True); p.t(34, 48, '(a) Loop Terbuka', 9.5, NAVY, b=True); p.t(112, 48, '(b) Loop Tertutup', 9.5, NAVY, b=True); p.t(34, 7, 'Keluaran Tidak Diukur', 9, MERAH, b=True); p.t(112, 7, 'Keluaran Diukur dan Dikoreksi', 9, HIJAU, b=True)
@nomor(589, 150, 53)
def _(p):
    a, b = berdua(p, None, ('(a) Loop Tertutup', '(b) Skala Penuh'), 'Waktu (s)', ('$y(t)$', None)); t = np.linspace(0, 8, 500); o, c = 8 * (1 - exp(-t / 3)), 8 / 9 * (1 - exp(-3 * t))
    for g in (a, b): g.axhline(1, color='#C98500', ls='--', lw=1.3, label='Setpoint')
    b.plot(t, o, color=MERAH, lw=1.8, label='Loop Terbuka'); [g.plot(t, c, color=UNGU, lw=1.8, label='Loop Tertutup') for g in (a, b)]; a.set_ylim(0, 1.3); a.annotate('', (6.5, 1), (6.5, 0.889), arrowprops=dict(arrowstyle='<|-|>', color=MERAH, lw=1, mutation_scale=6, shrinkA=0, shrinkB=0)); a.text(6.5, 1.06, '$e_{ss} = 1/9$', fontsize=8.5, color=MERAH, ha='center', fontweight='bold'); p.f.legend(*b.get_legend_handles_labels(), loc='center', bbox_to_anchor=(0.5, 1 - 7.6 / p.h), ncol=3, fontsize=8, frameon=False)
@nomor(590, 150, 58)
def _(p):
    judul(p, 'Pengaruh Gain Controller $K_p$'); g = p.grafik(14, 11, 88, 38.5, 'Waktu (s)', 'Keluaran $y(t)$'); t = np.linspace(0, 5, 400); g.axhline(1, color='#C98500', ls='--', lw=1.3)
    for k, w in ((10, MERAH), (4, UNGU), (2, HIJAU), (1, TOSKA), (0.5, '#8A93A0')): L = 2 * k; g.plot(t, L / (1 + L) * (1 - exp(-t * (1 + L) / 3)), color=w, lw=1.8, label=f'$K_p = {k:g}$ ($e_{{ss}} = {1 / (1 + L):.3f}$)'.replace('.', '{,}'))
    g.set_ylim(0, 1.08); g.legend(loc='center left', bbox_to_anchor=(1.02, 0.55), fontsize=8, frameon=False)
@nomor(591, 150, 58)
def _(p):
    judul(p, 'Trade-Off: Error Mengecil, Usaha Kendali Membesar'); g = p.grafik(14, 11, 120, 37, 'Gain Controller $K_p$', None); K = np.linspace(0.18, 20, 600); g.plot(K, 1 / (1 + 2 * K), color=HIJAU, lw=2); g.set_ylim(0, 0.75); g.set_xlim(0, 20.4); g.set_ylabel('$e_{ss}$ (Turun)', fontsize=8.5, color=HIJAU); k = g.twinx(); k.xaxis.set_visible(False); k.plot([0, 20], [0, 20], color='#C98500', ls='--', lw=1.8); k.set_ylim(0, 21); k.set_ylabel('Usaha $u(0)$ (Naik)', fontsize=8.5, color='#C98500'); k.tick_params(labelsize=8, width=0.6, length=2.5); k.spines['top'].set_visible(False)
    g.axhline(0.05, color=MERAH, ls='--', lw=1.2); g.axvline(9.5, color=UNGU, ls=':', lw=1.5); g.plot(9.5, 0.05, 'o', color=MERAH, ms=5); g.text(9.2, 0.62, '$K_p$ min = 9,5', fontsize=8.5, color=UNGU, fontweight='bold', ha='right', va='center'); g.text(20.2, 0.11, 'Target $e_{ss} = 0{,}05$', fontsize=8.5, color=MERAH, fontweight='bold', ha='right', va='center')
@nomor(598, 150, 76)
def _(p):
    g = satu(p, 'Spesifikasi Transien pada Satu Kurva Respons', None, 'Waktu (Detik)', 'Keluaran Ternormalkan', 0); z, w = 0.4, 1.5; d = w * sqrt(1 - z * z); t = np.linspace(0, 10, 2000); y = 1 - exp(-z * w * t) * (cos(d * t) + z / sqrt(1 - z * z) * sin(d * t)); g.axhspan(0.98, 1.02, color='#E3E8F0', zorder=0); g.axhline(1, color=ABU, ls='--', lw=0.9); g.plot(t, y, color=BIRU, lw=2.1); g.set_ylim(0, 1.5); g.set_xlim(-0.2, 10.2); i = y.argmax(); ts = t[np.abs(y - 1) > 0.02][-1]; a, b = t[np.argmax(y > 0.1)], t[np.argmax(y > 0.9)]
    g.plot(t[i], y[i], 'o', color=MERAH, ms=5); catat(g, f'Overshoot $M_p$ = {100 * (y[i] - 1):.1f}%'.replace('.', ','), (t[i], y[i]), (3.7, 1.4), MERAH, 8.5); g.axvline(ts, color=JINGGA, ls='-.', lw=1.2); g.text(ts + 0.15, 0.62, 'Waktu Menetap\n(Pita 2%)', fontsize=8.5, color=JINGGA, fontweight='bold', va='center')
    for q in (a, b): g.plot([q, q], [0, np.interp(q, t, y)], color=HIJAU, ls=':', lw=1)
    g.annotate('', (b, 0.05), (a, 0.05), arrowprops=dict(arrowstyle='<|-|>', color=HIJAU, lw=1.1, shrinkA=0, shrinkB=0, mutation_scale=7)); g.text(b + 0.15, 0.08, 'Waktu Naik (10%–90%)', fontsize=8.5, color=HIJAU, fontweight='bold', va='center')
@nomor(603, 150, 63)
def _(p):
    a, b = berdua(p, None, ('Letak Pole di Bidang $s$', 'Bentuk Respons yang Ditimbulkan'), ('Bagian Nyata', 'Waktu (Detik)'), ('Bagian Khayal', '$y(t)$')); bidang_s(a, -3, 1.2, 3, None); a.text(0.6, 2.5, 'Tak\nStabil', fontsize=8, color=MERAH, ha='center', va='center', fontweight='bold'); t = np.linspace(0, 8, 600)
    for X, Y, w, y, l in (((-2,), (0,), HIJAU, exp(-2 * t), 'Pole Nyata Negatif'), ((-0.5, -0.5), (2, -2), BIRU, exp(-t / 2) * cos(2 * t), 'Kompleks, Redaman Kecil'), ((0.3, 0.3), (1.5, -1.5), MERAH, exp(0.3 * t) * cos(1.5 * t), 'Pole di Kanan')): a.plot(X, Y, 'x', color=w, ms=8, mew=2); b.plot(t, y, color=w, lw=1.7, label=l)
    b.set_ylim(-3, 3); garis0(b); p.f.legend(*b.get_legend_handles_labels(), loc='center', bbox_to_anchor=(0.5, 1 - 7.4 / p.h), ncol=3, fontsize=8, frameon=False)
@nomor(609, 150, 76)
def _(p):
    g = satu(p, 'Zero Mengubah Bentuk Awal Respons', None, 'Waktu (Detik)', '$y(t)$'); t = np.linspace(0, 8, 600)
    for T, w, l in ((0, HIJAU, 'Tanpa Zero'), (0.8, BIRU, 'Zero di Sumbu Negatif'), (-0.8, MERAH, 'Zero di Sumbu Positif (Fase Non-Minimum)')): g.plot(t, 1 - (1 + t) * exp(-t) + T * t * exp(-t), color=w, lw=2, label=l)
    g.axhline(0, color=ABU, lw=0.8); g.axhline(1, color=ABU, ls='--', lw=0.8); g.set_ylim(-0.22, 1.12); y = 1 - (1 + t) * exp(-t) - 0.8 * t * exp(-t); i = y.argmin(); catat(g, 'Mundur Dahulu\nsebelum Maju', (t[i], y[i]), (2.6, 0.12), MERAH, 8.5); leg(g, 3)
@nomor(612, 150, 78)
def _(p):
    g = satu(p, 'Membaca Tiga Parameter Model dari Satu Uji Step', None, 'Waktu (Detik)', 'Keluaran'); t = np.linspace(0, 20, 900); y = np.where(t > 2, 2 * (1 - exp(-(t - 2) / 4)), 0); g.plot(t, y + np.random.default_rng(3).normal(0, 0.045, 900), color='#A9B4C8', lw=0.8, label='Data Pengukuran'); g.plot(t, y, color=BIRU, lw=2, label='Model $K$, $\\tau$, Dead Time'); g.axhline(2, color=HIJAU, ls='--', lw=1.1); g.axhline(1.264, color=MERAH, ls=':', lw=1.1); g.axvline(2, color=JINGGA, ls=':', lw=1.3); g.axvline(6, color=MERAH, ls='-.', lw=1.1); g.set_ylim(-0.25, 2.55)
    g.text(20, 2.3, 'Gain Statik $K = 2$ dari Nilai Akhir', fontsize=8.5, color=HIJAU, fontweight='bold', ha='right', va='center'); g.text(6.3, 0.95, '$\\tau = 4$ s: Jarak dari Akhir Dead Time\nhingga Keluaran Mencapai 63,2%', fontsize=8.5, color=MERAH, fontweight='bold', va='center'); g.text(1.8, 0.7, 'Dead\nTime\n2 s', fontsize=8.5, color=JINGGA, fontweight='bold', ha='right', va='center'); leg(g, 2)
@nomor(624, 150, 70)
def _(p):
    g = satu(p, 'Pencuplikan yang Terlalu Jarang Menciptakan Pola Palsu', None, 'Waktu (Detik)', 'Amplitudo'); t = np.linspace(0, 4, 2000); n = np.arange(0, 4, 1 / 3.4); g.plot(t, sin(6 * pi * t), color='#7C9CC4', lw=1.2, label='Sinyal Sebenarnya (3 Hz)'); g.plot(n, sin(6 * pi * n), 'o-', color=MERAH, lw=1.7, ms=4.5, label='Hasil Pencuplikan 3,4 Hz'); leg(g, 2)
@nomor(627, 150, 77)
def _(p):
    g = satu(p, '$S + T = 1$: Dua Tuntutan yang Tidak Dapat Dipenuhi Bersamaan', None, 'Frekuensi (rad/s)', 'Magnitudo (dB)'); w = np.logspace(-2, 2, 800); s = 1j * w; L = 10 / (s * (0.2 * s + 1)); dB = lambda q: 20 * np.log10(np.abs(q)); g.plot(w, dB(1 / (1 + L)), color=MERAH, lw=2, label='$S$ (Sensitivitas)'); g.plot(w, dB(L / (1 + L)), color=BIRU, lw=2, label='$T$ (Komplementer)'); g.set_xscale('log'); garis0(g); g.set_ylim(-64, 12); g.xaxis.set_major_formatter(FuncFormatter(lambda v, _: f'$10^{{{round(np.log10(v))}}}$'))
    g.text(0.011, -20, '$S$ Kecil: Gangguan Ditekan', fontsize=8.5, color=MERAH, fontweight='bold', va='center'); g.text(20, -45, '$T$ Kecil:\nDerau Sensor Ditolak', fontsize=8.5, color=BIRU, fontweight='bold', va='center', ha='right'); leg(g, 2)
@nomor(629, 150, 89)
def _(p):
    judul(p, 'Margin Gain dan Margin Fase Dibaca dari Satu Pasang Kurva', '$L(s) = 0{,}8\\,/\\,[s(s+1)(0{,}25s+1)]$'); w = np.logspace(-2, 2, 4000); s = 1j * w; L = 0.8 / (s * (s + 1) * (0.25 * s + 1)); M = 20 * np.log10(np.abs(L)); F = np.degrees(np.unwrap(np.angle(L))); c, d = np.interp(0, -M, w), np.interp(180, -F, w); PM, GM = 180 + np.interp(c, w, F), -np.interp(d, w, M); print(f'  629: PM {PM:.1f} GM {GM:.1f} dB wc {c:.2f} w180 {d:.2f}')
    a = p.grafik(17, 48, 129, 28.5, None, 'Magnitudo (dB)'); b = p.grafik(17, 11, 129, 30, 'Frekuensi (rad/s)', 'Fase (Derajat)')
    for g, y, k, q in ((a, M, BIRU, 0), (b, F, HIJAU, -180)): g.plot(w, y, color=k, lw=2); g.set_xscale('log'); g.axhline(q, color=MERAH, ls='--', lw=1); g.axvline(c, color=ABU, ls=':', lw=1.1); g.axvline(d, color=UNGU, ls=':', lw=1.1); g.xaxis.set_major_formatter(FuncFormatter(lambda v, _: f'$10^{{{round(np.log10(v))}}}$'))
    a.set_xticklabels([]); a.plot(c, 0, 'o', color=MERAH, ms=5); a.set_ylim(-100, 55); b.set_ylim(-285, -70); b.set_yticks((-270, -180, -90)); panah = dict(arrowstyle='<|-|>', lw=1.4, mutation_scale=7, shrinkA=0, shrinkB=0); b.annotate('', (c, -180), (c, -180 + PM), arrowprops=dict(color=MERAH, **panah)); b.text(c * 0.85, -157, f'Margin Fase ≈ {PM:.0f}°', fontsize=8.5, color=MERAH, fontweight='bold', ha='right', va='center'); a.annotate('', (d, 0), (d, -GM), arrowprops=dict(color=UNGU, **panah)); a.text(d * 1.25, 22, f'Margin Gain ≈ {GM:.0f} dB', fontsize=8.5, color=UNGU, fontweight='bold', va='center')
@nomor(633, 150, 74)
def _(p):
    g = satu(p, 'Penyetelan Ziegler-Nichols Membaca Dua Angka dari Satu Percobaan', None, 'Waktu (Detik)', 'Keluaran', 0); t = np.linspace(0, 24, 900); g.plot(t, 1 + 0.4 * sin(pi * t / 2), color=MERAH, lw=2); g.axhline(1, color=ABU, ls='--', lw=0.9); g.set_ylim(0.1, 1.78); g.set_xlim(-0.5, 24.5); g.annotate('', (9, 1.47), (5, 1.47), arrowprops=dict(arrowstyle='<|-|>', color=BIRU, lw=1.3, shrinkA=0, shrinkB=0)); g.text(7, 1.6, '$T_u$ = Periode Osilasi', fontsize=8.5, color=BIRU, fontweight='bold', ha='center', va='center'); g.text(12, 0.33, '$K_u$ = Gain saat Osilasi Mulai Bertahan\n$K_p = 0{,}6K_u$,  $T_i = 0{,}5T_u$,  $T_d = 0{,}125T_u$', fontsize=8.5, color=HIJAU, fontweight='bold', ha='center', va='center')
@nomor(637, 150, 53)
def _(p):
    judul(p, 'Grafik Aliran Sinyal: Jalur Maju dan Dua Loop'); y = 25; X = (8, 40, 76, 112, 142)
    for x, t in zip(X, ('$R$', '$x_1$', '$x_2$', '$x_3$', '$Y$')): p.a.add_patch(Circle((x, y), 3, fc='#DCE8F6', ec=BIRU, lw=1.4, zorder=8))
    for x, u, t in zip(X, X[1:], ('$G_1$', '$G_2$', '$G_3$', '$1$')): p.panah((x + 3.2, y), (u - 3.2, y), NAVY); p.t((x + u) / 2, y + (3.6 if t != '$G_3$' else 3.6), t, 9)
    lengkung(p, (75, 28), (41, 28), 0.5, MERAH); lengkung(p, (111, 22), (77, 22), -0.5, HIJAU); p.t(58, 41, 'Loop $L_1 = -G_2H_1$', 9, MERAH, b=True); p.t(94, 9, 'Loop $L_2 = -G_3H_2$', 9, HIJAU, b=True)
    for x, t, k in zip(X, ('$R$', '$x_1$', '$x_2$', '$x_3$', '$Y$'), (-6, -6, -6, 6, -6)): p.t(x, y + k, t, 9)
@nomor(644, 150, 59)
def _(p):
    judul(p, 'Susunan yang Lazim: Cerdas di Atas, Klasik di Jalur Kendali'); y = 25; kotak(p, 43, 39, 46, 13, 'Pengawas Cerdas\n(Fuzzy/Jaringan Saraf)', MERAH, 8.5); kotak(p, 52, 18, 28, 14, 'PID', HIJAU, 10); kotak(p, 96, 18, 30, 14, 'Plant', JINGGA, 10); jumlah(p, 36, y); p.panah((66, 39.6), (66, 31.2), MERAH); p.t(68.5, 35.4, 'Menyetel Parameter', 8.5, MERAH, ha='left')
    for a, b, t in ((8, 32.4, '$r$'), (39.6, 52.8, '$e$'), (79.2, 96.8, '$u$'), (125.2, 147, '$y$')): p.panah((a, y), (b, y), NAVY); p.t((a + b) / 2 - (3.5 if b == 147 else 0), y + 3.8, t, 9)
    p.garis((139, y), (139, 8), NAVY, 1.4); p.garis((139, 8), (36, 8), NAVY, 1.4); p.panah((36, 8), (36, 21.4), NAVY); p.t(32, 18.4, '−', 12, MERAH, b=True); p.t(88, 4.6, 'Umpan Balik', 8.5)
@nomor(657, 150, 56)
def _(p):
    judul(p, 'Satu Putaran Algoritma Genetik'); a = 26.4
    for i, (t, c) in enumerate((('Populasi Awal\nAcak', BIRU), ('Kebugaran\nTiap Individu', JINGGA), ('Seleksi yang\nLebih Bugar', UNGU), ('Crossover:\nGabung Sifat', HIJAU), ('Mutasi:\nUbah Sedikit', MERAH))):
        x = 0.5 + i * (a + 4.2); kotak(p, x, 31, a, 15, t, c, 7.5)
        if i < 4: p.panah((x + a - 0.8, 38.5), (x + a + 5, 38.5), NAVY, 1.4, skala=8)
    u, v = 0.5 + a + 4.2 + a / 2, 0.5 + 4 * (a + 4.2) + a / 2; p.garis((v, 31.8), (v, 22), NAVY, 1.4); p.garis((v, 22), (u, 22), NAVY, 1.4); p.panah((u, 22), (u, 31.6), NAVY); p.t((u + v) / 2, 25, 'Generasi Berikutnya', 8.5, NAVY); kotak(p, 36, 3, 78, 12, 'Elitisme: Salin yang Terbaik Apa Adanya', MERAH, 8.5)


if __name__ == '__main__': S.utama(G)
