# Gambar acuan simbolik lima tugas Modul 14 Pemodelan CAD (Optimasi Desain untuk Efisiensi
# dan Lingkungan). Simbol (V₀, r, h, F, L, b, h_req, δ_izin, d_s, d_o, d_i, k, σ_izin, t_req,
# f, ρ) mengikuti teks tugas backend; angka varian tiap NIM tidak muncul di sini.
# Dipakai tugas_gambar.tugas_gambar(14).
import pathlib
import sys

SCR = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(SCR))
from foto import Foto, pelat  # noqa: E402
from pustaka import Kode  # noqa: E402  (teks SVG berupa kode yang diketik)
from tugas_gambar import AM, AX, GR, RD, VI, _panah, catatan, ext, gambar_tugas, t  # noqa: E402


def _ukur(a, b, label, dx=0, dy=0, warna=AM):
    """Garis dimensi miring dari titik a ke b (SVG) dengan dua anak panah; label digeser (dx, dy) dari tengahnya."""
    m = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
    return _panah(*m, *a, warna) + _panah(*m, *b, warna) + (t(m[0] + dx, m[1] + dy, label, 11, warna, "middle", "600") if label else "")


def _turun(a, b, n, label):
    """Dimensi sejajar rusuk a–b, digeser n ke bawah, dengan garis bantu tegak."""
    return ext(a[0], a[1] + 3, a[0], a[1] + n + 5) + ext(b[0], b[1] + 3, b[0], b[1] + n + 5) + _ukur((a[0], a[1] + n), (b[0], b[1] + n), label, 0, 16)


def _tegak(a, b, d, label, dx=0, dy=0):
    """Dimensi tegak pada rusuk a (bawah) – b (atas), digeser d ke kanan."""
    x = a[0] + d
    return ext(a[0] + 2, a[1], x + 5, a[1]) + ext(b[0] + 2, b[1], x + 5, b[1]) + _ukur((x, a[1]), (x, b[1]), "") + t(x + 6 + dx, (a[1] + b[1]) / 2 + 4 + dy, label, 11, AM, "start", "600")


def _beban(f, x, y, z, n=30):
    a = f.p(x, y, z)
    return _panah(a[0], a[1] - n, a[0], a[1] - 1, AM, 1.8) + t(a[0] + 7, a[1] - n + 7, "F", 11, AM, "start", "700")


def gambar():
    out = []
    # T1 — kaleng silinder tertutup dengan luas permukaan minimum
    r, h = 43.01, 86.03                                             # proporsi optimum pada foto; angka tidak ditulis
    cx, k = 140, 0.9684                                             # k: arah kanan pandangan foto pada bidang XY
    f = Foto(14, "tugas-1").di(cx, 176, 1.2)
    a, b, c = f.p(0, 0, h), f.p(r * k, r * k / 4, h), f.p(r * k, r * k / 4, 0)
    body = f.svg() + f'<circle cx="{a[0]:.1f}" cy="{a[1]:.1f}" r="2.5" fill="#0a101f"/>' + _panah(*a, *b, "#0a101f", 1.4)
    body += pelat((a[0] + b[0]) / 2, a[1] - 5, "r", AM, 11) + _tegak(c, b, 22, "h = 2r")
    body += t(cx, 44, "volume V₀ ditetapkan (mm³)", 9.5, GR, "middle")
    body += t(cx, 216, "luas A = 2πr² + 2πrh = 6πr²", 9.5, AX, "middle")
    body += catatan(["Spreadsheet alias:", Kode("  V0 (mm³, angka polos)"), Kode("  r = (V0/(2*pi))^(1/3)"), Kode("  tinggi = 2*r  (hasil optimasi)"), "Sketch XY: Circle pusat (0,0),", "  Radius = Spreadsheet.r", "Pad Length = Spreadsheet.tinggi", "baca: Shape.Area (mm²)"], 330, 40)
    out.append(gambar_tugas(body, "Tugas 1 — kaleng silinder tertutup bervolume tetap dengan luas permukaan minimum", h=240))
    # T2 — kantilever aluminium: tinggi minimum dari kendala defleksi
    L, b, h, z = 700, 100, 90, 60
    f = Foto(14, "tugas-2").di(60, 108, 0.34, (0, 0, z))
    body = f.svg() + t(170, 44, "penampang b × h<sub>req</sub> (Sketch YZ)", 9.5, AX, "middle")
    lengkung = " ".join("{:.1f},{:.1f}".format(*f.p(L * u / 20, -b / 2, z - 60 * (u / 20) ** 2 * (3 - u / 20) / 2)) for u in range(21))
    body += f'<polyline points="{lengkung}" fill="none" stroke="{VI}" stroke-width="1.6" stroke-dasharray="5 3"/>'
    body += _turun(f.p(0, -b / 2, z), f.p(L, -b / 2, z), 34, "L") + _tegak(f.p(L, b / 2, z), f.p(L, b / 2, z + h), 12, "h<sub>req</sub>")
    body += _ukur(f.p(L + 34, -b / 2, z), f.p(L + 34, b / 2, z), "b", 8, 12) + _beban(f, L - 8, 0, z + h)
    body += t(170, 222, "defleksi ujung δ ≤ δ<sub>izin</sub> (kendala)", 9.5, VI, "middle")
    body += catatan(["Spreadsheet alias gaya, L, b, E,", Kode("  d_izin (aluminium E = 70000)"), Kode("sel h_req ="), Kode("  (4*gaya*L^3/(E*b*d_izin))^(1/3)"), "Sketch YZ b × h<sub>req</sub>, kedua", "  dimensi berekspresi → Pad L", "baca: nilai sel h<sub>req</sub> (mm)"], 330, 40)
    out.append(gambar_tugas(body, "Tugas 2 — kantilever aluminium: tinggi minimum dari kendala defleksi", h=240))
    # T3 — tabung pengganti poros pejal dengan momen inersia sama
    ds, do, k, L = 50, 54.988, 0.9806, 100                          # proporsi foto; angka tidak ditulis
    f = Foto(14, "tugas-3").di(84, 150, 1.15)
    xt = ds / 2 + 40 + do / 2
    body = f.svg()
    for x, d, y, teks, warna in [(0, ds, 34, "⌀d<sub>s</sub> (pejal)", AX), (xt, do, 44, "⌀d<sub>o</sub> (luar)", GR)]:
        a, b = f.p(x - d / 2 * k, -d / 2 * k / 5, L), f.p(x + d / 2 * k, d / 2 * k / 5, L)
        body += ext(a[0], a[1], a[0], y - 4, warna) + ext(b[0], b[1], b[0], y - 4, warna) + _ukur((a[0], y), (b[0], y), "", 0, 0, warna)
        body += t((a[0] + b[0]) / 2, y - 7, teks, 10, warna, "middle", "600")
    a, b = f.p(ds / 2 * k, ds / 2 * k / 5, L / 2), f.p(xt - do / 2 * k, -do / 2 * k / 5, L / 2)
    ym = (a[1] + b[1]) / 2
    body += _panah(a[0] + 5, ym, b[0] - 5, ym, GR, 1.6) + t((a[0] + b[0]) / 2, ym - 9, "I sama", 9.5, GR, "middle", "600")
    a = f.p(xt, 0, L)
    body += pelat(a[0], a[1] + 4, "⌀d<sub>i</sub>", GR, 10)
    body += t(136, 216, "k = d<sub>i</sub>/d<sub>o</sub> diberikan di soal", 9.5, AM, "middle")
    body += catatan([Kode("Spreadsheet alias d_s, k"), Kode("sel d_o = d_s/(1 - k^4)^(1/4)"), Kode("sel d_i = k*d_o"), "Sketch XY: dua lingkaran", "  sepusat ⌀d<sub>o</sub> dan ⌀d<sub>i</sub>", "  (berekspresi) → Pad 100", "bandingkan Shape.Volume", "baca: nilai sel d<sub>o</sub> (mm)"], 330, 40)
    out.append(gambar_tugas(body, "Tugas 3 — tabung berongga pengganti poros pejal dengan momen inersia sama", h=240))
    # T4 — pelat kantilever dengan dua kendala sekaligus
    L, b, tb, z = 500, 60, 44, 60
    f = Foto(14, "tugas-4").di(62, 146, 0.42, (0, 0, z))
    body = f.svg() + t(170, 34, "σ<sub>maks</sub> = 6·F·L/(b·t²) ≤ σ<sub>izin</sub>", 10, RD, "middle", "600")
    body += t(170, 56, "δ = 4·F·L³/(E·b·t³) ≤ δ<sub>izin</sub>", 10, VI, "middle", "600")
    body += t(170, 78, "t<sub>req</sub> = maks(t<sub>σ</sub>, t<sub>δ</sub>)", 10, AM, "middle", "700")
    body += _turun(f.p(0, -b / 2, z), f.p(L, -b / 2, z), 34, "L") + _tegak(f.p(L, b / 2, z), f.p(L, b / 2, z + tb), 12, "t<sub>req</sub>")
    body += _ukur(f.p(L + 28, -b / 2, z), f.p(L + 28, b / 2, z), "b", 8, 12) + _beban(f, L - 6, 0, z + tb)
    body += catatan(["Spreadsheet alias gaya, L, b, E,", Kode("  s_izin, d_izin (baja)"), Kode("t_sigma = (6*gaya*L/"), Kode("  (b*s_izin))^(1/2)"), Kode("t_delta ="), Kode("  (4*gaya*L^3/(E*b*d_izin))^(1/3)"), Kode("t_req = max(t_sigma; t_delta)"), "Sketch YZ b × t<sub>req</sub> → Pad L", "baca: nilai sel t<sub>req</sub> (mm)"], 330, 40)
    out.append(gambar_tugas(body, "Tugas 4 — pelat kantilever dengan kendala tegangan dan defleksi sekaligus", h=240))
    # T5 — pilihan material berjejak karbon terkecil pada kekakuan sama
    L, b, hs, ha, z, ya = 700, 100, 55.85, 80.55, 50, -210          # proporsi foto; angka tidak ditulis
    f = Foto(14, "tugas-5").di(98, 86, 0.3, (0, 0, z))
    body = f.svg() + _beban(f, L - 8, 0, z + hs, 26) + _beban(f, L - 8, ya, z + ha, 26)
    body += _tegak(f.p(L, b / 2, z), f.p(L, b / 2, z + hs), 10, "h<sub>St</sub>") + _tegak(f.p(L, ya + b / 2, z), f.p(L, ya + b / 2, z + ha), 10, "h<sub>Al</sub>", 0, 14)
    body += _turun(f.p(0, ya - b / 2, z), f.p(L, ya - b / 2, z), 22, "L")
    body += t(160, 216, "kekakuan sama: E<sub>st</sub>·I<sub>st</sub> = E<sub>Al</sub>·I<sub>Al</sub>", 9.5, GR, "middle")
    body += t(160, 234, "jejak CO₂ = f × ρ × b·L·h", 9.5, AM, "middle", "600")
    body += catatan(["Spreadsheet alias gaya, L, b,", Kode("  d_izin; tiap material:"), Kode("  tinggi ="), Kode("  (4*gaya*L^3/(E*b*d_izin))^(1/3)"), Kode("  massa = rho*b*L*tinggi  (kg)"), Kode("  CO2 = f*massa"), "modelkan balok ALUMINIUM", "  b × h<sub>Al</sub> → Pad L", "baca: jejak CO₂ Al (kg)"], 330, 40)
    out.append(gambar_tugas(body, "Tugas 5 — pilihan material berjejak karbon terkecil pada kekakuan lentur sama", h=246))
    return out


if __name__ == "__main__":
    for i, s_ in enumerate(gambar(), 1):
        print(14, i, len(s_))
