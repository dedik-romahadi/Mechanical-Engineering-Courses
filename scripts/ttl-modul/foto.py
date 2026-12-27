# Foto render sebagai dasar gambar SVG modul Teknik Tenaga Listrik: pembungkus scripts/cad-modul/foto.py (Foto, pelat).
# Isinya sama; yang berbeda hanya folder berkasnya, Teknik-Tenaga-Listrik/Gambar/Modul-N/. Modul CAD dimuat dari berkasnya
# langsung (bukan lewat sys.path) supaya `pustaka` yang dipakainya tetap milik TTL.
import importlib.util
import pathlib

_SCR = pathlib.Path(__file__).resolve().parents[1]
_spec = importlib.util.spec_from_file_location("foto_cad", _SCR / "cad-modul" / "foto.py")
_cad = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(_cad)
_cad.AKAR = _SCR.parent / "Teknik-Tenaga-Listrik" / "Gambar"
Foto, pelat = _cad.Foto, _cad.pelat
