# Gambar acuan simbolik lima tugas Modul 9 Pemodelan CAD (Evaluasi Hasil Simulasi dan
# Analisis Kekuatan). Teks soal dirakit server per NIM, jadi gambar memakai simbol
# (F, L, b, h, d, W, P) yang sama dengan teks tugas, tanpa angka varian.
import math
import pathlib
import sys

SCR = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(SCR))
from foto import Foto, pelat  # noqa: E402
from tugas_gambar import gambar_tugas, catatan, dim_h, dim_v, ext, sumbu2d, sumbu3d, iso, lingkar3d, poli, _panah, CY, AM, GR, VI, PK, RD, GN, BL, AX, TX, t  # noqa: E402,F401



def _kantilever(F_lab, L_lab, h_lab, b_lab):
    """Kantilever dari depan atas dengan jepitan kiri, beban ujung, dan kontur tegangan lentur (foto)."""
    x0, x1, y1 = 60, 260, 122
    f = Foto(9, "tugas-1").di(x0, y1, (x1 - x0) / 200)
    y0 = f.p(0, 0, 20)[1]
    body = f.svg() + t(x1 + 8, 76, F_lab, 12, RD, "start", "700")
    body += ext(x0, y1, x0, y1 + 30) + ext(x1, y1, x1, y1 + 30) + dim_h(x0, x1, y1 + 22, L_lab, atas=False)
    body += ext(x1, y0, x1 + 30, y0) + ext(x1, y1, x1 + 30, y1) + dim_v(x1 + 22, y0, y1, h_lab, kiri=False)
    body += t(x0 + 6, y1 + 50, f"lebar {b_lab} (searah Y, tegak lurus gambar)", 9.5, AX, "start")
    body += t(x0 + 4, y0 - 26, "σ<sub>maks</sub> di serat terluar jepitan", 9.5, RD, "start", "600")
    return body


def _dim_v_lab(x, y1, y2, label, y_lab, warna=AM):
    """Dimensi tegak seperti dim_v (label di kiri garis), tetapi label pada ketinggian y_lab —
    dipakai bila tengah garis dimensi sudah terpakai panah gaya."""
    out = f'<line x1="{x:.1f}" y1="{y1:.1f}" x2="{x:.1f}" y2="{y2:.1f}" stroke="{warna}" stroke-width="1"/>'
    out += f'<polygon points="{x:.1f},{y1:.1f} {x - 3:.1f},{y1 + 7:.1f} {x + 3:.1f},{y1 + 7:.1f}" fill="{warna}"/>'
    out += f'<polygon points="{x:.1f},{y2:.1f} {x - 3:.1f},{y2 - 7:.1f} {x + 3:.1f},{y2 - 7:.1f}" fill="{warna}"/>'
    return out + t(x - 6, y_lab, label, 11, warna, "end", "600")


def gambar():
    out = []
    # T1 kantilever b × 20, σ_maks teoretis
    body = _kantilever("F", "L", "h = 20", "b")
    body += catatan(["Body: Sketch YZ b × h", "  → Pad L (searah X)", "FEM: Fixed muka x = 0,", "  Force F (−Z) di muka ujung,", "  mesh Gmsh orde 2, solve",
                     "baca: σ<sub>maks</sub> = 6·F·L/(b·h²)", "  (teoretis), bandingkan", "  von Mises FEM di jepitan"], 330, 40)
    out.append(gambar_tugas(body, "Tugas 1 — kantilever b × 20 berbeban ujung: tegangan lentur maksimum vs von Mises FEM"))
    # T2 kantilever S235, SF
    body = _kantilever("F", "L", "h", "b = 20")
    body += t(160, 54, "σ<sub>y</sub> = 250 MPa (S235)", 10, AM, "middle", "600")
    body += catatan(["Kantilever L × 20 × h, baja S235", "FEM statik seperti Tugas 1", "σ<sub>maks</sub> = 6·F·L/(b·h²)", "baca: SF = σ<sub>y</sub> / σ<sub>maks</sub>", "  = σ<sub>y</sub>·b·h² / (6·F·L)", "  (catat SF versi FEM di dokumen)"], 330, 40)
    out.append(gambar_tugas(body, "Tugas 2 — kantilever S235: faktor keamanan terhadap luluh"))
    # T3 tumpuan sederhana beban tengah, δ vs L/250
    xa, xb, yb = 26, 301, 120
    f = Foto(9, "tugas-3").di(xa, yb, (xb - xa) / 500)
    semula = [f.p(0, 0, 0), f.p(500, 0, 0), f.p(500, 0, 20), f.p(0, 0, 20)]
    body = f.svg() + poli(semula, "none", TX, 1).replace("/>", ' stroke-dasharray="5 4"/>')
    body += t((xa + xb) / 2 + 9, 100, "F", 12, RD, "start", "700")
    xm, ym = f.p(250, 0, -31)                                  # lendutan pada foto (diperbesar 10 ×)
    body += f'<line x1="{xm:.1f}" y1="{yb}" x2="{xm:.1f}" y2="{ym:.1f}" stroke="{TX}" stroke-width="1.6"/>' + t(xm + 6, ym + 14, "δ (diperbesar)", 10, GR, "start", "700")
    body += ext(xa, yb + 26, xa, yb + 62) + ext(xb, yb + 26, xb, yb + 62) + dim_h(xa, xb, yb + 54, "L", atas=False)
    body += t(xa - 12, 92, "sendi", 9.5, AX, "start") + t(xb + 14, 92, "rol (z = 0, x bebas)", 9.5, AX, "end")
    # dua baris di kiri panah F (satu baris akan dicoret garis panah)
    body += t((xa + xb) / 2 - 8, yb - 41, "rusuk tengah muka atas", 9, AX, "end") + t((xa + xb) / 2 - 8, yb - 28, "(sketsa dibagi di L/2)", 9, AX, "end")
    body += t(xa + 4, 203, "penampang b × h = 30 × 20 (tetap)", 9.5, AM, "start", "600")
    body += catatan(["Sketch XZ L × h, garis atas 2 ruas", "  → Pad b; Displacement pada rusuk", "  bawah kedua ujung, Force F di", "  rusuk tengah muka atas, solve", "baca: δ = F·L³/(48·E·I), I = b·h³/12", "  bandingkan Displacement FEM", "  dan L/250"], 330, 40)
    out.append(gambar_tugas(body, "Tugas 3 — balok tumpuan sederhana beban tengah: defleksi vs batas L/250", h=236))
    # T4 pelat berlubang tarik
    px0, px1, py0, py1 = 86, 275, 84, 147                      # 180 × 60 mm pada 1,05 px/mm
    cx, cy, rr = (px0 + px1) / 2, (py0 + py1) / 2, 9 * 1.05
    body = Foto(9, "tugas-4").di(px0, py1, 1.05).svg()
    body += pelat(cx - 28, cy + 4, "⌀d", VI, 10.5, 20) + f'<line x1="{cx - 18:.1f}" y1="{cy}" x2="{cx - rr:.1f}" y2="{cy}" stroke="{TX}" stroke-width="1.2"/>'
    for tanda in (-1, 1):
        pts = [(cx, cy + tanda * rr)]
        for k in range(16):
            rho = rr + (cy - py0 - rr) * k / 15
            s = (1 + (rr / rho) ** 2 / 2 + 3 * (rr / rho) ** 4 / 2) / 3
            pts.append((cx + 26 * s, cy + tanda * rho))
        pts.append((cx, cy + tanda * (cy - py0)))
        body += f'<polygon points="{" ".join(f"{x:.1f},{y:.1f}" for x, y in pts)}" fill="rgba(10,16,31,.45)" stroke="{TX}" stroke-width="1.2"/>'
    # label F di bawah batang panah: ujung kanan terlalu dekat kolom catatan (x = 330)
    body += _panah(px0, cy, 40, cy, AM, 2) + t(56, cy + 19, "F", 12, AM, "middle", "700")
    body += _panah(px1, cy, 316, cy, AM, 2) + t(300, cy + 19, "F", 12, AM, "middle", "700")
    body += ext(px0, py0, 66, py0) + ext(px0, py1, 66, py1) + _dim_v_lab(72, py0, py1, "W = 60", (py0 + cy) / 2 + 2)  # label di atas panah F kiri
    body += ext(px0, py1, px0, py1 + 30) + ext(px1, py1, px1, py1 + 30) + dim_h(px0, px1, py1 + 22, "180", atas=False)
    body += t(cx, py0 - 12, "σ<sub>maks</sub> = K<sub>t</sub>·σ<sub>nom</sub> di tepi lubang", 10, RD, "middle", "600")
    body += t(cx, 218, "tebal t = 5 (tetap) · lubang di pusat pelat", 9.5, AX, "middle")
    body += catatan(["Pad 60 × 180 × 5,", "  Pocket ⌀d di pusat", "FEM: Fixed x = 0, Force F (+X) di", "  x = 180, mesh ≈ 1 mm di lubang", "K<sub>t</sub> = 3,00 − 3,13r + 3,66r² − 1,53r³,", "  r = d/W; σ<sub>nom</sub> = F/((W − d)·t)", "baca: σ<sub>maks</sub> = K<sub>t</sub>·σ<sub>nom</sub> (teoretis)"], 330, 40)
    out.append(gambar_tugas(body, "Tugas 4 — pelat berlubang tarik: konsentrasi tegangan K<sub>t</sub>·σ<sub>nom</sub> vs von Mises FEM", h=236))
    # T5 kolom sendi–sendi, tekuk Euler
    cx, yb, s = 120, 196, 0.68
    f = Foto(9, "tugas-5").di(cx, yb, s)
    yt = f.p(0, 0, 200)[1]
    body = f.svg() + f'<line x1="{cx}" y1="{yt:.1f}" x2="{cx}" y2="{yb}" stroke="{TX}" stroke-width="1" stroke-dasharray="4 4"/>'
    body += t(cx + 10, 36, "P (tekan, −Z)", 11, AM, "start", "700")
    body += t(cx + 36, (yt + yb) / 2 - 20, "tekuk sumbu lemah", 9.5, PK, "start", "600")
    body += ext(cx, yt, cx - 46, yt) + ext(cx, yb, cx - 46, yb) + dim_v(cx - 40, yt, yb, "L")
    body += t(cx, yb + 32, "sendi bawah: x = y = z = 0", 9, AX, "middle") + t(cx + 26, yt, "sendi atas: x = y = 0, z bebas", 9, AX, "start")
    # penampang kecil
    sx, sy = 236, 150
    body += f'<rect x="{sx}" y="{sy}" width="44" height="22" fill="rgba(34,211,238,.16)" stroke="{CY}" stroke-width="1.5"/>'
    body += dim_h(sx, sx + 44, sy - 8, "b = 20") + dim_v(sx + 52, sy, sy + 22, "h", kiri=False)
    body += t(sx + 22, sy + 40, "penampang (I = 20·h³/12)", 9, AX, "middle")
    body += catatan(["Sketch XY 20 × h → Pad L (searah Z)", "FEM: SolverCalculiX, Analysis type", "  Buckling; Displacement sendi pada", "  rusuk bawah/atas; Force 1000 N (−Z)", "baca: P<sub>cr</sub> = π²·E·I/L² (Euler)", "  bandingkan buckling factor × 1000 N"], 316, 40)  # pita x 280..330 kosong
    out.append(gambar_tugas(body, "Tugas 5 — kolom sendi–sendi 20 × h: beban kritis Euler vs CalculiX Buckling", h=240))
    return out


if __name__ == "__main__":
    for i, s in enumerate(gambar(), 1):
        print(i, len(s))
