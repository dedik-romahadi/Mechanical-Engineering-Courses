/** Foto render Teknik Tenaga Listrik Modul 12 (lihat ekspor.mjs). */
const f = (ambil, arah = [-0.3, -1, 0.22]) => ({ model: "ttl-12", opsi: { jenis: "penyulang" }, aksi: "", lantai: 0, tepi: 1, px: 600, ambil: `^(${ambil})$`, arah });
export default { keluaran: "Teknik-Tenaga-Listrik/Gambar/Modul-12", foto: { pmt: f("pmt"), lbs: f("lbs"), rec: f("rec"), sec: f("sec"), fco: f("fco|tabung"), la: f("la") } };
