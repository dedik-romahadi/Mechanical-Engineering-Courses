# Gambar acuan simbolik lima tugas Modul 8 Pemodelan CAD (FEM Workbench + CalculiX):
# kantilever statik (massa), kantilever defleksi δ, batang tarik σ = F/A, batang termal
# q = kAΔT/L, kantilever frekuensi f₁. Simbol mengikuti teks tugas backend; angka
# varian per NIM tidak digambar. Dipakai tugas_gambar.tugas_gambar(8) / periksa_*.py.
import math
import pathlib
import re
import sys

SCR = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(SCR))
from foto import Foto  # noqa: E402
from pustaka import Kode  # noqa: E402  (teks SVG berupa kode yang diketik)
from tugas_gambar import (AM, AX, BL, CY, GN, GR, PK, RD, TX, VI, _panah, catatan, dim_h, dim_v, ext, gambar_tugas,  # noqa: E402,F401
                          iso, lingkar3d, poli, sumbu2d, sumbu3d, t)


def _geser(bag, teks, dx, dy):
    """Geser <text> berisi tepat `teks` (keluaran helper bersama, mis. sumbu3d) sejauh (dx, dy)."""
    return re.sub(rf'<text x="([\d.\-]+)" y="([\d.\-]+)"([^>]*)>{re.escape(teks)}</text>',
                  lambda m: f'<text x="{float(m.group(1)) + dx:.1f}" y="{float(m.group(2)) + dy:.1f}"{m.group(3)}>{teks}</text>', bag, count=1)



def _garis(x1, y1, x2, y2, c, w=1.2, dash=""):
    d = f' stroke-dasharray="{dash}"' if dash else ""
    return f'<line x1="{x1:.1f}" y1="{y1:.1f}" x2="{x2:.1f}" y2="{y2:.1f}" stroke="{c}" stroke-width="{w}"{d}/>'


def _penampang(x, y, w):
    """Foto muka ujung batang (perbandingan sisi 2 : 1) selebar w."""
    return Foto(8, "muka-ujung").di(x, y + w / 2, w / 30, (180, 0, 0)).svg()


def gambar():
    out = []
    # ── T1: kantilever iso L × b × h, Fixed di x = 0, Force F di ujung; bacaan massa ──
    cx, cy, s = 120, 170, 0.83
    a, b, h = 180, 30, 18
    body = _geser(sumbu3d(46, 214, 0.5, 40), "Y", -2, 0)  # label Y lepas dari kepala panah Z
    body += Foto(8, "tugas-1").di(cx, cy, s).svg()
    p = iso(-9, 45, 28, cx, cy, s)
    body += t(p[0], p[1] - 9, "Fixed (x = 0)", 10, PK, "middle", "600")
    q0 = iso(a - 5, b / 2, h + 30, cx, cy, s)
    body += t(q0[0] + 8, q0[1] + 8, "F (−Z)", 10.5, RD, "start", "700")
    p = iso(a / 2, -10, 0, cx, cy, s)
    body += t(p[0] + 2, p[1] + 16, "L (searah X)", 10, AM, "middle", "600")
    p = iso(a, b / 2, h, cx, cy, s)
    body += t(p[0] + 9, p[1] + 1, "b", 11, AM, "start", "600")
    p = iso(a, 0, h / 2, cx, cy, s)
    body += t(p[0] + 6, p[1] + 5, "h", 11, AM, "start", "600")
    body += catatan(["Part Box L × b × h (Length = X)", "Analysis: baja E, ν, ρ = 7850", "Mesh Gmsh orde 2, Fixed x = 0", "Force F (−Z) di ujung, solver", Kode("  CalculiX static → CCX_Results"), "baca: m = 7,85×10⁻³ × V (g)"], 330, 40)
    out.append(gambar_tugas(body, "Tugas 1 — kantilever L × b × h dengan Analysis statik dan bacaan massa"))

    # ── T2: kantilever L × 20 × 10 tampak samping, defleksi δ di ujung ──
    ox, Lw, dasar = 78, 200, 100
    f = Foto(8, "tugas-2").di(ox, dasar, Lw / 180)
    sudut = [f.p(0, 0, 0), f.p(180, 0, 0), f.p(180, 0, 10), f.p(0, 0, 10)]
    oy, Hh = sudut[3][1], dasar - sudut[3][1]
    body = f.svg() + poli(sudut, "none", TX, 1).replace("/>", ' stroke-dasharray="5 4"/>')
    dpx = f.p(180, 0, -19.44)[1] - dasar                     # lendutan pada foto (diperbesar 5 ×)
    body += t(ox + Lw + 6, oy - 26, "F (−Z)", 10.5, RD, "start", "700")
    body += _garis(ox + Lw + 14, oy + Hh, ox + Lw + 14, oy + Hh + dpx, GR, 1.2) + _garis(ox + Lw + 3, dasar, ox + Lw + 18, dasar, GR, 0.8) + _garis(ox + Lw + 3, dasar + dpx, ox + Lw + 18, dasar + dpx, GR, 0.8)
    body += t(ox + Lw + 20, oy + Hh + dpx / 2 + 4, "δ", 12, GR, "start", "700")
    body += dim_h(ox, ox + Lw, oy + Hh + dpx + 24, "L", atas=False)
    body += ext(ox, oy + Hh + dpx, ox, oy + Hh + dpx + 32) + ext(ox + Lw, oy + Hh + dpx, ox + Lw, oy + Hh + dpx + 32)
    body += _garis(ox - 38, oy, ox, oy, AX, 0.8) + _garis(ox - 38, oy + Hh, ox, oy + Hh, AX, 0.8) + t(ox - 42, oy + Hh / 2 + 4, "h = 10", 10, AM, "end", "600")
    body += t(ox + 6, oy - 30, "x = 0", 9.5, AX, "start") + t(ox + Lw / 2 - 6, dasar + dpx + 48, "b = 20 (tegak lurus bidang) · lendutan diperbesar", 9.5, AX, "middle")
    body += t(ox + 6, oy - 16, "σ maks", 9.5, AM, "start", "600")
    body += catatan(["Box L × 20 × 10 mm (Length = X)", "Fixed muka x = 0; Force F (−Z)", "  di muka ujung bebas x = L", "Mesh Gmsh orde 2 ≤ 2,5 mm", "δ = F·L³/(3·E·I), I = b·h³/12", "E = 210000 MPa; baca: δ (mm)", "bandingkan: DisplacementLengths"], 330, 40)
    out.append(gambar_tugas(body, "Tugas 2 — kantilever L × 20 × 10 dan defleksi teoretis δ"))

    # ── T3: batang tarik L × 20 × 10, Force F arah +X; σ = F/A ──
    ox, oy, Lw, Hh = 60, 96, 200, 26
    body = Foto(8, "tugas-3").di(ox, oy + Hh - 4, Lw / 180).svg()
    body += t(ox + Lw + 10, oy + Hh / 2 - 15, "F (+X)", 10.5, RD, "start", "700")
    body += t(ox + Lw / 2, oy - 6, "σ = F/A seragam", 10, GR, "middle", "600")  # di atas batang: tidak dicoret garis penanda σ
    body += dim_h(ox, ox + Lw, oy - 22, "L") + ext(ox, oy, ox, oy - 30) + ext(ox + Lw, oy, ox + Lw, oy - 30)
    body += t(ox + 10, oy + Hh + 18, "x = 0 (Fixed)", 9.5, PK, "start", "600") + t(ox + Lw - 4, oy + Hh + 18, "x = L", 9.5, AX, "end")
    # penampang
    px, py = 60, 150
    body += _penampang(px, py, 40) + f'<rect x="{px}" y="{py}" width="40" height="20" fill="none" stroke="{GR}" stroke-width="1.2"/>'
    body += dim_h(px, px + 40, py + 34, "20", atas=False) + dim_v(px + 52, py, py + 20, "10", kiri=False)
    body += t(px + 90, py + 14, "penampang A = 20 × 10", 9.5, AX, "start")
    body += catatan(["Box L × 20 × 10 mm (Length = X)", "Fixed muka x = 0", "Force F arah +X di muka x = L", "  (Reversed bila panah ke dalam)", "σ = F/A, A = 20 × 10 = 200 mm²", "baca: σ (MPa, 3 desimal)", "FEM: von Mises ≈ seragam"], 330, 40)
    out.append(gambar_tugas(body, "Tugas 3 — batang tarik dengan gaya aksial F dan tegangan σ = F/A"))

    # ── T4: batang termal b × h × L, suhu T₀+ΔT di x = 0 dan T₀ di x = L ──
    ox, oy, Lw, Hh = 86, 76, 190, 30
    body = Foto(8, "tugas-4").di(ox, oy + Hh, Lw / 180).svg()
    body += t(ox - 24, oy + Hh / 2 - 4, "T₀ + ΔT", 10.5, RD, "end", "700") + t(ox - 24, oy + Hh / 2 + 10, "(x = 0)", 9, AX, "end")
    body += t(ox + Lw + 6, oy + Hh / 2 - 4, "T₀", 10.5, BL, "start", "700") + t(ox + Lw + 6, oy + Hh / 2 + 10, "(x = L)", 9, AX, "start")
    body += _panah(ox + 50, oy + Hh + 16, ox + Lw - 50, oy + Hh + 16, AM, 1.6)
    body += t(ox + Lw / 2, oy + Hh + 32, "q = k·A·ΔT/L", 10.5, AM, "middle", "700")
    body += dim_h(ox, ox + Lw, oy - 18, "L") + ext(ox, oy, ox, oy - 26) + ext(ox + Lw, oy, ox + Lw, oy - 26)
    px, py = 64, 150
    body += _penampang(px, py, 44) + f'<rect x="{px}" y="{py}" width="44" height="22" fill="none" stroke="{AM}" stroke-width="1.2"/>'
    body += dim_h(px, px + 44, py + 36, "b", atas=False) + dim_v(px + 56, py, py + 22, "h", kiri=False)
    body += t(px + 94, py + 16, "penampang A = b × h", 9.5, AX, "start")
    body += catatan(["Box b × h × L (Length = X)", "Temperature: T₀ + ΔT di x = 0,", "  T₀ di x = L; k = 50 W/(m·K)", "Initial temperature T₀", "Solver: thermomech, steady state", "q = k·A·ΔT/L (A m², L m)", "baca: q (W, 3 desimal)"], 330, 40)
    out.append(gambar_tugas(body, "Tugas 4 — batang dengan beda suhu ΔT antar ujung dan laju kalor q", h=236))

    # ── T5: kantilever L × 20 × h, mode getar pertama, f₁ ──
    ox, oy, Lw = 60, 120, 220
    f = Foto(8, "tugas-5").di(ox, oy, Lw / 180, (0, 0, 6))
    body = f.svg() + _garis(ox, oy, ox + Lw, oy, TX, 1, "5 4")
    beta = 1.875104
    sig = (math.cosh(beta) + math.cos(beta)) / (math.sinh(beta) + math.sin(beta))
    pts = []                                                 # simpangan sebaliknya, setengah getaran kemudian
    for i in range(41):
        xi = i / 40
        bx = beta * xi
        phi = math.cosh(bx) - math.cos(bx) - sig * (math.sinh(bx) - math.sin(bx))
        pts.append(f.p(xi * 180, 0, 6 - phi / 2 * 22))
    body += f'<polyline points="{" ".join(f"{x:.1f},{y:.1f}" for x, y in pts)}" fill="none" stroke="{VI}" stroke-width="2" stroke-dasharray="4 3"/>'
    ya, yb = f.p(0, 0, 28)[1], f.p(0, 0, -16)[1]
    body += _garis(ox + Lw + 12, ya, ox + Lw + 12, yb, GR, 1.2, "3 2")
    body += t(ox + Lw + 6, oy - 46, "mode 1", 10, VI, "end", "600")  # di ujung atas bentuk mode, jauh dari kolom catatan
    body += dim_h(ox, ox + Lw, oy + 62, "L", atas=False) + ext(ox, oy + 40, ox, oy + 70) + ext(ox + Lw, oy + 40, ox + Lw, oy + 70)
    body += t(ox + 10, oy - 50, "Fixed x = 0, tanpa beban", 9.5, PK, "start", "600")
    body += t(ox + Lw / 2, oy + 90, "penampang 20 × h (h searah getar)", 9.5, AX, "middle")
    body += catatan(["Box L × 20 × h (Length = X)", "Fixed x = 0; tanpa beban", "material: E, ν, ρ = 7850 wajib", "Solver: frequency, 5 mode", "f₁ = (β₁²/2π)·√(EI/ρA)/L²", "β₁ = 1,875104; SI: L, h meter", "baca: f₁ (Hz, 2 desimal)"], 330, 40)
    out.append(gambar_tugas(body, "Tugas 5 — kantilever L × 20 × h dan frekuensi alami pertama f₁", h=236))
    return out


if __name__ == "__main__":
    for i, s in enumerate(gambar(), 1):
        print(8, i, len(s))
