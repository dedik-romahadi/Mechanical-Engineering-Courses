/** Foto render Teknik Tenaga Listrik Modul 11 (lihat ekspor.mjs). */
const f = (aksi, lain) => ({ model: "ttl-11", opsi: { jenis: "gardu" }, aksi, lantai: 0, tepi: 1, ...lain });
export default { keluaran: "Teknik-Tenaga-Listrik/Gambar/Modul-11", foto: { gardu: f("", { arah: [0.45, -1, 0.1], px: 1100 }), jtr: { ...f("", { arah: [0.35, -1, 0.2], px: 600 }), opsi: { jenis: "jtr" } } } };
