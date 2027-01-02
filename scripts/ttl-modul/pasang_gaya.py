"""Gaya khusus halaman modul Teknik Tenaga Listrik: diagram terbaca di ponsel, keterangan langkah di sampul utuh.

Di layar <= 640 px diagram SVG (lebar rancangan 660) dulu menyusut ke +-280 px sehingga teksnya tinggal 3,6-4,7 px.
Sekarang diagram tetap selebar 640 px dan digeser mendatar di dalam kotaknya; keterangan gambar tetap di tempat.
Kanvas animasi (rancangan >= 660 px) dibungkus div.ttl-geser dan digeser dengan cara yang sama pada lebar 860 px (teks 12 px).

Pakai: python scripts/ttl-modul/pasang_gaya.py            pasang di Modul 1-14 (idempoten)
       python scripts/ttl-modul/pasang_gaya.py --periksa  kode keluar 1 bila ada halaman yang tertinggal
Jalankan sesudah bangun.py dan sebelum scripts/tema-premium/terapkan.py --semua.
"""
import pathlib
import re
import sys

AKAR = pathlib.Path(__file__).resolve().parents[2] / "Teknik-Tenaga-Listrik" / "Modul"
BLOK = '''<!-- TTL-GAYA:START --><style id="ttl-gaya">
#page-modul .academic-roadmap .road-step small{white-space:normal;overflow:visible;text-overflow:clip}
@media (max-width:640px){
  #page-modul .ilustrasi{overflow-x:auto;overscroll-behavior-x:contain}
  #page-modul .ilustrasi>svg{width:640px;max-width:none}
  #page-modul .ilustrasi>figcaption{position:sticky;left:0}
  .ttl-geser{overflow-x:auto;overscroll-behavior-x:contain}
  .ttl-geser>canvas{width:860px;max-width:none}
  .ttl-geser::before{content:"Geser animasi ke samping ↔";display:block;position:sticky;left:0;width:max-content;margin-bottom:8px;font-size:12.5px;color:var(--muted)}
  #page-modul .ilustrasi:has(>svg)::before{content:"Geser gambar ke samping ↔";display:block;position:sticky;left:0;width:max-content;margin-bottom:8px;font-size:12.5px;color:var(--muted)}
}
@media print{
  #page-modul .ilustrasi{overflow:visible}
  #page-modul .ilustrasi>svg{width:100%}
  #page-modul .ilustrasi:has(>svg)::before,.ttl-geser::before{display:none}
  .ttl-geser{overflow:visible}
  .ttl-geser>canvas{width:100%}
}
</style><!-- TTL-GAYA:END -->
'''
POLA = re.compile(r"<!-- TTL-GAYA:START -->.*?<!-- TTL-GAYA:END -->\n", re.S)
KANVAS = re.compile(r'(?:<div class="ttl-geser">)?(<canvas id="cv[A-Za-z0-9]+"[^>]*></canvas>)(?:</div><!-- ttl-geser -->)?')


def main():
    periksa, beda = "--periksa" in sys.argv, []
    for n in range(1, 15):
        f = AKAR / f"Modul-{n}.html"
        lama = f.read_bytes().decode("utf-8")
        s = POLA.sub("", lama)
        assert s.count("<!-- RAPIKAN-PONSEL:START") == 1, f.name
        s = s.replace("<!-- RAPIKAN-PONSEL:START", BLOK + "<!-- RAPIKAN-PONSEL:START", 1)
        s = KANVAS.sub(r'<div class="ttl-geser">\1</div><!-- ttl-geser -->', s)
        if s != lama:
            beda.append(n)
            if not periksa:
                f.write_bytes(s.encode("utf-8"))
    print(("tertinggal: " if periksa else "dipasang: ") + (", ".join(map(str, beda)) or "tidak ada"))
    return 1 if periksa and beda else 0


if __name__ == "__main__":
    sys.exit(main())
