"""Memasang gambar hasil susun_word.py ke modul Word (daftar-word.json: nomor gambar → berkas .docx dan nama medianya).

    python scripts/model-3d/cetak/pasang_word.py <folder-gambar> [nomor ...]

Hanya isi media yang diganti; ukuran cetak, keterangan, dan nomor gambar di dokumen tetap. Sesudahnya buat ulang PDF
(scripts/docx-ke-pdf.py) dan PDF gabungan (scripts/gabung-pdf-modul.py).
"""
import json, os, re, sys, zipfile
from io import BytesIO
from PIL import Image

AKAR = os.path.abspath(os.path.join(os.path.dirname(__file__), '../../..'))
sumber, mau = sys.argv[1], set(sys.argv[2:]); per = {}
for n, d in json.load(open(os.path.join(os.path.dirname(__file__), 'daftar-word.json'), encoding='utf8')).items():
    if not mau or n in mau: per.setdefault(d['berkas'], {})['word/media/' + d['media']] = os.path.join(sumber, n + '.png')
for berkas, ganti in sorted(per.items()):
    f = os.path.join(AKAR, berkas); lama = zipfile.ZipFile(f); xml = lama.read('word/document.xml').decode('utf8'); rel = lama.read('word/_rels/document.xml.rels').decode('utf8'); keluar = BytesIO()
    for m, p in ganti.items():
        rid = [re.search(r'Id="([^"]+)"', r).group(1) for r in re.findall(r'<Relationship [^>]*>', rel) if f'Target="{m[5:]}"' in r]; pakai = sum(xml.count(f'r:embed="{r}"') for r in rid)
        blok = [b for b in re.findall(r'<w:drawing>.*?</w:drawing>', xml, re.S) if any(f'r:embed="{r}"' in b for r in rid)]; cx, cy = map(int, re.search(r'<wp:extent cx="(\d+)" cy="(\d+)"', blok[0]).groups()); w, h = Image.open(p).size
        if pakai != 1: raise SystemExit(f'{berkas}: {m} dipakai {pakai} kali')
        if abs(w / h / (cx / cy) - 1) > 0.012: raise SystemExit(f'{berkas}: {m} rasio {w / h:.3f}, di dokumen {cx / cy:.3f}')
        if re.search(r'<a:srcRect [^/]*[lrtb]="[1-9]', blok[0]): raise SystemExit(f'{berkas}: {m} dipotong di dokumen')
    with zipfile.ZipFile(keluar, 'w', zipfile.ZIP_DEFLATED) as baru:
        for i in lama.infolist(): baru.writestr(i, open(ganti[i.filename], 'rb').read() if i.filename in ganti else lama.read(i.filename))
    lama.close(); open(f, 'wb').write(keluar.getvalue()); print(berkas, len(ganti))
