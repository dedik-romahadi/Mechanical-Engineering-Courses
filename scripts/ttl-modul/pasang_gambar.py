"""Memasang ulang Gambar 1-6, animasi materi, dan kanvas forum dari sumbernya ke halaman modul Teknik Tenaga Listrik:
python scripts/ttl-modul/pasang_gambar.py 8 [9 ...] [--periksa]
Setara scripts/cad-modul/pasang_gambar.py (TTL tidak punya gambar acuan tugas). Hanya tiga bagian itu yang diganti; teks, soal,
video materi beserta durasinya, dan blok pemasang lain tidak disentuh, berbeda dari bangun.py yang menulis ulang halaman.
Sesudahnya: node scripts/model-3d.mjs, lalu tema-premium/terapkan.py --semua."""
import importlib
import pathlib
import re
import sys

SCR = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(SCR))
from pustaka import animasi_js, koma_katex  # noqa: E402

periksa, basi = "--periksa" in sys.argv, 0
for N in [int(x) for x in sys.argv[1:] if x.isdigit()]:
    p = SCR.parents[1] / "Teknik-Tenaga-Listrik" / "Modul" / f"Modul-{N}.html"
    awal = s = p.open(encoding="utf-8", newline="").read()
    M = importlib.import_module(f"modul_{N}")

    def ganti(pola, baru, nama):
        global s
        s, c = re.subn(pola, lambda m: baru, s, flags=re.S)
        assert c == 1, (N, nama, c)

    jumlah = 0
    while hasattr(M, f"gambar{jumlah + 1}"):
        jumlah += 1
        ganti(rf'<svg viewBox="[^"]*" role="img" aria-label="Gambar {jumlah} — [^"]*".*?</svg>', koma_katex(getattr(M, f"gambar{jumlah}")()), f"gambar {jumlah}")
    forum = re.search(r"function drawForumCanvas\(.*?\n}\n", (SCR / f"modul_{N}.py").read_text(encoding="utf-8"), re.S)
    if forum:      # kanvas forum Modul 1 hanya ada di halamannya
        ganti(r"function drawForumCanvas\(.*?\n}\n", forum.group(0), "forum")
    js = animasi_js(N)
    ganti(rf'(?<=<script id="ttl-modul-{N}-animations">\n).*?(?=</script>)', js, "animasi")
    berubah = s != awal
    basi += berubah
    if berubah and not periksa:
        p.open("w", encoding="utf-8", newline="").write(s)
    print(f"Modul {N}: {jumlah} gambar, animasi{', dan kanvas forum' if forum else ''}; {'berubah' if berubah else 'sudah mutakhir'}")
sys.exit(1 if periksa and basi else 0)
