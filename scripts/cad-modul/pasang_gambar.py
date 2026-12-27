"""Memasang ulang Gambar 1-7, gambar acuan tugas, animasi, dan kanvas forum dari sumbernya ke halaman modul CAD: python scripts/cad-modul/pasang_gambar.py 5 [6 ...]
Hanya bagian itu yang diganti; teks lain di halaman tidak disentuh. animasi/logam.js disisipkan bila dipakai. Sesudahnya: node scripts/model-3d.mjs, lalu tema-premium/terapkan.py --semua."""
import importlib
import pathlib
import re
import sys

SCR = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(SCR))
import tugas_gambar as G  # noqa: E402
from pustaka import animasi_js  # noqa: E402

for N in [int(x) for x in sys.argv[1:]]:
    p = SCR.parents[1] / "Pemodelan-Computer-Aided-Design" / "Modul" / f"Modul-{N}.html"
    s = p.open(encoding="utf-8", newline="").read()
    M = importlib.import_module(f"modul_{N}")
    for k in range(1, 8):
        v = getattr(M, f"gambar{k}")()
        s, c = re.subn(rf'<svg viewBox="[^"]*" role="img" aria-label="Gambar {k} — [^"]*".*?</svg>', lambda m, v=v: v, s, flags=re.S)
        assert c == 1, (N, "gambar", k, c)
    for k, v in enumerate(G.tugas_gambar_html(N), 1):
        s, c = re.subn(rf'<div class="tugas-gambar" id="gambar-c{k}">[\s\S]*?<div class="tugas-gambar-ket">[^<]*(?:<su[bp]>[^<]*</su[bp]>[^<]*)*</div>\s*</div>', lambda m, v=v: v, s)
        assert c == 1, (N, "tugas", k, c)
    js = (SCR / "animasi" / f"modul-{N}.js").read_text(encoding="utf-8").strip()
    forum = re.search(r"function drawForumCanvas\(.*?\n}\n", (SCR / f"modul_{N}.py").read_text(encoding="utf-8"), re.S).group(0)
    s, c = re.subn(r"function drawForumCanvas\(.*?\n}\n", lambda m: forum, s, flags=re.S)
    assert c == 1, (N, "forum", c)
    s = re.sub(r"// LOGAM KANVAS — .*?// AKHIR LOGAM KANVAS\n", "", s, flags=re.S)
    baris = js.split("\n")
    i = s.index(baris[0] + "\n" + baris[1])
    j = s.index("\n" + baris[-1], i) + 1 + len(baris[-1])
    s = s[:i] + animasi_js(N, dasar=False).strip() + s[j:]
    p.open("w", encoding="utf-8", newline="").write(s)
    print(f"Modul {N}: 7 gambar, {k} gambar tugas")
