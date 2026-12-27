# Foto render (Blender Cycles) sebagai dasar gambar SVG modul; ukuran, garis, dan huruf tetap vektor di atasnya.
# Berkas: Pemodelan-Computer-Aided-Design/Gambar/Modul-N/<nama>.webp + ukuran.json (skala px/mm, letak titik asal,
# dan arah kamera), dibuat scripts/model-3d/render_gambar.py dari geometri Model-3D/*.js yang sama.
import json
import pathlib
import re

from pustaka import TX, t

AKAR = pathlib.Path(__file__).resolve().parents[2] / "Pemodelan-Computer-Aided-Design" / "Gambar"



def pelat(x, y, s, warna=TX, uk=11, lebar=None, rata="middle"):
    """Teks di atas pelat gelap, supaya terbaca di atas foto; (x, y) = garis dasar teks, x menurut `rata` (start/middle/end)."""
    w = lebar or (len(re.sub(r"<[^>]*>", "", s)) * uk * 0.56 + 8)
    xt = {"start": x + w / 2, "middle": x, "end": x - w / 2}[rata]
    return f'<rect class="pelat" x="{xt - w / 2:.1f}" y="{y - uk:.1f}" width="{w:.1f}" height="{uk + 4.5:.1f}" rx="3.5" fill="#0a101f"/>' + t(xt, y, s, uk, warna, "middle", "700")


class Foto:
    """Foto ortografik yang ditempatkan di SVG; p(x, y, z) memetakan titik model (mm) ke koordinat SVG."""

    def __init__(self, modul, nama):
        self.modul, self.nama = modul, nama
        self.u = json.loads((AKAR / f"Modul-{modul}" / "ukuran.json").read_text(encoding="utf-8"))[nama]
        self.x0 = self.y0 = 0.0
        self.s = 1.0

    def di(self, x0, y0, s, asal=(0, 0, 0)):
        """Titik model `asal` diletakkan di (x0, y0) dengan skala s satuan SVG per mm."""
        self.x0, self.y0, self.s = 0.0, 0.0, s
        a, b = self.p(*asal)
        self.x0, self.y0 = x0 - a, y0 - b
        return self

    def pas(self, x, y, w, h):
        """Foto dipaskan di tengah kotak (x, y, w, h)."""
        u = self.u
        k = min(w / u["w"], h / u["h"])
        self.s = k * u["ppm"]
        self.x0, self.y0 = x + (w - u["w"] * k) / 2 + u["ox"] * k, y + (h - u["h"] * k) / 2 + u["oy"] * k
        return self

    def p(self, x, y, z=0):
        a, b = self.u["ka"], self.u["at"]
        return (self.x0 + self.s * (x * a[0] + y * a[1] + z * a[2]), self.y0 - self.s * (x * b[0] + y * b[1] + z * b[2]))

    def kotak(self):
        k = self.s / self.u["ppm"]
        return self.x0 - self.u["ox"] * k, self.y0 - self.u["oy"] * k, self.u["w"] * k, self.u["h"] * k

    def svg(self):
        x, y, w, h = self.kotak()
        return f'<image href="../Gambar/Modul-{self.modul}/{self.nama}.webp" x="{x:.1f}" y="{y:.1f}" width="{w:.1f}" height="{h:.1f}"/>'
