# Gambar acuan simbolik lima tugas rakitan Modul 11 Pemodelan CAD (Perakitan Komponen dan
# Analisis Sistem). Simbol (a, b, t, d, D, r, l, θ, C, …) mengikuti teks tugas backend;
# angka varian tiap NIM dimuat server. Dipakai bangun.py lewat tugas_gambar.tugas_gambar(11).
import math
import pathlib
import sys

SCR = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(SCR))
from pustaka import BG  # noqa: E402
from tugas_gambar import gambar_tugas, catatan, AM, AX, TX, t  # noqa: E402
from foto import Foto  # noqa: E402


def _garis(p1, p2, warna, w=1.2, dash=""):
    d = f' stroke-dasharray="{dash}"' if dash else ""
    return f'<line x1="{p1[0]:.1f}" y1="{p1[1]:.1f}" x2="{p2[0]:.1f}" y2="{p2[1]:.1f}" stroke="{warna}" stroke-width="{w}"{d}/>'


def _ling(p, r, fill, stroke, w=1.4, dash=""):
    d = f' stroke-dasharray="{dash}"' if dash else ""
    return f'<circle cx="{p[0]:.1f}" cy="{p[1]:.1f}" r="{r:.1f}" fill="{fill}" stroke="{stroke}" stroke-width="{w}"{d}/>'


def _mata(p1, p2, warna, p=6, l=2.7):
    """Mata panah di p2 searah p1 → p2."""
    a = math.atan2(p2[1] - p1[1], p2[0] - p1[0])
    bx, by = p2[0] - p * math.cos(a), p2[1] - p * math.sin(a)
    return f'<polygon points="{p2[0]:.1f},{p2[1]:.1f} {bx + l * math.sin(a):.1f},{by - l * math.cos(a):.1f} {bx - l * math.sin(a):.1f},{by + l * math.cos(a):.1f}" fill="{warna}"/>'


def _ukur(p1, p2, warna=AM, w=1.3):
    return _garis(p1, p2, warna, w) + _mata(p2, p1, warna) + _mata(p1, p2, warna)


def _label(x, y, s, warna=TX, uk=11, lebar=None):
    """Huruf di atas pelat gelap supaya terbaca di atas foto; (x, y) = tengah garis dasar huruf."""
    w = lebar or 15
    return f'<rect class="pelat" x="{x - w / 2:.1f}" y="{y - uk:.1f}" width="{w}" height="{uk + 4.5:.1f}" rx="3.5" fill="{BG}"/>' + t(x, y, s, uk, warna, "middle", "700")


def _dimensi(f, a, b, geser, warna=AM):
    """Garis ukur model a–b yang digeser sejauh vektor `geser` (mm), lengkap dengan garis bantunya; mengembalikan (svg, titik tengah)."""
    a2, b2 = [f.p(*(q[k] + geser[k] for k in range(3))) for q in (a, b)]
    lebih = [1.18 * v for v in geser]
    out = "".join(_garis(f.p(*(q[k] + 0.12 * geser[k] for k in range(3))), f.p(*(q[k] + lebih[k] for k in range(3))), AX, 0.8) for q in (a, b))
    return out + _ukur(a2, b2, warna), ((a2[0] + b2[0]) / 2, (a2[1] + b2[1]) / 2)


def gambar():
    out = []
    foto = lambda nama: Foto(11, nama)  # noqa: E731
    # T1 — pelat + pin (Fixed joint); ukuran foto: pelat 120 × 70 × 15, pin ⌀14 × 46
    a, b, tt, dp, Lp = 120, 70, 15, 14, 46
    f = foto("pelat-pin").pas(10, 10, 300, 218)
    body = f.svg()
    for p1, p2, g, lab, dx, dy in [((0, 0, 0), (a, 0, 0), (0, -13, 0), "a", -9, 9), ((a, 0, 0), (a, b, 0), (13, 0, 0), "b", 9, 9), ((a, b, 0), (a, b, tt), (9, 9, 0), "t", 11, 4)]:
        g_, m = _dimensi(f, p1, p2, g)
        body += g_ + _label(m[0] + dx, m[1] + dy, lab, AM)
    g_, m = _dimensi(f, (a / 2, b / 2, tt), (a / 2, b / 2, tt + Lp), (13, 13, 0))
    body += g_ + _label(m[0] + 16, m[1] + 4, "L<sub>pin</sub>", AM, 11, 26)
    p1, p2 = f.p(a / 2 - dp / 2 * 0.707, b / 2 - dp / 2 * 0.707, tt + Lp + 6), f.p(a / 2 + dp / 2 * 0.707, b / 2 + dp / 2 * 0.707, tt + Lp + 6)
    body += _ukur(p1, p2) + _label((p1[0] + p2[0]) / 2, p1[1] - 9, "⌀d<sub>pin</sub>", AM, 11, 34)
    p = f.p(a / 2, b / 2, tt)
    body += _garis((p[0] - 7, p[1]), (72, 62), TX, 1) + _ling((p[0] - 7, p[1]), 2.2, TX, BG, 1) + _label(66, 44, "Fixed joint", TX, 10.5, 66) + _label(66, 59, "pusat muka atas", AX, 10, 84)
    body += catatan(["Body pelat a × b × t (Pad)", "Body pin ⌀d<sub>pin</sub> × L<sub>pin</sub> (Pad)", "Assembly: pelat grounded,", "  Insert Link, Fixed joint pin", "  di pusat muka atas pelat", "baca: V<sub>pelat</sub> + V<sub>pin</sub> (mm³)"], 330, 40)
    out.append(gambar_tugas(body, "Tugas 1 — rakitan pelat dan pin dengan Fixed joint", h=240))
    # T2 — poros di lubang (Cylindrical joint), tampak muka; celah pada foto jauh lebih besar dari aslinya
    f = foto("bus-longgar").di(142, 112, 4.3, (0, 0, 22))
    c0 = f.p(0, 0, 22)
    R, rr = 12.5 * f.s, (12.5 - 1.8) * f.s
    body = f.svg()
    ur = lambda sudut, r: (c0[0] + r * math.cos(sudut), c0[1] - r * math.sin(sudut))  # noqa: E731
    for sudut, r, lab, warna, geser in ((math.pi, R, "⌀D", TX, -12), (math.pi, rr, "⌀d", AM, 17)):
        yy = c0[1] + geser
        dx = math.sqrt(r * r - geser * geser)
        body += _garis((c0[0] - dx, yy), (c0[0] + dx, yy), BG, 3.6) + _ukur((c0[0] - dx, yy), (c0[0] + dx, yy), warna, 1.5) + _label(c0[0], yy + 4, lab, warna, 11, 24)
    sud = 0.62
    for r1, r2 in ((rr - 15, rr), (R + 15, R)):
        body += _garis(ur(sud, r1), ur(sud, r2), BG, 3.6) + _garis(ur(sud, r1), ur(sud, r2), AM, 1.6) + _mata(ur(sud, r1), ur(sud, r2), AM)
    body += _label(ur(sud, R + 22)[0], ur(sud, R + 22)[1] + 3, "c", AM)
    body += _ling(c0, 2.6, TX, BG, 1.2) + _garis(c0, (250, 176), BG, 2.6) + _garis(c0, (250, 176), TX, 1.1) + _label(272, 188, "sumbu bersama", TX, 10, 84)
    body += t(142, 218, "⌀D lubang bus, ⌀d poros · bus 40 × 40 × 30, grounded", 10, AX, "middle")
    body += catatan(["Body bus: balok berlubang ⌀D", "  (Pad + Pocket Through all)", "Body poros pejal ⌀d × 60", "Assembly: bus grounded,", "  Cylindrical joint sesumbu", "baca: c = (D − d)/2, 4 desimal"], 330, 40)
    out.append(gambar_tugas(body, "Tugas 2 — poros di dalam lubang dengan Cylindrical joint (kelonggaran radial)", h=240))
    # T3 — pelat + boss, pusat massa gabungan (tampak depan XZ)
    a, tt, dB, hB, zbar = 120, 15, 30, 40, 12.54
    f = foto("pelat-boss").di(40, 178, 1.72)
    X = lambda x, z: f.p(x, 0, z)  # noqa: E731
    body = f.svg()
    g1, g2, g = X(a / 2, tt / 2), X(a / 2, tt + hB / 2), X(a / 2, zbar)
    body += _garis(g1, g2, BG, 1.2, "3 2") + _ling(g1, 3.8, TX, BG, 1.4) + _ling(g2, 3.8, TX, BG, 1.4) + _ling(g, 5.6, AM, BG, 1.8)
    body += _label(g1[0] - 38, g1[1] + 6, "G₁ (t/2)", TX, 10, 48) + _garis((g1[0] - 14, g1[1] + 2), (g1[0] - 4, g1[1]), TX, 0.9)
    body += _garis((g2[0] + 4, g2[1]), (g2[0] + 34, g2[1] - 14), TX, 1) + _label(g2[0] + 74, g2[1] - 13, "G₂ (t + h<sub>B</sub>/2)", TX, 10, 78)
    body += _label(g[0] + 24, g[1] - 5, "G (z̄)", AM, 10, 32)
    y_, kn = X(0, tt + hB)[1], X(a, 0)
    body += _garis((X(a / 2 - dB / 2, 0)[0], y_ - 3), (X(a / 2 - dB / 2, 0)[0], y_ - 14), AX, 0.8) + _garis((X(a / 2 + dB / 2, 0)[0], y_ - 3), (X(a / 2 + dB / 2, 0)[0], y_ - 14), AX, 0.8)
    body += _ukur((X(a / 2 - dB / 2, 0)[0], y_ - 10), (X(a / 2 + dB / 2, 0)[0], y_ - 10)) + t(X(a / 2, 0)[0], y_ - 19, "⌀d<sub>B</sub>", 11, AM, "middle", "700")
    kr = X(0, 0)[0]
    body += _garis((kr - 3, X(0, tt)[1]), (kr - 18, X(0, tt)[1]), AX, 0.8) + _garis((X(a / 2 - dB / 2, 0)[0] - 3, y_), (kr - 18, y_), AX, 0.8, "3 2") + _garis((kr - 3, kn[1]), (kr - 18, kn[1]), AX, 0.8)
    body += _ukur((kr - 13, y_), (kr - 13, X(0, tt)[1])) + t(kr - 19, (y_ + X(0, tt)[1]) / 2 + 4, "h<sub>B</sub>", 11, AM, "end", "700")
    body += _ukur((kr - 13, X(0, tt)[1]), (kr - 13, kn[1])) + t(kr - 19, (kn[1] + X(0, tt)[1]) / 2 + 4, "t", 11, AM, "end", "700")
    body += _garis((g[0] + 7, g[1]), (kn[0] + 30, g[1]), AM, 0.9, "3 2") + _garis((kn[0] + 3, kn[1]), (kn[0] + 30, kn[1]), AX, 0.8)
    body += _ukur((kn[0] + 24, kn[1]), (kn[0] + 24, g[1]), AM) + t(kn[0] + 34, (kn[1] + g[1]) / 2 + 4, "z̄", 11, AM, "start", "700")
    body += _garis((kr, kn[1] + 3), (kr, kn[1] + 24), AX, 0.8) + _garis((kn[0], kn[1] + 3), (kn[0], kn[1] + 24), AX, 0.8) + _ukur((kr, kn[1] + 19), (kn[0], kn[1] + 19)) + _label((kr + kn[0]) / 2, kn[1] + 23, "a", AM)
    body += catatan(["Body pelat a × b × t (z = 0…t)", "Body boss ⌀d<sub>B</sub> × h<sub>B</sub>", "Fixed joint: boss sesumbu di", "  pusat pelat, alas di z = t", "bahan sama (ρ seragam)", "baca: CenterOfMass.z gabungan"], 330, 40)
    out.append(gambar_tugas(body, "Tugas 3 — pusat massa gabungan rakitan pelat dan boss", h=240))
    # T4 — engkol-peluncur, tampak atas (foto: r = 25, l = 90, θ = 60°)
    r, l, th = 25, 90, math.radians(60)
    xB = r * math.cos(th) + math.sqrt(l * l - (r * math.sin(th)) ** 2)
    f = foto("engkol-atas").pas(8, 30, 312, 150)
    O, A, B = f.p(0, 0), f.p(r * math.cos(th), r * math.sin(th)), f.p(xB, 0)
    body = f.svg() + _ling(O, r * f.s, "none", AM, 1.1, "4 3") + _garis(f.p(-9, 0), f.p(188, 0), TX, 0.9, "8 3")
    body += _garis(O, A, BG, 4.2) + _garis(A, B, BG, 4.2) + _garis(O, A, AM, 2) + _garis(A, B, TX, 2)
    rho = 0.62 * r * f.s
    body += f'<path d="M {O[0] + rho:.1f} {O[1]:.1f} A {rho:.1f} {rho:.1f} 0 0 0 {O[0] + rho * math.cos(th):.1f} {O[1] - rho * math.sin(th):.1f}" fill="none" stroke="{TX}" stroke-width="1.3"/>'
    for p in (O, A, B):
        body += _ling(p, 3, BG, TX, 1.5)
    body += _label(O[0] - 12, O[1] + 4, "O") + _label(A[0] - 12, A[1] - 4, "A") + _label(B[0] + 15, B[1] - 10, "B")
    body += _label((O[0] + A[0]) / 2 - 11, (O[1] + A[1]) / 2 - 1, "r", AM) + _label((A[0] + B[0]) / 2 + 4, (A[1] + B[1]) / 2 - 8, "l") + _label(O[0] + rho + 9, O[1] - 8, "θ")
    yd = f.p(0, -30)[1] + 14
    body += _garis((O[0], O[1] + 4), (O[0], yd + 5), AX, 0.8) + _garis((B[0], B[1] + 4), (B[0], yd + 5), AX, 0.8) + _ukur((O[0], yd), (B[0], yd)) + _label((O[0] + B[0]) / 2, yd + 4, "x", AM)
    body += t(164, 20, "tampak atas · dasar grounded, rel searah X", 10.5, AX, "middle") + t(164, 200, "engkol kuning = r, batang = l, peluncur = Slider di B", 10.5, AX, "middle")
    body += catatan(["Dasar (grounded): sumbu engkol", "  di titik asal O, rel searah X", "Revolute di O, A, B; Slider B", "Kunci θ engkol (batas sudut)", "baca: x = jarak O → pin B", "  sepanjang X (3 desimal)"], 330, 40)
    out.append(gambar_tugas(body, "Tugas 4 — mekanisme engkol-peluncur: posisi peluncur x pada sudut θ", h=236))
    # T5 — sabuk dua puli (foto: D₁ = 75, D₂ = 150, C = 250)
    f = foto("sabuk").pas(8, 34, 312, 160)
    o1, o2 = f.p(0, 0), f.p(250, 0)
    yd = f.p(0, -75)[1] + 7
    body = f.svg() + _garis(o1, (o1[0], yd + 5), AX, 0.9) + _garis(o2, (o2[0], yd + 5), AX, 0.9) + _ukur((o1[0], yd), (o2[0], yd)) + _label((o1[0] + o2[0]) / 2, yd + 4, "C", AM)
    for (ox, oy), rr, lab in ((o1, 37.5 * f.s, "⌀D₁"), (o2, 75 * f.s, "⌀D₂")):
        q = (rr * math.cos(0.62), rr * math.sin(0.62))
        body += _garis((ox - q[0], oy + q[1]), (ox + q[0], oy - q[1]), BG, 3.6) + _ukur((ox - q[0], oy + q[1]), (ox + q[0], oy - q[1]), TX, 1.4)
        body += _label(ox, oy - rr - 8, lab, TX, 11, 28)
    body += _label(o1[0] - 14, o1[1] + 4, "O", TX, 10)
    body += t(164, 22, "L = Σ busur + garis singgung · sabuk: Sketch XY", 10.5, AX, "middle") + t(164, 214, "puli ⌀D₁ grounded di O, puli ⌀D₂ sejauh C searah X", 10.5, AX, "middle")
    body += catatan(["Puli ⌀D₁ grounded, sumbu di O", "Puli ⌀D₂: Distance/Placement,", "  jarak sumbu C searah X", "Sketch sabuk (XY): 2 busur +", "  2 garis singgung luar", "baca: Shape.Length sabuk"], 330, 40)
    out.append(gambar_tugas(body, "Tugas 5 — transmisi sabuk dua puli: panjang sabuk L", h=236))
    return out


if __name__ == "__main__":
    for i, s in enumerate(gambar(), 1):
        print(11, i, len(s))
