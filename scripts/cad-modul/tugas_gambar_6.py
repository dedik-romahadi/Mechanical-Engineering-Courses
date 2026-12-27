# Gambar acuan simbolik tugas T1–T5 Modul 6 Pemodelan CAD (Sudut Pandang, Proyeksi, dan
# Manajemen Tampilan 3D). Simbol (a, b, c, H, hₙ, θ, d, h₁, h₂) mengikuti teks tugas backend;
# angka varian dimuat per NIM. Dipakai tugas_gambar.tugas_gambar(6) → gambar().
import math
import pathlib
import sys

SCR = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(SCR))
from tugas_gambar import (AM, AX, CY, GR, PK, TX, VI, _panah, catatan, dim_h, dim_v, ext, gambar_tugas, iso,  # noqa: E402,F401
                          poli, sumbu3d, t)
from foto import Foto, pelat  # noqa: E402


def _garis(x1, y1, x2, y2, warna, w=1, dash=""):
    d = f' stroke-dasharray="{dash}"' if dash else ""
    return f'<line x1="{x1:.1f}" y1="{y1:.1f}" x2="{x2:.1f}" y2="{y2:.1f}" stroke="{warna}" stroke-width="{w}"{d}/>'


def gambar():
    out = []

    def tepi_kiri(cx, cy, s, b, h, nb, nh):
        """Label b (rusuk alas kiri) dan tinggi (rusuk tegak kiri belakang), keduanya di luar benda."""
        p, q = iso(0, b / 2, 0, cx, cy, s), iso(0, b, h / 2, cx, cy, s)
        return t(p[0] - 8, p[1] + 14, nb, 11, AM, "end", "600") + (t(q[0] - 9, q[1] + 4, nh, 11, AM, "end", "600") if nh else "")

    # ── T1: balok bertakik → Projection Group Front/Top/Right 1:2; luas muka depan ──
    cx, cy, s = 122, 184, 1.12
    a, b, H, hn = 120, 60, 80, 24
    body = Foto(6, "tugas-1").di(cx, cy, s).svg() + sumbu3d(34, 214, 1.0, 22)
    p = iso(a / 2, 0, 0, cx, cy, s)
    body += t(p[0] + 6, p[1] + 16, "a", 11, AM, "middle", "600") + tepi_kiri(cx, cy, s, b, H, "b", "H")
    p0, p1, p2 = iso(a, 0, H, cx, cy, s), iso(a, 0, H - hn, cx, cy, s), iso(a / 2, 0, H, cx, cy, s)
    body += _garis(p2[0], p2[1], p0[0], p0[1], PK, 1, "4 3") + _garis(p0[0], p0[1], p1[0], p1[1], PK, 1, "4 3")
    body += t(p0[0] + 7, (p0[1] + p1[1]) / 2 + 4, "hₙ", 11, PK, "start", "600")
    body += t((p2[0] + p0[0]) / 2 + 12, (p2[1] + p0[1]) / 2 - 18, "a/2", 10, PK, "middle", "600")
    body += t(166, 232, "muka depan = bidang sketsa XZ (kuning)", 9.5, AM, "middle")
    body += catatan(["Sketch (XZ) profil bertakik 6 titik", "  → Pad b (takik tembus kedalaman)", "TechDraw: Page + Projection Group", "  Front / Top / Right, skala 1:2", "baca: luas muka depan (XZ)", "  = a·H − (a/2)·hₙ"], 330, 36)
    out.append(gambar_tugas(body, "Tugas 1 — balok bertakik dengan tiga pandangan TechDraw dan luas muka depan", h=240))

    # ── T2: balok a × b × c + pandangan isometrik; diagonal ruang ──
    cx, cy, s = 118, 184, 1.5
    a, b, c = 100, 60, 40
    o, q = iso(0, 0, 0, cx, cy, s), iso(a, b, c, cx, cy, s)
    body = Foto(6, "tugas-2").di(cx, cy, s).svg() + sumbu3d(34, 210, 1.0, 22)
    body += _garis(o[0], o[1], q[0], q[1], "#0a101f", 3.6) + _garis(o[0], o[1], q[0], q[1], PK, 1.8, "6 3")
    body += f'<circle cx="{o[0]:.1f}" cy="{o[1]:.1f}" r="3" fill="{PK}"/><circle cx="{q[0]:.1f}" cy="{q[1]:.1f}" r="3" fill="{PK}"/>'
    body += t(o[0], o[1] + 17, "(0, 0, 0)", 9, PK, "middle")
    body += t(q[0] + 8, q[1] - 4, "(a, b, c)", 9, PK, "start")
    body += pelat((o[0] + q[0]) / 2 - 14, (o[1] + q[1]) / 2 - 6, "d", PK, 12)
    p = iso(a * 0.6, 0, 0, cx, cy, s)
    body += t(p[0] + 4, p[1] + 16, "a", 11, AM, "middle", "600") + tepi_kiri(cx, cy, s, b, c, "b", "c")
    body += catatan(["Sketch (XY) a × b → Pad c", "TechDraw: Page + Projection Group", "  Front + satu pandangan isometrik", "baca: diagonal ruang (0,0,0)–(a,b,c)", "  = √(a² + b² + c²)", "  Measure Distance / DiagonalLength"], 330, 36)
    out.append(gambar_tugas(body, "Tugas 2 — balok dengan pandangan isometrik dan diagonal ruang"))

    # ── T3: balok diputar θ terhadap Z; BoundBox.XLength (tampak atas) ──
    ox, oy, a, b, th, s = 90, 200, 132, 88, 30, 1.1
    rad = math.radians(th)
    R = lambda x, y: (ox + x * math.cos(rad) - y * math.sin(rad), oy - (x * math.sin(rad) + y * math.cos(rad)))
    body = Foto(6, "tugas-3").di(ox, oy, s).svg()
    body += poli([(ox, oy), (ox + a, oy), (ox + a, oy - b), (ox, oy - b)], "none", "rgba(148,163,184,.4)", 1, "5 4")
    putar = [R(x, y) for x, y in [(0, 0), (a, 0), (a, b), (0, b)]]
    # bagian posisi semula yang melintas di atas logam digambar gelap supaya tetap terlihat
    body += _garis(ox, oy, ox, oy - b, "#0a101f", 1, "5 4") + _garis(ox, oy - b, ox + a * math.cos(rad) - (b - a * math.sin(rad)) * math.tan(rad), oy - b, "#0a101f", 1, "5 4")
    xs, ys = [p[0] for p in putar], [p[1] for p in putar]
    x0, x1, y0, y1 = min(xs), max(xs), min(ys), max(ys)
    body += poli([(x0, y0), (x1, y0), (x1, y1), (x0, y1)], "none", AM, 1.4, "7 4")
    body += f'<path d="M {ox + 40} {oy} A 40 40 0 0 0 {ox + 40 * math.cos(rad):.1f} {oy - 40 * math.sin(rad):.1f}" fill="none" stroke="{PK}" stroke-width="1.3"/>'
    body += t(ox + 46, oy - 10, "θ", 12, PK, "start", "700")
    body += f'<circle cx="{ox}" cy="{oy}" r="2.5" fill="{TX}"/>' + t(ox - 6, oy + 12, "(0, 0)", 9, AX, "end")
    ma = ((putar[0][0] + putar[1][0]) / 2, (putar[0][1] + putar[1][1]) / 2)
    mb = ((putar[0][0] + putar[3][0]) / 2, (putar[0][1] + putar[3][1]) / 2)
    body += t(ma[0] + 12, ma[1] + 12, "a", 11, CY, "middle", "600")
    body += t(mb[0] - 10, mb[1] + 4, "b", 11, CY, "end", "600")
    body += ext(x0, y1, x0, y1 + 26) + ext(x1, y1, x1, y1 + 26) + dim_h(x0, x1, y1 + 20, "XLength", atas=False)
    body += ext(x1, y0, x1 + 28, y0) + ext(x1, y1, x1 + 28, y1) + dim_v(x1 + 22, y0, y1, "YLength", kiri=False)
    body += t(ox + a / 2, oy + 13, "posisi semula (putus)", 9, AX, "middle")  # lepas dari garis bantu XLength kanan
    body += catatan(["Sketch (XY) a × b → Pad c", "Body → Placement: Axis (0, 0, 1),", "  Angle θ (putar terhadap Z)", "baca: Shape.BoundBox.XLength", "  = a·cosθ + b·sinθ", "  (kotak sejajar sumbu global)"], 330, 36)
    out.append(gambar_tugas(body, "Tugas 3 — balok diputar θ terhadap Z dan kotak pembatasnya (tampak atas)", h=246))

    # ── T4: balok berlubang + Section View A-A pada y = b/2; luas potongan ──
    cx, cy, s = 124, 184, 1.28
    a, b, h = 120, 70, 40
    body = Foto(6, "tugas-4").di(cx, cy, s).svg()
    # separuh depan yang disembunyikan: hanya garis tepinya
    P = lambda x, y, z: iso(x, y, z, cx, cy, s)
    for u, v in [((0, 0, 0), (a, 0, 0)), ((0, 0, h), (a, 0, h)), ((0, 0, 0), (0, 0, h)), ((a, 0, 0), (a, 0, h)), ((0, 0, 0), (0, b / 2, 0)), ((0, 0, h), (0, b / 2, h)), ((a, 0, 0), (a, b / 2, 0)), ((a, 0, h), (a, b / 2, h))]:
        (xa, ya), (xb, yb) = P(*u), P(*v)
        body += _garis(xa, ya, xb, yb, AX, 1.1, "5 3")
    bidang = [P(x, b / 2, z) for x, z in [(-10, -6), (a + 10, -6), (a + 10, h + 10), (-10, h + 10)]]
    body += poli(bidang, "none", PK, 1.3, "6 3")
    body += pelat(bidang[3][0] - 2, bidang[3][1] - 6, "A", PK)
    body += pelat(bidang[2][0] + 2, bidang[2][1] - 6, "A", PK)
    p = P(a / 2, 0, 0)
    body += t(p[0] + 4, p[1] + 16, "a", 11, AM, "middle", "600") + tepi_kiri(cx, cy, s, b * 0.45, h, "b", "")
    p = P(0, b, h / 2)
    body += t(p[0] - 9, p[1] + 4, "h", 11, AM, "end", "600")
    p = P(a / 2, b / 2, h)
    body += pelat(p[0] + 2, p[1] - 14, "⌀d", VI, 10.5)
    body += t(160, 230, "bidang potong A-A pada y = b/2 (kuning)", 9.5, PK, "middle")
    body += catatan(["Sketch (XY) a × b → Pad h", "Circle ⌀d di (a/2, b/2) → Pocket", "  Through all (lubang tembus)", "TechDraw: Top → Section View A-A", "  bidang y = b/2 (pusat lubang)", "baca: luas potongan = h·(a − d)"], 330, 36)
    out.append(gambar_tugas(body, "Tugas 4 — balok berlubang dengan Section View A-A dan luas potongan", h=240))

    # ── T5: baji dari trapesium XZ → Pad b; pandangan bantu; luas muka miring ──
    cx, cy, s = 112, 188, 1.4
    a, h1, h2, b = 90, 60, 27, 50
    body = Foto(6, "tugas-5").di(cx, cy, s).svg() + sumbu3d(34, 214, 1.0, 22)
    L = math.sqrt(a ** 2 + (h1 - h2) ** 2)
    nx, nz = (h1 - h2) / L, a / L
    pc = (a / 2, b / 2, (h1 + h2) / 2)
    p0 = iso(*pc, cx, cy, s)
    p1 = iso(pc[0] + 30 * nx, pc[1], pc[2] + 30 * nz, cx, cy, s)
    body += _garis(p0[0], p0[1], p1[0], p1[1], "#0a101f", 3.4) + _panah(p0[0], p0[1], p1[0], p1[1], GR, 1.6)
    body += t(p1[0] + 6, p1[1] - 2, "arah pandangan bantu", 9.5, GR, "start", "600")
    body += t(p1[0] + 6, p1[1] + 11, "(normal muka miring)", 9, GR, "start")
    p = iso(a / 2, 0, 0, cx, cy, s)
    body += t(p[0] + 4, p[1] + 16, "a", 11, AM, "middle", "600") + tepi_kiri(cx, cy, s, b, h1, "b", "h₁")
    p = iso(a, 0, h2 / 2, cx, cy, s)
    body += t(p[0] + 8, p[1] + 4, "h₂", 11, AM, "start", "600")
    body += t(178, 230, "muka miring (kuning) = b × L, L = panjang sebenarnya", 9.5, AM, "middle")
    body += catatan(["Sketch (XZ) trapesium (0,0)→(a,0)", "  →(a,h₂)→(0,h₁) → Pad b", "TechDraw: Front +", "  pandangan bantu", "  (Direction ⟂ muka miring)", "baca: luas muka miring = b·L", "  L = √(a² + (h₁ − h₂)²)"], 330, 36)
    out.append(gambar_tugas(body, "Tugas 5 — baji dengan pandangan bantu dan luas sebenarnya muka miring", h=240))
    return out


if __name__ == "__main__":
    for i, sv in enumerate(gambar(), 1):
        print(6, i, len(sv))
