import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";
import vm from "node:vm";
import { spawnSync } from "node:child_process";
import { uraiSkripInline, deklarasiLeksikal, pemakaian, fungsiTingkatAtas, panggilanTingkatAtas, namaGlobal, presenceSaatMuat, presenceAutoLogin } from "./pemindai-deklarasi.mjs";
import { pasang as praktikPasang, BERKRITERIA as PRAKTIK_BERKRITERIA, PRAKTIK_POIN_MULAI as PRAKTIK_MULAI, KURSUS_FOLDER as PRAKTIK_FOLDER } from "./praktik-poin.mjs";
import { HALAMAN as HK_HALAMAN, CSS as HK_CSS, PANEL as HK_PANEL, DATA as HK_DATA, pasang as hkPasang, cabut as hkCabut, semuaHalaman as hkSemua, RX_SINTAKS_BARU as HK_RX_SINTAKS } from "./hasil-keren.mjs";

const root = process.cwd();
// CSS kartu tugas Pemodelan CAD (.berkas-row, .nilai-input, .tugas-gambar) wajib berada di <head> halaman, tepat satu
// kali. Dulu bangun-modul-1.py memasangnya lewat jangkar "</style>\n</head>" yang jatuh di dalam templat JS popup
// "Copy Forum HTML", sehingga di 14 modul CAD kolom angka/berkas tampil bergaya bawaan peramban.
function periksaCssTugasCad(html, relative, course) {
  if (course !== "Pemodelan-Computer-Aided-Design") return;
  const blok = html.match(/<style id="cad-tugas-style">/g) || [];
  if (blok.length !== 1) throw new Error(`${relative}: <style id="cad-tugas-style"> harus tepat satu (ditemukan ${blok.length})`);
  const kepala = html.indexOf("</head>");
  const badan = html.indexOf("<body");
  if (kepala < 0 || badan < 0 || kepala > badan) throw new Error(`${relative}: </head> pertama harus mendahului <body>`);
  if (html.indexOf('<style id="cad-tugas-style">') > kepala) throw new Error(`${relative}: CSS kartu tugas CAD harus di <head> halaman, bukan di body/string JS (scripts/cad-modul/bangun-modul-1.py)`);
  for (const kelas of [".berkas-row{", ".berkas-input{", ".nilai-input{", ".tugas-gambar{"]) {
    if (!html.slice(0, kepala).includes(kelas)) throw new Error(`${relative}: ${kelas} tidak ada di <head> halaman`);
  }
}

// "Jumlah Kehadiran"/"Jumlah Absen" tab Hasil mengikuti status tabel (scripts/samakan-absen-hasil.mjs):
// Hadir = punya poin (Tepat Waktu atau Terlambat), Absen = tanpa poin + jadwal berakhir (= Bolos), akun
// simulasi tidak dihitung. Blok bertanda dijalankan di sandbox dengan roster rekaan.
function periksaStatistikAbsen(html, relative) {
  const m = html.match(/  \/\/ SAMAKAN-ABSEN-HASIL BEGIN[^\n]*\n([^]*?)  \/\/ SAMAKAN-ABSEN-HASIL END[^\n]*\n/);
  if (!m || (html.match(/SAMAKAN-ABSEN-HASIL BEGIN/g) || []).length !== 1) throw new Error(`${relative}: tepat satu blok SAMAKAN-ABSEN-HASIL diperlukan; run node scripts/samakan-absen-hasil.mjs`);
  if (!m[0].includes("BEGIN v2")) throw new Error(`${relative}: blok SAMAKAN-ABSEN-HASIL bukan v2 (Terlambat harus Hadir); run node scripts/samakan-absen-hasil.mjs`);
  const hitung = (roster, jadwalBerakhir) => {
    const kunjungan = { A: { points: 5, timestamp: "tepat" }, B: { points: 3, timestamp: "telat" }, C: { points: 0, timestamp: "tepat" }, SIM: { points: 0, timestamp: "tepat" } };
    return new Function("masterStudents", "visitMap", "schedEnded", "isSimulasiNim", "isLate", m[1] + "\nreturn [hadir, absen].join('/');")(
      roster.map((nim) => ({ nim })), kunjungan, jadwalBerakhir, (nim) => nim === "SIM", (t) => t === "telat");
  };
  // A tepat waktu, B terlambat (keduanya Hadir), C 0 poin pernah akses, D tidak pernah akses, SIM akun simulasi.
  for (const [berakhir, harapan] of [[false, "2/0"], [true, "2/2"]]) {
    const dengan = hitung(["A", "B", "C", "D", "SIM"], berakhir);
    if (dengan !== harapan) throw new Error(`${relative}: statistik Hadir/Absen ${dengan} untuk jadwal ${berakhir ? "berakhir" : "aktif"}, harusnya ${harapan} (Terlambat = Hadir; Absen = Bolos; akun simulasi tidak dihitung)`);
  }
}

// Blok "Cara hitung nilai & bobot Sub-CPMK" (details#obeInfo) di halaman UTS/UAS: total bobot dan
// pasangan Sub-CPMK/bobot harus sama dengan berkas asesmen SIA (<Kursus>/Attributes/Asesmen-*.json).
// 12 Okt 2026: Sisken UTS/UAS dan TTL UTS membawa tabel salinan lama (scripts/bobot-ujian-obe.mjs).
function periksaBobotUjian(html, relative) {
  const kursus = relative.split("/")[0];
  const jenis = /UTS\.html$/.test(relative) ? "uts" : "uas";
  const dir = path.join(root, kursus, "Attributes");
  const berkas = fs.existsSync(dir) ? fs.readdirSync(dir).find((n) => /^Asesmen-.*\.json$/.test(n)) : null;
  if (!berkas) throw new Error(`${relative}: berkas asesmen ${kursus}/Attributes/Asesmen-*.json tidak ditemukan`);
  const a = JSON.parse(fs.readFileSync(path.join(dir, berkas), "utf8"));
  const sia = {};
  for (const sc of a.sub_cpmk) { const b = (sc.bobot || {})[jenis] || 0; if (b) sia[sc.kode.replace("Sub-CPMK ", "")] = b; }
  const blok = (html.match(/<details[^>]*id="obeInfo"[^]*?<\/details>/) || [])[0];
  if (!blok) throw new Error(`${relative}: blok details#obeInfo (bobot Sub-CPMK) tidak ditemukan`);
  const tot = (blok.match(/total bobot Σ <b>(\d+)%<\/b>/) || [])[1];
  if (Number(tot) !== a.asesmen.total_per_komponen[jenis]) throw new Error(`${relative}: total bobot ${tot}% di blok obeInfo, berkas asesmen SIA ${a.asesmen.total_per_komponen[jenis]}%; run node scripts/bobot-ujian-obe.mjs`);
  const baris = [...blok.matchAll(/<tr><td style="padding:2px 0">([\d.]+)<\/td><td align="right" style="padding:2px 0">(\d+)%<\/td>/g)].map((m) => [m[1], Number(m[2])]);
  const halaman = Object.fromEntries(baris);
  const beda = [...new Set([...Object.keys(halaman), ...Object.keys(sia)])].filter((k) => halaman[k] !== sia[k]);
  if (beda.length || baris.length !== Object.keys(sia).length) throw new Error(`${relative}: tabel bobot Sub-CPMK tidak sama dengan berkas asesmen SIA (beda: ${beda.join(", ") || "jumlah baris"}); run node scripts/bobot-ujian-obe.mjs`);
}

// Keaktifan di kelas (scripts/keaktifan-kelas.mjs, 13 Okt 2026): percobaan CAD Modul 1 lalu diterapkan
// ke SEMUA halaman modul. Setiap halaman modul wajib memuat blok lengkap dengan kunci kursus RTDB yang
// sama dengan DB_PATH-nya; fungsi murni penerapan bonus diuji di sandbox. DATA v7 / CSS v4 (dosen, 29 Okt
// 2026): papan hanya memuat mahasiswa yang dicentang di pertemuan INI — diuji lewat ujiKartuKeaktifan.
function periksaKeaktifanKelas(html, relative) {
  const hit = (t) => html.split(t).length - 1;
  for (const t of ["KEAKTIFAN-KELAS:CSS v4", "KEAKTIFAN-KELAS:KARTU BEGIN v1", "KEAKTIFAN-KELAS:DATA BEGIN v7", "// KEAKTIFAN-KELAS:DATA END v7\n", ".kartu-aktif .ka-jumlah.ka-nol{", 'id="aktifList"', 'id="baris-keaktifan"', "const _bonusAktif =", 'data-nim="${escH(String(s.nim))}"']) {
    if (hit(t) !== 1) throw new Error(`${relative}: penanda keaktifan ${t} muncul ${hit(t)}x, harusnya 1; run node scripts/keaktifan-kelas.mjs`);
  }
  if (hit("🔥 Keaktifan kelas: <strong>+") > 1) throw new Error(`${relative}: baris keaktifan di ringkasan ekspor muncul lebih dari sekali`);
  if (hit("latestVisitors=_keaktifanTerapkan(") < 1 || /latestVisitors\s*=\s*data \? Object\.values\(data\) : \[\];/.test(html)) {
    throw new Error(`${relative}: data kunjungan harus melewati _keaktifanTerapkan agar bonus keaktifan ikut tabel/Top Skor/statistik`);
  }
  const db = html.match(/const DB_PATH = `visitors\/([^/`]+)\/\$\{MODULE_ID\}`;/);
  let kursus = db ? db[1] : null;
  if (kursus === "${COURSE_ID}") kursus = (html.match(/const COURSE_ID\s*=\s*['"]([a-z0-9_]+)['"]/) || [])[1] || null;
  if (!kursus || hit(`const KEAKTIFAN_KURSUS = '${kursus}';`) !== 1) throw new Error(`${relative}: KEAKTIFAN_KURSUS harus sama dengan kursus DB_PATH (${kursus})`);
  // v5 (13 Okt 2026): parameter ke-6 opsional `batas` (default = total) untuk aturan forum 2 poin.
  const kepala = "function keaktifanTerapkanMurni(list, modul, roster, total, isSim, batas) {";
  const iAwal = html.indexOf(kepala);
  const iAkhir = iAwal < 0 ? -1 : html.indexOf("\n}\n", iAwal);
  if (iAwal < 0 || iAkhir < 0) throw new Error(`${relative}: fungsi keaktifanTerapkanMurni tidak ditemukan`);
  const terapkan = new Function("KEAKTIFAN_BONUS_FRAKSI", html.slice(iAwal, iAkhir + 3) + "return keaktifanTerapkanMurni;")(0.1);
  const W = "2026-10-13T12:40:00.000Z";
  const roster = [{ nim: "1", nama: "A" }, { nim: "2", nama: "B" }, { nim: "3", nama: "C" }, { nim: "41399999901", nama: "SIM" }];
  const modulAktif = { mhs_1: { aktif: true, waktu: W }, mhs_3: { aktif: true, waktu: W }, mhs_41399999901: { aktif: true, waktu: W }, mhs_9: { aktif: true, waktu: W } };
  const daftar = [{ nim: "1", role: "student", points: 48 }, { nim: "2", role: "student", points: 20 }, { nim: "DOSEN", role: "dosen" }];
  const out = terapkan(daftar, modulAktif, roster, 50, (n) => n === "41399999901");
  const cari = (nim) => out.find((v) => v && String(v.nim) === nim);
  const salah = [];
  if (cari("1").points !== 50 || cari("1").poinTanpaKeaktifan !== 48 || cari("1").aktifKelas !== true) salah.push("48+5 harus dibatasi 50");
  if (cari("2").points !== 20 || cari("2").aktifKelas) salah.push("tanpa centang poin tetap");
  if (!cari("3") || cari("3").points !== 5 || cari("3").tanpaKunjungan !== true || cari("3").nama !== "C") salah.push("dicentang tanpa kunjungan harus tampil dengan 5 poin");
  if (cari("41399999901") || cari("9")) salah.push("akun simulasi / NIM di luar roster tidak boleh ditambahkan");
  if (cari("DOSEN").points !== undefined) salah.push("record dosen tidak boleh diubah");
  if (daftar[0].points !== 48) salah.push("data mentah tidak boleh diubah di tempat");
  const dua = terapkan([{ nim: "1", role: "student", points: 40 }], { mhs_1: { aktif: true, waktu: W } }, roster, 50, () => false);
  if (dua[0].points !== 45) salah.push("40+5 harus 45 (+10 nilai)");
  // v5: batas eksplisit (aturan forum 2 poin: total - 2 = 48); batas null/undefined = total.
  const tiga = terapkan([{ nim: "1", role: "student", points: 46 }], { mhs_1: { aktif: true, waktu: W }, mhs_3: { aktif: true, waktu: W } }, roster, 50, () => false, 48);
  if (tiga[0].points !== 48 || !tiga.find((v) => v.nim === "3" && v.points === 5)) salah.push("batas 48: 46+5 harus 48, dicentang tanpa kunjungan 5");
  if (terapkan([{ nim: "1", role: "student", points: 48 }], { mhs_1: { aktif: true, waktu: W } }, roster, 50, () => false, null)[0].points !== 50) salah.push("batas null harus = total");
  if (salah.length) throw new Error(`${relative}: keaktifanTerapkanMurni salah: ${salah.join("; ")}`);
  ujiKartuKeaktifan(html, relative);
}

// Papan "Keaktifan di Kelas" (KEAKTIFAN-KELAS:DATA v6, opsi 1 dosen 13 Okt 2026): _keaktifanKartu
// halaman dijalankan dengan DOM tiruan. Daftar = semua mahasiswa roster yang pernah dicentang di
// kursus (tanpa akun simulasi / NIM luar roster), urut nama; pil = bonus pertemuan INI saja
// ("+5 Poin" bila dicentang di pertemuan ini, "—" redup bila tidak — bukan total sekursus);
// jumlah pertemuan aktif sekursus + totalnya ada di tooltip; kaki papan tidak menyiratkan pil = total.
function ujiKartuKeaktifan(html, relative) {
  const potong = (kepala, akhir) => {
    const a = html.indexOf(kepala);
    const z = a < 0 ? -1 : html.indexOf(akhir, a);
    if (a < 0 || z < 0 || html.indexOf(kepala, a + 1) >= 0) throw new Error(`${relative}: ${kepala} tidak ditemukan tepat sekali (KEAKTIFAN-KELAS:DATA v7); run node scripts/keaktifan-kelas.mjs`);
    return html.slice(a, z + akhir.length);
  };
  const sumber = potong("function _keaktifanFmt(n) {", "\n") + potong("function _keaktifanAktif(nim) {", "\n") + potong("function _keaktifanKartu() {", "\n}\n");
  const W = "2026-10-13T12:40:00.000Z";
  const kursusNode = {
    "pertemuan-1": { mhs_2: { aktif: true, waktu: W }, mhs_3: { aktif: true, waktu: W }, mhs_41399999901: { aktif: true, waktu: W }, mhs_9: { aktif: true, waktu: W } },
    "pertemuan-2": { mhs_2: { aktif: true, waktu: W }, mhs_1: { aktif: false, waktu: W } },
    // mhs_9 = NIM di luar roster (mis. mahasiswa keluar sesudah dicentang): tidak boleh ikut angka "pertemuan ini".
    "pertemuan-3": { mhs_3: { aktif: true, waktu: W }, mhs_4: { aktif: true, waktu: W }, mhs_41399999901: { aktif: true, waktu: W }, mhs_1: { aktif: false, waktu: W }, mhs_9: { aktif: true, waktu: W } },
  };
  const roster = [{ nim: "1", nama: "Ani" }, { nim: "2", nama: "Budi" }, { nim: "3", nama: "Citra" }, { nim: "4", nama: "Agus" }, { nim: "41399999901", nama: "Simulasi" }];
  const papan = (modulId) => {
    const el = { innerHTML: "" };
    const doc = { getElementById: (x) => (x === "aktifList" ? el : null) };
    const esc = (x) => String(x).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
    new Function("document", "masterStudents", "_keaktifanKursus", "_keaktifanModul", "isSimulasiNim", "escH", "_keaktifanTotal", "KEAKTIFAN_BONUS_FRAKSI",
      sumber + "return _keaktifanKartu;")(doc, roster, kursusNode, kursusNode[modulId] || {}, (n) => String(n) === "41399999901", esc, () => 50, 0.1)();
    const [daftar, kaki] = el.innerHTML.split('<div class="ka-kaki">');
    const baris = daftar.split('<div class="ka-baris">').slice(1).map((b) => {
      const pil = (b.match(/<span class="ka-jumlah[^"]*"[\s\S]*$/) || [""])[0];
      return {
        nama: (b.match(/text-overflow:ellipsis;">([^<]*)</) || [])[1],
        kelas: (pil.match(/^<span class="([^"]*)"/) || [])[1],
        judul: (pil.match(/ title="([^"]*)"/) || [])[1] || "",
        nTampak: (b.match(/<span class="ka-n"> · (\d+) pertemuan aktif<\/span>/) || [])[1],
        tampak: pil.replace(/<span class="ka-sr">[\s\S]*?<\/span>/g, "").replace(/<[^>]*>/g, "").trim(),
      };
    });
    return { baris, kaki: kaki || "", isi: el.innerHTML };
  };
  const salah = [];
  // v7 (permintaan dosen 29 Okt 2026): papan hanya memuat mahasiswa yang dicentang di pertemuan INI.
  const p3 = papan("pertemuan-3");
  if (p3.baris.map((b) => b.nama).join(",") !== "Agus,Citra") salah.push(`pertemuan 3: daftar harus Agus,Citra (hanya yang dicentang di pertemuan ini; urut nama, tanpa simulasi/NIM luar roster), dapat ${p3.baris.map((b) => b.nama).join(",")}`);
  const harap = { Agus: 1, Citra: 2 };
  for (const b of p3.baris) {
    const n = harap[b.nama];
    if (!n) continue;
    if (b.tampak !== "+5 Poin" || b.kelas !== "ka-jumlah") salah.push(`${b.nama} aktif di pertemuan ini: pil harus "+5 Poin" (dapat "${b.tampak}", kelas ${b.kelas})`);
    if (b.nTampak !== String(n)) salah.push(`${b.nama}: jumlah pertemuan aktif sekursus (${n}) harus tampak di samping NIM untuk ponsel (dapat ${b.nTampak})`);
    if (!b.judul.includes(`Aktif di ${n} pertemuan kursus ini (total +${n * 5} poin)`)) salah.push(`${b.nama}: tooltip harus memuat jumlah pertemuan aktif sekursus (${n}) dan totalnya (dapat "${b.judul}")`);
  }
  if (!/^<b[^>]*>2<\/b> mahasiswa aktif di pertemuan ini/.test(p3.kaki)) salah.push("kaki papan harus menyebut 2 mahasiswa aktif di pertemuan ini (tanpa akun simulasi/NIM luar roster)");
  if (!p3.kaki.includes("pil = bonus pertemuan ini")) salah.push('kaki papan harus menjelaskan "pil = bonus pertemuan ini"');
  // Pertemuan tanpa centang: papan kosong dengan pesan; pertemuan 2: hanya Budi.
  const p4 = papan("pertemuan-4");
  if (p4.baris.length !== 0 || !p4.isi.includes("Belum ada mahasiswa yang dicentang aktif di pertemuan ini")) salah.push("pertemuan tanpa centang: papan harus kosong dengan pesan \"Belum ada mahasiswa yang dicentang aktif di pertemuan ini\"");
  const p2 = papan("pertemuan-2");
  if (p2.baris.map((b) => b.nama + "=" + b.tampak).join(",") !== "Budi=+5 Poin") salah.push(`pertemuan 2: papan harus hanya Budi=+5 Poin (dapat ${p2.baris.map((b) => b.nama + "=" + b.tampak).join(",")})`);
  if (salah.length) throw new Error(`${relative}: papan Keaktifan di Kelas (pil bonus pertemuan ini) salah: ${salah.join("; ")}; run node scripts/keaktifan-kelas.mjs`);
}

// Forum 2 poin (scripts/forum-poin.mjs, kontrak dosen 13 Okt 2026): modul yang dibuka sejak
// FORUM_POIN_MULAI memakai tugas x48/50 + keaktifan (batas 48) + forum 2 x pengali; modul lain aturan
// lama persis. Setiap halaman modul wajib memuat semua penanda, kunci kursus = DB_PATH, dan fungsi
// murninya diuji di sandbox dengan contoh kontrak. DATA v3 (amandemen 13 Okt 2026, identik backend
// _aturanForumUntuk): waktu buka dari jadwal MENTAH (cermin _moduleOpenMs = _normalizeModuleScheduleWib
// halaman) dan modul yang sudah DIKERJAKAN mahasiswa (bukan simulasi/dosen) sebelum FORUM_POIN_MULAI —
// bukti poinPertama/pointTimestamp tulisan server, ISO berzona; bukan `timestamp` kunjungan (login
// pra-buka, tanaman klien tanpa auth) — tetap aturan lama (cermin _adaPengerjaanSebelumForum); alasan
// klaim 'dicabut' ditampilkan dan di-cache seperti 'kurang' (ujiRuntimeForumPoin).
const FORUM_POIN_PENANDA = [["FORUM-POIN:CSS v1", 1], ['data-forum-poin="panel v1"', 1], ['data-forum-poin="baris v1"', 1], ["FORUM-POIN:SKOR v1", 1],
  ["FORUM-POIN:DATA BEGIN v4", 1], ["FORUM-POIN:DATA END v4", 1], ["window._forumRingkasEkspor(", 1], ['id="forumPoinStatus"', 1], ['id="baris-forum"', 1], ['id="scoreForum"', 1],
  ["const FORUM_POIN = 2;", 1], ["httpsCallable(_functions, 'klaimPoinForum')", 1],
  ["onValue(ref(db, 'forum/' + FORUM_KURSUS + '/' + MODULE_ID)", 1], ["onValue(ref(db, SCHEDULE_PATH), (snap) => {\n  const v = snap.val();\n  _forumJadwalMentah", 1],
  ["onValue(ref(db, DB_PATH), (snap) => {\n  _forumPengerjaanLama = forumPengerjaanLamaMurni(snap.val(), isSimulasiNim);", 1]];
// Batas khusus per kursus (identik backend functions/index.js FORUM_POIN_MULAI_KURSUS).
const FORUM_POIN_MULAI_KURSUS = { pemodelan_cad: "2026-10-12T12:00:00+07:00" };
const FORUM_POIN_MULAI_BAWAAN_BARIS = "const FORUM_POIN_MULAI = '2026-10-15T00:00:00+07:00';";
let forumPoinHalaman = 0;
let forumPoinContoh = null;
function periksaForumPoin(html, relative) {
  const hit = (t) => html.split(t).length - 1;
  const saran = "; run node scripts/forum-poin.mjs";
  for (const [t, n] of FORUM_POIN_PENANDA) if (hit(t) !== n) throw new Error(`${relative}: penanda forum 2 poin ${t} muncul ${hit(t)}x, harusnya ${n}${saran}`);
  const db = html.match(/const DB_PATH = `visitors\/([^/`]+)\/\$\{MODULE_ID\}`;/);
  let kursus = db ? db[1] : null;
  if (kursus === "${COURSE_ID}") kursus = (html.match(/const COURSE_ID\s*=\s*['"]([a-z0-9_]+)['"]/) || [])[1] || null;
  if (!kursus || hit(`const FORUM_KURSUS = '${kursus}';`) !== 1) throw new Error(`${relative}: FORUM_KURSUS harus sama dengan kursus DB_PATH (${kursus})${saran}`);
  // v4: batas per kursus (Pemodelan CAD mulai Pertemuan 5, sama dengan backend FORUM_POIN_MULAI_KURSUS).
  const mulaiHarus = FORUM_POIN_MULAI_KURSUS[kursus] || "2026-10-15T00:00:00+07:00";
  if (hit(`const FORUM_POIN_MULAI = '${mulaiHarus}';`) !== 1) throw new Error(`${relative}: FORUM_POIN_MULAI harus ${mulaiHarus} untuk ${kursus}${saran}`);
  // Jangkar toleran versi KEAKTIFAN-KELAS (v5+; versinya sendiri diwajibkan periksaKeaktifanKelas):
  // blok forum hanya butuh keaktifanTerapkanMurni(…, batas) dan _keaktifanHitung -> window._forumPipa.
  if ((html.match(/\/\/ KEAKTIFAN-KELAS:DATA END v\d+\n\/\/ FORUM-POIN:DATA BEGIN v4/g) || []).length !== 1) throw new Error(`${relative}: blok FORUM-POIN:DATA harus tepat sesudah KEAKTIFAN-KELAS:DATA END${saran}`);
  if (hit("function _keaktifanHitung() {\n  if (typeof window._forumPipa === 'function') {") !== 1) throw new Error(`${relative}: _keaktifanHitung harus memakai window._forumPipa (KEAKTIFAN-KELAS:DATA v5+)${saran}`);
  const aData = html.indexOf("// FORUM-POIN:DATA BEGIN v4"), zData = html.indexOf("// FORUM-POIN:DATA END v4");
  const data = html.slice(aData, zData);
  // v2+: aturan tidak lagi dari currentSchedule yang dinormalisasi halaman (jadwal mentah + kunjungan).
  if (data.includes("currentSchedule")) throw new Error(`${relative}: blok FORUM-POIN:DATA v4 tidak boleh membaca currentSchedule (aturan dari jadwal mentah + kunjungan)${saran}`);
  for (const t of ["h.alasan === 'dicabut'", "Poin forum dicabut dosen — perbaiki/ubah jawaban forum lalu simpan untuk dinilai ulang", "st.hasil.alasan === 'kurang' || st.hasil.alasan === 'dicabut'", "bagian.push(_forumAlasanEkspor());"]) {
    if (!data.includes(t)) throw new Error(`${relative}: blok FORUM-POIN:DATA v4 tidak memuat ${t} (alasan 'dicabut')${saran}`);
  }
  for (const t of ["window.addEventListener('progres-modul:diterapkan'", "window.addEventListener('progres-modul:forum-tersimpan'"]) {
    if (data.split(t).length !== 2) throw new Error(`${relative}: blok FORUM-POIN:DATA harus mendengarkan ${t} tepat sekali (klaim sesudah progres diterapkan / forum tersimpan)${saran}`);
  }
  if (/saveModulForum|PENJAGA-FORUM/.test(data)) throw new Error(`${relative}: blok FORUM-POIN:DATA tidak boleh mengirim forum (saveModulForum milik PROGRES-MODUL)`);
  // updateScore: rumus lama dipertahankan apa adanya sebagai cabang aturan lama.
  const iSkor = html.indexOf("// FORUM-POIN:SKOR v1");
  const fUS = html.lastIndexOf("function updateScore(", iSkor);
  if (fUS < 0 || iSkor - fUS > 1500 || html.slice(fUS, iSkor).includes("\n}\n")) throw new Error(`${relative}: FORUM-POIN:SKOR harus di dalam updateScore${saran}`);
  if (!/\n[ \t]*const _forumTotal = \(typeof window\._forumSkorSaya === 'function'\) \? window\._forumSkorSaya\(mc \+ \w+ \+ \w+, _bonusAktif\) : null;\n[ \t]*const total = _forumTotal !== null \? _forumTotal : Math\.min\(mc \+ \w+ \+ \w+ \+ _bonusAktif, [^\n]*\);\n/.test(html.slice(iSkor, iSkor + 800))) {
    throw new Error(`${relative}: updateScore harus memakai _forumSkorSaya dengan rumus keaktifan lama sebagai cabang aturan lama${saran}`);
  }
  // Fungsi murni: dari FORUM_POIN_MULAI sampai sebelum keadaan runtime.
  const aMurni = data.indexOf("const FORUM_POIN_MULAI = "), zMurni = data.indexOf("let _forumModul = {};");
  if (aMurni < 0 || zMurni < aMurni) throw new Error(`${relative}: fungsi murni FORUM-POIN tidak ditemukan${saran}`);
  const f = new Function(data.slice(aMurni, zMurni).replace(/const FORUM_POIN_MULAI = '[^']+';/, FORUM_POIN_MULAI_BAWAAN_BARIS) + "return { forumAturanBaruMurni, forumBukaMsMurni, forumPengerjaanLamaMurni, forumPoinRekMurni, forumSkorMurni, forumTerapkanMurni };")();
  if (FORUM_POIN_MULAI_KURSUS[kursus]) {
    // Batas kursus sendiri: jadwal CAD P5 (buka 12 Okt 23:59 WIB) baru, P4 (5 Okt) lama.
    const fk = new Function(data.slice(aMurni, zMurni) + "return forumAturanBaruMurni;")();
    if (fk({ due: "2026-10-19T23:59", duration: 7, start: "2026-10-12T16:59:00.000Z" }, false) !== true || fk({ due: "2026-10-12T23:59", duration: 7, start: "2026-10-05T16:59:00.000Z" }, false) !== false) {
      throw new Error(`${relative}: batas forum kursus ${kursus} tidak berlaku (P5 baru, P4 lama)${saran}`);
    }
  }
  const kepala = "function keaktifanTerapkanMurni(list, modul, roster, total, isSim, batas) {";
  const iK = html.indexOf(kepala);
  const aktifMurni = new Function("KEAKTIFAN_BONUS_FRAKSI", html.slice(iK, html.indexOf("\n}\n", iK) + 3) + "return keaktifanTerapkanMurni;")(0.1);
  const salah = [];
  const dekat = (a, b) => typeof a === "number" && Math.abs(a - b) < 1e-9;
  // Aktivasi per tanggal buka (start ISO).
  for (const [jadwal, harap] of [[null, false], [{}, false], [{ start: "bukan tanggal" }, false], [{ start: "2026-10-14T16:59:59.999Z" }, false],
    [{ start: "2026-10-14T17:00:00.000Z" }, true], [{ start: "2026-10-15T00:00:00+07:00" }, true], [{ start: "2026-10-20T08:00:00.000Z", end: "2026-10-27T08:00:00.000Z" }, true]]) {
    if (f.forumAturanBaruMurni(jadwal) !== harap) salah.push(`aktivasi ${JSON.stringify(jadwal)} harus ${harap}`);
  }
  // v2: waktu buka dari jadwal mentah seperti backend _moduleOpenMs (due WIB - duration hari bila sah).
  for (const [jadwal, harap] of [
    [{ start: "2026-10-01T00:00:00.000Z", due: "2026-10-22T23:59", duration: 7 }, true],     // start lama, due-7 hari = 15 Okt 23:59 WIB
    [{ start: "2026-10-20T00:00:00.000Z", due: "2026-10-21T23:59", duration: 7 }, false],    // start baru, due-7 hari = 14 Okt 23:59 WIB
    [{ start: "2026-10-20T00:00:00.000Z", due: "2026-10-21T23:59" }, true],                   // tanpa duration -> start
    [{ start: "2026-10-01T00:00:00.000Z", due: "2026-10-21 23:59", duration: 7 }, false],    // due tidak sah -> start
    [{ start: "2026-10-01T00:00:00.000Z", due: "2026-10-22T23:59", duration: 0 }, false],    // duration 0 -> start
    [{ due: "2026-10-30T23:59", duration: 7 }, false],                                         // start wajib string (backend)
    [{ start: "", due: "2026-10-30T23:59", duration: 7 }, false],                            // start kosong -> NaN (backend !s.start)
    [{ start: 1792000000000, due: "2026-10-30T23:59", duration: 7 }, false],
    [{ start: "2026-10-08T00:00:00+07:00", due: "2026-10-22T00:00", duration: "7" }, true],
  ]) {
    if (f.forumAturanBaruMurni(jadwal, false) !== harap) salah.push(`aktivasi jadwal mentah ${JSON.stringify(jadwal)} harus ${harap}`);
  }
  // Cermin _normalizeModuleScheduleWib halaman: untuk jadwal ber-start string, waktu bukanya sama.
  {
    const iW = html.indexOf("function _wibStringToDate(value) {"), iN = html.indexOf("function _normalizeModuleScheduleWib(schedule) {");
    if (iW < 0 || iN < 0) throw new Error(`${relative}: _wibStringToDate/_normalizeModuleScheduleWib tidak ditemukan`);
    const norm = new Function(html.slice(iW, html.indexOf("\n}\n", iW) + 3) + html.slice(iN, html.indexOf("\n}\n", iN) + 3) + "return _normalizeModuleScheduleWib;")();
    for (const j of [{ start: "2026-10-01T00:00:00.000Z", due: "2026-10-22T23:59", duration: 7 }, { start: "2026-10-20T00:00:00.000Z", due: "2026-10-21T23:59" },
      { start: "2026-10-16T09:30:00.000Z" }, { start: "2026-10-01T00:00:00.000Z", due: "2026-10-21 23:59", duration: 7 }, { start: "2026-10-08T00:00:00+07:00", due: "2026-10-22T00:00", duration: "14" },
      { start: "2026-10-01T00:00:00.000Z", due: "2026-10-22T23:59", duration: -3 }]) {
      const a = Date.parse(norm(j).start), b = f.forumBukaMsMurni(j);
      if (a !== b) salah.push(`waktu buka ${JSON.stringify(j)}: halaman ${a} != forumBukaMsMurni ${b}`);
    }
  }
  // v3: PENGERJAAN mahasiswa sebelum FORUM_POIN_MULAI mengunci aturan lama (kunci mhs_*, role student,
  // bukan akun simulasi; poinPertama/pointTimestamp tulisan server, ISO berzona) — tabel ini identik
  // dengan uji backend _adaPengerjaanSebelumForum (scripts/verify-forum-poin.js butir 11).
  {
    const sim = (n) => String(n) === "41399999901";
    const LAMA = "2026-10-14T16:59:59.999Z", TEPAT = "2026-10-14T17:00:00.000Z", BARU = "2026-10-20T03:00:00.000Z";
    // Record kunjungan; `kerja` = waktu penilaian server (pointTimestamp), null = belum dikerjakan.
    const mhs = (nim, timestamp, kerja, lain) => Object.assign({ nama: "M", nim, role: "student", timestamp, lastVisit: timestamp, visitCount: 2,
      points: kerja ? 10 : 0, scoredQuestions: kerja ? "mc1" : "" }, kerja ? { pointTimestamp: kerja } : {}, lain || {});
    const kasus = [
      ["kosong", null, false], ["objek kosong", {}, false],
      ["dikerjakan 1 ms sebelum batas", { mhs_1: mhs("1", LAMA, LAMA) }, true],
      ["dikerjakan 8 Okt", { mhs_1: mhs("1", "2026-10-08T03:00:00.000Z", "2026-10-08T03:00:00.000Z") }, true],
      ["dikerjakan tepat batas", { mhs_1: mhs("1", TEPAT, TEPAT) }, false],
      ["dikerjakan sesudah batas", { mhs_1: mhs("1", BARU, BARU) }, false],
      ["poinPertama lama, pointTimestamp baru", { mhs_1: mhs("1", BARU, BARU, { poinPertama: "2026-10-10T03:00:00.000Z" }) }, true],
      ["poinPertama saja", { mhs_1: mhs("1", BARU, null, { poinPertama: LAMA }) }, true],
      ["poinPertama baru", { mhs_1: mhs("1", BARU, BARU, { poinPertama: "2026-10-16T03:00:00.000Z" }) }, false],
      ["campuran", { mhs_1: mhs("1", BARU, BARU), mhs_2: mhs("2", "2026-10-10T03:00:00.000Z", "2026-10-10T03:00:00.000Z") }, true],
      // timestamp/lastVisit (tulisan klien) tidak mengunci: login pra-buka, tanaman tanpa auth.
      ["login 13 Okt sebelum modul dibuka, tanpa pengerjaan", { mhs_1: mhs("1", "2026-10-13T03:00:00.000Z", null) }, false],
      ["tanaman timestamp/lastVisit lama", { mhs_1: mhs("1", "2020-01-01T00:00", null, { lastVisit: LAMA }) }, false],
      ["tanaman NIM palsu", { mhs_999: mhs("999", "2026-10-01T00:00:00.000Z", null) }, false],
      ["akun simulasi (kunci)", { mhs_41399999901: mhs("41399999901", LAMA, LAMA) }, false],
      ["akun simulasi (field nim)", { mhs_9: mhs("41399999901", LAMA, LAMA) }, false],
      ["kunci dosen", { dosen: mhs("DOSEN", LAMA, LAMA, { role: "dosen" }) }, false],
      ["role dosen", { mhs_1: mhs("1", LAMA, LAMA, { role: "dosen" }) }, false],
      ["role guest", { mhs_1: mhs("1", LAMA, LAMA, { role: "guest" }) }, false],
      ["tanpa role", { mhs_1: { points: 40, pointTimestamp: LAMA } }, false],
      ["kunci bukan mhs_", { dosen_x: mhs("1", LAMA, LAMA), guest_1: mhs("1", LAMA, LAMA) }, false],
      ["pointTimestamp angka", { mhs_1: mhs("1", LAMA, null, { pointTimestamp: Date.parse(LAMA) }) }, false],
      ["offset +07:00 sebelum batas", { mhs_1: mhs("1", LAMA, "2026-10-14T23:59:59+07:00") }, true],
      ["offset +07:00 tepat batas", { mhs_1: mhs("1", LAMA, "2026-10-15T00:00+07:00") }, false],
      ["tanpa detik, berzona", { mhs_1: mhs("1", LAMA, "2026-10-14T16:59Z") }, true],
      ["semua bentuk campuran", { mhs_41399999901: mhs("41399999901", LAMA, LAMA), dosen: mhs("DOSEN", LAMA, LAMA, { role: "dosen" }),
        mhs_1: mhs("1", BARU, BARU), mhs_2: mhs("2", "2026-10-10T03:00:00.000Z", "2026-10-10T03:00:00.000Z") }, true],
    ];
    // String tanpa zona / non-ISO / presisi berlebih diabaikan (hasil tidak bergantung zona waktu browser).
    for (const s of ["2026-10-14T20:00:00", "2026-10-14T20:00", "Oct 14 2026 20:00", "2026-10-14", "bukan tanggal", "2026-10-14 16:00:00Z", "2026-10-14T16:00:00.0000Z"]) {
      kasus.push([`diabaikan: ${s}`, { mhs_1: mhs("1", s, s, { poinPertama: s }) }, false]);
    }
    for (const [nama, data, harap] of kasus) {
      const r = f.forumPengerjaanLamaMurni(data, sim);
      if (r !== harap) salah.push(`pengerjaan lama "${nama}" = ${r}, harusnya ${harap}`);
    }
    const jBaru = { start: "2026-10-20T00:00:00.000Z", due: "2026-10-27T23:59", duration: 7 };
    if (f.forumAturanBaruMurni(jBaru, f.forumPengerjaanLamaMurni({ mhs_1: mhs("1", LAMA, LAMA) }, sim)) !== false) salah.push("start >= batas tetapi ada pengerjaan sebelum batas harus aturan lama");
    if (f.forumAturanBaruMurni(jBaru, f.forumPengerjaanLamaMurni({ mhs_1: mhs("1", BARU, BARU) }, sim)) !== true) salah.push("start >= batas tanpa pengerjaan lama harus aturan baru");
    if (f.forumAturanBaruMurni(jBaru, f.forumPengerjaanLamaMurni({ mhs_1: mhs("1", LAMA, null) }, sim)) !== true) salah.push("login lama tanpa pengerjaan tidak boleh mengunci aturan lama");
    if (f.forumAturanBaruMurni(jBaru, f.forumPengerjaanLamaMurni({ mhs_41399999901: mhs("41399999901", LAMA, LAMA), mhs_7: mhs("7", LAMA, LAMA, { role: "dosen" }) }, sim)) !== true) salah.push("pengerjaan lama akun simulasi/dosen tidak boleh mengunci aturan lama");
  }
  for (const [rec, harap] of [[null, 0], [{ pengali: 1, waktu: "x" }, 2], [{ pengali: 0.65, waktu: "x" }, 1.3], [{ pengali: 0 }, 0], [{ pengali: 1.5 }, 0], [{ waktu: "x" }, 0]]) {
    if (!dekat(f.forumPoinRekMurni(rec), harap)) salah.push(`poin forum ${JSON.stringify(rec)} harus ${harap}`);
  }
  // Contoh kontrak butir 4 (bilah skor): raw, bonus keaktifan, poin forum -> resmi.
  for (const [raw, bonus, forum, harap] of [[50, 0, 0, 48], [50, 0, 2, 50], [40, 0, 2, 40.4], [40, 5, 2, 45.4], [50, 0, 1.3, 49.3], [46, 5, 2, 50], [0, 0, 2, 2], [50, 5, 0, 48]]) {
    if (!dekat(f.forumSkorMurni(raw, bonus, forum, 50), harap)) salah.push(`forumSkorMurni(${raw}, ${bonus}, ${forum}) = ${f.forumSkorMurni(raw, bonus, forum, 50)}, harusnya ${harap}`);
  }
  // Daftar kunjungan (tabel Hasil/Top Skor/statistik).
  const W = "2026-10-20T03:00:00.000Z";
  const roster = ["A", "B", "C", "D", "E", "F", "G", "H", "I", "SIM"].map((nim) => ({ nim, nama: "Mhs " + nim }));
  const isSim = (n) => n === "SIM";
  const mentah = [["A", 50], ["B", 50], ["C", 40], ["D", 40], ["E", 50], ["F", 46], ["G", 0]].map(([nim, points]) => ({ nim, role: "student", points }));
  mentah.push({ nim: "DOSEN", role: "dosen", points: 7 });
  const salinan = JSON.stringify(mentah);
  const tepat = { pengali: 1, waktu: W };
  const forumNode = { mhs_B: tepat, mhs_C: tepat, mhs_D: tepat, mhs_E: { pengali: 0.65, waktu: W }, mhs_F: tepat, mhs_G: tepat, mhs_H: tepat, mhs_SIM: tepat, mhs_X: tepat };
  const aktifNode = { mhs_D: { aktif: true, waktu: W }, mhs_F: { aktif: true, waktu: W }, mhs_I: { aktif: true, waktu: W } };
  const baru = f.forumTerapkanMurni(mentah, forumNode, aktifNode, roster, 50, isSim, true, aktifMurni);
  const cari = (l, nim) => l.find((v) => v && String(v.nim) === nim);
  for (const [nim, harap] of [["A", 48], ["B", 50], ["C", 40.4], ["D", 45.4], ["E", 49.3], ["F", 50], ["G", 2], ["H", 2], ["I", 5]]) {
    const v = cari(baru, nim);
    if (!v || !dekat(v.points, harap)) salah.push(`aturan baru ${nim} = ${v && v.points}, harusnya ${harap}`);
  }
  if (!cari(baru, "H") || cari(baru, "H").tanpaKunjungan !== true) salah.push("poin forum tanpa kunjungan harus tampil (tanpaKunjungan)");
  if (cari(baru, "SIM") || cari(baru, "X")) salah.push("akun simulasi / NIM di luar roster tidak boleh ditambahkan");
  if (cari(baru, "DOSEN").points !== 7) salah.push("record dosen tidak boleh diubah");
  if (JSON.stringify(mentah) !== salinan) salah.push("data mentah tidak boleh diubah di tempat");
  // Aturan lama: hasil persis keaktifanTerapkanMurni 5 argumen (forum diabaikan, batas = total).
  const lama = f.forumTerapkanMurni(mentah, forumNode, aktifNode, roster, 50, isSim, false, aktifMurni);
  if (JSON.stringify(lama) !== JSON.stringify(aktifMurni(mentah, aktifNode, roster, 50, isSim))) salah.push("aturan lama harus sama persis dengan keaktifanTerapkanMurni 5 argumen");
  for (const [nim, harap] of [["A", 50], ["B", 50], ["D", 45], ["F", 50], ["G", 0], ["I", 5]]) {
    const v = cari(lama, nim);
    if (!v || v.points !== harap) salah.push(`aturan lama ${nim} = ${v && v.points}, harusnya ${harap}`);
  }
  if (cari(lama, "H")) salah.push("aturan lama: node forum tidak boleh menambah baris");
  if (salah.length) throw new Error(`${relative}: forum 2 poin salah: ${salah.join("; ")}${saran}`);
  forumPoinHalaman += 1;
  if (!forumPoinContoh) forumPoinContoh = { html, relative };
}

/**
 * Uji perilaku runtime blok FORUM-POIN:DATA v4 (satu halaman; blok DATA identik di 84 halaman kecuali
 * FORUM_KURSUS, dijaga penanda di atas) di sandbox node:vm dengan DOM/Firebase tiruan:
 *   - aturan dari jadwal MENTAH + data kunjungan mentah (belum diterima / ada pengerjaan lama -> lama;
 *     hanya simulasi/dosen lama atau login lama tanpa pengerjaan -> baru; jadwal due-duration
 *     menentukan waktu buka);
 *   - alasan klaim 'dicabut': teks panel, gerbang Export dan alert menyebut alasannya, hasil di-cache
 *     (progres diterapkan dengan teks sama tidak memanggil klaim lagi; event forum-tersimpan dan teks
 *     tersimpan yang berubah memanggil lagi); node milik sendiri hilang -> klaim sekali lagi.
 */
async function ujiRuntimeForumPoin() {
  if (!forumPoinContoh) throw new Error("ujiRuntimeForumPoin: tidak ada halaman contoh");
  const { html, relative } = forumPoinContoh;
  const data = html.slice(html.indexOf("// FORUM-POIN:DATA BEGIN v4"), html.indexOf("// FORUM-POIN:DATA END v4")).replace(/const FORUM_POIN_MULAI = '[^']+';/, FORUM_POIN_MULAI_BAWAAN_BARIS);
  const iK = html.indexOf("function keaktifanTerapkanMurni(");
  const keaktifan = html.slice(iK, html.indexOf("\n}\n", iK) + 3);
  const JALUR = { forum: "forum/k/pertemuan-3", jadwal: "settings/k/pertemuan-3/schedule", kunjungan: "visitors/k/pertemuan-3" };
  const kata = (n, awal) => Array.from({ length: n }, (_, i) => (awal || "kata") + i).join(" ");
  function buat(me, klaim) {
    const el = {};
    const elemen = (id, init) => (el[id] = Object.assign({ id, textContent: "", innerHTML: "", className: "", disabled: false, style: { display: "none" }, value: "",
      classList: { _s: new Set(), toggle(c, v) { if (v) this._s.add(c); else this._s.delete(c); } } }, init || {}));
    ["baris-forum", "scoreForum", "forumPoinStatus", "btn-score-export", "export-blocked-msg"].forEach((id) => elemen(id));
    ["fq1", "fq2", "fq3"].forEach((k, i) => elemen("ans-" + k, { value: kata(31, "w" + i) }));
    const pendengar = {}, dengar = {}, log = { klaim: 0, alert: [], ekspor: 0 };
    const sb = {
      console: { warn() {}, log() {} }, Date, Math, Number, String, JSON, Object, Set, Array, Promise, RegExp,
      MODULE_ID: "pertemuan-3", SCHEDULE_PATH: JALUR.jadwal, DB_PATH: JALUR.kunjungan, masterStudents: [{ nim: "1", nama: "A" }], _keaktifanModul: {},
      KEAKTIFAN_BONUS_FRAKSI: 0.1, isSimulasiNim: (n) => String(n) === "41399999901", escH: (x) => String(x).replace(/</g, "&lt;"),
      getIdentityLocal: () => me, _keaktifanTotal: () => 50, _keaktifanSegarkan: () => {}, _setBtnState: (b, ok) => { b.disabled = !ok; },
      ref: (_db, p) => p, db: {}, _functions: {},
      onValue: (p, cb) => { dengar[String(p).replace(/^forum\/[a-z0-9_]+\//, "forum/k/")] = cb; },
      httpsCallable: () => async () => { log.klaim += 1; return { data: klaim(log.klaim) }; },
      setInterval: () => 0, setTimeout: (fn) => { sb.__antre.push(fn); return 0; }, __antre: [], alert: (m) => log.alert.push(m),
      document: { getElementById: (id) => el[id] || null },
    };
    sb.window = sb;
    sb._sessionPinHash = "h".repeat(64); sb.MODUL_ID = "kursus-modul-3"; sb._previewMode = false;
    sb.addEventListener = (t, fn) => { (pendengar[t] = pendengar[t] || []).push(fn); };
    sb.checkExportReady = function () { el["btn-score-export"].disabled = false; el["export-blocked-msg"].textContent = "⚠ Link Google Drive belum diisi"; };
    sb.exportTugasHtml = function () { log.ekspor += 1; };
    vm.createContext(sb);
    vm.runInContext(keaktifan + "\n" + data, sb);
    const kirim = (t, detail) => (pendengar[t] || []).forEach((fn) => fn({ detail }));
    const tunggu = async () => { for (let i = 0; i < 6; i++) { await new Promise((r) => setImmediate(r)); while (sb.__antre.length) sb.__antre.shift()(); } };
    const snap = (jalur, v) => { if (!dengar[jalur]) throw new Error(`${relative}: blok FORUM-POIN:DATA v4 tidak berlangganan ${jalur}`); dengar[jalur]({ val: () => v }); };
    return { sb, el, log, kirim, tunggu, snap };
  }
  const salah = [];
  const MHS = { role: "student", nim: "1", nama: "A" };
  const jBaru = { start: "2026-10-20T00:00:00.000Z", due: "2026-10-27T23:59", duration: 7 };
  // Record kunjungan yang sudah dinilai server pada `timestamp` (pointTimestamp = poinPertama = timestamp).
  const kunj = (nim, timestamp, role) => ({ nama: "M", nim, role: role || "student", timestamp, lastVisit: timestamp, visitCount: 1, points: 50,
    scoredQuestions: "mc1", pointTimestamp: timestamp, poinPertama: timestamp });
  // Login tanpa pengerjaan (tanpa poin): hanya timestamp/lastVisit tulisan klien.
  const login = (nim, timestamp) => ({ nama: "M", nim, role: "student", timestamp, lastVisit: timestamp, visitCount: 1, points: 0, scoredQuestions: "" });
  const LAMA = "2026-10-10T03:00:00.000Z", BARU = "2026-10-20T03:00:00.000Z";
  // 1. Aturan dari jadwal mentah + kunjungan mentah (dosen melihat: tanpa klaim).
  {
    const t = buat({ role: "dosen", nama: "D" }, () => { throw new Error("dosen tidak boleh klaim"); });
    const pipa = () => t.sb._forumPipa([{ nim: "1", role: "student", points: 50 }])[0].points;
    t.snap(JALUR.jadwal, jBaru);
    if (pipa() !== 50) salah.push("data kunjungan belum diterima harus aturan lama");
    t.snap(JALUR.kunjungan, { mhs_1: kunj("1", BARU), mhs_2: kunj("2", LAMA) });
    if (pipa() !== 50) salah.push("start >= batas + pengerjaan mahasiswa sebelum batas harus aturan lama");
    t.snap(JALUR.kunjungan, { mhs_1: kunj("1", BARU), mhs_41399999901: kunj("41399999901", LAMA), mhs_3: kunj("3", LAMA, "dosen") });
    if (pipa() !== 48) salah.push("tanpa pengerjaan mahasiswa lama (simulasi/dosen diabaikan) harus aturan baru (50 -> 48)");
    t.snap(JALUR.kunjungan, { mhs_1: kunj("1", BARU), mhs_2: login("2", LAMA), mhs_999: login("999", "2020-01-01T00:00") });
    if (pipa() !== 48) salah.push("login sebelum batas tanpa pengerjaan / tanaman tidak boleh mengunci aturan lama (50 -> 48)");
    t.snap(JALUR.jadwal, { start: "2026-10-20T00:00:00.000Z", due: "2026-10-21T23:59", duration: 7 });
    if (pipa() !== 50) salah.push("waktu buka due - duration < batas harus aturan lama walau start >= batas");
    t.snap(JALUR.jadwal, null);
    if (pipa() !== 50) salah.push("tanpa jadwal harus aturan lama");
  }
  // 2. Mahasiswa, kunjungan lama: tidak klaim, bilah skor lama.
  {
    const t = buat(MHS, () => { throw new Error("aturan lama tidak boleh klaim"); });
    t.snap(JALUR.jadwal, jBaru); t.snap(JALUR.kunjungan, { mhs_2: kunj("2", LAMA) });
    await t.tunggu();
    if (t.sb._forumSkorSaya(50, 0) !== null) salah.push("bilah skor modul yang dikerjakan sebelum batas harus rumus lama (null)");
    if (t.log.klaim !== 0) salah.push("modul yang dikerjakan sebelum batas tidak boleh memanggil klaimPoinForum");
  }
  // 3. Alasan 'dicabut'.
  {
    let jawab = () => ({ aktif: true, forumPoin: 0, alasan: "dicabut" });
    const t = buat(MHS, (n) => jawab(n));
    t.snap(JALUR.jadwal, jBaru); t.snap(JALUR.kunjungan, { mhs_1: kunj("1", BARU) }); t.snap(JALUR.forum, {});
    const forum = { fq1: kata(31, "a"), fq2: kata(31, "b"), fq3: kata(31, "c") };
    t.kirim("progres-modul:diterapkan", { ok: true, progres: { forumAturan: true, forumPoin: 0, forumPengali: null, forum } });
    await t.tunggu();
    const nKlaim = t.log.klaim;
    if (nKlaim < 1) salah.push("klaim harus dipanggil sesudah progres diterapkan");
    if (!/Poin forum dicabut dosen — perbaiki\/ubah jawaban forum lalu simpan untuk dinilai ulang/.test(t.el.forumPoinStatus.innerHTML)) salah.push("panel Forum harus menampilkan alasan dicabut");
    if ((t.el.forumPoinStatus.innerHTML.match(/Poin forum/g) || []).length !== 1) salah.push(`panel Forum dicabut tidak boleh mengulang frasa "Poin forum" (${t.el.forumPoinStatus.innerHTML})`);
    t.sb.checkExportReady();
    const msg = t.el["export-blocked-msg"].textContent;
    if (!t.el["btn-score-export"].disabled || !/dicabut dosen/.test(msg) || !/Link Google Drive belum diisi/.test(msg) || (msg.match(/Forum diskusi/g) || []).length !== 1) salah.push(`gerbang Export harus menahan dan menyebut alasan dicabut sekali (${msg})`);
    t.sb.exportTugasHtml();
    if (t.log.ekspor !== 0 || !/dicabut dosen/.test(t.log.alert.join(" "))) salah.push("exportTugasHtml harus ditahan dengan alasan dicabut");
    t.kirim("progres-modul:diterapkan", { ok: true, progres: { forumAturan: true, forumPoin: 0, forumPengali: null, forum } });
    await t.tunggu();
    if (t.log.klaim !== nKlaim) salah.push("hasil 'dicabut' harus di-cache: progres dengan teks tersimpan sama tidak boleh memanggil klaim lagi");
    t.kirim("progres-modul:forum-tersimpan", { jawaban: forum });
    await t.tunggu();
    if (t.log.klaim !== nKlaim + 1) salah.push("event forum-tersimpan harus memanggil klaim lagi");
    jawab = () => ({ aktif: true, forumPoin: 2, pengali: 1, waktu: BARU, baru: true });
    t.kirim("progres-modul:diterapkan", { ok: true, progres: { forumAturan: true, forumPoin: 0, forumPengali: null, forum: Object.assign({}, forum, { fq1: kata(40, "z") }) } });
    await t.tunggu();
    if (t.log.klaim !== nKlaim + 2) salah.push("teks tersimpan berubah harus memanggil klaim lagi");
    if (t.sb._forumSkorSaya(50, 0) !== 50 || t.el["btn-score-export"].disabled) salah.push("klaim sukses sesudah dicabut harus memberi 2 poin dan membuka gerbang");
    // Node milik sendiri dicabut saat halaman terbuka -> klaim sekali lagi -> alasan dicabut tampil.
    jawab = () => ({ aktif: true, forumPoin: 0, alasan: "dicabut" });
    t.snap(JALUR.forum, { mhs_1: { pengali: 1, waktu: BARU } });
    t.snap(JALUR.forum, {});
    await t.tunggu();
    if (t.log.klaim !== nKlaim + 3 || !/Poin forum dicabut dosen/.test(t.el.forumPoinStatus.innerHTML)) salah.push("node forum sendiri hilang harus memicu klaim ulang dan menampilkan alasan dicabut");
    if (t.sb._forumSkorSaya(50, 0) !== 48) salah.push("sesudah dicabut bilah skor harus 48 (tanpa forum)");
  }
  if (salah.length) throw new Error(`${relative}: runtime forum 2 poin salah: ${salah.join("; ")}; run node scripts/forum-poin.mjs`);
}

// Praktik terbimbing 3 poin (scripts/praktik-poin.mjs, kontrak dosen 19 Okt 2026): 14 halaman modul CAD wajib
// memuat kartu unggah Bagian 09, baris bilah skor, dan blok DATA (sesudah HASIL-KEREN:DATA END, skrip modul
// yang sama dengan FORUM-POIN) persis keluaran injector (pasang idempoten); halaman kursus lain tanpa blok.
// Fungsi murni dan pembungkus _forumSkorSaya/_forumPipa/_forumRingkasEkspor diuji di sandbox
// (ujiRuntimePraktikPoin) dengan contoh kontrak Tugas 45 + Forum 2 + Praktik 3.
const PRAKTIK_PENANDA = ["PRAKTIK-POIN:CSS v1", 'data-praktik-poin="kartu v1"', 'data-praktik-poin="baris v1"', "PRAKTIK-POIN:DATA BEGIN v1",
  "PRAKTIK-POIN:DATA END v1", 'id="praktikKartu"', 'id="scorePraktik"', "PRAKTIK-POIN:MURNI BEGIN", "httpsCallable(_functions, 'unggahPraktik'"];
let praktikHalaman = 0;
let praktikContoh = null;
function periksaPraktikPoin(html, relative) {
  const hit = (t) => html.split(t).length - 1;
  const m = new RegExp(`^${PRAKTIK_FOLDER}/Modul/Modul-(\\d+)\\.html$`).exec(relative);
  if (!m) {
    for (const t of PRAKTIK_PENANDA) if (hit(t)) throw new Error(`${relative}: blok praktik terbimbing (${t}) hanya untuk modul Pemodelan CAD`);
    return;
  }
  const n = Number(m[1]);
  const saran = "; run node scripts/praktik-poin.mjs";
  for (const t of PRAKTIK_PENANDA) if (hit(t) !== 1) throw new Error(`${relative}: penanda praktik ${t} muncul ${hit(t)}x, harusnya 1${saran}`);
  if (hit(`const PRAKTIK_NOMOR = ${n};`) !== 1) throw new Error(`${relative}: PRAKTIK_NOMOR bukan ${n}${saran}`);
  if (hit(`const PRAKTIK_BERKRITERIA = ${PRAKTIK_BERKRITERIA.includes(n)};`) !== 1) throw new Error(`${relative}: PRAKTIK_BERKRITERIA tidak sesuai daftar BERKRITERIA${saran}`);
  if (hit(`const PRAKTIK_POIN_MULAI = '${PRAKTIK_MULAI}';`) !== 1) throw new Error(`${relative}: PRAKTIK_POIN_MULAI tidak sesuai${saran}`);
  const iHk = html.indexOf("// HASIL-KEREN:DATA END v");
  const iPr = html.indexOf("// PRAKTIK-POIN:DATA BEGIN v1");
  if (iHk < 0 || iPr < iHk || html.slice(iHk, iPr).split("\n").length !== 2) throw new Error(`${relative}: blok PRAKTIK-POIN:DATA harus tepat sesudah HASIL-KEREN:DATA END${saran}`);
  if (praktikPasang(html, n) !== html) throw new Error(`${relative}: blok praktik tidak sama dengan keluaran injector${saran}`);
  praktikHalaman += 1;
  if (n === 6) praktikContoh = { html, relative };
}

async function ujiRuntimePraktikPoin() {
  if (!praktikContoh) throw new Error("ujiRuntimePraktikPoin: halaman contoh CAD Modul 6 tidak ada");
  const { html, relative } = praktikContoh;
  const potong = (a, b) => html.slice(html.indexOf(a), html.indexOf(b));
  const forum = potong("// FORUM-POIN:DATA BEGIN v4", "// FORUM-POIN:DATA END v4").replace(/const FORUM_POIN_MULAI = '[^']+';/, FORUM_POIN_MULAI_BAWAAN_BARIS);
  const praktik = potong("// PRAKTIK-POIN:DATA BEGIN v1", "// PRAKTIK-POIN:DATA END v1");
  const iK = html.indexOf("function keaktifanTerapkanMurni(");
  const keaktifan = html.slice(iK, html.indexOf("\n}\n", iK) + 3);
  const salah = [];
  // Fungsi murni: contoh kontrak.
  {
    const sb = { Date, Math, Number, String, Object, Set, Array, RegExp, KEAKTIFAN_BONUS_FRAKSI: 0.1 };
    vm.createContext(sb);
    vm.runInContext(potong("const PRAKTIK_POIN = 3;", "// PRAKTIK-POIN:MURNI BEGIN") + potong("// PRAKTIK-POIN:MURNI BEGIN", "// PRAKTIK-POIN:MURNI END") + "\n" + keaktifan, sb);
    const kasus = [[[50, 0, 2, 3, 50], 50], [[50, 0, 2, 0, 50], 47], [[40, 0, 2, 3, 50], 41], [[40, 5, 2, 3, 50], 46], [[50, 0, 2, 1.95, 50], 48.95], [[0, 0, 2, 3, 50], 5], [[46, 5, 2, 3, 50], 50], [[50, 0, 0, 0, 50], 45]];
    for (const [arg, harap] of kasus) if (sb.praktikSkorMurni(...arg) !== harap) salah.push(`praktikSkorMurni(${arg}) = ${sb.praktikSkorMurni(...arg)}, harap ${harap}`);
    const isSim = (n) => String(n) === "41399999901";
    const roster = [{ nim: "1", nama: "A" }, { nim: "2", nama: "B" }, { nim: "41399999901", nama: "S" }];
    const rec = (p) => ({ waktu: "2026-10-21T03:00:00.000Z", pengali: p });
    const out = sb.praktikTerapkanMurni([{ nim: "1", role: "student", points: 40 }, { nim: "41399999901", role: "student", points: 50 }, { role: "dosen", points: 0 }],
      { mhs_1: rec(1) }, { mhs_1: { aktif: true } }, { mhs_1: rec(1), mhs_2: rec(0.65), mhs_41399999901: rec(1) }, roster, 50, isSim, sb.keaktifanTerapkanMurni);
    const poin = Object.fromEntries(out.filter((v) => v && v.nim).map((v) => [v.nim, v.points]));
    if (poin["1"] !== 46) salah.push(`tabel: raw 40 + aktif + forum + praktik harus 46 (dapat ${poin["1"]})`);
    if (poin["2"] !== 1.95) salah.push(`tabel: praktik terlambat tanpa kunjungan harus 1,95 (dapat ${poin["2"]})`);
    const iso = (s) => ({ mhs_1: { role: "student", nim: "1", poinPertama: s } });
    if (sb.praktikPengerjaanLamaMurni(iso("2026-10-18T10:00:00.000Z"), isSim) !== true) salah.push("pengerjaan 18 Okt harus mengunci aturan lama");
    if (sb.praktikPengerjaanLamaMurni(iso("2026-10-20T10:00:00.000Z"), isSim) !== false) salah.push("pengerjaan 20 Okt tidak mengunci");
    if (sb.praktikPengerjaanLamaMurni(iso("2026-10-18T10:00"), isSim) !== false) salah.push("waktu tanpa zona diabaikan");
    if (sb.praktikPengerjaanLamaMurni({ mhs_41399999901: { role: "student", nim: "41399999901", poinPertama: "2026-10-18T10:00:00.000Z" } }, isSim) !== false) salah.push("akun simulasi diabaikan");
    const buka = (s) => Date.parse(s);
    if (sb.praktikAturanKelasMurni(true, true, buka("2026-10-19T16:59:00Z"), false) !== true) salah.push("M6 (buka 19 Okt 23:59 WIB) harus aktif");
    if (sb.praktikAturanKelasMurni(true, true, buka("2026-10-12T16:59:00Z"), false) !== false) salah.push("M5 (buka 12 Okt) tidak aktif");
    if (sb.praktikAturanKelasMurni(false, true, buka("2026-10-26T16:59:00Z"), false) !== false) salah.push("modul tanpa kriteria tidak aktif");
    if (sb.praktikAturanKelasMurni(true, false, buka("2026-10-26T16:59:00Z"), false) !== false) salah.push("tanpa aturan forum tidak aktif");
    if (sb.praktikAturanKelasMurni(true, true, buka("2026-10-26T16:59:00Z"), null) !== false) salah.push("data kunjungan belum diterima: tidak aktif");
  }
  // Runtime: blok keaktifan + FORUM-POIN + PRAKTIK-POIN dalam satu konteks (DOM, Firebase, callable tiruan).
  function buat(me, jawabPraktik) {
    const el = {};
    const elemen = (id, init) => (el[id] = Object.assign({ id, textContent: "", innerHTML: "", className: "", disabled: false, style: { display: "none" }, value: "", files: [],
      _klik: [], addEventListener(t, fn) { if (t === "click") this._klik.push(fn); },
      classList: { _s: new Set(), toggle(c, v) { if (v) this._s.add(c); else this._s.delete(c); }, contains(c) { return this._s.has(c); } } }, init || {}));
    ["baris-forum", "scoreForum", "forumPoinStatus", "btn-score-export", "export-blocked-msg", "baris-praktik", "scorePraktik", "praktikKartu", "praktikPil", "praktikTeks",
      "praktikSyarat", "praktikBerkas", "praktikPilihPdf", "praktikFcstd", "praktikPdf", "praktikAksi", "praktikTombol", "praktikUlang", "praktikProgres", "praktikBar", "praktikPesan"].forEach((id) => elemen(id));
    ["fq1", "fq2", "fq3"].forEach((k) => elemen("ans-" + k, { value: "" }));
    const pendengar = {}, dengar = {}, log = { praktik: [] };
    const sb = {
      console: { warn() {}, log() {} }, Date, Math, Number, String, JSON, Object, Set, Array, Promise, RegExp, Uint8Array,
      MODULE_ID: "pertemuan-6", SCHEDULE_PATH: "settings/k/pertemuan-6/schedule", DB_PATH: "visitors/k/pertemuan-6", masterStudents: [{ nim: "1", nama: "A" }, { nim: "2", nama: "B" }], _keaktifanModul: {},
      KEAKTIFAN_BONUS_FRAKSI: 0.1, isSimulasiNim: (n) => String(n) === "41399999901", escH: (x) => String(x).replace(/</g, "&lt;"),
      getIdentityLocal: () => me, _keaktifanTotal: () => 50, _keaktifanSegarkan: () => {}, _setBtnState: (b, ok) => { b.disabled = !ok; },
      ref: (_db, p) => p, db: {}, _functions: {},
      onValue: (p, cb) => { const k = String(p).replace(/^(forum|praktik)\/[a-z0-9_]+\//, "$1/k/"); (dengar[k] = dengar[k] || []).push(cb); },
      httpsCallable: (_f, nama) => async (d) => {
        if (nama === "klaimPoinForum") return { data: { aktif: true, forumPoin: 0, alasan: "kurang", rincian: {} } };
        log.praktik.push(d);
        return { data: jawabPraktik(d, log.praktik.length) };
      },
      setInterval: () => 0, setTimeout: (fn) => { sb.__antre.push(fn); return 0; }, __antre: [], alert() {},
      FileReader: class { readAsDataURL(blob) { this.result = "data:application/octet-stream;base64," + blob.b64; this.onload(); } },
      crypto: { getRandomValues: (a) => { for (let i = 0; i < a.length; i++) a[i] = (i * 37 + log.praktik.length * 11) % 256; return a; } },
      document: { getElementById: (id) => el[id] || null },
    };
    sb.window = sb;
    sb._sessionPinHash = "h".repeat(64); sb.MODUL_ID = "pemodelan_cad-modul-6"; sb._previewMode = false;
    sb.addEventListener = (t, fn) => { (pendengar[t] = pendengar[t] || []).push(fn); };
    sb.checkExportReady = function () { el["btn-score-export"].disabled = false; };
    sb.exportTugasHtml = function () {};
    vm.createContext(sb);
    vm.runInContext(keaktifan + "\n" + forum + "\n" + praktik, sb);
    const kirim = (t, detail) => (pendengar[t] || []).forEach((fn) => fn({ detail }));
    const tunggu = async () => { for (let i = 0; i < 12; i++) { await new Promise((r) => setImmediate(r)); while (sb.__antre.length) sb.__antre.shift()(); } };
    const snap = (jalur, v) => { if (!dengar[jalur]) throw new Error(`${relative}: blok tidak berlangganan ${jalur}`); dengar[jalur].forEach((cb) => cb({ val: () => v })); };
    return { sb, el, log, kirim, tunggu, snap };
  }
  const J = { praktik: "praktik/k/pertemuan-6", forum: "forum/k/pertemuan-6", jadwal: "settings/k/pertemuan-6/schedule", kunjungan: "visitors/k/pertemuan-6" };
  const jM6 = { start: "2026-10-19T16:59:00.000Z", due: "2026-10-26T23:59", duration: 7 };
  const jM5 = { start: "2026-10-12T16:59:00.000Z", due: "2026-10-19T23:59", duration: 7 };
  const kunj = (nim, t, p) => ({ nama: "M", nim, role: "student", timestamp: t, lastVisit: t, visitCount: 1, points: p, scoredQuestions: "mc1", pointTimestamp: t, poinPertama: t });
  const rec = (p) => ({ waktu: "2026-10-21T03:00:00.000Z", pengali: p });
  // 1. Dosen: tabel Hasil memakai aturan praktik dari jadwal/kunjungan mentah.
  {
    const t = buat({ role: "dosen", nama: "D" }, () => { throw new Error("dosen tidak boleh unggah"); });
    const pipa = (list) => t.sb._forumPipa(list || [{ nim: "1", role: "student", points: 50 }]);
    t.snap(J.jadwal, jM6); t.snap(J.kunjungan, { mhs_1: kunj("1", "2026-10-20T03:00:00.000Z", 50) }); t.snap(J.forum, {}); t.snap(J.praktik, {});
    if (pipa()[0].points !== 45) salah.push(`M6 tanpa forum/praktik: 50 → 45 (dapat ${pipa()[0].points})`);
    t.snap(J.forum, { mhs_1: rec(1) }); t.snap(J.praktik, { mhs_1: rec(1), mhs_2: rec(1) });
    const o = pipa();
    if (o[0].points !== 50) salah.push(`M6 forum + praktik: 50 (dapat ${o[0].points})`);
    if (!o.some((v) => v.nim === "2" && v.points === 3 && v.tanpaKunjungan)) salah.push("praktik tanpa kunjungan harus tampil dengan 3 poin");
    if (t.el.praktikKartu.style.display !== "" || !/Tugas 45 \+ Forum 2 \+ Praktik 3/.test(t.el.praktikTeks.innerHTML)) salah.push("dosen: kartu praktik informatif harus tampil");
    if (t.el.praktikBerkas.style.display !== "none") salah.push("dosen tidak boleh melihat pilihan berkas");
    t.snap(J.jadwal, jM5);
    if (pipa()[0].points !== 50 || pipa()[0].poinPraktik !== undefined) salah.push("M5 (dibuka 12 Okt): aturan forum saja, node praktik diabaikan");
    if (t.el.praktikKartu.style.display !== "none") salah.push("M5: kartu praktik tersembunyi");
    t.snap(J.jadwal, jM6); t.snap(J.kunjungan, { mhs_1: kunj("1", "2026-10-18T03:00:00.000Z", 50) });
    if (pipa()[0].poinPraktik !== undefined) salah.push("dikerjakan sebelum 19 Okt: aturan praktik terkunci lama");
  }
  // 2. Mahasiswa: putusan server, bilah skor, unggah bertahap, ekspor.
  {
    const jawab = (d) => (d.ke < d.jumlah - 1 ? { ok: true, ke: d.ke, diterima: true }
      : { ok: true, aktif: true, lolos: d.jenis === "pdf", praktikPoin: d.jenis === "pdf" ? 3 : 0, pengali: d.jenis === "pdf" ? 1 : null, waktu: "2026-10-21T03:00:00.000Z",
        menunggu: d.jenis === "pdf" ? [] : ["pdf"], rincian: [{ id: "label", teks: "L", ok: true, info: "" }, { id: "pdf", teks: "PDF", ok: d.jenis === "pdf", info: "" }],
        berkas: { jenis: d.jenis, namaBerkas: d.namaBerkas, size: d.ukuran } });
    const t = buat({ role: "student", nim: "1", nama: "A" }, jawab);
    t.snap(J.jadwal, jM6); t.snap(J.kunjungan, { mhs_1: kunj("1", "2026-10-20T03:00:00.000Z", 50) }); t.snap(J.forum, {}); t.snap(J.praktik, {});
    const syarat = [{ id: "label", teks: "Nama dokumen" }, { id: "volume", teks: "Volume" }, { id: "pdf", teks: "PDF" }];
    t.kirim("progres-modul:diterapkan", { ok: true, progres: { forumAturan: true, forumPoin: 0, forumPengali: null, forum: {},
      praktikAturan: true, praktikPoin: 0, praktikPengali: null, praktikJenis: ["fcstd", "pdf"], praktikPotongBytes: 6291456, praktikMaksMB: { fcstd: 100, pdf: 20 },
      praktikSyarat: syarat, praktikBerkas: {}, praktikPeriksa: { lolos: false, rincian: [{ id: "volume", ok: false, info: "terbaca 468.000,00 mm³" }] } } });
    await t.tunggu();
    if (t.sb._forumSkorSaya(50, 0) !== 45) salah.push(`bilah skor M6 tanpa forum/praktik: 45 (dapat ${t.sb._forumSkorSaya(50, 0)})`);
    if (t.el["baris-praktik"].style.display !== "" || t.el.praktikKartu.style.display !== "") salah.push("mahasiswa: baris dan kartu praktik tampil");
    if (!/468\.000,00/.test(t.el.praktikSyarat.innerHTML) || !/❌/.test(t.el.praktikSyarat.innerHTML)) salah.push("hasil periksa per syarat harus tampil (❌ + angka terbaca)");
    if (t.el.praktikPilihPdf.style.display !== "") salah.push("Modul ber-PDF: pilihan PDF tampil");
    if (!/Latihan6_1\.FCStd/.test(t.el.praktikTeks.innerHTML)) salah.push("teks kartu menyebut nama berkas Latihan6_<NIM>.FCStd");
    const berkas = (nama, size) => ({ name: nama, size, slice: (a, b) => ({ b64: "QUJD", size: Math.min(b, size) - a }) });
    t.el.praktikFcstd.files = [berkas("Latihan6_1.FCStd", 7 * 1048576)];
    t.el.praktikPdf.files = [berkas("Latihan6_1.pdf", 300000)];
    t.el.praktikTombol._klik.forEach((fn) => fn());
    await t.tunggu();
    const panggil = t.log.praktik;
    if (panggil.length !== 3 || panggil[0].jumlah !== 2 || panggil[1].ke !== 1 || panggil[2].jenis !== "pdf" || panggil[0].sesi === panggil[2].sesi || panggil[0].pinHash !== "h".repeat(64)
      || panggil[0].modulId !== "pemodelan_cad-modul-6" || panggil[0].ukuran !== 7 * 1048576)
      salah.push(`unggah bertahap: 2 potongan .FCStd + 1 PDF dengan sesi berbeda (dapat ${JSON.stringify(panggil.map((x) => [x.jenis, x.ke, x.jumlah, x.sesi]))})`);
    if (!/Lolos/.test(t.el.praktikPesan.innerHTML) || t.sb._forumSkorSaya(50, 0) !== 48) salah.push(`sesudah lolos: pesan Lolos dan bilah skor 48 (dapat ${t.sb._forumSkorSaya(50, 0)}, pesan ${t.el.praktikPesan.innerHTML})`);
    if (!/Praktik terbimbing: <strong>3\/3/.test(t.sb._forumRingkasEkspor("mini"))) salah.push("ringkasan Export menyebut Praktik terbimbing 3/3");
    if (t.el.praktikBerkas.style.display !== "none") salah.push("sesudah lolos pilihan berkas disembunyikan (terkunci)");
    // Node dicabut dosen saat halaman terbuka → poin 0 lagi.
    t.snap(J.praktik, { mhs_1: rec(1) }); t.snap(J.praktik, {});
    if (t.sb._forumSkorSaya(50, 0) !== 45) salah.push("node praktik sendiri hilang (cabut/reset) → bilah skor 45");
    // Backend tanpa fitur praktik: rumus forum persis.
    const t2 = buat({ role: "student", nim: "1", nama: "A" }, () => ({}));
    t2.snap(J.jadwal, jM6); t2.snap(J.kunjungan, { mhs_1: kunj("1", "2026-10-20T03:00:00.000Z", 50) }); t2.snap(J.forum, {}); t2.snap(J.praktik, {});
    t2.kirim("progres-modul:diterapkan", { ok: true, progres: { forumAturan: true, forumPoin: 0, forumPengali: null, forum: {} } });
    await t2.tunggu();
    if (t2.sb._forumSkorSaya(50, 0) !== 48 || t2.el.praktikKartu.style.display !== "none") salah.push("backend lama (tanpa praktikAturan): Tugas 48 + Forum 2, kartu tersembunyi");
    // Galat tetap (failed-precondition) tidak diulang; pesan tampil.
    const t3 = buat({ role: "student", nim: "1", nama: "A" }, () => { const e = new Error("Akses modul belum dibuka"); e.code = "functions/failed-precondition"; throw e; });
    t3.snap(J.jadwal, jM6); t3.snap(J.kunjungan, {}); t3.snap(J.forum, {}); t3.snap(J.praktik, {});
    t3.kirim("progres-modul:diterapkan", { ok: true, progres: { forumAturan: true, praktikAturan: true, praktikJenis: ["fcstd"], praktikSyarat: syarat } });
    t3.el.praktikFcstd.files = [berkas("Latihan6_1.FCStd", 1000)];
    t3.el.praktikTombol._klik.forEach((fn) => fn());
    await t3.tunggu();
    if (t3.log.praktik.length !== 1 || !/belum dibuka/.test(t3.el.praktikPesan.innerHTML)) salah.push(`galat tetap: satu panggilan, pesan server tampil (dapat ${t3.log.praktik.length}, ${t3.el.praktikPesan.innerHTML})`);
  }
  if (salah.length) throw new Error(`${relative}: runtime praktik terbimbing salah: ${salah.join("; ")}; run node scripts/praktik-poin.mjs`);
}

// Hasil Keren (scripts/hasil-keren.mjs, permintaan dosen 13 Okt 2026): ikon bergerak + lima grafik agregat di tab
// Hasil. Percobaan dulu (HASIL_KEREN_HALAMAN = HALAMAN injector; rollout: HASIL_KEREN_SEMUA = true, 84 halaman).
// Halaman percobaan wajib memuat tiga blok bertanda identik byte demi byte di posisinya; halaman lain wajib
// TIDAK memuatnya, tetapi jangkarnya diuji (pasang di memori) agar rollout tidak macet. Isi blok diperiksa:
// token terlarang, sintaks tidak lebih baru dari skrip modul (blok DATA ada di skrip modul inti: satu galat
// sintaks/lemparan menghentikan login, tabel, penilaian, dan chat), penjaga keselamatan (try/catch hkMulai,
// deteksi fitur, hkPulihkan), reduced-motion, animasi tak berujung yang dipatok, aksesibilitas, fungsi murni di
// sandbox (silang dengan blok SAMAKAN-ABSEN v2), lalu uji mutasi dan uji runtime node:vm.
// Rollout 13 Okt 2026: semua 84 halaman modul (percobaan TTL Modul 3 disetujui dosen).
const HASIL_KEREN_SEMUA = true;
const HASIL_KEREN_HALAMAN = new Set(hkSemua());
if ([...HASIL_KEREN_HALAMAN].sort().join("|") !== [...HK_HALAMAN].sort().join("|")) {
  throw new Error(`HASIL_KEREN_HALAMAN validator (${[...HASIL_KEREN_HALAMAN].join(", ")}) harus sama dengan HALAMAN scripts/hasil-keren.mjs (${HK_HALAMAN.join(", ")})`);
}
if (hkSemua().length !== 84) throw new Error(`scripts/hasil-keren.mjs semuaHalaman() harus 84 halaman modul, ditemukan ${hkSemua().length}`);
if (HASIL_KEREN_SEMUA && HK_HALAMAN.length !== 84) throw new Error("HASIL_KEREN_SEMUA: HALAMAN scripts/hasil-keren.mjs harus berisi ke-84 halaman modul");
const HK_PENANDA = ["HASIL-KEREN:CSS v3", "HASIL-KEREN:PANEL BEGIN v3", "HASIL-KEREN:PANEL END v3", "HASIL-KEREN:DATA BEGIN v3",
  "HASIL-KEREN:DATA END v3", "HASIL-KEREN:MURNI BEGIN", "HASIL-KEREN:MURNI END", 'id="hkPanel"'];
const HK_TOKEN_TERLARANG = /\binnerHTML\b|\bouterHTML\b|insertAdjacentHTML|\bdocument\.write\b|\beval\b|new Function|\bfetch\b|XMLHttpRequest|localStorage|sessionStorage|indexedDB|\.cookie\b|<\/script|\bset\(|\bupdateLeaderboard\b|setAttribute\(\s*['"]on/;
// Akses Firebase (v2, 13 Okt 2026): hanya di hkTrenBaca, yang membaca SEKALI satu node publik (get, cadangan onValue
// onlyOnce). Di luar fungsi itu (tanpa komentar) tidak boleh ada panggilan Firebase apa pun; di dalamnya hanya tiga
// panggilan baca persis ini (tanpa tulis, tanpa langganan).
const HK_FIREBASE = /(?<![\w$.])(?:onValue|ref|get|set|update|remove|push|runTransaction|onDisconnect|child|query|off)\(/;
const HK_BACA_TREN = ["ref(db, jalur)", "get(r)", "onValue(r, berhasil, galat, { onlyOnce: true })"];
// Literal yang dilarang di isi blok (D.1): kunci kursus, sisa token generator, token yang dihitung validator lain,
// penanda penyuntik lain, dan teks yang wajib unik di halaman.
const HK_LITERAL_TERLARANG = ["math4", "getaran_mekanik", "optoauto", "pemodelan_cad", "sistem_kendali_cerdas", "teknik_tenaga_listrik",
  "Modul 1 ", "Pertemuan 1 ", "Tugas 1 ", "pertemuan-1", 'class="hero"', "anim-panel", "code-wrap", "data-tab=", "</script", "updateLeaderboard",
  "function renderVisitors(visitors){", "SAMAKAN-ABSEN-HASIL", "KEAKTIFAN-KELAS:", "FORUM-POIN:", "RAPIKAN-PONSEL", "LEADERBOARD-MODUL-SEKALI",
  "_scheduleExpired", "window._forumRingkasEkspor("];
// Lantai sintaks = skrip modul TTL M3 (tanpa ?., ??, ||=): juga ||=/&&= (Safari 14), 1_000 (Safari 13),
// #privat (Safari 14.1), static {} (Safari 16.4). Harus sama dengan RX_SINTAKS_BARU scripts/hasil-keren.mjs.
const HK_SINTAKS_BARU = /\\[pP]\{|\(\?<|\?\.(?!\d)|\?\?|\|\|=|&&=|\b\d+_\d|\.#[A-Za-z_$]|\bstatic\s*\{/;
if (HK_SINTAKS_BARU.source !== HK_RX_SINTAKS.source) throw new Error("HK_SINTAKS_BARU validator harus sama dengan RX_SINTAKS_BARU scripts/hasil-keren.mjs");
// Penjaga wajib dicocokkan pada DATA tanpa komentar (teks penjaga di komentar tidak dihitung).
const HK_WAJIB_DATA = ["(function hkMulai() {\n  try {", "typeof ResizeObserver === 'function'", "typeof IntersectionObserver === 'function'",
  "typeof _auth.onAuthStateChanged === 'function'", "typeof mq.addEventListener === 'function'", "hkPulihkan()",
  "matchMedia('(prefers-reduced-motion: reduce)')", "'role', 'img'", "'title'", "'desc'", "aria-hidden"];
// Gerak v3 (13 Okt 2026, permintaan dosen "setiap ikon bisa bergerak"): aturan v1/v2 "tepat 3 animasi tak berujung"
// sengaja diganti. Yang dipatok sekarang: animasi tak berujung HANYA @keyframes hkSiaga* (siaga: fase gerak singkat +
// fase diam >= 30% siklus, durasi 3–7 dtk, delay siaga antarikon berbeda), setiap kelas ikon di bawah punya siaga
// (kecuali hk-i-hapus: 🗑 Reset tetap hanya saat hover agar tombol hapus tidak menarik perhatian terus-menerus),
// semua keyframes hk* hanya transform/opacity/scale (+ stroke-dashoffset garis kurva; tanpa box-shadow/filter/
// background-position), setiap selektor beranimasi tercakup blok reduced-motion (termasuk ::after kilau), dan aturan
// jeda .hk-jeda mencakup ikon, kilau, dan ikon daftar papan.
const HK_IKON_KELAS = ["hk-i-tab", "hk-i-aktivitas", "hk-i-kalender", "hk-i-hapus", "hk-i-peringatan", "hk-i-jam", "hk-i-trofi", "hk-i-api",
  "hk-i-tangan", "hk-i-mhs", "hk-i-hadir", "hk-i-absen", "hk-i-grafik", "hk-i-sasaran", "hk-i-batang", "hk-i-waktu", "hk-i-kepingan", "hk-i-tren"];
const HK_IKON_TANPA_SIAGA = ["hk-i-hapus"];
const HK_JEDA_WAJIB = [".hk-jeda .hk-ikon", ".hk-jeda .hk-ikon::after", ".hk-jeda #rajinList>div>span:first-child", ".hk-jeda .ka-ikon"];
const HK_PROP_KEYFRAMES = new Set(["transform", "opacity", "scale", "stroke-dashoffset"]);
// Ikon daftar papan (bukan .hk-ikon) yang wajib punya aturan siaga dengan selektor persis ini.
const HK_SIAGA_DAFTAR = ["#rajinList>div>span:first-child", "#aktifList .ka-ikon"];
// Deklarasi yang boleh ada di blok reduced-motion: hanya pemati (tidak ada gerak baru, tidak ada infinite).
const HK_RM_DEKLARASI = new Set(["animation:none!important", "display:none!important", "transition:none!important", "translate:none!important", "scale:none!important"]);
let hasilKerenHalaman = 0;
let hasilKerenContoh = null;
const hasilKerenJangkarGagal = [];

/** Masalah struktur blok HASIL-KEREN di halaman berblok (kosong = sesuai). */
function periksaStrukturHasilKeren(html) {
  const masalah = [];
  const hit = (t) => html.split(t).length - 1;
  for (const t of HK_PENANDA) if (hit(t) !== 1) masalah.push(`penanda ${t} muncul ${hit(t)}x, harusnya 1`);
  if (!html.includes(HK_CSS + "\n")) masalah.push("isi blok CSS berbeda dari scripts/hasil-keren.mjs");
  if (!html.includes(HK_PANEL)) masalah.push("isi blok PANEL berbeda dari scripts/hasil-keren.mjs");
  if (!html.includes(HK_DATA)) masalah.push("isi blok DATA berbeda dari scripts/hasil-keren.mjs");
  const kepala = html.indexOf("</head>"), badan = html.indexOf("<body"), css = html.indexOf('<style id="hasil-keren-style">');
  if (!(css > html.indexOf("<head") && kepala > css && badan > kepala)) masalah.push("CSS harus di <head> dokumen (sebelum </head> yang mendahului <body>)");
  const panel = html.indexOf("<!-- HASIL-KEREN:PANEL BEGIN"), absen = html.indexOf('id="statAbsen"'), no = html.indexOf('<div style="width:44px;flex-shrink:0;">No</div>');
  if (!(absen > 0 && panel > absen && no > panel)) masalah.push("PANEL harus di antara #statAbsen dan kepala tabel (anak terakhir #leaderboardPanel)");
  if (hit("// FORUM-POIN:DATA END v4\n// HASIL-KEREN:DATA BEGIN v3") !== 1) masalah.push("blok DATA harus tepat sesudah FORUM-POIN:DATA END v4");
  const iData = html.indexOf("// HASIL-KEREN:DATA BEGIN");
  const aSkrip = html.lastIndexOf("<script", iData), zSkrip = html.indexOf("</script>", iData);
  const skrip = iData < 0 || aSkrip < 0 || zSkrip < 0 || html.lastIndexOf("</script>", iData) > aSkrip ? "" : html.slice(aSkrip, zSkrip);
  if (!skrip.startsWith('<script type="module">') || !skrip.includes("let latestVisitors=[];")) masalah.push("blok DATA harus di <script type=\"module\"> yang sama dengan let latestVisitors=[];");
  if ((html.match(/updateLeaderboard\(/g) || []).length !== 2) masalah.push("updateLeaderboard( harus tepat 2x");
  return masalah;
}

/** Masalah isi blok HASIL-KEREN (token, sintaks, penjaga keselamatan, gerak, aksesibilitas, fungsi murni); kosong = sesuai. */
function periksaIsiHasilKeren(blok, html) {
  const masalah = [];
  const { css, panel, data } = blok;
  for (const [nama, isi] of [["CSS", css], ["PANEL", panel], ["DATA", data]]) {
    for (const t of HK_LITERAL_TERLARANG) if (isi.includes(t)) masalah.push(`blok ${nama} memuat ${JSON.stringify(t)}`);
  }
  const terlarang = data.match(HK_TOKEN_TERLARANG);
  if (terlarang) masalah.push(`blok DATA memuat token terlarang ${JSON.stringify(terlarang[0])}`);
  if (/latestVisitors\s*=/.test(data)) masalah.push("blok DATA tidak boleh menugasi latestVisitors");
  const baru = data.match(HK_SINTAKS_BARU);
  if (baru) masalah.push(`blok DATA memakai sintaks lebih baru dari skrip modul (${JSON.stringify(baru[0])}; Safari lama gagal mem-parse seluruh skrip modul)`);
  const kode = data.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:\\])\/\/.*$/gm, "$1");
  for (const t of HK_WAJIB_DATA) if (!kode.includes(t)) masalah.push(`blok DATA tidak memuat penjaga/aksesibilitas wajib ${JSON.stringify(t)}`);
  const tanpaAman = kode.match(/new (?:MutationObserver|ResizeObserver|IntersectionObserver)\((?!hkAman\()/);
  if (tanpaAman) masalah.push(`callback pengamat harus dibungkus hkAman (${JSON.stringify(tanpaAman[0])})`);
  {
    const aB = kode.indexOf("function hkTrenBaca(jalur, ok, gagal) {"), zB = aB < 0 ? -1 : kode.indexOf("\n}\n", aB);
    if (aB < 0 || zB < 0) masalah.push("fungsi baca tren hkTrenBaca(jalur, ok, gagal) tidak ditemukan");
    else {
      const baca = kode.slice(aB, zB + 2);
      const luar = kode.slice(0, aB) + kode.slice(zB + 2);
      const fbLuar = luar.match(HK_FIREBASE);
      if (fbLuar) masalah.push(`panggilan Firebase di luar hkTrenBaca: ${JSON.stringify(fbLuar[0])}`);
      let sisa = baca;
      for (const t of HK_BACA_TREN) {
        if (sisa.split(t).length !== 2) masalah.push(`hkTrenBaca harus memuat tepat sekali ${JSON.stringify(t)}`);
        sisa = sisa.split(t).join("");
      }
      const fbDalam = sisa.match(HK_FIREBASE);
      if (fbDalam) masalah.push(`hkTrenBaca hanya boleh membaca sekali (ditemukan ${JSON.stringify(fbDalam[0])})`);
      if (luar.split("hkTrenBaca(").length !== 2) masalah.push("hkTrenBaca harus dipanggil tepat di satu tempat (hkTrenMuat)");
    }
  }
  // Gerak v3: lihat periksaGerakHasilKeren (HK_IKON_KELAS).
  masalah.push(...periksaGerakHasilKeren(css, panel, data));
  // Review v3 (warna/kontras): penimpa warna inline tabel berspesifisitas (0,1,0) lewat :where(#visitorTableBody), jadi
  // warna hover bawaan baris (.vt-row:hover .vt-num/.vt-name …!important, (0,3,0)) tetap menang; NIM/teks kosong
  // daftar Keaktifan ikut dicerahkan (>= 4,5:1); pil status sebaris (nowrap) hanya > 640 px.
  if (/(^|[\s,}])#visitorTableBody\s+\[style\*=/m.test(css)) masalah.push("penimpa warna inline tabel harus :where(#visitorTableBody) [style*=…] (spesifisitas ber-ID mengalahkan warna hover baris)");
  for (const t of [':where(#visitorTableBody) [style*="color:#64748b"]{color:#8391a7!important}', ':where(#visitorTableBody) [style*="color:#475569"]{color:#7b8aa0!important}']) {
    if (!css.includes(t)) masalah.push(`CSS harus memuat ${t}`);
  }
  {
    const kontras = (css.match(/^([^{\n]*)\{color:#8f9db3!important\}$/m) || [])[1] || "";
    for (const t of ['#rajinList div[style*="color:#64748b"]', '#santaiList div[style*="color:#64748b"]', '#aktifList div[style*="color:#64748b"]', "#rajinList>span", "#santaiList>span", "#aktifList>span"]) {
      if (!kontras.split(",").includes(t)) masalah.push(`aturan kontras {color:#8f9db3!important} harus memuat ${t}`);
    }
  }
  for (const baris of css.split("\n")) {
    if (/\.vt-status>span\{[^}]*white-space:\s*nowrap/.test(baris) && !baris.startsWith("@media (min-width:641px){")) masalah.push("pil status tabel hanya boleh white-space:nowrap di @media (min-width:641px) (ponsel: tabel tidak bertambah lebar)");
  }
  if (!/^\.hk-panel\[hidden\]\{display:none!important\}$/m.test(css)) masalah.push("CSS harus menyembunyikan .hk-panel[hidden] (panel tampil hanya sesudah inisialisasi berhasil)");
  if (!panel.includes('<details class="hk-panel" id="hkPanel" open hidden>')) masalah.push("PANEL harus mulai hidden (dibuka skrip sesudah inisialisasi berhasil)");
  // Fungsi murni: tanpa DOM/waktu/acak/penyimpanan; diuji di sandbox.
  const aM = data.indexOf("// HASIL-KEREN:MURNI BEGIN"), zM = data.indexOf("// HASIL-KEREN:MURNI END");
  if (aM < 0 || zM < aM) { masalah.push("potongan HASIL-KEREN:MURNI tidak ditemukan"); return masalah; }
  const murni = data.slice(aM, zM + "// HASIL-KEREN:MURNI END".length);
  const kotor = murni.match(/\b(document|window|localStorage|sessionStorage|fetch|innerHTML)\b|Date\.now|new Date\(\)|Math\.random/);
  if (kotor) masalah.push(`fungsi murni HASIL-KEREN memakai ${kotor[0]}`);
  for (const baris of murni.split("\n")) if (/^\s+function /.test(baris)) masalah.push("fungsi murni HASIL-KEREN harus di kolom 0");
  try { masalah.push(...ujiMurniHasilKeren(murni, html).map((m) => `fungsi murni HASIL-KEREN salah: ${m}`)); } catch (e) { masalah.push(`fungsi murni HASIL-KEREN melempar: ${e.message}`); }
  return masalah;
}

/** Selektor -> { subjek: selektor sederhana senyawa terakhir (tanpa pseudo-kelas/*), pe: ::pseudo-elemen, token: #id/.kelas di seluruh selektor }. */
function hkUraiSelektor(sel) {
  const polos = sel.replace(/\([^)]*\)/g, "()");
  const bagian = polos.split(/\s*[\s>+~]\s*/).filter(Boolean);
  const subjek = bagian[bagian.length - 1] || "";
  const sederhana = (t) => (t.replace(/::[\w-]+/, "").replace(/:[\w-]+(\(\))?/g, "").match(/[#.]?[\w-]+|\*|\[[^\]]*\]/g) || []);
  const kelas = (t) => sederhana(t).filter((x) => /^[#.]/.test(x));
  return { subjek: sederhana(subjek).filter((x) => x !== "*"), pe: (subjek.match(/::[\w-]+/) || [""])[0],
    token: bagian.flatMap(kelas), leluhur: bagian.slice(0, -1).flatMap(kelas), saudara: /[+~]/.test(polos) };
}
/**
 * Selektor reduced-motion r mencakup selektor beranimasi s: pseudo-elemen sama, subjek r ⊆ subjek s, #id/.kelas r ⊆ s.
 * Kombinator saudara (+ ~, di luar tanda kurung) tidak pernah dianggap tercakup (".hk-panel *" tidak mencocokkan
 * ".hk-panel~div"); r ber-subjek * hanya mencakup s yang token leluhur r-nya ada di leluhur s (bukan di subjek s).
 */
function hkTercakup(r, s) {
  const R = hkUraiSelektor(r), S = hkUraiSelektor(s);
  if (R.saudara || S.saudara) return false;
  if (!R.subjek.length && !R.leluhur.every((x) => S.leluhur.includes(x))) return false;
  return R.pe === S.pe && R.subjek.every((x) => S.subjek.includes(x)) && R.token.every((x) => S.token.includes(x));
}
/** Gerak v3 blok HASIL-KEREN (lihat komentar HK_IKON_KELAS); kosong = sesuai. */
function periksaGerakHasilKeren(css, panel, data) {
  const masalah = [];
  const isi = css.replace(/^<style[^>]*>/, "").replace(/<\/style>$/, "").replace(/\/\*[\s\S]*?\*\//g, "");
  // Keyframes: hanya transform/opacity/scale/stroke-dashoffset; siaga wajib punya fase diam (>= 30% siklus).
  const kf = new Map();
  for (const m of isi.matchAll(/@keyframes\s+([\w-]+)\{((?:[^{}]*\{[^{}]*\})*[^{}]*)\}/g)) {
    if (kf.has(m[1])) masalah.push(`@keyframes ${m[1]} ganda`);
    kf.set(m[1], m[2]);
    if (!/^hk/.test(m[1])) masalah.push(`@keyframes ${m[1]} harus berawalan hk`);
    for (const f of m[2].matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
      for (const d of f[2].split(";")) {
        const prop = d.split(":")[0].trim();
        if (prop && !HK_PROP_KEYFRAMES.has(prop)) masalah.push(`@keyframes ${m[1]} menganimasikan ${prop} (hanya transform/opacity/scale/stroke-dashoffset; tanpa box-shadow/filter/background-position)`);
      }
    }
    if (/^hkSiaga/.test(m[1])) {
      const diam = [...m[2].matchAll(/([^{}]+)\{/g)].map((f) => f[1].split(",").map((x) => x.trim()))
        .some((sel) => sel.includes("100%") && sel.some((x) => x !== "100%" && Number.parseFloat(x) > 0 && Number.parseFloat(x) <= 70));
      if (!diam) masalah.push(`@keyframes ${m[1]} (siaga) harus punya fase diam: satu selektor keyframe memuat 100% dan p% (0 < p <= 70)`);
    }
  }
  const tanpaKf = isi.replace(/@keyframes\s+[\w-]+\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, "");
  const iRm = tanpaKf.indexOf("@media (prefers-reduced-motion:reduce){");
  const zRm = iRm < 0 ? -1 : tanpaKf.indexOf("\n}\n", iRm);
  if (iRm < 0 || zRm < 0) { masalah.push("blok reduced-motion CSS tidak ditemukan"); return masalah; }
  const aturan = (teks) => [...teks.replace(/@(?:media|supports)[^{]*\{/g, "").matchAll(/([^{}]+)\{([^{}]*)\}/g)]
    .map((m) => ({ sel: m[1].trim().split(/,(?![^(]*\))/).map((x) => x.trim()).filter(Boolean), dek: m[2] }));
  const rmTeks = tanpaKf.slice(iRm, zRm + 2);
  if (/\binfinite\b/.test(rmTeks)) masalah.push("blok reduced-motion tidak boleh memuat animasi tak berujung");
  for (const t of ["animation:none!important", "#page-hasil .hk-ikon", "#page-hasil .hk-ikon::after", "#rajinList>div>span:first-child", "#page-hasil .pulse-dot", "#page-hasil .float-formulas", "translate:none!important"]) {
    if (!rmTeks.includes(t)) masalah.push(`blok reduced-motion CSS tidak memuat ${t}`);
  }
  const luar = aturan(tanpaKf.slice(0, iRm) + tanpaKf.slice(zRm + 2));
  const rm = aturan(rmTeks);
  for (const a of rm) {
    for (const d of a.dek.split(";").map((x) => x.replace(/\s+/g, "")).filter(Boolean)) {
      if (!HK_RM_DEKLARASI.has(d)) masalah.push(`blok reduced-motion hanya boleh mematikan (${[...HK_RM_DEKLARASI].join(", ")}); ditemukan ${d} pada ${a.sel[0]}`);
    }
  }
  // Tak berujung hanya hkSiaga* 3–7 dtk; delay siaga antarikon (--hk-gerak) berbeda-beda.
  const delaySiaga = new Map();
  for (const a of luar) {
    for (const d of a.dek.split(";")) {
      const i = d.indexOf(":");
      if (i < 0) continue;
      const prop = d.slice(0, i).trim(), nilai = d.slice(i + 1).trim();
      if (!/^(animation|--hk-gerak)$/.test(prop)) {
        if (/\binfinite\b/.test(nilai)) masalah.push(`infinite hanya boleh di animation/--hk-gerak (${a.sel[0]} ${prop})`);
        continue;
      }
      for (const b of nilai.split(/,(?![^(]*\))/).map((x) => x.trim())) {
        if (!/\binfinite\b/.test(b)) continue;
        const nama = (b.match(/\b(hk[\w-]*)/) || [])[1] || "";
        const waktu = [...b.matchAll(/(?:^|\s)(\d*\.?\d+)s\b/g)].map((x) => Number(x[1]));
        if (!/^hkSiaga/.test(nama)) masalah.push(`animasi tak berujung hanya untuk @keyframes hkSiaga* (${a.sel.join(", ")}: ${b})`);
        else if (!kf.has(nama)) masalah.push(`@keyframes ${nama} tidak ada`);
        if (!(waktu[0] >= 3 && waktu[0] <= 7)) masalah.push(`durasi animasi siaga harus 3–7 dtk (${a.sel.join(", ")}: ${b})`);
        if (prop === "--hk-gerak") for (const x of a.sel) delaySiaga.set(x, waktu.length > 1 ? waktu[1] : 0);
      }
    }
  }
  const tunda = [...delaySiaga.values()];
  if (new Set(tunda).size !== tunda.length) masalah.push(`delay animasi siaga ikon harus berbeda-beda agar tidak serempak (${[...delaySiaga].map(([k, v]) => k + " " + v + "s").join(", ")})`);
  // Setiap kelas ikon (DATA/PANEL) punya siaga lewat kelasnya; --hk-gerak dipakai di tab Hasil dan ikon nav.
  const dipakai = new Set([...(data + panel).matchAll(/['"\s](hk-i-[a-z]+)\b/g)].map((m) => m[1]));
  if ([...dipakai].sort().join() !== [...HK_IKON_KELAS].sort().join()) masalah.push(`kelas ikon DATA/PANEL (${[...dipakai].sort().join(", ")}) harus = HK_IKON_KELAS`);
  for (const k of HK_IKON_KELAS) {
    if (HK_IKON_TANPA_SIAGA.includes(k)) continue;
    const rx = new RegExp("\\." + k + "(?![\\w-])");
    if (!luar.some((a) => a.sel.some((x) => rx.test(x) && !/:hover|:focus/.test(x)) && /(?:^|;)\s*(?:--hk-gerak|animation)\s*:\s*hkSiaga\w+[^;]*\binfinite\b/.test(a.dek))) {
      masalah.push(`ikon .${k} harus punya animasi siaga tak berujung (hkSiaga*) lewat kelasnya`);
    }
  }
  // Kaskade (review v3): satu aturan siaga per kelas tidak cukup bila aturan lain menimpanya. Setiap --hk-gerak harus
  // siaga tak berujung; setiap aturan non-hover yang menyetel animation pada ikon harus tetap memuat siaganya;
  // animation:none, longhand animation-* (kecuali -delay) dan play-state selain jeda dilarang di luar reduced-motion.
  const siagaTakBerujung = (v) => v.split(/,(?![^(]*\))/).some((b) => /\bhkSiaga\w+/.test(b) && /\binfinite\b/.test(b));
  const subjekIkon = (x) => /(?:\.(?:hk-ikon|hk-i-[a-z]+|ka-ikon)(?![\w-])[^\s>+~]*|#rajinList\S*>div(?::nth-child\(\d+\))?>span:first-child)$/.test(x.replace(/::[\w-]+$/, ""));
  for (const a of luar) {
    const hover = a.sel.every((x) => /:hover|:focus/.test(x));
    for (const d of a.dek.split(";")) {
      const i = d.indexOf(":");
      if (i < 0) continue;
      const prop = d.slice(0, i).trim(), nilai = d.slice(i + 1).trim();
      if (prop === "--hk-gerak" && !siagaTakBerujung(nilai)) masalah.push(`--hk-gerak harus memuat siaga hkSiaga* tak berujung (${a.sel.join(", ")}: ${nilai})`);
      if (prop === "animation" && /^none\b/.test(nilai)) masalah.push(`animation:none hanya boleh di blok reduced-motion (${a.sel.join(", ")})`);
      if (/^animation-(name|duration|iteration-count|timing-function|fill-mode|direction)$/.test(prop)) masalah.push(`longhand ${prop} tidak boleh dipakai di luar blok reduced-motion (${a.sel.join(", ")})`);
      if (prop === "animation-play-state" && !(nilai === "paused!important" && a.sel.every((x) => x.startsWith(".hk-jeda")))) masalah.push(`animation-play-state hanya boleh paused!important di aturan .hk-jeda (${a.sel.join(", ")}: ${nilai})`);
      if (prop === "animation" && !hover && a.sel.some(subjekIkon) && !/var\(--hk-gerak/.test(nilai) && !siagaTakBerujung(nilai)) {
        masalah.push(`animasi ikon harus tetap memuat siaganya (var(--hk-gerak) atau hkSiaga* infinite): ${a.sel.filter(subjekIkon).join(", ")}`);
      }
    }
  }
  for (const t of HK_SIAGA_DAFTAR) {
    if (!luar.some((a) => a.sel.includes(t) && siagaTakBerujung((a.dek.match(/(?:^|;)\s*animation\s*:([^;]*)/) || [])[1] || ""))) masalah.push(`ikon daftar ${t} harus punya animasi siaga tak berujung (hkSiaga*)`);
  }
  for (const t of ["#page-hasil.active .hk-ikon", "#tab-hasil.active .hk-ikon"]) {
    if (!luar.some((a) => a.sel.includes(t) && /animation:\s*var\(--hk-gerak/.test(a.dek))) masalah.push(`${t} harus memakai animation:var(--hk-gerak,none)`);
  }
  // Jeda di luar layar mencakup ikon, kilau, dan ikon daftar papan.
  // !important wajib: shorthand animation pada selektor ber-id (#page-hasil.active .hk-ikon) menyetel ulang play-state ke running.
  const jeda = luar.find((a) => /animation-play-state:\s*paused\s*!important/.test(a.dek) && a.sel.some((x) => x.startsWith(".hk-jeda")));
  for (const t of HK_JEDA_WAJIB) if (!jeda || !jeda.sel.includes(t)) masalah.push(`aturan jeda .hk-jeda harus memuat ${t} (animation-play-state:paused!important)`);
  // Setiap selektor beranimasi (termasuk ::after kilau) dimatikan blok reduced-motion.
  const rmMati = rm.filter((a) => /animation:\s*none\s*!important|display:\s*none\s*!important/.test(a.dek)).flatMap((a) => a.sel);
  for (const a of luar) {
    if (!/(?:^|;)\s*animation(?:-name)?\s*:\s*(?!none)/.test(a.dek)) continue;
    for (const x of a.sel) if (!rmMati.some((r) => hkTercakup(r, x))) masalah.push(`selektor beranimasi tidak dimatikan di blok reduced-motion: ${x}`);
  }
  return masalah;
}

/** Kasus sandbox fungsi murni (spesifikasi terkoreksi E.3); mengembalikan daftar kesalahan. */
function ujiMurniHasilKeren(murni, html) {
  const M = new Function(murni + "\nreturn { hkMsIsoMurni, hkStatusKelasMurni, hkDistribusiNilaiMurni, hkKurvaMurni, hkMarkerMurni, hkSoalMurni, hkGerbangSoalMurni, hkGerbangJenisMurni, hkGerbangRinciMurni, hkTrenPertemuanMurni, hkTrenJalurMurni, hkTrenJadwalMurni, hkTrenMurni, hkUbahBarisMurni, hkTanggaMurni, hkFmtMurni };")();
  const salah = [];
  const sama = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const isSim = (n) => String(n) === "41399999901";
  const isLate = (t) => t === "telat";
  const roster = ["1", "2", "3", "4", "5", "6", "41399999901"].map((nim) => ({ nim }));
  const V = [
    { nim: "1", role: "student", points: 50, timestamp: "tepat", poinPertama: "2026-10-03T01:00:00Z", scoredQuestions: "mc1,mc2_mc_used,c1_comp,c11_comp_partial" },
    { nim: "2", points: 40.4, timestamp: "telat", pointTimestamp: "2026-10-11T00:00:00+07:00", scoredQuestions: "mc1,c1_comp_used", role: "student" },
    { nim: "3", points: 0, timestamp: "tepat", scoredQuestions: "", role: "student" },
    { nim: "5", points: 2, timestamp: "tepat", tanpaKunjungan: true, role: "student" },
    { nim: "1", points: 0, timestamp: "tepat", role: "student" },
    { nim: "41399999901", points: 30, role: "student" },
    { nim: "9", points: 45, role: "student" },
    { nim: "6", role: "dosen", points: 50 },
    { nim: "4", role: "guest", points: 10 },
  ];
  const salinan = JSON.stringify(V);
  const aktif = M.hkStatusKelasMurni(V, roster, false, isSim, isLate, 50);
  const tamat = M.hkStatusKelasMurni(V, roster, true, isSim, isLate, 50);
  const ringkas = (r) => [r.total, r.tepat, r.terlambat, r.belum, r.bolos, r.hadir, r.absen].join("/");
  if (ringkas(aktif) !== "6/2/1/3/0/3/0") salah.push(`status jadwal aktif ${ringkas(aktif)}, harusnya 6/2/1/3/0/3/0 (total/tepat/terlambat/belum/bolos/hadir/absen)`);
  if (ringkas(tamat) !== "6/2/1/0/3/3/3") salah.push(`status jadwal berakhir ${ringkas(tamat)}, harusnya 6/2/1/0/3/3/3`);
  const nilai = (r, nim) => (r.baris.find((b) => b.nim === nim) || {}).nilai;
  if ([nilai(tamat, "1"), nilai(tamat, "2"), nilai(tamat, "5")].join() !== "100,81,4") salah.push("nilai NIM 1/2/5 harus 100/81/4");
  if (JSON.stringify(V) !== salinan) salah.push("data kunjungan mentah tidak boleh diubah");
  // Silang dengan blok SAMAKAN-ABSEN-HASIL v2 halaman (visitMap seperti papan hasil: dosen/tamu/simulasi dibuang, NIM pertama).
  const blokSamakan = html.match(/  \/\/ SAMAKAN-ABSEN-HASIL BEGIN[^\n]*\n([^]*?)  \/\/ SAMAKAN-ABSEN-HASIL END[^\n]*\n/);
  if (!blokSamakan) salah.push("blok SAMAKAN-ABSEN-HASIL tidak ditemukan untuk uji silang");
  else {
    const visitMap = {};
    for (const v of V) if (v.role !== "dosen" && v.role !== "guest" && !isSim(v.nim) && !visitMap[v.nim]) visitMap[v.nim] = v;
    for (const [berakhir, r] of [[false, aktif], [true, tamat]]) {
      const hasil = new Function("masterStudents", "visitMap", "schedEnded", "isSimulasiNim", "isLate", blokSamakan[1] + "\nreturn [hadir, absen].join('/');")(roster, visitMap, berakhir, isSim, isLate);
      if (hasil !== r.hadir + "/" + r.absen) salah.push(`Hadir/Absen grafik ${r.hadir}/${r.absen} beda dengan blok SAMAKAN-ABSEN ${hasil} (jadwal ${berakhir ? "berakhir" : "aktif"})`);
    }
  }
  // Distribusi nilai.
  const d = M.hkDistribusiNilaiMurni(tamat.baris);
  if (!(d.n === 3 && sama(d.keranjang, [1, 0, 0, 0, 0, 0, 0, 0, 1, 1]) && d.rata === 61.7 && d.median === 81 && d.min === 4 && d.maks === 100 && d.tanpaNilai === 3)) {
    salah.push(`distribusi ${JSON.stringify(d)} harus n 3, keranjang [1,0,0,0,0,0,0,0,1,1], rata 61.7, median 81, min 4, maks 100, tanpaNilai 3`);
  }
  if (M.hkDistribusiNilaiMurni([{ status: "tepat", nilai: 60 }, { status: "terlambat", nilai: 100 }]).median !== 80) salah.push("median genap [60, 100] harus 80");
  const kosong = M.hkDistribusiNilaiMurni([]);
  if (kosong.n !== 0 || kosong.rata !== null || kosong.median !== null) salah.push("distribusi kosong: n 0, rata null, median null");
  const pecahan = M.hkStatusKelasMurni([{ nim: "1", role: "student", points: 0.2, timestamp: "tepat" }], [{ nim: "1" }], true, isSim, isLate, 50);
  if (pecahan.tepat !== 1 || pecahan.baris[0].nilai !== 0 || M.hkDistribusiNilaiMurni(pecahan.baris).keranjang[0] !== 1) salah.push("poin 0,2: Tepat Waktu, nilai 0, masuk keranjang 0");
  // Kurva kumulatif.
  const BUKA = Date.parse("2026-10-02T16:59:00Z"), DUE = Date.parse("2026-10-09T16:59:00Z"), NOW = Date.parse("2026-10-13T00:00:00Z");
  const L = Date.parse("2026-10-10T17:00:00Z"), BATAS = DUE + (DUE - BUKA);
  const k = M.hkKurvaMurni(tamat.baris, BUKA, DUE, NOW);
  if (!(k.ada && k.n === 2 && k.sebelum === 1 && k.sesudah === 1 && k.sesudahTepat === 0 && k.hanyaBonus === 1 && k.tanpaWaktu === 0 && k.terpotong === 0
    && k.titik[0].t === Date.parse("2026-10-03T01:00:00Z") && Math.abs(k.x1 - (L + (L - BUKA) * 0.03)) <= 1 && k.x0 === BUKA && k.sekarangDalam === false
    && k.sumberPertama === 1 && k.sumberAkhir === 1 && k.total === 6)) {
    salah.push(`kurva dasar ${JSON.stringify(Object.assign({}, k, { titik: k.titik.length }))} tidak sesuai`);
  }
  const tambah = (b) => M.hkKurvaMurni(tamat.baris.concat([Object.assign({ nim: "x", status: "tepat" }, b)]), BUKA, DUE, NOW);
  const kA = tambah({ poinPertama: "2026-10-01T00:00:00Z" });
  if (kA.titik[0].t !== BUKA || kA.sebelum !== 2 || kA.sumberPertama !== 2) salah.push("waktu sebelum buka harus dijepit ke buka");
  const kB = tambah({ poinPertama: "2026-10-10T00:00:00Z" });
  if (kB.sesudahTepat !== 1 || kB.sesudah !== 2) salah.push("pengerjaan Tepat Waktu sesudah deadline harus sesudahTepat 1");
  for (const s of ["kemarin", "2026-10-01 00:00"]) {
    const kC = tambah({ poinPertama: s });
    if (kC.tanpaWaktu !== 1 || kC.n !== 2 || kC.sumberPertama !== 1 || kC.sumberAkhir !== 1) salah.push(`waktu ${JSON.stringify(s)} (bukan ISO berzona) harus tanpaWaktu`);
  }
  const kE = tambah({ poinPertama: "2026-12-01T00:00:00Z" });
  if (kE.terpotong !== 1 || Math.abs(kE.x1 - (BATAS + (BATAS - BUKA) * 0.03)) > 1) salah.push("waktu jauh sesudah batas harus terpotong di tepi kanan");
  if (M.hkKurvaMurni(tamat.baris, NaN, DUE, NOW).ada !== false) salah.push("bukaMs NaN harus ada:false");
  if (M.hkKurvaMurni(tamat.baris, BUKA, DUE, Date.parse("2026-10-05T00:00:00Z")).sekarangDalam !== true) salah.push("sekarang di dalam jendela harus sekarangDalam");
  if (!Number.isNaN(M.hkMsIsoMurni("2026-10-01 00:00")) || M.hkMsIsoMurni("2026-10-11T00:00:00+07:00") !== L) salah.push("hkMsIsoMurni hanya menerima ISO berzona");
  // Penanda per soal.
  const st = M.hkMarkerMurni("mc1,mc2_mc_used,c1_comp,c11_comp_partial,c2_comp_used,c3_comp_ulang,c4_comp_ulang,c4_comp,c5_comp_ulang,c5_comp_used,tf1,ce1,xyz");
  if (!sama(Object.keys(st).map((q) => q + ":" + st[q]).sort(), ["c11:parsial", "c1:benar", "c2:salah", "c3:ulang", "c4:benar", "c5:salah", "mc1:benar", "mc2:salah"].sort())) salah.push(`hkMarkerMurni ${JSON.stringify(st)} tidak sesuai`);
  const bs = ["mc1,mc2_mc_used,c1_comp,c11_comp_partial", "mc1,c1_comp_used", "", "tf1,ce1", "c3_comp_ulang,c4_comp_ulang,c4_comp,c5_comp_ulang,c5_comp_used"].map((scored) => ({ scored }));
  const jenis = (j) => [j.n, j.benar, j.parsial, j.salah, j.ulang, j.belum].join("/");
  const s1 = M.hkSoalMurni(bs, { mc: 10, ez: 10, hard: 5 });
  if (s1.peserta !== 3 || jenis(s1.jenis.pg) !== "10/2/0/1/0/27" || jenis(s1.jenis.ez) !== "10/2/0/2/1/25" || jenis(s1.jenis.hard) !== "5/0/1/0/0/14" || s1.soal.length !== 25) {
    salah.push(`hkSoalMurni skema umum: peserta ${s1.peserta}, pg ${jenis(s1.jenis.pg)}, ez ${jenis(s1.jenis.ez)}, hard ${jenis(s1.jenis.hard)}`);
  }
  const s2 = M.hkSoalMurni(bs, { mc: 10, ez: 3, hard: 2 });
  if (s2.peserta !== 3 || jenis(s2.jenis.ez) !== "3/1/0/1/1/6" || jenis(s2.jenis.hard) !== "2/1/0/1/0/4" || s2.soal.some((q) => q.id === "c11")) {
    salah.push(`hkSoalMurni skema tugas CAD: peserta ${s2.peserta}, ez ${jenis(s2.jenis.ez)}, hard ${jenis(s2.jenis.hard)}`);
  }
  const pj = (r) => [r.jenis.pg.peserta, r.jenis.ez.peserta, r.jenis.hard.peserta].join("/");
  if (pj(s1) !== "2/3/1" || pj(s2) !== "2/3/1") salah.push(`penjawab per jenis (pg/ez/hard) ${pj(s1)} dan ${pj(s2)}, harusnya 2/3/1`);
  // 4 mahasiswa hanya PG + 1 mahasiswa PG dan Hard: peserta 5 (gerbang tampil), tetapi batang Hard = hasil satu orang -> dikunci.
  const s3 = M.hkSoalMurni(["mc1", "mc1", "mc1_mc_used", "mc2", "mc1,c11_comp_partial"].map((scored) => ({ scored })), { mc: 10, ez: 10, hard: 5 });
  if (s3.peserta !== 5 || pj(s3) !== "5/0/1" || M.hkGerbangSoalMurni(s3.peserta, true, false) !== "tampil") salah.push(`kasus 5 PG + 1 Hard: peserta ${s3.peserta}, per jenis ${pj(s3)}`);
  if (M.hkGerbangJenisMurni(s3.jenis.hard.peserta, false) !== false || M.hkGerbangJenisMurni(s3.jenis.pg.peserta, false) !== true) salah.push("batang per jenis untuk mahasiswa: Hard (1 penjawab) dikunci, PG (5 penjawab) tampil");
  for (const [p, dosen, harap] of [[4, false, false], [5, false, true], [0, true, true], [1, true, true]]) {
    if (M.hkGerbangJenisMurni(p, dosen) !== harap) salah.push(`gerbang jenis (${p}, ${dosen}) harus ${harap}`);
  }
  for (const [p, akhir, dosen, harap] of [[0, true, false, "kosong"], [4, true, false, "sedikit"], [5, false, false, "tunggu"], [5, true, false, "tampil"], [1, false, true, "tampil"], [0, false, true, "kosong"]]) {
    if (M.hkGerbangSoalMurni(p, akhir, dosen) !== harap) salah.push(`gerbang (${p}, ${akhir}, ${dosen}) harus ${harap}`);
  }
  for (const [g, dosen, harap] of [["tampil", true, true], ["tampil", false, false], ["sedikit", true, false]]) {
    if (M.hkGerbangRinciMurni(g, dosen) !== harap) salah.push(`rincian per soal (${g}, ${dosen}) harus ${harap} (hanya dosen)`);
  }
  // Tren kelas per pertemuan (G5 v2): hadir = mahasiswa daftar dengan poin tugas mentah > 0; nilai = round(poin/total*100).
  // Kolom = Modul 1–14 = Pertemuan 1–7, 9–15 (pertemuan 8 = UTS, tidak ada node visitors-nya; review 13 Okt 2026).
  if ([1, 7, 8, 14].map(M.hkTrenPertemuanMurni).join() !== "1,7,9,15") salah.push("hkTrenPertemuanMurni: Modul 1/7/8/14 = Pertemuan 1/7/9/15");
  const SJ = (k, n) => `settings/${k}/pertemuan-${n}/schedule`;
  const segV = (j) => j.kolom.map((k) => k.visitors.split("/").pop()).join();
  const P_SEG = "pertemuan-1,pertemuan-2,pertemuan-3,pertemuan-4,pertemuan-5,pertemuan-6,pertemuan-7,pertemuan-9,pertemuan-10,pertemuan-11,pertemuan-12,pertemuan-13,pertemuan-14,pertemuan-15";
  const jl = M.hkTrenJalurMurni("visitors/kursus_uji/pertemuan-3", "pertemuan-3", SJ("kursus_uji", 3), "pertemuan-3");
  if (!(jl && jl.ini === 3 && jl.kolom.length === 14 && segV(jl) === P_SEG && jl.kolom.every((k) => k.visitors.startsWith("visitors/kursus_uji/"))
    && jl.kolom[7].jadwal === SJ("kursus_uji", 9) && jl.kolom[13].no === 15)) salah.push(`hkTrenJalurMurni pertemuan-3 ${JSON.stringify(jl)}`);
  const j15 = M.hkTrenJalurMurni("visitors/kursus_uji/pertemuan-15", "pertemuan-15", SJ("kursus_uji", 15), "pertemuan-15");
  if (!(j15 && j15.ini === 14 && segV(j15) === P_SEG)) salah.push(`hkTrenJalurMurni pertemuan-15 (Modul 14) harus kolom 14 tanpa pertemuan-8 (dapat ${JSON.stringify(j15)})`);
  const j9 = M.hkTrenJalurMurni("visitors/kursus_uji/pertemuan-9", "pertemuan-9", SJ("kursus_uji", 9), "pertemuan-9");
  if (!(j9 && j9.ini === 8)) salah.push(`hkTrenJalurMurni pertemuan-9 (Modul 8) harus kolom 8 (dapat ${JSON.stringify(j9)})`);
  const jm = M.hkTrenJalurMurni("visitors/math_uji/modul-12", "modul-12", SJ("math_uji", 13), "pertemuan-13");
  if (!(jm && jm.ini === 12 && segV(jm) === Array.from({ length: 14 }, (_, i) => "modul-" + (i + 1)).join() && jm.kolom[11].jadwal === SJ("math_uji", 13) && jm.kolom[7].jadwal === SJ("math_uji", 9))) {
    salah.push(`hkTrenJalurMurni modul-12 (Matematika 4: visitors modul-N, jadwal pertemuan-P) ${JSON.stringify(jm)}`);
  }
  for (const [p, id, jp, pid] of [["visitors/x/pertemuan-3", "pertemuan-4", SJ("x", 4), "pertemuan-4"], ["visitors/x/pertemuan-8", "pertemuan-8", SJ("x", 8), "pertemuan-8"],
    ["visitors/x/pertemuan-16", "pertemuan-16", SJ("x", 16), "pertemuan-16"], ["visitors/x/3", "3", SJ("x", 3), "3"], ["pertemuan-3", "pertemuan-3", SJ("x", 3), "pertemuan-3"],
    ["visitors/x/pertemuan", "pertemuan", SJ("x", 3), "pertemuan"], ["visitors/x/pertemuan-3", "pertemuan-3", "settings/x/pertemuan-4/schedule", "pertemuan-3"],
    ["visitors/x/modul-8", "modul-8", SJ("x", 8), "pertemuan-8"], ["visitors/x/pertemuan-3", "pertemuan-3", undefined, undefined]]) {
    if (M.hkTrenJalurMurni(p, id, jp, pid) !== null) salah.push(`hkTrenJalurMurni(${p}, ${id}, ${jp}, ${pid}) harus null`);
  }
  {
    const a = M.hkTrenJadwalMurni({ due: "2026-10-16T23:59", duration: 7, end: "2026-01-01T00:00:00.000Z", start: "2026-01-01T00:00:00.000Z" });
    const b = M.hkTrenJadwalMurni({ end: "2026-10-16T16:59:00.000Z", start: "2026-10-09T16:59:00.000Z" });
    const c = M.hkTrenJadwalMurni(null);
    if (!(a.akhir === Date.parse("2026-10-16T16:59:00.000Z") && a.mulai === Date.parse("2026-10-09T16:59:00.000Z") && b.akhir === a.akhir && b.mulai === a.mulai
      && Number.isNaN(c.akhir) && Number.isNaN(c.mulai) && Number.isNaN(M.hkTrenJadwalMurni({ end: "2026-10-16T16:59" }).akhir))) salah.push(`hkTrenJadwalMurni (due WIB menang, end tanpa zona ditolak) ${JSON.stringify([a, b, c])}`);
  }
  const ok = (data) => ({ baca: "ok", data });
  const petaTren = {
    1: ok({ mhs_1: { nim: "1", role: "student", points: 50 }, mhs_2: { nim: "2", role: "student", points: 25 }, mhs_mhs_2: { nim: "2", role: "student", points: 10 },
      mhs_3: { nim: "3", role: "student", points: 0 }, mhs_41399999901: { nim: "41399999901", role: "student", points: 50 },
      dosen: { nim: "4", role: "dosen", points: 50 }, tamu: { nim: "5", role: "guest", points: 40 }, mhs_9: { nim: "9", role: "student", points: 50 } }),
    2: ok([{ nim: "1", role: "student", points: 40 }, { nim: "6", role: "student", points: 0.2 }]),
    3: ok([{ nim: "1", role: "student", points: 50 }, { nim: "2", role: "student", points: 50 }, { nim: "3", role: "student", points: 50 }, { nim: "4", role: "student", points: "47" }]),
    4: ok({ a: { nim: "41399999901", role: "student", points: 50 }, b: { nim: "9", role: "student", points: 50 }, c: { nim: "4", role: "dosen", points: 50 }, d: { nim: "5", role: "guest", points: 9 } }),
    5: { baca: "gagal" },
    6: ok([{ nim: "1", role: "student", points: 0 }]),
  };
  for (let no = 7; no <= 13; no += 1) petaTren[no] = ok(null);
  const salinanTren = JSON.stringify(petaTren);
  const tren = M.hkTrenMurni(petaTren, roster, isSim, 50, 3);
  const kol = (p) => [p.status, p.hadir, p.roster, p.pct === null ? "-" : Math.round(p.pct * 100) / 100, p.rata === null ? "-" : Math.round(p.rata * 100) / 100, p.ini ? "ini" : ""].join("/");
  const harapTren = ["ada/2/6/33.33/75/", "ada/2/6/33.33/40/", "ada/4/6/66.67/98.5/ini", "kosong/0/6/-/-/", "gagal/0/6/-/-/", "ada/0/6/0/-/",
    ...Array(7).fill("kosong/0/6/-/-/"), "memuat/0/6/-/-/"];
  if (tren.per.length !== 14 || tren.per.map(kol).join("|") !== harapTren.join("|")) salah.push(`hkTrenMurni per pertemuan ${tren.per.map(kol).join("|")}`);
  if (tren.per.map((p) => p.no).join() !== "1,2,3,4,5,6,7,9,10,11,12,13,14,15" || tren.per.map((p) => p.slot).join() !== "1,2,3,4,5,6,7,8,9,10,11,12,13,14") salah.push(`hkTrenMurni label kolom harus pertemuan 1–7, 9–15 (dapat ${tren.per.map((p) => p.no).join()})`);
  if (!(tren.berdata === 4 && Math.abs(tren.rataHadir - 100 / 3) < 1e-9 && Math.abs(tren.rataNilai - 213.5 / 3) < 1e-9 && tren.terendah === 6 && tren.gagal === 1 && tren.memuat === 1 && tren.roster === 6)) {
    salah.push(`ringkasan tren ${JSON.stringify(Object.assign({}, tren, { per: tren.per.length }))} harus berdata 4, rataHadir 33,33, rataNilai 71,17, terendah 6, gagal 1, memuat 1`);
  }
  if (JSON.stringify(petaTren) !== salinanTren) salah.push("hkTrenMurni tidak boleh mengubah data mentah");
  const tren40 = M.hkTrenMurni({ 1: petaTren[1] }, roster, isSim, 40, 1);
  if (tren40.per[0].rata !== 81.5 || !tren40.per[0].ini) salah.push(`total 40: nilai NIM 1/2 = 100 (dijepit)/63, rata 81,5 (dapat ${tren40.per[0].rata})`);
  const trenKosong = M.hkTrenMurni(Object.assign({ 3: ok([]) }, ...Array.from({ length: 14 }, (_, i) => ({ [i + 1]: ok(null) }))), roster, isSim, 50, 3);
  if (!(trenKosong.berdata === 0 && trenKosong.rataHadir === null && trenKosong.rataNilai === null && trenKosong.terendah === null && trenKosong.per.every((p) => p.status === "kosong") && trenKosong.per[2].ini)) {
    salah.push("tren semua kosong: berdata 0, rata null, terendah null, semua 'kosong'");
  }
  const trenMuat = M.hkTrenMurni({}, roster, isSim, 50, 3);
  if (!(trenMuat.memuat === 14 && trenMuat.berdata === 0 && trenMuat.per.every((p) => p.status === "memuat"))) salah.push("tren tanpa data: semua 'memuat'");
  {
    // Pertemuan yang jadwalnya belum berakhir = 'berlangsung': digambar, tetapi tidak ikut rata-rata/terendah (review 13 Okt 2026:
    // TTL P4 masih berjalan sampai 16 Okt dan sempat disebut "kehadiran terendah").
    const KINI = Date.parse("2026-10-13T05:00:00.000Z");
    const jalanJ = { due: "2026-10-16T23:59", duration: 7, start: "2026-10-09T16:59:00.000Z", end: "2026-10-16T16:59:00.000Z" };
    const selesaiJ = { start: "2026-10-02T16:59:00.000Z", end: "2026-10-09T16:59:00.000Z" };
    const nantiJ = { start: "2026-10-16T16:59:00.000Z", end: "2026-10-23T16:59:00.000Z" };
    const pj = Object.assign({}, petaTren, { 3: Object.assign({}, petaTren[3], { jadwal: selesaiJ }), 4: ok([{ nim: "1", role: "student", points: 10 }, { nim: "2", role: "student", points: 0 }]),
      5: ok(null), 6: ok(null), 7: ok([]) });
    pj[4].jadwal = jalanJ; pj[5].jadwal = jalanJ; pj[6].jadwal = nantiJ; pj[7].jadwal = { due: "2026-10-13T23:59", duration: 7 };
    const tj = M.hkTrenMurni(pj, roster, isSim, 50, 3, KINI);
    const st = tj.per.map((p) => p.status).slice(0, 7).join();
    if (st !== "ada,ada,ada,berlangsung,berlangsung,kosong,berlangsung" || tj.berlangsung !== 3 || tj.berdata !== 3 || tj.terendah !== 1 && tj.terendah !== 2
      || Math.abs(tj.rataHadir - (100 / 3 + 100 / 3 + 200 / 3) / 3) > 1e-9 || tj.per[3].hadir !== 1 || tj.per[3].rata !== 20) {
      salah.push(`tren berlangsung: status ${st}, berlangsung ${tj.berlangsung}, berdata ${tj.berdata}, terendah ${tj.terendah}, rataHadir ${tj.rataHadir}, P4 ${JSON.stringify(tj.per[3])}`);
    }
    const tTanpaKini = M.hkTrenMurni(pj, roster, isSim, 50, 3);
    if (tTanpaKini.berlangsung !== 0) salah.push("tren tanpa kini: tidak ada yang 'berlangsung'");
    const tSelesai = M.hkTrenMurni(pj, roster, isSim, 50, 3, Date.parse("2026-10-17T00:00:00.000Z"));
    if (tSelesai.per[3].status !== "ada" || tSelesai.berlangsung !== 1 || tSelesai.per[4].status !== "kosong") salah.push(`tren sesudah jadwal berakhir: P4 'ada', P5 'kosong' (dapat ${tSelesai.per[3].status}/${tSelesai.per[4].status}/${tSelesai.berlangsung})`);
  }
  for (const [a, b, harap] of [[{}, { a: "1" }, []], [{ a: "1", b: "2" }, { a: "1", b: "3", c: "4" }, ["b", "c"]], [{ a: "1" }, {}, []]]) {
    if (!sama(M.hkUbahBarisMurni(a, b), harap)) salah.push(`hkUbahBarisMurni(${JSON.stringify(a)}, ${JSON.stringify(b)}) harus ${JSON.stringify(harap)}`);
  }
  for (const [m, harap] of [[0, [0, 1]], [3, [0, 1, 2, 3]], [5, [0, 1, 2, 3, 4, 5]], [7, [0, 4, 8]], [16, [0, 8, 16]]]) {
    if (!sama(M.hkTanggaMurni(m), harap)) salah.push(`hkTanggaMurni(${m}) harus ${JSON.stringify(harap)}`);
  }
  for (const [n, des, harap] of [[93.4762, 1, "93,5"], [100, 1, "100"], [0.65, 2, "0,65"], [null, 1, "0"]]) {
    if (M.hkFmtMurni(n, des) !== harap) salah.push(`hkFmtMurni(${n}, ${des}) harus ${harap}`);
  }
  return salah;
}

/**
 * Jalur tren (G5) di halaman ini dengan hkTrenJalurMurni scripts/hasil-keren.mjs: kolom halaman ini = nomor modul,
 * node visitors kolom itu = DB_PATH halaman, jadwalnya = SCHEDULE_PATH, dan tidak ada kolom yang membaca pertemuan-8
 * (UTS) atau pertemuan-16 (review 13 Okt 2026: Modul 8–14 = pertemuan-9..15 di kursus non-Matematika 4).
 */
let HK_JALUR_MURNI = null;
function periksaJalurTrenHalaman(html, relative) {
  if (!HK_JALUR_MURNI) {
    const a = HK_DATA.indexOf("function hkTrenPertemuanMurni("), b = HK_DATA.indexOf("function hkTrenJadwalMurni(");
    if (a < 0 || b < a) throw new Error("scripts/hasil-keren.mjs: hkTrenPertemuanMurni/hkTrenJalurMurni tidak ditemukan");
    HK_JALUR_MURNI = new Function(HK_DATA.slice(a, b) + "\nreturn hkTrenJalurMurni;")();
  }
  const nilai = (nama, t) => { const m = new RegExp("^const " + nama + " = " + (t ? "`([^`]*)`" : "'([^']*)'") + ";", "m").exec(html); return m ? m[1] : null; };
  const konst = { MODULE_ID: nilai("MODULE_ID"), PERTEMUAN: nilai("PERTEMUAN"), COURSE_ID: nilai("COURSE_ID") };
  const isi = (t) => (t === null ? null : t.replace(/\$\{(\w+)\}/g, (_, k) => (konst[k] == null ? "\u0000" : konst[k])));
  const db = isi(nilai("DB_PATH", true)), sj = isi(nilai("SCHEDULE_PATH", true));
  const modulNo = Number((/Modul-(\d+)\.html$/.exec(relative) || [])[1]);
  const j = HK_JALUR_MURNI(db, konst.MODULE_ID, sj, konst.PERTEMUAN);
  const salah = !j ? "jalur null (tren tidak tersedia)" : j.ini !== modulNo ? `kolom halaman ini ${j.ini}, harusnya ${modulNo}`
    : j.kolom[j.ini - 1].visitors !== db ? `visitors kolom ini ${j.kolom[j.ini - 1].visitors} != DB_PATH ${db}`
    : j.kolom[j.ini - 1].jadwal !== sj ? `jadwal kolom ini ${j.kolom[j.ini - 1].jadwal} != SCHEDULE_PATH ${sj}`
    : j.kolom.some((k) => /\/pertemuan-(8|1[6-9]|[2-9]\d)(\/|$)/.test(k.visitors) || /\/pertemuan-(8|1[6-9]|[2-9]\d)\//.test(k.jadwal)) ? "membaca pertemuan-8 (UTS) atau di luar pertemuan 1–15"
    : new Set(j.kolom.map((k) => k.visitors)).size !== 14 ? "segmen visitors ganda" : "";
  if (salah) throw new Error(`${relative}: jalur tren HASIL-KEREN salah: ${salah}; perbaiki hkTrenJalurMurni di scripts/hasil-keren.mjs`);
}

/** Halaman modul: percobaan wajib berblok lengkap; halaman lain wajib tanpa blok (jangkarnya diuji di memori). */
function periksaHasilKeren(html, relative, catat = true) {
  const saran = "; run node scripts/hasil-keren.mjs";
  if (catat) periksaJalurTrenHalaman(html, relative);
  if (!(HASIL_KEREN_SEMUA || HASIL_KEREN_HALAMAN.has(relative))) {
    for (const t of ["HASIL-KEREN", "hasil-keren-style", 'id="hkPanel"']) {
      if (html.includes(t)) throw new Error(`${relative}: blok HASIL-KEREN hanya untuk halaman percobaan (memuat ${t}); tambahkan ke HALAMAN di scripts/hasil-keren.mjs dan HASIL_KEREN_HALAMAN${saran}`);
    }
    if (catat) { try { hkPasang(html, relative); } catch (e) { hasilKerenJangkarGagal.push(`${relative}: ${e.message}`); } }
    return;
  }
  const masalah = periksaStrukturHasilKeren(html);
  if (!masalah.length) {
    try { if (hkPasang(html, relative) !== html) masalah.push("halaman belum mutakhir (pasang mengubah halaman)"); } catch (e) { masalah.push(`pasang gagal: ${e.message}`); }
    const c = hkCabut(html);
    if (/HASIL-KEREN|hasil-keren-style|id="hkPanel"/.test(c)) masalah.push("cabut tidak membuang semua blok");
    try { masalah.push(...periksaStrukturHasilKeren(hkPasang(c, relative)).map((m) => `sesudah cabut lalu pasang: ${m}`)); } catch (e) { masalah.push(`pasang sesudah cabut gagal: ${e.message}`); }
  }
  const ambil = (awal, akhir) => { const a = html.indexOf(awal), z = html.indexOf(akhir, a); return a < 0 || z < 0 ? "" : html.slice(a, z + akhir.length); };
  masalah.push(...periksaIsiHasilKeren({
    css: ambil('<style id="hasil-keren-style">', "</style>"),
    panel: ambil("      <!-- HASIL-KEREN:PANEL BEGIN", "<!-- HASIL-KEREN:PANEL END v3 -->\n"),
    data: ambil("// HASIL-KEREN:DATA BEGIN", "// HASIL-KEREN:DATA END v3\n"),
  }, html));
  if (masalah.length) throw new Error(`${relative}: HASIL-KEREN: ${masalah.join("; ")}${saran}`);
  if (catat) {
    hasilKerenHalaman += 1;
    if (!hasilKerenContoh) hasilKerenContoh = { html, relative };
  }
}

/** Uji mutasi: halaman/blok yang dirusak harus ditolak; halaman dengan <style> lain sesudah CSS HASIL-KEREN harus lolos. */
function ujiMutasiHasilKeren() {
  if (!hasilKerenContoh) throw new Error("ujiMutasiHasilKeren: tidak ada halaman percobaan");
  const { html, relative } = hasilKerenContoh;
  const gagal = (f) => { try { f(); return false; } catch (e) { return true; } };
  const ganti = (teks, a, b, nama) => { if (!teks.includes(a)) throw new Error(`uji mutasi HASIL-KEREN "${nama}": teks acuan tidak ditemukan`); return teks.replace(a, () => b); };
  for (const [nama, salinan] of [
    ["blok DATA dihapus", ganti(html, HK_DATA, "", "DATA")],
    ["PANEL digandakan", ganti(html, HK_PANEL, HK_PANEL + HK_PANEL, "PANEL")],
    ["CSS dipindah ke <body>", ganti(html, HK_CSS + "\n", "", "CSS").replace("</body>", () => HK_CSS + "\n</body>")],
  ]) {
    if (!gagal(() => periksaHasilKeren(salinan, relative, false))) throw new Error(`${relative}: validator menerima halaman HASIL-KEREN bermutasi (${nama})`);
  }
  {
    const gm = "Getaran-Mekanik/Modul/Modul-1.html";
    const isi = fs.readFileSync(path.join(root, gm), "utf8");
    if (HASIL_KEREN_SEMUA) {
      // Sesudah rollout semua halaman wajib memuat blok: halaman yang bloknya dicabut harus ditolak.
      const dicabut = hkCabut(isi);
      if (dicabut === isi) throw new Error(`${gm}: uji mutasi HASIL-KEREN butuh halaman yang memuat blok (rollout)`);
      if (!gagal(() => periksaHasilKeren(dicabut, gm, false))) throw new Error(`${gm}: validator menerima halaman tanpa blok HASIL-KEREN sesudah rollout`);
    } else {
      const terpasang = hkPasang(isi, gm);
      if (!gagal(() => periksaHasilKeren(terpasang, gm, false))) throw new Error(`${gm}: validator menerima blok HASIL-KEREN di halaman bukan percobaan`);
    }
  }
  const blok = { css: HK_CSS, panel: HK_PANEL, data: HK_DATA };
  if (periksaIsiHasilKeren(blok, html).length) throw new Error("ujiMutasiHasilKeren: isi blok acuan ditolak");
  for (const [nama, ubah] of [
    ["blok reduced-motion dibuang", { css: HK_CSS.replace(/@media \(prefers-reduced-motion:reduce\)\{[\s\S]*?\n\}\n/, "") }],
    // Gerak v3: tak berujung hanya siaga hkSiaga* 3–7 dtk dengan fase diam; setiap ikon bersiaga; delay berbeda;
    // reduced-motion mencakup semua (termasuk ::after kilau); jeda mencakup ikon.
    ["infinite pada animasi masuk 🏆 (hkAyun)", { css: ganti(HK_CSS, "hkAyun 1.1s ease-in-out .45s 2 backwards}", "hkAyun 1.1s ease-in-out .45s infinite backwards}", "trofi") }],
    ["infinite di luar animation (transition)", { css: ganti(HK_CSS, "transition:scale .3s cubic-bezier(.34,1.56,.64,1)}\ndiv.hk-ikon", "transition:scale .3s cubic-bezier(.34,1.56,.64,1);animation-iteration-count:infinite}\ndiv.hk-ikon", "iterasi") }],
    ["durasi siaga 1,2 dtk", { css: ganti(HK_CSS, "--hk-gerak:hkSiagaApi 3.4s", "--hk-gerak:hkSiagaApi 1.2s", "durasi") }],
    ["siaga tanpa fase diam", { css: ganti(HK_CSS, "@keyframes hkSiagaDenyut{0%,26%,100%{transform:scale(1)}", "@keyframes hkSiagaDenyut{0%,100%{transform:scale(1)}", "diam") }],
    ["ikon ❌ tanpa animasi siaga", { css: ganti(HK_CSS, ".hk-i-absen{--hk-gerak:hkSiagaGeleng 5.6s ease-in-out 1.6s infinite,", ".hk-i-absen{--hk-gerak:", "absen") }],
    ["ikon 📈 tren tanpa kelas siaga", { css: ganti(HK_CSS, ".hk-i-tren{--hk-gerak:hkSiagaNaik 4.8s ease-in-out 3.8s infinite}\n", "", "tren") }],
    ["delay siaga serempak", { css: ganti(HK_CSS, "hkSiagaDenyut 3.8s ease-in-out 3.6s infinite", "hkSiagaDenyut 3.8s ease-in-out 1.6s infinite", "serempak") }],
    ["--hk-gerak tidak dipakai di tab Hasil", { css: ganti(HK_CSS, "#page-hasil.active .hk-ikon{animation:var(--hk-gerak,none)}", "#page-hasil.active .hk-ikon{opacity:1}", "pakai") }],
    ["reduced-motion tanpa ::after kilau", { css: HK_CSS.split("#page-hasil .hk-ikon::after,").join("") }],
    ["animasi tanpa cakupan reduced-motion", { css: ganti(HK_CSS, ".hk-panel[hidden]{display:none!important}", "#scheduleInfo{animation:hkPudar 1s ease-out}\n.hk-panel[hidden]{display:none!important}", "cakupan") }],
    ["jeda tanpa !important (dikalahkan shorthand ber-id)", { css: ganti(HK_CSS, "animation-play-state:paused!important}", "animation-play-state:paused}", "jeda-penting") }],
    ["jeda tanpa ikon", { css: ganti(HK_CSS, ".hk-jeda .hk-ikon,.hk-jeda .hk-ikon::after,", ".hk-jeda .hk-ikon::after,", "jeda") }],
    ["background-position di @keyframes", { css: ganti(HK_CSS, "@keyframes hkKilauLintas{from{transform:translateX(0) skewX(-18deg)}", "@keyframes hkKilauLintas{from{transform:translateX(0) skewX(-18deg);background-position:0 0}", "bgpos") }],
    ["box-shadow di @keyframes hk", { css: ganti(HK_CSS, "@keyframes hkPudar{from{opacity:0}", "@keyframes hkPudar{from{opacity:0;box-shadow:0 0 4px #fff}", "keyframes") }],
    // Review v3 (ketahanan): kaskade siaga, isi blok reduced-motion, kombinator saudara; (visual) warna/kontras/nowrap.
    ["infinite di blok reduced-motion", { css: ganti(HK_CSS, ".hk-panel *,.hk-panel>summary::after{transition:none!important}\n", ".hk-panel *,.hk-panel>summary::after{transition:none!important}\n#page-hasil .hk-ikon::before{animation:hkSentil .2s infinite}\n", "rm-infinite") }],
    ["animasi baru di blok reduced-motion", { css: ganti(HK_CSS, ".hk-panel *,.hk-panel>summary::after{transition:none!important}\n", ".hk-panel *,.hk-panel>summary::after{transition:none!important}\n#page-hasil .hk-ikon{animation:hkPop 1s!important}\n", "rm-gerak") }],
    ["reduced-motion: animation:none tanpa !important", { css: ganti(HK_CSS, "#page-hasil .pulse-dot,.hk-panel,.hk-panel *{animation:none!important}", "#page-hasil .pulse-dot,.hk-panel,.hk-panel *{animation:none}", "rm-penting") }],
    ["--hk-gerak:none menimpa siaga ❌", { css: ganti(HK_CSS, ".hk-panel[hidden]{display:none!important}", ".hk-i-absen{--hk-gerak:none}\n.hk-panel[hidden]{display:none!important}", "kaskade-a") }],
    ["animation:none lebih spesifik pada ❌", { css: ganti(HK_CSS, ".hk-panel[hidden]{display:none!important}", "#page-hasil.active .hk-ikon.hk-i-absen{animation:none}\n.hk-panel[hidden]{display:none!important}", "kaskade-b") }],
    ["siaga ❌ ditimpa animasi masuk saja", { css: ganti(HK_CSS, ".hk-panel[hidden]{display:none!important}", ".hk-i-absen{--hk-gerak:hkGoyang .6s ease-in-out .7s 1 backwards}\n.hk-panel[hidden]{display:none!important}", "kaskade-c") }],
    ["siaga 🥇🥈🥉 dibuang", { css: ganti(HK_CSS, "#rajinList>div>span:first-child{animation:hkSiagaMedali 4.8s ease-in-out var(--hk-fase,.6s) infinite}\n", "", "kaskade-d") }],
    ["siaga 🔥 daftar Keaktifan dibuang", { css: ganti(HK_CSS, "#aktifList .ka-ikon{animation:hkSiagaNyala 3.4s ease-in-out var(--hk-fase,.9s) infinite}\n", "", "kaskade-e") }],
    ["jeda dibatalkan play-state running", { css: ganti(HK_CSS, ".hk-panel[hidden]{display:none!important}", "#page-hasil .hk-jeda .hk-ikon{animation-play-state:running!important}\n.hk-panel[hidden]{display:none!important}", "kaskade-f") }],
    ["animasi masuk saja pada 🥇 baris pertama", { css: ganti(HK_CSS, ".hk-panel[hidden]{display:none!important}", "#rajinList>div:nth-child(1)>span:first-child{animation:hkPop .5s}\n.hk-panel[hidden]{display:none!important}", "kaskade-g") }],
    ["longhand animation-name pada ikon", { css: ganti(HK_CSS, ".hk-panel[hidden]{display:none!important}", "#page-hasil .hk-ikon.hk-i-hadir{animation-name:hkPop}\n.hk-panel[hidden]{display:none!important}", "kaskade-h") }],
    ["saudara .hk-panel~div beranimasi", { css: ganti(HK_CSS, ".hk-panel[hidden]{display:none!important}", "#leaderboardPanel .hk-panel~div{animation:hkPudar 1s}\n.hk-panel[hidden]{display:none!important}", "saudara-a") }],
    ["saudara #rajinList~div span beranimasi", { css: ganti(HK_CSS, ".hk-panel[hidden]{display:none!important}", "#rajinList~div span{animation:hkPudar 1s}\n.hk-panel[hidden]{display:none!important}", "saudara-b") }],
    ["warna tabel ber-ID (hover baris kalah)", { css: ganti(HK_CSS, ':where(#visitorTableBody) [style*="color:#64748b"]', '#visitorTableBody [style*="color:#64748b"]', "warna-id") }],
    ["NIM Keaktifan tidak dicerahkan", { css: ganti(HK_CSS, ',#aktifList div[style*="color:#64748b"]', "", "kontras-aktif") }],
    ["pil status nowrap di ponsel", { css: ganti(HK_CSS, "#visitorTableBody .vt-status>span{border-radius:999px!important;", "#visitorTableBody .vt-status>span{border-radius:999px!important;white-space:nowrap;", "nowrap") }],
    ["kelas ikon PANEL dibuang", { panel: ganti(HK_PANEL, '<span class="hk-ikon hk-i-kepingan" aria-hidden="true">', '<span class="hk-ikon" aria-hidden="true">', "panel-kelas") }],
    ["panel tidak mulai hidden", { panel: ganti(HK_PANEL, " open hidden>", " open>", "hidden") }],
    ["innerHTML di DATA", { data: ganti(HK_DATA, "function hkGanti(el) {\n", "function hkGanti(el) {\n  el.innerHTML = '';\n", "innerHTML") }],
    ["terlambat dihitung bolos", { data: ganti(HK_DATA, "isLate(v.timestamp) ? 'terlambat'", "isLate(v.timestamp) ? 'bolos'", "status") }],
    ["HK_MIN_PESERTA = 1", { data: ganti(HK_DATA, "const HK_MIN_PESERTA = 5;", "const HK_MIN_PESERTA = 1;", "ambang") }],
    ["rincian per soal untuk semua", { data: ganti(HK_DATA, "return gerbang === 'tampil' && dosen === true;", "return gerbang === 'tampil';", "rinci") }],
    ["?. di DATA", { data: ganti(HK_DATA, "function hkPersen(a, b) {", "function hkPersen(a, b) { void (a?.b);", "opsional") }],
    ["\\p{L} di DATA", { data: ganti(HK_DATA, "function hkSimbol(s) {", "function hkSimbol(s) { if (/\\p{L}/u.test(s)) return false;", "unicode") }],
    ["try { dibuang dari hkMulai", { data: ganti(HK_DATA, "(function hkMulai() {\n  try {", "(function hkMulai() {\n  {", "try") }],
    ["deteksi ResizeObserver dibuang", { data: HK_DATA.split("typeof ResizeObserver === 'function'").join("true") }],
    ["renderVisitors di komentar DATA", { data: ganti(HK_DATA, "// HASIL-KEREN:MURNI BEGIN", "// function renderVisitors(visitors){ (salinan)\n// HASIL-KEREN:MURNI BEGIN", "renderVisitors") }],
    ["fungsi murni memakai Date.now", { data: ganti(HK_DATA, "function hkFmtMurni(n, desimal) {", "function hkFmtMurni(n, desimal) {\n  if (Date.now() < 0) return '';", "murni") }],
    ["||= di DATA", { data: ganti(HK_DATA, "function hkGagal(e) {\n  HK.galat += 1;", "function hkGagal(e) {\n  HK.galat ||= 0;\n  HK.galat += 1;", "||=") }],
    ["pemisah angka di DATA", { data: ganti(HK_DATA, "}), 1600);", "}), 1_600);", "pemisah") }],
    ["gerbang per jenis dibuang", { data: ganti(HK_DATA, "return dosen === true || Number(pesertaJenis) >= HK_MIN_PESERTA;", "return true;", "jenis") }],
    ["MutationObserver tanpa hkAman", { data: ganti(HK_DATA, "const o = new MutationObserver(hkAman(fn));", "const o = new MutationObserver(fn);", "amati") }],
    ["penjaga ResizeObserver di komentar", { data: ganti(HK_DATA, "    if (typeof ResizeObserver === 'function') {\n      const ro", "    // typeof ResizeObserver === 'function'\n    {\n      const ro", "ro-komentar") }],
    ["penjaga auth di komentar", { data: ganti(HK_DATA, "    if (_auth && typeof _auth.onAuthStateChanged === 'function') _auth.onAuthStateChanged(", "    /* typeof _auth.onAuthStateChanged === 'function' */\n    _auth.onAuthStateChanged(", "auth-komentar") }],
    ["onValue tren tanpa onlyOnce (langganan)", { data: ganti(HK_DATA, "onValue(r, berhasil, galat, { onlyOnce: true })", "onValue(r, berhasil, galat, {})", "onlyOnce") }],
    ["ref( di luar hkTrenBaca", { data: ganti(HK_DATA, "  HK_TREN.waktu = kini;\n", "  HK_TREN.waktu = kini;\n  void ref(db, 'uji');\n", "ref-luar") }],
    ["tulis di hkTrenBaca", { data: ganti(HK_DATA, "    const r = ref(db, jalur);\n", "    const r = ref(db, jalur);\n    update(r, {});\n", "tulis") }],
    ["tren: poin 0 dihitung hadir", { data: ganti(HK_DATA, "nims.filter((n) => poin[n] > 0)", "nims.filter((n) => poin[n] >= 0)", "poin0") }],
    ["tren: NIM di luar daftar ikut dihitung", { data: ganti(HK_DATA, "      if (isSim(nim) || !dalam.has(nim)) continue;\n      const p = Number(v.points) || 0;", "      if (isSim(nim)) continue;\n      const p = Number(v.points) || 0;", "luar") }],
  ]) {
    const b = Object.assign({}, blok, ubah);
    if (b.css === blok.css && b.panel === blok.panel && b.data === blok.data) throw new Error(`uji mutasi HASIL-KEREN "${nama}" tidak mengubah blok`);
    if (!periksaIsiHasilKeren(b, html).length) throw new Error(`${relative}: validator menerima isi blok HASIL-KEREN bermutasi (${nama})`);
  }
  // Mutasi perilaku yang lolos pemeriksaan statis harus ditolak uji runtime (jalur galat/pemulihan, pengamat, penjaga).
  for (const [nama, data] of [
    ["hkGagal tidak memulihkan (galat >= 300)", ganti(HK_DATA, "if (HK.galat >= 3 && !HK.mati) hkPulihkan();", "if (HK.galat >= 300 && !HK.mati) hkPulihkan();", "galat")],
    ["hkPulihkan tidak menyembunyikan panel", ganti(HK_DATA, "  coba(() => { const p = document.getElementById('hkPanel'); if (p) p.hidden = true; });\n", "", "sembunyi")],
    ["hkPulihkan tidak memutus pengamat", ganti(HK_DATA, "  while (HK_PENGAMAT.length) { const o = HK_PENGAMAT.pop(); coba(() => o.disconnect()); }\n", "", "putus")],
    ["hkPulihkan tidak melepas hk-masuk/hk-jeda", ganti(HK_DATA, "    if (el) el.classList.remove('hk-masuk', 'hk-jeda');\n", "    if (el) void 0;\n", "lepas")],
    ["hkAman tanpa try", ganti(HK_DATA, "    try { return fn.apply(this, arguments); } catch (e) { hkGagal(e); return undefined; }", "    return fn.apply(this, arguments);", "aman")],
    ["try per kartu dibuang", ganti(ganti(HK_DATA, "    try {\n      if (umum) {", "    {\n      if (umum) {", "kartu-a"),
      "    } catch (e) {\n      HK_KARTU[id] = '';\n      hkGagal(e);\n      hkKosong(document.getElementById(id + 'Isi'), '⚠ Grafik tidak bisa digambar.');\n    }\n", "    }\n", "kartu-b")],
    ["auth tanpa penjaga", ganti(HK_DATA, "    if (_auth && typeof _auth.onAuthStateChanged === 'function') _auth.onAuthStateChanged(", "    _auth.onAuthStateChanged(", "auth")],
    ["IntersectionObserver mengamati seluruh papan", ganti(HK_DATA, "        HK_BAGIAN.forEach((b) => io.observe(b));", "        io.observe(papan);", "io")],
    ["IntersectionObserver hanya kisi papan (v2)", ganti(HK_DATA, "[papan && papan.children[0], papan && papan.children[1], panel, kepala, id('scheduleInfo'), id('scheduleMissingDosen')]", "[papan && papan.children[0]]", "io-v2")],
    ["IntersectionObserver tanpa kepala seksi/jadwal/banner (v3 awal)", ganti(HK_DATA, ", panel, kepala, id('scheduleInfo'), id('scheduleMissingDosen')]", ", panel]", "io-v3")],
    ["kepala seksi = wadah papan diamati", ganti(HK_DATA, "      for (let p = papan; p && kepala; p = p.parentNode) if (p === kepala) kepala = null;\n", "      kepala = halaman.children[1] || kepala;\n", "io-wadah")],
    ["hk-jeda dipasang di #leaderboardPanel", ganti(HK_DATA, "if (e.target && e.target.classList) e.target.classList.toggle('hk-jeda', !e.isIntersecting);", "papan.classList.toggle('hk-jeda', !e.isIntersecting);", "io-papan")],
    ["hkPulihkan tidak melepas hk-jeda bagian", ganti(HK_DATA, "  HK_BAGIAN.forEach((b) => coba(() => b.classList.remove('hk-jeda')));\n", "", "jeda-pulih")],
    ["fase ikon daftar tidak diset", ganti(HK_DATA, "          hkFase(el, x);\n", "", "fase")],
    ["fase ikon daftar lewat animationDelay (v2)", ganti(HK_DATA, "s.style.setProperty('--hk-fase', ", "s.style.animationDelay = (", "fase-v2")],
    ["fase tanpa jarak antarikon", ganti(HK_DATA, "(((kini - i * 400) % periode + periode) % periode)", "((kini % periode + periode) % periode)", "fase-jarak")],
    ["status baris tidak ditandai sesudah render", ganti(HK_DATA, "      amati(tbody, { childList: true }, () => {\n        hkTandaiStatus();\n", "      amati(tbody, { childList: true }, () => {\n", "status")],
    ["status ⏰ dibaca tepat", ganti(HK_DATA, "['⏰', 'terlambat']", "['⏰', 'tepat']", "status-salah")],
    ["kepala papan tanpa span teks", ganti(HK_DATA, "  judul.insertBefore(teks, sisa);\n  teks.appendChild(sisa);\n  judul.classList.add('hk-kepala');", "  judul.classList.add('hk-kepala');", "kepala")],
    ["hk-baru tidak dilepas", ganti(HK_DATA, "              setTimeout(hkAman(() => r.classList.remove('hk-baru')), 1500);\n", "", "baru")],
    ["tren dibaca ulang tiap gambar (tanpa cache 10 menit)", ganti(HK_DATA, "  if (HK_TREN.waktu && kini - HK_TREN.waktu < HK_TREN_SEGAR_MS) return;\n", "", "cache")],
    ["tren dibaca sebelum panel terlihat", ganti(ganti(HK_DATA, "  // Node pertemuan lain dibaca hanya bila panel benar-benar terlihat (sekali, lalu paling cepat 10 menit sekali).\n  hkTrenMuat();\n", "", "muat-a"),
      "function hkGambar() {\n", "function hkGambar() {\n  hkTrenMuat();\n", "muat-b")],
    ["lemparan get tidak ditangkap", ganti(HK_DATA, "  } catch (e) { galat(); }\n}", "  } catch (e) { throw e; }\n}", "tangkap")],
    ["penolakan get dianggap galat kode", ganti(HK_DATA, "  const galat = sekali(() => gagal());", "  const galat = sekali(() => { throw new Error('uji tren'); });", "tolak")],
    ["baca menggantung tidak pernah gagal", ganti(HK_DATA, "  setTimeout(hkAman(() => { Object.keys(tunggu).forEach((k) => tuntas(tunggu[k], { baca: 'gagal' })); }), HK_TREN_TUNGGU_MS);\n", "", "gantung")],
    // Review 13 Okt 2026 (ketahanan tren): mutasi berikut dulu lolos validator.
    ["muat ulang mengosongkan data lama", ganti(HK_DATA, "  HK_TREN.gen += 1;\n", "  HK_TREN.gen += 1;\n  HK_TREN.peta = {};\n", "kosongkan")],
    ["cache 5 menit", ganti(HK_DATA, "const HK_TREN_SEGAR_MS = 600000;", "const HK_TREN_SEGAR_MS = 300000;", "segar-5")],
    ["cache 75 detik", ganti(HK_DATA, "const HK_TREN_SEGAR_MS = 600000;", "const HK_TREN_SEGAR_MS = 75000;", "segar-75")],
    ["hkAman dibuang dari sekali dan timer tren", ganti(ganti(HK_DATA, "  const sekali = (f) => hkAman(function (x) { if (selesai) return; selesai = true; f(x); });",
      "  const sekali = (f) => function (x) { if (selesai) return; selesai = true; f(x); };", "sekali"),
      "  setTimeout(hkAman(() => { Object.keys(tunggu).forEach((k) => tuntas(tunggu[k], { baca: 'gagal' })); }), HK_TREN_TUNGGU_MS);",
      "  setTimeout(() => { Object.keys(tunggu).forEach((k) => tuntas(tunggu[k], { baca: 'gagal' })); }, HK_TREN_TUNGGU_MS);", "timer")],
    ["hasil generasi lama diterima", ganti(HK_DATA, "    if (gen !== HK_TREN.gen || (!tunggu[w.kunci] && isi.baca !== 'ok')) return;", "    if (!tunggu[w.kunci] && isi.baca !== 'ok') return;", "gen")],
    ["kegagalan menimpa data lama", ganti(HK_DATA, "    if (isi.baca !== 'ok' && lama && lama.baca === 'ok') return;\n", "", "timpa")],
    ["sukses terlambat dibuang", ganti(HK_DATA, "    if (gen !== HK_TREN.gen || (!tunggu[w.kunci] && isi.baca !== 'ok')) return;", "    if (gen !== HK_TREN.gen || !tunggu[w.kunci]) return;", "terlambat")],
    ["segmen visitors = awalan + nomor modul (membaca pertemuan-8)", ganti(HK_DATA, "    const seg = m[1] + (ikutPertemuan ? no : slot);", "    const seg = m[1] + slot;", "seg")],
    ["jadwal pertemuan lain tidak dipakai", ganti(HK_DATA, "jadwal: (jd && jd.baca === 'ok') ? jd.data : null };", "jadwal: null };", "jadwal")],
    ["pertemuan berlangsung ikut rata-rata", ganti(HK_DATA, "    x.status = jalan ? 'berlangsung' : 'ada';", "    x.status = 'ada';", "berlangsung")],
  ]) {
    if (!gagal(() => ujiRuntimeHasilKeren(html, relative, data))) throw new Error(`${relative}: uji runtime menerima blok DATA HASIL-KEREN bermutasi (${nama})`);
  }
  // Positif: <style> penyuntik lain disisip sebelum </head> (sesudah CSS HASIL-KEREN) tidak membuat halaman ditolak
  // (CSS diganti di tempat; posisi diperiksa, bukan bolak-balik byte).
  const lain = html.replace("</head>", () => '<style id="uji-lain"></style>\n</head>');
  try { periksaHasilKeren(lain, relative, false); } catch (e) { throw new Error(`${relative}: <style> lain sesudah CSS HASIL-KEREN harus tetap lolos: ${e.message}`); }
}

/**
 * DOM tiruan kecil untuk uji runtime blok HASIL-KEREN:DATA di node:vm (pola ujiRuntimeForumPoin):
 * elemen/teks, atribut, classList, style, MutationObserver yang dikirim manual, jam virtual
 * (setTimeout/requestAnimationFrame/Date.now), dan pengurai HTML sederhana untuk markup tab Hasil halaman.
 */
function domUjiHasilKeren(opsi) {
  const NS_SVG = "http://www.w3.org/2000/svg";
  const pengamat = [];
  const jam = { kini: opsi.kini, antre: [], id: 0 };
  const catat = (target, jenis, nama) => {
    for (const o of pengamat) {
      for (const [node, op] of o.amatan) {
        let cocok = node === target;
        if (!cocok && op.subtree) for (let p = target.parentNode; p; p = p.parentNode) if (p === node) { cocok = true; break; }
        if (!cocok) continue;
        if (jenis === "childList" && !op.childList) continue;
        if (jenis === "attributes" && (!op.attributes || (op.attributeFilter && !op.attributeFilter.includes(nama)))) continue;
        if (jenis === "characterData" && !op.characterData) continue;
        o.antre.push({ type: jenis, target, attributeName: nama || null });
        break;
      }
    }
  };
  class Simpul {
    constructor() { this.parentNode = null; this.childNodes = []; }
    get firstChild() { return this.childNodes[0] || null; }
    get nextSibling() { const p = this.parentNode; return p ? p.childNodes[p.childNodes.indexOf(this) + 1] || null : null; }
  }
  class Teks extends Simpul {
    constructor(t) { super(); this.nodeType = 3; this._t = String(t); }
    get nodeValue() { return this._t; }
    set nodeValue(v) { this._t = String(v); catat(this, "characterData"); }
    get textContent() { return this._t; }
    set textContent(v) { this.nodeValue = v; }
  }
  class Elemen extends Simpul {
    constructor(tag, ns) {
      super();
      this.nodeType = 1;
      this.namespaceURI = ns || "http://www.w3.org/1999/xhtml";
      this.tagName = ns === NS_SVG ? tag : String(tag).toUpperCase();
      this._a = {};
      this._dengar = {};
      const el = this;
      const gaya = {};
      this.style = new Proxy(gaya, {
        get(t, k) {
          if (k === "cssText") return el._a.style || "";
          if (k === "setProperty") return (n, v) => { t[n] = String(v); };
          if (k === "removeProperty") return (n) => { delete t[n]; };
          return k in t ? t[k] : "";
        },
        set(t, k, v) { if (k === "cssText") el.setAttribute("style", v); else t[k] = String(v); return true; },
      });
      const daftar = () => String(el._a.class || "").split(/\s+/).filter(Boolean);
      this.classList = {
        contains: (k) => daftar().includes(k),
        add: (...k) => { const a = daftar(); for (const x of k) if (!a.includes(x)) a.push(x); el.setAttribute("class", a.join(" ")); },
        remove: (...k) => { el.setAttribute("class", daftar().filter((x) => !k.includes(x)).join(" ")); },
        toggle: (k, v) => { const mau = v === undefined ? !daftar().includes(k) : !!v; if (mau) el.classList.add(k); else el.classList.remove(k); return mau; },
      };
    }
    get children() { return this.childNodes.filter((n) => n.nodeType === 1); }
    get firstElementChild() { return this.children[0] || null; }
    get previousElementSibling() { const p = this.parentNode; if (!p) return null; const s = p.children; return s[s.indexOf(this) - 1] || null; }
    get id() { return this._a.id || ""; }
    set id(v) { this.setAttribute("id", v); }
    get className() { return this._a.class || ""; }
    set className(v) { this.setAttribute("class", v); }
    get hidden() { return "hidden" in this._a; }
    set hidden(v) { if (v) this.setAttribute("hidden", ""); else this.removeAttribute("hidden"); }
    get open() { return "open" in this._a; }
    set open(v) { if (v) this.setAttribute("open", ""); else this.removeAttribute("open"); }
    get clientWidth() { return (opsi.lebar && opsi.lebar[this.id]) || 0; }
    get offsetWidth() { return this.clientWidth; }
    get textContent() { return this.childNodes.map((n) => n.textContent).join(""); }
    set textContent(v) {
      for (const c of this.childNodes) c.parentNode = null;
      this.childNodes = String(v) === "" ? [] : [new Teks(v)];
      for (const c of this.childNodes) c.parentNode = this;
      catat(this, "childList");
    }
    getAttribute(n) { return n in this._a ? this._a[n] : null; }
    setAttribute(n, v) { this._a[n] = String(v); catat(this, "attributes", n); }
    removeAttribute(n) { if (n in this._a) { delete this._a[n]; catat(this, "attributes", n); } }
    hasAttribute(n) { return n in this._a; }
    _lepas(c) { const i = this.childNodes.indexOf(c); if (i >= 0) this.childNodes.splice(i, 1); c.parentNode = null; }
    insertBefore(c, ref) {
      if (c.parentNode) c.parentNode._lepas(c);
      const i = ref ? this.childNodes.indexOf(ref) : -1;
      if (ref && i < 0) throw new Error("insertBefore: ref bukan anak");
      if (i < 0) this.childNodes.push(c); else this.childNodes.splice(i, 0, c);
      c.parentNode = this;
      catat(this, "childList");
      return c;
    }
    appendChild(c) { return this.insertBefore(c, null); }
    removeChild(c) { if (c.parentNode !== this) throw new Error("removeChild: bukan anak"); this._lepas(c); catat(this, "childList"); return c; }
    replaceChildren(...anak) {
      for (const c of this.childNodes) c.parentNode = null;
      this.childNodes = [];
      for (const c of anak) { if (c.parentNode) c.parentNode._lepas(c); this.childNodes.push(c); c.parentNode = this; }
      catat(this, "childList");
    }
    insertAdjacentElement(pos, el) {
      if (opsi.sisipGagal && opsi.sisipGagal === this.id) throw new Error("insertAdjacentElement uji gagal");
      if (pos !== "afterend" || !this.parentNode) throw new Error("insertAdjacentElement: hanya afterend");
      this.parentNode.insertBefore(el, this.nextSibling);
      return el;
    }
    addEventListener(t, f) { (this._dengar[t] = this._dengar[t] || []).push(f); }
    removeEventListener(t, f) { this._dengar[t] = (this._dengar[t] || []).filter((x) => x !== f); }
    picu(t) { for (const f of (this._dengar[t] || []).slice()) f({ type: t, target: this }); }
    getTotalLength() { return 321.5; }
  }
  const semua = function* (akar) { for (const c of akar.children) { yield c; yield* semua(c); } };
  const akar = new Elemen("body");
  const dok = {
    body: akar,
    createElement: (t) => new Elemen(t),
    createElementNS: (ns, t) => new Elemen(t, ns),
    createTextNode: (t) => new Teks(t),
    getElementById: (id) => {
      if (opsi.tanpaElemen) return null;
      if (opsi.idGagal && opsi.idGagal === id) throw new Error(`getElementById(${id}) uji gagal`);
      for (const e of semua(akar)) if (e.id === id) return e; return null; },
  };
  const ent = (s) => s.replace(/&nbsp;/g, " ").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, "&");
  const VOID = new Set(["area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "source", "track", "wbr"]);
  function urai(induk, teks) {
    const tumpuk = [induk];
    const rx = /<!--[\s\S]*?-->|<\/([a-zA-Z][\w-]*)\s*>|<([a-zA-Z][\w-]*)((?:\s+[^\s=/>]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+))?)*)\s*(\/?)>|([^<]+)/g;
    let m;
    while ((m = rx.exec(teks))) {
      const atas = tumpuk[tumpuk.length - 1];
      if (m[0].startsWith("<!--")) continue;
      if (m[1]) {
        for (let i = tumpuk.length - 1; i > 0; i -= 1) if (tumpuk[i].tagName.toLowerCase() === m[1].toLowerCase()) { tumpuk.length = i; break; }
        continue;
      }
      if (m[2]) {
        const svg = m[2].toLowerCase() === "svg" || atas.namespaceURI === NS_SVG;
        const el = svg ? new Elemen(m[2], NS_SVG) : new Elemen(m[2]);
        for (const a of (m[3] || "").matchAll(/([^\s=/>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g)) {
          el._a[a[1]] = ent(a[2] !== undefined ? a[2] : a[3] !== undefined ? a[3] : a[4] !== undefined ? a[4] : "");
        }
        atas.childNodes.push(el);
        el.parentNode = atas;
        if (!m[4] && !VOID.has(m[2].toLowerCase())) tumpuk.push(el);
        continue;
      }
      const t = new Teks(ent(m[5]));
      atas.childNodes.push(t);
      t.parentNode = atas;
    }
  }
  class PengamatMutasi {
    constructor(cb) { this.cb = cb; this.amatan = []; this.antre = []; pengamat.push(this); }
    observe(node, op) { if (!node) throw new Error("observe: node kosong"); this.amatan.push([node, op || {}]); }
    disconnect() { this.amatan = []; this.antre = []; }
    takeRecords() { const r = this.antre; this.antre = []; return r; }
  }
  const kirimMutasi = () => {
    for (let putaran = 0; putaran < 50; putaran += 1) {
      let ada = false;
      for (const o of pengamat) {
        if (!o.antre.length) continue;
        const r = o.antre;
        o.antre = [];
        ada = true;
        o.cb(r, o);
      }
      if (!ada) return;
    }
    throw new Error("mutasi berulang tanpa henti (pengamat memicu dirinya sendiri)");
  };
  const setTimeoutU = (fn, ms) => { jam.id += 1; jam.antre.push({ id: jam.id, t: jam.kini + Math.max(0, Number(ms) || 0), fn }); return jam.id; };
  const clearTimeoutU = (id) => { jam.antre = jam.antre.filter((x) => x.id !== id); };
  const majukan = (ms) => {
    const akhir = jam.kini + ms;
    for (;;) {
      kirimMutasi();
      jam.antre.sort((a, b) => (a.t - b.t) || (a.id - b.id));
      const x = jam.antre[0];
      if (!x || x.t > akhir) break;
      jam.antre.shift();
      jam.kini = Math.max(jam.kini, x.t);
      x.fn(jam.kini);
    }
    jam.kini = akhir;
    kirimMutasi();
  };
  class DateU extends Date {
    constructor(...a) { if (a.length) super(...a); else super(jam.kini); }
    static now() { return jam.kini; }
  }
  const ro = [];
  const io = [];
  class PengamatUkuran { constructor(cb) { this.cb = cb; this.putus = false; ro.push(this); } observe() {} disconnect() { this.putus = true; } }
  class PengamatPotong {
    constructor(cb) { this.cb = cb; this.target = []; this.putus = false; io.push(this); }
    observe(node) { this.target.push(node); }
    disconnect() { this.target = []; this.putus = true; }
  }
  return { dok, akar, urai, Elemen, Teks, jam, majukan, kirimMutasi, DateU, PengamatMutasi, PengamatUkuran, PengamatPotong, ro, io, pengamat, semua: () => [...semua(akar)], setTimeoutU, clearTimeoutU };
}

/**
 * Uji runtime blok HASIL-KEREN:DATA (pilot): wajib — (a) tanpa elemen/pengamat tidak melempar dan skrip sesudahnya
 * tetap jalan; (a') tanpa pengamat dan dengan _auth tanpa onAuthStateChanged/null tetap menggambar tanpa peringatan;
 * (b) penyisipan angka bayangan gagal -> tampilan asli pulih (tanpa hk-sr, panel tersembunyi); (c) tiga galat runtime
 * sesudah panel tampil -> hkPulihkan (pengamat diputus, kelas gerak dilepas, panel tersembunyi, tidak menggambar lagi);
 * (d) galat satu kartu tidak menggagalkan kartu lain; (e) G5 Tren: node pertemuan lain dibaca hanya saat panel terlihat,
 * sekali per pembukaan (cache 10 menit), get melempar/ditolak/menggantung hanya menandai pertemuan itu, tanpa get
 * memakai onValue onlyOnce. ujiMutasiHasilKeren menjalankan fungsi ini pada DATA bermutasi.
 * Juga (syarat rollout, dijalankan sekarang): 18 ikon, 30 pemicu = 1 gambar, tab tersembunyi = 0 gambar, render
 * ulang sesudah jendela buka tab tanpa hk-masuk (hanya hk-baru pada baris berubah), reduced-motion tanpa
 * hk-masuk/hk-baru, SVG ber-role img + <title>, angka donat = kartu statistik, gerbang dosen G3/G4, keadaan memuat.
 */
function ujiRuntimeHasilKeren(html, relative, DATA) {
  const salah = [];
  const awalHasil = html.indexOf('<div class="page" id="page-hasil">');
  const akhirHasil = html.indexOf("</div><!-- end page-hasil -->", awalHasil);
  const tombol = (html.match(/<button class="nav-tab" id="tab-hasil"[^>]*>[^<]*<\/button>/) || [])[0];
  if (awalHasil < 0 || akhirHasil < 0 || !tombol) throw new Error(`${relative}: markup tab Hasil untuk uji runtime HASIL-KEREN tidak ditemukan`);
  const markup = `<nav><div class="nav-tabs">${tombol}</div></nav>` + html.slice(awalHasil, akhirHasil + 6);
  const MULAI = Date.parse("2026-10-13T05:00:00.000Z");
  const JADWAL = { start: "2026-10-02T16:59:00.000Z", end: "2026-10-09T16:59:00.000Z", due: "2026-10-09T23:59", duration: 7 };
  const ROSTER = ["1", "2", "3", "4", "5", "6", "41399999901"].map((nim) => ({ nim, nama: "Mhs " + nim }));
  const KUNJUNGAN = () => [
    { nim: "1", nama: "x", role: "student", points: 50, timestamp: "2026-10-03T01:00:00.000Z", visitCount: 3, poinPertama: "2026-10-03T01:05:00.000Z", scoredQuestions: "mc1,mc2,c1_comp,c11_comp" },
    { nim: "2", nama: "x", role: "student", points: 40.4, timestamp: "2026-10-10T01:00:00.000Z", visitCount: 1, pointTimestamp: "2026-10-10T17:00:00.000Z", scoredQuestions: "mc1,mc2_mc_used,c1_comp_used" },
    { nim: "3", nama: "x", role: "student", points: 45, timestamp: "2026-10-05T01:00:00.000Z", visitCount: 2, poinPertama: "2026-10-11T00:00:00.000Z", scoredQuestions: "mc1,c2_comp" },
    { nim: "4", nama: "x", role: "student", points: 30, timestamp: "2026-10-04T01:00:00.000Z", visitCount: 2, poinPertama: "2026-10-06T00:00:00.000Z", scoredQuestions: "mc3,c3_comp_partial" },
    { nim: "5", nama: "x", role: "student", points: 0, timestamp: "2026-10-05T01:00:00.000Z", visitCount: 1, scoredQuestions: "mc1_mc_used" },
    { nim: "41399999901", nama: "x", role: "student", points: 50, timestamp: "2026-10-03T01:00:00.000Z" },
    { nim: "DOSEN", nama: "x", role: "dosen", points: 50, timestamp: "2026-10-03T01:00:00.000Z" },
  ];
  // Node visitors pertemuan lain (G5 Tren). P3 = pertemuan ini (data langsung _visitorsMentah = KUNJUNGAN()).
  // Kolom 8–14 = pertemuan-9..15 (pertemuan-8 = UTS tidak pernah dibaca); jadwal pertemuan lain dari AKAR_JADWAL.
  const AKAR_TREN = "visitors/kursus_uji/pertemuan-";
  const AKAR_JADWAL = "settings/kursus_uji/pertemuan-";
  const NO_LAIN = [1, 2, 4, 5, 6, 7, 9, 10, 11, 12, 13, 14, 15];
  const TREN = {
    [AKAR_TREN + 1]: { mhs_1: { nim: "1", role: "student", points: 45 }, mhs_2: { nim: "2", role: "student", points: 40 }, mhs_3: { nim: "3", role: "student", points: 30 },
      mhs_4: { nim: "4", role: "student", points: 0 }, mhs_5: { nim: "5", role: "student", points: 50 }, mhs_41399999901: { nim: "41399999901", role: "student", points: 50 },
      dosen: { nim: "DOSEN", role: "dosen", points: 50 }, mhs_9: { nim: "9", role: "student", points: 50 } },
    [AKAR_TREN + 2]: { mhs_1: { nim: "1", role: "student", points: 50 }, mhs_2: { nim: "2", role: "student", points: 20 }, tamu: { nim: "6", role: "guest", points: 50 } },
    [AKAR_TREN + 4]: { mhs_1: { nim: "1", role: "student", points: 25 } },
  };
  function buat(opsi) {
    const d = domUjiHasilKeren({ kini: MULAI, lebar: { hkPanel: 910, hkStatusIsi: 420, hkNilaiIsi: 420, hkWaktuIsi: 880, hkSoalIsi: 420, hkTrenIsi: 420 }, ...opsi });
    d.urai(d.akar, markup);
    const peringatan = [];
    // get() tiruan: thenable yang selesai lewat jam virtual; gagalTren[jalur] = "lempar" | "tolak" | "gantung" | "valLempar"
    // (snap.val() melempar); tundaTren[jalur] = ms (default 40). Data diambil SAAT dipanggil dari opsi.TREN (bila ada) atau
    // TREN, jadi uji bisa mengubah data/mode di tengah jalan (opsi dibaca ulang tiap panggilan).
    const tren = { panggil: [], onValue: [] };
    const nilaiTren = (p) => { const sumber = opsi.TREN || TREN; const isi = JSON.stringify(sumber[p] === undefined ? null : sumber[p]); return { val: () => JSON.parse(isi) }; };
    const getU = (r) => {
      tren.panggil.push(r.p);
      const mode = (opsi.gagalTren || {})[r.p];
      const tunda = (opsi.tundaTren || {})[r.p] || 40;
      if (mode === "lempar") throw new Error("uji: get melempar");
      const snap = mode === "valLempar" ? { val: () => { throw new Error("uji: val melempar"); } } : nilaiTren(r.p);
      return { then(ok, err) { d.setTimeoutU(() => { if (mode === "tolak") err(new Error("uji: get ditolak")); else if (mode !== "gantung") ok(snap); }, tunda); } };
    };
    const onValueU = (r, ok, err, op) => { tren.onValue.push({ p: r.p, op }); d.setTimeoutU(() => ok(nilaiTren(r.p)), 40); return () => {}; };
    const sb = {
      console: { warn: (...a) => peringatan.push(a.map((x) => (x && x.stack) || String(x)).join(" ")), log() {}, error: (...a) => peringatan.push(a.map(String).join(" ")) },
      Date: d.DateU, Math, Number, String, JSON, Object, Array, Set, Map, RegExp, Error, TypeError, Promise, Proxy,
      setTimeout: d.setTimeoutU, clearTimeout: d.clearTimeoutU,
      requestAnimationFrame: (fn) => d.setTimeoutU(() => fn(d.jam.kini), 16), cancelAnimationFrame: d.clearTimeoutU,
      document: d.dok,
      MutationObserver: opsi.tanpaPengamat ? undefined : d.PengamatMutasi,
      ResizeObserver: opsi.tanpaPengamat ? undefined : d.PengamatUkuran,
      IntersectionObserver: opsi.tanpaPengamat ? undefined : d.PengamatPotong,
      matchMedia: (q) => ({ matches: !!opsi.diam && /reduce/.test(q), addListener() {} }),
      SCORE_CONFIG: { MC_COUNT: 10, COMP_EZ_COUNT: 10, COMP_HARD_COUNT: 5, TOTAL: 50 },
      _previewMode: false, latestVisitors: [], masterStudents: [], masterFetchDone: false, _visitorsDiterima: false, currentSchedule: null,
      isSimulasiNim: (n) => String(n) === "41399999901", _keaktifanTotal: () => 50, _visitorsMentah: [],
      MODULE_ID: "pertemuan-3", DB_PATH: AKAR_TREN + "3", PERTEMUAN: "pertemuan-3", SCHEDULE_PATH: AKAR_JADWAL + "3/schedule", db: { uji: true }, ref: (dbx, p) => ({ p, db: dbx }),
      get: opsi.tanpaGet ? undefined : getU, onValue: onValueU,
      _auth: "auth" in opsi ? opsi.auth : { currentUser: null, _cb: [], onAuthStateChanged(cb) { this._cb.push(cb); cb(this.currentUser); return () => {}; } },
      getIdentityLocal: () => sb.__identitas, __identitas: null, __lanjut: false,
    };
    sb.window = sb;
    vm.createContext(sb);
    sb.isLate = (t) => !!(sb.currentSchedule && sb.currentSchedule.end) && new d.DateU(t).getTime() > new d.DateU(sb.currentSchedule.end).getTime();
    const id = (x) => d.dok.getElementById(x);
    // Tiruan renderVisitors/updateLeaderboard: statistik (aturan SAMAKAN v2), papan, dan baris tabel ditulis ulang.
    const render = () => {
      const peta = {};
      for (const v of sb.latestVisitors) if (v.role !== "dosen" && v.role !== "guest" && !sb.isSimulasiNim(v.nim) && !peta[v.nim]) peta[v.nim] = v;
      const ended = !!(sb.currentSchedule && d.jam.kini > Date.parse(sb.currentSchedule.end));
      let hadir = 0, absen = 0;
      const baris = [];
      for (const s of sb.masterStudents) {
        if (sb.isSimulasiNim(s.nim)) continue;
        const v = peta[s.nim];
        const punya = !!v && (v.points || 0) > 0;
        if (punya) hadir += 1; else if (ended) absen += 1;
        const r = d.dok.createElement("div");
        r.setAttribute("class", "vt-row");
        r.setAttribute("data-nim", s.nim);
        r.textContent = s.nama + " " + s.nim + " " + (v ? v.points : 0);
        // Pil status seperti renderVisitors (awal teks ✅/⏰/⏳/❌ menentukan kelas hk-st-*).
        const pil = d.dok.createElement("span");
        pil.setAttribute("class", "vt-status");
        pil.appendChild(d.dok.createElement("span")).textContent = punya ? (sb.isLate(v.timestamp) ? "⏰ Terlambat" : "✅ Tepat Waktu") : ended ? "❌ Bolos" : "⏳ Belum";
        r.appendChild(pil);
        baris.push(r);
      }
      id("statTotalMhs").textContent = String(sb.masterStudents.filter((s) => !sb.isSimulasiNim(s.nim)).length);
      id("statHadir").textContent = String(hadir);
      id("statAbsen").textContent = String(absen);
      // Papan ditulis ulang tiap render: 🥇🥈🥉 di #rajinList, 🔥 .ka-ikon di #aktifList (.ka-daftar > .ka-baris).
      id("rajinList").replaceChildren(...["🥇", "🥈", "🥉"].map((m) => { const b = d.dok.createElement("div"); b.appendChild(d.dok.createElement("span")).textContent = m; return b; }));
      const daftarAktif = d.dok.createElement("div");
      daftarAktif.setAttribute("class", "ka-daftar");
      for (let i = 0; i < 2; i += 1) {
        const b = daftarAktif.appendChild(d.dok.createElement("div"));
        b.setAttribute("class", "ka-baris");
        const api = b.appendChild(d.dok.createElement("span"));
        api.setAttribute("class", "ka-ikon");
        api.textContent = "🔥";
      }
      id("aktifList").replaceChildren(daftarAktif);
      id("santaiList").replaceChildren(d.dok.createElement("div"));
      id("visitorTableBody").replaceChildren(...baris);
      d.kirimMutasi();
    };
    const muat = () => {
      sb.masterStudents = ROSTER; sb.masterFetchDone = true; sb._visitorsDiterima = true;
      sb.currentSchedule = Object.assign({}, JADWAL); sb.latestVisitors = KUNJUNGAN(); sb._visitorsMentah = KUNJUNGAN();
      render();
    };
    const jalan = () => vm.runInContext('"use strict";\n' + DATA + "\n__lanjut = true;", sb, { filename: relative + "#HASIL-KEREN:DATA" });
    const bukaTab = (buka) => { const h = id("page-hasil"); if (buka) h.classList.add("active"); else h.classList.remove("active"); d.kirimMutasi(); };
    const gambar = () => Number(id("hkPanel") && id("hkPanel").getAttribute("data-hk-gambar")) || 0;
    const kelas = (x, k) => !!(id(x) && id(x).classList.contains(k));
    return { d, sb, id, render, muat, jalan, bukaTab, gambar, kelas, peringatan, tren, opsi, semua: d.semua };
  }
  const cek = (kondisi, pesan) => { if (!kondisi) salah.push(pesan); };
  // (a) Wajib: tanpa elemen dan tanpa MutationObserver/ResizeObserver/IntersectionObserver -> tidak melempar.
  {
    const t = buat({ tanpaElemen: true, tanpaPengamat: true });
    try { t.jalan(); } catch (e) { salah.push(`(a) blok DATA melempar tanpa elemen/pengamat: ${e.message}`); }
    cek(t.sb.__lanjut === true, "(a) kode sesudah blok DATA harus tetap berjalan (tanpa elemen/pengamat)");
    cek(t.tren.panggil.length === 0, "(a) tanpa elemen: node pertemuan lain tidak boleh dibaca");
  }
  // (a') Elemen ada, pengamat tidak ada (peramban lama), _auth tanpa onAuthStateChanged atau null: tetap tidak
  // melempar, tanpa peringatan, dan panel tetap menggambar (tab Hasil sudah aktif saat skrip berjalan).
  for (const [nama, auth] of [["_auth tanpa onAuthStateChanged", { currentUser: null }], ["_auth null", null]]) {
    const t = buat({ tanpaPengamat: true, auth });
    t.muat();
    t.bukaTab(true);
    try { t.jalan(); } catch (e) { salah.push(`(a') blok DATA melempar tanpa pengamat (${nama}): ${e.message}`); }
    cek(t.sb.__lanjut === true, `(a') kode sesudah blok DATA harus tetap berjalan tanpa pengamat (${nama})`);
    t.d.majukan(300);
    cek(t.gambar() === 1, `(a') tanpa pengamat (${nama}) panel tetap menggambar (dapat ${t.gambar()})`);
    cek(t.peringatan.length === 0, `(a') tanpa pengamat (${nama}) tidak boleh ada peringatan: ${t.peringatan[0]}`);
  }
  // (b) Wajib: insertAdjacentElement #statHadir melempar -> dipulihkan (tanpa hk-sr, tanpa bayangan, panel tersembunyi).
  {
    const t = buat({ sisipGagal: "statHadir" });
    try { t.jalan(); } catch (e) { salah.push(`(b) blok DATA melempar saat penyisipan gagal: ${e.message}`); }
    cek(t.sb.__lanjut === true, "(b) kode sesudah blok DATA harus tetap berjalan saat penyisipan angka gagal");
    cek(!t.semua().some((e) => e.classList.contains("hk-sr")), "(b) hk-sr harus dilepas sesudah kegagalan (angka asli terlihat lagi)");
    cek(!t.semua().some((e) => e.classList.contains("hk-angka")), "(b) angka bayangan harus dibuang sesudah kegagalan");
    cek(t.id("hkPanel") && t.id("hkPanel").hidden === true, "(b) panel harus tetap tersembunyi sesudah kegagalan");
    cek(t.peringatan.some((p) => p.includes("[HasilKeren]")), "(b) kegagalan harus dicatat console.warn [HasilKeren]");
  }
  // Alur normal (gerak diizinkan, tab mula-mula tidak aktif).
  {
    const t = buat({});
    t.jalan();
    cek(t.sb.__lanjut === true, "kode sesudah blok DATA harus berjalan");
    cek(t.id("hkPanel").hidden === false, "panel harus tampil sesudah inisialisasi berhasil");
    const ikon = t.semua().filter((e) => e.classList.contains("hk-ikon")).length;
    cek(ikon === 18, `jumlah .hk-ikon ${ikon}, harusnya 18 (7 dibungkus + 5 ditandai + 6 di PANEL)`);
    // v3: setiap .hk-ikon tepat satu kelas hk-i-* dari HK_IKON_KELAS (kelas = animasi siaga CSS), semua kelas terpakai.
    {
      const kelasIkon = t.semua().filter((e) => e.classList.contains("hk-ikon")).map((e) => String(e.getAttribute("class")).split(/\s+/).filter((k) => /^hk-i-/.test(k)));
      cek(kelasIkon.every((k) => k.length === 1 && HK_IKON_KELAS.includes(k[0])), `setiap .hk-ikon harus punya tepat satu kelas hk-i-* dari HK_IKON_KELAS (${JSON.stringify(kelasIkon)})`);
      cek(new Set(kelasIkon.map((k) => k[0])).size === HK_IKON_KELAS.length, "ke-18 kelas HK_IKON_KELAS harus terpakai (📈 panel dan 📈 tren berkelas beda)");
      const kepala = t.semua().filter((e) => e.classList.contains("hk-kepala"));
      cek(kepala.length === 3 && kepala.every((e) => e.parentNode && e.parentNode.parentNode === t.id("leaderboardPanel").children[0] && e.children[0].classList.contains("hk-ikon")
        && e.children[1] && /^hk-(kepala|ka)-teks$/.test(e.children[1].getAttribute("class"))), "tiga judul papan harus menjadi .hk-kepala (ikon + span teks bergradien)");
      cek(kepala.map((e) => e.textContent.replace(/\s+/g, " ").trim()).join("|") === "🏆 Top Skor|🔥 Top Akses|🙋 Keaktifan di Kelas", `teks judul papan tidak boleh berubah (${kepala.map((e) => e.textContent).join("|")})`);
      cek(t.semua().filter((e) => e.classList.contains("hk-pil")).length === 1 && t.semua().filter((e) => e.classList.contains("hk-judul-seksi")).length === 1, "pil Aktivitas dan judul Performa Mahasiswa harus diberi hk-pil / hk-judul-seksi");
      cek(t.id("leaderboardPanel").parentNode.classList.contains("hk-kartu-tabel"), "kartu tabel (induk #leaderboardPanel) harus diberi hk-kartu-tabel");
    }
    cek(t.semua().filter((e) => e.classList.contains("hk-angka")).length === 3, "tiga angka bayangan statistik harus terpasang");
    cek(t.id("aktifList").previousElementSibling.classList.contains("hk-ka-judul"), "judul Keaktifan harus diberi hk-ka-judul");
    t.muat();
    t.d.majukan(2000);
    cek(t.gambar() === 0, "tab Hasil tidak aktif: grafik tidak boleh digambar");
    t.bukaTab(true);
    cek(t.kelas("visitorTableBody", "hk-masuk"), "membuka tab: tabel harus diberi hk-masuk");
    t.d.majukan(300);
    cek(t.gambar() === 1, `membuka tab: harus tepat 1 gambar (ada ${t.gambar()})`);
    cek(t.kelas("hkPanel", "hk-masuk"), "gambar pertama sesudah tab dibuka harus memakai animasi masuk panel");
    for (const isi of ["hkStatusIsi", "hkNilaiIsi", "hkWaktuIsi", "hkTrenIsi"]) {
      const svg = t.id(isi).children[0] && (t.id(isi).children[0].tagName === "svg" ? t.id(isi).children[0] : t.id(isi).children[0].children[0]);
      cek(svg && svg.tagName === "svg" && svg.getAttribute("role") === "img" && svg.children.some((c) => c.tagName === "title") && svg.children.some((c) => c.tagName === "desc"),
        `${isi}: SVG harus ber-role img dengan <title> dan <desc>`);
    }
    const donat = t.semua().find((e) => e.getAttribute("class") === "hk-donat-angka");
    cek(donat && donat.textContent === t.id("statHadir").textContent + "/" + t.id("statTotalMhs").textContent, `pusat donat (${donat && donat.textContent}) harus = statistik Hadir/Total`);
    cek(t.id("hkSub").textContent === "6 mahasiswa · 4 hadir (67%) · rata-rata nilai 82,8", `#hkSub tidak sesuai: ${t.id("hkSub").textContent}`);
    cek(/Sebelum deadline: 2 dari 6 mahasiswa \(33%\)\. Sesudah deadline: 2\./.test(t.id("hkWaktuKet").textContent), `keterangan G3 tidak sesuai: ${t.id("hkWaktuKet").textContent}`);
    cek(!/berstatus Tepat Waktu/.test(t.id("hkWaktuKet").textContent), "kalimat 'sesudah deadline tetapi Tepat Waktu' hanya untuk dosen");
    cek(t.semua().some((e) => e.classList.contains("hk-baris-soal")) && !t.semua().some((e) => e.classList.contains("hk-rinci")), "mahasiswa (jadwal berakhir, 5 penjawab): batang per jenis tanpa rincian per soal");
    // Penjawab per jenis: PG 5, Easy–Medium 4, Hard 1 -> mahasiswa hanya melihat batang PG; dua jenis lain dikunci.
    const barisJenis = () => t.id("hkSoalIsi").children[0].children.filter((e) => e.classList.contains("hk-baris-soal")).length;
    const kunci = () => t.id("hkSoalIsi").children[0].children.filter((e) => e.classList.contains("hk-terkunci")).map((e) => e.textContent);
    cek(barisJenis() === 1 && kunci().length === 2 && kunci().every((x) => /^🔒 .*: kurang dari 5 penjawab$/.test(x)),
      `mahasiswa: jenis dengan < 5 penjawab harus dikunci (batang ${barisJenis()}, kunci ${JSON.stringify(kunci())})`);
    // v3: IntersectionObserver mengamati enam bagian (kisi papan, kisi statistik, #hkPanel, kepala seksi = induk pil 👥
    // dan judul, #scheduleInfo 📅, #scheduleMissingDosen ⚠️/🕐); hk-jeda dipasang pada bagian yang keluar layar itu saja
    // (bukan #leaderboardPanel, yang juga memuat #hkPanel; bukan wadah yang memuat papan).
    const papan = t.id("leaderboardPanel");
    const io = t.d.io[0];
    const seksi = t.semua().find((e) => e.classList.contains("hk-judul-seksi"));
    const bagian = [papan.children[0], papan.children[1], t.id("hkPanel"), seksi && seksi.parentNode, t.id("scheduleInfo"), t.id("scheduleMissingDosen")];
    const leluhurPapan = [];
    for (let p = papan; p; p = p.parentNode) leluhurPapan.push(p);
    cek(t.d.io.length === 1 && io.target.length === 6 && bagian.every((b, i) => b && io.target[i] === b) && papan.children[0] !== t.id("hkPanel") && papan.children[1] !== t.id("hkPanel")
      && !bagian.some((b) => leluhurPapan.includes(b)) && seksi.parentNode.children.some((c) => c.classList.contains("hk-pil")),
      "IntersectionObserver harus mengamati kisi papan, kisi statistik, #hkPanel, kepala seksi (pil 👥), #scheduleInfo, #scheduleMissingDosen (tepat enam, tanpa leluhur papan)");
    if (io) {
      for (const b of bagian) {
        io.cb([{ isIntersecting: false, target: b }]);
        cek(b.classList.contains("hk-jeda") && bagian.filter((x) => x !== b).every((x) => !x.classList.contains("hk-jeda")) && !papan.classList.contains("hk-jeda"),
          `bagian di luar layar (${b.id || "kisi"}) saja yang diberi hk-jeda`);
        io.cb([{ isIntersecting: true, target: b }]);
        cek(!b.classList.contains("hk-jeda"), "bagian terlihat lagi: hk-jeda harus dilepas");
      }
    }
    // Kelas status baris dari pil (Mhs 2 terlambat, 1 tepat, 5/6 bolos sesudah jadwal berakhir).
    {
      const st = (nim) => { const r = t.semua().find((e) => e.getAttribute("data-nim") === nim); return r ? String(r.getAttribute("class")).split(/\s+/).filter((k) => /^hk-st-/.test(k)).join() : "-"; };
      cek([st("1"), st("2"), st("5"), st("6")].join("|") === "hk-st-tepat|hk-st-terlambat|hk-st-bolos|hk-st-bolos", `kelas status baris salah (${[st("1"), st("2"), st("5"), st("6")].join("|")})`);
    }
    cek(t.semua().some((e) => e.classList.contains("hk-kurva")), "G3 harus memuat kurva");
    // Angka bayangan menghitung naik lalu sama dengan angka asli.
    t.d.majukan(1000);
    for (const x of ["statTotalMhs", "statHadir", "statAbsen"]) cek(t.id(x).nextSibling.textContent === t.id(x).textContent, `angka bayangan ${x} harus sama dengan angka asli`);
    // Sesudah jendela buka tab: render ulang tanpa hk-masuk; hanya baris yang berubah diberi hk-baru.
    t.d.majukan(2000);
    t.sb.latestVisitors = KUNJUNGAN().map((v) => (v.nim === "4" ? Object.assign(v, { points: 35 }) : v));
    t.render();
    cek(!t.kelas("visitorTableBody", "hk-masuk"), "render ulang sesudah tab terbuka tidak boleh menambah hk-masuk");
    const baru = t.semua().filter((e) => e.classList.contains("hk-baru")).map((e) => e.getAttribute("data-nim"));
    cek(baru.join() === "4", `hanya baris yang berubah diberi hk-baru (dapat: ${baru.join() || "-"})`);
    // 🥇🥈🥉 dan 🔥 Keaktifan yang ditulis ulang melanjutkan fase jam dinding: --hk-fase = -((kini - i·400) mod periode) ms.
    {
      const kini = t.d.jam.kini;
      const fase = (el) => String(el.style["--hk-fase"] || "");
      const harap = (i, p) => String(-(((kini - i * 400) % p + p) % p)) + "ms";
      const medali = t.id("rajinList").children.map((b) => b.children[0]);
      const api = t.semua().filter((e) => e.classList.contains("ka-ikon"));
      cek(medali.length === 3 && medali.every((m, i) => fase(m) === harap(i, 4800)), `🥇🥈🥉 yang dirender ulang harus melanjutkan fase jam dinding (--hk-fase ${medali.map(fase).join(",")}, harap ${harap(0, 4800)})`);
      cek(api.length === 2 && api.every((m, i) => fase(m) === harap(i, 3400)), `🔥 daftar Keaktifan harus melanjutkan fase jam dinding (--hk-fase ${api.map(fase).join(",")})`);
      cek(!medali.some((m) => m.style.animationDelay), "fase ikon daftar lewat --hk-fase saja (animationDelay inline menimpa delay animasi masuk)");
    }
    t.d.majukan(1600);
    cek(!t.semua().some((e) => e.classList.contains("hk-baru")), "hk-baru harus dilepas sesudah sorotan selesai (tidak berkedip lagi saat tab dibuka ulang)");
    // 30 pemicu berdekatan (data berubah) -> tepat 1 gambar.
    t.d.majukan(1500);
    const g0 = t.gambar();
    for (let i = 0; i < 30; i += 1) {
      t.sb.latestVisitors = KUNJUNGAN().map((v) => (v.nim === "4" ? Object.assign(v, { points: 20 + i * 0.5 }) : v));
      t.render();
      t.d.majukan(30);
    }
    t.d.majukan(1500);
    cek(t.gambar() - g0 === 1, `30 pemicu dalam < 1 dtk harus menghasilkan 1 gambar (dapat ${t.gambar() - g0})`);
    // Data sama (render 30 dtk) -> tidak menggambar ulang.
    const g1 = t.gambar();
    t.render();
    t.d.majukan(1500);
    cek(t.gambar() === g1, "render ulang tanpa perubahan data tidak boleh menggambar ulang");
    // Gerbang dosen.
    t.sb._auth.currentUser = { uid: "uji" };
    t.sb._auth._cb.forEach((f) => f(t.sb._auth.currentUser));
    t.d.majukan(1500);
    cek(t.semua().some((e) => e.classList.contains("hk-rinci")), "dosen: rincian per soal harus tampil");
    cek(barisJenis() === 3 && kunci().length === 0, `dosen: ketiga batang per jenis harus tampil (batang ${barisJenis()}, kunci ${kunci().length})`);
    cek(t.semua().some((e) => e.classList.contains("hk-lencana-dosen")), "dosen: lencana 'tampilan dosen' harus tampil bila ada jenis yang dikunci untuk mahasiswa");
    cek(/berstatus Tepat Waktu/.test(t.id("hkWaktuKet").textContent), "dosen: kalimat 'sesudah deadline tetapi Tepat Waktu' harus tampil");
    // Tab ditutup -> tidak menggambar.
    t.bukaTab(false);
    const g2 = t.gambar();
    t.sb.latestVisitors = KUNJUNGAN().map((v) => (v.nim === "1" ? Object.assign(v, { points: 10 }) : v));
    t.render();
    t.d.majukan(2000);
    cek(t.gambar() === g2, "tab tidak aktif: perubahan data tidak boleh menggambar");
    cek(t.peringatan.length === 0, `alur normal tidak boleh memunculkan peringatan: ${t.peringatan[0]}`);
  }
  // Reduced motion: tanpa hk-masuk/hk-baru, angka langsung final.
  {
    const t = buat({ diam: true });
    t.jalan();
    t.muat();
    t.bukaTab(true);
    t.d.majukan(300);
    cek(t.gambar() === 1, "reduced-motion: tab dibuka tetap menggambar");
    cek(!t.semua().some((e) => e.classList.contains("hk-masuk")), "reduced-motion: tidak boleh ada hk-masuk");
    cek(t.id("statHadir").nextSibling.textContent === t.id("statHadir").textContent, "reduced-motion: angka bayangan langsung final");
    t.d.majukan(2000);
    t.sb.latestVisitors = KUNJUNGAN().map((v) => (v.nim === "4" ? Object.assign(v, { points: 35 }) : v));
    t.render();
    cek(!t.semua().some((e) => e.classList.contains("hk-baru")), "reduced-motion: tidak boleh ada hk-baru");
    cek(t.peringatan.length === 0, `reduced-motion tidak boleh memunculkan peringatan: ${t.peringatan[0]}`);
  }
  // Memuat: data kunjungan belum diterima -> "Memuat", animasi masuk menunggu gambar lengkap pertama.
  {
    const t = buat({});
    t.jalan();
    t.sb.masterStudents = ROSTER; t.sb.masterFetchDone = true; t.sb.currentSchedule = Object.assign({}, JADWAL);
    t.bukaTab(true);
    t.d.majukan(300);
    cek(/Memuat/.test(t.id("hkSub").textContent), `memuat: #hkSub harus "Memuat" (dapat ${t.id("hkSub").textContent})`);
    cek(!t.kelas("hkPanel", "hk-masuk"), "memuat: animasi masuk panel belum boleh dipakai");
    t.d.majukan(2000);
    t.sb._visitorsDiterima = true; t.sb.latestVisitors = KUNJUNGAN();
    t.render();
    t.d.majukan(300);
    cek(t.kelas("hkPanel", "hk-masuk"), "gambar lengkap pertama sesudah memuat harus memakai animasi masuk");
    cek(t.peringatan.length === 0, `memuat tidak boleh memunculkan peringatan: ${t.peringatan[0]}`);
  }
  // (c) Wajib: tiga galat runtime sesudah panel tampil (jalur hkAman -> hkGagal -> hkPulihkan) -> fitur mati sendiri,
  // tampilan asli kembali, semua pengamat diputus, galat dicatat sekali, dan tidak ada gambar/sorotan lagi.
  {
    const t = buat({});
    t.jalan();
    t.muat();
    t.bukaTab(true);
    t.d.majukan(1500);
    const g0 = t.gambar();
    cek(g0 >= 1, "(c) gambar awal harus ada");
    const io = t.d.io[0];
    if (io) io.target.forEach((b) => io.cb([{ isIntersecting: false, target: b }]));
    const bagianC = io ? io.target.slice() : [];
    cek(bagianC.length === 6 && bagianC.every((b) => b.classList.contains("hk-jeda")), "(c) hk-jeda harus terpasang di keenam bagian sebelum galat");
    t.sb._keaktifanTotal = () => { throw new Error("uji galat runtime"); };
    // Tab dibuka ulang tepat sebelum galat: hk-masuk (daftar/tabel) dan hk-baru masih terpasang saat fitur mati
    // (timer pelepasnya lewat hkAman, jadi tidak jalan lagi sesudah mati) -> hanya hkPulihkan yang bisa melepasnya.
    t.bukaTab(false);
    t.bukaTab(true);
    for (let i = 0; i < 3; i += 1) {
      t.sb.latestVisitors = KUNJUNGAN().map((v) => (v.nim === "4" ? Object.assign(v, { points: 21 + i }) : v));
      t.render();
      t.d.majukan(300);
    }
    t.d.majukan(1500);
    cek(t.id("hkPanel").hidden === true, "(c) sesudah 3 galat panel harus disembunyikan");
    cek(!t.semua().some((e) => e.classList.contains("hk-sr")), "(c) sesudah 3 galat hk-sr harus dilepas");
    cek(!t.semua().some((e) => e.classList.contains("hk-angka")), "(c) sesudah 3 galat angka bayangan harus dibuang");
    cek(!t.semua().some((e) => e.classList.contains("hk-masuk") || e.classList.contains("hk-jeda") || e.classList.contains("hk-baru")), "(c) sesudah 3 galat hk-masuk/hk-jeda/hk-baru harus dilepas");
    cek(t.d.pengamat.length >= 7 && t.d.pengamat.every((o) => o.amatan.length === 0), "(c) sesudah 3 galat semua MutationObserver harus diputus");
    cek(t.d.ro.every((o) => o.putus) && t.d.io.every((o) => o.putus), "(c) sesudah 3 galat ResizeObserver/IntersectionObserver harus diputus");
    cek(t.peringatan.length === 1 && t.peringatan[0].includes("[HasilKeren]"), `(c) galat harus dicatat tepat sekali (dapat ${t.peringatan.length})`);
    t.sb._keaktifanTotal = () => 50;
    t.sb.latestVisitors = KUNJUNGAN();
    t.render();
    t.d.majukan(1500);
    cek(t.gambar() === g0, "(c) sesudah mati tidak boleh menggambar lagi");
    cek(!t.semua().some((e) => e.classList.contains("hk-baru")), "(c) sesudah mati baris tabel tidak boleh disorot lagi");
  }
  // (d) Galat di satu kartu hanya mematikan kartu itu (try per kartu): kartu lain tetap digambar.
  {
    const t = buat({ idGagal: "hkTrenKet" });
    t.jalan();
    t.muat();
    t.bukaTab(true);
    t.d.majukan(300);
    cek(t.gambar() === 1, `(d) galat satu kartu tidak boleh menggagalkan gambar (dapat ${t.gambar()})`);
    cek(/Grafik tidak bisa digambar/.test(t.id("hkTrenIsi").textContent), "(d) kartu yang galat harus menampilkan '⚠ Grafik tidak bisa digambar.'");
    cek(t.id("hkSoalIsi").children[0] && t.id("hkSoalIsi").children[0].children.some((e) => e.classList.contains("hk-baris-soal")), "(d) kartu lain tetap digambar");
    cek(t.id("hkPanel").hidden === false && t.peringatan.length === 1, `(d) satu galat: panel tetap tampil, satu peringatan (dapat ${t.peringatan.length})`);
  }
  // (e) G5 Tren: node pertemuan lain dibaca hanya saat panel terlihat, sekali per pembukaan (cache 10 menit);
  // isi kolom/keterangan dari data uji; galat baca satu node hanya menandai pertemuan itu.
  const judulTren = (t) => t.semua().filter((e) => e.tagName === "g" && e.classList.contains("hk-kolom"))
    .map((g) => (g.children.find((c) => c.tagName === "title") || { textContent: "" }).textContent);
  const lain = NO_LAIN.map((n) => AKAR_TREN + n).join();
  const lainJadwal = NO_LAIN.map((n) => AKAR_JADWAL + n + "/schedule").join();
  const bacaV = (t) => t.tren.panggil.filter((p) => p.startsWith(AKAR_TREN));
  const bacaJ = (t) => t.tren.panggil.filter((p) => p.startsWith(AKAR_JADWAL));
  {
    const t = buat({});
    t.jalan();
    t.muat();
    t.d.majukan(2000);
    cek(t.tren.panggil.length === 0, `(e) tab Hasil belum dibuka: node pertemuan lain tidak boleh dibaca (dibaca ${t.tren.panggil.length})`);
    t.bukaTab(true);
    t.d.majukan(1500);
    cek(bacaV(t).join() === lain && bacaJ(t).join() === lainJadwal && t.tren.panggil.length === 26,
      `(e) membuka tab: node visitors + jadwal 13 pertemuan lain dibaca sekali, tanpa pertemuan ini dan tanpa pertemuan-8 (dapat ${t.tren.panggil.join()})`);
    cek(!t.tren.panggil.some((p) => /pertemuan-8(\/|$)/.test(p)), "(e) pertemuan-8 (UTS) tidak boleh dibaca");
    const t0 = t.d.jam.kini;
    const j = judulTren(t);
    cek(j.length === 14 && j[0] === "Pertemuan 1: hadir 4/6 (67%), rata-rata nilai tugas 82,5" && j[1] === "Pertemuan 2: hadir 2/6 (33%), rata-rata nilai tugas 70"
      && j[2] === "Pertemuan 3: hadir 4/6 (67%), rata-rata nilai tugas 82,8 (pertemuan ini)" && j[3] === "Pertemuan 4: hadir 1/6 (17%), rata-rata nilai tugas 50"
      && j[4] === "Pertemuan 5: belum berlangsung (belum ada data)" && j[7] === "Pertemuan 9: belum berlangsung (belum ada data)"
      && j[13] === "Pertemuan 15: belum berlangsung (belum ada data)", `(e) judul kolom tren tidak sesuai: ${JSON.stringify(j)}`);
    const ket = t.id("hkTrenKet").textContent;
    cek(ket.startsWith("Rata-rata kehadiran 46% dan nilai tugas 71,3 dari 4 pertemuan yang sudah selesai; kehadiran terendah di Pertemuan 4.") && /tanpa bonus keaktifan\/forum/.test(ket)
      && !/Memuat|tidak termuat|berlangsung|kartu Kehadiran/.test(ket), `(e) keterangan tren tidak sesuai: ${ket}`);
    const garis = t.semua().find((e) => e.classList.contains("hk-tren-garis"));
    cek(garis && garis.getAttribute("d").split("M").length === 2 && garis.getAttribute("d").split("L").length === 4 && t.semua().filter((e) => e.classList.contains("hk-tren-titik")).length === 4,
      "(e) garis nilai harus menyambung P1–P4 (4 titik, satu ruas)");
    cek(t.semua().filter((e) => e.classList.contains("hk-batang") && e.classList.contains("hk-ini")).length === 1, "(e) batang pertemuan ini harus disorot (hk-ini) tepat satu");
    for (let i = 0; i < 5; i += 1) {
      t.sb.latestVisitors = KUNJUNGAN().map((v) => (v.nim === "4" ? Object.assign(v, { points: 31 + i }) : v));
      t.render();
      t.d.majukan(1500);
    }
    t.bukaTab(false); t.d.majukan(60000); t.bukaTab(true); t.d.majukan(1500);
    cek(t.tren.panggil.length === 26, `(e) gambar ulang dan tab dibuka ulang < 10 menit tidak boleh membaca ulang (dibaca ${t.tren.panggil.length})`);
    // Batas bawah cache benar-benar 10 menit: dibuka ulang 9 menit 58 dtk sesudah baca pertama -> belum dibaca ulang.
    t.bukaTab(false); t.d.majukan(t0 + 598000 - t.d.jam.kini); t.bukaTab(true); t.d.majukan(500);
    cek(t.tren.panggil.length === 26, `(e) tab dibuka ulang 9 mnt 58 dtk sesudah baca pertama tidak boleh membaca ulang (dibaca ${t.tren.panggil.length})`);
    // Muat ulang sesudah 10 menit: semua baca menggantung/ditolak -> data lama tetap tampil (selama dan sesudah memuat).
    const OPSI = t.opsi;
    OPSI.gagalTren = Object.fromEntries([...NO_LAIN.map((n) => [AKAR_TREN + n, n === 1 ? "tolak" : "gantung"]), ...NO_LAIN.map((n) => [AKAR_JADWAL + n + "/schedule", "gantung"])]);
    t.bukaTab(false); t.d.majukan(600000); t.bukaTab(true); t.d.majukan(1500);
    cek(t.tren.panggil.length === 52, `(e) tab dibuka ulang sesudah 10 menit: dibaca ulang sekali (dibaca ${t.tren.panggil.length}, harusnya 52)`);
    let jl = judulTren(t);
    cek(jl[0] === j[0] && jl[1] === j[1] && jl[3] === j[3], `(e) selama/sesudah muat ulang yang gagal, data lama P1/P2/P4 harus tetap (dapat ${JSON.stringify(jl.slice(0, 4))})`);
    t.d.majukan(20000);
    jl = judulTren(t);
    cek(jl[0] === j[0] && jl[1] === j[1] && jl[3] === j[3] && /dari 4 pertemuan yang sudah selesai/.test(t.id("hkTrenKet").textContent) && !/tidak termuat/.test(t.id("hkTrenKet").textContent),
      `(e) muat ulang gagal/menggantung tidak boleh menimpa data lama yang benar (dapat ${JSON.stringify(jl.slice(0, 4))}; ${t.id("hkTrenKet").textContent})`);
    cek(t.peringatan.length === 0, `(e) tren tidak boleh memunculkan peringatan: ${t.peringatan[0]}`);
  }
  {
    // Sukses terlambat (> 20 dtk) diterima tanpa baca tambahan; snap.val() yang melempar tidak lolos ke luar (hkAman).
    const t = buat({ tundaTren: { [AKAR_TREN + 2]: 25000 }, gagalTren: { [AKAR_TREN + 4]: "valLempar" } });
    t.jalan();
    t.muat();
    t.bukaTab(true);
    try {
      t.d.majukan(1500);
      t.d.majukan(20000);
      cek(judulTren(t)[1] === "Pertemuan 2: data tidak termuat", `(e''') baca P2 > 20 dtk: sementara 'tidak termuat' (dapat ${judulTren(t)[1]})`);
      t.d.majukan(5000);
    } catch (e) { salah.push(`(e''') galat di callback baca tren lolos ke luar (hkAman): ${e.message}`); }
    const j = judulTren(t);
    cek(j[1] === "Pertemuan 2: hadir 2/6 (33%), rata-rata nilai tugas 70" && t.tren.panggil.length === 26, `(e''') sukses terlambat harus diterima tanpa baca tambahan (dapat ${j[1]}, ${t.tren.panggil.length} baca)`);
    cek(j[3] === "Pertemuan 4: data tidak termuat" && t.id("hkPanel").hidden === false, `(e''') snap.val() melempar: P4 'tidak termuat', panel tetap tampil (dapat ${j[3]})`);
  }
  {
    // Hasil generasi lama yang tiba sesudah muat ulang tidak boleh menimpa data baru.
    const TREN2 = JSON.parse(JSON.stringify(TREN));
    const opsi = { TREN: TREN2, tundaTren: { [AKAR_TREN + 2]: 700000 } };
    const t = buat(opsi);
    t.jalan();
    t.muat();
    t.bukaTab(true);
    t.d.majukan(1500);
    opsi.TREN = JSON.parse(JSON.stringify(TREN));
    opsi.TREN[AKAR_TREN + 2] = { mhs_1: { nim: "1", role: "student", points: 50 } };
    opsi.tundaTren = {};
    t.bukaTab(false); t.d.majukan(600000); t.bukaTab(true); t.d.majukan(1500);
    const baru = judulTren(t)[1];
    t.d.majukan(120000);
    cek(baru === "Pertemuan 2: hadir 1/6 (17%), rata-rata nilai tugas 100" && judulTren(t)[1] === baru, `(e''') hasil generasi lama menimpa data baru (dapat ${baru} lalu ${judulTren(t)[1]})`);
  }
  {
    // Pertemuan yang masih berlangsung (jadwal P4 berakhir sesudah kini) digambar tetapi tidak ikut rata-rata/terendah;
    // hadir kartu (dengan bonus) yang berbeda dari hadir tren dijelaskan.
    const TRENJ = Object.assign(JSON.parse(JSON.stringify(TREN)), { [AKAR_JADWAL + "4/schedule"]: { due: "2026-10-16T23:59", duration: 7, start: "2026-10-09T16:59:00.000Z", end: "2026-10-16T16:59:00.000Z" },
      [AKAR_JADWAL + "1/schedule"]: { due: "2026-10-02T23:59", duration: 7 } });
    const t = buat({ TREN: TRENJ });
    t.jalan();
    t.muat();
    t.sb.latestVisitors = KUNJUNGAN().map((v) => (v.nim === "5" ? Object.assign(v, { points: 5, tanpaKunjungan: true }) : v));
    t.render();
    t.bukaTab(true);
    t.d.majukan(1500);
    const j = judulTren(t);
    const ket = t.id("hkTrenKet").textContent;
    cek(j[3] === "Pertemuan 4 (sedang berlangsung, sementara): hadir 1/6 (17%), rata-rata nilai tugas 50" && j[0].startsWith("Pertemuan 1: hadir 4/6"), `(e4) judul pertemuan berlangsung: ${JSON.stringify(j.slice(0, 4))}`);
    cek(ket.startsWith("Rata-rata kehadiran 56% dan nilai tugas 78,4 dari 3 pertemuan yang sudah selesai (+1 sedang berlangsung, belum dihitung); kehadiran terendah di Pertemuan 2."),
      `(e4) keterangan dengan pertemuan berlangsung: ${ket}`);
    cek(/Pertemuan ini: 4 hadir menurut poin tugas; kartu Kehadiran \(5\) juga menghitung mahasiswa yang hanya mendapat bonus keaktifan\/forum\./.test(ket), `(e4) beda hadir kartu vs tren harus dijelaskan: ${ket}`);
    cek(t.semua().filter((e) => e.classList.contains("hk-batang") && e.classList.contains("hk-berlangsung")).length === 1, "(e4) batang pertemuan berlangsung harus bertanda hk-berlangsung tepat satu");
    cek(t.peringatan.length === 0, `(e4) tidak boleh ada peringatan: ${t.peringatan[0]}`);
  }
  {
    const t = buat({ gagalTren: { [AKAR_TREN + 2]: "lempar", [AKAR_TREN + 4]: "tolak", [AKAR_TREN + 5]: "gantung" } });
    t.jalan();
    t.muat();
    t.bukaTab(true);
    t.d.majukan(1500);
    let j = judulTren(t);
    cek(j[1] === "Pertemuan 2: data tidak termuat" && j[3] === "Pertemuan 4: data tidak termuat" && j[4] === "Pertemuan 5: memuat…" && j[0].startsWith("Pertemuan 1: hadir 4/6"),
      `(e') get melempar/ditolak: hanya pertemuan itu "tidak termuat" (dapat ${JSON.stringify(j.slice(0, 5))})`);
    cek(t.semua().filter((e) => e.classList.contains("hk-tren-gagal")).length === 2, "(e') dua kolom gagal harus bertanda '!'");
    cek(/data 2 pertemuan tidak termuat/.test(t.id("hkTrenKet").textContent) && /dari 2 pertemuan yang sudah selesai; kehadiran terendah di Pertemuan 1\./.test(t.id("hkTrenKet").textContent),
      `(e') keterangan galat tren: ${t.id("hkTrenKet").textContent}`);
    t.d.majukan(20000);
    j = judulTren(t);
    cek(j[4] === "Pertemuan 5: data tidak termuat", `(e') baca yang menggantung dianggap tidak termuat sesudah 20 dtk (dapat ${j[4]})`);
    cek(t.id("hkPanel").hidden === false && t.peringatan.length === 0 && t.id("hkSoalIsi").children[0] && t.id("hkSoalIsi").children[0].children.some((e) => e.classList.contains("hk-baris-soal")),
      `(e') galat baca tidak boleh mematikan panel/kartu lain atau memunculkan peringatan (${t.peringatan[0] || "-"})`);
  }
  {
    const t = buat({ tanpaGet: true });
    t.jalan();
    t.muat();
    t.bukaTab(true);
    t.d.majukan(1500);
    cek(t.tren.onValue.length === 26 && t.tren.onValue.every((x) => x.op && x.op.onlyOnce === true), `(e'') tanpa get: cadangan onValue harus onlyOnce untuk 26 node (dapat ${t.tren.onValue.length})`);
    cek(judulTren(t)[0] === "Pertemuan 1: hadir 4/6 (67%), rata-rata nilai tugas 82,5", "(e'') tanpa get: kolom tetap terisi lewat onValue onlyOnce");
    cek(t.peringatan.length === 0, `(e'') tanpa get tidak boleh ada peringatan: ${t.peringatan[0]}`);
  }
  if (salah.length) throw new Error(`${relative}: runtime HASIL-KEREN salah: ${salah.join("; ")}; run node scripts/hasil-keren.mjs`);
}

// Tombol panah bilah subnav: paling banyak satu #subnavKiri dan satu #subnavKanan per halaman modul;
// Sisken Modul 2–14 (bilah bagiannya meluber) wajib tepat satu pasang mengapit #modulSubnav.
function periksaPanahSubnav(html, relative, course, modulNo) {
  const kiri = (html.match(/id="subnavKiri"/g) || []).length;
  const kanan = (html.match(/id="subnavKanan"/g) || []).length;
  if (kiri > 1 || kanan > 1) throw new Error(`${relative}: tombol panah subnav ganda (${kiri} kiri / ${kanan} kanan) — jalankan node scripts/rapikan-panah-subnav.mjs`);
  if (course === "Sistem-Kendali-Cerdas" && modulNo >= 2) {
    if (kiri !== 1 || kanan !== 1) throw new Error(`${relative}: tombol panah subnav harus tepat satu pasang (${kiri} kiri / ${kanan} kanan)`);
    if (!/<button class="subnav-geser kiri"[^>]*>[^<]*<\/button>\s*<div id="modulSubnav" class="subnav-bar show">[\s\S]*?<\/div>\s*<button class="subnav-geser kanan"/.test(html)) {
      throw new Error(`${relative}: tombol panah subnav tidak mengapit #modulSubnav`);
    }
  }
}

const courseRoots = ["Engineering-Mathematics", "Getaran-Mekanik", "Optimalisasi-dan-Automasi", "Sistem-Kendali-Cerdas", "Teknik-Tenaga-Listrik", "Pemodelan-Computer-Aided-Design"];
const forbiddenBackendArtifacts = [
  "functions",
  ".firebaserc",
  "firebase.json",
  "database.rules.json",
  "firestore.rules",
  "firestore.indexes.json",
  path.join(".github", "workflows", "firebase-deploy-pilot.yml"),
];
for (const artifact of forbiddenBackendArtifacts) {
  const full = path.join(root, artifact);
  const containsFiles = (dir) => fs.readdirSync(dir, { withFileTypes: true })
    .some((entry) => entry.isFile() || (entry.isDirectory() && containsFiles(path.join(dir, entry.name))));
  const present = fs.existsSync(full)
    && (!fs.statSync(full).isDirectory() || containsFiles(full));
  if (present) {
    throw new Error(`Backend artifact must stay in the private repository: ${artifact}`);
  }
}
// Naskah ujian resmi (format BOP) berkepala "SOAL INI BERSIFAT RAHASIA — HARUS
// DIKEMBALIKAN" dan memuat soal lengkap. Berkas itu pernah tersimpan di sini,
// di <Mata-Kuliah>/Exam/ dan Unduhan-Gabungan/Exam-Gabungan-*.pdf, sehingga
// dapat diunduh siapa pun tanpa autentikasi. Tempatnya sekarang di repo
// backend yang privat. Unduhan gabungan modul dan RPS tetap boleh publik —
// yang dilarang hanya naskah ujiannya.
for (const course of courseRoots) {
  const examDir = path.join(root, course, "Exam");
  if (!fs.existsSync(examDir)) continue;
  for (const name of fs.readdirSync(examDir)) {
    if (/\.(pdf|docx?)$/i.test(name)) {
      throw new Error(`${course}/Exam/${name}: naskah ujian harus tetap di repositori privat`);
    }
  }
}
const unduhan = path.join(root, "Unduhan-Gabungan");
if (fs.existsSync(unduhan)) {
  for (const name of fs.readdirSync(unduhan)) {
    if (/^Exam-Gabungan-/i.test(name)) {
      throw new Error(`Unduhan-Gabungan/${name}: naskah ujian harus tetap di repositori privat`);
    }
  }
}

const htmlFiles = [];
function collectHtml(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === "Slides" || entry.name === "node_modules") continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) collectHtml(full);
    else if (entry.name.endsWith(".html") || entry.name.endsWith(".htm")) htmlFiles.push(full);
  }
}
// Mata kuliah yang sejauh ini baru punya halaman Silabus/OBE (belum ada Modul
// dan Exam). Halamannya tetap dipindai sintaks dan autentikasinya, tetapi tidak
// dimasukkan ke courseRoots karena pemeriksaan di bawah mewajibkan Exam/UTS.html
// dan Exam/UAS.html. Pindahkan ke courseRoots begitu modul dan ujiannya ada.
// Pemodelan CAD pindah ke courseRoots pada 20 September 2026 setelah Modul 1-14
// dan UTS/UAS-nya terbit; daftar ini sengaja dibiarkan ada untuk course berikutnya.
const obeOnlyRoots = [];
for (const course of [...courseRoots, ...obeOnlyRoots]) {
  collectHtml(path.join(root, course));
}
for (const name of fs.readdirSync(path.join(root, "Admin"))) {
  if (name.endsWith(".html")) htmlFiles.push(path.join(root, "Admin", name));
}

// Berkas yang di-gitignore tidak pernah ikut ter-deploy: _site disusun dari isi
// repositori, bukan dari isi folder kerja. Yang muncul di sini adalah salinan
// konflik OneDrive ("<nama>-<NAMA-PC>.html") — snapshot lama yang isinya sudah
// basi. Memindainya hanya membuat pemeriksaan gagal di mesin lokal sementara CI
// tetap hijau, jadi berkas seperti itu dilewati. Tetap dilaporkan supaya tidak
// menumpuk diam-diam.
function pisahkanTerabaikan(files) {
  if (!files.length) return { dipakai: files, diabaikan: [] };
  // git check-ignore menolak path absolut bergaya Windows ("fatal: Invalid
  // path '/c'"), jadi kirim path relatif repo dengan pemisah garis miring.
  const relatif = files.map((f) => path.relative(root, f).split(path.sep).join("/"));
  const hasil = spawnSync("git", ["check-ignore", "--stdin"], {
    cwd: root, input: relatif.join("\n"), encoding: "utf8",
  });
  // status 0 = ada yang terabaikan, 1 = tidak ada. Selain itu git tidak dapat
  // menjawab (bukan repo, git tak terpasang) — jangan sampai itu melemahkan
  // pemeriksaan, jadi seluruh berkas tetap dipindai.
  // Salinan, bukan array yang sama: pemanggil mengosongkan htmlFiles sebelum
  // mengisinya lagi dari `dipakai` (dulu di luar repo git tidak ada yang dipindai).
  if (hasil.status !== 0 && hasil.status !== 1) return { dipakai: files.slice(), diabaikan: [] };
  const terabaikan = new Set((hasil.stdout || "").split("\n")
    .map((baris) => baris.trim()).filter(Boolean)
    .map((baris) => path.resolve(root, baris)));
  return {
    dipakai: files.filter((f) => !terabaikan.has(path.resolve(f))),
    diabaikan: files.filter((f) => terabaikan.has(path.resolve(f))),
  };
}
const { dipakai, diabaikan } = pisahkanTerabaikan(htmlFiles);
if (diabaikan.length) {
  console.warn(`Peringatan: ${diabaikan.length} berkas HTML dilewati karena di-gitignore dan tidak pernah ter-deploy:`);
  for (const f of diabaikan) console.warn(`  ${path.relative(root, f)}`);
}
htmlFiles.length = 0;
htmlFiles.push(...dipakai);

// Angka penalti terlambat dari rollout lama (0,7/30% dan 0,8/20%). Server
// memakai 0,65 (potongan 35%) untuk semua course (Pedoman §5.1–§5.2); halaman
// Math4/Getaran/Opto dan Pengantar-nya masih menyebut angka lama sampai
// 27 September 2026 (scripts/penalti-35.mjs, pola yang sama).
const RX_PENALTI_LAMA = [
  /(?:dikurangi|dipotong|potongan|dipangkas)\s*(?:<[^>]{0,120}>\s*)?(?:20|30)\s*%/i,
  /\bmultiplier\s+0\.[78]\b/i,
  /_isPastDeadline\(\)\s*\?\s*0\.[78]\b/,
  /×\s?0[.,]7\b/,
  /\bdikali\s+0[.,][78]\b/i,
];

// Kanvas 2D tidak mengenal properti khusus CSS: warna 'var(--amber)' tidak
// terurai. addColorStop melempar DOMException bernama "SyntaxError" (Getaran
// Modul-10, drawMuRatio, sampai 28 September 2026: animasi hanya menggambar
// kisi kosong), sedangkan fillStyle/strokeStyle/shadowColor diam-diam memakai
// warna sebelumnya (Getaran Modul-13/14). `node --check` di bawah hanya
// memeriksa sintaks JavaScript, dan galat ini baru terjadi saat skrip berjalan
// di peramban, jadi pola teksnya ditolak di sini. Pakai warna hex yang sama
// dengan variabel CSS-nya (atau baca lewat getComputedStyle).
const RX_WARNA_KANVAS_VAR = /(?:\.addColorStop\(\s*[^,()]+,\s*|\b(?:fillStyle|strokeStyle|shadowColor)\s*=\s*)(['"`])\s*var\(--/;

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "mec-security-"));
let authPages = 0;
let checkedScripts = 0;
try {
  for (const file of htmlFiles) {
    const relative = path.relative(root, file);
    const source = fs.readFileSync(file, "utf8");
    if (/57ae60d1|ADMIN_PW_HASH|adminPwHash/.test(source)) throw new Error(`${relative}: legacy admin hash remains`);
    for (const rx of RX_PENALTI_LAMA) {
      const lama = source.match(rx);
      if (lama) throw new Error(`${relative}: late-penalty text from the old rollout ("${lama[0]}"); the server multiplier is 0.65 (35%) — run node scripts/penalti-35.mjs`);
    }
    {
      const warna = RX_WARNA_KANVAS_VAR.exec(source);
      if (warna) {
        const baris = source.slice(0, warna.index).split("\n").length;
        throw new Error(`${relative}:${baris}: canvas colour uses a CSS variable (${source.slice(warna.index, warna.index + 60).split("\n")[0]}…); canvas cannot resolve var(--…) — addColorStop throws, fillStyle/strokeStyle keep the previous colour`);
      }
    }
    if (source.includes("createAdminSession")) authPages += 1;

    const scripts = [...source.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/gi)];
    for (let i = 0; i < scripts.length; i += 1) {
      const attrs = scripts[i][1];
      const body = scripts[i][2];
      if (/\bsrc\s*=/.test(attrs) || !body.trim()) continue;
      const module = /type\s*=\s*["']module["']/i.test(attrs);
      const tempFile = path.join(tmp, `${checkedScripts}.${module ? "mjs" : "js"}`);
      fs.writeFileSync(tempFile, body, "utf8");
      const check = spawnSync(process.execPath, ["--check", tempFile], { encoding: "utf8" });
      if (check.status !== 0) throw new Error(`${relative} inline script ${i + 1}:\n${check.stderr}`);
      checkedScripts += 1;
    }
  }
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}

if (authPages !== 108) throw new Error(`Expected 108 admin-auth pages (96 Modul/Exam + 6 OBE + 6 Admin), got ${authPages}`);
for (const course of courseRoots) {
  const uas = fs.readFileSync(path.join(root, course, "Exam", "UAS.html"), "utf8");
  if (/const UAS_(TF|MC|COMP_EZ|COMP_HARD)\s*=\s*\[/.test(uas)) throw new Error(`${course}: static UAS bank returned to HTML`);
  for (const required of ["firebase-auth.js", "browserSessionPersistence", "signOut(_auth)", "getExamQuestions"]) {
    if (!uas.includes(required)) throw new Error(`${course}: UAS missing ${required}`);
  }
  for (const required of ["function onCopy", "function onVisibility", "function onPrintScreen", "patchScreenCapture", "frictionWatermark"]) {
    if (!uas.includes(required)) throw new Error(`${course}: UAS anti-copy/capture control missing ${required}`);
  }
  if (/document\.body\.style\.(?:filter|opacity)|classList\.(?:add|toggle)\(['"](?:blur|blurred)/.test(uas)) {
    throw new Error(`${course}: tab switch must not blur or hide the exam page`);
  }

  if (course === "Getaran-Mekanik") {
    for (const required of [
      "Number.isInteger(window._uasServerN)",
      "window._uasServerN = Number.isInteger(d.N) ? d.N : null",
      "window.getIdentity = getIdentity",
    ]) {
      if (!uas.includes(required)) throw new Error(`${course}: UAS NIM parameter binding missing ${required}`);
    }
  }

  for (const examName of ["UTS.html", "UAS.html"]) {
    const exam = fs.readFileSync(path.join(root, course, "Exam", examName), "utf8");
    const relative = `${course}/Exam/${examName}`;
    for (const required of [
      "Batas Akhir (WIB / UTC+7)",
      "timeZone: 'Asia/Jakarta'",
      "function _wibStringToDate(s)",
      "Date.UTC(+m[1], +m[2]-1, +m[3], +m[4]-7, +m[5])",
      "const dueDate=_wibStringToDate(due)",
    ]) {
      if (!exam.includes(required)) throw new Error(`${relative}: WIB lock missing ${required}`);
    }
    if (/const dueDate\s*=\s*new Date\(due\)/.test(exam)) {
      throw new Error(`${relative}: schedule input depends on browser timezone`);
    }
    // Lapisan friksi membaca identitas halaman INI (LOCAL_IDENTITY =
    // `<slug>_identity_${MODULE_ID}`). Empat UAS sempat membaca kunci UTS:
    // mahasiswa yang login di UAS lolos dari blokir salin/watermark/penghitung
    // tab, sementara identitas UTS yang tertinggal di komputer lab dipakai
    // sebagai watermark. Diperbaiki scripts/ubah-friction.mjs (butir 5).
    {
      const slug = /\nconst LOCAL_IDENTITY = `([a-z0-9_]+)_identity_\$\{MODULE_ID\}`;\n/.exec(exam);
      const modul = /\nconst MODULE_ID = '(uts|uas)';\n/.exec(exam);
      const lk = [...exam.matchAll(/\n {2}const LK = '([^']+)';\n/g)];
      if (!slug || !modul || lk.length !== 1) {
        throw new Error(`${relative}: LOCAL_IDENTITY, MODULE_ID, or the friction identity key (LK) not found exactly once`);
      }
      if (modul[1] !== examName.slice(0, 3).toLowerCase()) {
        throw new Error(`${relative}: MODULE_ID '${modul[1]}' does not match the page`);
      }
      const expected = `${slug[1]}_identity_${modul[1]}`;
      if (lk[0][1] !== expected) {
        throw new Error(`${relative}: friction layer reads identity key '${lk[0][1]}', expected '${expected}' (this page's LOCAL_IDENTITY)`);
      }
    }
    for (const required of [
      "Masuk &amp; Lihat Soal",
      "window._dosenQuestionView = false",
      "window._activateDosenQuestionView = _activateDosenQuestionView",
      "window.switchTab('uts')",
      "setTimeout(() => window._activateDosenQuestionView(), 50)",
      "setTimeout(() => window._activateDosenQuestionView(), 100)",
      "DOSEN · SOAL HANYA-BACA",
      "const isDosenView = !!(me && me.role === 'dosen')",
      "Mode Dosen: soal hanya-baca; jawaban dan poin tidak dicatat.",
      "Mode Dosen: Export HTML mahasiswa dinonaktifkan.",
    ]) {
      if (!exam.includes(required)) throw new Error(`${relative}: lecturer question view missing ${required}`);
    }
    // Tinjauan soal dosen memuat soal lewat loader (getExamQuestions), di UTS
    // maupun UAS. Dulu UTS cukup memuat teks `window.renderUTSQuestions()`,
    // yang juga ada di dalam loader, sehingga tuntutan ini tidak menjaga apa pun.
    const lecturerLoader = `await window._ensure${examName.slice(0, 3)}QuestionsLoaded()`;
    if (!exam.includes(lecturerLoader)) {
      throw new Error(`${relative}: lecturer question loader missing ${lecturerLoader}`);
    }
    if (examName === "UAS.html" && !exam.includes("await _auth.authStateReady()")) {
      throw new Error(`${relative}: lecturer UAS view does not wait for restored admin auth`);
    }
    // Flag "soal sudah dirender" (window._utsRenderedFlag/_uasRenderedFlag) hanya
    // sesudah render sukses (29 September 2026, scripts/muat-soal-uts.mjs,
    // Pedoman §7.9). UTS Math4/Opto dulu merender langsung lalu memasang flag di
    // jaring aman init dan di auto-login _handleScheduleReady, sebelum soal
    // diambil: renderer return dini (window.UTS_TF belum ada) tetapi flag
    // terpasang, sehingga _ensureUTSQuestionsLoaded — juga dari saveIdentity dan
    // _setSessionPinHash — tidak pernah memanggil getExamQuestions untuk
    // mahasiswa yang kembali. Aturannya ada di periksaFlagRender (di bawah).
    periksaFlagRender(exam, examName.slice(0, 3), relative);
    if (examName === "UAS.html") {
      for (const required of [
        ">Atur Jadwal UAS</h2>",
        "function _todayAtWibString(hour, minute)",
        "function _hasEditableUasSchedule(schedule)",
        "if(_hasEditableUasSchedule(currentSchedule))",
        "function _adminAuthErrorText()",
        "errEl.textContent = _adminAuthErrorText()",
        "Terlalu banyak percobaan, coba lagi dalam",
        // CAD dan TTL 120 menit (Surat Edaran UMB 01-1/936/B-Ed/XI/2026: 100-120 menit).
        /^(Pemodelan-Computer-Aided-Design|Teknik-Tenaga-Listrik)[\\/]/.test(relative)
          ? "scheduleDuration').value='120'" : "scheduleDuration').value='180'",
        "scheduleDue').value=_todayAtWibString(19, 30)",
        "scheduleExtension').value='120'",
      ]) {
        if (!exam.includes(required)) throw new Error(`${relative}: UAS default schedule missing ${required}`);
      }
    }
  }
}

const resetQuestionPage = fs.readFileSync(path.join(root, "Admin", "reset-soal.html"), "utf8");
for (const required of [
  "Exam (UTS/UAS)",
  "resetExamQuestion",
  "examId: targetId",
  "currentQIds()",
  "courseEl.value === 'optoauto' && modulEl.value === 'uts'",
  "id=\"allQuestions\"",
  "function setAllQuestions(checked)",
  "allQuestionsEl.indeterminate",
  "SEMUA ${qIds.length} SOAL",
]) {
  if (!resetQuestionPage.includes(required)) throw new Error(`Admin/reset-soal.html missing exam reset control: ${required}`);
}

// periksaPenjagaForum: sub-blok acuan (halaman pertama), jumlah halaman, dan
// hasil sandbox per isi runtime (84 halaman berbagi runtime yang sama).
const penjagaForum = { acuan: null, acuanDari: null, halaman: 0, sandbox: new Map() };
const PF_AWAL = "<!-- PROGRES-MODUL: awal -->";
const PF_AKHIR = "<!-- PROGRES-MODUL: akhir -->";
const RX_PF_SUB = /\n {2}\/\/ PROGRES-MODUL:PENJAGA-FORUM BEGIN (v\d+)[^\n]*\n[\s\S]*?\n {2}\/\/ PROGRES-MODUL:PENJAGA-FORUM END \1\n/g;
let kunciIdentitasModul = 0;
// Blok PILIHAN-POLL-FORUM (periksaPilihanPoll): pola dan isi unik untuk sandbox.
const RX_BLOK_POLL = /<!-- PILIHAN-POLL-FORUM:BEGIN v\d+[^>]*-->[\s\S]*?<!-- PILIHAN-POLL-FORUM:END v\d+ -->/g;
const blokPollUnik = new Map();
// Draft materi (periksaDraftModul, scripts/draft-modul.mjs): templat diimpor dari injector.
const draftModul = await import(new URL("./draft-modul.mjs", import.meta.url));
const SARAN_DRAFT_MODUL = "; jalankan node scripts/draft-modul.mjs";
// Klaim "draft modul mati" yang usang (periksaKlaimDraftUsang).
const KLAIM_DRAFT_USANG = [
  [/_draftKey\(\)`?[^\n]{0,200}?selalu\s+`?null/, "\"_draftKey() … selalu null\""],
  [/saat ini tidak tersimpan, lihat §6\.3/, "\"(saat ini tidak tersimpan, lihat §6.3)\""],
];
const DRAFT_MODUL_NIM = "41300000189";        // rekaan: bukan akun simulasi, bukan NIM nyata
const DRAFT_MODUL_HASH = "e".repeat(64);      // hash PIN rekaan
const MODUL_ID_KURSUS = {
  "Engineering-Mathematics": "math4", "Getaran-Mekanik": "getaran-mekanik", "Optimalisasi-dan-Automasi": "optoauto",
  "Sistem-Kendali-Cerdas": "sistem_kendali_cerdas", "Teknik-Tenaga-Listrik": "teknik_tenaga_listrik", "Pemodelan-Computer-Aided-Design": "pemodelan_cad",
};
const KUNCI_DRAFT_MODUL_LAMA_UJI = "function _draftKey() {\n  try {\n    const me = JSON.parse(localStorage.getItem(LOCAL_IDENTITY) || 'null');\n    if (!me || !me.nim || me.role === 'dosen') return null;\n    return 'uji_draft_' + MODULE_ID + '_' + me.nim;   // per-NIM, course-scoped\n  } catch(e) { return null; }\n}";

const draftModulRagam = new Map();   // bahan uji perilaku unik (ragam simpan/muat/_markLoaded)
const draftModulId = new Set();
const contohMutasiDraftModul = [];
let draftModulHalaman = 0;
for (const course of courseRoots) {
  for (let modulNo = 1; modulNo <= 14; modulNo += 1) {
    const relative = `${course}/Modul/Modul-${modulNo}.html`;
    const modul = fs.readFileSync(path.join(root, relative), "utf8");
    for (const required of [
      "window._hidePreviewAssessmentTabs = function()",
      "['tab-tugas', 'tab-forum', 'page-tugas', 'page-forum']",
      "el.style.setProperty('display', 'none', 'important')",
      "if (window._previewMode && (tab === 'tugas' || tab === 'forum')) tab = 'modul'",
      "window._hidePreviewAssessmentTabs()",
      "soal dan diskusi hanya tersedia setelah login",
      ">🚪 Log Out</button>",
    ]) {
      if (!modul.includes(required)) throw new Error(`${relative}: module contract missing ${required}`);
    }
    // Urutan tab: Modul → Forum → Tugas → Hasil (dosen, 19 Okt 2026); dipasang scripts/urut-tab-forum.mjs.
    const posForum = modul.indexOf('id="tab-forum"'), posTugas = modul.indexOf('id="tab-tugas"');
    if (posForum < 0 || posTugas < 0 || posForum > posTugas) {
      throw new Error(`${relative}: tab Forum harus berada sebelum tab Tugas (jalankan scripts/urut-tab-forum.mjs)`);
    }
    if (modul.includes(">🔄 Ganti Peran</button>")) {
      throw new Error(`${relative}: legacy Ganti Peran label must be Log Out`);
    }
    // Poin partial dipulihkan dari server (RTDB scoreDeltas), bukan dipatok
    // di client. Fallback terikat sejarah course: 1 untuk tiga course lama,
    // 0,5 untuk Sistem Kendali Cerdas.
    for (const required of [
      "const restoredDelta = (qId, fallback) =>",
      "data.scoreDeltas && data.scoreDeltas[qId]",
    ]) {
      if (!modul.includes(required)) {
        throw new Error(`${relative}: official per-question score restoration missing ${required}`);
      }
    }
    if (!/compScores\[baseId\]\s*=\s*restoredDelta\(baseId, (?:0\.5|1)\);/.test(modul)) {
      throw new Error(`${relative}: fallback partial credit harus 0.5 atau 1`);
    }
    // Statistik "Absen" tab Hasil tepat sejak roster dimuat
    // (scripts/leaderboard-modul-sekali.mjs, 26 September 2026): fetchMasterStudents
    // dulu memanggil updateLeaderboard kedua kali dengan variabel jadwal-berakhir
    // yang tidak pernah didefinisikan (selalu false), menimpa statistik benar
    // dari renderVisitors. updateLeaderboard kini hanya dipanggil dari
    // renderVisitors, di tingkat teratas badannya.
    if (modul.includes("_scheduleExpired")) throw new Error(`${relative}: undefined _scheduleExpired is used again (module Absen stats go stale after the roster loads)`);
    if ((modul.match(/updateLeaderboard\(/g) || []).length !== 2) {
      throw new Error(`${relative}: updateLeaderboard must only be defined once and called once (from renderVisitors); run node scripts/leaderboard-modul-sekali.mjs`);
    }
    if (!ambilFungsi(modul, "function renderVisitors(visitors){", relative).includes("\n  updateLeaderboard(visitors, schedExpired);\n")) {
      throw new Error(`${relative}: renderVisitors must call updateLeaderboard(visitors, schedExpired) at the top level of its body`);
    }
    {
      const fm = ambilFungsi(modul, "function fetchMasterStudents(", relative);
      if (!fm.includes("        renderVisitors(latestVisitors || []);\n      }\n      // LEADERBOARD-MODUL-SEKALI BEGIN")) {
        throw new Error(`${relative}: fetchMasterStudents must re-render through renderVisitors right before the LEADERBOARD-MODUL-SEKALI block`);
      }
    }
    // Pilihan PG dipulihkan setelah muat ulang (v3: hanya dari getJawabanSaya
    // lewat blok JAWABAN-PRIVAT:GABUNG, tanpa field RTDB publik), dan Export HTML
    // tidak melaporkan jawaban BENAR sebagai "pilihan salah"
    // (scripts/pulihkan-pilihan-pg.mjs, 28–29 September 2026).
    periksaPilihanPg(modul, relative);
    // Forum tidak pernah dikirim sebelum progres server diterapkan
    // (scripts/tambah-progres-modul.mjs, PROGRES-MODUL:PENJAGA-FORUM, 29 September 2026).
    await periksaPenjagaForum(modul, relative);
    // Kunci identitas skrip klasik (getIdentityLocal, _draftKey, LK friksi) =
    // LOCAL_IDENTITY halaman (scripts/samakan-kunci-identitas.mjs, 29 September 2026).
    periksaKunciIdentitasModul(modul, relative, course, modulNo);
    // Tombol panah bilah subnav tepat satu pasang (scripts/rapikan-panah-subnav.mjs, 3 Oktober 2026):
    // enrich-sisken-modules.mjs dulu menumpuk satu pasang setiap regenerasi (sampai 76 dengan id sama).
    periksaPanahSubnav(modul, relative, course, modulNo);
    periksaKeaktifanKelas(modul, relative);
    // Forum 2 poin (scripts/forum-poin.mjs, 13 Okt 2026).
    periksaForumPoin(modul, relative);
    // Praktik terbimbing 3 poin (scripts/praktik-poin.mjs, 19 Okt 2026): 14 modul CAD saja.
    periksaPraktikPoin(modul, relative);
    periksaStatistikAbsen(modul, relative);
    // Hasil Keren (scripts/hasil-keren.mjs, 13 Okt 2026): halaman percobaan berblok lengkap, halaman lain tanpa blok.
    periksaHasilKeren(modul, relative);
    // CSS kartu tugas CAD harus ada di <head> halaman (bangun-modul-1.py; 4 Oktober 2026).
    periksaCssTugasCad(modul, relative, course);
    kunciIdentitasModul += 1;
    // Pilihan quick check Forum tersimpan (hanya lewat saveModulPoll) dan
    // dipulihkan (scripts/simpan-pilihan-poll.mjs v2).
    periksaPilihanPoll(modul, relative);
    // Draft materi per modul per NIM tersimpan dan pulih (scripts/draft-modul.mjs, 29 September 2026).
    {
      const { modulId, b } = periksaDraftModul(modul, relative, course, modulNo);
      draftModulId.add(modulId);
      const kunciRagam = JSON.stringify([b.simpan, b.muat, b.markLoaded, b.kirim || null, b.buka || null, b.parse || null]);
      if (!draftModulRagam.has(kunciRagam)) draftModulRagam.set(kunciRagam, { relative, b });
      if (["Getaran-Mekanik/Modul/Modul-2.html", "Engineering-Mathematics/Modul/Modul-4.html", "Pemodelan-Computer-Aided-Design/Modul/Modul-2.html"].includes(relative)) contohMutasiDraftModul.push({ relative, course, modulNo, modul, b });
      draftModulHalaman += 1;
    }
  }
}
if (penjagaForum.halaman !== 84) throw new Error(`Expected 84 modul pages with PROGRES-MODUL:PENJAGA-FORUM, found ${penjagaForum.halaman}`);
await ujiMutasiPenjagaForum();
if (forumPoinHalaman !== 84) throw new Error(`Expected 84 module pages with the FORUM-POIN DATA v3 block (forum 2 poin), found ${forumPoinHalaman}`);
await ujiRuntimeForumPoin();
if (praktikHalaman !== 14) throw new Error(`Expected 14 Pemodelan CAD module pages with the PRAKTIK-POIN v1 blocks, found ${praktikHalaman}`);
await ujiRuntimePraktikPoin();
if (hasilKerenJangkarGagal.length) throw new Error(`HASIL-KEREN: jangkar belum siap untuk rollout (pasang di memori gagal): ${hasilKerenJangkarGagal.join(" | ")}; perbaiki scripts/hasil-keren.mjs`);
if (hasilKerenHalaman !== (HASIL_KEREN_SEMUA ? 84 : HASIL_KEREN_HALAMAN.size)) throw new Error(`Expected ${HASIL_KEREN_SEMUA ? 84 : HASIL_KEREN_HALAMAN.size} module pages with the HASIL-KEREN v3 blocks, found ${hasilKerenHalaman}`);
{
  const { html, relative } = hasilKerenContoh;
  const akhir = "// HASIL-KEREN:DATA END v3\n";
  ujiRuntimeHasilKeren(html, relative, html.slice(html.indexOf("// HASIL-KEREN:DATA BEGIN"), html.indexOf(akhir) + akhir.length));
}
ujiMutasiHasilKeren();
// VIDEO-PRAKTIK: rekaman layar Praktik Terbimbing modul CAD (scripts/video-praktik.mjs + video-praktik-data.mjs).
// Berkas video dilayani statis dari folder kursus; pemutar hanya memakai jalur relatif dan tidak memanggil host luar.
{
  const { KURSUS: vpKursus, VIDEO_PRAKTIK: vpDaftar } = await import("./video-praktik-data.mjs");
  const { pasang: vpPasang, halaman: vpHalaman, halamanTonton: vpTonton, configFirebase: vpConfig } = await import("./video-praktik.mjs");
  for (const v of vpDaftar) {
    const rel = `${vpKursus}/Modul/Modul-${v.modul}.html`;
    const html = fs.readFileSync(path.join(root, rel), "utf8");
    const awal = html.split("<!-- VIDEO-PRAKTIK:BLOK BEGIN").length - 1;
    const akhir = html.split("<!-- VIDEO-PRAKTIK:BLOK END").length - 1;
    if (awal !== 1 || akhir !== 1) throw new Error(`VIDEO-PRAKTIK: ${rel} harus memuat tepat satu blok (BEGIN ${awal}, END ${akhir}); jalankan node scripts/video-praktik.mjs`);
    if (vpPasang(html, v) !== html) throw new Error(`VIDEO-PRAKTIK: blok di ${rel} tidak sama dengan keluaran scripts/video-praktik.mjs; jalankan skrip itu`);
    const b0 = html.indexOf("<!-- VIDEO-PRAKTIK:BLOK BEGIN");
    const b1 = html.indexOf("<!-- VIDEO-PRAKTIK:BLOK END");
    const blokVideo = html.slice(b0, b1);
    const iPr = html.indexOf('id="m-praktik"');
    const iPu = html.indexOf('id="m-pustaka"');
    if (!(iPr >= 0 && iPr < b0 && b1 < iPu)) throw new Error(`VIDEO-PRAKTIK: blok di ${rel} harus berada di dalam #m-praktik`);
    if (/https?:\/\//i.test(blokVideo)) throw new Error(`VIDEO-PRAKTIK: blok di ${rel} tidak boleh memuat host luar`);
    for (const f of [v.berkas, v.poster]) {
      const berkas = path.join(root, vpKursus, "Video", f);
      const ukuran = fs.existsSync(berkas) ? fs.statSync(berkas).size : -1;
      if (ukuran < 1024) throw new Error(`VIDEO-PRAKTIK: ${vpKursus}/Video/${f} tidak ada atau kosong`);
      if (ukuran > 60 * 1024 * 1024) throw new Error(`VIDEO-PRAKTIK: ${vpKursus}/Video/${f} melebihi 60 MB (batas wajar Pages)`);
      if (!blokVideo.includes(`../Video/${f}`)) throw new Error(`VIDEO-PRAKTIK: ${rel} tidak merujuk ../Video/${f}`);
    }
    const kepala = Buffer.alloc(12);
    const fd = fs.openSync(path.join(root, vpKursus, "Video", v.berkas), "r");
    fs.readSync(fd, kepala, 0, 12, 0);
    fs.closeSync(fd);
    if (kepala.subarray(4, 8).toString("latin1") !== "ftyp") throw new Error(`VIDEO-PRAKTIK: ${v.berkas} bukan berkas MP4 (tanda ftyp tidak ada)`);
    const waktu = v.bab.map((x) => x[1]);
    if (waktu.some((t, i) => !(t >= 0) || (i > 0 && t <= waktu[i - 1]))) throw new Error(`VIDEO-PRAKTIK: waktu bab modul ${v.modul} harus menaik`);
    if (!html.includes('id="video-praktik-style"')) throw new Error(`VIDEO-PRAKTIK: ${rel} tidak memuat CSS video-praktik-style`);
    // Uji mutasi: tanpa blok, pemasang harus memasangnya lagi (bukan diam).
    const tanpa = html.replace(/[ \t]*<!-- VIDEO-PRAKTIK:BLOK BEGIN[\s\S]*?<!-- VIDEO-PRAKTIK:BLOK END v\d+ -->\n/, "");
    if (tanpa === html || vpPasang(tanpa, v) !== html) throw new Error(`VIDEO-PRAKTIK: uji mutasi gagal — pemasang tidak memulihkan blok di ${rel}`);
    // Halaman tonton publik (tujuan tombol Bagikan): persis keluaran pemasang, tanpa login/admin/PIN.
    const relTonton = `${vpKursus}/Video/${vpHalaman(v)}`;
    if (!blokVideo.includes(`data-tonton="../Video/${vpHalaman(v)}"`)) throw new Error(`VIDEO-PRAKTIK: tombol Bagikan di ${rel} harus menuju ../Video/${vpHalaman(v)}`);
    const tonton = fs.existsSync(path.join(root, relTonton)) ? fs.readFileSync(path.join(root, relTonton), "utf8") : null;
    if (tonton !== vpTonton(v, vpConfig(html))) throw new Error(`VIDEO-PRAKTIK: ${relTonton} tidak ada atau berbeda dari keluaran scripts/video-praktik.mjs; jalankan skrip itu`);
    if (/createAdminSession|verifyPin|firebase-auth|firebase-functions|pins\/|httpsCallable/.test(tonton)) throw new Error(`VIDEO-PRAKTIK: ${relTonton} adalah halaman publik dan tidak boleh memuat jalur login/admin`);
    if (!tonton.includes(`src="${v.berkas}"`) || !tonton.includes(`'tayang/pemodelan_cad/modul-${v.modul}'`)) throw new Error(`VIDEO-PRAKTIK: ${relTonton} harus memutar ${v.berkas} dan memakai penghitung tayang yang sama`);
  }
}
// ANGKA-KODE: angka di dalam blok kode (<pre>) yang disalin mahasiswa tidak boleh memakai pemisah ribuan gaya
// Indonesia. Generator TTL dulu menulis ind(2000.0, 0) ke kode: "2.000.0" (SyntaxError) dan "14.000" (Python membacanya
// 14.0, nilai salah) di Modul 7, 8, 10, 11, 12 (21 Okt 2026). Generator kini memakai pustaka.py py() untuk kode.
for (const course of courseRoots) {
  for (const sub of ["Modul", "Exam"]) {
    const dir = path.join(root, course, sub);
    if (!fs.existsSync(dir)) continue;
    for (const name of fs.readdirSync(dir).filter((x) => /^(Modul-\d+|UTS|UAS)\.html$/.test(x))) {
      const rel = `${course}/${sub}/${name}`;
      const html = fs.readFileSync(path.join(dir, name), "utf8");
      for (const m of html.matchAll(/<pre>([\s\S]*?)<\/pre>/g)) {
        const kode = m[1].replace(/<[^>]+>/g, "");
        for (const baris of kode.split("\n")) {
          const tanpaKomentar = baris.split("#")[0].replace(/f?"[^"]*"|'[^']*'/g, "");
          if (/(?<![\d.\w])[1-9]\d{0,2}\.\d{3}\.\d|(?<![\d.\w])[1-9]\d{0,2}\.000(?![\d.e])/.test(tanpaKomentar)) {
            throw new Error(`ANGKA-KODE: ${rel}: angka berpemisah ribuan di kode Python "${baris.trim()}"; tulis tanpa pemisah (pustaka.py py(), bukan ind())`);
          }
        }
      }
    }
  }
}
// VIDEO-TUTORIAL: video tutorial pengerjaan tugas di kartu tugas modul CAD (scripts/video-tutorial-tugas.mjs; dosen, 30 Nov 2026).
{
  const { KURSUS: vtKursus, VIDEO_TUTORIAL: vtDaftar, pasang: vtPasang } = await import("./video-tutorial-tugas.mjs");
  for (const v of vtDaftar) {
    const rel = `${vtKursus}/Modul/Modul-${v.modul}.html`;
    const html = fs.readFileSync(path.join(root, rel), "utf8");
    const awal = html.split(`<!-- VIDEO-TUTORIAL:BLOK BEGIN ${v.tugas} `).length - 1;
    const akhir = html.split(`<!-- VIDEO-TUTORIAL:BLOK END ${v.tugas} `).length - 1;
    if (awal !== 1 || akhir !== 1) throw new Error(`VIDEO-TUTORIAL: ${rel} harus memuat tepat satu blok ${v.tugas} (BEGIN ${awal}, END ${akhir}); jalankan node scripts/video-tutorial-tugas.mjs`);
    if (vtPasang(html, v) !== html) throw new Error(`VIDEO-TUTORIAL: blok ${v.tugas} di ${rel} tidak sama dengan keluaran scripts/video-tutorial-tugas.mjs; jalankan skrip itu`);
    if (!html.includes('id="video-praktik-style"')) throw new Error(`VIDEO-TUTORIAL: ${rel} tidak memuat CSS video-praktik-style yang dipakai kartu tutorial`);
    const b0 = html.indexOf(`<!-- VIDEO-TUTORIAL:BLOK BEGIN ${v.tugas} `);
    const blokVideo = html.slice(b0, html.indexOf(`<!-- VIDEO-TUTORIAL:BLOK END ${v.tugas} `));
    if (/https?:\/\//.test(blokVideo)) throw new Error(`VIDEO-TUTORIAL: blok ${v.tugas} di ${rel} tidak boleh memanggil host luar`);
    const g = html.indexOf(`id="gambar-${v.tugas}"`);
    const isian = html.indexOf(`id="berkas-${v.tugas}"`);
    if (!(g >= 0 && g < b0 && b0 < isian)) throw new Error(`VIDEO-TUTORIAL: blok ${v.tugas} di ${rel} harus berada di kartu tugasnya, sesudah gambar soal dan sebelum isian berkas`);
    for (const f of [v.berkas, v.poster]) {
      const berkas = path.join(root, vtKursus, "Video", f);
      const ukuran = fs.existsSync(berkas) ? fs.statSync(berkas).size : -1;
      if (ukuran < 1024) throw new Error(`VIDEO-TUTORIAL: ${vtKursus}/Video/${f} tidak ada atau kosong`);
      if (ukuran > 60 * 1024 * 1024) throw new Error(`VIDEO-TUTORIAL: ${vtKursus}/Video/${f} melebihi 60 MB (batas wajar Pages)`);
      if (!blokVideo.includes(`../Video/${f}`)) throw new Error(`VIDEO-TUTORIAL: ${rel} tidak merujuk ../Video/${f}`);
    }
    const kepala = Buffer.alloc(12);
    const fd = fs.openSync(path.join(root, vtKursus, "Video", v.berkas), "r");
    fs.readSync(fd, kepala, 0, 12, 0);
    fs.closeSync(fd);
    if (kepala.subarray(4, 8).toString("latin1") !== "ftyp") throw new Error(`VIDEO-TUTORIAL: ${v.berkas} bukan berkas MP4 (tanda ftyp tidak ada)`);
    const waktu = v.bab.map((x) => x[1]);
    if (waktu.some((t, i) => !(t >= 0) || (i > 0 && t <= waktu[i - 1]))) throw new Error(`VIDEO-TUTORIAL: waktu bab ${v.tugas} modul ${v.modul} harus menaik`);
    const tanpa = html.replace(new RegExp(`[ \\t]*<!-- VIDEO-TUTORIAL:BLOK BEGIN ${v.tugas} v\\d+ -->[\\s\\S]*?<!-- VIDEO-TUTORIAL:BLOK END ${v.tugas} v\\d+ -->\\n`), "");
    if (tanpa === html || vtPasang(tanpa, v) !== html) throw new Error(`VIDEO-TUTORIAL: uji mutasi gagal — pemasang tidak memulihkan blok ${v.tugas} di ${rel}`);
  }
}
// VIDEO-SIMULASI: video penjelasan simulasi modul TTL (scripts/video-simulasi.mjs + video-simulasi-data.mjs)
// dan halaman tonton publiknya (tujuan tombol Bagikan, tanpa login). Kartu di halaman modul hanya memakai
// jalur relatif; halaman tonton ditulis utuh oleh pemasang dan tidak boleh memuat jalur login/admin.
{
  const { KURSUS: vsKursus, COURSE_ID: vsCourse, VIDEO_SIMULASI: vsDaftar } = await import("./video-simulasi-data.mjs");
  const { pasang: vsPasang, halamanTonton: vsTonton, configFirebase: vsConfig } = await import("./video-simulasi.mjs");
  for (const v of vsDaftar) {
    const rel = `${vsKursus}/Modul/Modul-${v.modul}.html`;
    const html = fs.readFileSync(path.join(root, rel), "utf8");
    const awal = html.split("<!-- VIDEO-SIMULASI:BLOK BEGIN").length - 1;
    const akhir = html.split("<!-- VIDEO-SIMULASI:BLOK END").length - 1;
    if (awal !== 1 || akhir !== 1) throw new Error(`VIDEO-SIMULASI: ${rel} harus memuat tepat satu blok (BEGIN ${awal}, END ${akhir}); jalankan node scripts/video-simulasi.mjs`);
    if (vsPasang(html, v) !== html) throw new Error(`VIDEO-SIMULASI: blok di ${rel} tidak sama dengan keluaran scripts/video-simulasi.mjs; jalankan skrip itu`);
    const b0 = html.indexOf("<!-- VIDEO-SIMULASI:BLOK BEGIN");
    const b1 = html.indexOf("<!-- VIDEO-SIMULASI:BLOK END");
    const blokVideo = html.slice(b0, b1);
    const iMod = html.indexOf('<div class="page active" id="page-modul">');
    const iPanel = html.indexOf('<div class="anim-panel', iMod);
    if (!(iMod >= 0 && iMod < b0 && b1 < iPanel && html.lastIndexOf('<div class="anim-panel', b0) < iMod)) throw new Error(`VIDEO-SIMULASI: blok di ${rel} harus tepat sebelum panel animasi pertama halaman modul`);
    if (/https?:\/\//i.test(blokVideo)) throw new Error(`VIDEO-SIMULASI: blok di ${rel} tidak boleh memuat host luar`);
    if (!html.includes(`'tayang/${vsCourse}/modul-${v.modul}'`)) throw new Error(`VIDEO-SIMULASI: ${rel} tidak memuat penghitung tayang tayang/${vsCourse}/modul-${v.modul}`);
    for (const f of [v.berkas, v.poster]) {
      const berkas = path.join(root, vsKursus, "Video", f);
      const ukuran = fs.existsSync(berkas) ? fs.statSync(berkas).size : -1;
      if (ukuran < 1024) throw new Error(`VIDEO-SIMULASI: ${vsKursus}/Video/${f} tidak ada atau kosong`);
      if (ukuran > 60 * 1024 * 1024) throw new Error(`VIDEO-SIMULASI: ${vsKursus}/Video/${f} melebihi 60 MB (batas wajar Pages)`);
      if (!blokVideo.includes(`../Video/${f}`)) throw new Error(`VIDEO-SIMULASI: ${rel} tidak merujuk ../Video/${f}`);
    }
    const kepala = Buffer.alloc(12);
    const fd = fs.openSync(path.join(root, vsKursus, "Video", v.berkas), "r");
    fs.readSync(fd, kepala, 0, 12, 0);
    fs.closeSync(fd);
    if (kepala.subarray(4, 8).toString("latin1") !== "ftyp") throw new Error(`VIDEO-SIMULASI: ${v.berkas} bukan berkas MP4 (tanda ftyp tidak ada)`);
    const waktu = v.bab.map((x) => x[1]);
    if (waktu.some((t, i) => !(t >= 0) || (i > 0 && t <= waktu[i - 1]))) throw new Error(`VIDEO-SIMULASI: waktu bab modul ${v.modul} harus menaik`);
    const tanpa = html.replace(/[ \t]*<!-- VIDEO-SIMULASI:BLOK BEGIN[\s\S]*?<!-- VIDEO-SIMULASI:BLOK END v\d+ -->\n/, "");
    if (tanpa === html || vsPasang(tanpa, v) !== html) throw new Error(`VIDEO-SIMULASI: uji mutasi gagal — pemasang tidak memulihkan blok di ${rel}`);
    // Halaman tonton publik: persis keluaran pemasang, tanpa login/admin/PIN, merujuk video di folder yang sama.
    const relTonton = `${vsKursus}/Video/${v.halaman}`;
    const tonton = fs.existsSync(path.join(root, relTonton)) ? fs.readFileSync(path.join(root, relTonton), "utf8") : null;
    if (tonton !== vsTonton(v, vsConfig(html))) throw new Error(`VIDEO-SIMULASI: ${relTonton} tidak ada atau berbeda dari keluaran scripts/video-simulasi.mjs; jalankan skrip itu`);
    if (/createAdminSession|verifyPin|firebase-auth|firebase-functions|pins\/|httpsCallable/.test(tonton)) throw new Error(`VIDEO-SIMULASI: ${relTonton} adalah halaman publik dan tidak boleh memuat jalur login/admin`);
    if (!tonton.includes(`src="${v.berkas}"`) || !tonton.includes(`'tayang/${vsCourse}/modul-${v.modul}'`)) throw new Error(`VIDEO-SIMULASI: ${relTonton} harus memutar ${v.berkas} dan memakai penghitung tayang yang sama`);
  }
}
// VIDEO-SIMULASI vs VIDEO-MATERI (dosen, 24 Okt 2026: "Hapus video simulasi karena sudah ada di video materi"):
// modul bervideo materi tidak memuat kartu/CSS/penghitung video simulasi, MP4/JPG simulasinya tidak ada lagi, dan
// halaman tonton simulasi lamanya hanya pengalih ke halaman tonton video materi.
{
  const { KURSUS: vsKursus, VIDEO_SIMULASI: vsDaftar } = await import("./video-simulasi-data.mjs");
  const { VIDEO_MATERI: vmDaftar } = await import("./video-materi-data.mjs");
  const { pasang: vsPasang, lepas: vsLepas, halamanLama: vsLama, halamanPindah: vsPindah } = await import("./video-simulasi.mjs");
  const folderVideo = path.join(root, vsKursus, "Video");
  for (const m of vmDaftar) {
    if (vsDaftar.some((v) => v.modul === m.modul)) throw new Error(`VIDEO-SIMULASI: modul ${m.modul} punya video materi; entrinya harus dihapus dari scripts/video-simulasi-data.mjs`);
    const rel = `${vsKursus}/Modul/Modul-${m.modul}.html`;
    const html = fs.readFileSync(path.join(root, rel), "utf8");
    if (/VIDEO-SIMULASI|video-simulasi|_vsBagikan/.test(html)) throw new Error(`VIDEO-SIMULASI: ${rel} punya video materi dan tidak boleh memuat video simulasi; jalankan node scripts/video-simulasi.mjs`);
    const contohVs = vsDaftar[0] || { berkas: "x.mp4", poster: "x.jpg", halaman: "x.html", judul: "x", durasi: "1:00", animasi: 4, bagianPython: "08", ringkas: "x", bab: [["x", 0]] };
    if (vsLepas(vsPasang(html, { ...contohVs, modul: m.modul })) !== html) throw new Error(`VIDEO-SIMULASI: uji mutasi gagal — pelepas tidak membuang kartu simulasi dari ${rel} dengan bersih`);
    const sisa = fs.readdirSync(folderVideo).filter((f) => f.startsWith(`Modul-${m.modul}-Simulasi-`));
    if (sisa.length) throw new Error(`VIDEO-SIMULASI: berkas video simulasi modul ${m.modul} harus dihapus: ${sisa.join(", ")}`);
    const relLama = `${vsKursus}/Video/${vsLama(m.modul)}`;
    const lama = fs.existsSync(path.join(root, relLama)) ? fs.readFileSync(path.join(root, relLama), "utf8") : null;
    if (lama !== vsPindah(m)) throw new Error(`VIDEO-SIMULASI: ${relLama} harus berupa halaman pengalih ke ${m.halaman} keluaran scripts/video-simulasi.mjs; jalankan skrip itu`);
  }
}
// VIDEO-MATERI: video penjelasan materi lengkap modul TTL (scripts/video-materi.mjs + video-materi-data.mjs),
// panel sendiri di antara hitung mundur dan Bagian 01, plus halaman tonton publiknya (tanpa login).
{
  const { KURSUS: vmKursus, COURSE_ID: vmCourse, VIDEO_REPOS: vmRepos, BATAS_REPO_VIDEO: vmBatas, repoVideo: vmRepoVideo, dasarVideo: vmDasarVideo, VIDEO_MATERI: vmDaftar } = await import("./video-materi-data.mjs");
  const { pasang: vmPasang, halamanTonton: vmTonton, detikVideo: vmDetik, AMBANG: vmAmbang, dirRepoVideo: vmDirVideo } = await import("./video-materi.mjs");
  // MP4 video materi ada di repo publik terpisah (Pages, domain sama); dicocokkan bila salinannya tersedia.
  // Situs Pages maksimal 1 GB: video dibagi ke beberapa repo (VIDEO_REPOS), jumlah ukuran tiap repo ≤ BATAS_REPO_VIDEO.
  const vmDirRepos = {}, vmIsiRepo = {};
  for (const r of vmRepos) {
    vmDirRepos[r] = vmDirVideo(r);
    vmIsiRepo[r] = 0;
    if (!vmDirRepos[r]) console.warn(`VIDEO-MATERI: salinan ${r} tidak ditemukan (VIDEO_REPOS_DIR); ukuran, sha256, dan tanda MP4 videonya tidak diperiksa`);
  }
  const { configFirebase: vmConfig } = await import("./video-simulasi.mjs");
  for (const v of vmDaftar) {
    const rel = `${vmKursus}/Modul/Modul-${v.modul}.html`;
    const vmRepo = vmRepoVideo(v), vmDasar = vmDasarVideo(v), vmDirRepo = vmDirRepos[vmRepo];
    if (!vmRepos.includes(vmRepo)) throw new Error(`VIDEO-MATERI: repo video modul ${v.modul} (${vmRepo}) tidak terdaftar di VIDEO_REPOS`);
    vmIsiRepo[vmRepo] += Number(v.ukuran) || 0;
    const html = fs.readFileSync(path.join(root, rel), "utf8");
    const awal = html.split("<!-- VIDEO-MATERI:BLOK BEGIN").length - 1;
    const akhir = html.split("<!-- VIDEO-MATERI:BLOK END").length - 1;
    if (awal !== 1 || akhir !== 1) throw new Error(`VIDEO-MATERI: ${rel} harus memuat tepat satu blok (BEGIN ${awal}, END ${akhir}); jalankan node scripts/video-materi.mjs`);
    if (vmPasang(html, v) !== html) throw new Error(`VIDEO-MATERI: blok di ${rel} tidak sama dengan keluaran scripts/video-materi.mjs; jalankan skrip itu`);
    const b0 = html.indexOf("<!-- VIDEO-MATERI:BLOK BEGIN");
    const b1 = html.indexOf("<!-- VIDEO-MATERI:BLOK END");
    const blokVideo = html.slice(b0, b1);
    const iCd = html.indexOf("<!-- COUNTDOWN -->");
    const iB1 = html.indexOf('<div class="section" id="m-', iCd);
    if (!(iCd >= 0 && iCd < b0 && b1 < iB1)) throw new Error(`VIDEO-MATERI: blok di ${rel} harus berada di antara hitung mundur dan Bagian 01`);
    if (/https?:\/\//i.test(blokVideo)) throw new Error(`VIDEO-MATERI: blok di ${rel} tidak boleh memuat host luar`);
    const jalurTayang = `'tayang/${vmCourse}/modul-${v.modul}'`;
    if (html.split('<script type="module" id="video-materi-tayang">').length !== 2 || !html.includes(jalurTayang)) throw new Error(`VIDEO-MATERI: ${rel} harus memuat tepat satu penghitung tayang ${jalurTayang}`);
    // Kotak yang ditahan pelacak tontonan (_pmSyarat[0]) harus kotak Bagian 01, yang pertama sesudah panel ini.
    const iKotak = html.indexOf('<label class="pm-centang"');
    if (!(iKotak > b1) || !html.startsWith('<label class="pm-centang" data-pm="0">', iKotak)) throw new Error(`VIDEO-MATERI: kotak centang pertama (data-pm="0") di ${rel} harus sesudah panel video materi`);
    if (!blokVideo.includes("window._pmSyarat[0] = function")) throw new Error(`VIDEO-MATERI: ${rel} harus menahan kotak Bagian 01 lewat window._pmSyarat[0]`);
    ujiPelacakTontonan(blokVideo, v, rel);
    // Tontonan disimpan di server (saveModulTonton) lewat module script sendiri di luar blok (impor gstatic).
    const AWAL_SIMPAN = '<script type="module" id="video-materi-simpan">';
    const s0 = html.indexOf(AWAL_SIMPAN), s1 = s0 < 0 ? -1 : html.indexOf("</script>", s0);
    if (html.split(AWAL_SIMPAN).length !== 2 || s1 < 0 || !html.slice(s0, s1).includes("panggil('saveModulTonton'")) throw new Error(`VIDEO-MATERI: ${rel} harus memuat tepat satu penyimpan tontonan (script#video-materi-simpan, saveModulTonton)`);
    await ujiSimpanTontonan(blokVideo, html.slice(s0 + AWAL_SIMPAN.length, s1), v, rel);
    const poster = path.join(root, vmKursus, "Video", v.poster);
    if (!fs.existsSync(poster) || fs.statSync(poster).size < 1024) throw new Error(`VIDEO-MATERI: ${vmKursus}/Video/${v.poster} tidak ada atau kosong`);
    if (!blokVideo.includes(`../Video/${v.poster}`)) throw new Error(`VIDEO-MATERI: ${rel} tidak merujuk ../Video/${v.poster}`);
    if (!blokVideo.includes(`src="${vmDasar}${v.berkas}"`)) throw new Error(`VIDEO-MATERI: ${rel} harus memutar ${vmDasar}${v.berkas} (repo video, domain sama)`);
    if (fs.existsSync(path.join(root, vmKursus, "Video", v.berkas))) throw new Error(`VIDEO-MATERI: ${vmKursus}/Video/${v.berkas} tidak boleh ada di repo ini; MP4 video materi disimpan di ${vmRepo}`);
    // Video materi ±25–30 menit dikodekan sama dengan video simulasi (CRF 31, audio 128 kbps) atas permintaan dosen
    // (24 Okt 2026: versi 2-pass ≤ 60 MB kurang jernih) → ±75–85 MB; batas 95 MB menjaga jarak dari batas keras GitHub 100 MB.
    if (!(Number.isInteger(v.ukuran) && v.ukuran > 1024 && v.ukuran <= 95 * 1024 * 1024)) throw new Error(`VIDEO-MATERI: ukuran modul ${v.modul} harus bilangan bulat ≤ 95 MB (batas keras GitHub 100 MB per berkas)`);
    if (!/^[0-9a-f]{64}$/.test(String(v.sha256))) throw new Error(`VIDEO-MATERI: sha256 modul ${v.modul} tidak sah`);
    if (vmDirRepo) {
      const mp4 = path.join(vmDirRepo, vmKursus, v.berkas);
      if (!fs.existsSync(mp4) || fs.statSync(mp4).size !== v.ukuran) throw new Error(`VIDEO-MATERI: ${vmRepo}/${vmKursus}/${v.berkas} tidak ada atau ukurannya ≠ ${v.ukuran}`);
      const isi = fs.readFileSync(mp4);
      if (isi.subarray(4, 8).toString("latin1") !== "ftyp") throw new Error(`VIDEO-MATERI: ${v.berkas} bukan berkas MP4 (tanda ftyp tidak ada)`);
      if (crypto.createHash("sha256").update(isi).digest("hex") !== v.sha256) throw new Error(`VIDEO-MATERI: sha256 ${v.berkas} di ${vmRepo} berbeda dari data`);
    }
    const waktu = v.bab.map((x) => x[1]);
    if (waktu.some((t, i) => !(t >= 0) || (i > 0 && t <= waktu[i - 1]))) throw new Error(`VIDEO-MATERI: waktu bab modul ${v.modul} harus menaik`);
    const tanpa = html.replace(/<!-- VIDEO-MATERI:BLOK BEGIN[\s\S]*?<!-- VIDEO-MATERI:BLOK END v\d+ -->\n/, "");
    if (tanpa === html || vmPasang(tanpa, v) !== html) throw new Error(`VIDEO-MATERI: uji mutasi gagal — pemasang tidak memulihkan blok di ${rel}`);
    const relTonton = `${vmKursus}/Video/${v.halaman}`;
    const tonton = fs.existsSync(path.join(root, relTonton)) ? fs.readFileSync(path.join(root, relTonton), "utf8") : null;
    if (tonton !== vmTonton(v, vmConfig(html))) throw new Error(`VIDEO-MATERI: ${relTonton} tidak ada atau berbeda dari keluaran scripts/video-materi.mjs; jalankan skrip itu`);
    if (/createAdminSession|verifyPin|firebase-auth|firebase-functions|pins\/|httpsCallable/.test(tonton)) throw new Error(`VIDEO-MATERI: ${relTonton} adalah halaman publik dan tidak boleh memuat jalur login/admin`);
    if (!tonton.includes(`src="${vmDasar}${v.berkas}"`) || !tonton.includes(jalurTayang)) throw new Error(`VIDEO-MATERI: ${relTonton} harus memutar ${vmDasar}${v.berkas} dan memakai penghitung tayang yang sama`);
  }
  for (const r of vmRepos) {
    if (vmIsiRepo[r] > vmBatas) throw new Error(`VIDEO-MATERI: video di ${r} berjumlah ${(vmIsiRepo[r] / 1e6).toFixed(1)} MB > ${vmBatas / 1e6} MB (situs GitHub Pages maksimal 1 GB); pindahkan sebagian ke repo video lain`);
  }
  // Pelacak + penyimpan server (VIDEO-MATERI:TONTON + VIDEO-MATERI:SIMPAN) dalam satu konteks dengan Firebase tiruan:
  // peta server dari getModulProgress digabung, detik baru dikirim sekali (bitset base64, bit rendah lebih dulu),
  // dibatasi → dijadwalkan ulang 60 detik, not-found menghentikan kiriman, tanpa sesi PIN tidak mengirim.
  async function ujiSimpanTontonan(blokVideo, kodeSimpan, v, rel) {
    const AWAL = '<script id="video-materi-tonton">';
    const t0 = blokVideo.indexOf(AWAL);
    const kodeTonton = blokVideo.slice(t0 + AWAL.length, blokVideo.indexOf("</script>", t0));
    const kode = kodeSimpan.replace(/^import \{[^}]*\} from "https:\/\/www\.gstatic\.com\/firebasejs\/[^"]+";\r?\n/gm, "");
    if (/^\s*import\b/m.test(kode)) throw new Error(`VIDEO-MATERI: penyimpan tontonan ${rel}: impor tak terduga`);
    const gagal = (pesan) => { throw new Error(`VIDEO-MATERI: penyimpan tontonan ${rel}: ${pesan}`); };
    const N = vmDetik(v), BYTE = Math.ceil(N / 8);
    // Titik uji ditulis untuk video ≥ 1500 detik; video lebih pendek (mis. versi premium ±16 menit) diskalakan.
    const d = (x) => (N >= 1500 ? x : Math.round((x * N) / 1500));
    const b64 = (a, b) => { const buf = Buffer.alloc(BYTE); for (let i = a; i <= b; i += 1) buf[i >> 3] |= 1 << (i & 7); return buf.toString("base64"); };
    const bitDari = (s) => { const buf = Buffer.from(s, "base64"); return (i) => (buf[i >> 3] >> (i & 7)) & 1; };
    const alir = async () => { for (let i = 0; i < 6; i += 1) await new Promise((r) => setImmediate(r)); };
    const dengarVideo = {}, dengarWin = {}, panggilan = [], jawaban = [], timer = [];
    const video = { currentTime: 0, paused: true, seeking: false, addEventListener: (j, fn) => { (dengarVideo[j] = dengarVideo[j] || []).push(fn); } };
    const simpanan = {};
    const win = {
      MODUL_ID: "uji-materi", _previewMode: false, _sessionPinHash: "d".repeat(64),
      getIdentityLocal: () => ({ nim: "41300000123", role: "student" }),
      localStorage: { getItem: (x) => (x in simpanan ? simpanan[x] : null), setItem: (x, y) => { simpanan[x] = String(y); } },
      document: { getElementById: (id) => (id === `vm-m${v.modul}` ? video : null), querySelector: () => null, addEventListener() {}, visibilityState: "visible" },
      addEventListener: (j, fn) => { (dengarWin[j] = dengarWin[j] || []).push(fn); },
      dispatchEvent: () => true, Event: function (j) { this.type = j; },
      atob: (x) => Buffer.from(x, "base64").toString("latin1"), btoa: (x) => Buffer.from(x, "latin1").toString("base64"),
      setTimeout: (fn, ms) => { timer.push({ fn, ms }); return timer.length; }, clearTimeout() {}, setInterval() {},
      getApp: () => ({}), getFunctions: () => ({}),
      httpsCallable: (fx, nama) => (data) => {
        panggilan.push({ nama, data: JSON.parse(JSON.stringify(data)) });
        const j = jawaban.shift() || { data: { peta: data.peta, detik: N } };
        return j.galat ? Promise.reject(Object.assign(new Error(j.galat), { code: j.galat })) : Promise.resolve(j);
      },
    };
    win.window = win;
    vm.runInNewContext(kodeTonton, win);
    vm.runInNewContext(kode, win);
    const picu = (j) => (dengarVideo[j] || []).forEach((fn) => fn());
    const putar = (dari, sampai) => {
      video.paused = false; video.currentTime = dari; picu("play");
      for (let t = dari; t <= sampai; t += 0.25) { video.currentTime = t; picu("timeupdate"); }
      video.paused = true; picu("pause");
    };
    const diterapkan = (progres) => (dengarWin["progres-modul:diterapkan"] || []).forEach((fn) => fn({ detail: { ok: true, progres } }));
    const syarat = () => win._pmSyarat[0]();
    // Peta server (perangkat lain) dipulihkan; tanpa detik baru tidak ada kiriman.
    diterapkan({ tontonMateri: { peta: b64(0, d(999)), detik: N } });
    await alir();
    if (!String(syarat()).includes(`· ${Math.floor((100 * (d(999) + 1)) / N)}%`) || panggilan.length) gagal(`peta server harus digabung tanpa kiriman ulang (syarat ${syarat()}, ${panggilan.length} panggilan)`);
    // Detik baru → satu kiriman berisi gabungan; jeda kedua tanpa detik baru tidak mengirim.
    putar(d(1000), d(1200)); await alir();
    if (panggilan.length !== 1 || panggilan[0].nama !== "saveModulTonton" || panggilan[0].data.modulId !== "uji-materi" || panggilan[0].data.nim !== "41300000123") gagal(`detik baru harus dikirim sekali ke saveModulTonton: ${JSON.stringify(panggilan.map((x) => x.nama))}`);
    const ada = bitDari(panggilan[0].data.peta);
    if (Buffer.from(panggilan[0].data.peta, "base64").length !== BYTE || !ada(0) || !ada(d(999)) || !ada(d(1200)) || ada(d(1300))) gagal("peta kiriman harus bitset base64 gabungan (bit rendah lebih dulu)");
    picu("pause"); await alir();
    if (panggilan.length !== 1) gagal("tanpa detik baru tidak boleh mengirim lagi");
    // Dibatasi server → dijadwalkan ulang 60 detik.
    jawaban.push({ data: { peta: b64(0, d(1250)), detik: N, dibatasi: true } });
    putar(d(1201), d(1300)); await alir();
    if (panggilan.length !== 2 || !timer.some((t) => t.ms === 60000)) gagal("kiriman yang dibatasi server harus dijadwalkan ulang 60 detik");
    // Tanpa sesi PIN: tidak mengirim.
    const pin = win._sessionPinHash; win._sessionPinHash = null;
    putar(d(1301), d(1350)); await alir();
    if (panggilan.length !== 2) gagal("tanpa sesi PIN tidak boleh mengirim");
    win._sessionPinHash = pin;
    // Backend tanpa callable (not-found): berhenti mengirim.
    jawaban.push({ galat: "functions/not-found" });
    putar(d(1351), d(1400)); await alir();
    putar(d(1401), d(1450)); await alir();
    if (panggilan.length !== 3) gagal(`not-found harus menghentikan kiriman (${panggilan.length} panggilan)`);
  }
  // Pelacak tontonan (VIDEO-MATERI:TONTON) dengan video/DOM/localStorage tiruan: hanya detik yang benar-benar
  // diputar dihitung, kotak Bagian 01 tertahan sampai AMBANG, tersimpan per NIM, dan tidak terbawa ke NIM lain.
  function ujiPelacakTontonan(blokVideo, v, rel) {
    const AWAL = '<script id="video-materi-tonton">';
    const t0 = blokVideo.indexOf(AWAL), t1 = t0 < 0 ? -1 : blokVideo.indexOf("</script>", t0);
    if (t0 < 0 || t1 < 0) throw new Error(`VIDEO-MATERI: ${rel} tidak memuat pelacak tontonan (script#video-materi-tonton)`);
    const kode = blokVideo.slice(t0 + AWAL.length, t1);
    const gagal = (pesan) => { throw new Error(`VIDEO-MATERI: pelacak tontonan ${rel}: ${pesan}`); };
    const N = vmDetik(v), simpanan = {};
    const jalankan = (identitas) => {
      const dengarVideo = {}, dengarWin = {}, info = { hidden: true, textContent: "", classList: { toggle() {} } };
      const video = { currentTime: 0, paused: true, seeking: false, addEventListener: (j, fn) => { (dengarVideo[j] = dengarVideo[j] || []).push(fn); } };
      const k = { syaratDipicu: 0, info, video, identitas };
      const win = {
        MODUL_ID: "uji-materi", _previewMode: false,
        getIdentityLocal: () => k.identitas,
        localStorage: { getItem: (x) => (x in simpanan ? simpanan[x] : null), setItem: (x, y) => { simpanan[x] = String(y); } },
        document: { getElementById: (id) => (id === `vm-m${v.modul}` ? video : id === `vm-progres-m${v.modul}` ? info : null), querySelector: () => null },
        addEventListener: (j, fn) => { (dengarWin[j] = dengarWin[j] || []).push(fn); },
        dispatchEvent: (e) => { if (e.type === "progres-modul:syarat") k.syaratDipicu += 1; return true; },
        Event: function (j) { this.type = j; },
      };
      win.window = win;
      vm.runInNewContext(kode, win);
      const picu = (j) => (dengarVideo[j] || []).forEach((fn) => fn());
      k.syarat = () => win._pmSyarat && win._pmSyarat[0] && win._pmSyarat[0]();
      k.putar = (dari, sampai) => {
        video.paused = false; video.currentTime = dari; picu("play");
        for (let t = dari; t <= sampai; t += 0.25) { video.currentTime = t; picu("timeupdate"); }
        video.paused = true; picu("pause");
      };
      k.lompat = (ke) => { video.seeking = true; picu("seeking"); video.currentTime = ke; video.seeking = false; picu("timeupdate"); };
      return k;
    };
    const mhs = { nim: "41300000123", role: "student" };
    const a = jalankan(mhs);
    if (!/tonton video materi/.test(String(a.syarat() || "")) || a.info.hidden) gagal("mahasiswa yang belum menonton harus tertahan dan melihat progres menonton");
    // Geser waktu ke dekat akhir tidak dihitung; detik yang dilewati tidak ikut.
    a.putar(0, 5); a.lompat(N - 20); a.putar(N - 20, N - 1);
    if (!a.syarat()) gagal("melompat ke akhir video tidak boleh membuka kotak Bagian 01");
    const batas = Math.ceil(vmAmbang * N);
    a.putar(0, batas - 40);
    if (!a.syarat()) gagal(`kurang dari ${Math.round(vmAmbang * 100)}% detik tertonton tidak boleh membuka kotak Bagian 01`);
    const picuSebelum = a.syaratDipicu;
    a.putar(batas - 40, N - 21);
    if (a.syarat() !== null || a.syaratDipicu <= picuSebelum || !/sudah ditonton/.test(a.info.textContent)) gagal(`${Math.round(vmAmbang * 100)}% detik tertonton harus membuka kotak Bagian 01 dan memicu 'progres-modul:syarat'`);
    if (jalankan(mhs).syarat() !== null) gagal("tontonan harus tersimpan per NIM dan pulih sesudah muat ulang");
    if (!jalankan({ nim: "41300000999", role: "student" }).syarat()) gagal("tontonan satu NIM tidak boleh terbawa ke NIM lain");
    if (!jalankan({ nama: "DOSEN", role: "dosen" }).info.hidden) gagal("baris progres menonton hanya untuk mahasiswa");
  }
}
if (kunciIdentitasModul !== 84) throw new Error(`Expected 84 module pages with a checked classic identity key, found ${kunciIdentitasModul}`);
ujiMutasiKunciIdentitas();
if (draftModulHalaman !== 84 || draftModulId.size !== 84) throw new Error(`Expected 84 module pages with a working per-module draft (unique MODUL_ID), found ${draftModulHalaman} pages / ${draftModulId.size} ids`);
for (const { relative, b } of draftModulRagam.values()) await ujiPerilakuDraftModul(b, relative);
if (contohMutasiDraftModul.length !== 3 || !contohMutasiDraftModul.some((c) => c.b.cad) || !contohMutasiDraftModul.some((c) => c.b.markLoadedGlobal)) throw new Error("draft-modul mutation samples must cover a code page, a CAD page, and the global _markLoaded page");
await ujiMutasiDraftModul(contohMutasiDraftModul);
// Kalimat "draft modul mati" dari cabang yang dibuat sebelum draft-modul (mis. komentar
// JAWABAN-PRIVAT:ANGKA-CAD, catatan temuan CAD di Pedoman) tidak boleh ikut tergabung.
for (const relative of ["Pedoman-Modul.md", "CLAUDE.md", "scripts/jawaban-privat.mjs"]) {
  periksaKlaimDraftUsang(fs.readFileSync(path.join(root, relative), "utf8"), relative);
}

for (const course of courseRoots) {
  for (const examName of ["UTS.html", "UAS.html"]) {
    const relative = `${course}/Exam/${examName}`;
    const exam = fs.readFileSync(path.join(root, relative), "utf8");
    for (const required of [
      "onDisconnect",
      "const PRESENCE_PATH = `presence/",
      "const HEARTBEAT_MS = 20000",
      "const ONLINE_THRESHOLD_MS = 45000",
      "onlinePresence = snap.val() || {}",
      "const onlineVisited = visited.filter",
      "onlineVisited.length+' online'",
      "Belum ada mahasiswa online.",
      "window.addEventListener('beforeunload', _cleanupPresence)",
      "<h3>👥 Mahasiswa Online</h3>",
    ]) {
      if (!exam.includes(required)) throw new Error(`${relative}: online-only exam panel missing ${required}`);
    }
    if (exam.includes("vpBadge').textContent=visited.length+' orang'")) {
      throw new Error(`${relative}: exam panel still counts historical visitors`);
    }

    for (const required of [
      "function formatPoints(pts)",
      "Math.round((value + Number.EPSILON) * 100) / 100",
      "window.formatPoints = formatPoints",
      "set('scoreDetail',   formatPoints(total) + ' / 100 poin')",
      "formatPoints(res.scoreDelta)",
      "formatPoints(exportPoints)",
      "formatPoints(d.pts)",
      "formatPoints(pts)",
    ]) {
      if (!exam.includes(required)) throw new Error(`${relative}: point display formatter missing ${required}`);
    }
    // UTS/UAS Pemodelan CAD tidak memakai soal benar-salah sama sekali (20 PG +
    // tugas unggah model), jadi mesin skor TF memang tidak ada di halamannya.
    // Syarat TF hanya ditagih pada ujian yang benar-benar punya bagian itu.
    const punyaTF = exam.includes("SCORE_CONFIG.TF_POINT");
    for (const required of [
      "const restoredDelta = (qId, fallback) =>",
      "data.scoreDeltas && data.scoreDeltas[qId]",
      ...(punyaTF ? ["tfScores[qId] = restoredDelta(qId, getQPoints(qId, SCORE_CONFIG.TF_POINT))"] : []),
      "mcScores[qId] = restoredDelta(qId, getQPoints(qId, SCORE_CONFIG.MC_POINT))",
      "const partialPts = restoredDelta(baseId, ",
      "compScores[baseId]   = partialPts",
      "const officialDeltas = _r.data.scoreDeltas",
      "_cachedFirebaseData.scoreDeltas = officialDeltas",
    ]) {
      if (!exam.includes(required)) throw new Error(`${relative}: official per-question score restoration missing ${required}`);
    }
    // Fallback partial credit terikat sejarah tiap course: 1 untuk tiga course
    // lama, 0,5 untuk Sistem Kendali Cerdas. Nilai lain = salah tampil.
    if (!/const partialPts = restoredDelta\(baseId, (?:0\.5|1)\);/.test(exam)) {
      throw new Error(`${relative}: fallback partial credit harus 0.5 atau 1`);
    }
    for (const forbidden of [
      /\+ res\.scoreDelta \+/,
      /\+ compScores\[qId\] \+/,
      /Poin \(server\): <strong>\$\{exportPoints\}/,
      /\$\{d\.pts\}<\/span>/,
      /Math\.round\(d\.pts\s*\*\s*100\)/,
      /Math\.round\(total\s*\*\s*100\)/,
    ]) {
      if (forbidden.test(exam)) throw new Error(`${relative}: raw point display remains: ${forbidden}`);
    }
  }
}

// Asisten Dosen untuk mahasiswa di UTS/UAS (scripts/buka-asisten-ujian.mjs,
// 26 September 2026). #visitorFab tetap satu-satunya tombol chat: bagi
// mahasiswa yang login ia membuka Asisten Dosen, sedangkan daftar mahasiswa
// online (nama, NIM, waktu akses, lencana "Terlambat") beserta jumlahnya tetap
// khusus dosen ("UTS/UAS PRIVACY"). RTDB visitors/presence dapat dibaca publik,
// jadi privasi ini murni tanggung jawab UI dan dijaga di sini. Chat Kelas tidak
// boleh ada di halaman ujian: RTDB chat/* menerima tulisan tanpa autentikasi,
// sehingga hanya ketiadaan UI-nya yang mencegah chat antarmahasiswa saat ujian.
// Blok AI (AI-CHAT-AGENT) dikecualikan dari pemeriksaan chat karena memuat
// logika varian modulnya sendiri; blok itu diperiksa di repo backend.
const RX_BLOK_AI = /<!-- AI-CHAT-AGENT:BEGIN[\s\S]*?<!-- AI-CHAT-AGENT:END[^>]*-->/;
let examAsisten = 0;
for (const course of courseRoots) {
  for (const examName of ["UTS.html", "UAS.html"]) {
    const relative = `${course}/Exam/${examName}`;
    const exam = fs.readFileSync(path.join(root, relative), "utf8");
    for (const required of [
      "<!-- ASISTEN-UJIAN-MAHASISWA:CSS BEGIN",
      "// ═══ ASISTEN-UJIAN-MAHASISWA:JS BEGIN",
      "  // ASISTEN-UJIAN-MAHASISWA:PERAN BEGIN",
      "    // ASISTEN-UJIAN-MAHASISWA:RENDER BEGIN",
      "function _terapkanAsistenUjian(isStudent)",
      "function _kosongkanRosterUjian()",
      "document.body.classList.toggle('ujian-mahasiswa', mhs)",
      "fab.setAttribute('aria-label', 'Asisten Dosen')",
      "if (agen && typeof agen.terapkanPeran === 'function') agen.terapkanPeran();",
      "if (list && list.innerHTML) list.innerHTML = '';",
      "for (const id of ['vpBadge', 'fabCount'])",
      "  _terapkanAsistenUjian(isStudent);\n  const visitorFab = document.getElementById('visitorFab');\n  if (visitorFab) {\n    if (isStudent) {\n      visitorFab.style.display = 'flex';\n      visitorFab.style.visibility = 'visible';\n",
    ]) {
      if (!exam.includes(required)) throw new Error(`${relative}: student Asisten launcher missing ${required.split("\n")[0]}`);
    }
    // Formulir login tidak menyimpan PIN setelah login berhasil, dan NIM ikut
    // dibuang saat logout paksa tanpa jadwal (komputer lab dipakai bergantian).
    for (const required of [
      "function _bersihkanFormLoginUjian(adaIdentitas)",
      "for (const id of ['vPin', 'pinSetupInput1', 'pinSetupInput2', 'pinInputField'])",
      "tombol.getAttribute('aria-busy') === 'true' && typeof window.selesaiMuat === 'function') window.selesaiMuat(tombol);",
      "const nim = document.getElementById('vNim');\n    if (nim && nim.value) nim.value = '';",
      "  _bersihkanFormLoginUjian(isStudent || isDosen);\n  _terapkanAsistenUjian(isStudent);\n",
    ]) {
      if (!exam.includes(required)) throw new Error(`${relative}: login form hygiene missing ${required.split("\n")[0]}`);
    }
    for (const required of [
      "body.ujian-mahasiswa #visitorPanel .vp-mode-tabs,",
      "body.ujian-mahasiswa #vpModeKelas,",
      "body.ujian-mahasiswa #vpList,",
      "body.ujian-mahasiswa #vpBadge,",
      "body.ujian-mahasiswa #fabCount{display:none !important}",
      "body.ujian-mahasiswa #backToTop{right:144px}",
      // Panel tertutup keluar dari urutan Tab (chip tak terlihat tidak bisa dikirim).
      "body.ujian-mahasiswa #visitorPanel:not(.open){visibility:hidden;transition:transform .3s cubic-bezier(.16,1,.3,1),opacity .25s,visibility 0s linear .3s}",
      // Ponsel: halaman tidak lebih lebar dari layar, tombol tetap di kanan tetap terlihat.
      "@media(max-width:600px){.comp-header{flex-wrap:wrap}.comp-pts{flex-shrink:1}}",
    ]) {
      if (!exam.includes(required)) throw new Error(`${relative}: student roster-hiding CSS missing ${required}`);
    }
    if (exam.indexOf("<!-- ASISTEN-UJIAN-MAHASISWA:CSS BEGIN") > exam.indexOf("</head>")) {
      throw new Error(`${relative}: student roster-hiding CSS must sit in the document <head>`);
    }
    if (exam.includes("visitorFab.style.display = 'none';\n      visitorFab.style.visibility = 'hidden';")) {
      throw new Error(`${relative}: _applyRoleVisibility still hides the only chat button from students`);
    }

    // renderVisitors: cabang mahasiswa hanya membuang sisa roster lalu return;
    // #fabCount/#vpBadge/#vpList hanya diisi jalur dosen sesudah return itu.
    const rvMulai = exam.indexOf("function renderVisitors(visitors){");
    const cabang = rvMulai < 0 ? -1 : exam.indexOf("\n  if (_isStudent) {\n", rvMulai);
    const PENUTUP_CABANG = "    // Skip rest of dosen-only rendering\n    return;\n  }\n";
    const cabangAkhir = cabang < 0 ? -1 : exam.indexOf(PENUTUP_CABANG, cabang);
    const rvAkhir = cabangAkhir < 0 ? -1 : exam.indexOf("\n}\n", cabangAkhir);
    if (rvMulai < 0 || cabang < 0 || cabangAkhir < 0 || rvAkhir < 0) {
      throw new Error(`${relative}: renderVisitors student branch with early return not found`);
    }
    const cabangMhs = exam.slice(cabang, cabangAkhir);
    if (!cabangMhs.includes("    _kosongkanRosterUjian();\n")) {
      throw new Error(`${relative}: renderVisitors student branch does not clear the guest-phase roster`);
    }
    if (/getElementById\(['"](?:visitorFab|fabCount|vpBadge|vpList)['"]\)|onlineVisited/.test(cabangMhs)) {
      throw new Error(`${relative}: renderVisitors student branch touches the online roster or the chat button`);
    }
    for (const isiDosen of [
      "  document.getElementById('fabCount').textContent=onlineVisited.length;\n",
      "  document.getElementById('vpBadge').textContent=onlineVisited.length+' online';\n",
      "const listEl=document.getElementById('vpList')",
    ]) {
      const i = exam.indexOf(isiDosen, cabangAkhir);
      if (i < 0 || i > rvAkhir || exam.indexOf(isiDosen) < cabangAkhir) {
        throw new Error(`${relative}: ${isiDosen.trim()} must stay on the lecturer path after the student return`);
      }
    }
    const blokAi = exam.match(RX_BLOK_AI);
    const aiMulai = blokAi ? blokAi.index : -1;
    const aiAkhir = blokAi ? aiMulai + blokAi[0].length : -1;
    // Blok AI harus sudah membawa mode mahasiswa-ujian dari backend
    // (frontend-integration/modul-ai-chat.js, cabang feat/asisten-ujian-mahasiswa
    // dan sesudahnya). CSS di atas menyembunyikan tab Online bagi mahasiswa;
    // blok yang lebih tua tetap di mode 'kelas', sehingga panel mahasiswa buntu
    // tanpa Asisten padahal pemeriksaan lain hijau. Terjadi bila apply-ai-chat.js
    // dijalankan dari checkout backend yang lebih tua.
    for (const required of [
      "function terapkanPeran()",
      'var EXAM_STUDENT_CLASS = "vp-ujian-mhs";',
      "injectStyle(state.doc, EXAM_STYLE_ID, EXAM_CSS);",
      "function forgetExamStudentHistory(keepKey)",
    ]) {
      if (!blokAi || !blokAi[0].includes(required)) {
        throw new Error(`${relative}: AI block predates student exam mode (missing ${required}); re-apply apply-ai-chat.js from an up-to-date backend checkout`);
      }
    }
    const jsMulai = exam.indexOf("// ═══ ASISTEN-UJIAN-MAHASISWA:JS BEGIN");
    const jsAkhir = exam.indexOf("// ═══ ASISTEN-UJIAN-MAHASISWA:JS END");
    if (jsAkhir < jsMulai) throw new Error(`${relative}: ASISTEN-UJIAN-MAHASISWA:JS block is not closed`);
    if (/onlineVisited|onlinePresence|\bvisited\b|visitMap/.test(exam.slice(jsMulai, jsAkhir))) {
      throw new Error(`${relative}: student Asisten helper must only clear the roster, never fill it`);
    }
    for (const m of exam.matchAll(/getElementById\(['"](fabCount|vpBadge|vpList)['"]\)/g)) {
      const di = m.index;
      const sah = (di > aiMulai && di < aiAkhir) || (di > jsMulai && di < jsAkhir) || (di > cabangAkhir && di < rvAkhir);
      if (!sah) throw new Error(`${relative}: #${m[1]} is written outside the lecturer path of renderVisitors`);
    }

    const tanpaBlokAi = exam.replace(RX_BLOK_AI, "");
    for (const forbidden of ["vp-chat", "vpChatList", "vpChatInput", "sendChat"]) {
      if (tanpaBlokAi.includes(forbidden)) throw new Error(`${relative}: exam page must not carry class chat (${forbidden})`);
    }
    examAsisten += 1;
  }
}
if (examAsisten !== 12) throw new Error(`Expected 12 UTS/UAS pages with the student Asisten launcher, found ${examAsisten}`);

// Data kelas UTS/UAS hanya untuk dosen terverifikasi (scripts/privasi-hasil-ujian.mjs,
// 26 September 2026). Tabel tab Hasil (nama, NIM, status Terlambat/Bolos/Tepat
// Waktu, poin, kunjungan, waktu akses), papan Top Skor/Top Akses, statistik
// kelas, dan daftar online dulu dirender untuk SIAPA PUN yang bukan mahasiswa —
// termasuk tamu di layar login dan Mode Preview, sehingga mahasiswa yang sedang
// ujian cukup membuka tab kedua dalam Mode Preview untuk melihat status dan
// nilai seluruh kelas. Pemeriksaan di bawah menagih gerbangnya secara teks DAN
// menjalankan renderVisitors/updateLeaderboard halaman itu sendiri di sandbox
// (DOM tiruan) untuk tamu, Preview, mahasiswa, dan dosen.
const PENUTUP_CABANG_MHS = "    // Skip rest of dosen-only rendering\n    return;\n  }\n";
const DATA_UJI = {
  peers: [
    { nim: "41399000011", nama: "BUDI PEERLATE", points: 5, visitCount: 3 },
    { nim: "41399000012", nama: "CITRA PEERONLINE", points: 0, visitCount: 1 },
    { nim: "41399000013", nama: "DODI PEERTOP", points: 10, visitCount: 2 },
  ],
  student: { nim: "41300000001", nama: "TES MAHASISWA SATU" },
};
const RX_DATA_TEMAN = /peerlate|peeronline|peertop|4139900001\d|roster only|41300000099/i;
// Ajakan placeholder mengikuti konteks: tamu bisa langsung masuk sebagai
// mahasiswa, sedangkan Mode Preview tidak punya formulir login (jalan keluarnya
// tombol "Keluar Preview" di banner). Kalimat pertama placeholder sama untuk
// keduanya; di sumber halaman ajakan ditulis sebagai literal terpisah.
const PLACEHOLDER_AWAL = "Data kelas hanya tersedia untuk dosen. ";
const AJAKAN_TAMU = "Masuk sebagai mahasiswa untuk melihat nilai Anda sendiri.";
const AJAKAN_PREVIEW = "Keluar dari Mode Preview (tombol <strong>Keluar Preview</strong> di banner atas), lalu masuk sebagai mahasiswa untuk melihat nilai Anda sendiri.";
function ambilFungsi(exam, awal, relative) {
  const i = exam.indexOf(awal);
  const j = i < 0 ? -1 : exam.indexOf("\n}\n", i);
  if (i < 0 || j < 0) throw new Error(`${relative}: ${awal} not found`);
  return exam.slice(i, j + 3);
}
/**
 * Flag render halaman ujian (Pedoman §7.9). Baris komentar `//` diabaikan.
 *  1. render…Questions() yang langsung diikuti pemasangan flag render (spasi
 *     dan pindah baris bebas, juga `?.()`, dengan atau tanpa `window.`, UTS/UAS
 *     campuran) hanya boleh di dalam _ensure…QuestionsLoaded — bentuk persis
 *     bug UTS Math4/Opto.
 *  2. Flag render hanya boleh diberi nilai selain `false` di dalam
 *     render…Questions (sesudah render sukses) atau _ensure…QuestionsLoaded
 *     (sesudah bank soal diisi dari respons server), dan minimal sekali di
 *     sana. Aturan ini menangkap bentuk lain bug yang sama: flag sesudah
 *     try/catch, komentar di antara render dan flag, `?.()`.
 *  3. _ensure…QuestionsLoaded memanggil render…Questions(). Bentuk pemasangan
 *     flag di loader sengaja tidak dikunci (boleh bersyarat).
 * scripts/muat-soal-uts.mjs memakai aturan yang sama (periksaFlagRender) untuk
 * memeriksa hasilnya; ubah keduanya bersama.
 */
function periksaFlagRender(exam, jenis, relative) {
  const rentang = (awal) => {
    const i = exam.indexOf(awal);
    const j = i < 0 ? -1 : exam.indexOf("\n}\n", i);
    if (i < 0 || j < 0) throw new Error(`${relative}: ${awal} not found`);
    if (exam.indexOf(awal, i + 1) >= 0) throw new Error(`${relative}: ${awal} appears more than once`);
    return [i, j + 3];
  };
  const pemuat = rentang(`async function _ensure${jenis}QuestionsLoaded() {`);
  const perender = rentang(`function render${jenis}Questions() {`);
  const di = ([a, b], i) => i >= a && i < b;
  const baris = (i) => exam.slice(0, i).split("\n").length;
  const sebarisSesudah = (i) => exam.slice(i, exam.indexOf("\n", i) < 0 ? undefined : exam.indexOf("\n", i)).trim();
  // Di baris komentar: teks sebelum kecocokan pada barisnya memuat `//` (bukan `://` URL).
  const komentar = (i) => /(?:^|[^:])\/\//.test(exam.slice(exam.lastIndexOf("\n", i - 1) + 1, i));
  const kode = (rx) => [...exam.matchAll(rx)].filter((m) => !komentar(m.index));

  for (const m of kode(/(?<![\w$])render(U[TA]S)Questions\s*(?:\?\.\s*)?\(\s*\)\s*;?\s*(?:window\.)?_u[ta]sRenderedFlag\s*=\s*true\b/g)) {
    if (di(pemuat, m.index)) continue;
    throw new Error(`${relative}:${baris(m.index)}: rendered flag set right after render${m[1]}Questions() outside _ensure${jenis}QuestionsLoaded ("${m[0].replace(/\s+/g, " ")}"); the renderer returns early while the questions are not loaded yet, and the flag then stops _ensure${jenis}QuestionsLoaded (auto-login, saveIdentity, _setSessionPinHash) from ever calling getExamQuestions — set the flag inside the renderer after a successful render and call the loader instead (node scripts/muat-soal-uts.mjs)`);
  }
  let dipasang = 0;
  for (const m of kode(/(?<![\w$])_u[ta]sRenderedFlag\s*=(?!=)(?!\s*false\b)/g)) {
    if (di(pemuat, m.index) || di(perender, m.index)) {
      dipasang += 1;
      continue;
    }
    throw new Error(`${relative}:${baris(m.index)}: rendered flag assigned outside render${jenis}Questions/_ensure${jenis}QuestionsLoaded ("${sebarisSesudah(m.index)}"); set it only in the renderer after a successful render or in the loader after getExamQuestions answered, otherwise it can be true before any question exists and the loader never fetches them (Pedoman §7.9)`);
  }
  if (dipasang === 0) {
    throw new Error(`${relative}: rendered flag (_utsRenderedFlag/_uasRenderedFlag) is never set in render${jenis}Questions or _ensure${jenis}QuestionsLoaded`);
  }
  if (!kode(/(?<![\w$])render(U[TA]S)Questions\s*(?:\?\.\s*)?\(\s*\)/g).some((m) => m[1] === jenis && di(pemuat, m.index))) {
    throw new Error(`${relative}: _ensure${jenis}QuestionsLoaded must call render${jenis}Questions() after loading the questions`);
  }
}
/**
 * Halaman modul: kunci identitas yang dibaca skrip KLASIK = LOCAL_IDENTITY
 * halaman (§6.7; scripts/samakan-kunci-identitas.mjs). LOCAL_IDENTITY dan
 * MODULE_ID adalah const skrip module, jadi tidak terlihat dari skrip klasik
 * (`typeof LOCAL_IDENTITY` di sana selalu 'undefined') dan skrip klasik
 * menulis kuncinya sebagai literal: getIdentityLocal() — dipakai blok
 * PROGRES-MODUL, Export Tugas, forum HTML, dan kunci draft — dan `const LK`
 * lapisan friksi. (Sejak scripts/draft-modul.mjs, _draftKey() tidak memuat
 * literal lagi: kunci draft = 'draft_modul_' + window.MODUL_ID + NIM dari
 * getIdentityLocal(), diperiksa periksaDraftModul; di sini tinggal aturan satu
 * deklarasi yang tidak ditimpa.)
 * Optimalisasi Modul 12–14 membaca kunci modul SEBELUMNYA sejak MODULE_ID
 * digeser ke pertemuan n+1 (#285, 30 Mei 2026): progres, gerbang, forum
 * server, dan friksi mati bagi mahasiswa yang tidak login di modul
 * sebelumnya pada peramban yang sama. LK Matematika 4 ditulis
 * '${COURSE_ID}_identity_modul-N' dalam kutip tunggal (tidak diinterpolasi),
 * sehingga friksinya tidak pernah aktif. Sama seperti pemeriksaan LK ujian
 * (§8), tetapi untuk ke-84 modul, dan juga menagih aturan nomor MODULE_ID
 * (Modul 1–7 → pertemuan-N, Modul 8–14 → pertemuan-(N+1) karena pertemuan 8
 * = UTS; Matematika 4 → modul-N).
 */
function periksaKunciIdentitasModul(modul, relative, course, modulNo) {
  const saran = "; run node scripts/samakan-kunci-identitas.mjs";
  const slug = {
    "Engineering-Mathematics": "math4",
    "Getaran-Mekanik": "getaran_mekanik",
    "Optimalisasi-dan-Automasi": "optoauto",
    "Sistem-Kendali-Cerdas": "sistem_kendali_cerdas",
    "Teknik-Tenaga-Listrik": "teknik_tenaga_listrik",
    "Pemodelan-Computer-Aided-Design": "pemodelan_cad",
  }[course];
  if (!slug) throw new Error(`${relative}: unknown course for the identity-key check`);
  const blok = [...modul.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/gi)]
    .filter((m) => !/\bsrc\s*=/.test(m[1]))
    .map((m) => ({ awal: m.index + m[0].indexOf(">") + 1, isi: m[2], module: /type\s*=\s*["']module["']/i.test(m[1]) }));
  const diModule = (i) => blok.some((b) => b.module && i >= b.awal && i < b.awal + b.isi.length);
  const satu = (rx, apa) => {
    const m = [...modul.matchAll(rx)];
    if (m.length !== 1) throw new Error(`${relative}: ${apa} found ${m.length}x, expected once`);
    if (!diModule(m[0].index)) throw new Error(`${relative}: ${apa} must be declared in the page's <script type="module">`);
    return m[0][1];
  };
  const mid = satu(/\nconst MODULE_ID = '([^'\n]+)';/g, "const MODULE_ID");
  const harapMid = slug === "math4" ? `modul-${modulNo}` : `pertemuan-${modulNo <= 7 ? modulNo : modulNo + 1}`;
  if (mid !== harapMid) {
    throw new Error(`${relative}: MODULE_ID '${mid}', expected '${harapMid}' (Modul 1–7 → pertemuan-N, Modul 8–14 → pertemuan-(N+1) because meeting 8 is the UTS; Math4 uses modul-N)`);
  }
  let K = satu(/\nconst LOCAL_IDENTITY = `([^`\n]+)`;/g, "const LOCAL_IDENTITY").split("${MODULE_ID}").join(mid);
  if (K.includes("${COURSE_ID}")) K = K.split("${COURSE_ID}").join(satu(/\nconst COURSE_ID = '([^'\n]+)';/g, "const COURSE_ID"));
  if (K !== `${slug}_identity_${mid}`) throw new Error(`${relative}: LOCAL_IDENTITY resolves to '${K}', expected '${slug}_identity_${mid}'`);
  // Kunci identitas UTUH (bukan awalan '<slug>_identity_' + variabel) yang
  // tertulis di SEMUA skrip inline halaman, di luar baris komentar — harus K:
  //   - literal kutip tunggal/ganda/backtick; '${COURSE_ID}_identity_…' dalam
  //     kutip tunggal tidak diinterpolasi, jadi tertangkap apa adanya;
  //   - gabungan dua literal ('<slug>_identity_' + 'pertemuan-12');
  //   - templat backtick ber-${…}: di skrip module ${MODULE_ID}/${COURSE_ID}
  //     diganti nilainya (sisa ${…} = kunci dinamis, dilewati seperti
  //     '<slug>_identity_' + mid); di skrip KLASIK ditolak, karena const skrip
  //     module tidak terlihat di sana (ReferenceError atau kunci salah).
  let courseId = null;
  const nilaiCourseId = () => (courseId ??= satu(/\nconst COURSE_ID = '([^'\n]+)';/g, "const COURSE_ID"));
  const bukanKomentar = (js) => js.split("\n").filter((b) => { const t = b.trim(); return !(t.startsWith("//") || t.startsWith("*") || t.startsWith("/*")); });
  const literal = (js, module = false) => {
    const out = [];
    for (const baris of bukanKomentar(js)) {
      for (const m of baris.matchAll(/(['"`])([A-Za-z0-9_.-]*_identity_)\1\s*\+\s*(['"`])([A-Za-z0-9_.-]+)\3/g)) out.push(m[2] + m[4]);
      for (const m of baris.matchAll(/(['"`])([A-Za-z0-9_${}.-]*_identity_[A-Za-z0-9_${}.-]+)\1/g)) {
        let x = m[2];
        if (m[1] === "`" && x.includes("${")) {
          if (!module) continue;   // templat di skrip klasik ditolak di bawah
          x = x.split("${MODULE_ID}").join(mid);
          if (x.includes("${COURSE_ID}")) x = x.split("${COURSE_ID}").join(nilaiCourseId());
          if (x.includes("${")) continue;   // kunci dinamis
        }
        out.push(x);
      }
      if (!module) {
        for (const m of baris.matchAll(/`[^`\n]*_identity_[^`\n]*`/g)) {
          if (m[0].includes("${")) throw new Error(`${relative}: classic script builds an identity key from a template (${m[0]}); module consts are not visible there, write the literal '${K}'${saran}`);
        }
      }
    }
    return out;
  };
  for (const b of blok) {
    for (const x of literal(b.isi, b.module)) {
      if (x !== K) throw new Error(`${relative}: ${b.module ? "module" : "classic"} script reads identity key '${x}', expected '${K}' (this page's LOCAL_IDENTITY)${saran}`);
    }
  }
  // getIdentityLocal/_draftKey: satu deklarasi saja dan tidak ditimpa. Deklarasi
  // fungsi yang lebih akhir, atau `window.getIdentityLocal = …`, menggantikan
  // fungsi yang diperiksa di bawah tanpa terlihat oleh pemeriksaan literal.
  // Satu-satunya penugasan yang sah: `window._draftKey = _draftKey;`.
  for (const nama of ["getIdentityLocal", "_draftKey"]) {
    let def = 0;
    for (const b of blok) {
      for (const baris of bukanKomentar(b.isi)) {
        def += (baris.match(new RegExp(`\\bfunction\\s+${nama}\\b`, "g")) || []).length;
        if (new RegExp(`\\b${nama}\\s*=(?!=)`).test(baris) && !(nama === "_draftKey" && /^\s*window\._draftKey\s*=\s*_draftKey;\s*$/.test(baris))) {
          throw new Error(`${relative}: ${nama} is reassigned (${baris.trim().slice(0, 120)}); pages read the identity key only through the single classic ${nama}()${saran}`);
        }
      }
    }
    if (def !== 1) throw new Error(`${relative}: ${nama} declared ${def}x in inline scripts, expected once${saran}`);
  }
  const klasik = (i) => blok.some((b) => !b.module && i >= b.awal && i < b.awal + b.isi.length);
  const fungsiKlasik = (nama) => {
    const kepala = `\nfunction ${nama}() {`;
    const n = modul.split(kepala).length - 1;
    if (n !== 1) throw new Error(`${relative}: ${kepala.trim()} found ${n}x, expected once${saran}`);
    const i = modul.indexOf(kepala) + 1;
    if (!klasik(i)) throw new Error(`${relative}: ${nama}() must stay in a classic script (PROGRES-MODUL calls it as a global)`);
    const j = modul.indexOf("\n}\n", i);
    return modul.slice(i, j + 3);
  };
  // getIdentityLocal: sumber identitas PROGRES-MODUL, Export Tugas, forum HTML.
  {
    const f = fungsiKlasik("getIdentityLocal");
    const lit = literal(f);
    if (!f.includes("localStorage.getItem(") || !lit.length || lit.some((x) => x !== K)) {
      throw new Error(`${relative}: getIdentityLocal() must read localStorage '${K}' (this page's LOCAL_IDENTITY)${saran}`);
    }
  }
  // LK lapisan friksi (bentuk yang sama dengan pemeriksaan LK ujian §8).
  {
    const lk = [...modul.matchAll(/\n {2}const LK = '([^'\n]*)';\n/g)];
    if (lk.length !== 1) throw new Error(`${relative}: friction identity key (LK) found ${lk.length}x, expected once`);
    if (!klasik(lk[0].index)) throw new Error(`${relative}: friction identity key (LK) must be in the classic friction script`);
    if (lk[0][1] !== K) throw new Error(`${relative}: friction layer reads identity key '${lk[0][1]}', expected '${K}' (this page's LOCAL_IDENTITY)${saran}`);
  }
}
/**
 * Uji mutasi pemeriksaan di atas: salinan halaman yang dirusak dengan cara
 * yang pernah terjadi (literal Opto Modul 12 sebelum #285 diikutkan, LK
 * Matematika 4 tanpa interpolasi, MODULE_ID tanpa geseran n+1, literal lama
 * Getaran Modul 12) harus ditolak, sedangkan halaman aslinya lolos. (Kasus
 * kunci draft — cadangan 'pertemuan-5', gabungan literal, templat backtick —
 * pindah ke ujiMutasiDraftModul sejak _draftKey tanpa literal.) Kasus berpola
 * (elemen kelima) juga menagih ALASAN penolakannya, supaya kasus itu terbukti
 * ditangkap pemeriksaan yang dimaksud, bukan kebetulan oleh pemeriksaan lain:
 * kunci dalam templat backtick, gabungan literal, templat ber-${…} di skrip
 * klasik, dan penimpaan getIdentityLocal/_draftKey (temuan tinjauan 29
 * September 2026).
 */
function ujiMutasiKunciIdentitas() {
  const LK_OPTO12 = "  // KUNCI-IDENTITAS:LK END v1\n";
  const sisip = (s) => LK_OPTO12 + s;
  const kasus = [
    ["Optimalisasi-dan-Automasi", 12, LK_OPTO12, sisip("  const _idLain = localStorage.getItem(`optoauto_identity_pertemuan-12`);\n"), /classic script reads identity key 'optoauto_identity_pertemuan-12'/],
    ["Optimalisasi-dan-Automasi", 12, LK_OPTO12, sisip("  const _idGabung = localStorage.getItem('optoauto_identity_' + 'pertemuan-12');\n"), /classic script reads identity key 'optoauto_identity_pertemuan-12'/],
    ["Optimalisasi-dan-Automasi", 12, LK_OPTO12, sisip("  const _idTpl = localStorage.getItem(`optoauto_identity_${MODULE_ID}`);\n"), /classic script builds an identity key from a template/],
    ["Optimalisasi-dan-Automasi", 12, LK_OPTO12, sisip("  window.getIdentityLocal = function () { try { return JSON.parse(localStorage.getItem(`optoauto_identity_pertemuan-13`)); } catch (e) { return null; } };\n"), /getIdentityLocal is reassigned/],
    ["Optimalisasi-dan-Automasi", 12, LK_OPTO12, sisip("  function getIdentityLocal() { return null; }\n"), /getIdentityLocal declared 2x/],
    ["Engineering-Mathematics", 1, "\nwindow._draftKey  = _draftKey;\n", "\nwindow._draftKey  = function () { return null; };\n", /_draftKey is reassigned/],
    ["Optimalisasi-dan-Automasi", 12, "localStorage.getItem('optoauto_identity_pertemuan-13')", "localStorage.getItem('optoauto_identity_pertemuan-12')"],
    ["Optimalisasi-dan-Automasi", 12, "\n  const LK = 'optoauto_identity_pertemuan-13';\n", "\n  const LK = 'optoauto_identity_pertemuan-12';\n"],
    ["Optimalisasi-dan-Automasi", 12, "\nconst MODULE_ID = 'pertemuan-13';", "\nconst MODULE_ID = 'pertemuan-12';"],
    ["Engineering-Mathematics", 1, "\n  const LK = 'math4_identity_modul-1';\n", "\n  const LK = '${COURSE_ID}_identity_modul-1';\n"],
    ["Getaran-Mekanik", 12, "localStorage.getItem('getaran_mekanik_identity_pertemuan-13')", "localStorage.getItem('getaran_mekanik_identity_pertemuan-12')"],
    ["Getaran-Mekanik", 12, "\n  const LK = 'getaran_mekanik_identity_pertemuan-13';\n", "\n  const LK = 'getaran_mekanik_identity_pertemuan-12';\n"],
    ["Pemodelan-Computer-Aided-Design", 1, "localStorage.getItem('pemodelan_cad_identity_pertemuan-1')", "localStorage.getItem('pemodelan_cad_identity_pertemuan-2')"],
  ];
  for (const [course, n, asli, rusak, alasan] of kasus) {
    const relative = `${course}/Modul/Modul-${n}.html`;
    const modul = fs.readFileSync(path.join(root, relative), "utf8");
    if (modul.split(asli).length !== 2) throw new Error(`${relative}: identity-key mutation test anchor not found exactly once: ${asli.trim()}`);
    let galat = null;
    try { periksaKunciIdentitasModul(modul.replace(asli, () => rusak), relative, course, n); } catch (e) { galat = e; }
    if (!galat) throw new Error(`${relative}: identity-key check accepted a mutated page (${rusak.trim()})`);
    if (alasan && !alasan.test(galat.message)) throw new Error(`${relative}: identity-key mutation (${rusak.trim()}) rejected for another reason: ${galat.message}`);
  }
}
function ambilBlok(exam, awal, akhir, relative) {
  const i = exam.indexOf(awal);
  const j = i < 0 ? -1 : exam.indexOf(akhir, i);
  if (i < 0 || j < 0) throw new Error(`${relative}: block ${awal} not found`);
  return exam.slice(i, exam.indexOf("\n", j) + 1);
}
/**
 * Halaman modul: pilihan quick check Forum (scripts/simpan-pilihan-poll.mjs,
 * 29 September 2026; v2 sesudah tinjauan hari yang sama). Tiap halaman wajib
 * memuat tepat satu blok PILIHAN-POLL-FORUM tepat sesudah
 * `<!-- PROGRES-MODUL: akhir -->`, dan PROGRES-MODUL wajib mengirim event
 * 'progres-modul:diterapkan' (ok:true sebagai pernyataan terakhir
 * terapkanProgres — sesudah forumSiap(p) PENJAGA-FORUM dan checkForumReady —,
 * ok:false langsung sesudah forumGagal(e, d) saat getModulProgress gagal;
 * urutannya juga diuji di sandbox runtime periksaPenjagaForum). saveModulForum (versi lama maupun sekarang) menulis
 * tiga teks forum kosong bila dipanggil tanpa `jawaban`, dan fungsi backend
 * diperbarui satu per satu saat deploy atau bisa di-rollback, jadi: pilihan
 * poll HANYA lewat callable terpisah saveModulPoll (backend tanpa callable itu
 * menjawab NOT_FOUND tanpa menulis); `pilihanPoll` dan `saveModulPoll` hanya
 * ada di blok itu, tepat satu panggilan di kirim() tanpa `jawaban`;
 * saveModulForum hanya dari simpanForum PROGRES-MODUL dengan `d.jawaban = j`
 * dan tidak disebut sama sekali di luar PROGRES-MODUL (termasuk blok ini);
 * penanda `bisaPoll` ditetapkan ulang dari setiap respons getModulProgress.
 * Perilakunya diuji lagi di sandbox (simulasiPilihanPoll). RX_BLOK_POLL dan
 * blokPollUnik dideklarasikan sebelum perulangan halaman modul.
 */
function periksaPilihanPoll(modul, relative) {
  const saran = "; jalankan node scripts/tambah-progres-modul.mjs lalu node scripts/simpan-pilihan-poll.mjs";
  const hitungDi = (s, sub) => s.split(sub).length - 1;
  const blok = modul.match(RX_BLOK_POLL) || [];
  if (blok.length !== 1) throw new Error(`${relative}: expected exactly one PILIHAN-POLL-FORUM block, found ${blok.length}${saran}`);
  if (hitungDi(modul, "PILIHAN-POLL-FORUM:BEGIN") !== 1 || hitungDi(modul, "PILIHAN-POLL-FORUM:END") !== 1) {
    throw new Error(`${relative}: stray PILIHAN-POLL-FORUM marker${saran}`);
  }
  if (!/<!-- PROGRES-MODUL: akhir -->\r?\n<!-- PILIHAN-POLL-FORUM:BEGIN v2 /.test(modul)) {
    throw new Error(`${relative}: PILIHAN-POLL-FORUM v2 must directly follow <!-- PROGRES-MODUL: akhir -->${saran}`);
  }
  const pmAwal = modul.indexOf("<!-- PROGRES-MODUL: awal -->"), pmAkhir = modul.indexOf("<!-- PROGRES-MODUL: akhir -->");
  const pm = modul.slice(pmAwal, pmAkhir);
  if (hitungDi(pm, "new CustomEvent('progres-modul:diterapkan'") !== 1 || hitungDi(pm, "kabarkan({ ok: true, progres: p });") !== 1 || hitungDi(pm, "kabarkan({ ok: false });") !== 1) {
    throw new Error(`${relative}: PROGRES-MODUL must dispatch 'progres-modul:diterapkan' (ok:true after terapkanProgres, ok:false when getModulProgress fails)${saran}`);
  }
  // Titik kait bersama PENJAGA-FORUM (#968): ok:true pernyataan terakhir terapkanProgres —
  // sesudah forumSiap(p) (pernyataan pertama, ditagih periksaPenjagaForum), textarea terisi,
  // dan checkForumReady — sehingga tab Forum sudah terbuka saat pilihan dipulihkan; ok:false
  // langsung sesudah forumGagal(e, d) di catch getModulProgress.
  if (!pm.includes("\n    if (typeof window.checkForumReady === 'function') try { window.checkForumReady(); } catch (e) {}\n    kabarkan({ ok: true, progres: p });\n  }\n  function muatProgres() {")
    || !pm.includes("\n      forumGagal(e, d);\n      kabarkan({ ok: false });\n    });\n")) {
    throw new Error(`${relative}: PROGRES-MODUL must dispatch ok:true as the last statement of terapkanProgres (after forumSiap and checkForumReady) and ok:false right after forumGagal(e, d)${saran}`);
  }
  const isi = blok[0];
  const luar = modul.replace(isi, "");
  for (const nama of ["pilihanPoll", "saveModulPoll"]) {
    if (luar.includes(nama)) throw new Error(`${relative}: ${nama} outside the PILIHAN-POLL-FORUM block`);
  }
  const diLuarPm = modul.slice(0, pmAwal) + modul.slice(pmAkhir);
  if (diLuarPm.includes("saveModulForum")) {
    throw new Error(`${relative}: saveModulForum referenced outside PROGRES-MODUL (it writes three empty forum answers when called without jawaban; poll choices go through saveModulPoll)`);
  }
  if (hitungDi(pm, "saveModulForum") !== 1 || !/\n    d\.jawaban = j;\r?\n    panggil\('saveModulForum', d\)/.test(pm)) {
    throw new Error(`${relative}: PROGRES-MODUL simpanForum must call saveModulForum only with d.jawaban = j`);
  }
  if (hitungDi(isi, "'saveModulPoll'") !== 1) throw new Error(`${relative}: PILIHAN-POLL-FORUM must call saveModulPoll exactly once`);
  const k0 = isi.indexOf("  function kirim() {");
  const kirim = k0 < 0 ? "" : isi.slice(k0, isi.indexOf("\n  }\n", k0));
  if (!/^ {2}function kirim\(\) \{\r?\n {4}if \(!bisaPoll \|\| berhenti \|\| !aktif\(\)\) return;/.test(kirim)
    || !kirim.includes("panggil('saveModulPoll', { modulId: window.MODUL_ID, nim: String(me.nim), pinHash: pin, pilihanPoll: baru })")
    || /jawaban/.test(kirim.replace(/\/\/[^\n]*/g, ""))
    || !/\.catch\(function \(e\) \{[\s\S]*?\n {6}berhenti = true;/.test(kirim)) {
    throw new Error(`${relative}: PILIHAN-POLL-FORUM must send poll choices only via saveModulPoll (gated by bisaPoll, no jawaban, any error stops the session)`);
  }
  if (!isi.includes("      bisaPoll = peta !== null;") || isi.includes("bisaPoll = true") || !isi.includes("      var peta = petaServer(d.progres);\n")) {
    throw new Error(`${relative}: PILIHAN-POLL-FORUM must re-evaluate bisaPoll from every getModulProgress response (forumPoll present)`);
  }
  if (!blokPollUnik.has(isi)) blokPollUnik.set(isi, relative);
}

/**
 * Sandbox node:vm untuk blok PILIHAN-POLL-FORUM: DOM tiruan (3 poll × 4 opsi),
 * voteForum/checkForumReady tiruan halaman, pembungkus PROGRES-MODUL tiruan,
 * callable tiruan, localStorage yang bisa dibawa ke "muat ulang" berikutnya.
 * Menagih: backend lama (respons tanpa forumPoll) → nol panggilan; backend
 * baru → satu saveModulPoll per pilihan, payload tepat, tanpa jawaban, tidak
 * pernah saveModulForum; klik sebelum respons progres diantre; pemulihan dari
 * server (server menang) dan localStorage lewat voteForum halaman tanpa memicu
 * penyimpanan teks forum; unggah pilihan lokal sekali; rilis miring
 * (getModulProgress baru, saveModulPoll belum ada → NOT_FOUND: berhenti, tidak
 * ada callable lain, diunggah pada muat berikutnya); rollback di tengah sesi
 * (respons tanpa forumPoll mematikan panggilan); reset dosen (kunci yang
 * pernah dikonfirmasi lalu hilang dari server tidak dipulihkan/diunggah);
 * bentuk localStorage v1; ok:false lalu ok:true; galat PIN; Mode Preview
 * inert; dosen hanya DOM; tombol Copy Forum: dilepas hanya bila forumSelesai +
 * teks lengkap + peramban ini belum pernah melihat forum belum selesai.
 */
async function simulasiPilihanPoll(isi, relative) {
  const modul = [...isi.matchAll(/<script type="module">([\s\S]*?)<\/script>/g)];
  const klasik = [...isi.matchAll(/<script>([\s\S]*?)<\/script>/g)];
  if (modul.length !== 1 || klasik.length !== 1) throw new Error(`${relative}: PILIHAN-POLL-FORUM must hold one classic and one module script`);
  const badan = modul[0][1].replace(/^import [^\n]*\n/gm, "");
  if (/^\s*import\b/m.test(badan)) throw new Error(`${relative}: PILIHAN-POLL-FORUM import not stripped for the sandbox`);
  const KUNCI_LS = "forum_poll_uji-sandbox_41300000001";
  const buat = (opsi = {}) => {
    const log = [], panggilan = [], simpan = opsi.simpan || new Map(), el = {}, pendengar = {};
    const elemen = (id, tambahan) => (el[id] = Object.assign({ id, dataset: {}, style: {}, textContent: "", value: "", disabled: true,
      appendChild(c) { this.textContent += c.textContent; } }, tambahan));
    const polls = [1, 2, 3].map((n) => {
      const p = elemen("fp" + n);
      p.opsi = [0, 1, 2, 3].map((k) => ({ style: {}, getAttribute: (a) => (a === "onclick" ? `voteForum(${n},this,${k})` : null) }));
      p.querySelectorAll = (sel) => (sel === "[onclick]" ? p.opsi : []);
      return p;
    });
    for (const id of ["ans-fq1", "ans-fq2", "ans-fq3"]) elemen(id, { value: opsi.teks || "" });
    elemen("btn-copy-forum");
    elemen("forum-blocked-msg", { textContent: "⚠ awal" });
    const respons = opsi.respons || {};
    const tolak = (nama) => (typeof opsi.tolak === "string" ? opsi.tolak : (opsi.tolak || {})[nama]);
    const sb = {
      __log: log,
      console: { warn: (...a) => log.push("warn " + a.map(String).join(" ")), log() {} },
      localStorage: { getItem: (k) => (simpan.has(k) ? simpan.get(k) : null), setItem: (k, v) => simpan.set(k, String(v)) },
      document: {
        getElementById: (id) => el[id] || null,
        querySelectorAll: (sel) => (sel === '.poll-opts[id^="fp"]' ? polls : []),
        createElement: () => ({ style: {}, textContent: "" }),
      },
      addEventListener: (t, f) => { (pendengar[t] = pendengar[t] || []).push(f); },
      getIdentityLocal: () => (opsi.me === undefined ? { nama: "TES", nim: "41300000001", role: "student" } : opsi.me),
      MODUL_ID: "uji-sandbox",
      _sessionPinHash: "ab".repeat(32),
      _previewMode: !!opsi.preview,
      FORUM_MIN_WORDS: 30,
      countWords: (s) => String(s || "").trim().split(/\s+/).filter(Boolean).length,
      getApp: () => ({}),
      getFunctions: () => ({}),
      httpsCallable: (fx, nama) => (data) => {
        panggilan.push({ nama, data: JSON.parse(JSON.stringify(data)) });
        if (tolak(nama)) return Promise.reject(Object.assign(new Error("tolak"), { code: tolak(nama) }));
        return Promise.resolve({ data: typeof respons[nama] === "function" ? respons[nama](data) : (respons[nama] || {}) });
      },
    };
    sb.window = sb;
    vm.createContext(sb);
    vm.runInContext(`function voteForum(n, opt, idx) {
      var p = document.getElementById('fp' + n); if (p.dataset.done) return;
      p.dataset.done = '1'; opt.style.borderColor = 'x'; __log.push('vote ' + n + ':' + idx);
      if (typeof checkForumReady === 'function') checkForumReady();
    }
    function checkForumReady() { __log.push('cekAsli'); document.getElementById('btn-copy-forum').disabled = true; }`, sb);
    vm.runInContext(klasik[0][1], sb);
    // Pembungkus PROGRES-MODUL tiruan: setiap panggilan lewat sini menjadwalkan simpan teks forum.
    vm.runInContext("(function () { var a = window.checkForumReady; window.checkForumReady = function () { __log.push('simpanTeksDijadwalkan'); return a.apply(this, arguments); }; })();", sb);
    vm.runInContext(`'use strict';\n${badan}`, sb, { filename: `${relative}#PILIHAN-POLL-FORUM` });
    const kabar = (detail) => (pendengar["progres-modul:diterapkan"] || []).forEach((f) => f({ detail }));
    const klik = (n, k) => sb.voteForum(n, polls[n - 1].opsi[k], k);
    const ls = () => JSON.parse(simpan.get(KUNCI_LS) || "{}");
    const lokal = () => ls().pilihan || {};
    const dipilih = () => polls.map((p) => (p.dataset.done ? p.opsi.findIndex((o) => o.style.borderColor === "x") : null));
    return { sb, log, panggilan, polls, el, simpan, kabar, klik, ls, lokal, dipilih };
  };
  const salah = (s, pesan, bukti) => { throw new Error(`${relative}: PILIHAN-POLL-FORUM (${s}) ${pesan}: ${JSON.stringify(bukti).slice(0, 300)}`); };
  const diam = () => tunggu(0).then(() => tunggu(0));
  const sama = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const pollSaja = (p) => p.nama === "saveModulPoll" && !Object.prototype.hasOwnProperty.call(p.data, "jawaban")
    && sama(Object.keys(p.data).sort(), ["modulId", "nim", "pilihanPoll", "pinHash"]);
  const tanpaCallableTeks = (s, label) => { if (s.panggilan.some((p) => p.nama !== "saveModulPoll")) salah(label, "called a callable other than saveModulPoll", s.panggilan); };
  // Server tiruan kontrak saveModulPoll: pilihan pertama final, respons = peta akhir.
  const serverBaru = (awal) => { const peta = Object.assign({}, awal || {}); return { peta, saveModulPoll: (d) => { for (const k of Object.keys(d.pilihanPoll)) if (!(k in peta)) peta[k] = d.pilihanPoll[k]; return { forumPoll: Object.assign({}, peta) }; } }; };

  // 1. Backend lama: respons tanpa forumPoll → tidak ada panggilan sama sekali.
  {
    const s = buat();
    s.kabar({ ok: true, progres: { centang: 1, forum: {}, forumSelesai: false } });
    s.klik(1, 2); s.klik(2, 0);
    await diam();
    if (s.panggilan.length) salah("backend lama", "called a callable", s.panggilan);
    if (!sama(s.lokal(), { 1: 2, 2: 0 }) || !sama(s.ls().diServer, [])) salah("backend lama", "choices not kept (unconfirmed) in localStorage", s.ls());
  }
  // 2. Backend baru: satu saveModulPoll per pilihan, tanpa jawaban; poll terkunci tidak memanggil lagi.
  {
    const srv = serverBaru();
    const s = buat({ respons: { saveModulPoll: srv.saveModulPoll } });
    s.kabar({ ok: true, progres: { forum: {}, forumSelesai: false, forumPoll: {} } });
    s.klik(3, 1);
    await diam();
    if (s.panggilan.length !== 1 || !pollSaja(s.panggilan[0]) || !sama(s.panggilan[0].data.pilihanPoll, { 3: 1 })) salah("backend baru", "expected one saveModulPoll {3:1}", s.panggilan);
    if (!sama(s.ls().diServer, ["3"])) salah("backend baru", "server-confirmed key not recorded", s.ls());
    s.klik(3, 2);
    await diam();
    if (s.panggilan.length !== 1) salah("backend baru", "second click on a locked poll called again", s.panggilan);
    tanpaCallableTeks(s, "backend baru");
  }
  // 3. Klik sebelum respons progres → diantre; server menang; unggah sekali; pemulihan tanpa simpan teks.
  {
    const srv = serverBaru({ 1: 3 });
    const s = buat({ respons: { saveModulPoll: srv.saveModulPoll } });
    s.simpan.set(KUNCI_LS, '{"pilihan":{"1":0,"2":1}}');
    s.klik(3, 2);
    await diam();
    if (s.panggilan.length) salah("klik sebelum progres", "called before getModulProgress answered", s.panggilan);
    s.log.length = 0;
    s.kabar({ ok: true, progres: { forum: {}, forumSelesai: false, forumPoll: { 1: 3 } } });
    await diam();
    if (!s.log.includes("vote 1:3") || !s.log.includes("vote 2:1")) salah("pulih", "server/localStorage choices not restored through voteForum", s.log);
    if (s.log.includes("simpanTeksDijadwalkan")) salah("pulih", "restoring polls scheduled a forum text save", s.log);
    if (!sama(s.lokal(), { 1: 3, 2: 1, 3: 2 })) salah("pulih", "server choice must win in localStorage", s.ls());
    if (s.panggilan.length !== 1 || !pollSaja(s.panggilan[0]) || !sama(s.panggilan[0].data.pilihanPoll, { 2: 1, 3: 2 })) salah("unggah lokal", "expected one upload of local-only choices", s.panggilan);
    s.kabar({ ok: true, progres: { forum: {}, forumSelesai: false, forumPoll: { 1: 3, 2: 1, 3: 2 } } });
    await diam();
    if (s.panggilan.length !== 1) salah("event ulang", "repeated progress event uploaded again", s.panggilan);
  }
  // 4. Rilis miring: getModulProgress sudah memuat forumPoll, saveModulPoll belum ada (NOT_FOUND).
  {
    const simpan = new Map();
    const s = buat({ simpan, tolak: { saveModulPoll: "functions/not-found" } });
    s.kabar({ ok: true, progres: { forum: {}, forumSelesai: true, forumPoll: {} } });
    s.klik(1, 1);
    await diam();
    s.klik(2, 3);
    await diam();
    if (s.panggilan.length !== 1 || s.panggilan[0].nama !== "saveModulPoll") salah("rilis miring", "expected exactly one saveModulPoll attempt, then stop", s.panggilan);
    if (!sama(s.lokal(), { 1: 1, 2: 3 }) || !sama(s.ls().diServer, [])) salah("rilis miring", "choices must stay unconfirmed in localStorage", s.ls());
    // Muat berikutnya, saveModulPoll sudah ada: diunggah sekali.
    const srv = serverBaru();
    const t = buat({ simpan, respons: { saveModulPoll: srv.saveModulPoll } });
    t.kabar({ ok: true, progres: { forum: {}, forumSelesai: true, forumPoll: {} } });
    await diam();
    if (t.panggilan.length !== 1 || !sama(t.panggilan[0].data.pilihanPoll, { 1: 1, 2: 3 }) || !sama(t.dipilih(), [1, 3, null])) salah("rilis miring, muat ulang", "expected restore + one upload", { p: t.panggilan, d: t.dipilih() });
    tanpaCallableTeks(t, "rilis miring");
  }
  // 5. Rollback di tengah sesi: respons berikutnya tanpa forumPoll mematikan panggilan.
  {
    const srv = serverBaru();
    const s = buat({ respons: { saveModulPoll: srv.saveModulPoll } });
    s.kabar({ ok: true, progres: { forum: {}, forumSelesai: false, forumPoll: {} } });
    s.kabar({ ok: true, progres: { forum: {}, forumSelesai: false } });
    s.klik(1, 0);
    await diam();
    if (s.panggilan.length) salah("rollback", "called after a response without forumPoll", s.panggilan);
    const u = buat({ tolak: "functions/internal" });
    u.kabar({ ok: true, progres: { forumPoll: {} } });
    u.klik(1, 0); await diam(); u.klik(2, 0); await diam();
    if (u.panggilan.length !== 1) salah("galat lain", "kept calling after an error", u.panggilan);
    const v = buat({ respons: { saveModulPoll: () => ({ ok: true }) } });
    v.kabar({ ok: true, progres: { forumPoll: {} } });
    v.klik(1, 0); await diam(); v.klik(2, 0); await diam();
    if (v.panggilan.length !== 1 || !sama(v.ls().diServer, [])) salah("respons tanpa forumPoll", "must not be treated as saved; stop", { p: v.panggilan, ls: v.ls() });
  }
  // 6. Reset dosen: kunci terkonfirmasi yang hilang dari server tidak dipulihkan/diunggah; kunci belum terkonfirmasi tetap diunggah.
  {
    const srv = serverBaru();
    const s = buat({ respons: { saveModulPoll: srv.saveModulPoll } });
    s.simpan.set(KUNCI_LS, '{"pilihan":{"1":2,"2":1},"diServer":["1"]}');
    s.kabar({ ok: true, progres: { forum: {}, forumSelesai: false, forumPoll: {} } });
    await diam();
    if (!sama(s.dipilih(), [null, 1, null])) salah("reset", "reset key restored or local key lost", s.dipilih());
    if (s.panggilan.length !== 1 || !sama(s.panggilan[0].data.pilihanPoll, { 2: 1 })) salah("reset", "expected upload of the unconfirmed key only", s.panggilan);
    if (!sama(s.lokal(), { 2: 1 }) || !sama(s.ls().diServer, ["2"])) salah("reset", "reset key must leave localStorage", s.ls());
    // Backend lama/gagal: tidak bisa tahu soal reset → pulih dari localStorage apa adanya.
    const t = buat();
    t.simpan.set(KUNCI_LS, '{"pilihan":{"1":2},"diServer":["1"]}');
    t.kabar({ ok: false });
    await diam();
    if (!sama(t.dipilih(), [2, null, null]) || t.panggilan.length) salah("progres gagal", "expected restore from localStorage without callables", { d: t.dipilih(), p: t.panggilan });
  }
  // 7. Bentuk localStorage v1 {"1":idx}; ok:false lalu ok:true; progres gagal tanpa callable/simpan teks; galat PIN.
  {
    const srv = serverBaru();
    const s = buat({ respons: { saveModulPoll: srv.saveModulPoll } });
    s.simpan.set(KUNCI_LS, '{"2":3}');
    s.kabar({ ok: false });
    await diam();
    if (!s.log.includes("vote 2:3") || s.panggilan.length || s.log.includes("simpanTeksDijadwalkan")) salah("progres gagal", "expected restore from localStorage without callables/text saves", { log: s.log, p: s.panggilan });
    s.kabar({ ok: true, progres: { forum: {}, forumSelesai: false, forumPoll: {} } });
    await diam();
    if (s.panggilan.length !== 1 || !sama(s.panggilan[0].data.pilihanPoll, { 2: 3 }) || s.log.filter((x) => x === "vote 2:3").length !== 1) salah("ok:false lalu ok:true", "expected one upload, no second restore", { log: s.log, p: s.panggilan });
    const t = buat({ tolak: "functions/unauthenticated" });
    t.kabar({ ok: true, progres: { forumPoll: {} } });
    t.klik(1, 0); await diam(); t.klik(2, 0); await diam();
    if (t.panggilan.length !== 1) salah("unauthenticated", "kept calling after a PIN error", t.panggilan);
  }
  // 8. Mode Preview inert; dosen hanya DOM.
  {
    const s = buat({ preview: true });
    s.kabar({ ok: true, progres: { forumPoll: {} } });
    s.klik(1, 1);
    await diam();
    if (s.polls[0].dataset.done || s.simpan.size || s.panggilan.length) salah("preview", "poll reacted or stored", { done: s.polls[0].dataset.done, ls: [...s.simpan.keys()], p: s.panggilan });
    const d = buat({ me: { nama: "DOSEN", role: "dosen" } });
    d.kabar({ ok: true, progres: { forumPoll: {} } });
    d.klik(1, 1);
    await diam();
    if (!d.polls[0].dataset.done || d.simpan.size || d.panggilan.length) salah("dosen", "expected DOM-only behaviour", { done: d.polls[0].dataset.done, ls: [...d.simpan.keys()], p: d.panggilan });
  }
  // 9. Tombol Copy Forum: lepas hanya bila forumSelesai + teks lengkap + peramban ini belum pernah melihat forum belum selesai.
  {
    const teks = Array.from({ length: 30 }, (_, i) => "k" + i).join(" ");
    const s = buat({ teks });
    s.kabar({ ok: true, progres: { forumSelesai: true } });
    if (s.el["btn-copy-forum"].disabled !== false || !/quick check belum dipilih/.test(s.el["forum-blocked-msg"].textContent)) salah("forumSelesai", "copy button must stay enabled with a soft note", { btn: s.el["btn-copy-forum"].disabled, msg: s.el["forum-blocked-msg"].textContent });
    s.sb.checkForumReady();
    if (s.el["btn-copy-forum"].disabled !== false) salah("forumSelesai", "checkForumReady disabled the button again", s.el["btn-copy-forum"].disabled);
    // Pengiriman pertama di peramban ini: forum belum selesai saat dimuat...
    const simpan = new Map();
    const t = buat({ teks, simpan });
    t.kabar({ ok: true, progres: { forumSelesai: false } });
    t.sb.checkForumReady();
    if (t.el["btn-copy-forum"].disabled !== true || t.el["forum-blocked-msg"].textContent !== "⚠ awal") salah("pengiriman pertama", "empty polls must still block the first submission", t.el["forum-blocked-msg"].textContent);
    if (JSON.parse(simpan.get(KUNCI_LS) || "{}").forumBelumSelesai !== true) salah("pengiriman pertama", "forumBelumSelesai not recorded", [...simpan]);
    // ...lalu teks tersimpan otomatis (forumSelesai true) dan halaman dimuat ulang: tetap menunggu poll.
    const u = buat({ teks, simpan });
    u.kabar({ ok: true, progres: { forumSelesai: true } });
    u.sb.checkForumReady();
    if (u.el["btn-copy-forum"].disabled !== true || u.el["forum-blocked-msg"].textContent !== "⚠ awal") salah("muat ulang sesudah simpan otomatis", "empty polls must keep blocking after a reload", { btn: u.el["btn-copy-forum"].disabled, msg: u.el["forum-blocked-msg"].textContent });
    const w = buat({ teks: "pendek" });
    w.kabar({ ok: true, progres: { forumSelesai: true } });
    if (w.el["btn-copy-forum"].disabled !== true) salah("forumSelesai, teks pendek", "word minimum must still apply", w.el["btn-copy-forum"].disabled);
  }
}
/**
 * Halaman modul: blok PILIHAN-PG-PULIH (pemulihan pilihan PG dari
 * data.selections — sejak v3 hanya diisi getJawabanSaya lewat blok
 * JAWABAN-PRIVAT:GABUNG, tanpa field RTDB publik) dan PILIHAN-PG-EKSPOR (teks
 * fallback ekspor) dari scripts/pulihkan-pilihan-pg.mjs. Selain penanda dan
 * letaknya, kedua blok halaman itu dijalankan di sandbox node:vm dengan DOM
 * tiruan: course kanonik (huruf di onclick), course acak per NIM
 * (data-display-letter setelah shuffleMCOptions), acak yang belum bisa
 * diterapkan, record lama tanpa selections, (v2) record course acak tanpa
 * mcOrderVersion yang kunjungan pertamanya sebelum acak per NIM terpasang
 * (timestamp < 2026-08-09, hilang, atau rusak) — huruf yang tersimpan di sana
 * bisa kanonik, jadi tidak boleh ditandai — dan (v3) mcOrderVersion dari ledger:
 * 1 = huruf posisi (dipercaya berapa pun timestamp-nya), 0 = huruf kanonik
 * (course acak: data-huruf-asal yang dicatat blok JAWABAN-PRIVAT:HURUF-ASAL
 * sebelum opsi diacak; tanpa catatan itu tidak ditandai).
 */
function periksaPilihanPg(modul, relative) {
  const saran = "; jalankan node scripts/pulihkan-pilihan-pg.mjs";
  if (/isCorrect\s*&&\s*correctOpt\s*\?\s*correctOpt\.textContent\.trim\(\)\s*:\s*'\(Sudah dijawab, tetapi pilihan salah\)'/.test(modul)) {
    throw new Error(`${relative}: fallback Export HTML lama melaporkan jawaban PG benar sebagai "pilihan salah"${saran}`);
  }
  // PULIH v3 (mcOrderVersion dari ledger; penjaga timestamp v2 bila tidak ada); EKSPOR tetap v1.
  for (const penanda of ["// PILIHAN-PG-PULIH BEGIN", "// PILIHAN-PG-PULIH END", "// PILIHAN-PG-EKSPOR BEGIN", "// PILIHAN-PG-EKSPOR END",
    "// PILIHAN-PG-PULIH BEGIN v3", "// PILIHAN-PG-PULIH END v3", "// PILIHAN-PG-EKSPOR BEGIN v1", "// PILIHAN-PG-EKSPOR END v1"]) {
    const n = modul.split(penanda).length - 1;
    if (n !== 1) throw new Error(`${relative}: penanda ${penanda} muncul ${n}x, harusnya 1${saran}`);
  }
  if (!/\n    const data = snap\.val\(\);\n    \/\/ JAWABAN-PRIVAT:GABUNG BEGIN[^\n]*\n(?:    \/\/[^\n]*\n)*    if \(typeof window\._gabungJawabanSaya === 'function'\) window\._gabungJawabanSaya\(data\);\n    else \{ delete data\.selections; delete data\.codes; delete data\.mcOrderVersion; \}\n    \/\/ JAWABAN-PRIVAT:GABUNG END v2\n    \/\/ PILIHAN-PG-PULIH BEGIN v3/.test(modul)) {
    throw new Error(`${relative}: blok PILIHAN-PG-PULIH harus tepat sesudah \`const data = snap.val();\` dan blok JAWABAN-PRIVAT:GABUNG di _loadScoredQuestions${saran} (dan scripts/jawaban-privat.mjs)`);
  }
  if (!modul.includes("    } else if (mcAnswered[id]) {\n      isCorrect    = (mcScores[id] || 0) > 0;\n      // PILIHAN-PG-EKSPOR BEGIN v1")) {
    throw new Error(`${relative}: blok PILIHAN-PG-EKSPOR harus berada di cabang mcAnswered perakitan mcData${saran}`);
  }
  const pulih = ambilBlok(modul, "    // PILIHAN-PG-PULIH BEGIN v3", "    // PILIHAN-PG-PULIH END v3", relative);
  const ekspor = ambilBlok(modul, "      // PILIHAN-PG-EKSPOR BEGIN v1", "      // PILIHAN-PG-EKSPOR END v1", relative);

  const jalankan = ({ acakDiterapkan = false, hurufOnclick = false, stempelAsal = false, data, ulang = 1 }) => {
    const grup = {};
    for (let q = 1; q <= 4; q += 1) {
      grup[`mc${q}`] = ["A", "B", "C", "D"].map((h) => {
        const kelas = new Set();
        const onclick = hurufOnclick ? `selectMC('mc${q}',this,'${h}')` : `selectMC('mc${q}',this)`;
        return {
          asal: h, kelas, dataset: {},
          classList: { add: (...k) => k.forEach((x) => kelas.add(x)), remove: (...k) => k.forEach((x) => kelas.delete(x)), contains: (k) => kelas.has(k) },
          getAttribute: (n) => (n === "onclick" ? onclick : null),
        };
      });
    }
    // Tiruan blok JAWABAN-PRIVAT:HURUF-ASAL: huruf kanonik (urutan markup)
    // dicatat sebelum opsi diacak.
    if (stempelAsal) for (const opsi of Object.values(grup)) opsi.forEach((o, i) => { o.dataset.hurufAsal = String.fromCharCode(65 + i); });
    const semua = () => Object.values(grup).flat();
    const win = {};
    // Tiruan shuffleMCOptions: urutan terlihat dibalik, huruf posisi di data-display-letter.
    win.shuffleMCOptions = () => {
      if (!acakDiterapkan) return false;
      if (semua().some((o) => o.dataset.displayLetter)) return true;
      for (const opsi of Object.values(grup)) { opsi.reverse(); opsi.forEach((o, i) => { o.dataset.displayLetter = String.fromCharCode(65 + i); }); }
      return true;
    };
    const doc = {
      getElementById: (id) => { const q = id.replace(/^rg-/, ""); return grup[q] ? { querySelectorAll: () => grup[q].slice() } : null; },
    };
    // ulang > 1: _loadScoredQuestions dipanggil lagi (mis. sesudah login) — hasilnya harus sama.
    for (let k = 0; k < ulang; k += 1) {
      vm.runInNewContext(`(function (data) {\n${pulih}\n})(data);`, {
        window: win, document: doc, data,
        console: { warn: (...a) => { throw new Error(`blok PILIHAN-PG-PULIH melempar: ${a.map(String).join(" ")}`); } },
      });
    }
    const ringkas = {};
    for (const [q, opsi] of Object.entries(grup)) ringkas[q] = opsi.map((o) => `${o.asal}:${[...o.kelas].sort().join("+")}`).join(" ");
    return ringkas;
  };
  const harap = (nama, hasil, ekspektasi) => {
    for (const [q, h] of Object.entries(ekspektasi)) {
      if (hasil[q] !== h) throw new Error(`${relative}: PILIHAN-PG-PULIH (${nama}) ${q} = "${hasil[q]}", harap "${h}"`);
    }
  };
  harap("kanonik", jalankan({
    hurufOnclick: true, ulang: 2,
    data: { scoredQuestions: "mc1,mc2_mc_used,mc3,mc4_mc_used,c1_comp", selections: { mc1: "B", mc2: "c", mc3: 2 } },
  }), {
    mc1: "A: B:correct-ans+selected C: D:",
    mc2: "A: B: C:selected+wrong-ans D:",
    mc3: "A: B: C:correct-ans+selected D:",
    mc4: "A: B: C: D:",
  });
  // Course kanonik tidak bergantung pada timestamp: record sebelum 9 Agustus 2026 tetap ditandai.
  harap("kanonik, record sebelum acak per NIM", jalankan({
    hurufOnclick: true,
    data: { timestamp: "2026-08-06T00:00:00.000Z", scoredQuestions: "mc1,mc2_mc_used", selections: { mc1: "D", mc2: "A" } },
  }), { mc1: "A: B: C: D:correct-ans+selected", mc2: "A:selected+wrong-ans B: C: D:" });
  const ACAK_SAH = "2026-09-20T01:00:00.000Z";
  harap("acak per NIM", jalankan({
    acakDiterapkan: true, ulang: 2,
    data: { timestamp: ACAK_SAH, scoredQuestions: "mc1,mc2_mc_used,mc3", selections: { mc1: "A", mc2: "D", mc3: 1 } },
  }), {
    mc1: "D:correct-ans+selected C: B: A:",
    mc2: "D: C: B: A:selected+wrong-ans",
    mc3: "D: C: B: A:",
  });
  harap("acak per NIM, tepat di batas 2026-08-09T00:00:00Z", jalankan({
    acakDiterapkan: true,
    data: { timestamp: "2026-08-09T00:00:00.000Z", scoredQuestions: "mc1", selections: { mc1: "B" } },
  }), { mc1: "D: C:correct-ans+selected B: A:" });
  // Record course acak yang lebih tua dari acak per NIM (Sisken 5–8 Agustus 2026)
  // bisa menyimpan huruf KANONIK: tidak ditandai, ekspor memakai teks netral.
  for (const [nama, timestamp] of [
    ["acak per NIM, record sebelum acak", "2026-08-06T00:00:00Z"],
    ["acak per NIM, sedetik sebelum batas", "2026-08-08T23:59:59.999Z"],
    ["acak per NIM, tanpa timestamp", undefined],
    ["acak per NIM, timestamp rusak", "kemarin"],
  ]) {
    harap(nama, jalankan({
      acakDiterapkan: true, ulang: 2,
      data: { timestamp, scoredQuestions: "mc1,mc2_mc_used", selections: { mc1: "A", mc2: "B" } },
    }), { mc1: "D: C: B: A:", mc2: "D: C: B: A:" });
  }
  harap("acak belum diterapkan", jalankan({
    acakDiterapkan: false,
    data: { timestamp: ACAK_SAH, scoredQuestions: "mc1,mc2_mc_used", selections: { mc1: "A", mc2: "B" } },
  }), { mc1: "A: B: C: D:", mc2: "A: B: C: D:" });
  harap("record lama tanpa selections", jalankan({
    hurufOnclick: true, data: { scoredQuestions: "mc1,mc2_mc_used" },
  }), { mc1: "A: B: C: D:", mc2: "A: B: C: D:" });
  // v3: mcOrderVersion dari ledger (getJawabanSaya). 1 = huruf posisi, dipercaya
  // walau timestamp record lebih tua dari batas; 0 = huruf kanonik, dicari lewat
  // data-huruf-asal pada course acak. mc3 tanpa entri → penjaga timestamp v2.
  harap("acak per NIM, mcOrderVersion 1/0 dari ledger", jalankan({
    acakDiterapkan: true, stempelAsal: true, ulang: 2,
    data: {
      timestamp: "2026-08-06T00:00:00Z", scoredQuestions: "mc1,mc2_mc_used,mc3,mc4",
      selections: { mc1: "A", mc2: "B", mc3: "C", mc4: "d" }, mcOrderVersion: { mc1: 1, mc2: 0, mc4: 0 },
    },
  }), {
    mc1: "D:correct-ans+selected C: B: A:",
    mc2: "D: C: B:selected+wrong-ans A:",
    mc3: "D: C: B: A:",
    mc4: "D:correct-ans+selected C: B: A:",
  });
  harap("acak per NIM, mcOrderVersion 0 tanpa catatan huruf asal", jalankan({
    acakDiterapkan: true,
    data: { timestamp: ACAK_SAH, scoredQuestions: "mc1,mc2_mc_used", selections: { mc1: "A", mc2: "B" }, mcOrderVersion: { mc1: 0, mc2: 0 } },
  }), { mc1: "D: C: B: A:", mc2: "D: C: B: A:" });
  harap("acak per NIM, mcOrderVersion 1 tetapi acak belum diterapkan", jalankan({
    acakDiterapkan: false, stempelAsal: true,
    data: { timestamp: ACAK_SAH, scoredQuestions: "mc1", selections: { mc1: "A" }, mcOrderVersion: { mc1: 1 } },
  }), { mc1: "A: B: C: D:" });
  harap("kanonik, mcOrderVersion dari ledger", jalankan({
    hurufOnclick: true, stempelAsal: true,
    data: { timestamp: "2026-08-06T00:00:00Z", scoredQuestions: "mc1,mc2_mc_used", selections: { mc1: "C", mc2: "A" }, mcOrderVersion: { mc1: 0, mc2: 1 } },
  }), { mc1: "A: B: C:correct-ans+selected D:", mc2: "A:selected+wrong-ans B: C: D:" });

  const teksEkspor = (isCorrect, correctOpt) => vm.runInNewContext(
    `(function (isCorrect, correctOpt) {\n  let selectedText;\n${ekspor}  return selectedText;\n})(isCorrect, correctOpt)`,
    { isCorrect, correctOpt },
  );
  for (const [isCorrect, correctOpt, harapTeks] of [
    [true, null, "(Sudah dijawab benar — teks pilihan tidak tersedia)"],
    [false, null, "(Sudah dijawab, tetapi pilihan salah)"],
    [true, { textContent: " (B) Opsi benar " }, "(B) Opsi benar"],
    [false, { textContent: " (B) Opsi benar " }, "(Sudah dijawab, tetapi pilihan salah)"],
  ]) {
    const hasil = teksEkspor(isCorrect, correctOpt);
    if (hasil !== harapTeks) throw new Error(`${relative}: PILIHAN-PG-EKSPOR isCorrect=${isCorrect} correctOpt=${!!correctOpt} → "${hasil}", harap "${harapTeks}"`);
  }
}
/**
 * PROGRES-MODUL:PENJAGA-FORUM (scripts/tambah-progres-modul.mjs, 29 September
 * 2026). saveModulForum menimpa ketiga jawaban forum sekaligus. Sebelum penjaga
 * ini, simpanForum mengirim fq1–fq3 KOSONG bila getModulProgress lebih lambat
 * dari ±2 detik (cold start), gagal, atau modul terkunci overlay prasyarat,
 * sehingga forum di server tertimpa kosong dan forumSelesai=false (gerbang
 * modul berikutnya ikut terkunci). Diperiksa per halaman:
 *   - sub-blok penjaga tepat 1x di dalam PROGRES-MODUL, tepat sesudah
 *     `var forumDimuat = false;`, identik di 84 halaman, dan satu-satunya
 *     deklarasi forumTerakhir (baseline tidak boleh direset ke '');
 *   - kaitnya: forumSiap(p) pernyataan pertama terapkanProgres, mulaiMuatForum()
 *     di muatProgres sesudah cek pinHash (dan hitungan centang mode bebas
 *     dibuang sebelum cek itu), forumDitolak() sebelum tampilkanKunci,
 *     forumGagal(e, d) di catch, `if (!bolehKirimForum(j)) return;` di
 *     simpanForum sebelum panggilan saveModulForum, dan forumTertahan() di
 *     kunciTab serta pembungkus switchTab (tab Forum terkunci sebelum 'siap');
 *   - saveModulForum dipanggil tepat 1x di PROGRES-MODUL (simpanForum, dengan
 *     jawaban); blok PILIHAN-POLL-FORUM v2 tidak menyebut saveModulForum sama
 *     sekali (pilihan quick check lewat saveModulPoll);
 *   - sandbox node:vm: (a) sub-blok sendiri — status belum/memuat/ditolak/gagal
 *     menolak kiriman, siap + tiga field kosong menolak, baseline = forum server
 *     (tanpa gema), sesi baru mereset (kecuali PIN baru untuk NIM yang sama
 *     sesudah 'siap'), coba ulang 3/10/30 detik hanya untuk galat sementara,
 *     coba ulang atas permintaan berjeda, galat sesi lama diabaikan, hash PIN
 *     sesi tidak disentuh; (b) runtime PROGRES-MODUL utuh dengan Firebase/DOM
 *     tiruan dan pewaktu virtual — cold start, mahasiswa baru, gagal lalu
 *     pulih, coba ulang habis lalu tab Forum memuat ulang, gagal lalu centang
 *     lengkap, akses ditolak, PIN terkunci, sesi PIN tidak berlaku, galat sesi
 *     lama, PIN ulang di halaman yang sama, jendela sebelum muatProgres,
 *     centang mode bebas di localStorage, Forum yang terlanjur terbuka, dan
 *     kiriman forum gagal lalu dicoba ulang.
 * ujiMutasiPenjagaForum: salinan halaman yang dirusak harus ditolak.
 */
function pfAmbilFungsi(teks, awal, relative) {
  const i = teks.indexOf(awal);
  const j = i < 0 ? -1 : teks.indexOf("\n  }\n", i);
  if (i < 0 || j < 0 || teks.indexOf(awal, i + 1) >= 0) throw new Error(`${relative}: PROGRES-MODUL must define ${awal.trim()} exactly once`);
  return teks.slice(i, j + 4);
}
async function periksaPenjagaForum(modul, relative) {
  const saran = "; jalankan node scripts/tambah-progres-modul.mjs";
  const hitungDi = (s, sub) => s.split(sub).length - 1;
  if (hitungDi(modul, PF_AWAL) !== 1 || hitungDi(modul, PF_AKHIR) !== 1) throw new Error(`${relative}: PROGRES-MODUL markers must appear exactly once${saran}`);
  const a = modul.indexOf(PF_AWAL), z = modul.indexOf(PF_AKHIR);
  if (z < a) throw new Error(`${relative}: PROGRES-MODUL markers out of order${saran}`);
  const pm = modul.slice(a, z);
  const luarPm = modul.slice(0, a) + modul.slice(z);
  if (luarPm.includes("PENJAGA-FORUM")) throw new Error(`${relative}: PENJAGA-FORUM marker outside PROGRES-MODUL${saran}`);
  const sub = pm.match(RX_PF_SUB) || [];
  if (sub.length !== 1 || hitungDi(pm, "PROGRES-MODUL:PENJAGA-FORUM BEGIN") !== 1 || hitungDi(pm, "PROGRES-MODUL:PENJAGA-FORUM END") !== 1) {
    throw new Error(`${relative}: PROGRES-MODUL must contain exactly one PROGRES-MODUL:PENJAGA-FORUM sub-block (forum is never saved before server progress is applied)${saran}`);
  }
  const blok = sub[0];
  if (!pm.includes("\n  var forumDimuat = false;" + blok)) throw new Error(`${relative}: PENJAGA-FORUM must directly follow \`var forumDimuat = false;\`${saran}`);
  if (penjagaForum.acuan === null) { penjagaForum.acuan = blok; penjagaForum.acuanDari = relative; }
  else if (blok !== penjagaForum.acuan) throw new Error(`${relative}: PENJAGA-FORUM differs from ${penjagaForum.acuanDari} (the sub-block must be identical on all 84 pages)${saran}`);
  for (const wajib of [
    "var statusForum = 'belum',", "forumTerakhir = null;",
    "function mulaiMuatForum() {", "function forumSiap(p) {", "function forumDitolak() {", "function forumGagal(e, d) {",
    "function forumCobaLagi() {", "function forumTertahan() {", "function bolehKirimForum(j) {",
    // v2 (29 September 2026): event sesudah kiriman forum sukses, dipakai DRAFT-MODUL:PENJAGA
    // (scripts/draft-modul.mjs; sejak PENJAGA v3 sebagai teks server yang diketahui tab = basis
    // gabung 3-arah, dan teks yang terkirim keluar dari draft).
    "function forumTersimpan(j) {", "window.dispatchEvent(new CustomEvent('progres-modul:forum-tersimpan', { detail: { jawaban: j } }))",
  ]) {
    if (hitungDi(blok, wajib) < 1) throw new Error(`${relative}: PENJAGA-FORUM missing ${wajib}${saran}`);
  }
  if (/_sessionPinHash/.test(blok)) throw new Error(`${relative}: PENJAGA-FORUM must not touch window._sessionPinHash (the PIN re-prompt belongs to JAWABAN-PRIVAT)${saran}`);
  const pmTanpaSub = pm.replace(blok, "\n");
  if (/\bvar\b[^;\n]*\bforumTerakhir\b/.test(pmTanpaSub)) throw new Error(`${relative}: forumTerakhir must only be declared inside PENJAGA-FORUM (a later \`var … forumTerakhir = ''\` resets the server baseline)${saran}`);
  for (const nama of ["mulaiMuatForum", "forumSiap", "forumDitolak", "forumGagal", "forumCobaLagi", "forumTertahan", "tahanForum", "bolehKirimForum", "statusForum", "jedaForum", "forumTersimpan"]) {
    if (new RegExp(`function ${nama}\\b|var ${nama}\\b|\\b${nama}\\s*=[^=]`).test(pmTanpaSub)) throw new Error(`${relative}: ${nama} must only be defined inside PENJAGA-FORUM${saran}`);
  }
  // Kait di runtime.
  if (!pm.includes("\n  function terapkanProgres(p) {\n    forumSiap(p);\n") || hitungDi(pmTanpaSub, "forumSiap(") !== 1) {
    throw new Error(`${relative}: terapkanProgres must call forumSiap(p) as its first statement (before the textareas are filled and before checkForumReady)${saran}`);
  }
  const muat = pfAmbilFungsi(pm, "\n  function muatProgres() {", relative);
  const iPin = muat.indexOf("if (!d.pinHash) {"), iMulai = muat.indexOf("\n    mulaiMuatForum();\n"), iPanggil = muat.indexOf("panggil('getModulProgress'");
  if (!(iPin >= 0 && iMulai > iPin && iPanggil > iMulai) || hitungDi(pmTanpaSub, "mulaiMuatForum(") !== 1) {
    throw new Error(`${relative}: muatProgres must call mulaiMuatForum() after the pinHash check and before getModulProgress${saran}`);
  }
  const iBebas = muat.indexOf("\n    if (bebas) { bebas = false; centang = 0; }\n");
  if (!(iBebas >= 0 && iBebas < iPin)) {
    throw new Error(`${relative}: muatProgres must drop the free-mode tick count (\`if (bebas) { bebas = false; centang = 0; }\`) before the pinHash check (a lecturer/Preview count in localStorage must not unlock a student's tabs)${saran}`);
  }
  if (!muat.includes("{ forumDitolak(); tampilkanKunci(p.akses.prasyarat); return; }") || hitungDi(pmTanpaSub, "forumDitolak(") !== 1) {
    throw new Error(`${relative}: muatProgres must call forumDitolak() before tampilkanKunci when access is denied${saran}`);
  }
  const iCatch = muat.indexOf("}).catch(function (e) {");
  if (iCatch < 0 || !muat.slice(iCatch).includes("\n      forumGagal(e, d);\n") || hitungDi(pmTanpaSub, "forumGagal(") !== 1) {
    throw new Error(`${relative}: muatProgres must call forumGagal(e, d) in the getModulProgress catch${saran}`);
  }
  // Tab Forum terkunci sebelum 'siap': kunciTab dan pembungkus switchTab memakai forumTertahan().
  const kunciTab = pfAmbilFungsi(pm, "\n  function kunciTab(kunci) {", relative);
  if (!kunciTab.includes("var tahan = forumTertahan();") || !kunciTab.includes("var k = kunci || (t === 'forum' && tahan);")
    || !pm.includes("\n      if (kunciCentang || (tab === 'forum' && forumTertahan())) {\n") || hitungDi(pm, "var ulang = forumCobaLagi();") !== 1) {
    throw new Error(`${relative}: kunciTab and the switchTab wrapper must lock the Forum tab while forumTertahan() (before server progress is applied)${saran}`);
  }
  const simpan = pfAmbilFungsi(pm, "\n  function simpanForum() {", relative);
  const iIsi = simpan.indexOf("['fq1', 'fq2', 'fq3'].forEach("), iBoleh = simpan.indexOf("\n    if (!bolehKirimForum(j)) return;\n");
  const iKirim = simpan.indexOf("panggil('saveModulForum'"), iTerakhir = simpan.indexOf("if (kunci === forumTerakhir) return;");
  if (!(iIsi >= 0 && iBoleh > iIsi && iKirim > iBoleh && iTerakhir > iBoleh) || hitungDi(pmTanpaSub, "bolehKirimForum(") !== 1) {
    throw new Error(`${relative}: simpanForum must return early with \`if (!bolehKirimForum(j)) return;\` before saveModulForum${saran}`);
  }
  // Satu-satunya kiriman teks forum: simpanForum di PROGRES-MODUL.
  if (hitungDi(pm, "saveModulForum") !== 1 || hitungDi(simpan, "panggil('saveModulForum', d)") !== 1 || !simpan.includes("\n    d.jawaban = j;\n")) {
    throw new Error(`${relative}: PROGRES-MODUL must call saveModulForum exactly once, from simpanForum with d.jawaban = j${saran}`);
  }
  // v2: 'progres-modul:forum-tersimpan' hanya sesudah kiriman sukses (di .then, bersama baseline baru).
  if (!simpan.includes("panggil('saveModulForum', d).then(function (r) {\n      forumTerakhir = kunci; gagalKirimForum = 0; forumTersimpan(j);\n")
    || hitungDi(pmTanpaSub, "forumTersimpan(") !== 1) {
    throw new Error(`${relative}: simpanForum must call forumTersimpan(j) exactly once, in the saveModulForum .then next to the new baseline (DRAFT-MODUL records the synced forum copy)${saran}`);
  }
  // Blok PILIHAN-POLL-FORUM v2 menyimpan pilihan quick check lewat callable terpisah
  // saveModulPoll, jadi di luar PROGRES-MODUL (termasuk blok poll) saveModulForum tidak
  // boleh disebut sama sekali: panggilan tanpa jawaban menulis tiga teks kosong di backend lama.
  if (luarPm.includes("saveModulForum")) throw new Error(`${relative}: saveModulForum referenced outside PROGRES-MODUL (PILIHAN-POLL-FORUM uses saveModulPoll); forum text may only be sent by the guarded simpanForum`);
  // Perilaku (sandbox), sekali per isi PROGRES-MODUL.
  if (!penjagaForum.sandbox.has(pm)) {
    let galat = null;
    try { ujiSubBlokPenjagaForum(blok, relative); await simulasiPenjagaForum(pm, relative); } catch (e) { galat = e; }
    penjagaForum.sandbox.set(pm, galat);
  }
  const galat = penjagaForum.sandbox.get(pm);
  if (galat) throw new Error(`${galat.message.startsWith(relative) ? "" : relative + ": "}${galat.message}`);
  penjagaForum.halaman += 1;
}
/** (a) Sub-blok penjaga sendiri, dengan dasar/mhsAktif/muatProgres/toast palsu dan pewaktu virtual. */
function ujiSubBlokPenjagaForum(blok, relative) {
  const gagal = (pesan) => { throw new Error(`${relative}: PENJAGA-FORUM sandbox: ${pesan}`); };
  const HASH_B = "b".repeat(64), HASH_C = "c".repeat(64);   // hash rekaan, bukan PIN siapa pun
  const ctx = { sesi: { nim: "41300000123", pinHash: HASH_B }, aktif: true, toast: [], muat: 0, jam: 0, id: 0, timer: [], window: { _sessionPinHash: HASH_B } };
  const f = vm.runInNewContext(`(function () {
  function dasar() { return { modulId: 'uji-modul-2', nim: ctx.sesi.nim, pinHash: ctx.sesi.pinHash }; }
  function mhsAktif() { return ctx.aktif; }
  function muatProgres() { ctx.muat += 1; }
  function toast(m) { ctx.toast.push(String(m)); }
  function setTimeout(fn, ms) { ctx.id += 1; ctx.timer.push({ id: ctx.id, at: ctx.jam + (Number(ms) || 0), fn: fn }); return ctx.id; }
  function clearTimeout(id) { for (var i = 0; i < ctx.timer.length; i += 1) if (ctx.timer[i].id === id) { ctx.timer.splice(i, 1); return; } }
${blok}
  return { mulaiMuatForum: mulaiMuatForum, forumSiap: forumSiap, forumDitolak: forumDitolak, forumGagal: forumGagal, bolehKirimForum: bolehKirimForum,
    forumCobaLagi: forumCobaLagi, forumTertahan: forumTertahan, status: function () { return statusForum; }, baseline: function () { return forumTerakhir; } };
})()`, { ctx, window: ctx.window });
  const majukan = (ms) => {
    const akhir = ctx.jam + ms;
    for (;;) {
      ctx.timer.sort((x, y) => x.at - y.at || x.id - y.id);
      const t = ctx.timer[0];
      if (!t || t.at > akhir) break;
      ctx.timer.shift(); ctx.jam = t.at; t.fn();
    }
    ctx.jam = akhir;
  };
  const J = (a, b, c) => ({ fq1: a, fq2: b, fq3: c });
  const teks = J("jawaban satu", "", "");
  const boleh = (j) => f.bolehKirimForum(j);
  if (f.status() !== "belum" || boleh(teks) || !f.forumTertahan()) gagal("status awal harus 'belum', menolak kiriman, dan menahan tab Forum");
  ctx.aktif = false;
  if (f.forumTertahan() || f.forumCobaLagi()) gagal("dosen/Preview (bukan mahasiswa aktif) tidak boleh ditahan maupun memuat progres");
  ctx.aktif = true;
  f.mulaiMuatForum();
  if (f.status() !== "memuat" || boleh(teks) || !f.forumTertahan() || f.forumCobaLagi()) gagal("status 'memuat' harus menolak kiriman, menahan tab Forum, dan tidak memuat ulang atas permintaan");
  f.forumDitolak();
  if (f.status() !== "ditolak" || boleh(teks) || f.forumCobaLagi()) gagal("status 'ditolak' harus menolak kiriman (overlay prasyarat yang memeriksa ulang)");
  f.mulaiMuatForum();
  // Galat sementara: coba ulang otomatis 3/10/30 detik, lalu berhenti.
  const kode = ["unavailable", "internal", "deadline-exceeded"];
  for (let i = 0; i < 3; i += 1) {
    const jeda = [3000, 10000, 30000][i];
    f.forumGagal({ code: "functions/" + kode[i], message: "gagal sementara" });
    if (f.status() !== "gagal" || boleh(teks) || !f.forumTertahan()) gagal("status 'gagal' harus menolak kiriman dan menahan tab Forum");
    if (f.forumCobaLagi()) gagal("selama coba ulang otomatis terjadwal, membuka tab Forum tidak boleh menambah panggilan");
    majukan(jeda - 1);
    if (ctx.muat !== i) gagal(`coba ulang ke-${i + 1} terlalu cepat (harus ${jeda} ms)`);
    majukan(1);
    if (ctx.muat !== i + 1) gagal(`coba ulang ke-${i + 1} harus ${jeda} ms dan memanggil muatProgres()`);
    f.mulaiMuatForum();
    if (f.status() !== "memuat") gagal("coba ulang harus kembali ke 'memuat'");
  }
  f.forumGagal({ code: "functions/unavailable", message: "gagal sementara" });
  majukan(600000);
  if (ctx.muat !== 3 || !ctx.toast.some((m) => /muat ulang halaman/i.test(m))) gagal("sesudah 3 kali coba ulang otomatis harus berhenti dan memberi tahu (buka tab Forum / muat ulang halaman)");
  // Coba ulang atas permintaan (tab Forum dibuka, centang dijawab server): langsung, lalu berjeda 15 detik.
  if (!f.forumCobaLagi() || ctx.muat !== 4) gagal("sesudah coba ulang otomatis habis, membuka tab Forum harus memuat ulang progres");
  f.mulaiMuatForum(); f.forumGagal({ code: "functions/unavailable", message: "gagal sementara" });
  if (f.forumCobaLagi() || ctx.muat !== 4) gagal("coba ulang atas permintaan harus berjeda 15 detik");
  majukan(15000);
  if (!f.forumCobaLagi() || ctx.muat !== 5) gagal("sesudah jeda 15 detik coba ulang atas permintaan harus diizinkan lagi");
  f.mulaiMuatForum(); f.forumGagal({ code: "functions/unavailable", message: "gagal sementara" });
  // Sesi baru (NIM|pinHash lain) sebelum 'siap': status, baseline, jeda, dan jatah coba ulang direset.
  ctx.sesi.pinHash = HASH_C;
  f.mulaiMuatForum();
  if (f.status() !== "memuat" || f.baseline() !== null) gagal("sesi baru harus mereset status dan baseline");
  f.forumGagal({ code: "functions/unauthenticated", message: "PIN salah, silakan login ulang" }, { nim: ctx.sesi.nim, pinHash: HASH_B });
  if (f.status() !== "memuat") gagal("galat getModulProgress milik sesi lama tidak boleh mengubah status sesi baru");
  // Penguncian PIN: tanpa coba ulang otomatis; atas permintaan baru sesudah masa kunci.
  const m0 = ctx.muat;
  f.forumGagal({ code: "functions/resource-exhausted", message: "Terlalu banyak percobaan PIN. Coba lagi dalam 42 detik.", details: { remainingSeconds: 42 } }, { nim: ctx.sesi.nim, pinHash: HASH_C });
  majukan(41000);
  if (f.status() !== "gagal" || ctx.muat !== m0 || f.forumCobaLagi()) gagal("resource-exhausted tidak boleh dicoba ulang (otomatis maupun atas permintaan) sebelum masa kunci habis");
  majukan(1000);
  if (!f.forumCobaLagi() || ctx.muat !== m0 + 1) gagal("sesudah masa kunci PIN habis, membuka tab Forum harus memuat ulang progres");
  f.mulaiMuatForum();
  f.forumGagal({ code: "functions/unavailable", message: "gagal sementara" });
  majukan(3000);
  if (ctx.muat !== m0 + 2) gagal("sesi baru harus mendapat jatah coba ulang otomatis baru (3000 ms)");
  f.mulaiMuatForum();
  // Sesi PIN tidak berlaku: tanpa coba ulang (hash basi = percobaan PIN salah), hash tidak disentuh.
  f.forumGagal({ code: "functions/unauthenticated", message: "PIN salah, silakan login ulang" });
  majukan(600000);
  if (ctx.muat !== m0 + 2 || f.forumCobaLagi()) gagal("unauthenticated tidak boleh dicoba ulang, otomatis maupun atas permintaan");
  if (ctx.window._sessionPinHash !== HASH_B) gagal("PENJAGA-FORUM tidak boleh mengubah hash PIN sesi (permintaan PIN ulang milik JAWABAN-PRIVAT)");
  // PIN dimasukkan lagi (sesi baru): mulai memuat lagi.
  ctx.sesi.pinHash = "e".repeat(64);
  f.mulaiMuatForum();
  if (f.status() !== "memuat") gagal("PIN baru sesudah sesi tidak berlaku harus memuat ulang");
  // Siap: baseline = forum server (urutan kunci sama dengan simpanForum), tiga field kosong ditolak.
  f.forumSiap({ forum: { fq1: "a", fq3: 7 } });
  if (f.status() !== "siap" || f.forumTertahan()) gagal("forumSiap harus membuat status 'siap' dan membuka tab Forum");
  if (f.baseline() !== JSON.stringify(J("a", "", ""))) gagal(`baseline harus JSON forum server dalam urutan fq1,fq2,fq3 (dapat ${f.baseline()})`);
  if (boleh(J("", "", "")) || boleh(J("  ", "\n\t", " "))) gagal("tiga jawaban kosong tidak boleh dikirim");
  if (!boleh(J("a", "", "")) || !boleh(J("", "", "x"))) gagal("status 'siap' dengan teks harus boleh dikirim");
  const mSiap = ctx.muat;
  f.forumGagal({ code: "functions/unavailable" }); f.forumDitolak(); f.mulaiMuatForum(); majukan(600000);
  if (f.status() !== "siap" || f.forumCobaLagi() || ctx.muat !== mSiap) gagal("sesudah 'siap', galat/penolakan/muat ulang pada sesi yang sama tidak boleh mengubah status");
  f.forumSiap({ forum: { fq1: "lain" } });
  if (f.baseline() !== JSON.stringify(J("a", "", ""))) gagal("forumSiap kedua pada sesi yang sama tidak boleh mengganti baseline");
  // PIN sesi baru untuk NIM yang sama: tetap 'siap' dengan baseline yang sama (suntingan tidak menunggu lagi).
  ctx.sesi.pinHash = "f".repeat(64);
  f.mulaiMuatForum();
  if (f.status() !== "siap" || f.baseline() !== JSON.stringify(J("a", "", "")) || f.forumTertahan()) gagal("PIN sesi baru untuk NIM yang sama harus mempertahankan 'siap' dan baseline");
  // NIM lain: mulai dari awal.
  ctx.sesi.nim = "41300000999";
  f.mulaiMuatForum();
  if (f.status() !== "memuat" || f.baseline() !== null || !f.forumTertahan()) gagal("NIM lain harus mereset status dan baseline serta menahan tab Forum");
  const f2 = vm.runInNewContext(`(function () { function dasar() { return { nim: '1', pinHash: 'x' }; } function mhsAktif() { return true; } function muatProgres() {} function toast() {} function setTimeout() { return 0; } function clearTimeout() {}
${blok}
  forumSiap({}); return forumTerakhir; })()`, { window: {} });
  if (f2 !== JSON.stringify(J("", "", ""))) gagal("forumSiap tanpa forum server harus memberi baseline tiga string kosong");
}
/** (b) Runtime PROGRES-MODUL utuh: Firebase/DOM tiruan, pewaktu virtual. */
async function simulasiPenjagaForum(pm, relative) {
  const s0 = pm.indexOf('<script type="module">'), s1 = s0 < 0 ? -1 : pm.indexOf("</script>", s0);
  if (s0 < 0 || s1 < 0) throw new Error(`${relative}: PROGRES-MODUL module script not found`);
  const kode = pm.slice(s0 + '<script type="module">'.length, s1).replace(/^import \{[^}]*\} from "https:\/\/www\.gstatic\.com\/firebasejs\/[^"]+";\r?\n/gm, "");
  if (/^\s*import\b/m.test(kode)) throw new Error(`${relative}: PROGRES-MODUL sandbox: unexpected import`);
  const HASH = "d".repeat(64), HASH2 = "a".repeat(64);   // hash rekaan, bukan PIN siapa pun
  const KATA = (p) => Array.from({ length: 35 }, (_, i) => p + i).join(" ");
  const SERVER = { fq1: KATA("satu"), fq2: KATA("dua"), fq3: KATA("tiga") };
  const alir = async () => { for (let i = 0; i < 6; i += 1) await new Promise((r) => setImmediate(r)); };
  const buat = (opsi = {}) => {
    let jam = 0, idT = 0, toastEl = null;
    const timer = [], panggilan = [], tertunda = [], tabDibuka = [], gagalSimpan = [], kabar = [], tersimpan = [], dengar = {};
    const kelas = () => { const s = new Set(); return { toggle: (k, v) => ((v === undefined ? !s.has(k) : v) ? s.add(k) : s.delete(k)), add: (...k) => k.forEach((x) => s.add(x)), remove: (...k) => k.forEach((x) => s.delete(x)), contains: (k) => s.has(k) }; };
    const kotak = [0, 1].map(() => {
      const input = { checked: false, disabled: true, ubah: null, addEventListener: (jenis, fn) => { if (jenis === "change") input.ubah = fn; } }, st = { textContent: "" };
      return { input, classList: kelas(), querySelector: (q) => (q === "input" ? input : st), scrollIntoView() {} };
    });
    const el = {};
    for (const t of ["tugas", "forum", "hasil"]) el["tab-" + t] = { classList: kelas(), setAttribute() {}, title: "" };
    for (const q of ["fq1", "fq2", "fq3"]) el["ans-" + q] = { value: "" };
    el["page-forum"] = { classList: kelas() };
    if (opsi.forumTerbuka) el["page-forum"].classList.add("active");
    const tombol = () => { const b = { disabled: false, textContent: "", klik: [], addEventListener: (jenis, fn) => { if (jenis === "click") b.klik.push(fn); } }; return b; };
    const document = {
      querySelectorAll: (q) => (q === ".pm-centang" ? kotak.slice() : []),
      getElementById: (id) => el[id] || null,
      createElement: () => {
        const e = { id: "", className: "", classList: kelas(), style: {}, innerHTML: "", textContent: "", tombol: {},
          querySelector: (q) => (e.tombol[q] = e.tombol[q] || tombol()), remove() { if (el[e.id] === e) delete el[e.id]; } };
        return e;
      },
      body: { appendChild: (e) => { if (e.id) el[e.id] = e; if (e.className === "pm-toast") toastEl = e; } },
    };
    const win = {
      MODUL_ID: "uji-modul-2", _sessionPinHash: HASH, _previewMode: false,
      getIdentityLocal: () => ({ nama: "UJI", nim: "41300000123", role: "student" }),
      switchTab(tab) { tabDibuka.push(tab); el["page-forum"].classList.toggle("active", tab === "forum"); },
      checkForumReady() { return true; }, _loadScoredQuestions() {},
      localStorage: { getItem: () => (opsi.bebasLokal === undefined ? null : String(opsi.bebasLokal)), setItem() {} }, location: { pathname: "/uji", reload() {} },
      console: { warn() {}, log() {}, error() {} }, document,
      setTimeout: (fn, ms) => { idT += 1; timer.push({ id: idT, at: jam + (Number(ms) || 0), fn }); return idT; },
      clearTimeout: (id) => { const i = timer.findIndex((t) => t.id === id); if (i >= 0) timer.splice(i, 1); },
      getApp: () => ({}), getFunctions: () => ({}),
      // Pendengar event window (mis. 'progres-modul:syarat', butir 9) dipicu skenario lewat picu().
      addEventListener: (jenis, fn) => { (dengar[jenis] = dengar[jenis] || []).push(fn); },
      // Kait 'progres-modul:diterapkan' untuk PILIHAN-POLL-FORUM: keadaan tab Forum dan textarea saat dikirim.
      CustomEvent: function (jenis, init) { this.type = jenis; this.detail = init && init.detail; },
      // 'progres-modul:forum-tersimpan' (PENJAGA-FORUM v2) dicatat terpisah: detail {jawaban} sesudah kiriman sukses.
      dispatchEvent: (ev) => { if (ev.type === "progres-modul:forum-tersimpan") { tersimpan.push(JSON.parse(JSON.stringify(ev.detail))); return true; } kabar.push({ jenis: ev.type, ok: ev.detail && ev.detail.ok, progres: !!(ev.detail && ev.detail.progres), forumTerkunci: el["tab-forum"].classList.contains("pm-terkunci"), fq1: el["ans-fq1"].value }); return true; },
      httpsCallable: (fx, nama) => (data) => {
        panggilan.push({ nama, data: JSON.parse(JSON.stringify(data)), jam });
        if (nama === "saveModulForum") {
          if (gagalSimpan.length) { const e = new Error("gagal simpan"); e.code = gagalSimpan.shift(); return Promise.reject(e); }
          return Promise.resolve({ data: { forumSelesai: false } });
        }
        if (nama !== "getModulProgress") return Promise.resolve({ data: {} });
        return new Promise((res, rej) => tertunda.push({ res: (d) => res({ data: d }), rej }));
      },
    };
    win.window = win;
    vm.runInNewContext(kode, win);
    const majukan = async (ms) => {
      const akhir = jam + ms;
      for (;;) {
        await alir();
        timer.sort((x, y) => x.at - y.at || x.id - y.id);
        const t = timer[0];
        if (!t || t.at > akhir) break;
        timer.shift(); jam = t.at; t.fn();
      }
      jam = akhir; await alir();
    };
    const ketik = (q, v) => { el["ans-" + q].value = v; win.checkForumReady(); };
    return {
      win, el, kotak, panggilan, majukan, ketik, tabDibuka, gagalSimpan, kabar, tersimpan,
      picu: (jenis) => (dengar[jenis] || []).forEach((fn) => fn({ type: jenis })),
      simpan: () => panggilan.filter((p) => p.nama === "saveModulForum"),
      progres: () => panggilan.filter((p) => p.nama === "getModulProgress").length,
      terkunci: (t) => el["tab-" + t].classList.contains("pm-terkunci"),
      toast: () => (toastEl ? String(toastEl.textContent) : ""),
      centangKotak: async (i) => { const input = kotak[i].input; input.checked = true; input.ubah({ target: input }); await alir(); },
      jawab: async (d) => { const t = tertunda.shift(); if (!t) throw new Error(`${relative}: PROGRES-MODUL sandbox: no pending getModulProgress`); t.res(d); await alir(); },
      tolak: async (code, message, details) => { const t = tertunda.shift(); if (!t) throw new Error(`${relative}: PROGRES-MODUL sandbox: no pending getModulProgress`); const e = new Error(message || code); e.code = code; if (details) e.details = details; t.rej(e); await alir(); },
    };
  };
  const gagal = (skenario, pesan) => { throw new Error(`${relative}: PROGRES-MODUL sandbox (${skenario}): ${pesan}`); };
  const ringkas = (s) => JSON.stringify(s.simpan().map((p) => ["fq1", "fq2", "fq3"].map((q) => String((p.data.jawaban || {})[q] || "").split(" ").filter(Boolean).length).join("/")));
  const PRAS = { n: 1, centangLengkap: true, centang: 9, total: 9, tugasSelesai: true, soalDicoba: 15, totalSoal: 15, forumSelesai: false };
  const LENGKAP = { centang: 2, total: 2, akses: { boleh: true }, forum: SERVER, forumSelesai: true };
  const bukaForum = (s) => { const n = s.tabDibuka.length; s.win.switchTab("forum"); return s.tabDibuka.length > n && s.tabDibuka[s.tabDibuka.length - 1] === "forum"; };
  {
    // Cold start: pemicu checkForumReady lain (mis. _loadDraft) datang saat getModulProgress belum menjawab.
    const s = buat(), nama = "cold start";
    s.win._loadScoredQuestions();
    if (s.progres() !== 1) gagal(nama, "login harus memanggil getModulProgress");
    if (!s.terkunci("forum") || bukaForum(s)) gagal(nama, "the Forum tab must stay locked while getModulProgress is pending");
    s.win.checkForumReady(); await s.majukan(2000);
    s.ketik("fq1", "draf lokal"); await s.majukan(2000);
    s.ketik("fq1", ""); await s.majukan(2000);
    if (s.simpan().length) gagal(nama, `saveModulForum sent before getModulProgress was applied ${ringkas(s)}`);
    if (s.kabar.length) gagal(nama, "'progres-modul:diterapkan' dispatched before getModulProgress was applied");
    await s.jawab(LENGKAP);
    await s.majukan(5000);
    if (s.kabar.length !== 1 || s.kabar[0].jenis !== "progres-modul:diterapkan" || s.kabar[0].ok !== true || !s.kabar[0].progres || s.kabar[0].forumTerkunci || s.kabar[0].fq1 !== SERVER.fq1) {
      gagal(nama, `exactly one {ok:true, progres} must be dispatched after progress is applied (Forum tab open, textareas restored): ${JSON.stringify(s.kabar)}`);
    }
    if (["fq1", "fq2", "fq3"].some((q) => s.el["ans-" + q].value !== SERVER[q])) gagal(nama, "forum server harus dipulihkan ke textarea");
    if (s.simpan().length) gagal(nama, `server forum echoed back unchanged ${ringkas(s)}`);
    if (s.terkunci("forum") || !bukaForum(s)) gagal(nama, "the Forum tab must open once progress is applied");
    s.ketik("fq2", SERVER.fq2 + " tambahan"); await s.majukan(2000);
    const k = s.simpan();
    if (k.length !== 1 || k[0].data.jawaban.fq1 !== SERVER.fq1 || k[0].data.jawaban.fq2 !== SERVER.fq2 + " tambahan" || k[0].data.jawaban.fq3 !== SERVER.fq3) gagal(nama, `an edit after progress was applied must be sent once with all three answers ${ringkas(s)}`);
    if (s.tersimpan.length !== 1 || JSON.stringify(s.tersimpan[0]) !== JSON.stringify({ jawaban: k[0].data.jawaban })) gagal(nama, `a successful save must dispatch 'progres-modul:forum-tersimpan' once with the sent answers: ${JSON.stringify(s.tersimpan).slice(0, 200)}`);
    s.win.checkForumReady(); await s.majukan(2000);
    if (s.simpan().length !== 1) gagal(nama, "unchanged text must not be sent again");
    s.el["ans-fq1"].value = ""; s.el["ans-fq2"].value = ""; s.ketik("fq3", ""); await s.majukan(2000);
    if (s.simpan().length !== 1) gagal(nama, `three empty answers must never be sent (they would wipe the server forum) ${ringkas(s)}`);
  }
  {
    // Mahasiswa baru: forum server kosong → tidak ada kiriman kosong; mengetik tetap terkirim.
    const s = buat(), nama = "mahasiswa baru";
    s.win._loadScoredQuestions();
    await s.jawab({ centang: 2, total: 2, akses: { boleh: true }, forum: {}, forumSelesai: false });
    s.win.checkForumReady(); await s.majukan(3000);
    if (s.simpan().length) gagal(nama, `three empty answers were sent ${ringkas(s)}`);
    s.ketik("fq1", "jawaban pertama saya"); await s.majukan(2000);
    if (s.simpan().length !== 1 || s.simpan()[0].data.jawaban.fq1 !== "jawaban pertama saya") gagal(nama, `typing after progress was applied must be sent ${ringkas(s)}`);
  }
  {
    // Syarat tambahan kotak (window._pmSyarat, butir 9; dipakai video materi TTL): kotak giliran tetap
    // nonaktif dengan alasannya selama syarat belum terpenuhi, centangnya tidak dikirim, dan event
    // 'progres-modul:syarat' membukanya begitu syarat terpenuhi.
    const s = buat(), nama = "syarat kotak";
    let alasan = "🎬 tonton video materi dulu · 12%";
    s.win._pmSyarat = { 0: () => alasan };
    s.win._loadScoredQuestions();
    await s.jawab({ centang: 0, total: 2, akses: { boleh: true }, forum: {}, forumSelesai: false });
    const k0 = s.kotak[0];
    if (!k0.input.disabled || !k0.classList.contains("pm-nonaktif") || k0.querySelector("em").textContent !== alasan) gagal(nama, "a box whose condition is unmet must stay disabled and show the reason");
    await s.centangKotak(0);
    if (s.panggilan.some((p) => p.nama === "setModulCentang") || k0.input.checked) gagal(nama, "ticking a box whose condition is unmet must not be sent");
    alasan = null; s.picu("progres-modul:syarat");
    if (k0.input.disabled || k0.classList.contains("pm-nonaktif")) gagal(nama, "'progres-modul:syarat' must re-render and enable the box once its condition is met");
    await s.centangKotak(0);
    if (s.panggilan.filter((p) => p.nama === "setModulCentang").length !== 1) gagal(nama, "the box must be tickable once its condition is met");
  }
  {
    // Dosen/Preview (mode bebas) tidak digerbang syarat tambahan.
    const s = buat(), nama = "syarat mode bebas";
    s.win._pmSyarat = { 0: () => "syarat" };
    s.picu("progres-modul:syarat");
    if (s.kotak[0].input.disabled) gagal(nama, "lecturer/preview (free) mode must not be gated by _pmSyarat");
  }
  {
    // Galat sementara → berhenti tanpa kiriman, coba ulang 3 detik, lalu pulih tanpa gema.
    const s = buat(), nama = "gagal lalu pulih";
    s.win._loadScoredQuestions();
    await s.tolak("functions/unavailable", "UNAVAILABLE");
    if (JSON.stringify(s.kabar.map((k) => k.ok)) !== "[false]") gagal(nama, `a failed getModulProgress must dispatch {ok:false} once: ${JSON.stringify(s.kabar)}`);
    s.win.checkForumReady(); await s.majukan(1600);
    if (s.simpan().length || s.progres() !== 1) gagal(nama, `nothing may be sent while progress failed ${ringkas(s)}`);
    await s.majukan(1500);
    if (s.progres() !== 2) gagal(nama, "a transient getModulProgress error must be retried after 3 s");
    await s.jawab(LENGKAP);
    await s.majukan(5000);
    if (JSON.stringify(s.kabar.map((k) => k.ok)) !== "[false,true]" || s.kabar[1].forumTerkunci) gagal(nama, `the successful retry must dispatch {ok:true} with the Forum tab open: ${JSON.stringify(s.kabar)}`);
    if (s.simpan().length || s.el["ans-fq3"].value !== SERVER.fq3) gagal(nama, `after the retry the server forum must be restored without an echo ${ringkas(s)}`);
    s.ketik("fq3", "teks baru"); await s.majukan(2000);
    if (s.simpan().length !== 1) gagal(nama, "typing after the retry must be sent");
  }
  {
    // Coba ulang habis (3/10/30 detik) → berhenti tanpa kiriman; tab Forum tetap terkunci dan
    // membukanya memuat ulang progres, sesudah itu suntingan terkirim.
    const s = buat(), nama = "coba ulang habis";
    s.win._loadScoredQuestions();
    for (const jeda of [3000, 10000, 30000]) { await s.tolak("functions/internal", "INTERNAL"); await s.majukan(jeda); }
    await s.tolak("functions/deadline-exceeded", "DEADLINE"); s.win.checkForumReady(); await s.majukan(120000);
    if (s.progres() !== 4 || s.simpan().length) gagal(nama, `expected 4 getModulProgress calls and no save (got ${s.progres()}, ${ringkas(s)})`);
    if (!s.terkunci("forum") || bukaForum(s)) gagal(nama, "the Forum tab must stay locked while progress failed");
    if (s.progres() !== 5) gagal(nama, "opening the locked Forum tab after the retries ran out must load progress again");
    await s.jawab(LENGKAP); await s.majukan(5000);
    if (s.terkunci("forum") || !bukaForum(s) || s.simpan().length) gagal(nama, `after progress loads the Forum tab must open without an echo ${ringkas(s)}`);
    s.ketik("fq1", SERVER.fq1 + " revisi"); await s.majukan(2000);
    if (s.simpan().length !== 1) gagal(nama, "an edit after the recovery must be sent");
  }
  {
    // Progres gagal, lalu semua bagian dicentang (setModulCentang sukses): tab Forum tidak terbuka
    // tanpa progres; centang yang dijawab server memuat ulang progres, lalu jawaban terkirim.
    const s = buat(), nama = "gagal lalu centang lengkap";
    s.win._loadScoredQuestions();
    for (const jeda of [3000, 10000, 30000]) { await s.tolak("functions/unavailable", "UNAVAILABLE"); await s.majukan(jeda); }
    await s.tolak("functions/internal", "INTERNAL"); await s.majukan(60000);
    if (s.progres() !== 4) gagal(nama, `expected 4 getModulProgress calls (got ${s.progres()})`);
    await s.centangKotak(0); await s.centangKotak(1);
    if (s.panggilan.filter((p) => p.nama === "setModulCentang").length !== 2 || s.terkunci("tugas")) gagal(nama, "ticking every section must unlock Tugas");
    if (s.progres() !== 5) gagal(nama, "a tick answered by the server must load progress again while progress failed");
    if (!s.terkunci("forum") || bukaForum(s)) gagal(nama, "the Forum tab must stay locked until progress is applied, even with every section ticked");
    await s.jawab({ centang: 2, total: 2, akses: { boleh: true }, forum: {}, forumSelesai: false }); await s.majukan(3000);
    if (s.terkunci("forum") || !bukaForum(s) || s.simpan().length) gagal(nama, `the Forum tab must open after progress is applied, without sending empty answers ${ringkas(s)}`);
    s.ketik("fq1", KATA("baru")); await s.majukan(2000);
    if (s.simpan().length !== 1) gagal(nama, `typing after the recovery must be sent ${ringkas(s)}`);
  }
  {
    // Penguncian PIN: tanpa coba ulang otomatis; tab Forum baru memuat ulang sesudah masa kunci.
    const s = buat(), nama = "PIN terkunci";
    s.win._loadScoredQuestions();
    await s.tolak("functions/resource-exhausted", "Terlalu banyak percobaan PIN. Coba lagi dalam 42 detik.", { remainingSeconds: 42 });
    s.win.checkForumReady(); await s.majukan(5000);
    if (bukaForum(s) || s.progres() !== 1 || s.simpan().length) gagal(nama, `must not retry nor save during the PIN lock (got ${s.progres()} getModulProgress, ${ringkas(s)})`);
    if (s.win._sessionPinHash !== HASH) gagal(nama, "resource-exhausted must keep the session PIN hash");
    await s.majukan(40000);
    if (bukaForum(s) || s.progres() !== 2) gagal(nama, "after the PIN lock, opening the Forum tab must load progress again");
  }
  {
    // Sesi PIN tidak berlaku: tanpa coba ulang (hash basi = percobaan PIN salah), hash sesi tidak
    // disentuh (JAWABAN-PRIVAT yang meminta PIN ulang); PIN baru memuat ulang progres.
    const s = buat(), nama = "sesi PIN tidak berlaku";
    s.win._loadScoredQuestions();
    await s.tolak("functions/unauthenticated", "PIN salah, silakan login ulang");
    s.win.checkForumReady(); await s.majukan(20000);
    if (bukaForum(s)) gagal(nama, "the Forum tab must stay locked");
    await s.majukan(120000);
    if (s.progres() !== 1 || s.simpan().length) gagal(nama, `must not retry nor save (got ${s.progres()} getModulProgress, ${ringkas(s)})`);
    if (s.win._sessionPinHash !== HASH) gagal(nama, "the progress guard must not drop the session PIN hash (JAWABAN-PRIVAT shows the PIN prompt and clears sessionStorage)");
    s.win._sessionPinHash = HASH2; s.win._loadScoredQuestions();
    if (s.progres() !== 2) gagal(nama, "a new PIN session must load progress again");
    await s.jawab(LENGKAP); await s.majukan(3000);
    if (s.terkunci("forum") || s.simpan().length) gagal(nama, `after the new PIN the Forum tab must open without an echo ${ringkas(s)}`);
  }
  {
    // Galat sesi lama (PIN diganti selama getModulProgress lama tertunda) tidak mengganggu sesi baru.
    const s = buat(), nama = "galat sesi lama";
    s.win._loadScoredQuestions();
    s.win._sessionPinHash = HASH2; s.win._loadScoredQuestions();
    await s.tolak("functions/unauthenticated", "PIN salah, silakan login ulang");
    if (s.win._sessionPinHash !== HASH2) gagal(nama, "a stale unauthenticated error must not drop the new session PIN hash");
    await s.jawab(LENGKAP); await s.majukan(3000);
    if (s.terkunci("forum")) gagal(nama, "a stale error must not keep the new session from becoming ready");
    s.ketik("fq3", SERVER.fq3 + " revisi"); await s.majukan(2000);
    if (s.simpan().length !== 1 || s.simpan()[0].data.pinHash !== HASH2) gagal(nama, `an edit must be sent with the new session ${ringkas(s)}`);
  }
  {
    // PIN diminta ulang di halaman yang sama (NIM sama): tab Forum tidak dikunci lagi, dan suntingan
    // yang belum terkirim selama hash kosong dikirim sesudah progres sesi baru diterapkan.
    const s = buat(), nama = "PIN ulang di halaman yang sama";
    s.win._loadScoredQuestions();
    await s.jawab(LENGKAP); await s.majukan(3000);
    s.win._sessionPinHash = null;
    s.ketik("fq2", SERVER.fq2 + " revisi"); await s.majukan(3000);
    if (s.simpan().length) gagal(nama, "nothing can be sent without a PIN session");
    s.win._sessionPinHash = HASH2; s.win._loadScoredQuestions();
    if (s.progres() !== 2 || s.terkunci("forum")) gagal(nama, "a new PIN for the same NIM must reload progress without locking the Forum tab again");
    await s.jawab(LENGKAP); await s.majukan(2000);
    const k = s.simpan();
    if (k.length !== 1 || k[0].data.jawaban.fq2 !== SERVER.fq2 + " revisi" || k[0].data.pinHash !== HASH2) gagal(nama, `the unsent edit must be sent once after progress is applied ${ringkas(s)}`);
  }
  {
    // Jendela sebelum muatProgres (overlay login sudah tertutup, _loadScoredQuestions belum jalan).
    const s = buat(), nama = "jendela sebelum muatProgres";
    if (!s.terkunci("forum") || bukaForum(s)) gagal(nama, "the Forum tab must be locked for a student before progress is loaded");
    if (s.progres() !== 1) gagal(nama, "opening the Forum tab before muatProgres must load progress");
    await s.jawab(LENGKAP); await s.majukan(3000);
    if (s.terkunci("forum") || !bukaForum(s) || s.simpan().length) gagal(nama, `the Forum tab must open after progress is applied ${ringkas(s)}`);
  }
  {
    // Hitungan centang mode bebas (dosen/Preview) di localStorage tidak membuka tab mahasiswa.
    const s = buat({ bebasLokal: 2 }), nama = "centang mode bebas di localStorage";
    s.win._loadScoredQuestions();
    if (!s.terkunci("tugas") || !s.terkunci("forum") || bukaForum(s)) gagal(nama, "a free-mode tick count must not unlock a student's tabs while progress loads");
    await s.jawab({ centang: 0, total: 2, akses: { boleh: true }, forum: SERVER, forumSelesai: true }); await s.majukan(3000);
    if (!s.terkunci("forum") || s.simpan().length) gagal(nama, `the server tick count (0/2) must keep the tabs locked ${ringkas(s)}`);
  }
  {
    // Tab Forum yang terlanjur terbuka ditutup sampai forum server diterapkan.
    const s = buat({ forumTerbuka: true }), nama = "Forum yang terlanjur terbuka";
    if (s.el["page-forum"].classList.contains("active") || s.tabDibuka[s.tabDibuka.length - 1] !== "modul") gagal(nama, "an open Forum page must be closed while progress is not applied");
  }
  {
    // Kiriman forum gagal: diberitahukan, galat sementara dicoba ulang dengan isi terbaru.
    const s = buat(), nama = "kiriman forum gagal";
    s.win._loadScoredQuestions();
    await s.jawab(LENGKAP); await s.majukan(3000);
    s.gagalSimpan.push("functions/unavailable");
    s.ketik("fq1", SERVER.fq1 + " revisi"); await s.majukan(2000);
    if (s.simpan().length !== 1 || !/belum tersimpan/i.test(s.toast())) gagal(nama, "a failed forum save must be reported to the student");
    if (s.tersimpan.length) gagal(nama, "a failed save must not dispatch 'progres-modul:forum-tersimpan'");
    await s.majukan(3000);
    if (s.simpan().length !== 2 || s.simpan()[1].data.jawaban.fq1 !== SERVER.fq1 + " revisi") gagal(nama, `a transient save failure must be retried after 3 s ${ringkas(s)}`);
    if (s.tersimpan.length !== 1 || s.tersimpan[0].jawaban.fq1 !== SERVER.fq1 + " revisi") gagal(nama, "the successful retry must dispatch 'progres-modul:forum-tersimpan' once");
    await s.majukan(60000);
    if (s.simpan().length !== 2) gagal(nama, `a successful retry must not be followed by more saves ${ringkas(s)}`);
    s.gagalSimpan.push("functions/unauthenticated");
    s.ketik("fq1", SERVER.fq1 + " revisi dua"); await s.majukan(60000);
    if (s.simpan().length !== 3) gagal(nama, `an unauthenticated save failure must not be retried automatically ${ringkas(s)}`);
  }
  {
    // Akses ditolak (overlay prasyarat): modul ini tidak pernah mengirim forum.
    const s = buat(), nama = "akses ditolak";
    s.win._loadScoredQuestions();
    await s.jawab({ centang: 0, total: 2, akses: { boleh: false, prasyarat: PRAS }, forum: SERVER, forumSelesai: true });
    if (!s.el.pmKunci) gagal(nama, "the prerequisite overlay must be shown");
    if (s.kabar.length) gagal(nama, `denied access must not dispatch 'progres-modul:diterapkan': ${JSON.stringify(s.kabar)}`);
    s.win.checkForumReady(); await s.majukan(3000);
    s.ketik("fq1", "teks"); await s.majukan(60000);
    if (s.simpan().length) gagal(nama, `a locked module sent saveModulForum ${ringkas(s)}`);
    // "Periksa lagi" sukses: overlay ditutup, progres diterapkan, lalu kiriman berjalan normal.
    const periksa = s.el.pmKunci.tombol["#pmPeriksa"];
    if (!periksa || periksa.klik.length !== 1) gagal(nama, "the overlay must offer Periksa lagi");
    s.ketik("fq1", "");
    periksa.klik[0]();
    if (s.progres() !== 2) gagal(nama, "Periksa lagi must ask getModulProgress again");
    await s.jawab(LENGKAP);
    await s.majukan(5000);
    if (s.el.pmKunci || s.simpan().length || s.el["ans-fq2"].value !== SERVER.fq2) gagal(nama, `after Periksa lagi the overlay must close and the server forum be restored without an echo ${ringkas(s)}`);
    if (JSON.stringify(s.kabar.map((k) => k.ok)) !== "[true]") gagal(nama, `Periksa lagi must dispatch {ok:true} once: ${JSON.stringify(s.kabar)}`);
    s.ketik("fq2", SERVER.fq2 + " revisi"); await s.majukan(2000);
    if (s.simpan().length !== 1) gagal(nama, "after Periksa lagi an edit must be sent");
  }
}
/**
 * Uji mutasi periksaPenjagaForum: tiap salinan rusak harus ditolak, halaman
 * aslinya lolos (dicek lewat perulangan halaman di atas). Kecuali kasus "satu
 * byte", pembanding antarhalaman dimatikan supaya yang menolak adalah
 * pemeriksaan kait atau sandbox, bukan sekadar "berbeda dari halaman lain".
 * PENJAGA_FORUM_MUTASI=1 mencetak alasan penolakan tiap kasus.
 */
async function ujiMutasiPenjagaForum() {
  const relative = "Pemodelan-Computer-Aided-Design/Modul/Modul-2.html";
  const modul = fs.readFileSync(path.join(root, relative), "utf8");
  const CFR = "if (typeof window.checkForumReady === 'function') try { window.checkForumReady(); } catch (e) {}\n";
  const kasus = [
    ["buang penjaga di simpanForum", [["\n    if (!bolehKirimForum(j)) return;\n", "\n"]]],
    ["buang forumSiap", [["\n    forumSiap(p);\n    centang =", "\n    centang ="]]],
    ["forumSiap sesudah checkForumReady", [["\n    forumSiap(p);\n    centang =", "\n    centang ="], [CFR, CFR + "      forumSiap(p);\n"]]],
    ["buang forumDitolak", [["{ forumDitolak(); tampilkanKunci(p.akses.prasyarat); return; }", "{ tampilkanKunci(p.akses.prasyarat); return; }"]]],
    ["buang forumGagal", [["\n      forumGagal(e, d);\n", "\n"]]],
    ["buang mulaiMuatForum", [["\n    mulaiMuatForum();\n", "\n"]]],
    ["baseline direset ke ''", [["\n  var forumTimer = null;\n", "\n  var forumTimer = null, forumTerakhir = '';\n"]]],
    ["penjaga selalu mengizinkan", [["function bolehKirimForum(j) { return statusForum === 'siap' && ", "function bolehKirimForum(j) { return true || "]]],
    ["tiga jawaban kosong boleh", [["&& !!(j.fq1.trim() || j.fq2.trim() || j.fq3.trim()); }", "&& true; }"]]],
    ["siap tanpa baseline server", [["forumTerakhir = JSON.stringify({ fq1: t(f.fq1), fq2: t(f.fq2), fq3: t(f.fq3) });", "forumTerakhir = '';"]]],
    ["PIN terkunci tanpa jeda", [["\n    if (k === 'resource-exhausted') {\n", "\n    if (false) {\n"]]],
    ["tanpa coba ulang", [["timerUlangForum = setTimeout(function () { timerUlangForum = null; try { muatProgres(); } catch (x) {} }", "timerUlangForum = setTimeout(function () { timerUlangForum = null; }"]]],
    ["hash PIN dibuang di forumGagal", [["\n      tahanForum(0);\n", "\n      tahanForum(0); window._sessionPinHash = null;\n"]]],
    ["sesi PIN tidak berlaku dicoba ulang", [["\n      tahanForum(0);\n", "\n      tahanForum(15000);\n"]]],
    ["galat sesi lama tidak diabaikan", [[" || (d && d.nim + '|' + d.pinHash !== sesiForum)", ""]]],
    ["PIN baru untuk NIM sama mengulang penantian", [["if (nimSama && statusForum === 'siap') return;", "if (false) return;"]]],
    ["tab Forum tidak dikunci", [["var k = kunci || (t === 'forum' && tahan);", "var k = kunci;"]]],
    ["switchTab Forum tidak ditahan", [["if (kunciCentang || (tab === 'forum' && forumTertahan())) {", "if (kunciCentang) {"]]],
    ["tab terkunci tanpa coba ulang", [["\n        var ulang = forumCobaLagi();\n", "\n        var ulang = false;\n"]]],
    ["centang tanpa coba ulang", [["render(); forumCobaLagi(); });", "render(); });"]]],
    ["centang mode bebas dipakai mahasiswa", [["\n    if (bebas) { bebas = false; centang = 0; }\n", "\n    bebas = false;\n"]]],
    ["Forum terbuka tidak ditutup", [["if (tahan && pf && pf.classList.contains('active')", "if (false && pf && pf.classList.contains('active')"]]],
    ["suntingan tertunda tidak dikirim", [["    // baseline tidak dikirim.\n    if (typeof window.checkForumReady === 'function') try { window.checkForumReady(); } catch (e) {}\n", "    // baseline tidak dikirim.\n"]]],
    ["kiriman gagal tanpa coba ulang", [["if (ulang) { clearTimeout(forumTimer);", "if (false) { clearTimeout(forumTimer);"]]],
    ["saveModulForum kedua tanpa penjaga", [["\n  var forumAsli = window.checkForumReady;\n", "\n  window.__kirimLangsung = function () { panggil('saveModulForum', dasar()); };\n  var forumAsli = window.checkForumReady;\n"]]],
    ["saveModulForum di luar PROGRES-MODUL", [[PF_AKHIR, PF_AKHIR + "\n<script>/* saveModulForum */</script>"]]],
    ["poll-saja lewat saveModulForum di PILIHAN-POLL-FORUM", [["panggil('saveModulPoll', {", "panggil('saveModulForum', {"]]],
    ["kait ok:true sebelum tab Forum terbuka dan textarea terisi", [["\n    kabarkan({ ok: true, progres: p });\n", "\n"], ["\n    forumSiap(p);\n    centang =", "\n    forumSiap(p);\n    kabarkan({ ok: true, progres: p });\n    centang ="]]],
    ["kait ok:false hilang", [["\n      kabarkan({ ok: false });\n", "\n"]]],
    ["tanpa sub-blok", [["  // PROGRES-MODUL:PENJAGA-FORUM BEGIN v2", "  // PROGRES-MODUL:PENJAGA-FORUM-LAMA BEGIN v2"]]],
    ["v1: tanpa event forum-tersimpan", [[" gagalKirimForum = 0; forumTersimpan(j);", " gagalKirimForum = 0;"]]],
    ["forum-tersimpan sebelum kiriman sukses", [[" gagalKirimForum = 0; forumTersimpan(j);", " gagalKirimForum = 0;"], ["\n    d.jawaban = j;\n", "\n    d.jawaban = j; forumTersimpan(j);\n"]]],
    ["forum-tersimpan tanpa jawaban", [["{ detail: { jawaban: j } }", "{ detail: {} }"]]],
    ["satu byte sub-blok berbeda", [["'gagal' (galat sementara dicoba ulang 3/10/30 dtk).", "'gagal' (galat sementara dicoba ulang 3/10/30 dtk)!"]], true],
  ];
  for (const [nama, ganti, bandingkan] of kasus) {
    let salinan = modul;
    for (const [asli, rusak] of ganti) {
      if (!salinan.includes(asli)) throw new Error(`${relative}: PENJAGA-FORUM mutation test anchor not found (${nama})`);
      salinan = salinan.replace(asli, () => rusak);
    }
    const simpan = { acuan: penjagaForum.acuan, acuanDari: penjagaForum.acuanDari, halaman: penjagaForum.halaman };
    if (!bandingkan) penjagaForum.acuan = null;
    let alasan = null;
    try { await periksaPenjagaForum(salinan, relative + " [mutasi]"); } catch (e) { alasan = e.message; }
    Object.assign(penjagaForum, simpan);
    if (!alasan) throw new Error(`${relative}: PENJAGA-FORUM check accepted a mutated page (${nama})`);
    if (process.env.PENJAGA_FORUM_MUTASI) console.log(`mutasi "${nama}" ditolak: ${alasan}`);
  }
}
/**
 * Draft materi modul (scripts/draft-modul.mjs, 29 September 2026; Pedoman §6.3).
 * `_draftKey` skrip klasik dulu merujuk konstanta skrip module (null di 43
 * halaman) atau literal cadangan per halaman (kunci bersama Matematika 4), dan
 * di halaman yang kuncinya hidup `_saveDraft` dari check*Ready menulis kolom
 * kosong SEBELUM `_loadDraft` membacanya. Pemeriksaan: struktur (prasyarat
 * injector — termasuk daftar pemanggil `_loadDraft` —, blok KUNCI/PENJAGA
 * byte-sama dengan templat, PENJAGA tepat sebelum `<!-- PROGRES-MODUL: awal -->`,
 * MODUL_ID sesuai path dan unik di 84 halaman, PENJAGA-FORUM v2 mengirim
 * 'progres-modul:forum-tersimpan') + perilaku di node:vm memakai
 * `_saveDraft`/`_loadDraft` ASLI tiap ragam dan `_markLoaded` persis bentuk
 * halaman (DOM tiruan) + uji mutasi (tiap mutasi wajib diterapkan DAN ditolak).
 * PENJAGA v3 (30 September 2026, temuan verifikasi A/B/C): Forum digabung 3-arah
 * (sidik basis server di draft; server yang berubah di perangkat lain menang),
 * draft disaring sebelum ditulis (tanpa kode/angka dinilai, tanpa isi yang tidak
 * diketik, tanpa teks server; draft kosong dihapus; salinan _sinkron v2 dihapus),
 * dan metadata berkas CAD dari draft baru dipakai sesudah getJawabanSaya sesi itu
 * selesai (accessor window._getJawabanSayaCallable) — diuji di sandbox dengan
 * Storage.prototype dan callable tiruan, plus mutasi A/B/C.
 * PENJAGA v4 (30 September 2026, verifikasi putaran 1): tugas CAD yang dikirim,
 * dinilai salah, lalu dibuka lagi (_bukaKirimUlangCad → compAnswered false) tidak
 * lagi meninggalkan angka yang dikirim maupun metadata berkas yang dinilai di draft,
 * dan metadata draft tugas ber-_cadSudahKirim tidak dipakai sesudah muat ulang —
 * diuji dengan kirimTugas, _bukaKirimUlangCad, dan _parseNilai ASLI halaman CAD di
 * sandbox (callable penilaian tiruan), plus mutasi B/C dan struktur baru.
 * PENJAGA v5 (30 September 2026, verifikasi putaran 2): kiriman dikenali di accessor
 * window._callCheckModulAnswer (semua halaman), bukan lagi di _bukaKirimUlangCad(…, true):
 * angka/berkas CAD keluar dari draft begitu dikirim dan tetap keluar bila hasilnya dinilai
 * atau tak pasti (respons hilang/galat), kembali bila ditolak sebelum dinilai; angka draft
 * yang sama dengan angka ledger getJawabanSaya sesi itu dibuang saat muat; hasil penilaian
 * diumumkan ke tab lain lewat BroadcastChannel. Sandbox: callable penilaian tiruan ditugaskan
 * sesudah PENJAGA (seperti skrip module) dan BroadcastChannel tiruan per toko localStorage,
 * plus mutasi kiriman/ledger/pengumuman dan struktur (kunci optimistis kirimTugas, panggilan
 * penilaian lewat window.).
 */
function fungsiDraftModul(html, awal, relative) {
  const i = html.indexOf(awal);
  const j = i < 0 ? -1 : draftModul.akhirFungsi(html, i);
  if (i < 0 || j < 0) throw new Error(`${relative}: ${awal} not found`);
  return html.slice(i, j + 1);
}

/** Struktur satu halaman modul; mengembalikan bahan uji perilaku. */
function periksaDraftModul(modulAsli, relative, course, modulNo) {
  const modul = modulAsli.replace(/\r\n/g, "\n");
  let info;
  try { info = draftModul.prasyarat(modul); } catch (e) { throw new Error(`${relative}: draft ${e.message}${SARAN_DRAFT_MODUL}`); }
  if (info.ragam !== "blok") throw new Error(`${relative}: _draftKey is the old ${info.ragam} form (key from module-script constants or a per-page literal)${SARAN_DRAFT_MODUL}`);
  const kunci = fungsiDraftModul(modul, draftModul.AWAL_FUNGSI, relative);
  if (kunci !== draftModul.KUNCI) throw new Error(`${relative}: _draftKey is not the DRAFT-MODUL:KUNCI template${SARAN_DRAFT_MODUL}`);
  for (const [s, n] of [[draftModul.KUNCI_AWAL, 1], [draftModul.KUNCI_AKHIR, 1], [draftModul.PENJAGA_AWAL, 1], [draftModul.PENJAGA_AKHIR, 1], [draftModul.PENJAGA + "\n" + draftModul.JANGKAR, 1]]) {
    const c = modul.split(s).length - 1;
    if (c !== n) throw new Error(`${relative}: ${s.split("\n")[0].slice(0, 90)} found ${c}x, expected ${n} (DRAFT-MODUL:PENJAGA byte-identical, right before <!-- PROGRES-MODUL: awal -->)${SARAN_DRAFT_MODUL}`);
  }
  if (/DRAFT-MODUL:(?:KUNCI|PENJAGA) (?:BEGIN|END)/.test(modul.replace(draftModul.KUNCI, "").replace(draftModul.PENJAGA, ""))) throw new Error(`${relative}: orphan DRAFT-MODUL marker${SARAN_DRAFT_MODUL}`);
  if (modul.includes("KUNCI-IDENTITAS:DRAF")) throw new Error(`${relative}: KUNCI-IDENTITAS:DRAF block left behind (replaced by DRAFT-MODUL:KUNCI)${SARAN_DRAFT_MODUL}`);
  const kunciLama = draftModul.RX_KUNCI_LAMA_DISEBUT.exec(modul);
  if (kunciLama) throw new Error(`${relative}: old draft key still named (${kunciLama[0]}…); the key is draft_modul_<MODUL_ID>_<NIM>${SARAN_DRAFT_MODUL}`);
  periksaKlaimDraftUsang(modul, relative);
  for (const b of draftModul.blokAi(modul)) if (b.includes("DRAFT-MODUL")) throw new Error(`${relative}: DRAFT-MODUL block inside AI-CHAT-AGENT`);
  const modulId = (modul.match(/const MODUL_ID = '([^']+)';/) || [])[1];
  const harapId = `${MODUL_ID_KURSUS[course]}-modul-${modulNo}`;
  if (modulId !== harapId) throw new Error(`${relative}: MODUL_ID '${modulId}', expected '${harapId}' (draft key draft_modul_<MODUL_ID>_<NIM> must be unique per module)`);
  const pmA = modul.indexOf("<!-- PROGRES-MODUL: awal -->"), pmZ = modul.indexOf("<!-- PROGRES-MODUL: akhir -->");
  const pm = modul.slice(pmA, pmZ);
  if (!pm.includes("new CustomEvent('progres-modul:forum-tersimpan'") || !pm.includes("new CustomEvent('progres-modul:diterapkan'")) {
    throw new Error(`${relative}: PROGRES-MODUL must dispatch 'progres-modul:diterapkan' and (PENJAGA-FORUM v2) 'progres-modul:forum-tersimpan' for the draft forum sync; jalankan node scripts/tambah-progres-modul.mjs`);
  }
  let markLoaded;
  if (info.markLoadedGlobal) markLoaded = fungsiDraftModul(modul, "\nfunction _markLoaded() {", relative).trim();
  else {
    const i = modul.indexOf("  const _markLoaded = () => {"), j = modul.indexOf("\n  };\n", i);
    if (i < 0 || j < 0) throw new Error(`${relative}: const _markLoaded not found`);
    markLoaded = modul.slice(i, j + 5);
    if (!markLoaded.includes(draftModul.PANGGIL_MUAT) || !markLoaded.includes("_firebaseStateLoaded = true;")) throw new Error(`${relative}: _markLoaded must set _firebaseStateLoaded and call _loadDraft()`);
  }
  const simpan = fungsiDraftModul(modul, "function _saveDraft() {", relative);
  const cad = /nilai-c/.test(simpan);
  // Halaman CAD (v4): kirimTugas, _bukaKirimUlangCad, dan _parseNilai asli ikut diuji di sandbox.
  const kirimCad = cad ? {
    kirim: fungsiDraftModul(modul, draftModul.AWAL_KIRIM, relative),
    buka: fungsiDraftModul(modul, draftModul.BUKA_GLOBAL, relative) + ";",
    parse: fungsiDraftModul(modul, "function _parseNilai(v) {", relative),
  } : {};
  return {
    modulId,
    b: {
      kunci, penjaga: draftModul.PENJAGA, simpan, muat: fungsiDraftModul(modul, "function _loadDraft() {", relative),
      markLoaded, markLoadedGlobal: info.markLoadedGlobal, cad, tanpaKode: !/code-c|nilai-c/.test(simpan), ...kirimCad,
    },
  };
}

/**
 * Klaim "draft modul mati" yang usang sejak scripts/draft-modul.mjs (Pedoman §6.3
 * "Draft materi"). Cabang yang dibuat sebelum draft-modul (mis. fix/angka-bacaan-cad,
 * JAWABAN-PRIVAT:ANGKA-CAD) menulis bahwa `_draftKey()` CAD selalu null dan angka/
 * metadata unggahan tidak tersimpan; kalimat itu tergabung tanpa konflik saat rebase.
 * Diperiksa di Pedoman, CLAUDE.md, sumber komentar ANGKA-CAD, dan ke-84 halaman modul.
 * Polanya (KLAIM_DRAFT_USANG) dideklarasikan di atas, sebelum perulangan halaman.
 */
function periksaKlaimDraftUsang(teks, relative) {
  for (const [rx, nama] of KLAIM_DRAFT_USANG) {
    if (rx.test(teks)) throw new Error(`${relative}: stale claim ${nama} — module drafts are saved and restored since scripts/draft-modul.mjs (Pedoman §6.3 "Draft materi"); rewrite the sentence (the JAWABAN-PRIVAT:ANGKA-CAD comment lives in scripts/jawaban-privat.mjs — edit it there and rerun the injector)`);
  }
}

/** cyrb53 — sama dengan sidik() blok PENJAGA v3 (basis suntingan Forum di draft), ditulis ulang di sini. */
function sidikDraftModul(t) {
  let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
  const s = typeof t === "string" ? t : "";
  for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); h1 = Math.imul(h1 ^ c, 2654435761); h2 = Math.imul(h2 ^ c, 1597334677); }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507);
  h1 ^= Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507);
  h2 ^= Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return "c53:" + (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
}
function tungguMikro() { return new Promise((r) => setImmediate(r)); }
function tungguPewaktu() { return new Promise((r) => setTimeout(r, 5)); }

/**
 * BroadcastChannel tiruan (PENJAGA v5 mengumumkan hasil penilaian ke tab lain): satu "peramban" = satu toko
 * localStorage bersama; pesan (salinan JSON) sampai ke saluran lain bernama sama di toko itu, tidak ke
 * pengirimnya, secara asinkron (setImmediate), seperti peramban. (Registri di properti fungsi: fungsi ini
 * dipanggil dari await tingkat atas sebelum deklarasi const di bawahnya dijalankan.)
 */
function kanalDraftModul(toko) {
  const saluran = kanalDraftModul.saluran || (kanalDraftModul.saluran = new WeakMap());
  if (!saluran.has(toko)) saluran.set(toko, []);
  const daftar = saluran.get(toko);
  return function BroadcastChannel(nama) {
    const ch = {
      nama: String(nama), onmessage: null, terkirim: [],
      postMessage(data) {
        const salin = JSON.parse(JSON.stringify(data));
        ch.terkirim.push(salin);
        for (const lain of daftar) if (lain !== ch && lain.nama === ch.nama) setImmediate(() => { if (typeof lain.onmessage === "function") lain.onmessage({ data: salin }); });
      },
      close() {},
    };
    daftar.push(ch);
    return ch;
  };
}

/** _draftKey/_saveDraft/_loadDraft ragam halaman + _markLoaded + skrip PENJAGA di node:vm (DOM, localStorage, event tiruan). */
function sandboxDraftModul(b, opsi = {}) {
  const { modulId = "uji-modul-2", me = { nama: "UJI DRAFT", nim: DRAFT_MODUL_NIM, role: "student" }, pinHash = DRAFT_MODUL_HASH, preview = false, isi = {}, toko: tokoBersama = null } = opsi;
  const el = new Map(), pendengar = [], pendengarWin = {}, tulisan = [], hapus = [];
  // toko bersama = localStorage satu peramban untuk beberapa tab (sandbox) sekaligus.
  const toko = tokoBersama || new Map();
  for (const [k, v] of Object.entries(isi)) toko.set(k, v);
  const induk = {
    insertBefore: (n) => { n.parentNode = induk; if (n.id) el.set(n.id, n); },
    removeChild: (n) => { if (el.get(n.id) === n) el.delete(n.id); n.parentNode = null; },
  };
  const buat = (id, tagName) => { const e = { id, tagName, value: "", innerHTML: "", disabled: false, style: {}, parentNode: induk, nextSibling: null }; el.set(id, e); return e; };
  buat("gdrive-link", "INPUT");
  for (const q of ["fq1", "fq2", "fq3"]) buat("ans-" + q, "TEXTAREA");
  if (b.cad) {
    buat("nilai-c1", "INPUT"); buat("nilai-c2", "INPUT"); buat("berkas-status-c1", "DIV"); buat("berkas-status-c2", "DIV");
    for (const q of ["c1", "c2"]) Object.assign(buat("sub-" + q, "BUTTON"), { textContent: "▶ Kirim & Validasi", classList: { add() {}, remove() {} } });
  }
  else { buat("code-c1", "TEXTAREA"); buat("code-c11", "TEXTAREA"); buat("code-c15", "TEXTAREA"); }
  const document = {
    getElementById: (id) => el.get(id) || null,
    querySelectorAll: (sel) => {
      if (sel !== 'textarea[id^="code-c"], input[id^="nilai-c"]') return [];
      return [...el.values()].filter((e) => (e.tagName === "TEXTAREA" && e.id.startsWith("code-c")) || (e.tagName === "INPUT" && e.id.startsWith("nilai-c")));
    },
    addEventListener: (jenis, fn) => { if (jenis === "input") pendengar.push(fn); },
    createElement: (tag) => ({ id: "", tagName: String(tag).toUpperCase(), style: {}, textContent: "", parentNode: null, setAttribute() {} }),
  };
  // localStorage = instans Storage sandbox (PENJAGA v3 membungkus Storage.prototype.setItem sesaat).
  const penyimpan = {
    ambil: (k) => (toko.has(k) ? toko.get(k) : null),
    taruh: (k, v) => { let d = null; try { d = JSON.parse(v); } catch { d = v; } tulisan.push({ k, isi: d }); toko.set(k, v); },
    buang: (k) => { hapus.push(k); toko.delete(k); },
  };
  const ctx = { document, __penyimpan: penyimpan, console: { log() {}, warn() {}, error() {} } };
  vm.createContext(ctx);
  vm.runInContext(`var window = this;
function Storage() {}
Storage.prototype.getItem = function (k) { return __penyimpan.ambil(String(k)); };
Storage.prototype.setItem = function (k, v) { __penyimpan.taruh(String(k), String(v)); };
Storage.prototype.removeItem = function (k) { __penyimpan.buang(String(k)); };
var localStorage = new Storage();`, ctx);
  Object.assign(ctx, {
    MODUL_ID: modulId, _previewMode: preview, _sessionPinHash: pinHash, getIdentityLocal: () => me, __cfr: 0, __cfrFq1: [], __muatUlang: 0,
    location: { reload: () => { ctx.__muatUlang += 1; } },
    setTimeout: (fn, ms) => setTimeout(fn, ms), BroadcastChannel: kanalDraftModul(toko),
    addEventListener: (jenis, fn) => { (pendengarWin[jenis] = pendengarWin[jenis] || []).push(fn); },
    dispatchEvent: (ev) => { for (const fn of pendengarWin[ev.type] || []) fn(ev); return true; },
    CustomEvent: function (jenis, init) { this.type = jenis; this.detail = init && init.detail; },
  });
  // Halaman tiruan: check*Ready menyimpan draft (seperti ragam asli); kolom CAD butuh
  // compAnswered/berkasTerunggah/berkasDiServer, dan _tampilBerkas menulis kartu berkas.
  vm.runInContext(`let _firebaseStateLoaded = false;
var compAnswered = {};
${b.cad ? "window.berkasTerunggah = {};\nconst berkasDiServer = {};\nwindow._cadSudahKirim = {};\nvar compScores = {};" : ""}
function _tampilBerkas(q) { var x = window.berkasTerunggah[q], st = document.getElementById('berkas-status-' + q); if (x && st) { st.innerHTML = 'DRAF ' + x.namaBerkas; st.style.color = 'draf'; } }
function _refreshTugasBtn() {}
function checkExportReady() { _saveDraft(); }
function checkForumReady() { window.__cfr += 1; window.__cfrFq1.push(document.getElementById('ans-fq1').value); _saveDraft(); }
${b.kunci}
${b.simpan}
${b.muat}
${b.markLoadedGlobal ? b.markLoaded + "\nwindow._markLoaded = _markLoaded;" : ""}
${b.cad ? `// kirimTugas/_bukaKirimUlangCad/_parseNilai ASLI halaman; penilaian server tiruan sesudah PENJAGA (di bawah).
var SCORE_CONFIG = { COMP_HARD_POINT: 4, COMP_EZ_POINT: 2 };
window._previewGuard = function () { return false; };
window._isHardComp = function () { return false; };
window.confirm = function (t) { window.__konfirmasi = t; return true; };
window._kunciTugasCad = function () {};
function _applyModulServerResult() {}
function _handleModulServerError() {}
${b.parse}
${b.buka}
${b.kirim}` : ""}`, ctx);
  const skrip = /^<!--[^\n]*-->\n<script>\n([\s\S]*?)<\/script>\n<!--[^\n]*-->$/.exec(b.penjaga);
  if (!skrip) throw new Error("DRAFT-MODUL:PENJAGA must wrap exactly one classic <script>");
  vm.runInContext(skrip[1], ctx);
  const aksesorJs = !!Object.getOwnPropertyDescriptor(ctx, "_getJawabanSayaCallable");
  const dKirim = Object.getOwnPropertyDescriptor(ctx, "_callCheckModulAnswer");
  const aksesorKirim = !!dKirim && typeof dKirim.get === "function" && typeof dKirim.set === "function";
  // Skrip module JEMBATAN (ditunda) menugaskan callable getJawabanSaya sesudah PENJAGA.
  ctx.__jsHasil = { data: { jawaban: {}, berkas: {} } };
  vm.runInContext("window._getJawabanSayaCallable = function (p) { window.__jsTerakhir = Promise.resolve(window.__jsHasil); return window.__jsTerakhir; };", ctx);
  // Skrip module halaman menugaskan penilaian (checkModulAnswer tiruan) sesudah PENJAGA: hasil __hasilKirim,
  // galat __galatKirim (ditolak/tak pasti), atau __tundaKirim (respons tidak pernah datang).
  vm.runInContext(`var __kirimAsli = function (q, n) {
  window.__dikirim = [q, n];
  window.__janjiKirim = window.__tundaKirim ? new Promise(function (r) { window.__selesaikanKirim = r; }) : window.__galatKirim ? Promise.reject(window.__galatKirim) : Promise.resolve(window.__hasilKirim);
  return window.__janjiKirim;
};
window._callCheckModulAnswer = __kirimAsli;`, ctx);
  if (!b.markLoadedGlobal) vm.runInContext(`window.__markLoaded = (function () {\n${b.markLoaded}\n  return _markLoaded;\n})();`, ctx);
  const jalan = (s) => vm.runInContext(s, ctx);
  const s = {
    ctx, el, tulisan, hapus, toko, jalan, aksesorJs, aksesorKirim,
    // Akhir _loadScoredQuestions (sukses): marker & kode ledger sudah diterapkan.
    markLoaded: () => jalan(b.markLoadedGlobal ? "if (typeof window._loadDraft === 'function') window._loadDraft(); window._markLoaded();" : "window.__markLoaded();"),
    // Jaring 10 detik halaman ber-_markLoaded const (tanpa _loadDraft).
    jaring: () => jalan("if (!_firebaseStateLoaded) { _firebaseStateLoaded = true; checkExportReady(); checkForumReady(); }"),
    ketik: (id, v) => { const e = el.get(id); e.value = v; for (const fn of pendengar) fn({ target: e }); },
    nilai: (id) => (el.get(id) || { value: null }).value,
    // terapkanProgres PROGRES-MODUL (getModulProgress menerima NIM + hash PIN sesi ini):
    // textarea kosong diisi forum server, checkForumReady, lalu event {ok:true}.
    terapkan: (forum) => {
      for (const q of ["fq1", "fq2", "fq3"]) { const t = el.get("ans-" + q); if (!t.value && typeof forum[q] === "string" && forum[q]) t.value = forum[q]; }
      jalan("checkForumReady();");
      ctx.dispatchEvent(new ctx.CustomEvent("progres-modul:diterapkan", { detail: { ok: true, progres: { forum } } }));
    },
    // getModulProgress ditolak/gagal (PIN salah, galat sementara): event {ok:false}.
    gagalProgres: () => ctx.dispatchEvent(new ctx.CustomEvent("progres-modul:diterapkan", { detail: { ok: false } })),
    tersimpan: (jawaban) => ctx.dispatchEvent(new ctx.CustomEvent("progres-modul:forum-tersimpan", { detail: { jawaban } })),
    draft: (k) => { const v = toko.get(k); return v ? JSON.parse(v) : null; },
    catatan: (q) => el.has("dm-catatan-" + q),
    // getJawabanSaya (JEMBATAN) untuk NIM + hash PIN sesi ini (atau p) selesai sukses.
    js: async (p) => { const r = await ctx._getJawabanSayaCallable(p || { nim: me && me.nim, pinHash: ctx._sessionPinHash, modulId }); await tungguMikro(); return r; },
    // Semua nilai localStorage (untuk pemeriksaan privasi).
    semua: () => [...toko.entries()].map(([k, v]) => k + "=" + v).join("\n"),
  };
  // Sesi siap: data Firebase sesi ini dimuat (_markLoaded) DAN diterima server (progres).
  s.siap = (forum = {}) => { s.markLoaded(); s.terapkan(forum); };
  return s;
}

async function ujiPerilakuDraftModul(b, label) {
  const gagal = (m) => { throw new Error(`${label}: draft ${m}${SARAN_DRAFT_MODUL}`); };
  const K = `draft_modul_uji-modul-2_${DRAFT_MODUL_NIM}`;
  const DRIVE = "https://drive.google.com/drive/folders/UJI-DRAFT";
  const kode = b.tanpaKode ? {} : (b.cad ? { c1: "12,5", c2: "7" } : { c1: "print(1)", c11: "print(11)" });
  const SHA_T1 = "ab12c1" + "0".repeat(58);
  const META_T1 = { namaBerkas: "uji-t1.FCStd", size: 2048, sha256: SHA_T1, uploadedAt: "2026-09-29T01:00:00.000Z", versi: 1 };
  const draft = (fq, tambah = {}) => JSON.stringify(Object.assign({ gdrive: DRIVE, fq1: fq[0], fq2: fq[1], fq3: fq[2], code: kode, savedAt: "2026-09-29T00:00:00.000Z" },
    b.cad ? { berkas: { c1: META_T1 } } : {}, tambah));
  // Draft tanpa forumBasis (dibuat tangan): dipulihkan hanya bila server belum punya catatan forum.
  const simpanan = draft(["draf satu", "draf dua", ""]);
  const kolomKode = b.tanpaKode ? [] : (b.cad ? ["nilai-c1", "nilai-c2"] : ["code-c1", "code-c11"]);
  const harapKode = b.tanpaKode ? [] : (b.cad ? ["12,5", "7"] : ["print(1)", "print(11)"]);
  const isian = (s) => [s.nilai("gdrive-link"), s.nilai("ans-fq1"), s.nilai("ans-fq2"), ...kolomKode.map((id) => s.nilai(id))];
  const harap = JSON.stringify([DRIVE, "draf satu", "draf dua", ...harapKode]);
  const hilang = (w) => w.k === K && (w.isi.fq1 !== "draf satu" || w.isi.gdrive !== DRIVE || (!b.tanpaKode && JSON.stringify(w.isi.code) !== JSON.stringify(kode)));
  const kosong = (s) => !s.jalan("window._draftSudahDimuat()") && !isian(s).some(Boolean);

  // Kunci per modul + NIM, terjangkau dari skrip klasik.
  let s = sandboxDraftModul(b, { isi: { [K]: simpanan } });
  // Pembungkus getJawabanSaya hanya di halaman bertugas berkas; janji callable diteruskan apa adanya.
  if (s.aksesorJs !== !!b.cad) gagal(`getJawabanSaya accessor must be installed exactly on file-task (CAD) pages (installed=${s.aksesorJs})`);
  if (b.cad) {
    const janji = s.ctx._getJawabanSayaCallable({ nim: DRAFT_MODUL_NIM, pinHash: DRAFT_MODUL_HASH, modulId: "uji-modul-2" });
    if (janji !== s.ctx.__jsTerakhir || (await janji) !== s.ctx.__jsHasil) gagal("the getJawabanSaya wrapper must return the callable's own promise unchanged (ledger result untouched)");
    s = sandboxDraftModul(b, { isi: { [K]: simpanan } });
  }
  // v5: penilaian (checkModulAnswer) dibungkus lewat accessor di SEMUA halaman; janjinya diteruskan apa adanya,
  // soal non-kode (PG) dilewatkan tanpa apa pun, dan penugasan ulang tidak membungkus dua kali.
  if (!s.aksesorKirim) gagal("the _callCheckModulAnswer accessor (grading wrapper) must be installed on every module page");
  if (s.ctx._callCheckModulAnswer === s.ctx.__kirimAsli || typeof s.ctx._callCheckModulAnswer !== "function") gagal("the grading callable assigned by the module script (after PENJAGA) was not wrapped");
  {
    const t = sandboxDraftModul(b, { toko: new Map() });
    t.ctx.__hasilKirim = { correct: true, status: "correct" };
    const n0 = t.tulisan.length;
    const j1 = t.ctx._callCheckModulAnswer("mc1", "A");
    if (j1 !== t.ctx.__janjiKirim || (await j1) !== t.ctx.__hasilKirim || t.tulisan.length !== n0) gagal("the grading wrapper must pass a non-code question (mc1) through untouched, returning the callable's own promise");
    const j2 = t.ctx._callCheckModulAnswer("c1", 42, "print(42)");
    if (j2 !== t.ctx.__janjiKirim || (await j2) !== t.ctx.__hasilKirim) gagal("the grading wrapper must return the callable's own promise unchanged (server result untouched)");
    const w = t.ctx._callCheckModulAnswer;
    t.ctx._callCheckModulAnswer = w;
    if (t.ctx._callCheckModulAnswer !== w) gagal("re-assigning the wrapped grading callable wrapped it twice");
  }
  if (s.jalan("_draftKey()") !== K) gagal(`key must be draft_modul_<window.MODUL_ID>_<NIM>, got ${JSON.stringify(s.jalan("_draftKey()"))}`);
  // Sebelum data Firebase: tidak ada tulisan (dulu check*Ready menimpa draft dengan kolom kosong),
  // juga bila server sudah menerima sesi (progres diterapkan lebih dulu).
  s.jalan("_saveDraft(); _loadDraft(); checkExportReady(); checkForumReady();");
  s.terapkan({});
  if (s.tulisan.some((w) => w.k === K) || s.hapus.length || !kosong(s)) gagal("written/loaded before the Firebase state was loaded (progress applied first)");
  if (!b.markLoadedGlobal) {
    // Jaring 10 detik (Firebase menggantung) bukan tanda siap.
    s.jaring();
    if (s.tulisan.some((w) => w.k === K) || isian(s).some(Boolean)) gagal("the 10-second safety net loaded or wrote the draft");
  }
  // Kolom yang sudah terisi dari server saat _markLoaded (kode ledger, angka kiriman terakhir):
  // draft tidak menimpanya, dan isinya tidak masuk draft (bukan ketikan mahasiswa).
  if (!b.tanpaKode) s.el.get(kolomKode[0]).value = "LEDGER";
  s.markLoaded();
  const pulih = isian(s);
  if (!b.tanpaKode && pulih[3] !== "LEDGER") gagal(`covered the ledger code/number of a graded question: ${JSON.stringify(pulih[3])}`);
  if (JSON.stringify(pulih.slice(0, 3).concat(b.tanpaKode ? [] : pulih.slice(4))) !== JSON.stringify(JSON.parse(harap).slice(0, 3).concat(harapKode.slice(1)))) gagal(`not restored after _markLoaded: ${JSON.stringify(pulih)}`);
  if (!s.jalan("window._draftSudahDimuat()")) gagal("not marked loaded after _markLoaded");
  const tulisK = s.tulisan.filter((w) => w.k === K);
  if (tulisK.length < 1 || tulisK.length > 4) gagal(`one load wrote ${tulisK.length}x (load not marked before the original _loadDraft?)`);
  if (s.tulisan.some((w) => w.k !== K) || tulisK.some((w) => w.isi.fq1 !== "draf satu" || w.isi.gdrive !== DRIVE)) gagal("a write lost the restored draft (or wrote another key)");
  if (!b.tanpaKode && (s.draft(K).code[kolomKode[0].replace(/^[a-z]+-/, "")] !== harapKode[0] || /LEDGER/.test(s.semua()))) {
    gagal(`a value the student did not type (ledger/server fill) went into the draft: ${JSON.stringify(s.draft(K).code)}`);
  }
  if (b.cad && (s.ctx.berkasTerunggah.c1 || s.el.get("berkas-status-c1").innerHTML)) gagal("CAD draft file metadata shown before getJawabanSaya of this session finished");
  if (b.cad && !(s.draft(K).berkas || {}).c1) gagal("CAD draft file metadata held back before getJawabanSaya was dropped from the stored draft");
  // Ketikan tersimpan — termasuk kolom kode tanpa oninput (lewat pendengar input); kolom lain tidak.
  let n0 = s.tulisan.length;
  s.ketik("gdrive-link", DRIVE + "-BARU");
  if (!b.tanpaKode && !b.cad) s.ketik("code-c15", "print(15)");
  if (b.cad) s.ketik("nilai-c2", "8");
  const akhir = s.draft(K);
  if (s.tulisan.length === n0 || akhir.gdrive !== DRIVE + "-BARU" || (!b.tanpaKode && !b.cad && akhir.code.c15 !== "print(15)") || (b.cad && akhir.code.c2 !== "8")) gagal("typing into a Drive/code/number field is not saved");
  if (b.cad && !(akhir.berkas || {}).c1) gagal("held-back CAD file metadata lost on the next save");
  n0 = s.tulisan.length;
  s.el.set("vPin", { id: "vPin", tagName: "INPUT", value: "" });
  s.ketik("vPin", "123456");
  if (s.tulisan.length !== n0) gagal("saved on input into a non-draft field");
  if (b.cad) {
    // getJawabanSaya sesi ini selesai (server tanpa berkas tugas itu) → _markLoaded berikutnya memasangnya.
    await s.js();
    s.markLoaded();
    if (!(s.ctx.berkasTerunggah.c1 && s.ctx.berkasTerunggah.c1.namaBerkas === "uji-t1.FCStd") || s.el.get("berkas-status-c1").innerHTML !== "DRAF uji-t1.FCStd") {
      gagal("CAD upload metadata not restored once getJawabanSaya finished without a server file");
    }
  }

  // Sesi belum DITERIMA SERVER (progres ditolak/gagal, mis. hash PIN basi milik NIM lain
  // sesudah Keluar): _markLoaded saja tidak memuat maupun menulis draft.
  s = sandboxDraftModul(b, { isi: { [K]: simpanan } });
  s.markLoaded();
  s.gagalProgres();
  s.jalan("checkExportReady(); checkForumReady(); _saveDraft();");
  s.ketik("gdrive-link", "ketik");
  if (s.tulisan.length || s.jalan("window._draftSudahDimuat()") || s.nilai("ans-fq1") || s.nilai("gdrive-link") !== "ketik") gagal("loaded/written before the server accepted this session (progres-modul:diterapkan ok)");
  s.terapkan({});
  if (s.nilai("ans-fq1") !== "draf satu" || s.draft(K).gdrive !== "ketik") gagal("not restored (or the typing before loading lost) once the server accepted the session");
  // Penerimaan server terikat hash PIN sesi: sesudah hash berganti (hash basi/lain),
  // _markLoaded dengan hash itu tidak memuat draft sampai server menerima hash itu.
  s = sandboxDraftModul(b, { isi: { [K]: simpanan } });
  s.terapkan({});
  s.ctx._sessionPinHash = "d".repeat(64);
  s.markLoaded();
  if (s.tulisan.some((w) => w.k === K) || !kosong(s)) gagal("server acceptance of one PIN-session hash was reused for another hash");
  s.terapkan({});
  if (s.nilai("ans-fq1") !== "draf satu") gagal("not restored after the server accepted the new PIN-session hash");

  // Kode/angka ledger soal yang sudah dinilai datang terlambat (getJawabanSaya > batas tunggu):
  // saat _markLoaded kolomnya masih kosong tetapi compAnswered sudah true — draft tidak mengisinya,
  // dan draft tersimpan tidak lagi membawa kode/angka maupun metadata berkas soal itu.
  if (!b.tanpaKode) {
    s = sandboxDraftModul(b, { isi: { [K]: simpanan } });
    s.jalan(`compAnswered.c1 = true;`);
    if (b.cad) await s.js();
    s.siap();
    const sisa = kolomKode.slice(1).map((id) => s.nilai(id));
    if (s.nilai(kolomKode[0]) !== "") gagal(`filled a graded question's code/number from the draft before the late ledger code: ${JSON.stringify(s.nilai(kolomKode[0]))}`);
    if (JSON.stringify(sisa) !== JSON.stringify(harapKode.slice(1))) gagal("not restored into the ungraded code/number fields next to a graded one");
    s.el.get(kolomKode[0]).value = "LEDGER-TERLAMBAT";
    s.jalan("checkExportReady();");
    const w = s.draft(K);
    if ((w.code && w.code.c1) || /LEDGER-TERLAMBAT/.test(s.semua())) gagal("the saved draft still carries the graded question's code/number");
    if (b.cad && ((w.berkas || {}).c1 || s.ctx.berkasTerunggah.c1)) gagal("the saved draft still carries the graded CAD task's file metadata");
  }
  // Simpanan pertama (checkExportReady di _markLoaded, sebelum _loadDraft) memuat draft lebih dulu.
  s = sandboxDraftModul(b, { isi: { [K]: simpanan } });
  s.siap();
  if (JSON.stringify(isian(s)) !== harap || s.tulisan.some(hilang)) gagal("a save before _loadDraft overwrote the stored draft");
  // Firebase dimuat SEBELUM kunci ada (tab baru sebelum PIN): sesudah PIN draft baru dimuat
  // pada _markLoaded berikutnya (sesudah kode ledger diterapkan), walau progres lebih dulu.
  s = sandboxDraftModul(b, { pinHash: null, isi: { [K]: simpanan } });
  s.markLoaded();
  s.ctx._sessionPinHash = DRAFT_MODUL_HASH;
  s.jalan("checkExportReady(); checkForumReady();");
  s.terapkan({});
  if (s.tulisan.some((w) => w.k === K) || !kosong(s)) {
    gagal("loaded/written before the Firebase state of this key (identity + PIN session) was restored");
  }
  s.markLoaded();
  if (JSON.stringify(isian(s)) !== harap) gagal("not restored after the keyed _markLoaded");
  if (b.markLoadedGlobal) {
    // Ragam _markLoaded global: jalur tanpa record/gagal hanya memanggil window._markLoaded().
    s = sandboxDraftModul(b, { isi: { [K]: simpanan } });
    s.jalan("window._loadDraft();");
    s.terapkan({});
    if (s.tulisan.some((w) => w.k === K) || s.jalan("window._draftSudahDimuat()")) gagal("loaded by _loadDraft() before _markLoaded set _firebaseStateLoaded");
    s.jalan("window._markLoaded();");
    if (JSON.stringify(isian(s)) !== harap) gagal("not restored on the global _markLoaded path without _loadDraft (no RTDB record / error)");
  }
  // Dua modul: draft modul lain tidak dipulihkan; ketikan masuk kuncinya sendiri.
  s = sandboxDraftModul(b, { modulId: "uji-modul-3", isi: { [K]: simpanan } });
  s.siap();
  if (isian(s).some(Boolean)) gagal("of another module was restored");
  s.ketik("gdrive-link", "lain");
  if (s.toko.get(K) !== simpanan || !s.toko.has(`draft_modul_uji-modul-3_${DRAFT_MODUL_NIM}`)) gagal("is not kept apart per MODUL_ID");
  // NIM berganti tanpa muat ulang (logout paksa, lalu NIM lain masuk di tab yang sama):
  // tidak ada tulisan ke kunci baru; pada _markLoaded / progres NIM baru kolom draft
  // dikosongkan dan halaman dimuat ulang (isian NIM lama tidak digabung ke draft NIM baru).
  const K2 = `draft_modul_uji-modul-2_41300000190`;
  const LAIN = { nama: "UJI LAIN", nim: "41300000190", role: "student" };
  for (const [nama, jalur] of [["_markLoaded", (x) => x.siap()], ["progress applied first", (x) => { x.terapkan({}); x.markLoaded(); }]]) {
    s = sandboxDraftModul(b, { isi: { [K]: simpanan } });
    s.siap();
    s.ketik("gdrive-link", "MILIK-A");
    s.ctx.getIdentityLocal = () => LAIN;
    n0 = s.tulisan.length;
    s.jalan("checkExportReady(); checkForumReady();");
    if (s.tulisan.length !== n0) gagal("wrote the previous student's fields into the new NIM's key before its _markLoaded");
    jalur(s);
    if (s.toko.has(K2) || s.ctx.__muatUlang !== 1 || isian(s).some(Boolean)) {
      gagal(`merged the previous student's fields after the NIM changed without a reload (${nama}): K2 written=${s.toko.has(K2)}, reloads=${s.ctx.__muatUlang}, fields=${JSON.stringify(isian(s))}`);
    }
    if (s.draft(K).gdrive !== "MILIK-A") gagal("lost the previous student's own draft when the NIM changed");
  }
  // NIM lama tanpa draft termuat (tanpa sesi PIN) tetapi datanya sudah diterapkan (_markLoaded).
  s = sandboxDraftModul(b, { pinHash: null, isi: {} });
  s.markLoaded();
  s.ketik("gdrive-link", "KETIK-TANPA-PIN");
  s.ctx.getIdentityLocal = () => LAIN;
  s.ctx._sessionPinHash = DRAFT_MODUL_HASH;
  s.siap();
  if (s.toko.has(K2) || s.ctx.__muatUlang !== 1) gagal("merged fields typed under another NIM (no PIN session) into the new NIM's draft");
  // Tanpa kunci: dosen, tamu, Mode Preview, tanpa sesi PIN, tanpa MODUL_ID, tanpa NIM, tanpa peran.
  for (const [nama, o] of [
    ["lecturer", { me: { nama: "Dedik Romahadi", nim: "DOSEN", role: "dosen" } }], ["guest", { me: null }], ["Preview mode", { preview: true }],
    ["no PIN session", { pinHash: null }], ["no MODUL_ID", { modulId: null }], ["no NIM", { me: { nama: "UJI", role: "student" } }],
    ["no role", { me: { nama: "UJI", nim: DRAFT_MODUL_NIM } }],
  ]) {
    s = sandboxDraftModul(b, { ...o, isi: { [K]: simpanan } });
    s.siap();
    s.jalan("checkExportReady(); _saveDraft();");
    const dipulihkan = isian(s).some(Boolean);
    s.ketik("gdrive-link", "x");
    s.tersimpan({ fq1: "a", fq2: "b", fq3: "c" });
    if (s.jalan("_draftKey()") !== null || s.tulisan.length || s.hapus.length || dipulihkan) gagal(`must stay off for ${nama} (null key, no read/write)`);
  }

  // ── Privasi (v3): draft hanya isian yang belum dinilai/terkirim; tanpa teks server ──
  const S = { fq1: "server satu", fq2: "server dua", fq3: "" };
  // (P1) Draft gaya v2 (teks Forum = teks server, salinan _sinkron berisi teks server, kode soal
  //      yang kini dinilai): sesudah muat tidak ada kode dinilai, teks server, maupun _sinkron.
  s = sandboxDraftModul(b, { isi: { [K]: draft([S.fq1, S.fq2, ""], { code: Object.assign({}, kode, b.tanpaKode ? {} : { c1: "RAHASIA-DINILAI" }) }), [K + "_sinkron"]: JSON.stringify(S) } });
  if (!b.tanpaKode) s.jalan("compAnswered.c1 = true;");
  s.siap(S);
  if (/server satu|server dua|RAHASIA-DINILAI/.test(s.semua()) || s.toko.has(K + "_sinkron")) gagal(`localStorage still holds server forum text, the v2 synced copy, or a graded answer after loading: ${s.semua().slice(0, 300)}`);
  if (s.nilai("ans-fq1") !== "server satu" || s.nilai("ans-fq2") !== "server dua") gagal("server forum text not kept in the textareas");
  if (s.draft(K).gdrive !== DRIVE) gagal("the student's own Drive link was dropped while filtering");
  // (P2) Draft yang tidak berisi apa pun sesudah disaring dihapus.
  s = sandboxDraftModul(b, { isi: { [K]: JSON.stringify({ gdrive: "", fq1: S.fq1, fq2: "", fq3: "", code: {}, savedAt: "2026-09-29T00:00:00.000Z" }) } });
  s.siap(S);
  if (s.toko.has(K)) gagal(`a draft left with nothing unsent was kept: ${s.toko.get(K)}`);
  // (P3) Kolom yang diisi server/halaman (bukan ketikan) tidak masuk draft; sesudah diketik masuk.
  if (!b.tanpaKode) {
    const id = kolomKode[1], q = id.replace(/^[a-z]+-/, "");
    s = sandboxDraftModul(b, { isi: { [K]: simpanan } });
    s.siap();
    s.el.get(id).value = "ISI-SERVER";   // mis. angka kiriman terakhir tugas yang dibuka lagi (ANGKA-CAD)
    s.jalan("checkExportReady();");
    if (s.draft(K).code[q] !== harapKode[1] || /ISI-SERVER/.test(s.semua())) gagal(`a field filled by the page (not typed) replaced the stored draft value: ${JSON.stringify(s.draft(K).code)}`);
    s.ketik(id, "KETIKAN");
    if (s.draft(K).code[q] !== "KETIKAN") gagal("a typed field was not saved");
    s.ketik(id, "");
    if (q in s.draft(K).code) gagal("a field the student emptied came back from the stored draft");
  }
  // (P4) Teks Forum yang sudah terkirim keluar dari draft (juga sesudah muat ulang).
  const T4 = new Map();
  s = sandboxDraftModul(b, { toko: T4 });
  s.siap(S);
  s.ketik("ans-fq1", "suntingan terkirim");
  if (s.draft(K).fq1 !== "suntingan terkirim" || (s.draft(K).forumBasis || {}).fq1 !== sidikDraftModul(S.fq1)) gagal(`an unsent forum edit must be saved with the hash of the server text it was made on: ${JSON.stringify(s.draft(K))}`);
  s.tersimpan({ fq1: "suntingan terkirim", fq2: S.fq2, fq3: "" });
  if (s.toko.has(K) && /suntingan terkirim/.test(s.toko.get(K))) gagal("a forum answer already sent stays in the draft");
  s.ketik("gdrive-link", DRIVE);
  if (/suntingan terkirim|server satu|server dua/.test(s.semua())) gagal("a later save brought sent/server forum text back into the draft");

  // ── Forum: gabung 3-arah (draft, sidik basis server, teks server) ──
  const dasar = (fq, basis) => draft(fq, { forumBasis: basis });
  // (F1) Progres lebih dulu. fq1 disunting di atas teks server yang masih sama (belum terkirim) →
  //      draft; fq2 disunting di atas teks server lama (server berubah di tempat lain) → server +
  //      catatan; draft tersimpan tanpa suntingan fq2 dan tanpa teks server.
  s = sandboxDraftModul(b, { isi: { [K]: dasar(["draf satu", "draf dua", ""], { fq1: sidikDraftModul(S.fq1), fq2: sidikDraftModul("server dua lama") }) } });
  s.terapkan(S);
  s.markLoaded();
  if (s.nilai("ans-fq1") !== "draf satu" || s.nilai("ans-fq2") !== "server dua") gagal(`3-way merge (progress first): expected [draf satu, server dua], got ${JSON.stringify([s.nilai("ans-fq1"), s.nilai("ans-fq2")])}`);
  if (!s.catatan("fq2") || s.catatan("fq1")) gagal("the answer whose draft lost to a newer server text must show the note (and only that one)");
  // checkForumReady sesudah penyelarasan: PROGRES-MODUL menjadwalkan kiriman dengan teks draft.
  if (s.ctx.__cfrFq1[s.ctx.__cfrFq1.length - 1] !== "draf satu") gagal("an unsent forum draft restored over the server text must re-run checkForumReady (so PROGRES-MODUL sends it)");
  if (s.draft(K).fq1 !== "draf satu" || s.draft(K).fq2 || (s.draft(K).forumBasis || {}).fq1 !== sidikDraftModul(S.fq1)) gagal(`after merging, the draft must keep only the unsent edit (with its base hash): ${JSON.stringify(s.draft(K))}`);
  s.ketik("ans-fq2", "ketik lagi");
  if (s.catatan("fq2")) gagal("the note must disappear once that answer is typed again");
  // (F2) Dua perangkat: draft lama perangkat 1 yang belum terkirim (basis = teks server lama) vs
  //      suntingan lebih baru perangkat 2 di server → server menang, tanpa jadwal kirim teks lama;
  //      muat ulang berikutnya tetap teks server (draft lama sudah dibuang).
  const T2 = new Map();
  const S0 = { fq1: "awal satu", fq2: "awal dua", fq3: "awal tiga" };
  const BARU = { fq1: "baru dari perangkat lain", fq2: "awal dua", fq3: "awal tiga" };
  s = sandboxDraftModul(b, { toko: T2, isi: { [K]: dasar(["lama belum terkirim", "", ""], { fq1: sidikDraftModul(S0.fq1) }) } });
  s.siap(BARU);
  if (s.nilai("ans-fq1") !== BARU.fq1 || s.ctx.__cfrFq1.includes("lama belum terkirim") || !s.catatan("fq1")) {
    gagal(`two devices: an old unsent draft beat the newer server text (fq1=${JSON.stringify(s.nilai("ans-fq1"))}, checked=${JSON.stringify(s.ctx.__cfrFq1)}, note=${s.catatan("fq1")})`);
  }
  if (/lama belum terkirim/.test(s.semua())) gagal("two devices: the old unsent draft was kept after the server won");
  s = sandboxDraftModul(b, { toko: T2 });
  s.siap(BARU);
  if (s.nilai("ans-fq1") !== BARU.fq1) gagal("two devices: the old draft came back on the next reload");
  // (F3) Perangkat yang sama, server belum berubah: suntingan belum terkirim dipulihkan; sesudah
  //      terkirim keluar dari draft, dan muat ulang berikutnya tidak memulihkannya lagi.
  const T3 = new Map();
  s = sandboxDraftModul(b, { toko: T3, isi: { [K]: dasar(["belum terkirim", "", ""], { fq1: sidikDraftModul(S0.fq1) }) } });
  s.siap(S0);
  if (s.nilai("ans-fq1") !== "belum terkirim" || s.ctx.__cfrFq1[s.ctx.__cfrFq1.length - 1] !== "belum terkirim" || s.catatan("fq1")) gagal("same device: an unsent edit on an unchanged server text was not restored and re-checked");
  s.tersimpan({ fq1: "belum terkirim", fq2: S0.fq2, fq3: S0.fq3 });
  s.ketik("gdrive-link", DRIVE + "-3");
  if (/belum terkirim|awal satu|awal dua/.test(s.semua())) gagal("same device: the sent edit (or server text) stayed in the draft");
  s = sandboxDraftModul(b, { toko: T3 });
  s.siap({ fq1: "belum terkirim", fq2: S0.fq2, fq3: S0.fq3 });
  if (s.nilai("ans-fq1") !== "belum terkirim" || s.nilai("gdrive-link") !== DRIVE + "-3" || s.catatan("fq1") || /belum terkirim/.test(s.semua())) gagal("same device: reload after the send restored the edit again (or kept it in the draft)");
  // (F4) Draft tanpa basis (dibuat tangan): belum terkirim hanya bila server belum punya catatan forum.
  s = sandboxDraftModul(b, { isi: { [K]: simpanan } });
  s.siap({});
  if (s.nilai("ans-fq1") !== "draf satu" || s.nilai("ans-fq2") !== "draf dua") gagal("an unsent draft without base hash was dropped although the server has no forum record");
  s = sandboxDraftModul(b, { isi: { [K]: simpanan } });
  s.siap(S);
  if (s.nilai("ans-fq1") !== "server satu" || s.nilai("ans-fq2") !== "server dua" || /draf satu/.test(s.semua())) gagal("a draft without base hash beat an existing server forum record");
  // (F5) Textarea yang sudah diketik sebelum draft dimuat tidak disentuh (server menang maupun
  //      suntingan belum terkirim); ketikan itu tersimpan dengan basis teks server.
  for (const [nama, basis] of [["stale draft", null], ["unsent draft", { fq1: sidikDraftModul("server lain") }]]) {
    s = sandboxDraftModul(b, { isi: { [K]: basis ? dasar(["draf satu", "draf dua", ""], basis) : simpanan } });
    s.markLoaded();
    s.ketik("ans-fq1", "ketikan baru");
    s.terapkan({ fq1: "server lain", fq2: "server lain", fq3: "" });
    if (s.nilai("ans-fq1") !== "ketikan baru" || s.nilai("ans-fq2") !== "server lain") gagal(`a textarea the student already edited was overwritten, or a stale one kept (${nama}): ${JSON.stringify([s.nilai("ans-fq1"), s.nilai("ans-fq2")])}`);
    if (s.draft(K).fq1 !== "ketikan baru" || (s.draft(K).forumBasis || {}).fq1 !== sidikDraftModul("server lain")) gagal(`the typing made before the draft loaded was not saved with its base hash (${nama})`);
  }
  // (F6) Diselaraskan sekali per kunci; kiriman sukses melepas tanda suntingan.
  s.tersimpan({ fq1: "ketikan baru", fq2: "server lain", fq3: "" });
  s.terapkan({ fq1: "x", fq2: "y", fq3: "z" });
  s.markLoaded();
  if (s.nilai("ans-fq1") !== "ketikan baru") gagal("reconciled more than once per key");
  // (F7) Tanpa kunci (dosen/Preview/tanpa PIN): event tidak menulis apa pun.
  s = sandboxDraftModul(b, { preview: true, isi: { [K]: simpanan } });
  s.terapkan(S); s.tersimpan(S);
  if (s.tulisan.length || s.hapus.length) gagal("forum events wrote draft data without a key");
  // (F8) Jawaban yang di server sengaja DIKOSONGKAN di perangkat lain menang atas suntingan lama;
  //      suntingan yang dibuat di atas jawaban kosong (server masih kosong) tetap belum terkirim.
  const KOSONG2 = { fq1: "srv satu", fq2: "", fq3: "srv tiga" };
  const T8k = new Map();
  s = sandboxDraftModul(b, { toko: T8k, isi: { [K]: dasar(["", "lama dua", ""], { fq2: sidikDraftModul("srv dua lama") }) } });
  s.siap(KOSONG2);
  if (s.nilai("ans-fq2") !== "" || /lama dua/.test(s.semua())) gagal(`an answer cleared on the server was brought back from an old draft: ${JSON.stringify(s.nilai("ans-fq2"))}`);
  s = sandboxDraftModul(b, { toko: T8k });
  s.siap(KOSONG2);
  if (s.nilai("ans-fq2") !== "") gagal("the server-cleared answer came back on the next reload");
  s = sandboxDraftModul(b, { isi: { [K]: dasar(["", "baru dua", ""], { fq2: sidikDraftModul("") }) } });
  s.siap(KOSONG2);
  if (s.nilai("ans-fq2") !== "baru dua") gagal("an unsent edit made on an empty server answer was dropped");
  // (F9) Dua tab modul yang sama (localStorage bersama). (a) Tab B menyunting & mengirim fq1; tab A
  //      yang masih memuat teks lama hanya menyimpan kolom lain: teks lama A tidak masuk draft, dan
  //      A yang dimuat ulang memakai teks server. (b) Suntingan B belum terkirim: simpanan kolom
  //      lain di tab A mempertahankannya (dengan basisnya).
  const T9 = new Map();
  const tA = sandboxDraftModul(b, { toko: T9 }), tB = sandboxDraftModul(b, { toko: T9 });
  tA.siap(S0); tB.siap(S0);
  tB.ketik("ans-fq1", "baru B");
  tB.tersimpan({ fq1: "baru B", fq2: "awal dua", fq3: "awal tiga" });
  tA.ketik("gdrive-link", DRIVE + "-A");
  tA.jalan("checkExportReady();");
  if (/awal satu|baru B/.test(tA.semua()) || tA.draft(K).gdrive !== DRIVE + "-A") gagal(`a save in a second tab still showing old forum text put forum text into the draft: ${tA.semua().slice(0, 200)}`);
  const tC = sandboxDraftModul(b, { toko: T9 });
  tC.siap({ fq1: "baru B", fq2: "awal dua", fq3: "awal tiga" });
  if (tC.nilai("ans-fq1") !== "baru B" || tC.nilai("gdrive-link") !== DRIVE + "-A") gagal(`reloading the stale tab restored its old forum text: ${JSON.stringify(tC.nilai("ans-fq1"))}`);
  const T9b = new Map();
  const uA = sandboxDraftModul(b, { toko: T9b }), uB = sandboxDraftModul(b, { toko: T9b });
  uA.siap(S0); uB.siap(S0);
  uB.ketik("ans-fq1", "B belum terkirim");
  uA.ketik("gdrive-link", DRIVE + "-A");
  if (uA.draft(K).fq1 !== "B belum terkirim" || (uA.draft(K).forumBasis || {}).fq1 !== sidikDraftModul(S0.fq1)) gagal(`a save in another tab dropped an unsent edit from this browser: ${JSON.stringify(uA.draft(K))}`);
  // (F10) Sesudah kiriman sukses, tanda "disunting di tab ini" dilepas: suntingan tab lain yang lebih
  //       baru tidak ditimpa simpanan kolom lain dari tab yang sudah mengirim.
  const T10 = new Map();
  const vA = sandboxDraftModul(b, { toko: T10 }), vB = sandboxDraftModul(b, { toko: T10 });
  vA.siap(S0); vB.siap(S0);
  vA.ketik("ans-fq1", "teks A");
  vA.tersimpan({ fq1: "teks A", fq2: "awal dua", fq3: "awal tiga" });
  vB.ketik("ans-fq1", "teks B lebih baru");
  vA.ketik("gdrive-link", DRIVE + "-A");
  if (vA.draft(K).fq1 !== "teks B lebih baru") gagal(`a tab whose forum edit was already sent overwrote a newer edit from another tab: ${JSON.stringify(vA.draft(K).fq1)}`);

  // ── CAD: metadata berkas draft hanya sesudah getJawabanSaya sesi ini, dan kalah dari server ──
  if (b.cad) {
    const RINGKAS = (nama, sha) => `📎 ${nama} · 4.0 KB · SHA-256 ${sha.slice(0, 16)}… · 2026-09-28T02:00:00.000Z`;
    // (C1) getJawabanSaya lambat (belum selesai saat draft dimuat): metadata draft ditahan — kartu,
    //      konfirmasi kirim (berkasTerunggah), dan ekspor tidak menyebutnya; tetap tersimpan.
    s = sandboxDraftModul(b, { isi: { [K]: simpanan } });
    s.el.get("berkas-status-c1").innerHTML = "Belum ada berkas terunggah.";
    s.siap();
    if (s.ctx.berkasTerunggah.c1 || s.el.get("berkas-status-c1").innerHTML !== "Belum ada berkas terunggah.") gagal("draft file metadata used while getJawabanSaya was still pending");
    s.ketik("nilai-c2", "9");
    if (!(s.draft(K).berkas || {}).c1) gagal("held-back draft file metadata dropped from the stored draft while getJawabanSaya was pending");
    // (C4) Hasilnya datang terlambat: server punya berkas lain → ringkasan server menang, metadata
    //      draft dibuang (juga dari draft tersimpan).
    s.jalan("berkasDiServer.c1 = true;");
    s.el.get("berkas-status-c1").innerHTML = RINGKAS("baru-v2.FCStd", "ab12c20000000000");
    await s.js();
    s.markLoaded();
    if (s.ctx.berkasTerunggah.c1 || !/baru-v2/.test(s.el.get("berkas-status-c1").innerHTML) || (s.draft(K).berkas || {}).c1) {
      gagal(`stale draft file metadata used after a late server summary with another file: ${JSON.stringify([s.ctx.berkasTerunggah.c1 && s.ctx.berkasTerunggah.c1.namaBerkas, s.el.get("berkas-status-c1").innerHTML, s.draft(K).berkas])}`);
    }
    // (C2) getJawabanSaya selesai sebelum draft dimuat, server punya berkas lain → server menang.
    s = sandboxDraftModul(b, { isi: { [K]: simpanan } });
    s.jalan("berkasDiServer.c1 = true;");
    s.el.get("berkas-status-c1").innerHTML = RINGKAS("baru-v2.FCStd", "ab12c20000000000");
    await s.js();
    s.siap();
    if (s.ctx.berkasTerunggah.c1 || !/baru-v2/.test(s.el.get("berkas-status-c1").innerHTML)) gagal("draft file metadata covered the server's newer file summary");
    if ((s.draft(K).berkas || {}).c1) gagal("the draft still carries file metadata for a task whose (other) file is known to the server");
    // (C3) Server punya berkas dengan sidik SHA-256 yang sama → metadata draft dipakai.
    s = sandboxDraftModul(b, { isi: { [K]: simpanan } });
    s.jalan("berkasDiServer.c1 = true;");
    s.el.get("berkas-status-c1").innerHTML = RINGKAS("uji-t1.FCStd", SHA_T1);
    await s.js();
    s.siap();
    if (!s.ctx.berkasTerunggah.c1 || s.ctx.berkasTerunggah.c1.namaBerkas !== "uji-t1.FCStd") gagal("draft file metadata not used although the server file has the same SHA-256");
    // (C5) getJawabanSaya sesi PIN lain (hash basi) tidak dihitung — juga yang sudah diterapkan
    //      pada _markLoaded sesi sebelumnya di tab yang sama (PIN sesi berganti, NIM sama).
    s = sandboxDraftModul(b, { isi: { [K]: simpanan } });
    await s.js({ nim: DRAFT_MODUL_NIM, pinHash: "d".repeat(64), modulId: "uji-modul-2" });
    s.siap();
    if (s.ctx.berkasTerunggah.c1) gagal("getJawabanSaya of another PIN session made draft file metadata usable");
    s = sandboxDraftModul(b, { isi: { [K]: simpanan } });
    await s.js();
    s.markLoaded();
    s.ctx._sessionPinHash = "f".repeat(64);
    s.siap();
    if (s.ctx.berkasTerunggah.c1) gagal("getJawabanSaya applied for the previous PIN session made draft file metadata usable in the new one");
    s = sandboxDraftModul(b, { isi: { [K]: simpanan } });
    s.siap();
    // (C6) Unggahan di halaman ini (objek baru) tetap berlaku.
    await s.js();
    s.jalan("window.berkasTerunggah.c2 = { namaBerkas: 'unggah-baru.FCStd', size: 1, sha256: 'cd', uploadedAt: '2026-09-29T02:00:00.000Z', versi: 3 }; berkasDiServer.c2 = true;");
    s.jalan("checkExportReady();");
    s.markLoaded();
    if (!s.ctx.berkasTerunggah.c2 || s.ctx.berkasTerunggah.c2.namaBerkas !== "unggah-baru.FCStd") gagal("dropped a file uploaded in this page");
    if (!s.ctx.berkasTerunggah.c1) gagal("draft file metadata not used once getJawabanSaya of this session finished without a server file");
    // (C7) Tugas yang dinilai di tab ini: metadata berkasnya keluar dari draft tersimpan.
    s.jalan("compAnswered.c1 = true; checkExportReady();");
    if ((s.draft(K).berkas || {}).c1) gagal("file metadata of a task graded in this tab stays in the draft");

    // ── v4: tugas yang DIKIRIM, dinilai salah, lalu dibuka lagi (kirimTugas + _bukaKirimUlangCad asli) ──
    const KIRIM = { namaBerkas: "kiriman-dinilai.FCStd", size: 3, sha256: SHA_T1, uploadedAt: "2026-09-29T03:00:00.000Z", versi: 2 };
    // Sesudah hasil: tulisan PENJAGA yang ditunda (setTimeout 0, sesudah kelanjutan halaman) dan pengumuman ke
    // tab lain selesai dulu, supaya sandbox yang masih hidup di toko yang sama tidak menulis di tengah uji berikutnya.
    const kirim = async (x, hasil = { bisaUlang: true, scoreDelta: 0, status: "wrong" }) => { x.ctx.__hasilKirim = hasil; await x.jalan("kirimTugas('c1')"); await tungguMikro(); await tungguPewaktu(); };
    // (C8) B: angka yang dikirim dan metadata berkas yang dinilai keluar dari draft (tidak ada tulisan yang
    //      memuatnya sesudah hasil datang); simpanan kolom lain tidak membawanya kembali; angka yang diketik
    //      dan berkas yang diunggah SESUDAH kiriman itu tersimpan (isian belum terkirim).
    const T8 = new Map();
    s = sandboxDraftModul(b, { toko: T8 });
    s.siap();
    await s.js();
    s.jalan(`window.berkasTerunggah.c1 = ${JSON.stringify(KIRIM)}; berkasDiServer.c1 = true; _saveDraft();`);
    s.ketik("nilai-c1", "4321,5");
    if (!/4321,5/.test(s.semua()) || !/kiriman-dinilai/.test(s.semua())) gagal("CAD resend setup: the unsent number and file must be in the draft before sending");
    const n8 = s.tulisan.length;
    await kirim(s);
    if (s.jalan("compAnswered.c1") !== false || !s.jalan("window._cadSudahKirim.c1") || JSON.stringify(s.ctx.__dikirim) !== JSON.stringify(["c1", 4321.5])) gagal("CAD resend setup: kirimTugas did not send 4321.5 and reopen the task");
    if (/4321|kiriman-dinilai/.test(s.semua()) || s.tulisan.slice(n8).some((w) => /4321|kiriman-dinilai/.test(JSON.stringify(w.isi)))) {
      gagal(`the sent number or the graded file metadata stayed in (or was written to) the draft after the task was graded and reopened: ${s.semua().slice(0, 300)}`);
    }
    s.ketik("gdrive-link", DRIVE + "-8");
    if (/4321|kiriman-dinilai/.test(s.semua())) gagal("a later save of another field brought the sent number / graded file back into the draft");
    s.ketik("nilai-c1", "5000,25");
    s.jalan(`window.berkasTerunggah.c1 = ${JSON.stringify({ ...KIRIM, namaBerkas: "perbaikan.FCStd", uploadedAt: "2026-09-29T04:00:00.000Z", versi: 3 })}; _saveDraft();`);
    if (s.draft(K).code.c1 !== "5000,25" || ((s.draft(K).berkas || {}).c1 || {}).namaBerkas !== "perbaikan.FCStd") gagal(`a number typed / file uploaded AFTER the graded send was not saved: ${JSON.stringify(s.draft(K))}`);
    // (C9) C: muat ulang tugas yang dibuka lagi (marker → _bukaKirimUlangCad(…, false), berkas di server, kartu =
    //      ringkasan LEDGER berkas yang dinilai dengan SHA-256 yang SAMA dengan metadata draft): metadata draft tidak
    //      dipakai (kartu tetap ringkasan server, konfirmasi "yang terakhir diunggah") dan dibuang dari draft; angka
    //      perbaikan pulih. Kiriman ulang yang dinilai lagi mengeluarkan angka itu dari draft.
    s = sandboxDraftModul(b, { toko: T8 });
    s.jalan("window._bukaKirimUlangCad('c1', 0, false);");
    s.el.get("berkas-status-c1").innerHTML = RINGKAS("kiriman-dinilai.FCStd", SHA_T1);
    await s.js();
    s.siap();
    if (s.ctx.berkasTerunggah.c1 || !/kiriman-dinilai/.test(s.el.get("berkas-status-c1").innerHTML)) gagal(`draft file metadata used for a reopened task (the card holds the LEDGER summary of the graded file): ${JSON.stringify([s.ctx.berkasTerunggah.c1, s.el.get("berkas-status-c1").innerHTML])}`);
    if ((s.draft(K).berkas || {}).c1) gagal("unverifiable draft file metadata of a reopened task stays in the draft");
    if (s.nilai("nilai-c1") !== "5000,25" || s.draft(K).code.c1 !== "5000,25") gagal("the number typed after the graded send was not restored/kept for the reopened task");
    await kirim(s);
    if (!/yang terakhir diunggah/.test(s.ctx.__konfirmasi || "") || /perbaikan|kiriman-dinilai\.FCStd"/.test(s.ctx.__konfirmasi || "")) gagal(`the send confirmation of a reopened task named a draft file: ${JSON.stringify(s.ctx.__konfirmasi)}`);
    if (/5000/.test(s.semua())) gagal("the resent (graded again) number stayed in the draft");
    // (C10) Pemulihan marker sesudah muat (_bukaKirimUlangCad(…, false)) bukan kiriman: ketikan tetap tersimpan.
    s.ketik("nilai-c2", "8,5");
    s.jalan("window._bukaKirimUlangCad('c2', 0, false);");
    if ((s.draft(K).code || {}).c2 !== "8,5") gagal("a marker restore (_bukaKirimUlangCad(…, false)) dropped a typed number as if it had been sent");
    // (C11) Metadata draft yang masih DITAHAN (getJawabanSaya belum selesai) lalu tugas itu dikirim (berkas di
    //       server) dan dinilai: metadata tahanan tidak tersimpan lagi.
    s = sandboxDraftModul(b, { isi: { [K]: simpanan } });
    s.siap();
    s.jalan("berkasDiServer.c1 = true;");
    s.ketik("nilai-c1", "9");
    await kirim(s);
    if (/uji-t1/.test(s.semua())) gagal("held-back draft file metadata stayed in the draft after that task was sent and graded");
    // (C12) Dua tab: tab A mengirim (dinilai salah), tab B lalu mengetik angka baru tugas itu; simpanan kolom lain
    //       di tab A tidak membuang angka tab B (v5: hanya angka yang SAMA dengan angka terkirim yang dibuang, dan
    //       ketikan tab A yang sudah terkirim memberi jalan pada isi draft tersimpan).
    const T12 = new Map();
    const wA = sandboxDraftModul(b, { toko: T12 }), wB = sandboxDraftModul(b, { toko: T12 });
    wA.siap(); wB.siap();
    await wA.js(); await wB.js();
    wA.jalan(`window.berkasTerunggah.c1 = ${JSON.stringify(KIRIM)}; berkasDiServer.c1 = true;`);
    wA.ketik("nilai-c1", "4321,5");
    await kirim(wA);
    wB.ketik("nilai-c1", "6000");
    wA.ketik("gdrive-link", DRIVE + "-A12");
    if ((wA.draft(K).code || {}).c1 !== "6000") gagal(`a tab that sent a task later dropped the number typed for it in another tab: ${JSON.stringify(wA.draft(K).code)}`);

    // ── v5 (verifikasi putaran 2): kiriman dikenali di pembungkus penilaian, juga bila hasilnya tidak sampai ──
    const siapKirim = async (x) => {
      x.siap();
      await x.js();
      x.jalan(`window.berkasTerunggah.c1 = ${JSON.stringify(KIRIM)}; berkasDiServer.c1 = true; _saveDraft();`);
      x.ketik("nilai-c1", "4321,5");
      if (!/4321,5/.test(x.semua()) || !/kiriman-dinilai/.test(x.semua())) gagal("v5 setup: the unsent number and file must be in the draft before sending");
    };
    // (K1) B: server menilai tetapi respons tidak sampai (galat tak pasti → catch kirimTugas, tanpa
    //      _bukaKirimUlangCad): angka & berkas keluar dari draft, tidak kembali lewat simpanan kolom lain;
    //      kolom tab itu tetap berisi angkanya.
    for (const kode of ["functions/deadline-exceeded", "internal", "unknown"]) {
      s = sandboxDraftModul(b, { toko: new Map() });
      await siapKirim(s);
      s.ctx.__galatKirim = Object.assign(new Error("tak pasti"), { code: kode });
      await kirim(s);
      await tungguPewaktu();
      if (s.jalan("compAnswered.c1") !== false || s.nilai("nilai-c1") !== "4321,5") gagal(`v5 setup (${kode}): kirimTugas's catch must reopen the field with the sent number`);
      if (/4321|kiriman-dinilai/.test(s.semua())) gagal(`the sent number / file stayed in the draft when the grading response was lost (${kode}): ${s.semua().slice(0, 300)}`);
      s.ketik("gdrive-link", DRIVE + "-K1");
      if (/4321|kiriman-dinilai/.test(s.semua())) gagal(`a later save brought the number / file of a send with a lost response back into the draft (${kode})`);
      s.ketik("nilai-c1", "4400");
      if (((s.draft(K) || {}).code || {}).c1 !== "4400") gagal(`a number typed after a send with a lost response was not saved (${kode})`);
    }
    // (K2) Ditolak SEBELUM dinilai (bukan attempt): isian kembali ke draft sesudah catch halaman — juga angka
    //      dan berkas yang dipulihkan dari draft (tidak diketik di tab ini).
    for (const kode of ["failed-precondition", "invalid-argument", "unavailable", "unauthenticated"]) {
      const Tk = new Map([[K, JSON.stringify({ gdrive: "", fq1: "", fq2: "", fq3: "", code: { c1: "4321,5" }, berkas: { c1: KIRIM }, savedAt: "2026-09-29T00:00:00.000Z" })]]);
      s = sandboxDraftModul(b, { toko: Tk });
      await s.js();
      s.siap();
      if (s.nilai("nilai-c1") !== "4321,5" || !s.ctx.berkasTerunggah.c1) gagal("v5 setup: the draft number/file must be restored before the rejected send");
      s.ctx.__galatKirim = Object.assign(new Error("ditolak"), { code: kode });
      await kirim(s);
      await tungguPewaktu();
      const d2 = s.draft(K) || {};
      if ((d2.code || {}).c1 !== "4321,5" || ((d2.berkas || {}).c1 || {}).namaBerkas !== "kiriman-dinilai.FCStd") gagal(`a send rejected before grading (${kode}) lost the unsent number / file from the draft: ${JSON.stringify(d2)}`);
    }
    // (K3) B: muat ulang / tab ditutup SAAT MENILAI (respons belum datang): sejak dikirim angka & berkas sudah
    //      tidak ada di draft tersimpan; tab baru (tanpa ledger) tidak memulihkannya.
    const T3k = new Map();
    s = sandboxDraftModul(b, { toko: T3k });
    await siapKirim(s);
    s.ctx.__tundaKirim = true;
    s.jalan("kirimTugas('c1'); true");
    await tungguMikro();
    if (JSON.stringify(s.ctx.__dikirim) !== JSON.stringify(["c1", 4321.5])) gagal("v5 setup: kirimTugas did not send 4321.5");
    if (/4321|kiriman-dinilai/.test(s.semua())) gagal(`while the send was being graded the number / file stayed in the stored draft (reload or tab closed now keeps it): ${s.semua().slice(0, 300)}`);
    s = sandboxDraftModul(b, { toko: T3k });
    s.jalan("window._bukaKirimUlangCad('c1', 0, false);");
    await s.js();
    s.siap();
    if (s.nilai("nilai-c1") || /4321|kiriman-dinilai/.test(s.semua())) gagal("reloading during grading restored the sent number / file");
    // (K4) B: angka draft = angka kiriman terakhir di LEDGER (getJawabanSaya sesi ini; kiriman dari tab/perangkat
    //      lain atau respons hilang tanpa catatan di tab ini): tidak mengisi kolom (milik ANGKA-CAD) dan keluar dari
    //      draft; angka lain tetap. getJawabanSaya terlambat: pada muat berikutnya. Ledger sesi PIN lain tidak dihitung.
    const draftLedger = JSON.stringify({ gdrive: DRIVE, fq1: "", fq2: "", fq3: "", code: { c1: "4321,5", c2: "7" }, berkas: { c1: KIRIM }, savedAt: "2026-09-29T00:00:00.000Z" });
    const LEDGER = { data: { jawaban: { c1: { tipe: "comp", angka: 4321.5, status: "wrong", scoreDelta: 0 } }, berkas: {} } };
    s = sandboxDraftModul(b, { isi: { [K]: draftLedger } });
    s.jalan("window._bukaKirimUlangCad('c1', 0, false);");
    s.ctx.__jsHasil = LEDGER;
    await s.js();
    s.siap();
    if (s.nilai("nilai-c1") !== "" || s.nilai("nilai-c2") !== "7") gagal(`the draft filled a reopened task's field with the number already sent (= ledger): ${JSON.stringify([s.nilai("nilai-c1"), s.nilai("nilai-c2")])}`);
    if (/4321|kiriman-dinilai/.test(s.semua()) || ((s.draft(K) || {}).code || {}).c2 !== "7") gagal(`the number already sent (= ledger) or the graded file stayed in the draft after loading: ${s.semua().slice(0, 300)}`);
    s = sandboxDraftModul(b, { isi: { [K]: draftLedger } });
    s.jalan("window._bukaKirimUlangCad('c1', 0, false);");
    s.siap();
    s.ctx.__jsHasil = LEDGER;
    await s.js();
    s.markLoaded();
    if (/4321|kiriman-dinilai/.test(s.semua()) || ((s.draft(K) || {}).code || {}).c2 !== "7") gagal(`a late getJawabanSaya did not take the already-sent number out of the draft: ${s.semua().slice(0, 300)}`);
    s = sandboxDraftModul(b, { isi: { [K]: draftLedger } });
    s.jalan("window._bukaKirimUlangCad('c1', 0, false);");
    s.ctx.__jsHasil = LEDGER;
    await s.js({ nim: DRAFT_MODUL_NIM, pinHash: "d".repeat(64), modulId: "uji-modul-2" });
    s.siap();
    if (s.nilai("nilai-c1") !== "4321,5" || ((s.draft(K) || {}).code || {}).c1 !== "4321,5") gagal("the ledger of another PIN session removed a draft number");
    s = sandboxDraftModul(b, { isi: { [K]: draftLedger.replace("4321,5", "5000,25") } });
    s.jalan("window._bukaKirimUlangCad('c1', 0, false);");
    s.ctx.__jsHasil = LEDGER;
    await s.js();
    s.siap();
    if (s.nilai("nilai-c1") !== "5000,25" || ((s.draft(K) || {}).code || {}).c1 !== "5000,25") gagal("a draft number different from the ledger (typed after the last send) was dropped");
    // (K5) B, dua tab satu peramban: tab B mengirim angka yang diketik/diunggah di tab A (dinilai salah, dibuka
    //      lagi) → simpanan kolom lain di tab A tidak membawa angka/berkas itu kembali; kiriman BENAR di tab B →
    //      tugas itu dianggap dinilai di tab A. Pengumuman modul lain tidak berlaku.
    for (const [nama, hasil] of [["wrong (reopened)", { bisaUlang: true, scoreDelta: 0, status: "wrong" }], ["correct", { correct: true, status: "correct", scoreDelta: 6 }]]) {
      const T5 = new Map();
      const xA = sandboxDraftModul(b, { toko: T5 }), xB = sandboxDraftModul(b, { toko: T5 });
      await siapKirim(xA);
      xB.siap(); await xB.js();
      xB.jalan(`window.berkasTerunggah.c1 = ${JSON.stringify(KIRIM)}; berkasDiServer.c1 = true;`);
      xB.el.get("nilai-c1").value = "4321,5";
      await kirim(xB, hasil);
      await tungguMikro();
      xA.ketik("nilai-c2", "77");
      if (/4321|kiriman-dinilai/.test(xA.semua()) || ((xA.draft(K) || {}).code || {}).c2 !== "77") gagal(`two tabs (${nama}): a save in the other tab brought the number / file sent from this browser back into the draft: ${xA.semua().slice(0, 300)}`);
      // Angka LAIN yang diketik di tab A (belum dikirim): tetap untuk tugas yang dibuka lagi, dibuang untuk tugas
      // yang sudah dinilai final di tab B.
      xA.ketik("nilai-c1", "9999");
      const harus = hasil.bisaUlang ? "9999" : undefined;
      if (((xA.draft(K) || {}).code || {}).c1 !== harus) gagal(`two tabs (${nama}): an unsent number typed in this tab for a task graded ${hasil.bisaUlang ? "and reopened" : "final"} in the other tab was ${hasil.bisaUlang ? "dropped" : "kept"}: ${JSON.stringify((xA.draft(K) || {}).code)}`);
    }
    {
      // Metadata draft yang masih DITAHAN di tab A (getJawabanSaya belum selesai) untuk tugas yang dikirim di tab B
      // (dengan unggahan B sendiri): tidak tersimpan lagi lewat simpanan tab A.
      const T5c = new Map([[K, simpanan]]);
      const vA = sandboxDraftModul(b, { toko: T5c }), vB = sandboxDraftModul(b, { toko: T5c });
      vA.siap();
      vB.siap(); await vB.js();
      vB.jalan(`window.berkasTerunggah.c1 = ${JSON.stringify({ ...KIRIM, namaBerkas: "unggah-b.FCStd", versi: 5 })}; berkasDiServer.c1 = true;`);
      vB.el.get("nilai-c1").value = "31";
      await kirim(vB);
      await tungguMikro();
      vA.ketik("gdrive-link", DRIVE + "-K5c");
      if (/uji-t1|unggah-b/.test(vA.semua())) gagal(`two tabs: held-back draft file metadata of a task sent in the other tab stayed in the draft: ${vA.semua().slice(0, 300)}`);
      // (K7) Angka LAIN untuk tugas itu yang sudah tersimpan dari tab lain sebelum kiriman tab ini: tetap (kunci
      //      optimistis compAnswered selama menilai bukan penilaian; yang dibuang hanya angka yang dikirim).
      const T7 = new Map();
      const pA = sandboxDraftModul(b, { toko: T7 }), pB = sandboxDraftModul(b, { toko: T7 });
      await siapKirim(pA);
      pB.siap(); await pB.js();
      pB.ketik("nilai-c1", "6000");
      pA.ctx.__tundaKirim = true;
      pA.jalan("kirimTugas('c1'); true");
      await tungguMikro();
      if (((pA.draft(K) || {}).code || {}).c1 !== "6000") gagal(`while this tab's send was graded, another tab's different unsent number for that task was dropped: ${JSON.stringify((pA.draft(K) || {}).code)}`);
      // (K7b) Angka tab lain yang diketik SELAMA kiriman tab ini dinilai: tetap sesudah hasil (dinilai salah) datang.
      const T7b = new Map();
      const qA = sandboxDraftModul(b, { toko: T7b }), qB = sandboxDraftModul(b, { toko: T7b });
      await siapKirim(qA);
      qB.siap(); await qB.js();
      qA.ctx.__tundaKirim = true;
      qA.jalan("kirimTugas('c1'); true");
      await tungguMikro();
      qB.ketik("nilai-c1", "6000");
      qA.ctx.__selesaikanKirim({ bisaUlang: true, scoreDelta: 0, status: "wrong" });
      await tungguMikro(); await tungguPewaktu();
      if (qA.jalan("compAnswered.c1") !== false || ((qA.draft(K) || {}).code || {}).c1 !== "6000" || /kiriman-dinilai/.test(qA.semua())) gagal(`a number typed in another tab while this tab's send was graded was lost when the result came (or the graded file stayed): ${qA.semua().slice(0, 300)}`);
    }
    {
      const T5b = new Map();
      const yA = sandboxDraftModul(b, { toko: T5b }), yLain = sandboxDraftModul(b, { toko: T5b, modulId: "uji-modul-3" });
      await siapKirim(yA);
      yLain.siap(); await yLain.js();
      yLain.jalan("berkasDiServer.c1 = true;");
      yLain.el.get("nilai-c1").value = "4321,5";
      await kirim(yLain, { correct: true, status: "correct", scoreDelta: 6 });
      await tungguMikro();
      yA.ketik("nilai-c2", "78");
      if (((yA.draft(K) || {}).code || {}).c1 !== "4321,5") gagal("a grading announcement of another module removed this module's unsent number");
    }
  }
  // (K6) Soal kode yang dinilai di TAB LAIN (pengumuman v5): simpanan kolom lain di tab ini tidak mengembalikan kode
  //      itu ke draft; kode soal lain tetap tersimpan. Galat tak pasti pada soal kode tidak membuang kode (bukan CAD).
  if (!b.cad && !b.tanpaKode) {
    const T6 = new Map();
    const zA = sandboxDraftModul(b, { toko: T6 }), zB = sandboxDraftModul(b, { toko: T6 });
    zA.siap(); zB.siap();
    zA.ketik("code-c1", "print(42)  # KODE-DINILAI");
    zB.el.get("code-c1").value = "print(42)  # KODE-DINILAI";
    zB.ctx.__hasilKirim = { correct: true, status: "correct", scoreDelta: 2 };
    zB.jalan("compAnswered.c1 = true;");
    await zB.jalan("window._callCheckModulAnswer('c1', 42, 'print(42)')");
    await tungguMikro();
    zA.ketik("code-c11", "print(11)  # BELUM");
    if (/KODE-DINILAI/.test(zA.semua()) || ((zA.draft(K) || {}).code || {}).c11 !== "print(11)  # BELUM") gagal(`two tabs: a code graded in the other tab came back into the draft through a save in this tab: ${zA.semua().slice(0, 300)}`);
    const u = sandboxDraftModul(b, { toko: new Map() });
    u.siap();
    u.ketik("code-c1", "print(7)  # TAK-PASTI");
    u.ctx.__galatKirim = Object.assign(new Error("x"), { code: "functions/deadline-exceeded" });
    u.jalan("compAnswered.c1 = true;");
    await u.jalan("window._callCheckModulAnswer('c1', 7, 'print(7)').catch(function () {})");
    u.jalan("compAnswered.c1 = false;");
    await tungguPewaktu();
    u.ketik("gdrive-link", DRIVE + "-K6");
    if (((u.draft(K) || {}).code || {}).c1 !== "print(7)  # TAK-PASTI") gagal("a Python code whose grading response was lost was dropped from the draft (only CAD numbers are treated as sent)");
  }
}

async function ujiMutasiDraftModul(contoh) {
  // Mutan dibangun DI LUAR try: jangkar yang hilang menggagalkan validator
  // (bukan tercatat sebagai "mutasi ditolak"), dan mutan wajib berbeda dari aslinya.
  const ganti = (s, a, z) => { if (s.split(a).length !== 2) throw new Error(`draft-modul mutation anchor not found once: ${a.slice(0, 70)}`); return s.replace(a, () => z); };
  const P = (a, z) => (b) => ({ ...b, penjaga: ganti(b.penjaga, a, z) });
  const Kc = (a, z) => (b) => ({ ...b, kunci: ganti(b.kunci, a, z) });
  const semua = () => true;
  const cad = (b) => b.cad;
  const GERBANG = "if (!k || sesiFb !== s || sesiSah !== s) return;";
  const BELUM = "var belum = typeof lb[q] === 'string' ? lb[q] === sidik(srv) : !forumAda;";
  const TAHAN = "if (!berkasSiap || berkasSiap !== sesiJs()) return 'tahan';";
  const mutasi = [
    ["_draftKey from module-script constants (old)", semua, (b) => ({ ...b, kunci: KUNCI_DRAFT_MODUL_LAMA_UJI })],
    ["no PIN-session gate", semua, Kc("if (window._previewMode || !window._sessionPinHash) return null;", "if (window._previewMode) return null;")],
    ["no Preview gate", semua, Kc("if (window._previewMode || !window._sessionPinHash) return null;", "if (!window._sessionPinHash) return null;")],
    ["any role gets a key", semua, Kc("me.role !== 'student' || ", "")],
    ["key without MODUL_ID", semua, Kc("return 'draft_modul_' + modul + '_' + String(me.nim);", "return 'draft_modul_' + String(me.nim);")],
    ["load marked after the original _loadDraft", semua, P("    dimuatUntuk = k;   // ditandai SEBELUM asli: check*Ready di dalamnya boleh menyimpan\n    try { return muatAsli.apply(this, arguments); }\n    finally {\n",
      "    try { return muatAsli.apply(this, arguments); }\n    finally {\n      dimuatUntuk = k;\n")],
    ["no Firebase check before loading", semua, P(GERBANG, "if (!k || sesiSah !== s) return;")],
    ["no server acceptance before loading (stale PIN hash)", semua, P(GERBANG, "if (!k || sesiFb !== s) return;")],
    ["server acceptance not bound to the PIN-session hash", semua, P("function sesi(k) { return k ? k + '|' + String(window._sessionPinHash) : null; }", "function sesi(k) { return k; }")],
    ["Firebase readiness not per key (_firebaseStateLoaded)", semua, P(GERBANG, "if (!k || !fbSiap() || sesiSah !== s) return;")],
    ["any _loadDraft call marks Firebase ready", semua, P("if (k && fbSiap()) {", "if (k) {")],
    ["save without loading first", semua, P("if (dimuatUntuk !== k) { muat(); if (dimuatUntuk !== k) return; }", "if (dimuatUntuk !== k) { muat(); }")],
    ["global _markLoaded not wrapped", (b) => b.markLoadedGlobal, P("  if (typeof tandaiAsli === 'function') {", "  if (false) {")],
    ["graded fields filled from the draft (late ledger)", (b) => !b.tanpaKode, P("        if (x[0].value === x[1]) return;\n        x[0].value = x[1];\n", "        if (x[0].value === x[1]) return;\n")],
    ["draft snapshot taken after the first write", semua, P("      draftAwal = baca(k);   // potret SEBELUM ada tulisan untuk kunci ini\n", "")],
    ["restored forum draft not re-checked", semua, P("      if (berubah && typeof window.checkForumReady === 'function') { try { window.checkForumReady(); } catch (e) {} }\n", "")],
    ["edited textarea overwritten (unsent draft)", semua, P("if ((ta.value === srv || ta.value === '') && ta.value !== lokal) { ta.value = lokal; berubah = true; }", "if (ta.value !== lokal) { ta.value = lokal; berubah = true; }")],
    ["edited textarea overwritten (server wins)", semua, P("if (ta.value === lokal) { ta.value = srv; berubah = true; }", "if (ta.value !== srv) { ta.value = srv; berubah = true; }")],
    ["any save stores the tab's forum text (second tab)", semua, P("      if (kotor[q]) { t = teks(d[q]);", "      if (true) { t = teks(d[q]);")],
    ["forum edit mark kept after a successful send", semua, P("if (ta && ta.value === forumServer[q]) kotor[q] = false;", "if (false) kotor[q] = false;")],
    ["NIM change without reload merged into the new draft", semua, P("  function pemilikSama() {\n    if (berganti) return false;\n", "  function pemilikSama() {\n    return true;\n")],
    ["typing not saved", semua, P("document.addEventListener('input',", "document.addEventListener('change',")],
    // A — gabung 3-arah
    ["3-way: base hash ignored (any differing draft restored)", semua, P(BELUM, "var belum = true;")],
    ["3-way: server always wins", semua, P(BELUM, "var belum = false;")],
    ["3-way: edit saved without its base hash", semua, P("b = srv === null ? null : sidik(srv); }", "b = null; }")],
    ["3-way: draft without base hash always unsent", semua, P(BELUM, "var belum = typeof lb[q] === 'string' ? lb[q] === sidik(srv) : true;")],
    ["3-way: server wins without the note", semua, P("        catatan(q, true);\n", "")],
    ["3-way: dropped stale edit kept in the draft", semua, P("      else if (!dibuang[q]) { t = teks(lama[q]);", "      else { t = teks(lama[q]);")],
    ["3-way: sent text not recorded as the known server text", semua, P("    forumServer = { fq1: teks(j.fq1), fq2: teks(j.fq2), fq3: teks(j.fq3) };\n    forumAda = true;\n", "    forumAda = true;\n")],
    // B — privasi
    ["privacy: server forum text saved", semua, P("      if (t === srv) t = '';", "")],
    ["privacy: graded code/number saved", (b) => !b.tanpaKode, P("if (!/^c\\d{1,2}$/.test(q) || dinilai(q) || kode[q]) return;", "if (!/^c\\d{1,2}$/.test(q) || kode[q]) return;")],
    ["privacy: untyped field saved from the page", (b) => !b.tanpaKode, P("var v = teks(diketik[q] ? d.code[q] : lk[q]);", "var v = teks(d.code[q]);")],
    ["privacy: empty draft kept", semua, P("return ada ? o : null;", "return o;")],
    ["privacy: v2 synced copy with server text kept", semua, P("      try { localStorage.removeItem(k + '_sinkron'); } catch (e) {}   // salinan teks server (v2)\n", "")],
    ["privacy: page write not filtered", semua, P("return kk === k ? tulisDraft(this, k, String(v), setAsli) : undefined;", "return setAsli.apply(this, arguments);")],
    ["privacy: graded CAD file metadata saved", cad, P("x.namaBerkas && !dinilai(q) && !berkasTerkirim(q, x)", "x.namaBerkas && !berkasTerkirim(q, x)")],
    // C — berkas CAD
    ["CAD: draft file metadata before getJawabanSaya", cad, P(TAHAN, "")],
    ["CAD: getJawabanSaya of another PIN session counts", cad, P(TAHAN, "if (!berkasSiap) return 'tahan';")],
    ["CAD: server file always loses to the draft", cad, P("return a && a === b ? 'pakai' : 'buang';", "return 'pakai';")],
    ["CAD: SHA-256 match ignored", cad, P("return a && a === b ? 'pakai' : 'buang';", "return 'buang';")],
    ["CAD: held-back metadata not kept in the stored draft", cad, P("Object.keys(d.berkas).concat(Object.keys(berkasTunda))", "Object.keys(d.berkas)")],
    ["CAD: finished getJawabanSaya never recorded", cad, P("if (j && jsSelesai[j]) berkasSiap = j;", "if (false) berkasSiap = j;")],
    ["CAD: getJawabanSaya wrapper changes the result", cad, P("          return r;\n        };\n      };", "          return r.then(function (x) { return x; });\n        };\n      };")],
    ["CAD: this page's upload replaced by draft metadata", cad, P("if (lama && lama !== berkasDraft[q]) { bt[q] = lama; pulih(kt); segar(q); return; }", "")],
    // C v4 — tugas CAD yang dibuka lagi: metadata draft tidak dipakai
    ["CAD resend: reopened task's draft metadata used when its SHA-256 matches the ledger card", cad, P("if (dinilai(q) || sudahKirim(q)) return 'buang';", "if (dinilai(q)) return 'buang';")],
    // B v5 — kiriman dikenali di pembungkus penilaian (juga tanpa respons), angka ledger saat muat, dua tab
    ["send: sent number kept in the draft", cad, P("        if (v && angkaTerkirim(q, v)) v = diketik[q] && !angkaTerkirim(q, teks(lk[q])) ? teks(lk[q]) : '';\n", "")],
    ["send: typed sent number does not yield to the stored draft (another tab's newer number lost)", cad, P("v = diketik[q] && !angkaTerkirim(q, teks(lk[q])) ? teks(lk[q]) : '';", "v = '';")],
    ["send: sent file metadata kept", cad, P(" && !berkasTerkirim(q, x)", "")],
    ["send: held-back draft metadata kept after the send", cad, P("    delete berkasTunda[q];   // metadata draft", "    // metadata draft")],
    ["send: no write when the send starts (reload during grading keeps it)", cad, P("if (cad) { berjalan[q] = ki; tulisSekarang(); }", "if (cad) { berjalan[q] = ki; }")],
    ["send: optimistic lock drops every number of the task while grading (another tab's number lost)", cad, P("    if (berjalan[q]) return false;\n", "")],
    ["send: uncertain result (lost response) treated as not graded", cad, P("if (TAK_PASTI.indexOf(kode) >= 0) { selesaiKirim(ki, false); return; }", "")],
    ["send: rejection before grading treated as sent", cad, P("if (TAK_PASTI.indexOf(kode) >= 0) {", "if (true) {")],
    ["send: rejected send not restored to the draft", cad, P("nanti(function () { diketik[ki.q] = true; tulisSekarang(); });", "nanti(function () { tulisSekarang(); });")],
    ["send: result written while the optimistic lock is still set (another tab's number lost)", cad, P("if (ki.cad) nanti(tulisSekarang);", "if (ki.cad) tulisSekarang();")],
    ["send: grading callable assigned after PENJAGA not wrapped", semua, P("set: function (fn) { kirimKini = bungkusKirim(fn); } });", "set: function (fn) { kirimKini = fn; } });")],
    ["send: grading wrapper changes the result", semua, P("      return r;\n    };\n    w.__draftModul = true;", "      return Promise.resolve(r).then(function (x) { return x; });\n    };\n    w.__draftModul = true;")],
    ["send: re-assignment wraps the grading callable twice", semua, P("if (typeof fn !== 'function' || fn.__draftModul) return fn;", "if (typeof fn !== 'function') return fn;")],
    ["send: Python code dropped when the grading response is lost", (b) => !b.cad && !b.tanpaKode, P("    if (!ki.cad) return;   // soal kode", "    if (!ki.cad) { dinilaiLain[ki.q] = true; return; }   // soal kode")],
    ["ledger: getJawabanSaya numbers not recorded", cad, P("try { catatLedger(sj, x); } catch (e) {}", "")],
    ["ledger: another PIN session's ledger counts", cad, P("var n = null, l = angkaLedger[sesiJs()], j = berjalan[q];", "var n = null, l = angkaLedger[Object.keys(angkaLedger)[0]], j = berjalan[q];")],
    ["ledger: already-sent number fills the reopened field at load", cad, P(" || (dr && dr.code && typeof dr.code === 'object' && angkaTerkirim(q, dr.code[q]))", "")],
    ["broadcast: grading never announced", (b) => !b.tanpaKode, P("if (kanal && ki.k) kanal.postMessage(", "if (false) kanal.postMessage(")],
    ["broadcast: final grading in another tab ignored", (b) => !b.tanpaKode, P("if (m.final === true) dinilaiLain[m.q] = true;", "")],
    ["broadcast: another module's announcement accepted", cad, P("|| !k || m.k !== k ||", "|| !k ||")],
    ["broadcast: sent numbers of another tab ignored", cad, P("if (BERKAS && (typeof m.n === 'number' || (typeof m.b === 'string' && m.b))) catatKirim(m.q, m.n, typeof m.b === 'string' ? m.b : '');", "")],
  ];
  for (const { relative, course, modulNo, modul, b } of contoh) {
    await ujiPerilakuDraftModul(b, relative);
    for (const [nama, berlaku, ubah] of mutasi) {
      if (!berlaku(b)) continue;
      const mutan = ubah(b);
      if (JSON.stringify(mutan) === JSON.stringify(b)) throw new Error(`${relative}: draft-modul mutation "${nama}" changed nothing`);
      let lolos = true;
      try { await ujiPerilakuDraftModul(mutan, relative); } catch (e) { lolos = false; if (process.env.DRAFT_MODUL_MUTASI) console.log(`mutasi draft "${nama}" (${relative}) ditolak: ${e.message.slice(0, 200)}`); }
      if (lolos) throw new Error(`${relative}: draft-modul behaviour test accepts mutation "${nama}"`);
    }
    const blok = draftModul.PENJAGA + "\n";
    for (const [nama, ubah, berlaku = semua] of [
      ["PENJAGA after PROGRES-MODUL", (h) => { const t = ganti(h, blok, ""), i = t.indexOf("<!-- PROGRES-MODUL: akhir -->\n") + "<!-- PROGRES-MODUL: akhir -->\n".length; return t.slice(0, i) + blok + t.slice(i); }],
      ["one byte changed in PENJAGA", (h) => ganti(h, GERBANG, GERBANG.replace("return;", "return ;"))],
      ["KUNCI end marker removed", (h) => ganti(h, draftModul.KUNCI_AKHIR + "\n", "")],
      ["old _draftKey", (h) => ganti(h, draftModul.KUNCI, KUNCI_DRAFT_MODUL_LAMA_UJI)],
      ["unknown _loadDraft caller", (h) => ganti(h, "function _loadDraft() {", "setTimeout(function () { _loadDraft(); }, 0);\nfunction _loadDraft() {")],
      ["_saveDraft redefined after PROGRES-MODUL", (h) => ganti(h, "<!-- PROGRES-MODUL: akhir -->\n", "<!-- PROGRES-MODUL: akhir -->\n<script>window._saveDraft = function () {};</script>\n")],
      ["_saveDraft overwritten in a module script BEFORE PROGRES-MODUL", (h) => ganti(h, "window.MODUL_ID = MODUL_ID;", "window.MODUL_ID = MODUL_ID;\nwindow._saveDraft = function () {};")],
      ["_loadDraft reassigned (bare) in a module script", (h) => ganti(h, "window.MODUL_ID = MODUL_ID;", "window.MODUL_ID = MODUL_ID;\n_loadDraft = function () {};")],
      ["window._markLoaded reassigned in a module script", (h) => ganti(h, "window.MODUL_ID = MODUL_ID;", "window.MODUL_ID = MODUL_ID;\nwindow._markLoaded = function () {};")],
      ["MODUL_ID of another module", (h) => ganti(h, `const MODUL_ID = '${MODUL_ID_KURSUS[course]}-modul-${modulNo}';`, `const MODUL_ID = '${MODUL_ID_KURSUS[course]}-modul-${modulNo === 1 ? 2 : 1}';`)],
      ["PENJAGA-FORUM v1 (no forum-tersimpan event)", (h) => ganti(h, "new CustomEvent('progres-modul:forum-tersimpan'", "new CustomEvent('progres-modul:forum-lain'")],
      ["KUNCI-IDENTITAS:DRAF block left", (h) => ganti(h, draftModul.KUNCI, "// KUNCI-IDENTITAS:DRAF BEGIN v1 — sisa\n" + draftModul.KUNCI + "\n// KUNCI-IDENTITAS:DRAF END v1")],
      ["old draft key named in a comment", (h) => ganti(h, draftModul.KUNCI, "// Key per-NIM (`math4_draft_modul-4_<NIM>`)\n" + draftModul.KUNCI)],
      ["stale 'draft always null' claim in a page comment", (h) => ganti(h, draftModul.KUNCI, "// Draft tidak ikut menentukan: _draftKey() skrip klasik selalu null di halaman ini.\n" + draftModul.KUNCI)],
      ["CAD file-metadata global moved into a module script", (h) => ganti(h, draftModul.BERKAS_GLOBAL, "").replace("window.MODUL_ID = MODUL_ID;", () => "window.MODUL_ID = MODUL_ID;\n" + draftModul.BERKAS_GLOBAL), cad],
      ["CAD getJawabanSaya callable assigned twice", (h) => ganti(h, draftModul.PANGGIL_JS, "window._getJawabanSayaCallable = null;\n" + draftModul.PANGGIL_JS), cad],
      ["CAD _cadSudahKirim record missing", (h) => ganti(h, draftModul.SUDAH_KIRIM_GLOBAL, "window._cadSudahKirimLama = {};"), cad],
      ["CAD kirimTugas grading call before the optimistic lock", (h) => {
        const kunciBaris = "  " + draftModul.KUNCI_OPTIMIS + "                       // optimistic lock — server adalah authority\n";
        return ganti(ganti(h, kunciBaris, ""), "    " + draftModul.KIRIM_NILAI + "\n", "    " + draftModul.KIRIM_NILAI + "\n" + kunciBaris);
      }, cad],
      ["_callCheckModulAnswer reassigned in a classic script after PROGRES-MODUL", (h) => ganti(h, "<!-- PROGRES-MODUL: akhir -->\n", "<!-- PROGRES-MODUL: akhir -->\n<script>window._callCheckModulAnswer = null;</script>\n")],
      ["_callCheckModulAnswer called bare in a module script", (h) => ganti(h, "window._callCheckModulAnswer = _callCheckModulAnswer;", "window._callCheckModulAnswer = _callCheckModulAnswer;\nconst __ujiNilai = () => _callCheckModulAnswer('c1', 1);")],
    ]) {
      if (!berlaku(b)) continue;
      const mutan = ubah(modul);
      if (mutan === modul) throw new Error(`${relative}: draft-modul structure mutation "${nama}" changed nothing`);
      let lolos = true;
      try { periksaDraftModul(mutan, relative, course, modulNo); } catch (e) { lolos = false; if (process.env.DRAFT_MODUL_MUTASI) console.log(`mutasi struktur draft "${nama}" (${relative}) ditolak: ${e.message.slice(0, 200)}`); }
      if (lolos) throw new Error(`${relative}: draft-modul structure check accepts mutation "${nama}"`);
    }
  }
  // Klaim usang di dokumen/sumber (cabang lama yang di-rebase): tiap pola wajib ditolak.
  for (const contohKlaim of [
    "Catatan (temuan 29 September 2026, belum diperbaiki): di halaman CAD `_draftKey()` skrip klasik merujuk `LOCAL_IDENTITY`/`MODULE_ID` yang dideklarasikan di skrip modul, sehingga selalu `null`",
    "// dipertahankan), seperti keadaan tepat sesudah kiriman salah. Draft tidak ikut\n// menentukan: _draftKey() skrip klasik selalu null di halaman ini, dan",
    "Angka dan metadata unggahan yang belum dikirim dimaksudkan tersimpan di draft localStorage per NIM (saat ini tidak tersimpan, lihat §6.3).",
  ]) {
    let lolos = true;
    try { periksaKlaimDraftUsang(contohKlaim, "contoh"); } catch { lolos = false; }
    if (lolos) throw new Error(`stale draft claim check accepts: ${contohKlaim.slice(0, 80)}`);
  }
}
/** Elemen teratas sebuah potongan HTML (tanpa parser DOM): atributnya terbaca lewat getAttribute. */
const TAG_KOSONG = new Set(["area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "source", "track", "wbr"]);
function anakTeratas(html) {
  const anak = [];
  let dalam = 0;
  for (const [, tutup, tag, atr] of html.matchAll(/<(\/?)([a-zA-Z][\w-]*)((?:[^>"']|"[^"]*"|'[^']*')*)>/g)) {
    if (tutup) { dalam -= 1; continue; }
    if (dalam === 0) {
      const atribut = new Map([...atr.matchAll(/([\w-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)].map((a) => [a[1].toLowerCase(), a[2] ?? a[3]]));
      anak.push({ tagName: tag.toUpperCase(), getAttribute: (n) => (atribut.has(n) ? atribut.get(n) : null) });
    }
    if (!TAG_KOSONG.has(tag.toLowerCase()) && !/\/\s*$/.test(atr)) dalam += 1;
  }
  return anak;
}
/** Jalankan renderVisitors/updateLeaderboard halaman di sandbox; kembalikan isi DOM tiruan. */
function simulasiHasilUjian(exam, relative) {
  const kode = [
    ambilFungsi(exam, "function renderVisitors(visitors){", relative),
    ambilFungsi(exam, "function updateLeaderboard(visitors, schedExpired){", relative),
    ambilBlok(exam, "// ═══ ASISTEN-UJIAN-MAHASISWA:JS BEGIN", "// ═══ ASISTEN-UJIAN-MAHASISWA:JS END", relative),
    ambilBlok(exam, "// ═══ PRIVASI-HASIL-UJIAN:JS BEGIN", "// ═══ PRIVASI-HASIL-UJIAN:JS END", relative),
  ].join("\n");
  const el = {};
  const buat = (id, isi = {}) => (el[id] = { id, innerHTML: "", textContent: "", style: { display: "" }, ...isi });
  for (const id of ["leaderboardPanel", "fabCount", "vpBadge", "statLate", "vpList", "rajinList", "santaiList", "statTotalMhs", "statHadir", "statAbsen"]) buat(id);
  const judul = buat("(judul tabel)", { textContent: "No Nama NIM Status Poin (Nilai) Kunjungan Waktu Akses", style: { display: "flex" } });
  // #visitorTableBody meniru DOM sungguhan: innerHTML menentukan anak
  // teratasnya (childElementCount, firstElementChild.getAttribute), sehingga
  // pemeriksaan "kartu sudah terpasang" _tampilkanHasilTanpaDataKelas ikut
  // teruji (tamu→Preview harus mengganti ajakan). tulis menghitung penulisan.
  const tabel = buat("visitorTableBody", { previousElementSibling: judul, tulis: 0 });
  let isiTabel = "";
  Object.defineProperties(tabel, {
    innerHTML: { enumerable: true, get: () => isiTabel, set: (v) => { isiTabel = String(v); tabel.tulis += 1; } },
    childElementCount: { get: () => anakTeratas(isiTabel).length },
    firstElementChild: { get: () => anakTeratas(isiTabel)[0] || null },
  });
  const now = Date.now();
  const ts = new Date(now - 20 * 60000).toISOString();
  const visitors = [...DATA_UJI.peers, DATA_UJI.student].map((p) => ({ role: "student", timestamp: ts, lastVisit: ts, points: 0, visitCount: 1, ...p }));
  const presence = Object.fromEntries(DATA_UJI.peers.map((p) => [`mhs_${p.nim}`, { nim: p.nim, nama: p.nama, role: "student", lastSeen: now }]));
  const konteks = {
    identitas: null,
    window: { _previewMode: false },
    document: { getElementById: (id) => el[id] || null },
    console: { warn() {}, log() {}, error() {} },
    getIdentity: () => konteks.identitas,
    isSimulasiNim: () => false,
    isLate: () => false,
    pointsToScore: (p) => p,
    formatPoints: (p) => String(p),
    escH: (s) => String(s == null ? "" : s),
    masterStudents: [...DATA_UJI.peers, DATA_UJI.student, { nim: "41300000099", nama: "ROSTER ONLY" }].map(({ nim, nama }) => ({ nim, nama })),
    masterFetchDone: true,
    onlinePresence: presence,
    ONLINE_THRESHOLD_MS: 45000,
    currentSchedule: null,
    latestVisitors: visitors,
  };
  vm.createContext(konteks);
  try { vm.runInContext(kode, konteks, { filename: `${relative}#hasil-kelas` }); }
  catch (e) { throw new Error(`${relative}: renderVisitors/updateLeaderboard could not be loaded into the class-data sandbox: ${e.message}`); }
  const isiDom = () => Object.values(el).map((e) => `${e.innerHTML}\n${e.textContent}`).join("\n");
  const jalankan = (kodeJalan, label) => {
    try { vm.runInContext(kodeJalan, konteks); }
    catch (e) { throw new Error(`${relative}: class-data sandbox (${label}) threw ${e.message}; update simulasiHasilUjian if the page gained new dependencies`); }
  };
  return { el, konteks, isiDom, jalankan };
}
const IDENTITAS_DOSEN = { nama: "Dedik Romahadi", nim: "DOSEN", role: "dosen" };
let examPrivasiHasil = 0;
for (const course of courseRoots) {
  for (const examName of ["UTS.html", "UAS.html"]) {
    const relative = `${course}/Exam/${examName}`;
    const exam = fs.readFileSync(path.join(root, relative), "utf8");
    for (const required of [
      "// ═══ PRIVASI-HASIL-UJIAN:JS BEGIN",
      "  // PRIVASI-HASIL-UJIAN:PERAN BEGIN",
      "  // PRIVASI-HASIL-UJIAN:PREVIEW BEGIN",
      "  // PRIVASI-HASIL-UJIAN:RENDER BEGIN",
      "  // PRIVASI-HASIL-UJIAN:LEADERBOARD BEGIN",
      "function _dosenUjianTerverifikasi(me) {\n",
      "  return !!(me && me.role === 'dosen' && typeof me.nama === 'string' && me.nama.toLowerCase() === 'dedik romahadi');\n",
      "function _dataKelasUjianBoleh() {\n  // Mode Preview tidak pernah melihat data kelas, apa pun identitas yang\n  // kebetulan tersimpan di localStorage.\n  if (window._previewMode) return false;\n",
      "  _kosongkanRosterUjian();          // daftar online, badge, jumlah (buka-asisten-ujian.mjs)\n  _kosongkanPapanKelasUjian();\n",
      "      // PRIVASI-HASIL-UJIAN:AUTOLOGIN BEGIN",
      "      // PRIVASI-HASIL-UJIAN:PEMILIH BEGIN",
      "  // PRIVASI-HASIL-UJIAN:SOAL-DOSEN BEGIN",
      "      // PRIVASI-HASIL-UJIAN:MASTER BEGIN",
      "    // PRIVASI-HASIL-UJIAN:GERBANG-SOAL BEGIN",
      "  // PRIVASI-HASIL-UJIAN:MUAT-SOAL BEGIN",
      "function _identitasUjianDikenal(me) {\n",
      // Kartu tamu yang sudah terpasang diganti begitu masuk Mode Preview.
      "&& kartu.getAttribute('data-ajakan') === ajakan",
      PLACEHOLDER_AWAL,
      AJAKAN_TAMU,
      AJAKAN_PREVIEW,
    ]) {
      if (!exam.includes(required)) throw new Error(`${relative}: lecturer-only class data gate missing ${required.split("\n")[0]}`);
    }
    // Ajakan Mode Preview menunjuk tombol banner yang memang ada di halaman.
    if (!exam.includes('<button onclick="exitPreviewMode()"') || !exam.includes(">Keluar Preview</button>")) {
      throw new Error(`${relative}: the Mode Preview placeholder points to the banner's "Keluar Preview" button, which is missing`);
    }

    // SATU aturan dosen untuk seluruh halaman (lanjutan 26 September 2026).
    // Auto-login jadwal dulu memakai `me.nama.toLowerCase() === 'dedik romahadi'`
    // (nama saja, tanpa role) untuk melewati gerbang jam mulai; identitas
    // format lama {nama:'Dedik Romahadi'} atau {role:'dosen'} bernama lain jadi
    // setengah-login. Perbandingan nama dosen kini hanya boleh ada di
    // _dosenUjianTerverifikasi.
    {
      const aturanDosen = ambilFungsi(exam, "function _dosenUjianTerverifikasi(me) {", relative);
      const sisa = exam.replace(aturanDosen, "");
      const nama = /toLowerCase\(\)\s*===?\s*['"]dedik romahadi['"]/i.exec(sisa);
      if (nama) throw new Error(`${relative}: lecturer name comparison outside _dosenUjianTerverifikasi (one lecturer rule for the page): …${sisa.slice(Math.max(0, nama.index - 60), nama.index + 40).replace(/\n/g, "⏎")}…`);
      const jadwal = ambilFungsi(exam, "function _handleScheduleReady() {", relative);
      if (!jadwal.includes("\n      const _isDosen = _dosenUjianTerverifikasi(me);\n      if (!_identitasUjianDikenal(me)) return;\n") || (jadwal.match(/_isDosen\s*=/g) || []).length !== 1) {
        throw new Error(`${relative}: _handleScheduleReady auto-login must take _isDosen from _dosenUjianTerverifikasi and skip identities that are neither the verified lecturer nor a student`);
      }
      const soal = ambilFungsi(exam, "async function _activateDosenQuestionView() {", relative);
      const pertamaSoal = soal.split("\n").slice(2).find((b) => b.trim() && !b.trim().startsWith("//"));
      if (pertamaSoal !== "  if (!_dosenUjianTerverifikasi(me)) return;") {
        throw new Error(`${relative}: _activateDosenQuestionView must be gated by _dosenUjianTerverifikasi, found: ${pertamaSoal}`);
      }
      // Penjaga yang MEMBATASI (soal hanya-baca, ekspor mati) sengaja tetap
      // berbasis role: identitas {role:'dosen'} apa pun tidak bisa menjawab.
      if ((exam.match(/\n  const isDosenView = !!\(me && me\.role === 'dosen'\);\n  if \(!window\._previewMode && !isDosenView\) return false;\n/g) || []).length !== 2) {
        throw new Error(`${relative}: _previewGuard/_previewExportGuard must stay role-based (read-only for any 'dosen' identity)`);
      }
      // Gerbang wadah soal dan permintaan soal mode dosen juga MEMBUKA fitur
      // dosen, jadi memakai aturan tunggal (GERBANG-SOAL, MUAT-SOAL). Selain
      // kedua penjaga di atas, tidak ada variabel isDosen* yang diambil dari
      // `role === 'dosen'` saja.
      const jenis = examName.slice(0, 3);
      const gerbangSoal = ambilFungsi(exam, `function _update${jenis}AccessGate() {`, relative);
      if ((gerbangSoal.match(/\bisDosen\s*=/g) || []).length !== 1 || !gerbangSoal.includes("\n    const isDosen = _dosenUjianTerverifikasi(me);\n    // PRIVASI-HASIL-UJIAN:GERBANG-SOAL END")) {
        throw new Error(`${relative}: _update${jenis}AccessGate must take isDosen from _dosenUjianTerverifikasi (PRIVASI-HASIL-UJIAN:GERBANG-SOAL)`);
      }
      const muatSoal = ambilFungsi(exam, `async function _ensure${jenis}QuestionsLoaded() {`, relative);
      if ((muatSoal.match(/\bisDosenNow\s*=/g) || []).length !== 1 || !muatSoal.includes("\n  const isDosenNow = _dosenUjianTerverifikasi(me);\n  // PRIVASI-HASIL-UJIAN:MUAT-SOAL END")) {
        throw new Error(`${relative}: _ensure${jenis}QuestionsLoaded must take isDosenNow from _dosenUjianTerverifikasi (PRIVASI-HASIL-UJIAN:MUAT-SOAL)`);
      }
      for (const m of exam.replace(RX_BLOK_AI, "").matchAll(/\b(_?isDosen\w*)\s*=\s*[^;\n]*\brole\s*===?\s*['"]dosen['"]/g)) {
        if (m[1] !== "isDosenView") throw new Error(`${relative}: ${m[1]} is taken from role === 'dosen' alone; anything that opens a lecturer feature must use _dosenUjianTerverifikasi`);
      }
      // Perilaku blok halaman itu sendiri untuk identitas asli, lama, dan rekaan.
      const blok = (awal, akhir) => ambilBlok(exam, awal, akhir, relative);
      const kodeAturan = ambilBlok(exam, "// ═══ PRIVASI-HASIL-UJIAN:JS BEGIN", "// ═══ PRIVASI-HASIL-UJIAN:JS END", relative);
      const ctx = vm.createContext({ window: {}, document: { getElementById: () => null }, console: { warn() {} } });
      vm.runInContext(kodeAturan, ctx, { filename: `${relative}#aturan-dosen` });
      const autologin = vm.runInContext(`(function (me) {\n${blok("      // PRIVASI-HASIL-UJIAN:AUTOLOGIN BEGIN", "      // PRIVASI-HASIL-UJIAN:AUTOLOGIN END")}      return { isDosen: _isDosen };\n})`, ctx);
      const pemilih = vm.runInContext(`(function (_me) {\n${blok("      // PRIVASI-HASIL-UJIAN:PEMILIH BEGIN", "      // PRIVASI-HASIL-UJIAN:PEMILIH END")}      return 'sembunyikan-bila-perlu';\n})`, ctx);
      const tinjauSoal = vm.runInContext(`(function (me) {\n${blok("  // PRIVASI-HASIL-UJIAN:SOAL-DOSEN BEGIN", "  // PRIVASI-HASIL-UJIAN:SOAL-DOSEN END")}  return 'aktif';\n})`, ctx);
      const wadahSoal = vm.runInContext(`(function (me) {\n${blok("    // PRIVASI-HASIL-UJIAN:GERBANG-SOAL BEGIN", "    // PRIVASI-HASIL-UJIAN:GERBANG-SOAL END")}    return isDosen;\n})`, ctx);
      const soalModeDosen = vm.runInContext(`(function (me) {\n${blok("  // PRIVASI-HASIL-UJIAN:MUAT-SOAL BEGIN", "  // PRIVASI-HASIL-UJIAN:MUAT-SOAL END")}  return isDosenNow;\n})`, ctx);
      const mhs = { nama: DATA_UJI.student.nama, nim: DATA_UJI.student.nim, role: "student" };
      for (const [label, me, dosen, dikenal] of [
        ["real lecturer", IDENTITAS_DOSEN, true, true],
        ["lecturer name in capitals", { ...IDENTITAS_DOSEN, nama: "DEDIK ROMAHADI" }, true, true],
        ["student", mhs, false, true],
        ["legacy student without role", { nama: mhs.nama, nim: mhs.nim }, false, true],
        ["legacy lecturer identity without role", { nama: "Dedik Romahadi" }, false, false],
        ["role-less identity with a NIM (a student everywhere on the page)", { nama: "Dedik Romahadi", nim: "DOSEN" }, false, true],
        ["crafted dosen with another name", { role: "dosen", nama: "X" }, false, false],
        ["crafted dosen with a student's NIM", { role: "dosen", nama: mhs.nama, nim: mhs.nim }, false, false],
        ["lecturer name with student role, no NIM", { nama: "Dedik Romahadi", role: "student" }, false, false],
      ]) {
        const a = autologin(me);
        if (dikenal ? !(a && a.isDosen === dosen) : a !== undefined) {
          throw new Error(`${relative}: auto-login for ${label} ${JSON.stringify(me)} should ${dikenal ? `restore the session with _isDosen=${dosen}` : "not restore the session"}, got ${JSON.stringify(a)}`);
        }
        if ((pemilih(me) === undefined) === dikenal) throw new Error(`${relative}: role picker for ${label} should ${dikenal ? "be skippable" : "stay visible"}`);
        if ((tinjauSoal(me) === "aktif") !== dosen) throw new Error(`${relative}: lecturer question view for ${label} should ${dosen ? "" : "not "}activate`);
        if (wadahSoal(me) !== dosen) throw new Error(`${relative}: question-container gate for ${label} should ${dosen ? "" : "not "}treat it as the lecturer`);
        if (soalModeDosen(me) !== dosen) throw new Error(`${relative}: lecturer-mode question fetch for ${label} should ${dosen ? "" : "not "}be sent`);
      }
    }

    // "Jumlah Absen" dosen sesudah roster dimuat: fetchMasterStudents dulu
    // memanggil updateLeaderboard kedua kali dengan variabel jadwal-berakhir
    // yang tidak pernah didefinisikan (selalu false), menimpa statistik benar
    // dari renderVisitors.
    if (exam.includes("_scheduleExpired")) throw new Error(`${relative}: undefined _scheduleExpired is used again (lecturer Absen stats go stale after the roster loads)`);
    periksaStatistikAbsen(exam, relative);
    periksaBobotUjian(exam, relative);
    if ((exam.match(/updateLeaderboard\(/g) || []).length !== 2) {
      throw new Error(`${relative}: updateLeaderboard must only be defined once and called once (from renderVisitors, with schedExpired from the current schedule)`);
    }

    // _applyRoleVisibility memakai aturan dosen yang sama dan merender ulang
    // tab Hasil begitu peran berubah (login dosen dari layar tamu/Preview).
    const peran = ambilFungsi(exam, "function _applyRoleVisibility() {", relative);
    if (!peran.includes("\n  const isDosen = _dosenUjianTerverifikasi(me);") || /toLowerCase\(\) === 'dedik romahadi'/.test(peran)) {
      throw new Error(`${relative}: _applyRoleVisibility must take isDosen from _dosenUjianTerverifikasi (one lecturer rule for the page)`);
    }
    if (!/\n  _segarkanHasilUjian\(\);\n  \/\/ PRIVASI-HASIL-UJIAN:PERAN END[^\n]*\n\}\n$/.test(peran)) {
      throw new Error(`${relative}: _applyRoleVisibility must end by re-rendering the Hasil tab (_segarkanHasilUjian) so a lecturer login shows class data at once`);
    }

    // enterPreviewMode merender ulang tepat sesudah flag Preview dinyalakan:
    // data kelas yang sudah dirender untuk identitas dosen tersimpan dibuang
    // seketika, bukan pada event RTDB berikutnya atau interval 30 detik.
    const AWAL_PREVIEW = "window.enterPreviewMode = async function() {\n  await signOut(_auth).catch(() => {});\n  window._previewMode = true;\n  // PRIVASI-HASIL-UJIAN:PREVIEW BEGIN";
    if (exam.split(AWAL_PREVIEW).length !== 2) {
      throw new Error(`${relative}: enterPreviewMode must re-render the Hasil tab right after window._previewMode = true (PRIVASI-HASIL-UJIAN:PREVIEW)`);
    }
    const blokPreview = ambilBlok(exam, "  // PRIVASI-HASIL-UJIAN:PREVIEW BEGIN", "  // PRIVASI-HASIL-UJIAN:PREVIEW END", relative);
    const kodePreview = blokPreview.split("\n").filter((b) => b.trim() && !b.trim().startsWith("//"));
    if (kodePreview.length !== 1 || kodePreview[0] !== "  _segarkanHasilUjian();") {
      throw new Error(`${relative}: PRIVASI-HASIL-UJIAN:PREVIEW must only call _segarkanHasilUjian(), found: ${kodePreview.join(" | ")}`);
    }

    // renderVisitors: gerbang tepat sesudah cabang mahasiswa, sebelum tulisan
    // data kelas apa pun.
    const rv = ambilFungsi(exam, "function renderVisitors(visitors){", relative);
    const akhirMhs = rv.indexOf(PENUTUP_CABANG_MHS);
    const GERBANG = "  if (!_dataKelasUjianBoleh()) {\n    _tampilkanHasilTanpaDataKelas();\n    return;\n  }\n  _pulihkanTataHasilDosen();\n";
    const gerbang = rv.indexOf(GERBANG);
    if (akhirMhs < 0 || gerbang < 0) {
      throw new Error(`${relative}: renderVisitors lecturer-only gate (_dataKelasUjianBoleh) missing after the student branch`);
    }
    const antara = rv.slice(akhirMhs + PENUTUP_CABANG_MHS.length, gerbang).split("\n").filter((b) => b.trim() && !b.trim().startsWith("//"));
    if (antara.length) throw new Error(`${relative}: code runs between the student branch and the lecturer-only gate: ${antara[0].trim()}`);
    for (const tulis of [
      "document.getElementById('fabCount').textContent=",
      "updateLeaderboard(visitors, schedExpired);",
      "document.getElementById('vpBadge').textContent=",
      "listEl.innerHTML=",
      "tableEl.innerHTML=masterStudents",
    ]) {
      const i = rv.indexOf(tulis, akhirMhs);
      if (i < 0 || i < gerbang) throw new Error(`${relative}: ${tulis} must stay behind the lecturer-only gate in renderVisitors`);
    }
    // updateLeaderboard: gerbang di baris pertama (fetchMasterStudents memanggilnya untuk siapa pun).
    const lb = ambilFungsi(exam, "function updateLeaderboard(visitors, schedExpired){", relative);
    const pernyataanPertama = lb.split("\n").slice(1).find((b) => b.trim() && !b.trim().startsWith("//"));
    if (pernyataanPertama !== "  if (!_dataKelasUjianBoleh()) { _kosongkanPapanKelasUjian(); return; }") {
      throw new Error(`${relative}: updateLeaderboard must start with the lecturer-only gate, found: ${pernyataanPertama}`);
    }
    const blokPrivasi = ambilBlok(exam, "// ═══ PRIVASI-HASIL-UJIAN:JS BEGIN", "// ═══ PRIVASI-HASIL-UJIAN:JS END", relative);
    if (/masterStudents|onlinePresence|onlineVisited|visitMap/.test(blokPrivasi)) {
      throw new Error(`${relative}: PRIVASI-HASIL-UJIAN helpers must only gate and clear class data, never read or fill it`);
    }

    // Perilaku, dijalankan dari kode halaman itu sendiri.
    const { el, konteks, isiDom, jalankan } = simulasiHasilUjian(exam, relative);
    const aturan = vm.runInContext("_dosenUjianTerverifikasi", konteks);
    for (const [me, harap] of [
      [IDENTITAS_DOSEN, true], [{ ...IDENTITAS_DOSEN, nama: "DEDIK ROMAHADI" }, true], [null, false], [{}, false],
      [{ ...IDENTITAS_DOSEN, role: "student" }, false], [{ ...IDENTITAS_DOSEN, nama: "Dosen Lain" }, false],
      [{ ...IDENTITAS_DOSEN, nama: 42 }, false], [{ nim: DATA_UJI.student.nim, nama: DATA_UJI.student.nama, role: "student" }, false],
    ]) {
      if (aturan(me) !== harap) throw new Error(`${relative}: _dosenUjianTerverifikasi(${JSON.stringify(me)}) should be ${harap}`);
    }
    const tanpaDataKelas = (label) => {
      const isi = isiDom();
      const bocor = isi.match(RX_DATA_TEMAN);
      if (bocor) throw new Error(`${relative}: ${label} still gets class data in the DOM (${bocor[0]})`);
      if (!el.visitorTableBody.innerHTML.includes(PLACEHOLDER_AWAL)) throw new Error(`${relative}: ${label} does not get the class-data placeholder`);
      // Ajakan sesuai konteks: Mode Preview tidak punya formulir login.
      const ajakan = konteks.window._previewMode ? AJAKAN_PREVIEW : AJAKAN_TAMU;
      if (!el.visitorTableBody.innerHTML.includes(PLACEHOLDER_AWAL + ajakan)) {
        throw new Error(`${relative}: ${label}: placeholder call to action should read "${ajakan}"`);
      }
      if (el.leaderboardPanel.style.display !== "none" || el["(judul tabel)"].style.display !== "none") throw new Error(`${relative}: ${label} still sees the leaderboard or the table header`);
      for (const id of ["vpList", "vpBadge", "fabCount", "rajinList", "santaiList"]) {
        if (`${el[id].innerHTML}${el[id].textContent}`.trim()) throw new Error(`${relative}: ${label} leaves #${id} filled`);
      }
    };
    const denganDataKelas = (label) => {
      const isi = isiDom();
      for (const perlu of ["41399000011", "41399000013", "41300000099"]) {
        if (!el.visitorTableBody.innerHTML.includes(perlu)) throw new Error(`${relative}: ${label}: lecturer class table lost ${perlu}`);
      }
      if (!/PEERONLINE/.test(el.vpList.innerHTML) || el.vpBadge.textContent !== "3 online" || String(el.fabCount.textContent) !== "3") {
        throw new Error(`${relative}: ${label}: lecturer online roster not rendered`);
      }
      if (!/PEERTOP/.test(el.rajinList.innerHTML) || !/PEER/.test(isi)) throw new Error(`${relative}: ${label}: lecturer leaderboard not rendered`);
      if (el.leaderboardPanel.style.display === "none" || el["(judul tabel)"].style.display !== "flex") throw new Error(`${relative}: ${label}: lecturer leaderboard/table header stay hidden`);
    };
    const render = (label) => jalankan("renderVisitors(latestVisitors); updateLeaderboard(latestVisitors, false);", label);

    // Tamu di layar login.
    render("guest"); tanpaDataKelas("guest");
    // Kartu placeholder: satu elemen bertanda, tidak ditulis ulang pada render
    // berikutnya dalam konteks yang sama (render tiap event RTDB / 30 detik).
    {
      const kartu = el.visitorTableBody.firstElementChild;
      if (el.visitorTableBody.childElementCount !== 1 || !kartu || kartu.getAttribute("data-privasi-hasil") !== "tanpa-data-kelas" || kartu.getAttribute("data-ajakan") !== "tamu") {
        throw new Error(`${relative}: guest placeholder must be one card marked data-privasi-hasil="tanpa-data-kelas" data-ajakan="tamu"`);
      }
      const tulis = el.visitorTableBody.tulis;
      render("guest (same card)");
      if (el.visitorTableBody.tulis !== tulis) throw new Error(`${relative}: guest placeholder is rewritten on every render (the already-rendered check never matches)`);
    }
    // Mode Preview, termasuk bila identitas dosen kebetulan tersimpan. Kartu
    // tamu yang sudah terpasang HARUS diganti ajakan Preview (data-ajakan
    // termasuk dalam pemeriksaan "kartu sudah terpasang").
    konteks.window._previewMode = true; render("preview"); tanpaDataKelas("preview (card switched from the guest card)");
    konteks.identitas = IDENTITAS_DOSEN; render("preview+dosen"); tanpaDataKelas("preview with a stored lecturer identity");
    konteks.window._previewMode = false;
    // Identitas 'dosen' yang bukan dosen pengampu.
    konteks.identitas = { ...IDENTITAS_DOSEN, nama: "Dosen Lain" }; render("other dosen"); tanpaDataKelas("unverified dosen identity");
    // Tamu → dosen login: _segarkanHasilUjian (dipanggil _applyRoleVisibility) langsung memunculkan data kelas.
    konteks.identitas = null; render("guest again"); tanpaDataKelas("guest (again)");
    konteks.identitas = IDENTITAS_DOSEN; jalankan("_segarkanHasilUjian();", "guest->dosen");
    denganDataKelas("guest -> lecturer login (_segarkanHasilUjian)");
    render("dosen"); denganDataKelas("lecturer");
    // "Jumlah Absen" dosen tepat sesudah roster dimuat: jalankan render ulang
    // fetchMasterStudents halaman itu sendiri dengan jadwal yang sudah berakhir.
    // Harus 5 total / 2 hadir (poin > 0) / 3 absen (Bolos: dua mahasiswa 0 poin
    // + ROSTER ONLY yang tidak pernah akses). Dulu panggilan kedua dengan
    // variabel yang tidak terdefinisi menimpanya menjadi 0 absen.
    konteks.currentSchedule = { start: new Date(Date.now() - 4 * 3600000).toISOString(), end: new Date(Date.now() - 3600000).toISOString(), extension: 120 };
    jalankan(ambilBlok(exam, "    // Bug fix (Apr 2026): trigger re-render setelah master list tersedia,", "    } catch(e) { console.warn('[Visitor] Re-render after master load failed:', e); }", relative), "roster loaded (fetchMasterStudents)");
    {
      const statistik = ["statTotalMhs", "statHadir", "statAbsen"].map((id) => String(el[id].textContent)).join("/");
      if (statistik !== "5/2/3") throw new Error(`${relative}: lecturer stats right after the roster loads (expired schedule) are ${statistik}, expected 5/2/3 (Total/Hadir/Absen)`);
    }
    denganDataKelas("lecturer after roster load");
    konteks.currentSchedule = null;
    // Dosen → Mode Preview (identitas dosen tetap tersimpan): blok PREVIEW
    // halaman itu sendiri langsung membuang data kelas yang sudah dirender.
    konteks.window._previewMode = true; jalankan(blokPreview, "lecturer->preview");
    tanpaDataKelas("lecturer -> Mode Preview (enterPreviewMode, before any new RTDB event)");
    konteks.window._previewMode = false; render("dosen again"); denganDataKelas("lecturer (again)");
    // Dosen → logout paksa (identitas dihapus): data kelas langsung dibuang.
    konteks.identitas = null; jalankan("_segarkanHasilUjian();", "forced logout"); tanpaDataKelas("after forced logout");
    // Mahasiswa: tetap hanya kartu nilai sendiri, papan peringkat tidak terisi.
    konteks.identitas = { nim: DATA_UJI.student.nim, nama: DATA_UJI.student.nama, role: "student" };
    render("student");
    const bocorMhs = isiDom().match(RX_DATA_TEMAN);
    if (bocorMhs) throw new Error(`${relative}: student gets class data in the DOM (${bocorMhs[0]})`);
    if (!el.visitorTableBody.innerHTML.includes("Nilai Anda") && !el.visitorTableBody.innerHTML.includes("Belum Ada Data")) {
      throw new Error(`${relative}: student no longer gets the own-score card`);
    }
    examPrivasiHasil += 1;
  }
}
if (examPrivasiHasil !== 12) throw new Error(`Expected 12 UTS/UAS pages with lecturer-only class data, found ${examPrivasiHasil}`);

// Label navbar halaman ujian = label course di ke-14 halaman modulnya
// (scripts/label-nav-ujian.mjs; CAD lewat scripts/cad-exam/bangun.py). UTS/UAS
// Sistem Kendali Cerdas, Teknik Tenaga Listrik, dan Pemodelan CAD sempat
// berlabel "GETARANMESIN // UTS" — sisa templat Getaran Mekanik yang ikut
// tersalin tanpa ada yang menagihnya.
const RX_NAV_BRAND = /<span class="nav-brand"><span class="pulse"><\/span><span>([A-Z0-9]+) \/\/ ([A-Z]+\d*)<\/span><\/span>/g;
let examNav = 0;
for (const course of courseRoots) {
  const modulDir = path.join(root, course, "Modul");
  const labels = new Set();
  for (const f of fs.readdirSync(modulDir).filter((x) => /^Modul-\d+\.html$/.test(x))) {
    const nav = [...fs.readFileSync(path.join(modulDir, f), "utf8").matchAll(RX_NAV_BRAND)];
    if (nav.length !== 1) throw new Error(`${course}/Modul/${f}: expected exactly one "<LABEL> // <n>" navbar brand, found ${nav.length}`);
    labels.add(nav[0][1]);
  }
  if (labels.size !== 1) throw new Error(`${course}: module navbar labels disagree (${[...labels].join(", ")})`);
  const label = [...labels][0];
  if (course !== "Getaran-Mekanik" && label === "GETARANMESIN") throw new Error(`${course}: navbar label is the Getaran Mekanik template leftover`);
  for (const kind of ["UTS", "UAS"]) {
    const relative = `${course}/Exam/${kind}.html`;
    const exam = fs.readFileSync(path.join(root, relative), "utf8");
    const nav = [...exam.matchAll(RX_NAV_BRAND)];
    if (nav.length !== 1 || nav[0][1] !== label || nav[0][2] !== kind) {
      throw new Error(`${relative}: navbar brand must read "${label} // ${kind}" like this course's modules, found ${nav.map((m) => `"${m[1]} // ${m[2]}"`).join(", ") || "none"} (run node scripts/label-nav-ujian.mjs)`);
    }
    if (course !== "Getaran-Mekanik" && exam.includes("GETARANMESIN")) throw new Error(`${relative}: Getaran Mekanik template label GETARANMESIN left on a non-Getaran exam page`);
    examNav += 1;
  }
}
if (examNav !== 12) throw new Error(`Expected 12 UTS/UAS pages with the course navbar label, found ${examNav}`);

// Draft UTS/UAS (scripts/draft-ujian.mjs, 29 September 2026). _draftKey ke-12
// halaman ujian dulu membaca LOCAL_IDENTITY/MODULE_ID — const skrip module yang
// tidak terlihat dari skrip klasik — sehingga selalu null: draft kode, tautan
// Drive, dan angka bacaan CAD tidak pernah tersimpan maupun dipulihkan. Soal
// datang dari getExamQuestions sesudah PIN, jadi draft yang dimuat sebelum kartu
// ada tidak punya tempat, dan simpanan sebelum kartu ada menulis kode kosong di
// atas draft. PENJAGA v2: data Firebase harus sudah dimuat UNTUK kunci draft itu
// (_markLoaded saat identitas + sesi PIN ada) — pemuatan tanpa sesi PIN (tab
// baru sebelum PIN, form login sesudah Keluar) tidak dihitung, supaya draft lama
// tidak menutupi kode ledger soal yang sudah dinilai — dan kolom terkunci tidak
// diisi draft. Pemeriksaan: struktur (prasyarat injector termasuk _markLoaded dan
// daftar pemanggil _loadDraft, blok KUNCI/PENJAGA byte-sama dengan templat,
// PENJAGA tepat sebelum skrip module, EXAM_ID sesuai path dan unik) + perilaku
// di node:vm memakai _saveDraft/_loadDraft ASLI tiap halaman dan _markLoaded
// persis bentuk halaman (DOM tiruan) + uji mutasi (tiap mutasi wajib diterapkan
// DAN ditolak; mutasi yang jangkarnya hilang menggagalkan validator).
const draftUjian = await import(new URL("./draft-ujian.mjs", import.meta.url));
const EXAM_ID_KURSUS = {
  "Engineering-Mathematics": "math4", "Getaran-Mekanik": "getaran-mekanik", "Optimalisasi-dan-Automasi": "optoauto",
  "Sistem-Kendali-Cerdas": "sisken", "Teknik-Tenaga-Listrik": "teknik-tenaga-listrik", "Pemodelan-Computer-Aided-Design": "pemodelan-cad",
};
const DRAFT_NIM_UJI = "41300000187";      // rekaan: bukan akun simulasi, bukan NIM nyata
const DRAFT_HASH_UJI = "d".repeat(64);    // hash PIN rekaan
const SARAN_DRAFT = "; jalankan node scripts/draft-ujian.mjs";
const SELEKTOR_KARTU_DRAFT = 'textarea[id^="code-c"], input[id^="nilai-c"]';
const KUNCI_DRAFT_LAMA_UJI = "function _draftKey() {\n  try {\n    const me = JSON.parse(localStorage.getItem(LOCAL_IDENTITY) || 'null');\n    if (!me || !me.nim || me.role === 'dosen') return null;\n    return 'uji_draft_' + MODULE_ID + '_' + me.nim;\n  } catch(e) { return null; }\n}";

function fungsiDraftUjian(html, awal, relative) {
  const i = html.indexOf(awal);
  const j = i < 0 ? -1 : draftUjian.akhirFungsi(html, i);
  if (i < 0 || j < 0) throw new Error(`${relative}: ${awal} not found`);
  return html.slice(i, j + 1);
}

/** _draftKey/_saveDraft/_loadDraft halaman + _markLoaded + skrip PENJAGA di node:vm (DOM, localStorage, pewaktu tiruan). */
function sandboxDraftUjian(b, opsi = {}) {
  const { examId = "uji-ujian-uts", me = { nama: "UJI DRAFT", nim: DRAFT_NIM_UJI, role: "student" }, pinHash = DRAFT_HASH_UJI, preview = false, isi = {} } = opsi;
  const el = new Map(), pendengar = [], timer = [], tulisan = [], toko = new Map(Object.entries(isi));
  const buat = (id, tagName, className = "") => { const e = { id, tagName, className, value: "", disabled: false, style: {} }; el.set(id, e); return e; };
  const kolomKartu = () => [...el.values()].filter((e) => (e.tagName === "TEXTAREA" && e.id.startsWith("code-c")) || (e.tagName === "INPUT" && e.id.startsWith("nilai-c")));
  const document = {
    getElementById: (id) => el.get(id) || null,
    querySelector: (sel) => { if (sel !== SELEKTOR_KARTU_DRAFT) throw new Error(`unexpected selector ${sel}`); return kolomKartu()[0] || null; },
    querySelectorAll: (sel) => {
      if (sel === SELEKTOR_KARTU_DRAFT) return kolomKartu();
      if (sel !== ".nilai-input") throw new Error(`unexpected selector ${sel}`);
      return [...el.values()].filter((e) => e.className.split(/\s+/).includes("nilai-input"));
    },
    addEventListener: (jenis, fn) => { if (jenis === "input") pendengar.push(fn); },
  };
  const localStorage = {
    getItem: (k) => (toko.has(k) ? toko.get(k) : null),
    setItem: (k, v) => { tulisan.push({ k, isi: JSON.parse(String(v)), kartu: kolomKartu().length > 0 }); toko.set(k, String(v)); },
    removeItem: (k) => { toko.delete(k); },
  };
  const ctx = { document, localStorage, console: { log() {}, warn() {}, error() {} }, setTimeout: (fn) => { timer.push(fn); return timer.length; }, clearTimeout() {} };
  vm.createContext(ctx);
  vm.runInContext("var window = this;", ctx);
  Object.assign(ctx, { EXAM_ID: examId, _previewMode: preview, _sessionPinHash: pinHash, __siap: false, getIdentityLocal: () => me });
  ctx.__render = () => {
    if (b.cad) { buat("nilai-c1", "INPUT", "nilai-input"); buat("nilai-c2", "INPUT", "nilai-input"); }
    else { buat("code-c1", "TEXTAREA", "code-textarea"); buat("code-c11", "TEXTAREA", "code-textarea"); }
  };
  if (!b.cad) buat("gdrive-link", "INPUT");
  const R = `render${b.perender}Questions`;
  // Perender tiruan: kartu + jadwal _loadDraft milik perender CAD (bila halaman memilikinya).
  vm.runInContext(`let _firebaseStateLoaded = false;
function checkExportReady() { if (window.__siap) _saveDraft(); }
function checkForumReady() {}
function _refreshTugasBtn() {}
function ${R}() { window.__render();${b.jadwalRender ? ` ${draftUjian.JADWAL_RENDER}` : ""} }
${b.kunci}
${b.simpan}
${b.muat}
window._saveDraft = _saveDraft;
window._loadDraft = _loadDraft;
window._draftKey  = _draftKey;
window.${R} = ${R};`, ctx);
  const skrip = /^<!--[^\n]*-->\n<script>\n([\s\S]*?)<\/script>\n<!--[^\n]*-->$/.exec(b.penjaga);
  if (!skrip) throw new Error("DRAFT-UJIAN:PENJAGA must wrap exactly one classic <script>");
  vm.runInContext(skrip[1], ctx);
  // _markLoaded persis bentuk halaman (akhir _loadScoredQuestions, skrip module).
  vm.runInContext(`window.__markLoaded = (function () {\n${draftUjian.MARK_LOADED}\n  return _markLoaded;\n})();`, ctx);
  return {
    ctx, el, tulisan, toko, buat,
    jalan: (s) => vm.runInContext(s, ctx),
    // _loadScoredQuestions selesai (marker & kode ledger sudah diterapkan ke kartu yang ada).
    markLoaded: () => vm.runInContext("window.__markLoaded();", ctx),
    waktu: (n = Infinity) => { for (let k = 0; timer.length && k < n; k += 1) timer.shift()(); },
    ketik: (id, v) => { const e = el.get(id); e.value = v; for (const fn of pendengar) fn({ target: e }); },
  };
}

function ujiPerilakuDraftUjian(b, label) {
  const gagal = (m) => { throw new Error(`${label}: draft ${m}${SARAN_DRAFT}`); };
  const K = `draft_ujian_uji-ujian-uts_${DRAFT_NIM_UJI}`;
  const simpanan = JSON.stringify(b.cad
    ? { nilai: { c1: "12,5", c2: "7" }, savedAt: "2026-09-29T00:00:00.000Z" }
    : { gdrive: "https://drive.google.com/drive/folders/UJI", fq1: "", fq2: "", fq3: "", code: { c1: "print(1)", c11: "print(11)" }, savedAt: "2026-09-29T00:00:00.000Z" });
  const kolom = b.cad ? ["nilai-c1", "nilai-c2"] : ["code-c1", "code-c11", "gdrive-link"];
  const harap = JSON.stringify(b.cad ? ["12,5", "7"] : ["print(1)", "print(11)", "https://drive.google.com/drive/folders/UJI"]);
  const harapSisa = JSON.stringify(JSON.parse(harap).slice(1));
  const isian = (s) => kolom.map((id) => (s.el.get(id) || { value: null }).value);
  const tanpaIsi = (w) => (b.cad ? !(w.isi.nilai && w.isi.nilai.c1) : !(w.isi.code && w.isi.code.c1 && w.isi.code.c11));
  const render = `render${b.perender}Questions();`;

  // Kunci per ujian + NIM, terjangkau dari skrip klasik.
  let s = sandboxDraftUjian(b, { isi: { [K]: simpanan } });
  if (s.jalan("_draftKey()") !== K) gagal(`key must be draft_ujian_<window.EXAM_ID>_<NIM>, got ${JSON.stringify(s.jalan("_draftKey()"))}`);
  // Sebelum data Firebase dan kartu soal ada: tidak ada tulisan.
  s.ctx.__siap = true;
  s.jalan("_saveDraft(); _loadDraft(); checkExportReady();");
  if (s.tulisan.length) gagal("written before the Firebase state was loaded");
  // Firebase siap (_markLoaded dengan kunci), kartu soal (getExamQuestions) belum dirender: tidak dimuat, tidak ditulis.
  s.markLoaded();
  s.jalan("_loadDraft(); checkExportReady(); _saveDraft();");
  if (s.tulisan.length) gagal(`written before the question cards exist (overwrites the draft with ${b.cad ? "nilai:{}" : "code:{}"})`);
  if (s.jalan("window._draftSudahDimuat()") || isian(s).some(Boolean)) gagal("loaded before the question cards exist");
  // Render → dimuat sesudah kartu ada; setiap tulisan membawa isian yang dipulihkan.
  s.jalan(render);
  s.waktu();
  if (JSON.stringify(isian(s)) !== harap) gagal(`not restored after the questions rendered: ${JSON.stringify(isian(s))}`);
  if (!s.jalan("window._draftSudahDimuat()")) gagal("not marked loaded after render");
  if (s.tulisan.length > 3) gagal(`one load wrote ${s.tulisan.length}x (load not marked before the original _loadDraft?)`);
  if (s.tulisan.some((w) => w.k !== K || !w.kartu || tanpaIsi(w))) gagal("a write lost the restored code/number");
  // Ketikan di kolom kode / tautan Drive / angka bacaan tersimpan; kolom lain tidak.
  const n0 = s.tulisan.length;
  if (b.cad) s.ketik("nilai-c1", "99");
  else { s.ketik("code-c1", "print(2)"); s.ketik("gdrive-link", "https://drive.google.com/drive/folders/BARU"); }
  const akhir = JSON.parse(s.toko.get(K));
  if (s.tulisan.length === n0 || (b.cad ? akhir.nilai.c1 !== "99" || akhir.nilai.c2 !== "7"
    : akhir.code.c1 !== "print(2)" || akhir.code.c11 !== "print(11)" || akhir.gdrive !== "https://drive.google.com/drive/folders/BARU")) {
    gagal("typing into a code/Drive/number field is not saved");
  }
  const n1 = s.tulisan.length;
  s.buat("vPin", "INPUT");
  s.ketik("vPin", "123456");
  if (s.tulisan.length !== n1) gagal("saved on input into a non-draft field");
  // Kartu lebih dulu, data Firebase belakangan (RTDB lambat): _loadDraft lain
  // sebelum _firebaseStateLoaded bukan tanda siap; _markLoaded yang memuat.
  s = sandboxDraftUjian(b, { isi: { [K]: simpanan } });
  s.jalan(render);
  s.jalan("_loadDraft();");
  s.waktu();
  if (s.tulisan.length || s.jalan("window._draftSudahDimuat()")) gagal("loaded before the Firebase state (markers, ledger code) was restored");
  s.markLoaded();
  s.waktu();
  if (JSON.stringify(isian(s)) !== harap) gagal("not restored when the Firebase state arrives after the render");
  // Simpanan pertama (checkExportReady sebelum _loadDraft) memuat draft lebih dulu.
  s = sandboxDraftUjian(b, { isi: { [K]: simpanan } });
  s.markLoaded();
  s.ctx.__render();
  s.ctx.__siap = true;
  s.jalan("checkExportReady();");
  if (!s.tulisan.length || s.tulisan.some(tanpaIsi) || JSON.stringify(isian(s)) !== harap) gagal("a save before _loadDraft overwrote the stored draft");
  // Firebase dimuat SEBELUM kunci ada (tab baru sebelum PIN; form login sesudah
  // Keluar): sesudah PIN + render draft belum boleh dimuat — kode ledger soal
  // yang sudah dinilai baru datang dari _loadScoredQuestions berikutnya dan
  // hanya mengisi kolom kosong. Sesudah itu ledger tetap tampil, kolom lain pulih.
  s = sandboxDraftUjian(b, { pinHash: null, isi: { [K]: simpanan } });
  s.markLoaded();
  s.ctx._sessionPinHash = DRAFT_HASH_UJI;
  s.jalan(render);
  s.waktu();
  s.ctx.__siap = true;
  s.jalan("checkExportReady();");
  if (s.tulisan.length || s.jalan("window._draftSudahDimuat()") || isian(s).some(Boolean)) {
    gagal("loaded before the Firebase state of this key (identity + PIN session) was restored — an old draft covers the graded ledger code");
  }
  const dinilai = s.el.get(kolom[0]);
  dinilai.value = "LEDGER";
  dinilai.disabled = true;
  s.markLoaded();
  s.waktu();
  if (dinilai.value !== "LEDGER") gagal(`covered the graded ledger code/number: ${JSON.stringify(dinilai.value)}`);
  if (JSON.stringify(isian(s).slice(1)) !== harapSisa) gagal("not restored into the ungraded fields after the keyed Firebase load");
  // Kartu dinilai sudah terkunci tetapi masih kosong (kode ledger terlambat,
  // angka CAD tanpa ledger): draft tidak mengisinya.
  s = sandboxDraftUjian(b, { isi: { [K]: simpanan } });
  s.markLoaded();
  s.jalan(render);
  s.el.get(kolom[0]).disabled = true;   // marker dari cache (pemulihan ulang visual 150 ms)
  s.waktu();
  if (s.el.get(kolom[0]).value !== "") gagal("filled a locked (graded) card from the draft");
  if (JSON.stringify(isian(s).slice(1)) !== harapSisa) gagal("not restored into the ungraded fields next to a locked card");
  // Dua ujian: draft UTS tidak dipulihkan di UAS; ketikan UAS masuk kuncinya sendiri.
  s = sandboxDraftUjian(b, { examId: "uji-ujian-uas", isi: { [K]: simpanan } });
  s.markLoaded();
  s.jalan(render);
  s.waktu();
  if (isian(s).some(Boolean)) gagal("of another exam was restored");
  s.ketik(b.cad ? "nilai-c1" : "code-c1", "lain");
  if (s.toko.get(K) !== simpanan || !s.toko.has(`draft_ujian_uji-ujian-uas_${DRAFT_NIM_UJI}`)) gagal("is not kept apart per EXAM_ID");
  // Tanpa kunci: dosen, tamu, Mode Preview, tanpa sesi PIN, tanpa EXAM_ID, tanpa NIM.
  for (const [nama, o] of [
    ["lecturer", { me: { nama: "Dedik Romahadi", nim: "DOSEN", role: "dosen" } }], ["guest", { me: null }], ["Preview mode", { preview: true }],
    ["no PIN session", { pinHash: null }], ["no EXAM_ID", { examId: null }], ["no NIM", { me: { nama: "UJI", role: "student" } }],
  ]) {
    s = sandboxDraftUjian(b, { ...o, isi: { [K]: simpanan } });
    s.markLoaded();
    s.jalan(render);
    s.waktu();
    s.ctx.__siap = true;
    s.jalan("checkExportReady(); _saveDraft();");
    const dipulihkan = isian(s).some(Boolean);
    s.ketik(b.cad ? "nilai-c1" : "code-c1", "x");
    if (s.jalan("_draftKey()") !== null || s.tulisan.length || dipulihkan) gagal(`must stay off for ${nama} (null key, no read/write)`);
  }
}

/** Struktur satu halaman; mengembalikan bahan uji perilaku. */
function periksaDraftUjian(exam, relative, course, kind) {
  let info;
  try { info = draftUjian.prasyarat(exam); } catch (e) { throw new Error(`${relative}: draft ${e.message}${SARAN_DRAFT}`); }
  if (info.perender !== kind) throw new Error(`${relative}: question renderer is render${info.perender}Questions, expected render${kind}Questions`);
  const kunci = fungsiDraftUjian(exam, draftUjian.AWAL_FUNGSI, relative);
  if (kunci !== draftUjian.KUNCI) throw new Error(`${relative}: _draftKey is not the DRAFT-UJIAN:KUNCI template (key from module-script constants is always null)${SARAN_DRAFT}`);
  for (const [s, n] of [[draftUjian.KUNCI_AWAL, 1], [draftUjian.KUNCI_AKHIR, 1], [draftUjian.PENJAGA_AWAL, 1], [draftUjian.PENJAGA_AKHIR, 1], [draftUjian.PENJAGA + "\n" + draftUjian.JANGKAR, 1]]) {
    const c = exam.split(s).length - 1;
    if (c !== n) throw new Error(`${relative}: ${s.split("\n")[0].slice(0, 90)} found ${c}x, expected ${n} (DRAFT-UJIAN:PENJAGA byte-identical, right before the Firebase module script)${SARAN_DRAFT}`);
  }
  if (/DRAFT-UJIAN:(?:KUNCI|PENJAGA) (?:BEGIN|END)/.test(exam.replace(draftUjian.KUNCI, "").replace(draftUjian.PENJAGA, ""))) throw new Error(`${relative}: orphan DRAFT-UJIAN marker${SARAN_DRAFT}`);
  const ai = exam.match(RX_BLOK_AI);
  if (ai && ai[0].includes("DRAFT-UJIAN")) throw new Error(`${relative}: DRAFT-UJIAN block inside AI-CHAT-AGENT`);
  const examId = (exam.match(/const EXAM_ID = '([^']+)';/) || [])[1];
  const harapId = `${EXAM_ID_KURSUS[course]}-${kind.toLowerCase()}`;
  if (examId !== harapId) throw new Error(`${relative}: EXAM_ID '${examId}', expected '${harapId}' (draft key draft_ujian_<EXAM_ID>_<NIM> must be unique per exam)`);
  return {
    examId,
    b: {
      kunci, perender: kind, cad: info.cad, jadwalRender: info.jadwalRender, penjaga: draftUjian.PENJAGA,
      simpan: fungsiDraftUjian(exam, "function _saveDraft() {", relative), muat: fungsiDraftUjian(exam, "function _loadDraft() {", relative),
    },
  };
}

function ujiMutasiDraftUjian(contoh) {
  // Mutan dibangun DI LUAR try: jangkar yang hilang menggagalkan validator
  // (bukan tercatat sebagai "mutasi ditolak"), dan mutan wajib berbeda dari aslinya.
  const ganti = (s, a, z) => { if (s.split(a).length !== 2) throw new Error(`draft mutation anchor not found once: ${a.slice(0, 60)}`); return s.replace(a, () => z); };
  const P = (a, z) => (b) => ({ ...b, penjaga: ganti(b.penjaga, a, z) });
  const Kc = (a, z) => (b) => ({ ...b, kunci: ganti(b.kunci, a, z) });
  const semua = () => true;
  const mutasi = [
    ["_draftKey from module-script constants (old)", semua, (b) => ({ ...b, kunci: KUNCI_DRAFT_LAMA_UJI })],
    ["no PIN-session gate", semua, Kc("if (window._previewMode || !window._sessionPinHash) return null;", "if (window._previewMode) return null;")],
    ["no Preview gate", semua, Kc("if (window._previewMode || !window._sessionPinHash) return null;", "if (!window._sessionPinHash) return null;")],
    ["any role gets a key", semua, Kc("me.role !== 'student' || ", "")],
    ["load marked after the original _loadDraft", semua, P("    dimuatUntuk = k;   // ditandai SEBELUM asli: checkExportReady di dalamnya boleh menyimpan\n    try { return muatAsli.apply(this, arguments); }\n    finally {\n",
      "    try { return muatAsli.apply(this, arguments); }\n    finally {\n      dimuatUntuk = k;\n")],
    ["no card check before loading", semua, P("if (!k || siapUntuk !== k || !kartuAda()) return;", "if (!k || siapUntuk !== k) return;")],
    ["no Firebase check before loading", semua, P("if (!k || siapUntuk !== k || !kartuAda()) return;", "if (!k || !kartuAda()) return;")],
    ["Firebase readiness not per key (_firebaseStateLoaded, v1)", semua, P("if (!k || siapUntuk !== k || !kartuAda()) return;", "if (!k || !fbSiap() || !kartuAda()) return;")],
    ["any _loadDraft call marks Firebase ready", semua, P("if (k && fbSiap()) siapUntuk = k;", "if (k) siapUntuk = k;")],
    ["renderer's own scheduled _loadDraft marks Firebase ready", (b) => b.jadwalRender, P("      window._loadDraft = abaikan;   // jadwal _loadDraft milik perender: dimuat di bawah\n", "")],
    ["locked (graded) cards filled from the draft", (b) => !b.cad, P("      terkunci.forEach(function (x) { if (x[0].value !== x[1]) x[0].value = x[1]; });   // soal yang dinilai: bukan dari draft\n", "")],
    ["save without loading first", semua, P("if (dimuatUntuk !== k) { muat(); if (dimuatUntuk !== k) return; }", "if (dimuatUntuk !== k) { muat(); }")],
    ["renderer not wrapped", semua, P("['renderUTSQuestions', 'renderUASQuestions']", "[]")],
    ["typing not saved", semua, P("document.addEventListener('input',", "document.addEventListener('change',")],
  ];
  for (const { relative, course, kind, exam, b } of contoh) {
    ujiPerilakuDraftUjian(b, relative);
    for (const [nama, berlaku, ubah] of mutasi) {
      if (!berlaku(b)) continue;
      const mutan = ubah(b);
      if (JSON.stringify(mutan) === JSON.stringify(b)) throw new Error(`${relative}: draft mutation "${nama}" changed nothing`);
      let lolos = true;
      try { ujiPerilakuDraftUjian(mutan, relative); } catch { lolos = false; }
      if (lolos) throw new Error(`${relative}: draft behaviour test accepts mutation "${nama}"`);
    }
    const blok = draftUjian.PENJAGA + "\n";
    for (const [nama, ubah] of [
      ["PENJAGA after the module script", (h) => { const t = ganti(h, blok, ""), i = t.lastIndexOf("</body>"); if (i < 0) throw new Error("draft mutation anchor </body> not found"); return t.slice(0, i) + blok + t.slice(i); }],
      ["one byte changed in PENJAGA", (h) => ganti(h, "setTimeout(function () { try { muat(); } catch (e) {} }, 250);", "setTimeout(function () { try { muat(); } catch (e) {} }, 251);")],
      ["KUNCI end marker removed", (h) => ganti(h, draftUjian.KUNCI_AKHIR + "\n", "")],
      ["old _draftKey", (h) => ganti(h, draftUjian.KUNCI, KUNCI_DRAFT_LAMA_UJI)],
      ["_markLoaded without _loadDraft", (h) => ganti(h, draftUjian.MARK_LOADED, draftUjian.MARK_LOADED.split("\n").filter((l) => !l.includes("_loadDraft")).join("\n"))],
      ["unknown _loadDraft caller", (h) => ganti(h, "window._loadDraft = _loadDraft;", "window._loadDraft = _loadDraft;\nsetTimeout(function () { _loadDraft(); }, 0);")],
      ["renderer without the 150 ms visual re-apply", (h) => ganti(h, `setTimeout(() => window._reapply${kind}StateFromCache(), 150);`, `setTimeout(() => window._reapply${kind}StateFromCache(), 300);`)],
    ]) {
      const mutan = ubah(exam);
      if (mutan === exam) throw new Error(`${relative}: draft structure mutation "${nama}" changed nothing`);
      let lolos = true;
      try { periksaDraftUjian(mutan, relative, course, kind); } catch { lolos = false; }
      if (lolos) throw new Error(`${relative}: draft structure check accepts mutation "${nama}"`);
    }
  }
}

let examDraft = 0;
const examIdDraft = new Set();
const contohMutasiDraft = [];
for (const course of courseRoots) {
  for (const kind of ["UTS", "UAS"]) {
    const relative = `${course}/Exam/${kind}.html`;
    const exam = fs.readFileSync(path.join(root, relative), "utf8");
    const { examId, b } = periksaDraftUjian(exam, relative, course, kind);
    ujiPerilakuDraftUjian(b, relative);
    examIdDraft.add(examId);
    if (relative === "Teknik-Tenaga-Listrik/Exam/UTS.html" || relative === "Pemodelan-Computer-Aided-Design/Exam/UAS.html") contohMutasiDraft.push({ relative, course, kind, exam, b });
    examDraft += 1;
  }
}
if (examDraft !== 12 || examIdDraft.size !== 12) throw new Error(`Expected 12 UTS/UAS pages with a working per-exam draft (unique EXAM_ID), found ${examDraft} pages / ${examIdDraft.size} ids`);
if (contohMutasiDraft.length !== 2 || contohMutasiDraft.filter((c) => c.b.cad).length !== 1) throw new Error("draft mutation samples must cover one code page and one CAD page");
ujiMutasiDraftUjian(contohMutasiDraft);

const formatPointsForValidation = (pts) => {
  const value = Number(pts);
  if (!Number.isFinite(value)) return "0";
  const rounded = Math.round((value + Number.EPSILON) * 100) / 100;
  return String(Object.is(rounded, -0) ? 0 : rounded);
};
for (const [input, expected] of [[95.52861952861952, "95.53"], [9.6, "9.6"], [9, "9"], [-0.0001, "0"], [NaN, "0"]]) {
  const actual = formatPointsForValidation(input);
  if (actual !== expected) throw new Error(`Point formatter regression: ${String(input)} -> ${actual}, expected ${expected}`);
}

// Mode Preview memberi akses tanpa login, jadi tombol Export PDF modul harus mati
// di sana. Dulu tidak: identity lama tetap tersimpan di localStorage ketika
// pengunjung memilih preview lewat "Ganti Peran", sehingga _applyRoleVisibility
// menilainya "sudah login" dan modul bisa diunduh tanpa login sama sekali.
// Sengaja memindai SEMUA course (termasuk Sistem-Kendali-Cerdas, yang tidak masuk
// courseRoots di atas) supaya ke-56 halaman modul ikut terjaga.
const modulPages = fs.readdirSync(root, { withFileTypes: true })
  .filter((entry) => entry.isDirectory() && fs.existsSync(path.join(root, entry.name, "Modul")))
  .flatMap((entry) => fs.readdirSync(path.join(root, entry.name, "Modul"))
    .filter((file) => /^Modul-\d+\.html$/.test(file))
    .map((file) => path.join(entry.name, "Modul", file)));
let previewGuarded = 0;
for (const relative of modulPages) {
  const page = fs.readFileSync(path.join(root, relative), "utf8");
  if (!page.includes("navExportPdf")) continue;
  if (!page.includes("_previewMode")) throw new Error(`${relative}: export button without preview mode`);
  for (const [needle, label] of [
    ["const loggedIn = !!(me && me.nama) && !window._previewMode;", "preview tidak dihitung sbg belum-login di _applyRoleVisibility"],
    ["_pmExportBtn.disabled = true;", "enterPreviewMode tidak mematikan tombol Export PDF"],
    ["if (window._previewMode) {\n    alert(", "exportModulPdf tanpa penjaga preview"],
  ]) {
    if (!page.includes(needle)) throw new Error(`${relative}: ${label}`);
  }
  previewGuarded += 1;
}
if (previewGuarded !== 84) throw new Error(`Expected 84 modul pages with a guarded export button, found ${previewGuarded}`);

// exportPoints/exportNilai adalah variabel LOKAL exportTugasHtml (diisi dari
// callable generateExportCode). Math4 Modul-4 sempat membacanya di
// updateScore (#626, 16 Juli 2026 — sampai 28 September 2026): setiap hasil
// server PG/komputasi berakhir ReferenceError, mahasiswa melihat "Koneksi/server
// error (exportPoints is not defined)", checkMC membatalkan kunci optimistik
// padahal jawaban sudah tercatat, dan panel skor tidak pernah terbarui. Setiap
// rujukan harus berada di badan exportTugasHtml: fungsi tingkat atas terdekat
// sebelum rujukan itu adalah exportTugasHtml, dan rujukan itu datang sesudah
// deklarasinya.
let eksporLokal = 0;
const halamanEkspor = [
  ...modulPages,
  ...courseRoots.flatMap((course) => ["UTS.html", "UAS.html"].map((f) => path.join(course, "Exam", f))),
];
for (const relative of halamanEkspor) {
  const page = fs.readFileSync(path.join(root, relative), "utf8");
  const deklarasi = [...page.matchAll(/\blet exportCode = '[^']*', exportPoints = 0, exportNilai = 0, /g)];
  if (deklarasi.length !== 1) throw new Error(`${relative}: expected one local exportPoints/exportNilai declaration in exportTugasHtml, found ${deklarasi.length}`);
  const fungsi = [...page.matchAll(/^(?:async\s+)?function\s+([\w$]+)\s*\(/gm)];
  for (const m of page.matchAll(/\bexport(?:Points|Nilai)\b/g)) {
    let induk = null;
    for (const f of fungsi) { if (f.index < m.index) induk = f[1]; else break; }
    if (induk !== "exportTugasHtml" || m.index < deklarasi[0].index) {
      const baris = page.slice(0, m.index).split("\n").length;
      throw new Error(`${relative}:${baris}: ${m[0]} is read outside exportTugasHtml (in ${induk || "top level"}); it is a local there, so this throws ReferenceError — compute the value locally like the other pages`);
    }
  }
  eksporLokal += 1;
}
if (eksporLokal !== 96) throw new Error(`Expected 96 modul/exam pages with a local export code, found ${eksporLokal}`);

// Keadaan Chat Kelas/presence dan handler chat di skrip module
// (scripts/deklarasi-chat-modul.mjs, 29 September 2026). Chat Kelas dan daftar
// online berjalan di <script type="module"> (strict mode), jadi menugasi
// pengenal yang tidak dideklarasikan melempar ReferenceError. Unggahan manual
// Getaran Modul-4 (6811c36e, 28 April 2026) membuang `let onlineUsers`,
// `let chatMessages`, `let _lastSentAt`, ekspor window.sendChat/onChatInput/
// onChatKey, dan `initChat();` di init sequence: setiap snapshot presence/chat
// melempar "onlineUsers/chatMessages is not defined", handler inline komposer
// chat melempar atau diam, dan tamu serta dosen yang baru login (jalur itu hanya
// memanggil initPresence) tidak memasang listener chat — lima bulan tanpa
// pemeriksaan yang gagal (node --check hanya sintaks).
// Di ke-96 halaman modul/ujian:
//   1. setiap pengenal keadaan chat/presence (PENGENAL_KEADAAN_CHAT) yang
//      dipakai sebuah skrip module punya tepat satu deklarasi let/var di
//      tingkat teratas skrip ITU (bukan const, bukan di skrip lain, bukan di
//      dalam fungsi, komentar, atau string), sebelum pemakaian pertamanya.
//      Deklarator sesudah koma (`let a = [], b = [];`), pola destrukturisasi,
//      dan indentasi dihitung sama seperti oleh injector. Nama yang hanya ada
//      di cakupan global (let/var skrip klasik, window.X) tidak melempar, tetapi
//      tetap ditolak sebagai aturan rumah (§6.5) dengan pesan tersendiri;
//   2. handler on*="F(…)" di HTML statis yang memanggil fungsi tingkat teratas
//      skrip module punya ekspor window.F di luar blok AI-CHAT-AGENT (handler
//      inline berjalan di cakupan global; blok AI hanya membungkus
//      window.sendChat/onChatKey yang sudah ada);
// dan di ke-84 modul skrip module chat memanggil `initChat();` di tingkat
// teratasnya, serta tidak memasang presence dua kali untuk identitas tersimpan:
// bila auto-login `_handleScheduleReady` sudah memanggil initPresence (Getaran
// Modul-4), init sequence tidak boleh memanggilnya lagi (timer presence
// 1,5 detik ke-83 modul lain) — tiap panggilan menambah pendengar
// visibilitychange dan tulisan heartbeat RTDB. Pemindaiannya memakai
// scripts/pemindai-deklarasi.mjs, pemindai yang sama dengan injector itu:
// komentar, string, templat, dan regex dikosongkan lebih dulu; skrip yang
// kurungnya tidak seimbang sesudah itu ditolak supaya pemeriksaan tidak
// melemah diam-diam. Aturan ini diuji mutasi di bawah pada Getaran Modul-3 dan
// UTS Getaran sebelum halaman dipindai.
const PENGENAL_KEADAAN_CHAT = ["onlineUsers", "chatMessages", "_lastSentAt", "onlinePresence"];
/** Skrip inline halaman lewat pemindai bersama; kurung tak seimbang → galat. */
function skripInlineTerurai(page, relative) {
  const hasil = uraiSkripInline(page);
  for (const s of hasil) {
    if (!s.seimbang) {
      throw new Error(`${relative}:${page.slice(0, s.mulai).split("\n").length}: pemindai deklarasi validator tidak dapat mengurai skrip inline ini (kurung tak seimbang sesudah komentar/string/regex dikosongkan); perbaiki kodeTanpaLiteral di scripts/pemindai-deklarasi.mjs, jangan lewati skripnya`);
    }
  }
  return hasil;
}
/** Daftar pelanggaran (kosong = lolos). `modul`: halaman Modul-N (menagih initChat() dan presence tunggal). */
function pelanggaranDeklarasiChat(page, relative, { modul }) {
  const galat = [];
  const baris = (pos) => page.slice(0, pos).split("\n").length;
  const skrip = skripInlineTerurai(page, relative);
  const global = namaGlobal(skrip);
  // 1. Pengenal keadaan chat/presence dideklarasikan di skrip module pemakainya.
  for (const s of skrip) {
    if (!s.module || s.dalamAi) continue;
    const deklarasi = deklarasiLeksikal(s.kode, s.dalam);
    for (const x of PENGENAL_KEADAAN_CHAT) {
      const milik = deklarasi.filter((d) => d.nama === x);
      const pakai = pemakaian(s.kode, x, new Set(milik.map((d) => d.pos)));
      if (!pakai.length) continue;
      const atas = milik.filter((d) => d.kedalaman === 0);
      const awal = `${relative}:${baris(s.mulai + pakai[0])}: ${x} dipakai di skrip module tanpa tepat satu deklarasi \`let ${x}\` di tingkat teratas skrip itu (ditemukan ${atas.length}${atas.some((d) => d.jenis === "const") ? ", const" : ""})`;
      if (!atas.length && global.has(x)) {
        galat.push(`${awal}; ${x} hanya ada di cakupan global (let/var skrip klasik atau window.${x}), jadi tidak melempar ReferenceError, tetapi keadaan chat/presence wajib milik skrip module pemakainya (Pedoman §6.5) — pindahkan deklarasinya ke sana dengan tangan (deklarasi-chat-modul.mjs menolak halaman ini agar tidak menyisipkan \`let\` yang membayangi nama global itu)`);
      } else if (!atas.length) {
        galat.push(`${awal}; strict mode → ReferenceError — jalankan node scripts/deklarasi-chat-modul.mjs`);
      } else if (atas.some((d) => d.jenis === "const")) {
        galat.push(`${awal}; const tidak dapat ditugasi ulang oleh listener (TypeError) — ganti menjadi \`let\` dengan tangan`);
      } else if (atas.length > 1) {
        galat.push(`${awal}; deklarasi ganda — sisakan satu`);
      } else if (pakai[0] < atas[0].pos) {
        galat.push(`${relative}:${baris(s.mulai + pakai[0])}: ${x} dipakai sebelum deklarasinya (baris ${baris(s.mulai + atas[0].pos)})`);
      }
    }
  }
  // 2. Handler inline statis → fungsi skrip module harus diekspos ke window di luar blok AI.
  const fnModul = new Set();
  for (const s of skrip) if (s.module && !s.dalamAi) for (const nama of fungsiTingkatAtas(s.kode, s.dalam).keys()) fnModul.add(nama);
  const html = page.replace(/<!-- AI-CHAT-AGENT:BEGIN[\s\S]*?<!-- AI-CHAT-AGENT:END[^>]*-->/g, (b) => b.replace(/[^\n]/g, " "))
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, (b) => b.replace(/[^\n]/g, " "));
  for (const a of html.matchAll(/\s(on[a-z]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/gi)) {
    for (const c of (a[2] ?? a[3]).matchAll(/(?<![\w$.])([A-Za-z_$][\w$]*)\s*\(/g)) {
      if (fnModul.has(c[1]) && !global.has(c[1])) galat.push(`${relative}:${baris(a.index + 1)}: ${a[1]}="…${c[1]}(…)" memanggil fungsi skrip module tanpa window.${c[1]} di luar blok AI-CHAT-AGENT (handler inline berjalan di cakupan global → ReferenceError) — jalankan node scripts/deklarasi-chat-modul.mjs`);
    }
  }
  // 3. Modul: listener chat dipasang di tingkat teratas skrip module chat, dan
  //    presence tidak dipasang dua kali untuk identitas tersimpan.
  if (modul) {
    const chat = skrip.filter((s) => s.module && !s.dalamAi && fungsiTingkatAtas(s.kode, s.dalam).has("initChat"));
    if (chat.length !== 1) galat.push(`${relative}: skrip module ber-\`function initChat()\` di tingkat teratas ada ${chat.length}, harusnya 1`);
    else {
      const s = chat[0];
      if (!panggilanTingkatAtas(s.kode, s.dalam, "initChat").length) {
        galat.push(`${relative}: skrip module chat tidak memanggil initChat(); di tingkat teratas (tamu dan dosen yang baru login tanpa listener chat) — jalankan node scripts/deklarasi-chat-modul.mjs`);
      }
      const autoLogin = presenceAutoLogin(s.kode, s.dalam);
      const muat = presenceSaatMuat(s.kode, s.dalam);
      if (autoLogin.length && muat.length) {
        galat.push(`${relative}:${baris(s.mulai + muat[0])}: initPresence dipasang dua kali untuk identitas tersimpan — oleh init sequence dan oleh auto-login _handleScheduleReady (baris ${baris(s.mulai + autoLogin[0])}); tiap panggilan menambah pendengar visibilitychange dan tulisan heartbeat — sisakan satu (blok DEKLARASI-CHAT-MODUL:INIT diatur node scripts/deklarasi-chat-modul.mjs)`);
      }
    }
  }
  return galat;
}
{
  // Uji mutasi aturan di atas: halaman benar lolos, tiap mutasi gagal dengan
  // pengenal yang tepat. Mutasi yang tidak berlaku (teks jangkar hilang)
  // menggagalkan validator, supaya uji ini tidak diam-diam kosong.
  const M3 = "Getaran-Mekanik/Modul/Modul-3.html";
  const UTS = "Getaran-Mekanik/Exam/UTS.html";
  const dasar = { [M3]: fs.readFileSync(path.join(root, M3), "utf8"), [UTS]: fs.readFileSync(path.join(root, UTS), "utf8") };
  const EKSPOR = "window.sendChat=sendChat; window.onChatInput=onChatInput; window.onChatKey=onChatKey;\n";
  const DEKL = "\nlet onlineUsers = [];\nlet chatMessages = [];\n";
  const AUTOLOGIN = "window._loadScoredQuestions(); }, 500);\n    }\n  }\n}\n\nfunction updateScheduleDisplay()";
  const PRESENCE_MUAT = "setTimeout(() => {\n  const me = getIdentity();\n  if (me && (me.role === 'student' || me.role === 'dosen')) initPresence();\n}, 1500);\n";
  const ubah = (rel, ...pasangan) => {
    let s = dasar[rel];
    for (let i = 0; i < pasangan.length; i += 2) {
      if (s.split(pasangan[i]).length !== 2) throw new Error(`uji mutasi deklarasi chat: jangkar ${JSON.stringify(pasangan[i].slice(0, 60))} tidak tepat sekali di ${rel}`);
      s = s.replace(pasangan[i], () => pasangan[i + 1]);
    }
    return s;
  };
  const autoLoginPresence = AUTOLOGIN.replace("}, 500);\n", "}, 500);\n      if (typeof initPresence === 'function') setTimeout(initPresence, 300);\n");
  const kasus = [
    ["tanpa let onlineUsers", M3, ["\nlet onlineUsers = [];", ""], /onlineUsers dipakai di skrip module tanpa.*ReferenceError/],
    ["tanpa let chatMessages", M3, ["\nlet chatMessages = [];", ""], /chatMessages dipakai di skrip module tanpa.*ReferenceError/],
    ["tanpa let _lastSentAt", M3, ["\nlet _lastSentAt = 0;", ""], /_lastSentAt dipakai di skrip module tanpa/],
    ["const onlineUsers", M3, ["\nlet onlineUsers = [];", "\nconst onlineUsers = [];"], /onlineUsers dipakai .*const.*TypeError/],
    ["const pada deklarator kedua", M3, [DEKL, "\nconst _uji = 1, onlineUsers = [];\nlet chatMessages = [];\n"], /onlineUsers dipakai .*const/],
    ["deklarasi ganda", M3, [DEKL, "\nvar onlineUsers = [];\nvar onlineUsers = [];\nlet chatMessages = [];\n"], /onlineUsers dipakai .*deklarasi ganda/],
    ["deklarasi di komentar", M3, ["\nlet onlineUsers = [];", "\n// let onlineUsers = [];"], /onlineUsers dipakai di skrip module tanpa/],
    ["deklarasi di string", M3, ["\nlet chatMessages = [];", "\nconst _uji = 'let chatMessages = [];';"], /chatMessages dipakai di skrip module tanpa/],
    ["deklarasi di dalam fungsi", M3, ["\nlet onlineUsers = [];", "\nfunction _uji() { let onlineUsers = []; return onlineUsers; }"], /onlineUsers dipakai di skrip module tanpa/],
    ["deklarasi sesudah pemakaian", M3, ["\nlet chatMessages = [];", "", EKSPOR, EKSPOR + "let chatMessages = [];\n"], /chatMessages dipakai sebelum deklarasinya/],
    ["deklarasi di skrip module lain", M3, ["\nlet onlineUsers = [];", "", "<!-- AI-CHAT-AGENT:BEGIN", "<script type=\"module\">let onlineUsers = [];</script>\n<!-- AI-CHAT-AGENT:BEGIN"], /onlineUsers dipakai di skrip module tanpa.*ReferenceError/],
    ["deklarasi hanya di skrip klasik", M3, ["\nlet onlineUsers = [];", "", "<!-- AI-CHAT-AGENT:BEGIN", "<script>let onlineUsers = [];</script>\n<!-- AI-CHAT-AGENT:BEGIN"], /onlineUsers hanya ada di cakupan global .*tidak melempar ReferenceError/],
    ["tanpa window.sendChat", M3, [EKSPOR, "window.onChatInput=onChatInput; window.onChatKey=onChatKey;\n"], /onclick="…sendChat\(…\)" memanggil fungsi skrip module/],
    ["tanpa window.onChatKey", M3, [EKSPOR, "window.sendChat=sendChat; window.onChatInput=onChatInput;\n"], /onkeydown="…onChatKey\(…\)"/],
    ["ekspor hanya di blok AI", M3, [EKSPOR, "window.sendChat=sendChat; window.onChatKey=onChatKey;\n", "<!-- AI-CHAT-AGENT:END", "<script>window.onChatInput=onChatInput;</script>\n<!-- AI-CHAT-AGENT:END"], /oninput="…onChatInput\(…\)"/],
    ["tanpa initChat()", M3, ["\ninitChat();\n", "\n"], /tidak memanggil initChat\(\); di tingkat teratas/],
    ["initChat() hanya di dalam fungsi", M3, ["\ninitChat();\n", "\nfunction _uji() { initChat(); }\n"], /tidak memanggil initChat\(\); di tingkat teratas/],
    ["presence ganda (auto-login + timer init)", M3, [AUTOLOGIN, autoLoginPresence], /initPresence dipasang dua kali untuk identitas tersimpan/],
    ["ujian tanpa let onlinePresence", UTS, ["let onlinePresence = {};", ""], /onlinePresence dipakai di skrip module tanpa/],
  ];
  // Bentuk deklarasi/presence yang sah: harus lolos (injector memakai pemindai yang sama).
  const sah = [
    ["var onlineUsers", M3, ["\nlet onlineUsers = [];", "\nvar onlineUsers = [];"]],
    ["deklarasi ber-indentasi", M3, ["\nlet onlineUsers = [];", "\n  let onlineUsers = [];"]],
    ["beberapa deklarator", M3, [DEKL, "\nlet onlineUsers = [], chatMessages = [];\n"]],
    ["beberapa deklarator lintas baris", M3, [DEKL, "\nlet onlineUsers = [],\n    chatMessages = [];\n"]],
    ["destrukturisasi larik", M3, [DEKL, "\nlet [onlineUsers, chatMessages] = [[], []];\n"]],
    ["destrukturisasi objek", M3, [DEKL, "\nlet { a: onlineUsers, chatMessages = [] } = { a: [] };\n"]],
    ["presence hanya lewat auto-login", M3, [AUTOLOGIN, autoLoginPresence, PRESENCE_MUAT, ""]],
  ];
  for (const rel of [M3, UTS]) {
    const g = pelanggaranDeklarasiChat(dasar[rel], rel, { modul: rel === M3 });
    if (g.length) throw new Error(`uji mutasi deklarasi chat: halaman dasar ${rel} harusnya lolos:\n${g.join("\n")}`);
  }
  for (const [nama, rel, pasangan] of sah) {
    const g = pelanggaranDeklarasiChat(ubah(rel, ...pasangan), rel, { modul: rel === M3 });
    if (g.length) throw new Error(`uji mutasi deklarasi chat: bentuk sah "${nama}" harusnya lolos:\n${g.join("\n")}`);
  }
  for (const [nama, rel, pasangan, harap] of kasus) {
    const g = pelanggaranDeklarasiChat(ubah(rel, ...pasangan), rel, { modul: rel === M3 });
    if (!g.some((x) => harap.test(x))) throw new Error(`uji mutasi deklarasi chat "${nama}" tidak tertangkap (${harap}); pelanggaran: ${JSON.stringify(g)}`);
  }
}
let deklarasiChat = 0, chatModul = 0;
for (const relative of halamanEkspor) {
  const page = fs.readFileSync(path.join(root, relative), "utf8");
  const modul = modulPages.includes(relative);
  const galat = pelanggaranDeklarasiChat(page, relative, { modul });
  if (galat.length) throw new Error(galat.join("\n"));
  deklarasiChat += 1;
  if (modul) chatModul += 1;
}
if (deklarasiChat !== 96 || chatModul !== 84) throw new Error(`Expected 96 modul/exam pages (84 with Chat Kelas) checked for chat/presence declarations, found ${deklarasiChat} (${chatModul})`);

// Jawaban mahasiswa (pilihan PG/benar-salah, kode, ringkasan berkas) tidak
// dibaca dari atau ditulis ulang ke record RTDB publik
// (scripts/jawaban-privat.mjs, 29 September 2026). Rules RTDB memberi
// `.read: true` pada visitors/<course>/<slot>/<kunci> dan izin baca menurun ke
// seluruh anak, sementara ke-96 halaman mengunduh seluruh node slot untuk papan
// peringkat: selections/codes teman sekelas + marker benar/salah membuka kunci
// jawaban. Pemulihan jawaban sendiri HANYA memakai callable getJawabanSaya
// (ledger server): field publik dibuang juga bila callable gagal (functions dan
// rules ter-deploy sebelum halaman, dan isi publik bisa ditanam orang lain).
// Diperiksa di ke-96 halaman: penanda dan letak blok, jembatan callable di luar
// blok AI, identitas localStorage tanpa field jawaban dan berperan 'student'
// untuk NIM mahasiswa, identitas login dari alur login (_identitasLogin),
// tidak ada tulisan klien yang mengirim ulang record lama (tanpa set() record
// maupun cadangan freshRec), cabang resource-exhausted di penangan galat
// penilaian, kait berkas CAD, lalu blok halaman itu sendiri dijalankan di
// sandbox node:vm — callable ada / tidak ada / belum ter-deploy / gagal
// sementara (dicoba lagi) / terkunci PIN (menunggu remainingSeconds tanpa
// memanggil, lalu dicoba lagi) / hash PIN ditolak (sesi dibuang, PIN diminta
// lagi) / lambat (batas tunggu bawaan ≤ 2,5 detik), tanpa PIN, dosen,
// identitas lain, akun simulasi, halaman bertugas berkas, penulis record
// pengunjung (rules create-only), dan (modul) pemulihan PG terpadu JEMBATAN +
// HURUF-ASAL + GABUNG + PILIHAN-PG-PULIH. Blok TUNGGU v2 (record RTDB dibaca
// sesudah penantian getJawabanSaya; snapshot yang lebih tua daripada marker
// benar yang sudah diketahui halaman dibaca ulang lalu dilewati) punya sandbox
// dan uji mutasi sendiri (periksaTungguPemulihan, ujiMutasiTunggu).
// Sejak JEMBATAN v3 (angka bacaan
// FreeCAD, 29 September 2026): `angka` respons hanya tergabung ke data.angka di
// halaman bertugas berkas (entri comp, number berhingga, qId cN) beserta status
// ledger-nya ke data.angkaStatus, `angka`/`angkaStatus` record publik selalu
// dibuang, dan 16 halaman CAD memuat blok ANGKA-CAD
// (letak + sandbox, lihat periksaAngkaCad); halaman lain tidak boleh memuatnya.
// Sejak JEMBATAN v4 (29 September 2026): entri respons yang statusnya tidak
// cocok dengan marker RTDB segar soal itu tidak dipakai sama sekali (poin dari
// scoreDeltas RTDB) — lihat periksaGabungMarker. Sejak JEMBATAN v5 (hari yang
// sama): ringkasan berkas belum dinilai untuk soal yang sudah bermarker atau
// sudah dikirim di sesi ini (compAnswered) tidak masuk codes dan tidak memicu
// _tandaiBerkasDiServer — juga di periksaGabungMarker; halaman CAD wajib
// mendeklarasikan compAnswered di tingkat atas skrip klasik supaya terjangkau.
const FIELD_JAWABAN = ["selections", "codes", "scoreDeltas", "pinHash", "pinSetAt"];
const HASH_UJI = "a".repeat(64);   // hash rekaan untuk uji, bukan PIN siapa pun
const HASH_UJI_2 = "c".repeat(64);   // hash rekaan kedua (PIN baru), bukan PIN siapa pun
const NIM_UJI = "41300000123";
const MHS_UJI = { nama: "TES MAHASISWA SATU", nim: NIM_UJI, role: "student" };
const RESPONS_UJI = {
  jawaban: {
    mc1: { tipe: "mc", pilihan: "b", mcOrderVersion: 1, status: "correct", scoreDelta: 1, correctAnswer: "KUNCI-RAHASIA", explain: "PENJELASAN-RAHASIA" },
    mc2: { tipe: "mc", pilihan: "D", mcOrderVersion: 0, status: "wrong", scoreDelta: 0 },
    mc3: { tipe: "mc", pilihan: 2, status: "correct", scoreDelta: 1 },
    tf1: { tipe: "tf", pilihan: false, status: "wrong", scoreDelta: 0 },
    c1: { tipe: "comp", kode: "print(42)", status: "correct", scoreDelta: 2, explain: "PENJELASAN-RAHASIA" },
    c2: { tipe: "comp", status: "wrong", scoreDelta: 0, correctAnswer: 3.14159 },
    c3: { tipe: "comp", kode: "📎 dinilai.FCStd · 1.0 KB", status: "correct", scoreDelta: 6 },
    "mc1/../x": { tipe: "mc", pilihan: "A" },
  },
  berkas: { c3: "📎 lama.FCStd", c4: "📎 baru.FCStd · 2.0 KB · SHA-256 0123456789abcdef… · 2026-09-29T01:00:00Z" },
  kunci: { mc1: "C" },
};
const tunggu = (ms) => new Promise((r) => setTimeout(r, ms));   // pewaktu nyata: hanya untuk urutan, jangan untuk batas waktu (pakai jamSemu)
/**
 * Jam semu untuk sandbox JEMBATAN dan TUNGGU (2 Januari 2027). Dulu sandbox memakai
 * pewaktu nyata (batas tunggu 20 ms melawan respons 120 ms); saat event loop
 * tersendat kedua pewaktu jatuh tempo bersamaan, respons menang, dan validator
 * gagal palsu (deploy-slides run 53281324716). Kini setTimeout/clearTimeout/Date
 * sandbox memakai waktu yang hanya maju lewat fungsi di bawah: pewaktu dijalankan
 * satu per satu menurut jatuh tempo lalu urutan penjadwalan, dan semua janji
 * dituntaskan (setImmediate) sebelum pewaktu berikutnya. Beban CPU tidak
 * memengaruhi hasil, dan jeda halaman dipakai apa adanya (tidak dipercepat).
 */
function jamSemu() {
  const AWAL = Date.UTC(2026, 8, 29);
  let kini = 0, id = 0, antre = [];
  const tuntaskan = () => new Promise((r) => setImmediate(r));
  const berikut = (batas) => antre.reduce((a, x) => (x.t <= batas && (!a || x.t < a.t || (x.t === a.t && x.id < a.id)) ? x : a), null);
  const jalankan = (x) => { antre = antre.filter((y) => y !== x); kini = x.t; x.fn(); };
  const jam = {
    kini: () => kini,
    setTimeout: (fn, ms) => { id += 1; antre.push({ id, t: kini + Math.max(0, Number(ms) || 0), fn }); return id; },
    clearTimeout: (n) => { antre = antre.filter((x) => x.id !== n); },
    Date: class extends Date {
      constructor(...a) { if (a.length) super(...a); else super(AWAL + kini); }
      static now() { return AWAL + kini; }
    },
    /** Majukan jam sebesar ms; semua pewaktu yang jatuh tempo di dalamnya dijalankan. */
    async majukan(ms) {
      const akhir = kini + ms;
      await tuntaskan();
      for (let x = berikut(akhir); x; x = berikut(akhir)) { jalankan(x); await tuntaskan(); }
      kini = akhir;
    },
    /** Majukan jam sampai f() benar, antrean kosong, atau ms berlalu. */
    async sampai(f, ms = 300000) {
      const akhir = kini + ms;
      await tuntaskan();
      for (let x = berikut(akhir); x && !f(); x = berikut(akhir)) { jalankan(x); await tuntaskan(); }
      return f();
    },
    /** Majukan jam secukupnya sampai janji selesai, lalu kembalikan hasilnya. */
    async hasil(janji) {
      let usai = false;
      const tandai = () => { usai = true; };
      janji.then(tandai, tandai);
      if (!(await jam.sampai(() => usai))) throw new Error("jam semu: janji tidak pernah selesai (tanpa pewaktu yang menyelesaikannya)");
      return janji;
    },
  };
  return jam;
}
const salinJson = (x) => JSON.parse(JSON.stringify(x));

/** Indeks `)` penutup panggilan yang `(`-nya di posisi i (string literal dilompati). */
function tutupPanggilanUji(s, i) {
  let d = 0;
  for (let k = i; k < s.length; k += 1) {
    const c = s[k];
    if (c === "'" || c === '"' || c === "`") { for (k += 1; k < s.length && s[k] !== c; k += 1) if (s[k] === "\\") k += 1; continue; }
    if (c === "(") d += 1;
    else if (c === ")") { d -= 1; if (d === 0) return k; }
  }
  return -1;
}

/** DOM tiruan untuk pemberitahuan #jawabanSayaInfo (createElement/appendChild/remove). */
function domPemberitahuan(dasar = null) {
  const el = {};
  return Object.assign(Object.create(dasar), {
    _el: el,
    getElementById: (id) => el[id] || (dasar && dasar.getElementById ? dasar.getElementById(id) : null),
    createElement: () => {
      const x = { style: {}, attr: {}, textContent: "", setAttribute(k, v) { this.attr[k] = v; }, remove() { if (el[this.id] === this) delete el[this.id]; } };
      return x;
    },
    body: { appendChild: (x) => { el[x.id] = x; } },
  });
}

/**
 * Jalankan blok JEMBATAN halaman di sandbox dengan callable getJawabanSaya
 * tiruan. Semua pewaktu dan Date memakai jam semu (`jam`, lihat jamSemu):
 * `muat(batasMs)` = _muatJawabanSaya yang ditunggu sambil memajukan jam itu;
 * `tundaMs` = lama respons callable menurut jam yang sama.
 * `galat`: { code, details, kali } — `kali` panggilan pertama gagal dengan kode
 * itu, sesudahnya berhasil; `gagal: true` = belum ter-deploy (not-found) selamanya.
 */
function sandboxJembatan(jembatan, jenis, opsi = {}) {
  const { respons = RESPONS_UJI, gagal = false, galat = null, tanpaCallable = false, tundaMs = 0, cad = false, dom = null, pinAda = true } = opsi;
  const panggilan = [], peringatan = [], tandai = [], mintaPin = [];
  const win = { _sessionPinHash: "pinHash" in opsi ? opsi.pinHash : HASH_UJI, _cache: null, _ulang: 0 };
  if (cad) { win._ringkasTugasCad = () => ""; win._tandaiBerkasDiServer = (q) => tandai.push(q); }
  win._loadScoredQuestions = () => { win._ulang += 1; };
  win._cachedFirebaseData = () => win._cache;
  win[`_reapply${jenis}StateFromCache`] = () => { win._ulang += 1; };
  win._setSessionPinHash = (h) => { win._sessionPinHash = h || null; };
  win._callVerifyPin = (nim, hash) => Promise.resolve({ exists: pinAda, valid: false, _tanya: [nim, hash || null] });
  const jam = jamSemu();
  const galatUji = gagal ? { code: "functions/not-found", kali: Infinity } : galat;
  const ctx = {
    window: win, document: dom, setTimeout: jam.setTimeout, clearTimeout: jam.clearTimeout, Date: jam.Date,
    console: { warn: (...a) => peringatan.push(a.map(String).join(" ")) },
    _functions: {}, MODUL_ID: "uji-modul-x", EXAM_ID: "uji-ujian-x", db: {}, DB_PATH: "visitors/uji/slot-x",
    identitas: "me" in opsi ? opsi.me : MHS_UJI,
    ref: (d, p) => ({ path: p }), get: (r) => Promise.resolve({ exists: () => true, val: () => ({ nama: "REKAMAN", path: r.path }) }),
    sanitizeKey: (k) => String(k).replace(/[.#$[\]/]/g, "_"), _isScheduleOpen: () => true,
    _showPinInput: (nama) => mintaPin.push(["modal", nama]),
    _promptPinReentry: (pesan) => { mintaPin.push(["ulang", pesan]); return Promise.resolve(false); },
    httpsCallable: (fx, nama) => {
      if (tanpaCallable || nama !== "getJawabanSaya") return undefined;
      return (payload) => {
        panggilan.push(salinJson(payload));
        const ke = panggilan.length;
        return new Promise((ok, tolak) => jam.setTimeout(() => (galatUji && ke <= (galatUji.kali ?? Infinity)
          ? tolak(Object.assign(new Error("galat uji " + galatUji.code), { code: galatUji.code, details: galatUji.details }))
          : ok({ data: salinJson(respons) })), tundaMs));
      };
    },
  };
  ctx.getIdentity = () => ctx.identitas;
  vm.createContext(ctx);
  vm.runInContext(jembatan, ctx);
  const muat = (batasMs) => jam.hasil(win._muatJawabanSaya(batasMs));
  const batasBawaan = Number((/const _JAWABAN_SAYA_TUNGGU_MS = (\d+);/.exec(jembatan) || [])[1]);
  return { win, ctx, jam, muat, batasBawaan, panggilan, peringatan, tandai, mintaPin };
}

/**
 * Batas tunggu _muatJawabanSaya melawan callable yang lebih lambat: null tepat
 * saat batas habis (bukan saat respons datang), belum ada yang diterapkan
 * sebelum respons datang, lalu hasil terlambat diterapkan tepat 1x (jam maju
 * 10 menit lagi, tanpa penerapan atau panggilan tambahan).
 */
async function periksaBatasTunggu(s, { batas, tundaMs }, label) {
  const harapMs = batas === undefined ? s.batasBawaan : batas;
  const nama = batas === undefined ? "bawaan" : `${batas} ms`;
  if ((await s.muat(batas)) !== null || s.jam.kini() !== harapMs) throw new Error(`${label}: batas tunggu getJawabanSaya ${nama} tidak berlaku (selesai pada ${s.jam.kini()} ms, harap null pada ${harapMs} ms)`);
  await s.jam.majukan(tundaMs - harapMs - 1);
  if (s.win._ulang !== 0) throw new Error(`${label}: pemulihan diulang ${s.win._ulang}x sebelum hasil getJawabanSaya datang`);
  await s.jam.majukan(600000);
  if (s.win._ulang !== 1) throw new Error(`${label}: hasil getJawabanSaya yang terlambat diterapkan ${s.win._ulang}x, harap 1x`);
  if (s.panggilan.length !== 1) throw new Error(`${label}: getJawabanSaya yang lambat dipanggil ${s.panggilan.length}x, harap 1x`);
}

/**
 * JEMBATAN v4 — ledger basi vs marker RTDB segar (temuan 29 September 2026,
 * sejak #963/JEMBATAN v2): hasil getJawabanSaya yang datang sesudah batas
 * tunggu bisa membawa ledger yang dibaca SEBELUM mahasiswa mengirim ulang tugas
 * CAD dengan benar di sesi yang sama; pemulihan ulang membaca marker `cN_comp`
 * dan scoreDeltas baru dari RTDB, tetapi scoreDelta 0 ledger dulu menang →
 * compScores[cN] = 0, panel skor turun sampai muat ulang. Kini entri respons
 * dipakai hanya bila statusnya cocok dengan marker soal itu (pemetaan
 * _statusDariMarker backend: qId atau qId_comp = correct, qId_comp_partial =
 * partial, _mc_used/_tf_used/_comp_used/_comp_ulang = wrong); tidak cocok (juga
 * entri tanpa status) → pilihan, mcOrderVersion, kode, angka, angkaStatus, dan
 * scoreDelta entri itu tidak dipakai (scoreDeltas RTDB). Soal tanpa marker
 * (termasuk marker berakhiran tak dikenal) dan entri yang cocok tetap dari
 * ledger (ledger menang atas RTDB, mis. sesudah rescale). Diuji langsung,
 * lewat hasil terlambat (modul: pemulihan diulang lalu digabung ke record
 * segar; ujian: digabung ke _cachedFirebaseData), dan dua kali (idempoten).
 * Urutan pemeriksaan: poin dulu, supaya galat pada jembatan lama menunjuk
 * akar masalahnya.
 * JEMBATAN v5 (tinjauan v4, 29 September 2026): ringkasan berkas yang belum
 * dinilai (`berkas` respons; backend hanya mengirimnya untuk soal tanpa entri
 * ledger saat dibaca) basi bila soal itu sudah dinilai sesudahnya. Hasil
 * terlambat yang dibaca sebelum mahasiswa mengunggah berkas baru lalu mengirim
 * tugas CAD di sesi yang sama dulu menimpa kartu berkas-status tugas yang baru
 * dinilai dengan ringkasan berkas lama (sejak #963). Kini ringkasan itu tidak
 * masuk codes dan tidak memicu _tandaiBerkasDiServer bila soalnya bermarker
 * (akhiran yang dikenal; c10_comp, c13_comp_ulang) atau kartunya sudah dikirim
 * di sesi ini (compAnswered[qId] truthy; c15 tanpa marker — cache ujian
 * membawa marker saat muat, dan kiriman modul bisa masih menunggu server);
 * tanpa marker dan belum dikirim (c9, juga compAnswered false) atau berakhiran
 * tak dikenal (c14) tetap dipakai dan ditandai.
 */
async function periksaGabungMarker(jembatan, relative, jenis) {
  const modul = jenis === "Modul";
  const respons = { jawaban: {
    // Tidak cocok dengan marker segar → tidak dipakai.
    c2: { tipe: "comp", kode: "📎 salah-c2.FCStd", angka: 13, status: "wrong", scoreDelta: 0 },       // marker c2_comp (kiriman ulang benar)
    c11: { tipe: "comp", kode: "📎 c11.FCStd", angka: 1, status: "wrong", scoreDelta: 0 },            // marker c11_comp_partial
    ch1: { tipe: "comp", kode: "print('ch1')", status: "correct", scoreDelta: 4 },                   // marker ch1_comp_partial
    c3: { tipe: "comp", kode: "📎 c3.FCStd", angka: 12, status: "correct", scoreDelta: 6 },           // marker c3_comp_ulang
    c4: { tipe: "comp", kode: "print('c4')", status: "partial", scoreDelta: 0.5 },                   // marker c4_comp_used
    c7: { tipe: "comp", kode: "📎 c7.FCStd", angka: 5, scoreDelta: 2 },                              // tanpa status, marker c7_comp
    mc1: { tipe: "mc", pilihan: "B", mcOrderVersion: 1, status: "wrong", scoreDelta: 0 },            // marker mc1
    mc2: { tipe: "mc", pilihan: "C", mcOrderVersion: 0, status: "correct", scoreDelta: 1 },          // marker mc2_mc_used
    tf1: { tipe: "tf", pilihan: true, status: "correct", scoreDelta: 1 },                            // marker tf1_tf_used
    tf2: { tipe: "tf", pilihan: false, status: "wrong", scoreDelta: 0 },                             // marker tf2
    // Cocok → dari ledger (scoreDelta ledger menang atas RTDB).
    c1: { tipe: "comp", kode: "📎 benar-c1.FCStd", angka: 3200.5, status: "correct", scoreDelta: 3.9 },
    c5: { tipe: "comp", kode: "📎 c5.FCStd", angka: 7, status: "wrong", scoreDelta: 0 },             // c5_comp_ulang
    c12: { tipe: "comp", kode: "📎 c12.FCStd", angka: 2, status: "partial", scoreDelta: 3 },         // c12_comp_partial
    ce1: { tipe: "comp", kode: "print('ce1')", status: "wrong", scoreDelta: 0 },                     // ce1_comp_used
    mc3: { tipe: "mc", pilihan: "A", mcOrderVersion: 1, status: "correct", scoreDelta: 1 },
    mc4: { tipe: "mc", pilihan: 2, status: "wrong", scoreDelta: 0 },                                 // mc4_mc_used (indeks PG ujian)
    tf3: { tipe: "tf", pilihan: false, status: "wrong", scoreDelta: 0 },
    tf4: { tipe: "tf", pilihan: true, status: "correct", scoreDelta: 1 },
    // Tanpa marker (belum tercatat, di-reset dosen, akhiran tak dikenal) → dari ledger.
    c6: { tipe: "comp", kode: "📎 c6.FCStd", angka: 9, status: "correct", scoreDelta: 6 },
    c8: { tipe: "comp", kode: "📎 c8.FCStd", angka: 4, status: "wrong", scoreDelta: 0 },             // marker c8_comp_x
    mc5: { tipe: "mc", pilihan: "D", mcOrderVersion: 0, status: "wrong", scoreDelta: 0 },
  }, berkas: {
    c9: "📎 belum-c9.FCStd",           // tanpa marker, belum dikirim → dipakai + ditandai
    c10: "📎 lama-c10.FCStd",          // marker c10_comp (dinilai sesudah respons dibaca) → dibuang
    c13: "📎 lama-c13.FCStd",          // marker c13_comp_ulang (kiriman salah, dibuka lagi) → dibuang
    c14: "📎 belum-c14.FCStd",         // marker c14_comp_x (akhiran tak dikenal = tanpa marker) → dipakai
    c15: "📎 lama-c15.FCStd",          // tanpa marker, tetapi compAnswered.c15 (dikirim di sesi ini) → dibuang
  } };
  // Kartu yang sudah dikirim di sesi ini (variabel global halaman, penjaga kait
  // _tandaiBerkasDiServer generator CAD); c9 false = belum/gagal dikirim.
  const dikirim = { c15: true, c9: false };
  const segar = () => ({
    scoredQuestions: "c2_comp,c11_comp_partial,ch1_comp_partial,c3_comp_ulang,c4_comp_used,c7_comp,mc1,mc2_mc_used,tf1_tf_used,tf2,"
      + "c1_comp,c5_comp_ulang,c12_comp_partial,ce1_comp_used,mc3,mc4_mc_used,tf3_tf_used,tf4,c8_comp_x,c10_comp,c13_comp_ulang,c14_comp_x",
    scoreDeltas: { c2: 6, c11: 5.5, ch1: 2, c3: 0, c4: 0, c7: 6, mc1: 1, mc2: 0, tf1: 0, tf2: 1, c1: 6, c5: 0, c12: 5.5, ce1: 0, mc3: 1, mc4: 0, tf3: 0, tf4: 1, c10: 6, c13: 0 },
    selections: { c2: 12, mc1: "A" }, codes: { c2: "📎 tanaman.FCStd" }, angka: { c2: 12 }, angkaStatus: { c2: "correct" },
  });
  const urut = (o) => (o && typeof o === "object" ? Object.fromEntries(Object.keys(o).sort().map((k) => [k, o[k]])) : o);
  const harapUntuk = (cad) => ({
    scoreDeltas: { c2: 6, c11: 5.5, ch1: 2, c3: 0, c4: 0, c7: 6, mc1: 1, mc2: 0, tf1: 0, tf2: 1, c1: 3.9, c5: 0, c12: 3, ce1: 0, mc3: 1, mc4: 0, tf3: 0, tf4: 1, c6: 6, c8: 0, mc5: 0, c10: 6, c13: 0 },
    selections: { mc3: "A", mc4: 2, tf3: false, tf4: true, mc5: "D" },
    mcOrderVersion: { mc3: 1, mc5: 0 },
    codes: { ...(cad ? { c9: "📎 belum-c9.FCStd", c14: "📎 belum-c14.FCStd" } : {}), c1: "📎 benar-c1.FCStd", c5: "📎 c5.FCStd", c12: "📎 c12.FCStd", ce1: "print('ce1')", c6: "📎 c6.FCStd", c8: "📎 c8.FCStd" },
    angka: cad ? { c1: 3200.5, c5: 7, c12: 2, c6: 9, c8: 4 } : undefined,
    angkaStatus: cad ? { c1: "correct", c5: "wrong", c12: "partial", c6: "correct", c8: "wrong" } : undefined,
  });
  const cek = (label, data, cad) => {
    const harap = harapUntuk(cad);
    for (const f of ["scoreDeltas", "selections", "mcOrderVersion", "codes", "angka", "angkaStatus"]) {
      const x = JSON.stringify(urut(data[f])), y = JSON.stringify(urut(harap[f]));
      if (x !== y) {
        throw new Error(`${relative}: ledger basi vs marker segar (${label}${cad ? ", halaman berkas" : ""}): ${f} = ${x}, harap ${y} — entri getJawabanSaya yang statusnya tidak cocok dengan marker RTDB soal itu (qId/qId_comp = correct, _comp_partial = partial, _mc_used/_tf_used/_comp_used/_comp_ulang = wrong) tidak boleh dipakai; soal tanpa marker dan entri yang cocok tetap dari ledger; jalankan node scripts/jawaban-privat.mjs`);
      }
    }
    if (data.scoredQuestions !== segar().scoredQuestions) throw new Error(`${relative}: ledger basi vs marker segar (${label}): marker record diubah`);
  };
  const cekTandai = (label, tandai, cad) => {
    const x = JSON.stringify([...new Set(tandai)].sort()), y = JSON.stringify(cad ? ["c14", "c9"] : []);
    if (x !== y) {
      throw new Error(`${relative}: berkas belum dinilai yang basi (${label}${cad ? ", halaman berkas" : ""}): _tandaiBerkasDiServer dipanggil untuk ${x}, harap ${y} — ringkasan berkas untuk soal yang sudah bermarker (akhiran yang dikenal) atau sudah dikirim di sesi ini (compAnswered) tidak boleh dipakai; jalankan node scripts/jawaban-privat.mjs`);
    }
  };
  for (const cad of [false, true]) {
    // Langsung (respons sudah ada saat _loadScoredQuestions), dua kali.
    const s = sandboxJembatan(jembatan, jenis, { cad, respons });
    s.ctx.compAnswered = { ...dikirim };
    await s.muat(500);
    const data = segar();
    s.win._gabungJawabanSaya(data);
    cek("langsung", salinJson(data), cad);
    cekTandai("langsung", s.tandai, cad);
    s.win._gabungJawabanSaya(data);
    cek("digabung dua kali", salinJson(data), cad);
    cekTandai("digabung dua kali", s.tandai, cad);
    // Hasil terlambat: modul mengulang pemulihan (record RTDB dibaca lagi, sudah
    // bermarker kiriman ulang) memakai cache respons; ujian menggabungkannya ke
    // _cachedFirebaseData lalu memulihkan ulang dari cache.
    const t = sandboxJembatan(jembatan, jenis, { cad, respons, tundaMs: 120 });
    t.ctx.compAnswered = { ...dikirim };
    const cache = segar();
    t.win._cache = cache;
    await periksaBatasTunggu(t, { batas: 20, tundaMs: 120 }, `${relative}: ledger basi vs marker segar`);
    if (modul) cek("hasil terlambat, pemulihan diulang", salinJson(t.win._gabungJawabanSaya(segar())), cad);
    else cek("hasil terlambat, _cachedFirebaseData", salinJson(cache), cad);
    cekTandai("hasil terlambat", t.tandai, cad);
  }
}

/**
 * Blok JAWABAN-PRIVAT:ANGKA-CAD (hanya 16 halaman bertugas berkas CAD): angka
 * bacaan FreeCAD yang sudah dinilai (data.angka, dari JEMBATAN v3) kembali ke
 * kolom nilai-<qId> sesudah muat ulang. Diperiksa letaknya (modul: tepat
 * sesudah `_markLoaded();` pemulihan — jadi sesudah _loadDraft — di
 * _loadScoredQuestions yang sama dengan GABUNG; ujian: tepat sebelum
 * `updateScore();` penutup _apply<UTS|UAS>VisualState), bahwa ekspor
 * (_ringkasTugasCad) membaca kolom itu, lalu blok halaman dijalankan di
 * sandbox node:vm bersama _parseNilai halaman: tugas final diisi angka ledger
 * (ketikan bernilai sama dipertahankan) dan dikunci dengan bingkai sesuai
 * status — di modul hanya bila status ledger-nya (data.angkaStatus) juga
 * 'correct': respons yang lebih tua daripada marker `_comp` (hasil terlambat
 * sesudah kiriman ulang benar di sesi yang sama) tidak menimpa kolom; tugas
 * modul yang dibuka lagi diisi hanya bila kolomnya kosong (ketikan yang ada
 * dipertahankan; draft kartu CAD belum pernah terpulihkan, Pedoman §6.3),
 * tanpa dikunci, tombol disegarkan; tanpa marker, tanpa
 * kolom, nilai bukan number berhingga, qId bukan cN, atau tanpa data.angka
 * (backend lama) → tidak ada yang berubah; `data` tidak diubah; idempoten.
 */
function periksaAngkaCad(page, relative, jenis) {
  const saran = "; jalankan node scripts/jawaban-privat.mjs";
  const modul = jenis === "Modul";
  for (const ujung of ["BEGIN v1", "END v1"]) {
    const k = page.split(`// JAWABAN-PRIVAT:ANGKA-CAD ${ujung}`).length - 1;
    if (k !== 1) throw new Error(`${relative}: penanda JAWABAN-PRIVAT:ANGKA-CAD ${ujung} muncul ${k}x, harusnya 1${saran}`);
  }
  const blok = ambilBlok(page, `${modul ? "    " : "  "}// JAWABAN-PRIVAT:ANGKA-CAD BEGIN v1`, "// JAWABAN-PRIVAT:ANGKA-CAD END v1", relative);
  const a = page.indexOf(blok);
  if (modul) {
    const sebelum = "    updateScore();\n    _markLoaded();   // PEDOMAN §18.2 — mark ready + trigger checkExport/checkForum/_loadDraft\n";
    if (!page.includes(sebelum + blok + "  }).catch(() => { _markLoaded(); });\n")) {
      throw new Error(`${relative}: blok ANGKA-CAD modul harus tepat sesudah \`_markLoaded();\` pemulihan (sesudah _loadDraft) dan sebelum \`}).catch(() => { _markLoaded(); });\`${saran}`);
    }
    const g = page.indexOf("// JAWABAN-PRIVAT:GABUNG END"), d = page.lastIndexOf("window._loadScoredQuestions = function", g);
    if (g < 0 || d < 0 || a < g || page.slice(d, a).includes("\n};\n")) throw new Error(`${relative}: blok ANGKA-CAD harus di _loadScoredQuestions yang sama, sesudah GABUNG${saran}`);
  } else {
    if (!page.includes(blok + `  updateScore();\n}\nwindow._apply${jenis}VisualState = _apply${jenis}VisualState;\n`)) {
      throw new Error(`${relative}: blok ANGKA-CAD ujian harus tepat sebelum \`updateScore();\` penutup _apply${jenis}VisualState${saran}`);
    }
    const f = [...page.slice(0, a).matchAll(/\n(?:async )?function (\w+)\(/g)].pop();
    if (!f || f[1] !== `_apply${jenis}VisualState` || page.slice(f.index, a).includes("\n}\n")) throw new Error(`${relative}: blok ANGKA-CAD ujian harus di dalam _apply${jenis}VisualState(data)${saran}`);
  }
  if (page.split(String.raw`  if (inp && inp.value) teks += (teks ? '\n' : '') + 'Angka bacaan: ' + inp.value;` + "\n").length !== 2) {
    throw new Error(`${relative}: _ringkasTugasCad (ekspor) harus menulis "Angka bacaan: " dari kolom nilai-<qId> tepat sekali; jalankan generator CAD`);
  }
  const parse = /\nfunction _parseNilai\(v\) \{\n[\s\S]*?\n\}\n/.exec(page);
  if (!parse) throw new Error(`${relative}: function _parseNilai(v) tidak ditemukan`);

  const jalankan = (data, { answered = {}, markers = [], kirimUlang = {}, isi = {} }, kali = 1) => {
    const kolom = {};
    for (const [q, v] of Object.entries(isi)) kolom[`nilai-${q}`] = { id: `nilai-${q}`, value: v, disabled: false, style: {} };
    const kunci = [], segar = [], warn = [];
    const ctx = vm.createContext({
      data, document: { getElementById: (id) => kolom[id] || null },
      compAnswered: { ...answered }, _answeredQ: new Set(markers), _refreshTugasBtn: (q) => segar.push(q),
      window: { _kunciTugasCad: (q) => { kunci.push(q); if (kolom[`nilai-${q}`]) kolom[`nilai-${q}`].disabled = true; }, _cadSudahKirim: { ...kirimUlang } },
      console: { warn: (...x) => warn.push(x.map(String).join(" ")) },
    });
    vm.runInContext(parse[0], ctx);
    const sebelum = JSON.stringify(data);
    for (let i = 0; i < kali; i += 1) vm.runInContext(`(function (data) {\n${blok}\n})(data);`, ctx);
    if (JSON.stringify(data) !== sebelum) throw new Error(`${relative}: blok ANGKA-CAD mengubah data`);
    if (warn.length) throw new Error(`${relative}: blok ANGKA-CAD melempar: ${warn.join(" | ")}`);
    const hasil = Object.fromEntries(Object.entries(kolom).map(([id, el]) => [id.slice(6), `${el.disabled ? "D" : "E"}:${el.value}:${el.style.borderColor || "-"}`]).sort());
    return { hasil, kunci: [...new Set(kunci)].sort(), segar: [...new Set(segar)].sort() };
  };
  const cek = (nama, r, harap) => {
    const x = JSON.stringify(r), y = JSON.stringify({ hasil: Object.fromEntries(Object.entries(harap.hasil).sort()), kunci: harap.kunci.slice().sort(), segar: harap.segar.slice().sort() });
    if (x !== y) throw new Error(`${relative}: ANGKA-CAD (${nama}) = ${x}, harap ${y}`);
  };
  const hijau = "rgba(0,224,158,.5)", kuning = "rgba(251,191,36,.3)", merah = "rgba(239,68,68,.25)";
  const salah = { c8: "12", c9: null, c10: NaN, c12: Infinity, mc1: 7, ce1: 4 };
  // Modul c11: marker `_comp` dari kiriman ulang benar (12) di sesi ini, tetapi
  // respons getJawabanSaya dibaca sebelum kiriman itu (status 'wrong', angka 13)
  // dan baru diterapkan sesudahnya: kolom tidak boleh ditimpa.
  const keadaan = modul
    ? { answered: { c1: true, c4: true, c5: true, c8: true, c9: true, c10: true, c11: true, c12: true, mc1: true, ce1: true }, markers: ["c1_comp", "c2_comp_ulang", "c3_comp_ulang", "c4_comp", "c5_comp", "c11_comp"],
      kirimUlang: { c2: true, c3: true }, isi: { c1: "", c2: "", c3: "14", c4: "3200,5", c5: "9999", c6: "", c8: "", c9: "", c10: "", c11: "12", c12: "", mc1: "", ce1: "" } }
    : { answered: { c1: true, c2: true, c11: true, c4: true, c5: true, c8: true, c9: true, c10: true, c12: true, mc1: true, ce1: true }, markers: ["c1_comp", "c2_comp_used", "c11_comp_partial", "c4_comp", "c5_comp"],
      kirimUlang: { c3: true }, isi: { c1: "", c2: "", c3: "", c11: "", c4: "9", c5: "3200,5", c8: "", c9: "", c10: "", c12: "", mc1: "", ce1: "" } };
  const angka = modul ? { c1: 3200.5, c2: 13, c3: 12, c4: 3200.5, c5: 7, c6: 1, c7: 2, c11: 13, ...salah } : { c1: 3200.5, c2: 13, c3: 12, c11: -1500, c4: 7, c5: 3200.5, c7: 2, ...salah };
  const statusSalah = Object.fromEntries(Object.keys(salah).map((q) => [q, "correct"]));
  const angkaStatus = modul
    ? { c1: "correct", c2: "wrong", c3: "wrong", c4: "correct", c5: "correct", c6: "wrong", c7: "correct", c11: "wrong", ...statusSalah }
    : { c1: "correct", c2: "wrong", c3: "wrong", c11: "partial", c4: "correct", c5: "correct", c7: "correct", ...statusSalah };
  const kosong = Object.fromEntries(Object.entries(keadaan.isi).map(([q, v]) => [q, `E:${v}:-`]));
  const harap = modul
    ? { hasil: { ...kosong, c1: `D:3200.5:${hijau}`, c2: "E:13:-", c4: `D:3200,5:${hijau}`, c5: `D:7:${hijau}` }, kunci: ["c1", "c4", "c5"], segar: ["c2"] }
    : { hasil: { ...kosong, c1: `D:3200.5:${hijau}`, c2: `D:13:${merah}`, c11: `D:-1500:${kuning}`, c4: `D:7:${hijau}`, c5: `D:3200,5:${hijau}` }, kunci: ["c1", "c11", "c2", "c4", "c5"], segar: [] };
  cek("angka dari ledger", jalankan({ scoredQuestions: "x", angka, angkaStatus }, keadaan), harap);
  cek("diterapkan dua kali (pemulihan ulang)", jalankan({ angka, angkaStatus }, keadaan, 2), harap);
  // Modul: tugas final hanya diisi/dikunci bila status ledger 'correct' (respons
  // lebih tua daripada marker `_comp`, atau JEMBATAN tanpa angkaStatus → kolom
  // tidak disentuh); kartu kirim ulang tetap diisi. Ujian satu kesempatan: status
  // tidak dipakai, bingkai mengikuti marker.
  const basi = Object.fromEntries(Object.entries(angkaStatus).map(([q, v]) => [q, v === "correct" ? "wrong" : v]));
  const tanpaStatusFinal = modul ? { hasil: { ...kosong, c2: "E:13:-" }, kunci: [], segar: ["c2"] } : harap;
  cek("respons lebih tua daripada marker (status ledger bukan correct)", jalankan({ angka, angkaStatus: basi }, keadaan), tanpaStatusFinal);
  cek("tanpa data.angkaStatus", jalankan({ angka }, keadaan), tanpaStatusFinal);
  for (const [nama, data] of [["tanpa data.angka (backend lama)", { scoredQuestions: "c1_comp", codes: { c1: "📎 x" } }], ["data.angka bukan objek", { angka: "3200.5", angkaStatus }], ["data.angka null", { angka: null, angkaStatus }]]) {
    cek(nama, jalankan(data, keadaan), { hasil: kosong, kunci: [], segar: [] });
  }
}

/**
 * JAWABAN-PRIVAT:TUNGGU v2 (29 September 2026). v1 membaca record RTDB
 * bersamaan dengan penantian getJawabanSaya (≤ 2,5 detik) lalu menerapkan
 * snapshot yang dibaca di AWAL penantian; halaman modul memanggil
 * _loadScoredQuestions dua kali saat dimuat, sehingga kiriman ulang tugas CAD
 * yang benar sesudah pemulihan pertama dibatalkan snapshot lama pemulihan kedua
 * (marker cN_comp_ulang → skor 6 → 0, kartu terbuka lagi). v2: getJawabanSaya
 * ditunggu dulu, record dibaca sesudahnya; snapshot yang tidak memuat marker
 * BENAR yang sudah diketahui halaman (window._answeredQ, NIM yang sama sejak
 * halaman dimuat) dibaca ulang tiap 750 ms paling banyak 4 kali, lalu
 * pemulihannya dilewati dengan _markLoaded(). Blok ke-96 halaman identik, jadi
 * sandbox dijalankan sekali per isi blok (`tanpaCache` untuk uji mutasi).
 */
const tungguSandbox = new Map();
const TUNGGU_EKOR = "  Promise.resolve().then(() => (typeof window._muatJawabanSaya === 'function' ? window._muatJawabanSaya() : null)).catch(() => null).then(() => _bacaRekaman(4)).then((snap) => {\n"
  + "    if (!snap) { if (typeof _markLoaded === 'function') _markLoaded(); else if (typeof window._markLoaded === 'function') window._markLoaded(); return; }\n"
  + "  // JAWABAN-PRIVAT:TUNGGU END v2\n";
async function periksaTungguPemulihan(page, relative, { tanpaCache = false } = {}) {
  const saran = "; jalankan node scripts/jawaban-privat.mjs";
  for (const ujung of ["BEGIN v2", "END v2"]) {
    const k = page.split(`// JAWABAN-PRIVAT:TUNGGU ${ujung}`).length - 1;
    if (k !== 1) throw new Error(`${relative}: penanda JAWABAN-PRIVAT:TUNGGU ${ujung} muncul ${k}x, harusnya 1${saran}`);
  }
  const blokTunggu = ambilBlok(page, "// JAWABAN-PRIVAT:TUNGGU BEGIN", "// JAWABAN-PRIVAT:TUNGGU END", relative);
  // Ekor blok membuka callback pemulihan halaman: snapshot null = dilewati.
  if (!blokTunggu.endsWith("\n" + TUNGGU_EKOR) || !page.includes("\n  " + blokTunggu)) {
    throw new Error(`${relative}: blok TUNGGU v2 harus diakhiri pembuka callback pemulihan \`…then(() => _bacaRekaman(4)).then((snap) => {\` dengan \`if (!snap) { …_markLoaded()…; return; }\`${saran}`);
  }
  if (/Promise\.all\(/.test(blokTunggu) || page.includes("get(ref(db, DB_PATH + '/' + key)).then(snap => {")) {
    throw new Error(`${relative}: record RTDB harus dibaca SESUDAH penantian getJawabanSaya, bukan bersamaan (Promise.all) atau tanpa blok TUNGGU${saran}`);
  }
  if (!tanpaCache && tungguSandbox.has(blokTunggu)) {
    const g = tungguSandbox.get(blokTunggu);
    if (g) throw new Error(`${relative}: ${g}`);
    return;
  }
  let galat = null;
  try { await sandboxTunggu(blokTunggu); } catch (e) { galat = e.message; }
  if (!tanpaCache) tungguSandbox.set(blokTunggu, galat);
  if (galat) throw new Error(`${relative}: ${galat}`);
}
/** Jalankan blok TUNGGU di _loadScoredQuestions tiruan (pewaktu = jam semu). */
async function sandboxTunggu(blokTunggu) {
  const gagal = (skenario, pesan) => { throw new Error(`JAWABAN-PRIVAT:TUNGGU sandbox (${skenario}): ${pesan}`); };
  // Badan pemulihan tiruan: mencatat snapshot yang diterapkan, menambahkan
  // markernya ke _answeredQ seperti kode pemulihan halaman, lalu _markLoaded().
  const badan = "    hasil.diterapkan.push(snap.exists() ? snap.val() : null);\n"
    + "    String((snap.exists() && snap.val() && snap.val().scoredQuestions) || '').split(',').filter(Boolean).forEach((m) => window._answeredQ.add(m));\n"
    + "    _markLoaded();\n"
    + "  }).catch((e) => { hasil.galat.push(String((e && e.message) || e)); _markLoaded(); });\n";
  const kodeLokal = `(function (me, key) {\n  const _markLoaded = () => { hasil.termuat += 1; };\n  ${blokTunggu}${badan}})`;
  const kodeGlobal = `(function (me, key) {\n  ${blokTunggu}${badan}})`;   // ragam Matematika 4 Modul-4: window._markLoaded
  const buat = (globalMarkLoaded = false) => {
    const jam = jamSemu();
    const s = { jam, baca: [], jeda: [], peringatan: [], rekaman: null, hasil: { termuat: 0, diterapkan: [], galat: [] }, win: { _answeredQ: new Set() } };
    if (globalMarkLoaded) s.win._markLoaded = () => { s.hasil.termuat += 1; };
    const ctx = vm.createContext({
      window: s.win, hasil: s.hasil, db: {}, DB_PATH: "visitors/uji/slot-x",
      ref: (d, p) => ({ path: p }),
      get: (r) => {
        s.baca.push(r.path);
        const v = typeof s.rekaman === "function" ? s.rekaman(s.baca.length) : s.rekaman;
        if (v instanceof Error) return Promise.reject(v);
        return Promise.resolve({ exists: () => v != null, val: () => (v == null ? null : salinJson(v)) });
      },
      setTimeout: (fn, ms) => { s.jeda.push(ms); return jam.setTimeout(fn, ms); },
      console: { warn: (...a) => s.peringatan.push(a.map(String).join(" ")) },
    });
    const f = vm.runInContext(globalMarkLoaded ? kodeGlobal : kodeLokal, ctx);
    // 10 menit: pemulihan selesai dan tidak ada pembacaan/penerapan tambahan sesudahnya.
    s.jalankan = async (me = MHS_UJI) => { f(me, "mhs_" + me.nim); await jam.majukan(600000); };
    return s;
  };
  const cekJeda = (skenario, s, n) => {
    if (s.jeda.length !== n || s.jeda.some((ms) => !(Number(ms) >= 500 && Number(ms) <= 5000))) gagal(skenario, `jeda baca ulang ${JSON.stringify(s.jeda)}, harap ${n} jeda 500–5000 ms`);
  };
  const cekSelesai = (skenario, s, { baca, diterapkan }) => {
    if (s.hasil.termuat !== 1) gagal(skenario, `_markLoaded dipanggil ${s.hasil.termuat}x, harap 1x`);
    if (s.hasil.galat.length) gagal(skenario, `galat ${JSON.stringify(s.hasil.galat)}`);
    if (s.baca.length !== baca) gagal(skenario, `record RTDB dibaca ${s.baca.length}x, harap ${baca}x`);
    if (JSON.stringify(s.hasil.diterapkan) !== JSON.stringify(diterapkan)) gagal(skenario, `snapshot diterapkan ${JSON.stringify(s.hasil.diterapkan)}, harap ${JSON.stringify(diterapkan)}`);
  };

  // 1) Record dibaca SESUDAH penantian getJawabanSaya selesai: snapshot yang
  //    diterapkan memuat penilaian yang terjadi selama penantian.
  {
    const s = buat();
    let lepas = null;
    s.win._muatJawabanSaya = () => new Promise((r) => { lepas = r; });
    s.rekaman = { scoredQuestions: "mc1,c2_comp_ulang", scoreDeltas: { mc1: 1, c2: 0 } };
    await s.jalankan();   // getJawabanSaya belum selesai: 10 menit berlalu tanpa pembacaan
    if (!lepas) gagal("tunggu dulu", "window._muatJawabanSaya() tidak dipanggil");
    if (s.baca.length) gagal("tunggu dulu", "record RTDB dibaca sebelum penantian getJawabanSaya selesai (harus sesudahnya)");
    s.rekaman = { scoredQuestions: "mc1,c2_comp", scoreDeltas: { mc1: 1, c2: 6 } };
    lepas(null);
    await s.jam.majukan(600000);
    cekSelesai("tunggu dulu", s, { baca: 1, diterapkan: [{ scoredQuestions: "mc1,c2_comp", scoreDeltas: { mc1: 1, c2: 6 } }] });
  }
  // 2) Penantian tidak ada, melempar, atau menolak: record tetap dibaca dan diterapkan.
  for (const [nama, muat] of [["tanpa _muatJawabanSaya", undefined], ["_muatJawabanSaya melempar", () => { throw new Error("uji"); }],
    ["_muatJawabanSaya menolak", () => Promise.reject(new Error("uji"))], ["_muatJawabanSaya berhasil", () => Promise.resolve({ selections: {} })]]) {
    const s = buat();
    if (muat) s.win._muatJawabanSaya = muat;
    s.rekaman = { scoredQuestions: "mc1" };
    await s.jalankan();
    cekSelesai(nama, s, { baca: 1, diterapkan: [{ scoredQuestions: "mc1" }] });
    cekJeda(nama, s, 0);
  }
  // 3) Snapshot yang tidak memuat marker BENAR yang sudah diketahui halaman
  //    (penilaian di sesi ini; cache listener tertinggal) dibaca ulang sampai segar.
  for (const [penanda, basi] of [["c2_comp", 1], ["mc1", 1], ["tf1", 1], ["ce2_comp", 1], ["ch1_comp", 1], ["c12_comp", 1], ["mc10", 1], ["c2_comp", 3]]) {
    const nama = `snapshot tertinggal ${basi}x (${penanda})`;
    const s = buat();
    s.win._answeredQ = new Set(["mc9", penanda]);
    s.rekaman = (n) => (n <= basi ? { scoredQuestions: "mc9,c2_comp_ulang" } : { scoredQuestions: "mc9," + penanda });
    await s.jalankan();
    cekSelesai(nama, s, { baca: basi + 1, diterapkan: [{ scoredQuestions: "mc9," + penanda }] });
    cekJeda(nama, s, basi);
    if (s.peringatan.length) gagal(nama, `peringatan tak perlu: ${s.peringatan.join(" | ")}`);
  }
  // 4) Tetap lebih tua: 5 bacaan (4 ulang), pemulihan dilewati, halaman tetap
  //    termuat, peringatan di console — juga untuk _markLoaded global.
  for (const globalMarkLoaded of [false, true]) {
    const nama = `snapshot tertinggal terus${globalMarkLoaded ? ", window._markLoaded" : ""}`;
    const s = buat(globalMarkLoaded);
    s.win._answeredQ = new Set(["c2_comp"]);
    s.rekaman = { scoredQuestions: "c2_comp_ulang" };
    await s.jalankan();
    cekSelesai(nama, s, { baca: 5, diterapkan: [] });
    cekJeda(nama, s, 4);
    if (s.peringatan.length !== 1 || !/lebih tua/.test(s.peringatan[0])) gagal(nama, `harap satu console.warn "lebih tua", ditemukan ${JSON.stringify(s.peringatan)}`);
  }
  // 5) Marker salah/partial/kirim ulang bukan penanda umur (pemulihan hanya
  //    menambah; kirim ulang CAD mengganti marker itu), dan snapshot yang memuat
  //    semua marker benar langsung diterapkan.
  for (const [nama, diketahui, rekaman] of [
    ["marker salah/partial bukan penanda umur", ["c2_comp_ulang", "mc4_mc_used", "tf2_tf_used", "c3_comp_used", "c11_comp_partial", "ch1_comp_partial"], "c2_comp"],
    ["semua marker benar ada", ["mc1", "tf1", "c1_comp", "ce2_comp", "ch1_comp"], "mc1,tf1,c1_comp,ce2_comp,ch1_comp,mc2_mc_used"],
  ]) {
    const s = buat();
    s.win._answeredQ = new Set(diketahui);
    s.rekaman = { scoredQuestions: rekaman };
    await s.jalankan();
    cekSelesai(nama, s, { baca: 1, diterapkan: [{ scoredQuestions: rekaman }] });
  }
  // 6) Record belum ada: diterapkan (jalur mahasiswa baru); record hilang
  //    padahal halaman tahu marker benar (reset dosen) → dilewati.
  {
    const s = buat();
    await s.jalankan();
    cekSelesai("record belum ada", s, { baca: 1, diterapkan: [null] });
    const s2 = buat();
    s2.win._answeredQ = new Set(["mc1"]);
    await s2.jalankan();
    cekSelesai("record hilang, marker benar diketahui", s2, { baca: 5, diterapkan: [] });
  }
  // 7) Identitas halaman berganti tanpa muat ulang (localStorage tab lain):
  //    marker bercampur, pemeriksaan umur mati — juga saat kembali ke NIM awal.
  {
    const s = buat();
    const A = MHS_UJI, B = { nama: "LAIN", nim: "41300000999", role: "student" };
    s.rekaman = { scoredQuestions: "mc1,c2_comp" };
    await s.jalankan(A);
    if (s.win._nimPemulihan !== A.nim) gagal("identitas berganti", `NIM pemulihan pertama tidak dicatat (${s.win._nimPemulihan})`);
    s.rekaman = { scoredQuestions: "mc5" };
    await s.jalankan(B);
    s.rekaman = { scoredQuestions: "mc1,c2_comp" };
    await s.jalankan(A);
    if (s.baca.length !== 3 || JSON.stringify(s.hasil.diterapkan) !== JSON.stringify([{ scoredQuestions: "mc1,c2_comp" }, { scoredQuestions: "mc5" }, { scoredQuestions: "mc1,c2_comp" }]) || s.hasil.termuat !== 3) {
      gagal("identitas berganti", `dibaca ${s.baca.length}x, diterapkan ${JSON.stringify(s.hasil.diterapkan)}, termuat ${s.hasil.termuat}x (harap 3/3/3: marker NIM lain bukan penanda umur)`);
    }
  }
  // 8) Pembacaan RTDB gagal: jalur .catch halaman (_markLoaded), tanpa penerapan.
  {
    const s = buat();
    s.rekaman = new Error("PERMISSION_DENIED");
    await s.jalankan();
    if (s.hasil.termuat !== 1 || s.hasil.diterapkan.length || s.hasil.galat.length !== 1) gagal("get() menolak", `termuat ${s.hasil.termuat}, diterapkan ${s.hasil.diterapkan.length}, galat ${JSON.stringify(s.hasil.galat)}`);
  }
}

async function periksaJawabanPrivat(page, relative, jenis) {
  const saran = "; jalankan node scripts/jawaban-privat.mjs";
  const modul = jenis === "Modul";
  const versi = { JEMBATAN: "v5", IDENTITAS: "v2", TUNGGU: "v2", GABUNG: "v2", ...(modul ? { "HURUF-ASAL": "v1" } : {}) };
  for (const [n, v] of Object.entries(versi)) {
    for (const ujung of [`BEGIN ${v}`, `END ${v}`]) {
      const k = page.split(`// JAWABAN-PRIVAT:${n} ${ujung}`).length - 1;
      if (k !== 1) throw new Error(`${relative}: penanda JAWABAN-PRIVAT:${n} ${ujung} muncul ${k}x, harusnya 1${saran}`);
    }
  }
  if (!modul && page.includes("JAWABAN-PRIVAT:HURUF-ASAL")) throw new Error(`${relative}: blok HURUF-ASAL hanya untuk halaman modul`);
  for (const ai of page.match(/<!-- AI-CHAT-AGENT:BEGIN[\s\S]*?<!-- AI-CHAT-AGENT:END[^>]*-->/g) || []) {
    if (/JAWABAN-PRIVAT|getJawabanSaya/.test(ai)) throw new Error(`${relative}: sisipan JAWABAN-PRIVAT/getJawabanSaya di dalam blok AI-CHAT-AGENT`);
  }
  const blok = (n) => ambilBlok(page, `// JAWABAN-PRIVAT:${n} BEGIN`, `// JAWABAN-PRIVAT:${n} END`, relative);
  const jembatan = blok("JEMBATAN"), identitas = blok("IDENTITAS"), gabung = blok("GABUNG");

  // ── Letak dan bentuk ──
  if ((page.match(/getJawabanSaya'/g) || []).length !== 1 || !jembatan.includes("window._getJawabanSayaCallable = httpsCallable(_functions, 'getJawabanSaya');\n")) {
    throw new Error(`${relative}: jembatan window._getJawabanSayaCallable harus tepat sekali di blok JEMBATAN${saran}`);
  }
  if (!jembatan.includes(modul ? "const _JAWABAN_SAYA_UNTUK = { modulId: MODUL_ID };" : "const _JAWABAN_SAYA_UNTUK = { examId: EXAM_ID };")) {
    throw new Error(`${relative}: getJawabanSaya harus dipanggil dengan ${modul ? "modulId" : "examId"} saja${saran}`);
  }
  {
    const m = /const _JAWABAN_SAYA_TUNGGU_MS = (\d+);/.exec(jembatan);
    if (!m || Number(m[1]) > 2500) throw new Error(`${relative}: batas tunggu getJawabanSaya di _loadScoredQuestions harus ≤ 2500 ms (ditemukan ${m ? m[1] : "-"})${saran}`);
  }
  if (!new RegExp(`// JAWABAN-PRIVAT:${modul ? "HURUF-ASAL END v1" : "JEMBATAN END v5"}\\nconst _generateExportCodeCallable = httpsCallable\\(_functions, 'generateExportCode'\\);\\n`).test(page)) {
    throw new Error(`${relative}: blok JEMBATAN${modul ? " + HURUF-ASAL" : ""} harus tepat sebelum \`const _generateExportCodeCallable = …\` (jangkar generator CAD)${saran}`);
  }
  // Record RTDB dibaca sesudah penantian getJawabanSaya; snapshot yang lebih tua
  // daripada marker benar yang sudah diketahui halaman tidak diterapkan (TUNGGU v2).
  await periksaTungguPemulihan(page, relative);
  if (!gabung.includes("\n    if (typeof window._gabungJawabanSaya === 'function') window._gabungJawabanSaya(data);\n    else { delete data.selections; delete data.codes; delete data.mcOrderVersion; }\n")) {
    throw new Error(`${relative}: blok GABUNG harus memanggil window._gabungJawabanSaya(data) dan membuang selections/codes publik bila jembatan tidak ada${saran}`);
  }
  const lanjutGabung = modul ? "    // PILIHAN-PG-PULIH BEGIN" : "    _cachedFirebaseData = data;";
  if (!page.includes("\n    const data = snap.val();\n    " + gabung + lanjutGabung)) {
    throw new Error(`${relative}: blok GABUNG harus tepat sesudah \`const data = snap.val();\` dan sebelum ${modul ? "PILIHAN-PG-PULIH" : "`_cachedFirebaseData = data;`"}${saran}`);
  }
  {
    const t = page.indexOf("// JAWABAN-PRIVAT:TUNGGU BEGIN"), g = page.indexOf("// JAWABAN-PRIVAT:GABUNG BEGIN");
    const d = page.lastIndexOf("window._loadScoredQuestions = function", t);
    if (d < 0 || g < t || page.slice(d, g).includes("\n};\n")) throw new Error(`${relative}: blok TUNGGU/GABUNG harus di _loadScoredQuestions yang sama${saran}`);
  }
  if (modul) {
    const acak = page.indexOf("\nif (typeof shuffleMCOptions === 'function') shuffleMCOptions();");
    if (acak >= 0 && acak < page.indexOf("// JAWABAN-PRIVAT:HURUF-ASAL BEGIN")) throw new Error(`${relative}: HURUF-ASAL harus berjalan sebelum urutan acak per NIM diterapkan`);
  }
  // Tidak ada pembacaan data.selections/data.codes lain sebelum GABUNG membuangnya.
  {
    const t = page.indexOf("// JAWABAN-PRIVAT:TUNGGU BEGIN"), g = page.indexOf("// JAWABAN-PRIVAT:GABUNG BEGIN");
    if (/data\.(?:selections|codes)\b/.test(page.slice(t, g))) throw new Error(`${relative}: data.selections/data.codes dibaca sebelum blok GABUNG`);
  }

  // ── Penangan galat penilaian: resource-exhausted = penguncian PIN ──
  {
    const cabang = modul
      ? "  else if (code === 'resource-exhausted')  msg = '⏳ Terlalu banyak percobaan PIN untuk NIM ini. Coba lagi dalam ' + Math.max(1, Math.ceil(Number(err && err.details && err.details.remainingSeconds) || 60)) + ' detik.';   // penguncian PIN (JAWABAN-PRIVAT), bukan sesi kedaluwarsa\n  else if (code === 'not-found')"
      : "  } else if (code === 'resource-exhausted') {\n    // Penguncian PIN (JAWABAN-PRIVAT): bukan sesi kedaluwarsa — sesi PIN tetap.\n    msg = '⏳ Terlalu banyak percobaan PIN untuk NIM ini. Coba lagi dalam ' + Math.max(1, Math.ceil(Number(err && err.details && err.details.remainingSeconds) || 60)) + ' detik.';\n  } else if (code === 'not-found') {";
    if (page.split(cabang).length !== 2 || page.split("code === 'resource-exhausted'").length !== 2) {
      throw new Error(`${relative}: ${modul ? "_handleModulServerError" : "_handleServerExamError"} harus menampilkan resource-exhausted sebagai penguncian PIN (details.remainingSeconds), tepat sebelum cabang not-found${saran}`);
    }
  }

  // ── Kait berkas CAD: berkas terunggah yang belum dinilai bisa dikirim tanpa unggah ulang ──
  if (page.includes("window._ringkasTugasCad = function")) {
    for (const [nama, teks] of [
      ["kait", "window._tandaiBerkasDiServer = function(qId) {\n  if (compAnswered[qId]) return;\n  berkasDiServer[qId] = true;\n  _refreshTugasBtn(qId);\n"],
      ["tombol", "  const siap = (!!berkasTerunggah[qId] || !!berkasDiServer[qId]) && _parseNilai(inp && inp.value) !== null;\n"],
      ["gerbang kirim", "  if (!berkasTerunggah[qId] && !berkasDiServer[qId]) { if (fb) { fb.className = 'feedback warn';"],
      ["konfirmasi", "const namaB = berkasTerunggah[qId] ? berkasTerunggah[qId].namaBerkas : 'yang terakhir diunggah';"],
    ]) {
      if (page.split(teks).length !== 2) throw new Error(`${relative}: ${nama} berkas CAD belum dinilai (berkasDiServer/_tandaiBerkasDiServer) tidak ditemukan tepat sekali; jalankan generator CAD (bangun-modul-1.py / cad-exam/bangun.py)`);
    }
    // JEMBATAN v5 (skrip module) membaca compAnswered untuk menyaring ringkasan
    // berkas belum dinilai dari hasil terlambat; nama itu hanya terjangkau dari
    // skrip module bila dideklarasikan di tingkat atas skrip klasik.
    const dekl = "\nlet compAnswered = {}, compScores = {};\n";
    const iDekl = page.indexOf(dekl);
    const tagDekl = iDekl < 0 ? null : [...page.slice(0, iDekl).matchAll(/<script\b[^>]*>/g)].pop();
    if (page.split(dekl).length !== 2 || !tagDekl || /\btype\s*=\s*["']?module/.test(tagDekl[0]) || page.lastIndexOf("</script>", iDekl) > tagDekl.index) {
      throw new Error(`${relative}: \`let compAnswered = {}, compScores = {};\` harus tepat sekali di tingkat atas skrip klasik (bukan module) — JEMBATAN v5 membacanya untuk menyaring ringkasan berkas belum dinilai; jalankan generator CAD`);
    }
    periksaAngkaCad(page, relative, jenis);
  } else if (/JAWABAN-PRIVAT:ANGKA-CAD (?:BEGIN|END)/.test(page)) {
    throw new Error(`${relative}: blok JAWABAN-PRIVAT:ANGKA-CAD hanya untuk halaman bertugas berkas CAD${saran}`);
  }

  // ── Identitas localStorage tanpa field jawaban ──
  const simpan = (page.match(/localStorage\.setItem\(\s*(?:LOCAL_IDENTITY|LK)\b[^\n]*/g) || []);
  if (simpan.length !== 1 || simpan[0] !== "localStorage.setItem(LOCAL_IDENTITY, JSON.stringify(_identitasTanpaJawaban(v)));"
    && !simpan[0].startsWith("localStorage.setItem(LOCAL_IDENTITY, JSON.stringify(_identitasTanpaJawaban(v)));}")) {
    throw new Error(`${relative}: identitas localStorage hanya boleh disimpan saveIdentity lewat _identitasTanpaJawaban(v) (ditemukan: ${simpan.join(" | ")})${saran}`);
  }
  if (!/function saveIdentity\(v\)\s?\{\n?\s*localStorage\.setItem\(LOCAL_IDENTITY, JSON\.stringify\(_identitasTanpaJawaban\(v\)\)\);/.test(page)) {
    throw new Error(`${relative}: saveIdentity harus menyimpan _identitasTanpaJawaban(v) di baris pertamanya${saran}`);
  }
  // Identitas sesudah login: nama/NIM dari alur login, bukan salinan record visitors/.
  {
    const mentah = [...page.matchAll(/(?<!function )\bsaveIdentity\(\s*([A-Za-z_$][\w$]*)\s*\)/g)].map((m) => m[1]);
    if (mentah.length) throw new Error(`${relative}: saveIdentity(${mentah.join(", ")}) menyimpan record apa adanya — identitas login harus lewat _identitasLogin(…, nama, nim)${saran}`);
    const login = page.match(/saveIdentity\(_identitasLogin\((?:visitorRec|updated|newVisitor|newRecord), nama, nim\)\);/g) || [];
    if (login.length < 3) throw new Error(`${relative}: hanya ${login.length} saveIdentity(_identitasLogin(…)) (harap submitVisitor, PIN baru, verifikasi PIN)${saran}`);
  }

  // ── Tidak ada tulisan klien yang mengirim ulang record lama ──
  for (const m of page.matchAll(/\b(set|update)\(\s*(ref\(db,\s*(?:DB_PATH \+ '\/' \+ key|`\$\{DB_PATH\}\/\$\{_key\}`)\)|nodeRef)\s*,\s*([^\n]{0,40})/g)) {
    const [, op, , sisa] = m;
    if (op === "set" || !/^patch\)/.test(sisa)) {
      const baris = page.slice(0, m.index).split("\n").length;
      throw new Error(`${relative}:${baris}: ${op}() record pengunjung dengan payload "${sisa.trim()}" — tulisan klien harus lewat _tulisPengunjung (record baru → set; record lama → update kunjungan) atau patch kunjungan${saran}`);
    }
  }
  if (page.includes("freshRec")) throw new Error(`${relative}: cadangan freshRec (set() ulang seluruh record sesudah PERMISSION_DENIED) masih ada — rules create-only selalu menolaknya${saran}`);
  for (const m of page.matchAll(/const patch = \{[^}]*\}/g)) {
    if (/\.\.\.|\b(?:selections|codes|scoreDeltas|pinHash|pinSetAt)\b/.test(m[0])) throw new Error(`${relative}: patch kunjungan membawa field jawaban/PIN`);
  }
  for (const m of page.matchAll(/\bpatch\.(\w+)\s*=\s*([^;\n]*)/g)) {
    if (!["pinHash", "pinSetAt"].includes(m[1]) || m[2].trim() !== "null") throw new Error(`${relative}: patch.${m[1]} = ${m[2]} — patch kunjungan hanya boleh menghapus pinHash/pinSetAt lama`);
  }
  let tulisPengunjung = 0;
  for (const m of page.matchAll(/(?<!function )\b_tulisPengunjung\(/g)) {
    const tutup = tutupPanggilanUji(page, m.index + "_tulisPengunjung".length);
    const isi = page.slice(m.index, tutup + 1);
    if (!/, (?:ex|existingVisitor|state)\)$/.test(isi)) throw new Error(`${relative}: ${isi.slice(0, 80)}… — argumen ketiga _tulisPengunjung harus record lama (ex/existingVisitor/state)`);
    tulisPengunjung += 1;
  }
  if (tulisPengunjung < 3) throw new Error(`${relative}: hanya ${tulisPengunjung} tulisan lewat _tulisPengunjung (kunjungan auto-login, PIN baru, konsolasi)${saran}`);
  if (/_awardCompHardPoint = function\(qId\)|codes:\s*codes\b/.test(page)) throw new Error(`${relative}: penulis klien lama _awardCompHardPoint (menulis codes) masih ada${saran}`);
  if (!/import \{[^}]*\bupdate\b[^}]*\} from "https:\/\/www\.gstatic\.com\/firebasejs\/12\.11\.0\/firebase-database\.js";/.test(page)) {
    throw new Error(`${relative}: update belum diimpor dari firebase-database (dipakai _tulisPengunjung)${saran}`);
  }

  // ── Sandbox: identitas dan penulis record pengunjung ──
  {
    const lamaPenuh = { nama: "TES", nim: NIM_UJI, role: "student", timestamp: "2026-09-01T00:00:00Z", lastVisit: "2026-09-01T00:00:00Z", visitCount: 2, points: 5, scoredQuestions: "mc1,c1_comp",
      selections: { mc1: "A" }, codes: { c1: "print(1)" }, scoreDeltas: { mc1: 1 }, pinHash: "b".repeat(64), pinSetAt: "2026-01-01T00:00:00Z" };
    // Record "diduduki" lebih dulu oleh orang lain: peran dosen, nama/NIM palsu.
    const duduki = { nama: "Dedik Romahadi", nim: "41300000999", role: "dosen", timestamp: "2026-09-01T00:00:00Z", visitCount: 500, points: 0, scoredQuestions: "", consolationAwarded: true };
    const toko = new Map([
      ["uji_identity_a", JSON.stringify(lamaPenuh)],
      ["uji_identity_b", JSON.stringify({ nama: "TES", nim: NIM_UJI, role: "student" })],
      ["uji_identity_c", JSON.stringify({ nama: "TES", nim: NIM_UJI, role: "dosen" })],
      ["uji_identity_dosen", JSON.stringify({ nama: "Dedik Romahadi", nim: "DOSEN", role: "dosen" })],
      ["uji_draft_a", JSON.stringify({ selections: { mc1: "A" } })],
      ["uji_identity_rusak", "{"],
    ]);
    const localStorage = { get length() { return toko.size; }, key: (i) => [...toko.keys()][i] ?? null, getItem: (k) => (toko.has(k) ? toko.get(k) : null), setItem: (k, v) => { toko.set(k, String(v)); } };
    const tulis = [];
    const ctx = vm.createContext({
      localStorage,
      set: (r, v) => { tulis.push(["set", r, salinJson(v)]); return Promise.resolve(); },
      update: (r, v) => { tulis.push(["update", r, salinJson(v)]); return Promise.resolve(); },
    });
    vm.runInContext(identitas, ctx);
    const bersih = JSON.parse(toko.get("uji_identity_a"));
    if (FIELD_JAWABAN.some((f) => f in bersih) || bersih.nim !== NIM_UJI || bersih.visitCount !== 2) throw new Error(`${relative}: salinan identitas lama di localStorage tidak dibersihkan: ${toko.get("uji_identity_a")}`);
    if (JSON.parse(toko.get("uji_identity_c")).role !== "student") throw new Error(`${relative}: identitas ber-NIM mahasiswa berperan dosen di localStorage tidak dikembalikan ke 'student'`);
    if (toko.get("uji_identity_dosen") !== JSON.stringify({ nama: "Dedik Romahadi", nim: "DOSEN", role: "dosen" })) throw new Error(`${relative}: identitas dosen ikut diubah pembersih`);
    if (toko.get("uji_draft_a") !== JSON.stringify({ selections: { mc1: "A" } }) || toko.get("uji_identity_rusak") !== "{") throw new Error(`${relative}: pembersih identitas menyentuh kunci lain`);
    const id = salinJson(ctx._identitasTanpaJawaban(lamaPenuh));
    if (JSON.stringify(Object.keys(id)) !== JSON.stringify(["nama", "nim", "role", "timestamp", "lastVisit", "visitCount", "points", "scoredQuestions"])) throw new Error(`${relative}: _identitasTanpaJawaban → ${JSON.stringify(id)}`);
    const login = salinJson(ctx._identitasTanpaJawaban(ctx._identitasLogin({ ...duduki, visitCount: 500, lastVisit: "t" }, "TES MAHASISWA SATU", NIM_UJI)));
    if (login.nama !== "TES MAHASISWA SATU" || login.nim !== NIM_UJI || login.role !== "student") throw new Error(`${relative}: _identitasLogin mengambil identitas dari record (${JSON.stringify(login)})`);
    await ctx._tulisPengunjung("baru", { nama: "TES", nim: NIM_UJI, role: "student", timestamp: "t", lastVisit: "t", visitCount: 1, points: 0, scoredQuestions: "", selections: { mc1: "A" }, consolationAwarded: false }, null);
    await ctx._tulisPengunjung("kunjungan", { ...lamaPenuh, visitCount: 3, lastVisit: "2026-09-29T00:00:00Z" }, lamaPenuh);
    const tanpaPin = { ...lamaPenuh };
    delete tanpaPin.pinHash; delete tanpaPin.pinSetAt;
    await ctx._tulisPengunjung("tetap", { ...tanpaPin }, tanpaPin);
    await ctx._tulisPengunjung("konsolasi", Object.assign({}, lamaPenuh, { points: 1, pointTimestamp: "t2", consolationAwarded: true }), lamaPenuh);
    await ctx._tulisPengunjung("diduduki", ctx._identitasLogin({ ...duduki, visitCount: 501, lastVisit: "2026-09-29T00:00:00Z" }, "TES MAHASISWA SATU", NIM_UJI), duduki);
    const harap = JSON.stringify([
      ["set", "baru", { nama: "TES", nim: NIM_UJI, role: "student", timestamp: "t", lastVisit: "t", visitCount: 1, points: 0, scoredQuestions: "" }],
      ["update", "kunjungan", { visitCount: 3, lastVisit: "2026-09-29T00:00:00Z", pinHash: null, pinSetAt: null }],
      ["update", "konsolasi", { pinHash: null, pinSetAt: null }],
      ["update", "diduduki", { visitCount: 501, lastVisit: "2026-09-29T00:00:00Z" }],
    ]);
    if (JSON.stringify(tulis) !== harap) throw new Error(`${relative}: _tulisPengunjung menulis ${JSON.stringify(tulis)}, harap ${harap} (record lama: hanya visitCount/lastVisit + hapus pinHash/pinSetAt)`);
  }

  // ── Sandbox: jembatan getJawabanSaya ──
  const rekaman = () => ({ timestamp: "2026-09-20T01:00:00Z", scoredQuestions: "mc1,mc2_mc_used,mc3,tf1_tf_used,c1_comp,c2_comp_used", selections: { mc9: "A" }, codes: { c9: "kode lama" }, mcOrderVersion: { mc9: 1 }, scoreDeltas: { mc1: 1, c1: 1.3 } });
  const tanpaPublik = () => { const { selections, codes, mcOrderVersion, ...r } = rekaman(); return r; };
  const cekTanpaPublik = (data, label) => {
    if (JSON.stringify(salinJson(data)) !== JSON.stringify(tanpaPublik())) throw new Error(`${relative}: ${label}: selections/codes publik tidak dibuang atau data lain berubah (${JSON.stringify(data)})`);
  };
  {
    // Callable ada: sekali per NIM + hash PIN; pilihan/kode HANYA dari respons
    // berdaftar-putih (sisa field publik mc9/c9 dibuang), scoreDelta ledger
    // menang atas RTDB (c1: 1.3 → 2).
    for (const cad of [false, true]) {
      const s = sandboxJembatan(jembatan, jenis, { cad });
      const h = await s.muat(500);
      await s.muat(500);
      if (!h) throw new Error(`${relative}: _muatJawabanSaya tidak mengembalikan hasil callable`);
      const harapPayload = JSON.stringify(modul ? { nim: NIM_UJI, pinHash: HASH_UJI, modulId: "uji-modul-x" } : { nim: NIM_UJI, pinHash: HASH_UJI, examId: "uji-ujian-x" });
      if (s.panggilan.length !== 1 || JSON.stringify(s.panggilan[0]) !== harapPayload) throw new Error(`${relative}: getJawabanSaya dipanggil ${JSON.stringify(s.panggilan)}, harap sekali dengan ${harapPayload}`);
      const data = salinJson(s.win._gabungJawabanSaya(rekaman()));
      const harap = {
        timestamp: "2026-09-20T01:00:00Z", scoredQuestions: "mc1,mc2_mc_used,mc3,tf1_tf_used,c1_comp,c2_comp_used",
        scoreDeltas: { mc1: 1, c1: 2, mc2: 0, mc3: 1, tf1: 0, c2: 0, c3: 6 },
        selections: { mc1: "B", mc2: "D", mc3: 2, tf1: false },
        codes: cad ? { c4: RESPONS_UJI.berkas.c4, c1: "print(42)", c3: "📎 dinilai.FCStd · 1.0 KB" } : { c1: "print(42)", c3: "📎 dinilai.FCStd · 1.0 KB" },
        mcOrderVersion: { mc1: 1, mc2: 0 },
      };
      if (JSON.stringify(data) !== JSON.stringify(harap)) throw new Error(`${relative}: gabungan getJawabanSaya${cad ? " (halaman berkas)" : ""} = ${JSON.stringify(data)}, harap ${JSON.stringify(harap)}`);
      if (/KUNCI-RAHASIA|PENJELASAN-RAHASIA|3\.14159|\.\.\//.test(JSON.stringify(data))) throw new Error(`${relative}: field di luar daftar putih ikut tergabung`);
      if (JSON.stringify(s.tandai) !== JSON.stringify(cad ? ["c4"] : [])) throw new Error(`${relative}: kait _tandaiBerkasDiServer dipanggil untuk ${JSON.stringify(s.tandai)}, harap ${cad ? '["c4"]' : "tidak sama sekali"}`);
    }
    // Angka bacaan CAD yang dinilai (JEMBATAN v3): hanya entri comp dengan
    // number berhingga dan qId cN, hanya di halaman bertugas berkas; `angka`
    // di record publik selalu dibuang (juga bila callable gagal). RESPONS_UJI
    // di atas tanpa `angka` (backend lama) = hasil yang sama dengan v2.
    for (const cad of [false, true]) {
      const respons = { jawaban: {
        c3: { tipe: "comp", kode: "📎 dinilai.FCStd · 1.0 KB", angka: 3200.5, status: "correct", scoreDelta: 6 },
        c4: { tipe: "comp", angka: -0.25, status: "wrong", scoreDelta: 0 },
        c5: { tipe: "comp", angka: "12", status: "wrong", scoreDelta: 0 },
        c6: { tipe: "comp", angka: null, status: "wrong", scoreDelta: 0 },
        ch1: { tipe: "comp", angka: 5, status: "correct", scoreDelta: 4 },
        mc4: { tipe: "mc", pilihan: "A", mcOrderVersion: 0, angka: 7, status: "correct", scoreDelta: 1 },
      }, berkas: {} };
      const s = sandboxJembatan(jembatan, jenis, { cad, respons });
      await s.muat(500);
      const data = salinJson(s.win._gabungJawabanSaya({ scoredQuestions: "c3_comp,c4_comp_ulang", angka: { c9: 1, c3: 1 }, angkaStatus: { c9: "correct", c4: "correct" } }));
      if (cad ? JSON.stringify(data.angka) !== JSON.stringify({ c3: 3200.5, c4: -0.25 }) : "angka" in data) {
        throw new Error(`${relative}: angka bacaan getJawabanSaya${cad ? " (halaman berkas)" : ""} tergabung sebagai ${JSON.stringify(data.angka)}, harap ${cad ? '{"c3":3200.5,"c4":-0.25}' : "tidak ada (course lain mengabaikan angka)"}`);
      }
      // Status ledger hanya untuk angka yang tergabung (blok ANGKA-CAD modul
      // mencocokkannya dengan marker); angkaStatus record publik dibuang.
      if (cad ? JSON.stringify(data.angkaStatus) !== JSON.stringify({ c3: "correct", c4: "wrong" }) : "angkaStatus" in data) {
        throw new Error(`${relative}: status angka bacaan tergabung sebagai ${JSON.stringify(data.angkaStatus)}, harap ${cad ? '{"c3":"correct","c4":"wrong"}' : "tidak ada"}`);
      }
      if (JSON.stringify(data.codes) !== JSON.stringify({ c3: "📎 dinilai.FCStd · 1.0 KB" })) throw new Error(`${relative}: respons berangka mengubah codes (${JSON.stringify(data.codes)})`);
      const g = sandboxJembatan(jembatan, jenis, { cad, gagal: true });
      await g.muat(500);
      const gagal = g.win._gabungJawabanSaya({ scoredQuestions: "c3_comp", angka: { c3: 1 }, angkaStatus: { c3: "correct" } });
      if ("angka" in gagal || "angkaStatus" in gagal) throw new Error(`${relative}: angka/angkaStatus di record publik dipakai saat callable gagal`);
    }
    // scoreDelta 0 pada jawaban benar tanpa nilai RTDB (entri cadangan): poin
    // tak diketahui → cadangan halaman; dengan nilai RTDB → ledger 0 menang
    // (rescale ujian di luar jendela).
    {
      const s = sandboxJembatan(jembatan, jenis, { respons: { jawaban: {
        mc5: { tipe: "mc", pilihan: "A", mcOrderVersion: 0, status: "correct", scoreDelta: 0 },
        c7: { tipe: "comp", status: "correct", scoreDelta: 0 }, c8: { tipe: "comp", status: "wrong", scoreDelta: 0 } }, berkas: {} } });
      await s.muat(500);
      const d = salinJson(s.win._gabungJawabanSaya({ scoredQuestions: "mc5,c7_comp,c8_comp_used", scoreDeltas: { c7: 2 } })).scoreDeltas;
      if (JSON.stringify(d) !== JSON.stringify({ c7: 0, c8: 0 })) throw new Error(`${relative}: scoreDelta 0 ledger/cadangan: ${JSON.stringify(d)}, harap {"c7":0,"c8":0}`);
    }
    // Ledger basi vs marker RTDB segar (JEMBATAN v4, hasil terlambat sesudah
    // kiriman ulang CAD): lihat periksaGabungMarker.
    await periksaGabungMarker(jembatan, relative, jenis);
    // Belum ter-deploy (not-found) / tanpa jembatan: tanpa galat, field publik
    // dibuang (tidak ada cadangan publik), kegagalan di-cache, tanpa coba ulang.
    for (const [nama, opsi] of [["belum ter-deploy", { gagal: true }], ["tidak ada", { tanpaCallable: true }]]) {
      const s = sandboxJembatan(jembatan, jenis, opsi);
      const h1 = await s.muat(500), h2 = await s.muat(500);
      await s.jam.majukan(600000);
      if (h1 !== null || h2 !== null) throw new Error(`${relative}: callable ${nama}: hasil bukan null`);
      cekTanpaPublik(s.win._gabungJawabanSaya(rekaman()), `callable ${nama}`);
      if (s.panggilan.length !== (opsi.gagal ? 1 : 0)) throw new Error(`${relative}: callable ${nama}: dipanggil ${s.panggilan.length}x (not-found harus di-cache per muat halaman)`);
      if (opsi.gagal && !s.peringatan.some((w) => /getJawabanSaya gagal/.test(w))) throw new Error(`${relative}: kegagalan getJawabanSaya tidak dilaporkan di console.warn`);
    }
    // Gagal sementara (internal): dicoba lagi otomatis, hasilnya diterapkan.
    {
      const s = sandboxJembatan(jembatan, jenis, { galat: { code: "functions/internal", kali: 1 } });
      const cache = rekaman(); s.win._cache = cache;
      if ((await s.muat(500)) !== null) throw new Error(`${relative}: gagal sementara: hasil bukan null`);
      cekTanpaPublik(s.win._gabungJawabanSaya(cache), "gagal sementara");
      await s.jam.majukan(600000);
      if (s.panggilan.length !== 2) throw new Error(`${relative}: gagal sementara: getJawabanSaya dipanggil ${s.panggilan.length}x, harap 2x (coba ulang otomatis)`);
      if (s.win._ulang !== 1) throw new Error(`${relative}: gagal sementara: hasil coba ulang diterapkan ${s.win._ulang}x, harap 1x`);
      if (!modul && (cache.selections.mc1 !== "B" || cache.codes.c1 !== "print(42)")) throw new Error(`${relative}: gagal sementara: hasil coba ulang tidak digabung ke _cachedFirebaseData`);
    }
    // Gagal sementara terus-menerus: _loadScoredQuestions berikutnya memanggil
    // lagi, coba ulang otomatis berbatas (tidak berulang tanpa akhir).
    {
      const s = sandboxJembatan(jembatan, jenis, { galat: { code: "functions/unavailable", kali: Infinity } });
      await s.muat(500);
      await s.muat(500);
      if (s.panggilan.length < 2) throw new Error(`${relative}: gagal sementara: _muatJawabanSaya berikutnya tidak memanggil lagi (kegagalan sementara tidak boleh di-cache)`);
      // Berbatas = sesudah 10 menit (coba ulang terjadwal 3/10 detik) tidak ada panggilan baru selama 10 menit lagi.
      await s.jam.majukan(600000);
      const n = s.panggilan.length;
      await s.jam.majukan(600000);
      if (n > 5 || s.panggilan.length !== n) throw new Error(`${relative}: gagal sementara terus-menerus: coba ulang otomatis tidak berbatas (${s.panggilan.length} panggilan dalam 20 menit)`);
      if (s.win._sessionPinHash !== HASH_UJI) throw new Error(`${relative}: gagal sementara mengakhiri sesi PIN`);
    }
    // Penguncian PIN (resource-exhausted): sesi PIN tetap, pemberitahuan "coba
    // lagi dalam N detik", tidak memanggil lagi selama terkunci, lalu dicoba lagi.
    {
      const dom = domPemberitahuan();
      const s = sandboxJembatan(jembatan, jenis, { galat: { code: "functions/resource-exhausted", details: { remainingSeconds: 3 }, kali: 1 }, dom });
      const cache = rekaman(); s.win._cache = cache;
      await s.muat(500);
      if (s.win._sessionPinHash !== HASH_UJI) throw new Error(`${relative}: penguncian PIN mengakhiri sesi PIN (harus tetap)`);
      if (s.mintaPin.length) throw new Error(`${relative}: penguncian PIN diperlakukan sebagai sesi kedaluwarsa (PIN diminta lagi)`);
      const info = dom._el.jawabanSayaInfo;
      if (!info || !/coba lagi dalam 3 detik/.test(info.textContent) || info.attr.role !== "status") throw new Error(`${relative}: penguncian PIN tanpa pemberitahuan "coba lagi dalam 3 detik" (${info && info.textContent})`);
      if ((await s.muat(500)) !== null || s.panggilan.length !== 1) throw new Error(`${relative}: getJawabanSaya dipanggil lagi selama terkunci (${s.panggilan.length}x)`);
      await s.jam.majukan(600000);
      if (s.panggilan.length !== 2 || s.win._ulang !== 1) throw new Error(`${relative}: sesudah remainingSeconds tidak dicoba lagi/diterapkan (panggil ${s.panggilan.length}x, terapkan ${s.win._ulang}x)`);
      if (dom._el.jawabanSayaInfo) throw new Error(`${relative}: pemberitahuan penguncian PIN tidak ditutup sesudah berhasil`);
    }
    // Hash PIN sesi ditolak (unauthenticated): sesi dibuang, PIN diminta lagi,
    // tidak diulang dengan hash yang sama; PIN baru → dipanggil lagi.
    for (const pinAda of [true, false]) {
      const dom = domPemberitahuan();
      const s = sandboxJembatan(jembatan, jenis, { galat: { code: "functions/unauthenticated", kali: 1 }, pinAda, dom });
      await s.muat(500);
      await s.jam.majukan(0);
      if (s.win._sessionPinHash !== null) throw new Error(`${relative}: hash PIN sesi yang ditolak tidak dibuang`);
      if (modul) {
        if (pinAda && (JSON.stringify(s.mintaPin) !== JSON.stringify([["modal", MHS_UJI.nama]]) || !s.ctx._pinFlow || s.ctx._pinFlow.nim !== NIM_UJI || s.ctx._pinFlow.existingPin.pinHash !== "\u0001exists")) {
          throw new Error(`${relative}: hash ditolak: modal PIN tidak diminta dengan _pinFlow mahasiswa (${JSON.stringify(s.mintaPin)})`);
        }
        if (!pinAda && (s.mintaPin.length || !dom._el.jawabanSayaInfo || !/di-reset/.test(dom._el.jawabanSayaInfo.textContent))) throw new Error(`${relative}: PIN di-reset: harus memberi tahu (bukan meminta PIN)`);
      } else if (s.mintaPin.length !== 1 || s.mintaPin[0][0] !== "ulang") throw new Error(`${relative}: hash ditolak: _promptPinReentry tidak dipanggil (${JSON.stringify(s.mintaPin)})`);
      if ((await s.muat(500)) !== null || s.panggilan.length !== 1) throw new Error(`${relative}: getJawabanSaya diulang dengan hash yang ditolak`);
      s.win._sessionPinHash = HASH_UJI_2;
      if (!(await s.muat(500)) || s.panggilan.length !== 2 || s.panggilan[1].pinHash !== HASH_UJI_2) throw new Error(`${relative}: sesudah PIN baru getJawabanSaya tidak dipanggil lagi`);
      if (!pinAda || !modul) break;
    }
    // Tanpa sesi PIN (tab baru): tidak memanggil; sesudah verifikasi PIN: memanggil.
    {
      const s = sandboxJembatan(jembatan, jenis, { pinHash: null });
      if ((await s.muat(500)) !== null || s.panggilan.length) throw new Error(`${relative}: getJawabanSaya dipanggil tanpa sesi PIN`);
      cekTanpaPublik(s.win._gabungJawabanSaya(rekaman()), "tanpa sesi PIN");
      s.win._sessionPinHash = HASH_UJI;
      if (!(await s.muat(500)) || s.panggilan.length !== 1) throw new Error(`${relative}: getJawabanSaya tidak dipanggil sesudah verifikasi PIN`);
    }
    // Dosen, tamu, dan tanpa identitas: tidak memanggil.
    for (const me of [{ nama: "Dedik Romahadi", nim: "DOSEN", role: "dosen" }, { nama: "Tamu", role: "guest" }, null]) {
      const s = sandboxJembatan(jembatan, jenis, { me });
      await s.jam.majukan(0);   // pemanggilan awal halaman (setTimeout 0)
      if ((await s.muat(500)) !== null || s.panggilan.length) throw new Error(`${relative}: getJawabanSaya dipanggil untuk identitas ${JSON.stringify(me)}`);
    }
    // Identitas berganti: hasil milik NIM lain tidak pernah digabung.
    {
      const s = sandboxJembatan(jembatan, jenis);
      await s.muat(500);
      s.ctx.identitas = { nama: "LAIN", nim: "41300000999", role: "student" };
      cekTanpaPublik(s.win._gabungJawabanSaya(rekaman()), "jawaban NIM lain");
    }
    // Akun simulasi: respons kosong → tidak ada jawaban yang dipulihkan; marker
    // dan scoreDeltas record tetap.
    {
      const s = sandboxJembatan(jembatan, jenis, { respons: { jawaban: {}, berkas: {}, simulasi: true } });
      await s.muat(500);
      cekTanpaPublik(s.win._gabungJawabanSaya(rekaman()), "akun simulasi");
    }
    // Callable lambat: batas tunggu habis → null; hasil terlambat tetap diterapkan
    // (modul: _loadScoredQuestions diulang; ujian: cache digabung lalu reapply).
    // Tanpa argumen, batas tunggu bawaan (≤ 2,5 dtk) lebih pendek dari
    // callable 8 detik.
    for (const [batas, tundaMs] of [[20, 120], [undefined, 8000]]) {
      const s = sandboxJembatan(jembatan, jenis, { tundaMs });
      const cache = rekaman(); cache.selections = {}; cache.codes = {};
      s.win._cache = cache;
      await periksaBatasTunggu(s, { batas, tundaMs }, relative);
      if (!modul && (cache.selections.mc1 !== "B" || cache.codes.c1 !== "print(42)")) throw new Error(`${relative}: hasil terlambat tidak digabung ke _cachedFirebaseData`);
      if (modul && Object.keys(cache.selections).length) throw new Error(`${relative}: modul tidak memakai cache ujian`);
    }
    // Ujian bertugas berkas: angka dari hasil yang terlambat ikut digabung ke
    // cache yang dipakai pemulihan ulang (_reapply…StateFromCache).
    if (!modul) {
      const s = sandboxJembatan(jembatan, jenis, { cad: true, tundaMs: 120, respons: { jawaban: { c1: { tipe: "comp", kode: "📎 a.FCStd", angka: 3200.5, status: "correct", scoreDelta: 2 } }, berkas: {} } });
      const cache = rekaman(); s.win._cache = cache;
      await periksaBatasTunggu(s, { batas: 20, tundaMs: 120 }, `${relative}: angka CAD terlambat`);
      if (JSON.stringify(cache.angka) !== JSON.stringify({ c1: 3200.5 }) || JSON.stringify(cache.angkaStatus) !== JSON.stringify({ c1: "correct" })) {
        throw new Error(`${relative}: angka dari hasil getJawabanSaya yang terlambat tidak digabung ke _cachedFirebaseData (${JSON.stringify({ angka: cache.angka, angkaStatus: cache.angkaStatus })})`);
      }
    }
  }

  // ── Sandbox (modul): pemulihan PG terpadu JEMBATAN + HURUF-ASAL + GABUNG + PULIH ──
  if (modul) {
    const hurufAsal = blok("HURUF-ASAL");
    const pulih = ambilBlok(page, "    // PILIHAN-PG-PULIH BEGIN v3", "    // PILIHAN-PG-PULIH END v3", relative);
    const skenario = async (nama, { acak, respons, gagal = false, tanpaCallable = false, data, harap }) => {
      const grup = {};
      for (let q = 1; q <= 3; q += 1) {
        grup[`mc${q}`] = ["A", "B", "C", "D"].map((h) => {
          const kelas = new Set();
          const onclick = acak ? `selectMC('mc${q}',this)` : `selectMC('mc${q}',this,'${h}')`;
          return { asal: h, kelas, dataset: {}, classList: { add: (...k) => k.forEach((x) => kelas.add(x)), remove: (...k) => k.forEach((x) => kelas.delete(x)), contains: (k) => kelas.has(k) }, getAttribute: (n) => (n === "onclick" ? onclick : null) };
        });
      }
      const rg = (q) => ({ id: `rg-${q}`, querySelectorAll: () => grup[q].slice() });
      const dom = {
        getElementById: (id) => (grup[id.replace(/^rg-/, "")] ? rg(id.replace(/^rg-/, "")) : null),
        querySelectorAll: (sel) => (sel === '.radio-group[id^="rg-mc"]' ? Object.keys(grup).map(rg) : []),
      };
      const s = sandboxJembatan(jembatan, jenis, { respons, gagal, tanpaCallable, dom });
      s.win.shuffleMCOptions = () => {
        if (!acak) return false;
        if (Object.values(grup).flat().some((o) => o.dataset.displayLetter)) return true;
        for (const opsi of Object.values(grup)) { opsi.reverse(); opsi.forEach((o, i) => { o.dataset.displayLetter = String.fromCharCode(65 + i); }); }
        return true;
      };
      vm.runInContext(hurufAsal, s.ctx);
      await s.muat(500);
      s.ctx.data = data;
      s.ctx.console.warn = (...a) => { throw new Error(`blok melempar: ${a.map(String).join(" ")}`); };
      vm.runInContext(`(function (data) {\n${gabung}\n${pulih}\n})(data);`, s.ctx);
      const hasil = {};
      for (const [q, opsi] of Object.entries(grup)) hasil[q] = opsi.map((o) => `${o.asal}:${[...o.kelas].sort().join("+")}`).join(" ");
      for (const [q, h] of Object.entries(harap)) if (hasil[q] !== h) throw new Error(`${relative}: pemulihan PG terpadu (${nama}) ${q} = "${hasil[q]}", harap "${h}"`);
    };
    const ledgerAcak = { jawaban: { mc1: { tipe: "mc", pilihan: "A", mcOrderVersion: 1, status: "correct", scoreDelta: 1 }, mc2: { tipe: "mc", pilihan: "B", mcOrderVersion: 0, status: "wrong", scoreDelta: 0 } }, berkas: {} };
    // Callable ada: record publik tanpa selections, atau dengan selections
    // tanaman orang lain (diabaikan; ledger yang menentukan).
    for (const selections of [undefined, { mc1: "C", mc2: "D", mc3: "A" }]) {
      await skenario(`acak, callable ada${selections ? ", selections publik tanaman" : ""}`, {
        acak: true, respons: ledgerAcak,
        data: { timestamp: "2026-08-06T00:00:00Z", scoredQuestions: "mc1,mc2_mc_used,mc3", ...(selections ? { selections } : {}) },
        harap: { mc1: "D:correct-ans+selected C: B: A:", mc2: "D: C: B:selected+wrong-ans A:", mc3: "D: C: B: A:" },
      });
    }
    await skenario("kanonik, callable ada", {
      acak: false, respons: { jawaban: { mc1: { tipe: "mc", pilihan: "c", mcOrderVersion: 0, status: "correct", scoreDelta: 1 } }, berkas: {} },
      data: { scoredQuestions: "mc1,mc2_mc_used" },
      harap: { mc1: "A: B: C:correct-ans+selected D:", mc2: "A: B: C: D:" },
    });
    // Callable gagal/belum ter-deploy: selections publik (sisa lama atau
    // tanaman) TIDAK dipakai — tidak ada yang ditandai, ekspor memakai teks netral.
    for (const [nama, opsi] of [["gagal", { gagal: true }], ["belum ter-deploy", { tanpaCallable: true }]]) {
      for (const acak of [true, false]) {
        await skenario(`${acak ? "acak" : "kanonik"}, callable ${nama}, selections publik`, {
          acak, ...opsi,
          data: { timestamp: "2026-09-20T01:00:00Z", scoredQuestions: "mc1,mc2_mc_used", selections: { mc1: "A", mc2: "B" }, mcOrderVersion: { mc1: 1, mc2: 1 } },
          harap: acak ? { mc1: "D: C: B: A:", mc2: "D: C: B: A:" } : { mc1: "A: B: C: D:", mc2: "A: B: C: D:" },
        });
      }
    }
  }
  return page.includes("window._ringkasTugasCad = function");
}
for (const [isi, relative] of blokPollUnik) await simulasiPilihanPoll(isi, relative);
if (blokPollUnik.size !== 1) throw new Error(`PILIHAN-POLL-FORUM blocks differ across module pages (${blokPollUnik.size} variants); rerun node scripts/simpan-pilihan-poll.mjs`);
let jawabanPrivat = 0, angkaCad = 0;
{
  // Pewaktu sandbox memakai jam semu (jamSemu), jadi banyaknya halaman yang
  // diperiksa sekaligus tidak memengaruhi hasil.
  const antrean = halamanEkspor.slice();
  const pekerja = async () => {
    for (let relative = antrean.shift(); relative !== undefined; relative = antrean.shift()) {
      const page = fs.readFileSync(path.join(root, relative), "utf8");
      const jenis = /[\\/]Exam[\\/]UTS\.html$/.test(relative) ? "UTS" : /[\\/]Exam[\\/]UAS\.html$/.test(relative) ? "UAS" : "Modul";
      if (await periksaJawabanPrivat(page, relative, jenis)) angkaCad += 1;
      jawabanPrivat += 1;
    }
  };
  await Promise.all(Array.from({ length: 8 }, pekerja));
}
if (jawabanPrivat !== 96) throw new Error(`Expected 96 modul/exam pages restoring answers through getJawabanSaya, found ${jawabanPrivat}`);
if (angkaCad !== 16) throw new Error(`Expected 16 Pemodelan CAD pages restoring graded FreeCAD readings (JAWABAN-PRIVAT:ANGKA-CAD), found ${angkaCad}`);
if (tungguSandbox.size !== 1) throw new Error(`Expected one JAWABAN-PRIVAT:TUNGGU block shared by the 96 pages, found ${tungguSandbox.size} variants`);
await ujiMutasiTunggu();

/**
 * Uji mutasi periksaTungguPemulihan: tiap salinan blok TUNGGU yang dirusak harus
 * ditolak (halaman aslinya lolos di perulangan di atas). TUNGGU_MUTASI=1 mencetak
 * alasan penolakan tiap kasus.
 */
async function ujiMutasiTunggu() {
  const relative = "Pemodelan-Computer-Aided-Design/Modul/Modul-2.html";
  const modul = fs.readFileSync(path.join(root, relative), "utf8");
  const BACA = "  const _bacaRekaman = (sisa) => get(ref(db, DB_PATH + '/' + key)).then((snap) => {\n";
  const kasus = [
    ["penanda v1", [["// JAWABAN-PRIVAT:TUNGGU BEGIN v2", "// JAWABAN-PRIVAT:TUNGGU BEGIN v1"], ["// JAWABAN-PRIVAT:TUNGGU END v2", "// JAWABAN-PRIVAT:TUNGGU END v1"]]],
    ["record dibaca bersamaan dengan penantian", [[BACA, "  const _bacaAwal = get(ref(db, DB_PATH + '/' + key));\n  const _bacaRekaman = (sisa) => (sisa === 4 ? _bacaAwal : get(ref(db, DB_PATH + '/' + key))).then((snap) => {\n"]]],
    ["getJawabanSaya tidak ditunggu", [["(typeof window._muatJawabanSaya === 'function' ? window._muatJawabanSaya() : null)).catch", "(typeof window._muatJawabanSaya === 'function' ? (window._muatJawabanSaya(), null) : null)).catch"]]],
    ["penantian yang menolak menghentikan pemulihan", [[".catch(() => null).then(() => _bacaRekaman(4))", ".then(() => _bacaRekaman(4))"]]],
    ["tanpa pemeriksaan umur", [["    if (!_snapLebihTua(snap)) return snap;\n", "    return snap;\n"]]],
    ["marker salah ikut menjadi penanda umur", [["/^(?:tf|mc|ce|ch|c)\\d{1,2}(?:_comp)?$/.test(m)", "/^(?:tf|mc|ce|ch|c)\\d{1,2}/.test(m)"]]],
    ["marker benar-salah tidak dikenali", [["/^(?:tf|mc|ce|ch|c)\\d{1,2}(?:_comp)?$/.test(m)", "/^(?:mc|ce|ch|c)\\d{1,2}(?:_comp)?$/.test(m)"]]],
    ["marker dua digit tidak dikenali", [["/^(?:tf|mc|ce|ch|c)\\d{1,2}(?:_comp)?$/.test(m)", "/^(?:tf|mc|ce|ch|c)\\d(?:_comp)?$/.test(m)"]]],
    ["baca ulang tanpa batas", [["    if (sisa > 0) return", "    if (sisa > -60) return"]]],
    ["baca ulang tanpa jeda", [["setTimeout(r, 750)", "setTimeout(r, 0)"]]],
    ["snapshot tua diterapkan sesudah batas", [["    console.warn('[jawaban-saya] record RTDB masih lebih tua daripada penilaian yang sudah diterima halaman; pemulihan ini dilewati, keadaan halaman dipertahankan.');\n    return null;\n", "    return snap;\n"]]],
    ["dilewati tanpa _markLoaded", [["    if (!snap) { if (typeof _markLoaded === 'function') _markLoaded(); else if (typeof window._markLoaded === 'function') window._markLoaded(); return; }\n", "    if (!snap) return;\n"]]],
    ["tanpa penjaga identitas", [["    if (window._nimPemulihan !== _nimPulih) return false;\n", ""]]],
    ["identitas bercampur tidak dimatikan", [["  else if (window._nimPemulihan !== _nimPulih) window._nimPemulihan = '*';\n", ""]]],
    ["record yang hilang dianggap segar", [["    const v = (snap && snap.exists()) ? snap.val() : null;\n", "    const v = (snap && snap.exists()) ? snap.val() : null;\n    if (!v) return false;\n"]]],
  ];
  for (const [nama, ganti] of kasus) {
    let salinan = modul;
    for (const [asli, rusak] of ganti) {
      if (!salinan.includes(asli)) throw new Error(`${relative}: JAWABAN-PRIVAT:TUNGGU mutation test anchor not found (${nama})`);
      salinan = salinan.replace(asli, () => rusak);
    }
    let alasan = null;
    try { await periksaTungguPemulihan(salinan, relative + " [mutasi]", { tanpaCache: true }); } catch (e) { alasan = e.message; }
    if (!alasan) throw new Error(`${relative}: JAWABAN-PRIVAT:TUNGGU check accepted a mutated page (${nama})`);
    if (process.env.TUNGGU_MUTASI) console.log(`mutasi TUNGGU "${nama}" ditolak: ${alasan}`);
  }
}

// Notasi rumus di halaman modul dan ujian (3 Oktober 2026, laporan dosen TTL Modul 3 Gambar 2: "V_k = V · R_k / R_seri"
// tampil dengan garis bawah mentah). <text> SVG dan literal kanvas/readout harus memakai subskrip sungguhan
// (pustaka.rumus_svg dan sisken-ilustrasi rumusSvg; helper _ttlRumus di animasi/dasar.js atau blok NOTASI-KANVAS
// dari scripts/notasi-halaman.mjs), dan segmen KaTeX tidak boleh terpecah. Keenam course, 14 modul + UTS/UAS.
// Rinciannya di scripts/periksa-notasi.mjs (juga dapat dijalankan sendiri: node scripts/periksa-notasi.mjs --rinci).
{
  const notasi = await import(new URL("./periksa-notasi.mjs", import.meta.url));
  let halamanNotasi = 0;
  for (const course of notasi.KURSUS_NOTASI) {
    if (!courseRoots.includes(course)) throw new Error(`periksa-notasi: course ${course} is not in courseRoots`);
    for (const relative of notasi.halamanNotasi(root, course)) {
      const pelanggaran = notasi.periksaNotasi(fs.readFileSync(path.join(root, relative), "utf8"));
      if (pelanggaran.length) {
        const p = pelanggaran[0];
        throw new Error(`${relative}:${p.baris}: ${p.jenis} ("${p.teks}"${pelanggaran.length > 1 ? ` dan ${pelanggaran.length - 1} lagi` : ""}); tulis subskrip lewat <sub>/<sup> di sumber generator (pustaka.rumus_svg, _ttlRumus, sisken-rumus.rapikanNotasiHtml) atau scripts/notasi-halaman-data.json untuk halaman tulisan tangan, tandai kode dengan Kode()/"// notasi: kode" — node scripts/periksa-notasi.mjs --rinci`);
      }
      halamanNotasi += 1;
    }
  }
  if (notasi.KURSUS_NOTASI.length !== courseRoots.length) throw new Error(`periksa-notasi: KURSUS_NOTASI (${notasi.KURSUS_NOTASI.length}) must cover all ${courseRoots.length} courses`);
  if (halamanNotasi !== 16 * notasi.KURSUS_NOTASI.length) throw new Error(`periksa-notasi: expected ${16 * notasi.KURSUS_NOTASI.length} module/exam pages, got ${halamanNotasi}`);
  const acuan = path.join("Teknik-Tenaga-Listrik", "Modul", "Modul-3.html");
  const acuanKanvas = path.join("Getaran-Mekanik", "Modul", "Modul-3.html");
  notasi.ujiMutasiNotasi(fs.readFileSync(path.join(root, acuan), "utf8"), acuan, fs.readFileSync(path.join(root, acuanKanvas), "utf8"), acuanKanvas);

  // Dokumen Export Tugas membaca soal/pilihan lewat _teksNotasi (blok NOTASI-EKSPOR, scripts/notasi-ekspor.mjs),
  // bukan textContent yang menempelkan subskrip ke huruf dasarnya (Z<sub>baru</sub> → "Zbaru").
  const ekspor = await import(new URL("./notasi-ekspor.mjs", import.meta.url));
  const halamanEkspor = ekspor.halamanModul();
  if (halamanEkspor.length !== 14 * notasi.KURSUS_NOTASI.length) throw new Error(`notasi-ekspor: expected ${14 * notasi.KURSUS_NOTASI.length} module pages, got ${halamanEkspor.length}`);
  for (const relative of halamanEkspor) {
    const salah = ekspor.periksaHalaman(fs.readFileSync(path.join(root, relative), "utf8"), relative);
    if (salah.length) throw new Error(`${salah[0]}${salah.length > 1 ? ` (dan ${salah.length - 1} lagi)` : ""} — node scripts/notasi-ekspor.mjs`);
  }
  ekspor.ujiTeksNotasi();
}

// Pasangan notasi-halaman-data.json terpasang di halaman tulisan tangan (sama dengan node scripts/notasi-halaman.mjs
// --periksa). Label yang dikeluarkan dari KaTeX (fase D, 4 Oktober 2026: UTS/UAS TTL "A · TF", "10 Soal · @2", judul bar
// Setup TTL Modul 1 "Terminal — <code>ttl</code>") tidak ditolak periksa-katex maupun periksa-notasi bila dikembalikan ke
// KaTeX; sampai tinjauan putaran 2 penjaganya hanya langkah manual --periksa. Jangkar yang hilang/ganda, pasangan yang belum
// terpasang, pembungkus opsi-teks, dan blok NOTASI-KANVAS ditagih di sini.
{
  const nh = await import(new URL("./notasi-halaman.mjs", import.meta.url));
  const r = nh.rencanaNotasi({ akar: root });
  if (r.salah.length) throw new Error(`notasi-halaman: ${r.salah[0]}${r.salah.length > 1 ? ` (dan ${r.salah.length - 1} lagi)` : ""} — halaman berubah di sekitar jangkar notasi-halaman-data.json; tinjau lalu perbaiki lewat generator/data, node scripts/notasi-halaman.mjs --periksa`);
  if (r.berubah.length) throw new Error(`notasi-halaman: ${r.berubah.length} halaman belum memuat pasangan/struktur notasi-halaman-data.json (${r.berubah[0][0]}${r.berubah.length > 1 ? ", …" : ""}) — jalankan node scripts/notasi-halaman.mjs di urutan injector (Pedoman §17.1), jangan menyunting halaman`);
  if (r.jumlah < 69) throw new Error(`notasi-halaman: expected at least 69 pages, got ${r.jumlah}`);
  // Uji mutasi: tiga label tulisan tangan TTL yang dikembalikan ke KaTeX (temuan tinjauan putaran 2) harus ditolak.
  const mutasiLabel = [
    ["Teknik-Tenaga-Listrik/Exam/UTS.html", "🅐 Bagian A · TF", "<span class=\"opsi-teks\">🅐 Bagian \\(A \\cdot TF\\)</span>"],
    ["Teknik-Tenaga-Listrik/Exam/UAS.html", "10 Soal · @2 Poin", "\\(10\\) Soal \\(\\cdot @2\\) Poin"],
    ["Teknik-Tenaga-Listrik/Modul/Modul-1.html", "Terminal — <code>ttl</code> environment", "Terminal \\(\\text{---}\\;ttl\\) environment"],
  ];
  for (const [relative, label, lama] of mutasiLabel) {
    const asli = fs.readFileSync(path.join(root, relative), "utf8");
    if (asli.split(label).length !== 2) throw new Error(`${relative}: notasi-halaman mutation test needs "${label}" exactly once`);
    const salinan = asli.replace(label, () => lama);
    const m = nh.rencanaNotasi({ akar: root, hanya: [relative], baca: () => salinan });
    if (m.jumlah !== 1 || (!m.berubah.length && !m.salah.length)) throw new Error(`${relative}: notasi-halaman accepted a handwritten label returned to KaTeX (${lama})`);
  }
}

// Rumus KaTeX tampil benar (3 Oktober 2026, lanjutan laporan notasi): % polos, Laplace L{…} tanpa \{ \},
// akar terpotong, kata miring tanpa \text, kurawal tak seimbang, TeX mentah di teks tampil, fungsi sebagai
// pangkat/subskrip tanpa kurawal, kode di rumus (\_, nama()), en dash/½ di mode matematika, koma desimal tanpa {,}
// (Sisken/TTL/CAD), dan akronim miring (TTL/CAD: tiga huruf kapital dan AKRONIM_DIJAGA_KURSUS course itu; nama titik/ruas
// geometri \overline{PQ}, \angle ABC, |PQ|, d(A, CF) sah). Keenam course (96 halaman). Aturannya statis
// (repo tanpa node_modules); render KaTeX penuh (galat = .katex-error) dijalankan CI security-validation.yml dengan
// katex@VERSI_KATEX di luar repo — langkah itu dipatok baris demi baris beserta uji mutasinya (dikomentari, if:,
// continue-on-error, || true, perintah tambahan ditolak), begitu pula versi <script> KaTeX halaman.
// Lokal: node scripts/periksa-katex.mjs --katex <folder katex>.
{
  const katex = await import(new URL("./periksa-katex.mjs", import.meta.url));
  const alurCi = fs.readFileSync(path.join(root, ".github", "workflows", "security-validation.yml"), "utf8");
  const masalahCi = katex.periksaLangkahCiKatex(alurCi);
  if (masalahCi.length) throw new Error(`security-validation.yml: ${masalahCi.join("; ")}`);
  katex.ujiLangkahCiKatex(alurCi);
  const tanpaKatex = courseRoots.filter((course) => !katex.KURSUS_KATEX.includes(course));
  if (tanpaKatex.length) throw new Error(`periksa-katex: KURSUS_KATEX tidak memuat ${tanpaKatex.join(", ")} (keenam course dijaga sejak fase D, 4 Oktober 2026)`);
  // Opsi aturan 10–11 per course dipatok di sini, terpisah dari periksa-katex.mjs: mengurangi KURSUS_KOMA_DESIMAL,
  // KURSUS_AKRONIM, atau AKRONIM_DIJAGA_KURSUS di sana mematikan aturannya tanpa satu halaman pun gagal (keputusan dosen
  // (1): pemisah desimal per course; fase D, 4 Oktober 2026: akronim TTL/CAD ditulis \mathrm{…}). Akronim pendek per
  // course: CF, VR, dan PQ di CAD adalah nama ruas (d(A, CF), \overline{PQ}), bukan akronim TTL (tinjauan putaran 2).
  const KOMA_DIPATOK = ["Sistem-Kendali-Cerdas", "Teknik-Tenaga-Listrik", "Pemodelan-Computer-Aided-Design"];
  const AKRONIM_DIPATOK = ["Teknik-Tenaga-Listrik", "Pemodelan-Computer-Aided-Design"];
  const AKRONIM_PENDEK_DIPATOK = {
    "Teknik-Tenaga-Listrik": ["LF", "CF", "LsF", "VR", "PV", "PQ", "kV"],
    "Pemodelan-Computer-Aided-Design": ["SF", "CO_2"],
  };
  const SEMUA_PENDEK_DIPATOK = Object.values(AKRONIM_PENDEK_DIPATOK).flat();
  for (const course of courseRoots) {
    const opsi = katex.opsiKursus(course);
    if (opsi.komaDesimal !== KOMA_DIPATOK.includes(course)) throw new Error(`periksa-katex: opsiKursus("${course}").komaDesimal harus ${KOMA_DIPATOK.includes(course)} (aturan 10; KURSUS_KOMA_DESIMAL dipatok: ${KOMA_DIPATOK.join(", ")})`);
    if (opsi.akronim !== AKRONIM_DIPATOK.includes(course)) throw new Error(`periksa-katex: opsiKursus("${course}").akronim harus ${AKRONIM_DIPATOK.includes(course)} (aturan 11; KURSUS_AKRONIM dipatok: ${AKRONIM_DIPATOK.join(", ")})`);
    const pendekHilang = (AKRONIM_PENDEK_DIPATOK[course] ?? []).filter((a) => !(opsi.akronimPendek ?? []).includes(a));
    if (pendekHilang.length) throw new Error(`periksa-katex: opsiKursus("${course}").akronimPendek (AKRONIM_DIJAGA_KURSUS) tidak memuat ${pendekHilang.join(", ")} (akronim yang ditegakkan fase D di course itu)`);
  }
  const pendekHilang = SEMUA_PENDEK_DIPATOK.filter((a) => !katex.AKRONIM_DIJAGA.includes(a));
  if (pendekHilang.length) throw new Error(`periksa-katex: AKRONIM_DIJAGA tidak memuat ${pendekHilang.join(", ")} (gabungan akronim yang ditegakkan fase D, bawaan opsi eksplisit)`);
  const contohKursus = new Map();
  let halamanKatex = 0;
  for (const course of katex.KURSUS_KATEX) {
    if (!courseRoots.includes(course)) throw new Error(`periksa-katex: course ${course} is not in courseRoots`);
    for (const relative of katex.halamanKatex(root, course)) {
      const html = fs.readFileSync(path.join(root, relative), "utf8");
      if (!contohKursus.has(course)) contohKursus.set(course, [relative, html]);
      const versiLain = [...html.matchAll(/KaTeX\/(\d+\.\d+\.\d+)\//g)].map((m) => m[1]).filter((v) => v !== katex.VERSI_KATEX);
      if (versiLain.length) throw new Error(`${relative}: memuat KaTeX ${versiLain[0]}, padahal pemeriksa dan CI merender dengan ${katex.VERSI_KATEX} (VERSI_KATEX di scripts/periksa-katex.mjs)`);
      const pelanggaran = katex.periksaKatex(html, null, katex.opsiKursus(course));
      if (pelanggaran.length) {
        const p = pelanggaran[0];
        throw new Error(`${relative}:${p.baris}: ${p.jenis} ("${p.teks}"${pelanggaran.length > 1 ? ` dan ${pelanggaran.length - 1} lagi` : ""}); perbaiki lewat scripts/notasi-halaman-data.json (halaman tulisan tangan) atau generatornya — node scripts/periksa-katex.mjs --rinci`);
      }
      halamanKatex += 1;
    }
  }
  if (halamanKatex !== 16 * katex.KURSUS_KATEX.length) throw new Error(`periksa-katex: expected ${16 * katex.KURSUS_KATEX.length} module/exam pages, got ${halamanKatex}`);
  // Mutasi dengan opsiKursus(course) sungguhan pada satu halaman tiap course (bukan opsi eksplisit seperti
  // ujiMutasiKatex): koma desimal ditolak tepat di course KOMA_DIPATOK, akronim miring tepat di course AKRONIM_DIPATOK
  // (akronim pendek: daftar course itu; di course tanpa aturan 11 seluruh daftar diterima), dan nama titik/ruas geometri
  // diterima di semua course (CAD Modul 3 menulis d(A, BC); tinjauan putaran 2: d(A, CF), \angle ABC ditolak).
  for (const [course, [relative, html]] of contohKursus) {
    const akhir = html.lastIndexOf("</body>");
    if (akhir < 0) throw new Error(`${relative}: KaTeX course-option mutation test needs </body>`);
    const ditolak = (potongan) => katex.periksaKatex(html.slice(0, akhir) + potongan + "\n" + html.slice(akhir), null, katex.opsiKursus(course)).length > 0;
    if (ditolak("<p>\\(x = 0,849\\)</p>") !== KOMA_DIPATOK.includes(course)) throw new Error(`${relative}: periksa-katex dengan opsiKursus("${course}") ${KOMA_DIPATOK.includes(course) ? "menerima" : "menolak"} koma desimal 0,849 tanpa {,}`);
    const dijaga = AKRONIM_DIPATOK.includes(course);
    for (const a of ["SIL", "MVA_{base}", ...(dijaga ? AKRONIM_PENDEK_DIPATOK[course] : SEMUA_PENDEK_DIPATOK)]) {
      if (ditolak(`<p>\\(${a} = 2{,}5\\)</p>`) !== dijaga) throw new Error(`${relative}: periksa-katex dengan opsiKursus("${course}") ${dijaga ? "menerima" : "menolak"} akronim miring ${a}`);
    }
    const geometri = "<p>\\(d(A, BC)\\), \\(d(A, CF)\\), \\(d(P, VR)\\), \\(|PQ|\\), \\(\\overline{PQ}\\), \\(\\overline{CF}\\), \\(\\angle ABC\\), \\(\\triangle ABC\\)</p>";
    if (ditolak(geometri)) throw new Error(`${relative}: periksa-katex dengan opsiKursus("${course}") menolak nama titik/ruas geometri (d(A, CF), \\overline{PQ}, \\angle ABC, …) sebagai akronim`);
  }
  const acuan = path.join("Getaran-Mekanik", "Modul", "Modul-4.html");
  katex.ujiMutasiKatex(fs.readFileSync(path.join(root, acuan), "utf8"), acuan);
}

// Tampilan ponsel (4 Oktober 2026, tinjauan dosen "perbaiki semua"): pemindaian Chrome 96 halaman di 375 px menemukan
// nomor persamaan TTL/CAD yang menimpa rumus (.formula-main), kartu soal tanpa min-width:0, bar judul Setup yang
// memenggal nama berkas, label sel kode yang bertumpuk dan terpotong, tab navigasi Modul 1 yang keluar layar, tautan/kode/
// label panjang yang terpotong kartu, dan kisi inline selebar >= 260 px. Satu blok <style id="rapikan-ponsel"> + <script
// id="rapikan-ponsel-js"> dipasang scripts/rapikan-ponsel.mjs di <head> keenam course (14 modul + UTS + UAS); seluruh aturannya di
// dalam @media (max-width:640px) atau lebih sempit, kecuali paritas `.comp-q` dan dua blok label sel kode yang dipatok persis
// (<= 900 px: SEMUA header sel kode memakai baris label sendiri dan kartu soal/opsi PG memecah token tak terpatahkan;
// >= 901 px: lebar label dibatasi agar tidak menimpa titik hias/bahasa/Copy). Putaran 2 (sapuan 641-1280 px): header sel kode
// bertumpuk di 641-1100 px, jadi dua blok itu ada; desktop (>= 901 px) tidak berubah selain label yang memang bertabrakan.
// Putaran 4 (peninjauan kembali): kotak catatan/judul bagian patah kata, kepala kartu PG/BS membungkus, papan Top Akses satu
// kolom, ruang 4 px untuk julur KaTeX di wadah gulir. Skrip kecilnya menaruh tab navigasi aktif di tengah strip, hanya di
// <= 640 px. Pedoman §2 butir (22).
{
  const rp = await import(new URL("./rapikan-ponsel.mjs", import.meta.url));
  if ([...rp.KURSUS].sort().join() !== [...courseRoots].sort().join()) throw new Error("rapikan-ponsel: KURSUS harus sama dengan courseRoots (keenam course)");
  const halamanPonsel = rp.daftarHalaman();
  if (halamanPonsel.length !== 16 * courseRoots.length) throw new Error(`rapikan-ponsel: expected ${16 * courseRoots.length} module/exam pages, got ${halamanPonsel.length}`);
  // Aturan wajib dipatok di sini, terpisah dari skrip: menghapusnya dari CSS skrip (lalu menjalankan ulang skrip) mematikan
  // perbaikannya tanpa satu halaman pun gagal. Dua daftar: WAJIB_UTAMA (diberi nama) dan WAJIB_LAIN (selebihnya, bernama selektornya);
  // gabungan keduanya meliputi SETIAP aturan di blok selain pembuka @media (putaran 3: dulu hanya separuh yang dipatok, jadi aturan
  // opsi PG, .fq-body, atau baris modal Atur Jadwal bisa dihapus tanpa ditolak).
  const WAJIB_UTAMA = [
    ["nomor persamaan turun ke baris sendiri", ".formula-main>.formula-number{position:static;display:block;text-align:right;transform:none;margin-top:2px}"],
    ["isi .formula-main tanpa ruang nomor", ".formula-main{padding-right:0;overflow-x:auto}"],
    ["rumus tak terpatahkan digulir di kotaknya", "#page-modul .formula-block{overflow-x:auto;padding-left:14px;padding-right:14px}"],
    ["kotak rumus kartu digulir", "#page-modul .card .formula{max-width:100%;overflow-x:auto;overflow-y:hidden}"],
    ["petunjuk gulir: bilah tipis tetap tampak", ".formula-main::-webkit-scrollbar,#page-modul .formula-block::-webkit-scrollbar,#page-modul .card .formula::-webkit-scrollbar{height:5px}"],
    ["kartu soal boleh menyempit dan patah kata", ".mc-q,.tf-q,.comp-q{min-width:0;overflow-wrap:anywhere;overflow-x:auto;padding-block:.45em;margin-block:-.45em;padding-right:4px;margin-right:-4px}"],
    ["opsi PG boleh menyempit", ".radio-option>span,.p-opt>span{min-width:0;overflow-x:auto;padding-block:.4em;margin-block:-.4em;padding-right:4px;margin-right:-4px}"],
    ["kartu soal PG/BS dan opsi PG memecah token tak terpatahkan di semua lebar (di luar media)", ".mc-q,.tf-q,.p-opt,.radio-option{min-width:0;overflow-wrap:anywhere}"],
    ["kotak umpan balik: teks dipatah, rumus digulir", ".p-fb,.feedback{overflow-wrap:anywhere;overflow-x:auto}"],
    ["kepala kartu PG/BS membungkus", ".mc-header,.tf-header{flex-wrap:wrap;row-gap:8px}"],
    ["poin kartu PG/BS di baris pertama", ".mc-pts,.tf-pts{order:1;margin-left:auto}"],
    ["teks soal PG/BS selebar kartu", ".mc-q,.tf-q{order:2;flex:1 1 100%}"],
    ["paritas .comp-q (di luar media)", ".comp-q{min-width:0;overflow-wrap:break-word}"],
    ["label sel kode membungkus", ".code-header{flex-wrap:wrap;row-gap:6px}"],
    ["label sel kode turun ke baris sendiri", ".code-header .code-label{position:static;transform:none;order:9;flex:1 1 100%;white-space:normal;overflow-wrap:anywhere}"],
    ["label sel kode laptop tidak menimpa kluster kiri/kanan", ".code-header .code-label{width:max-content;max-width:calc(100% - 284px);white-space:normal;text-align:center;overflow-wrap:anywhere}"],
    ["kepala kartu komputasi membungkus", ".comp-header{flex-wrap:wrap;row-gap:8px}"],
    ["poin kartu komputasi di baris pertama", ".comp-pts{order:1;margin-left:auto}"],
    ["teks soal komputasi selebar kartu", ".comp-q{order:2;flex:1 1 100%}"],
    ["kode inline patah kata", ":not(pre)>code{overflow-wrap:anywhere}"],
    ["kartu pustaka patah kata", ".reference-card{overflow-wrap:anywhere}"],
    ["paragraf dan butir kartu patah kata", ".card :is(p,li){overflow-wrap:anywhere}"],
    ["kotak catatan patah kata", ".info-box,.tip-box,.warn-box,.warning-box,.analogy-box{overflow-wrap:anywhere}"],
    ["judul bagian, deskripsi bagian, dan petunjuk soal patah kata", "h2,h3,.section-desc,.comp-hint{overflow-wrap:anywhere}"],
    ["papan Top Skor/Top Akses satu kolom", "#leaderboardPanel>div:first-child{grid-template-columns:minmax(0,1fr)!important}"],
    ["legenda notasi: chip simbol boleh pindah baris", ".anim-var{flex-wrap:wrap;row-gap:6px}"],
    ["legenda notasi: deskripsi tak terjepit di bawah 9rem", ".anim-var>span:last-child{flex:1 1 auto;min-width:min(9rem,100%);overflow-wrap:break-word}"],
    ["judul hero hanya diperkecil lewat --ponsel-hero", "h1.hero-title[style*=\"--ponsel-hero\"]{font-size:var(--ponsel-hero)!important}"],
    ["kisi inline 260 px", "[style*=\"minmax(260px,1fr)\"]{grid-template-columns:repeat(auto-fill,minmax(min(100%,260px),1fr))!important}"],
    ["tab navigasi digulir", "nav .nav-tabs{gap:2px;min-width:0;overflow-x:auto;scrollbar-width:none}"],
    ["label kolom kode soal membungkus", ".input-label{flex-wrap:wrap;row-gap:2px}"],
    ["panduan Export tidak memaksa lebar 240 px", ".score-export-copy{min-width:0!important}"],
    ["Setup: Copy tetap sebaris", "html :is(#page-setup,#page-python) .sp-cbh{flex-wrap:nowrap;gap:.5rem;padding:.5rem .8rem}"],
    ["Setup: judul boleh menyempit", "html :is(#page-setup,#page-python) .sp-cbh-left{flex:1 1 0;min-width:0}"],
    ["Setup: tombol Copy tidak menyusut", "html :is(#page-setup,#page-python) .sp-cbh-copy{flex:0 0 auto;white-space:nowrap}"],
    ["Setup: kolom langkah dilebarkan", "html :is(#page-setup,#page-python) .sp-step{padding-left:46px}"],
  ];
  const WAJIB_LAIN = [
    ".code-header .code-copy{margin-left:auto}",
    ".comp-q{overflow-wrap:anywhere}",
    ".formula-main::-webkit-scrollbar-track,#page-modul .formula-block::-webkit-scrollbar-track,#page-modul .card .formula::-webkit-scrollbar-track{background:rgba(148,163,184,.14);border-radius:3px}",
    ".formula-main::-webkit-scrollbar-thumb,#page-modul .formula-block::-webkit-scrollbar-thumb,#page-modul .card .formula::-webkit-scrollbar-thumb{background:rgba(148,163,184,.6);border-radius:3px}",
    ".radio-option,.p-opt{min-width:0;overflow-wrap:anywhere}",
    ".comp-num{order:0}",
    ".mc-num,.tf-num{order:0}",
    ".reference-card>*{min-width:0}",
    ".anim-var>code{white-space:normal;overflow-wrap:anywhere;min-width:0;flex-shrink:1}",
    ".fq-body{overflow-x:auto}",
    "[style*=\"minmax(220px,1fr)\"]{grid-template-columns:repeat(auto-fill,minmax(min(100%,220px),1fr))!important}",
    "[style*=\"minmax(240px,1fr)\"]{grid-template-columns:repeat(auto-fill,minmax(min(100%,240px),1fr))!important}",
    "[style*=\"minmax(280px,1fr)\"]{grid-template-columns:repeat(auto-fill,minmax(min(100%,280px),1fr))!important}",
    "nav{padding-left:12px;padding-right:12px;gap:8px}",
    "nav .nav-tabs::-webkit-scrollbar{display:none}",
    "nav .nav-tab{flex:0 0 auto;padding-left:8px;padding-right:8px}",
    ".cards{grid-template-columns:repeat(auto-fill,minmax(min(100%,300px),1fr))}",
    ".anim-title{min-width:0;overflow-wrap:anywhere}",
    ".input-label>span{min-width:0;max-width:100%;overflow-wrap:anywhere}",
    ".analogy-label{max-width:100%;flex-wrap:wrap}",
    "#scheduleOverlay .visitor-modal>div[style*=\"display:flex\"]{flex-wrap:wrap}",
    "#scheduleOverlay .visitor-modal>div[style*=\"display:flex\"]>div{min-width:0;flex:1 1 130px!important}",
    "#scheduleOverlay .v-input{min-width:0;max-width:100%}",
    ".berkas-input{min-width:0;max-width:100%}",
    "html .pm-centang .pm-status{white-space:normal;flex:0 1 auto;min-width:0;max-width:calc(100% - 42px)}",
    "html :is(#page-setup,#page-python) .sp-wrap{padding:0 12px}",
    "html :is(#page-setup,#page-python) .sp-timeline::before{left:16px}",
    "html :is(#page-setup,#page-python) .sp-dot{left:2px;width:28px;height:28px;font-size:.8rem}",
    "html :is(#page-setup,#page-python) .sp-head{padding:1.1rem 1rem .5rem}",
    "html :is(#page-setup,#page-python) .sp-body{padding:.5rem 1rem 1.25rem}",
    "html :is(#page-setup,#page-python) .sp-body a{overflow-wrap:anywhere}",
    "html :is(#page-setup,#page-python) .sp-cbh-dots{display:none}",
    "html :is(#page-setup,#page-python) .sp-cbd{padding:.9rem 1rem}",
    "nav .nav-tab{padding-left:6px;padding-right:6px}",
    "html :is(#page-setup,#page-python) .sp-step{padding-left:38px}",
    "html :is(#page-setup,#page-python) .sp-body{padding:.5rem .75rem 1rem}",
    "html :is(#page-setup,#page-python) .sp-cbh{padding:.5rem .6rem}",
    "html :is(#page-setup,#page-python) .sp-cbh-copy{padding:.3rem .5rem}",
  ];
  const WAJIB_PONSEL = [...WAJIB_UTAMA, ...WAJIB_LAIN.map((aturan) => [aturan.slice(0, aturan.indexOf("{")).slice(0, 90), aturan])];
  // Angka label sel kode per course (tepi kanan kluster kiri bar: titik hias + pil bahasa, px; Chrome 1280 px): dipatok di sini
  // supaya mengubahnya (mis. kembali ke satu angka 436 px untuk semua course, yang menimpa header yang tidak bertabrakan) ditolak.
  const KIRI_WAJIB = { standar: 140, "Engineering-Mathematics": 154, "Pemodelan-Computer-Aided-Design": 206 };
  if (rp.KIRI_STANDAR !== KIRI_WAJIB.standar || rp.JARAK_LABEL !== 2 || JSON.stringify(rp.KIRI_KURSUS) !== JSON.stringify({ "Engineering-Mathematics": 154, "Pemodelan-Computer-Aided-Design": 206 })) {
    throw new Error("rapikan-ponsel: KIRI_STANDAR/KIRI_KURSUS/JARAK_LABEL berbeda dari angka yang dipatok validator (Pedoman §2 butir (22)(d))");
  }
  // Blok di luar @media (max-width:640px) yang diizinkan, dipatok persis: tablet <= 900 px (label sel kode turun ke baris
  // sendiri; kartu soal dan opsi PG boleh menyempit dan memecah token tak terpatahkan) dan laptop >= 901 px (lebar label dibatasi
  // per course). Melebarkan media-nya (mis. min-width:641px) mengubah tata letak yang sekarang tidak bertabrakan, jadi ditolak.
  const BLOK_TABLET = [
    "@media (max-width:900px){",
    ".code-header{flex-wrap:wrap;row-gap:6px}",
    ".code-header .code-label{position:static;transform:none;order:9;flex:1 1 100%;white-space:normal;overflow-wrap:anywhere}",
    ".code-header .code-copy{margin-left:auto}",
    ".comp-q{overflow-wrap:anywhere}",
    "}",
  ].join("\n");
  const blokLaptop = (kiri) => [
    "@media (min-width:901px){",
    `.code-header .code-label{width:max-content;max-width:calc(100% - ${2 * (kiri + 2)}px);white-space:normal;text-align:center;overflow-wrap:anywhere}`,
    "}",
  ].join("\n");
  const BLOK_LAPTOP = blokLaptop(KIRI_WAJIB.standar);
  const TANPA_MEDIA = [".comp-q{min-width:0;overflow-wrap:break-word}", ".mc-q,.tf-q,.p-opt,.radio-option{min-width:0;overflow-wrap:anywhere}", BLOK_TABLET, ...Object.values(KIRI_WAJIB).map(blokLaptop)];
  // Isi tiap blok @media (max-width:640/560/360px) dipatok persis (putaran 5): aturan tambahan di blok itu (mis. penimpa "!important"
  // sesudah aturan wajib, yang lolos dari cek "aturan wajib ada") dan aturan wajib yang dipindah ke @media yang lebih sempit/lebar
  // ditolak. Daftarnya diturunkan dari WAJIB_PONSEL: yang sudah ada di blok tanpa media/tablet/laptop (TANPA_MEDIA) tidak termasuk,
  // lima aturan Setup 360 px dan sisa aturan Setup 560 px dipisahkan, selebihnya di blok 640 px. Urutan antar-aturan tidak dipatok.
  const WAJIB_360 = [
    "nav .nav-tab{padding-left:6px;padding-right:6px}",
    "html :is(#page-setup,#page-python) .sp-step{padding-left:38px}",
    "html :is(#page-setup,#page-python) .sp-body{padding:.5rem .75rem 1rem}",
    "html :is(#page-setup,#page-python) .sp-cbh{padding:.5rem .6rem}",
    "html :is(#page-setup,#page-python) .sp-cbh-copy{padding:.3rem .5rem}",
  ];
  const SETUP = "html :is(#page-setup,#page-python)";
  const semuaWajib = WAJIB_PONSEL.map(([, aturan]) => aturan);
  const WAJIB_BLOK = {
    360: WAJIB_360,
    560: semuaWajib.filter((a) => a.startsWith(SETUP) && !WAJIB_360.includes(a)),
    640: semuaWajib.filter((a) => !TANPA_MEDIA.some((b) => b.includes(a)) && !a.startsWith(SETUP) && !WAJIB_360.includes(a)),
  };
  const bagiAturan = (isi) => {
    const hasil = [];
    let d = 0, mulai = 0;
    for (let i = 0; i < isi.length; i += 1) {
      if (isi[i] === "{") d += 1;
      else if (isi[i] === "}") { d -= 1; if (d === 0) { hasil.push(isi.slice(mulai, i + 1).trim()); mulai = i + 1; } }
    }
    return hasil;
  };
  // Skrip kecil di blok (tab navigasi aktif ke tengah strip): hanya di <= 640 px, hanya membaca DOM navigasi dan menggeser
  // scrollLeft strip — tanpa jaringan, penyimpanan, HTML dinamis, atau eval.
  const WAJIB_JS = [
    ["hanya di <= 640 px", "window.matchMedia('(max-width:640px)')"],
    ["berhenti bila media tidak cocok", "if (!mq || !mq.matches) return;"],
    ["hanya strip yang bisa digulir", "strip.scrollWidth <= strip.clientWidth + 1"],
    ["menggeser scrollLeft strip", "strip.scrollLeft +="],
    ["mengamati hanya atribut class", "attributeFilter: ['class']"],
    ["judul hero: hanya satu properti kustom", "h.style.setProperty('--ponsel-hero',"],
    ["judul hero: properti dilepas lebih dulu (di > 640 px tetap lepas)", "h.style.removeProperty('--ponsel-hero');"],
    ["judul hero: hanya di <= 640 px", "if (!mq || !mq.matches || !h.clientWidth) continue;"],
    ["judul hero: hanya diperkecil, tak pernah di bawah 22 px", "Math.max(22, Math.floor(fs * kotak / isi * 98) / 100)"],
    ["judul hero: batas terkecil kotak h1 dan kotak isi .hero (anak flex melebar)", "Math.min(h.clientWidth, sedia(h))"],
  ];
  const periksaJsPonsel = (js) => {
    const masalah = [];
    for (const [nama, potongan] of WAJIB_JS) if (!js.includes(potongan)) masalah.push(`skrip ponsel: ${nama} hilang`);
    const terlarang = /\b(?:fetch|XMLHttpRequest|WebSocket|eval|Function|localStorage|sessionStorage|indexedDB)\b|\.cookie\b|\binnerHTML\b|\bdocument\.write\b|\bimport\s*\(|\bscrollIntoView\b|\.focus\s*\(/.exec(js);
    if (terlarang) masalah.push(`skrip ponsel memakai ${terlarang[0]}`);
    // Setiap MutationObserver.observe(...) hanya boleh mengamati atribut class (jumlah panggilan = jumlah attributeFilter: ['class']); style/teks tidak diamati (pasHero menulis style).
    if ((js.match(/\.observe\(/g) || []).length !== (js.match(/attributeFilter: \['class'\]/g) || []).length) masalah.push("skrip ponsel: tiap observe() harus berfilter atribut class");
    if ((js.match(/<\/?script/gi) || []).length) masalah.push("skrip ponsel memuat tag script");
    return masalah;
  };
  // `kiri`: tepi kanan kluster kiri bar sel kode course yang dicek; aturan wajib label laptop ditulis untuk course standar (284 px) dan disesuaikan.
  const cadangan = (kiri) => 2 * (kiri + 2);
  const periksaCssPonsel = (css, kiri = KIRI_WAJIB.standar) => {
    const masalah = [];
    for (const [nama, aturan] of WAJIB_PONSEL) {
      const wajib = aturan.replace(`calc(100% - ${cadangan(KIRI_WAJIB.standar)}px)`, () => `calc(100% - ${cadangan(kiri)}px)`);
      if (!css.includes(wajib)) masalah.push(`aturan wajib hilang: ${nama}`);
    }
    const t = css.replace(/\/\*[\s\S]*?\*\//g, "");
    // Ukuran asli judul hero tidak boleh diubah (putaran 1 membesarkannya 24% di 435-640 px): hanya var(--ponsel-hero) yang diisi skrip untuk judul yang tak muat.
    if (/hero-title[^{}]*\{[^}]*font-size:(?!var\(--ponsel-hero\))/.test(t)) masalah.push("ukuran font judul hero diubah selain lewat var(--ponsel-hero)");
    let dalam = 0, awal = 0;
    const atas = [];
    for (let i = 0; i < t.length; i += 1) {
      if (t[i] === "{") dalam += 1;
      else if (t[i] === "}") { dalam -= 1; if (dalam === 0) { atas.push(t.slice(awal, i + 1).trim()); awal = i + 1; } if (dalam < 0) break; }
    }
    if (dalam !== 0 || t.slice(awal).trim()) masalah.push("kurung kurawal CSS tidak seimbang");
    for (const a of atas) {
      if (TANPA_MEDIA.includes(a.replace(/\r\n/g, "\n"))) continue;
      const media = /^@media \(max-width:(\d+)px\)\{/.exec(a);
      if (media) { if (Number(media[1]) > 640) masalah.push(`@media (max-width:${media[1]}px) melebihi 640 px dan bukan blok tablet yang dipatok — mengubah tablet/desktop`); }
      else masalah.push(`aturan di luar @media (max-width:640px): ${a.slice(0, 60)}`);
    }
    const perLebar = {};
    for (const a of atas) {
      const m = /^@media \(max-width:(\d+)px\)\{/.exec(a);
      if (m) (perLebar[m[1]] ||= []).push(a);
    }
    for (const lebar of Object.keys(perLebar)) if (!(lebar in WAJIB_BLOK) && Number(lebar) <= 640 && !perLebar[lebar].every((a) => TANPA_MEDIA.includes(a))) masalah.push(`@media (max-width:${lebar}px) tidak dikenal (hanya 640, 560, dan 360 px)`);
    for (const [lebar, wajib] of Object.entries(WAJIB_BLOK)) {
      const blok = perLebar[lebar] || [];
      if (blok.length !== 1) { masalah.push(`@media (max-width:${lebar}px) harus tepat satu blok, ada ${blok.length}`); continue; }
      const sisa = [...wajib];
      for (const aturan of bagiAturan(blok[0].slice(blok[0].indexOf("{") + 1, blok[0].lastIndexOf("}")))) {
        const i = sisa.indexOf(aturan);
        if (i >= 0) sisa.splice(i, 1);
        else masalah.push(`aturan tak dikenal di @media (max-width:${lebar}px): ${aturan.slice(0, 70)} (aturan baru dipatok di validator; penimpa dan pemindahan antar-@media ditolak)`);
      }
      for (const aturan of sisa) masalah.push(`aturan wajib tidak di @media (max-width:${lebar}px): ${aturan.slice(0, 70)}`);
    }
    return masalah;
  };
  const cssAcuan = [...periksaCssPonsel(rp.CSS), ...Object.values(KIRI_WAJIB).flatMap((kiri) => periksaCssPonsel(rp.buatCss(kiri), kiri)), ...periksaJsPonsel(rp.JS)];
  if (cssAcuan.length) throw new Error(`rapikan-ponsel: CSS/JS skrip ditolak: ${cssAcuan[0]}${cssAcuan.length > 1 ? ` (dan ${cssAcuan.length - 1} lagi)` : ""}`);
  for (const relative of halamanPonsel) {
    const masalah = rp.periksaPonsel(fs.readFileSync(path.join(root, relative), "utf8"), relative);
    if (masalah.length) throw new Error(`${relative}: ${masalah[0]} — node scripts/rapikan-ponsel.mjs (urutan injector, Pedoman §17.1)`);
  }
  // Uji mutasi: halaman acuan (TTL Modul 2, turunan kerangka) dan CSS skrip yang dirusak harus ditolak.
  const acuan = path.join("Teknik-Tenaga-Listrik", "Modul", "Modul-2.html");
  const html = fs.readFileSync(path.join(root, acuan), "utf8");
  const blok = html.match(/<!-- RAPIKAN-PONSEL:START[\s\S]*?<!-- RAPIKAN-PONSEL:END[^>]*-->/)[0];
  const mutasiHalaman = [
    ["blok dihapus", html.replace(blok, () => "")],
    ["pembungkus komentar dibuang", html.replace(blok, () => blok.replace(/<!--[^>]*-->\r?\n?/g, ""))],
    ["blok digandakan", html.replace(blok, () => blok + "\n" + blok)],
    ["blok dipindah ke <body>", html.replace(blok, () => "").replace("</body>", () => blok + "</body>")],
    ["label sel kode tablet kembali ditengahkan absolut", html.replace(blok, () => blok.replace(".code-header .code-label{position:static;", () => ".code-header .code-label{position:absolute;"))],
    ["aturan keluar dari @media", html.replace(blok, () => blok.replace("@media (max-width:640px){", () => "@media (max-width:900px){"))],
    ["label sel kode laptop diperluas ke tablet", html.replace(blok, () => blok.replace("@media (min-width:901px){", () => "@media (min-width:641px){"))],
    ["skrip ponsel aktif di semua lebar", html.replace(blok, () => blok.replace("window.matchMedia('(max-width:640px)')", () => "window.matchMedia('(max-width:5000px)')"))],
    ["skrip ponsel dibuang", html.replace(blok, () => blok.replace(/<script id="rapikan-ponsel-js">[\s\S]*?<\/script>\r?\n?/, ""))],
  ];
  for (const [nama, salinan] of mutasiHalaman) {
    if (salinan === html) throw new Error(`${acuan}: uji mutasi rapikan-ponsel "${nama}" tidak mengubah halaman`);
    if (!rp.periksaPonsel(salinan, acuan).length) throw new Error(`${acuan}: rapikan-ponsel menerima halaman bermutasi (${nama})`);
  }
  // Angka label sel kode per course (Pedoman §2 butir (22)(d)): halaman CAD/Matematika 4 yang memakai angka standar, atau halaman
  // TTL yang memakai angka CAD (satu angka untuk semua course mengubah header yang tidak bertabrakan), harus ditolak.
  for (const [berkas, benar, salah] of [
    [path.join("Pemodelan-Computer-Aided-Design", "Modul", "Modul-2.html"), cadangan(KIRI_WAJIB["Pemodelan-Computer-Aided-Design"]), cadangan(KIRI_WAJIB.standar)],
    [path.join("Engineering-Mathematics", "Modul", "Modul-2.html"), cadangan(KIRI_WAJIB["Engineering-Mathematics"]), cadangan(KIRI_WAJIB.standar)],
    [acuan, cadangan(KIRI_WAJIB.standar), cadangan(KIRI_WAJIB["Pemodelan-Computer-Aided-Design"])],
  ]) {
    const isi = fs.readFileSync(path.join(root, berkas), "utf8");
    const patokan = `max-width:calc(100% - ${benar}px)`;
    if (!isi.includes(patokan)) throw new Error(`${berkas}: blok ponsel tidak memuat ${patokan} (angka label sel kode course ini, Pedoman §2 butir (22)(d))`);
    if (!rp.periksaPonsel(isi.replace(patokan, () => `max-width:calc(100% - ${salah}px)`), berkas).length) throw new Error(`${berkas}: rapikan-ponsel menerima angka label sel kode course lain (calc(100% - ${salah}px))`);
  }
  const mutasiCss = [
    ...WAJIB_PONSEL.map(([nama, aturan]) => [`hapus aturan: ${nama}`, rp.CSS.replace(aturan, () => "")]),
    ["@media (max-width:640px) diperlebar ke 900 px", rp.CSS.replace("@media (max-width:640px){", () => "@media (max-width:900px){")],
    ["aturan baru di luar @media", rp.CSS + "\nbody{overflow-x:hidden}\n"],
    ["pembuka @media dibuang", rp.CSS.replace("@media (max-width:640px){", () => "")],
    ["blok tablet diperlebar ke 1100 px", rp.CSS.replace("@media (max-width:900px){", () => "@media (max-width:1100px){")],
    ["blok laptop diperluas ke 641 px", rp.CSS.replace("@media (min-width:901px){", () => "@media (min-width:641px){")],
    ["blok laptop ikut mengubah lebar maksimum label", rp.CSS.replace("max-width:calc(100% - 284px)", () => "max-width:calc(100% - 300px)")],
    ["aturan penimpa !important ditambahkan di blok 640 px (nomor persamaan kembali absolut)", rp.CSS.replace("@media (max-width:640px){", (a) => a + "\n.formula-main>.formula-number{position:absolute!important}")],
    ["aturan penimpa tanpa !important ditambahkan di blok 640 px (padding nomor kembali 60 px)", rp.CSS.replace("@media (max-width:640px){", (a) => a + "\n.formula-main{padding-right:60px}")],
    ["blok @media (max-width:640px) kedua menimpa", rp.CSS + "\n@media (max-width:640px){\n.formula-main{padding-right:60px}\n}\n"],
    ["aturan wajib .fq-body dipindah ke @media (max-width:360px)", rp.CSS.replace(".fq-body{overflow-x:auto}\n", "").replace("@media (max-width:360px){", (a) => a + "\n.fq-body{overflow-x:auto}")],
    ["aturan wajib .formula-main dipindah ke @media (max-width:560px)", rp.CSS.replace(".formula-main{padding-right:0;overflow-x:auto}\n", "").replace("@media (max-width:560px){", (a) => a + "\n.formula-main{padding-right:0;overflow-x:auto}")],
    ["aturan wajib Setup 560 px dipindah ke blok 640 px", rp.CSS.replace("html :is(#page-setup,#page-python) .sp-wrap{padding:0 12px}\n", "").replace("@media (max-width:640px){", (a) => a + "\nhtml :is(#page-setup,#page-python) .sp-wrap{padding:0 12px}")],
    ["aturan baru di blok 360 px", rp.CSS.replace("@media (max-width:360px){", (a) => a + "\n.formula-main{overflow-x:visible}")],
    ["@media (max-width:480px) tak dikenal", rp.CSS + "\n@media (max-width:480px){\n.formula-main{padding-right:60px}\n}\n"],
    ["ukuran judul hero diubah tanpa --ponsel-hero", rp.CSS.replace("h1.hero-title[style*=\"--ponsel-hero\"]{font-size:var(--ponsel-hero)!important}", (a) => a + "\nh1.hero-title{font-size:clamp(34px,11.5vw,62px)}")],
  ];
  for (const [nama, css] of mutasiCss) {
    if (css === rp.CSS) throw new Error(`rapikan-ponsel: uji mutasi CSS "${nama}" tidak mengubah CSS`);
    if (!periksaCssPonsel(css).length) throw new Error(`rapikan-ponsel: periksaCssPonsel menerima CSS bermutasi (${nama})`);
  }
  const mutasiJs = [
    ...WAJIB_JS.map(([nama, potongan]) => [`hapus: ${nama}`, rp.JS.split(potongan).join("")]),
    ["pengamat tanpa attributeFilter class (satu dari dua)", rp.JS.replace("{ attributes: true, attributeFilter: ['class'], subtree: true }", () => "{ attributes: true, subtree: true }")],
    ["jaringan", rp.JS.replace("function pasang() {", () => "function pasang() { fetch('/x');")],
    ["innerHTML", rp.JS.replace("function pasang() {", () => "function pasang() { document.body.innerHTML = '';")],
    ["scrollIntoView menggulir halaman", rp.JS.replace("function pasang() {", () => "function pasang() { document.body.scrollIntoView();")],
  ];
  for (const [nama, js] of mutasiJs) {
    if (js === rp.JS) throw new Error(`rapikan-ponsel: uji mutasi JS "${nama}" tidak mengubah skrip`);
    if (!periksaJsPonsel(js).length) throw new Error(`rapikan-ponsel: periksaJsPonsel menerima skrip bermutasi (${nama})`);
  }

  // Rumus bernomor TTL/CAD (.formula-main) bertitik patah: pustaka.pecah_rumus (kedua pustaka.py dan modul_1.py TTL) menyisipkan
  // \allowbreak sesudah \qquad/\quad dan memecah \text{…} yang lebih panjang dari 30 karakter. Tanpa itu satu rumus lebar tak bisa
  // dipatah: di ponsel meluap/digulir sampai 700 px, dan di layar lebih lebar nomor persamaan "(n)" (absolut di kanan) menimpa
  // bagian yang melebihi kotak (TTL Modul 13 Persamaan (4) di 1280 px). Hanya kedalaman nol (di luar kurawal, \left…\right,
  // \begin…\end) yang diperiksa, sama dengan KaTeX yang hanya mematahkan baris di sana. Pedoman §2 butir (24).
  const rumusTanpaTitikPatah = (latex) => {
    const masalah = [];
    let dalam = 0, lingkup = 0;
    for (let i = 0; i < latex.length; i += 1) {
      const c = latex[i];
      if (c === "{") dalam += 1;
      else if (c === "}") dalam -= 1;
      else if (c === "\\") {
        const cmd = /^\\(?:[A-Za-z]+|[\s\S])/.exec(latex.slice(i))[0];
        if (cmd === "\\left" || cmd === "\\begin") lingkup += 1;
        else if (cmd === "\\right" || cmd === "\\end") lingkup -= 1;
        else if (dalam === 0 && lingkup === 0) {
          if ((cmd === "\\qquad" || cmd === "\\quad") && !/^\s*\\allowbreak(?![A-Za-z])/.test(latex.slice(i + cmd.length))) masalah.push(`${cmd} tanpa \\allowbreak`);
          if (cmd === "\\text" && latex[i + cmd.length] === "{") {
            const k = latex.indexOf("}", i + cmd.length + 1);
            const isi = k > 0 ? latex.slice(i + cmd.length + 1, k) : "";
            if (k > 0 && !/[{\\$%~]/.test(isi) && isi.trim().length > 30) masalah.push(`\\text{${isi.trim().slice(0, 24)}…} sepanjang ${isi.trim().length} karakter tidak dipecah`);
          }
        }
        i += cmd.length - 1;
      }
    }
    return masalah;
  };
  const RX_FORMULA_MAIN = /<div class="formula-main">\\\(([\s\S]*?)\\\)<span class="formula-number">/g;
  const KURSUS_BERNOMOR = ["Teknik-Tenaga-Listrik", "Pemodelan-Computer-Aided-Design"];
  for (const berkas of ["scripts/ttl-modul/pustaka.py", "scripts/cad-modul/pustaka.py", "scripts/ttl-modul/modul_1.py"]) {
    const sumber = fs.readFileSync(path.join(root, berkas), "utf8");
    if (!sumber.includes("{pecah_rumus(latex)}")) throw new Error(`${berkas}: formula() harus memanggil pecah_rumus(latex) (titik patah rumus bernomor, Pedoman §2 butir (24))`);
    if (berkas.endsWith("pustaka.py") && !sumber.includes("def pecah_rumus(latex):")) throw new Error(`${berkas}: def pecah_rumus(latex) hilang`);
  }
  let jumlahBernomor = 0;
  let contohBernomor = null;
  for (const course of KURSUS_BERNOMOR) {
    for (let n = 1; n <= 14; n += 1) {
      const relative = path.join(course, "Modul", `Modul-${n}.html`);
      const isi = fs.readFileSync(path.join(root, relative), "utf8");
      for (const m of isi.matchAll(RX_FORMULA_MAIN)) {
        jumlahBernomor += 1;
        const masalah = rumusTanpaTitikPatah(m[1]);
        if (masalah.length) throw new Error(`${relative}: persamaan bernomor tanpa titik patah baris: ${masalah[0]} — python scripts/${course === "Teknik-Tenaga-Listrik" ? "ttl" : "cad"}-modul/bangun.py ${n} (pustaka.pecah_rumus)`);
        if (!contohBernomor && /\\qquad\\allowbreak/.test(m[1])) contohBernomor = [relative, m[1]];
      }
    }
  }
  if (jumlahBernomor < 180) throw new Error(`persamaan bernomor TTL/CAD: hanya ${jumlahBernomor} ditemukan (harap >= 180, ada 195 saat ditulis); pola .formula-main berubah?`);
  if (!contohBernomor) throw new Error("persamaan bernomor TTL/CAD: tak satu pun memuat \\qquad\\allowbreak");
  // Uji mutasi: pemeriksa menolak \qquad tanpa \allowbreak dan \text{…} panjang yang tidak dipecah.
  const [, rumusContoh] = contohBernomor;
  const mutasiRumus = [
    ["\\qquad tanpa \\allowbreak", rumusContoh.replace("\\qquad\\allowbreak", () => "\\qquad")],
    ["\\text{…} panjang tidak dipecah", `${rumusContoh}, \\text{teks keterangan yang sangat panjang tanpa pemecahan}`],
  ];
  for (const [nama, rumus] of mutasiRumus) {
    if (rumus === rumusContoh) throw new Error(`uji mutasi persamaan bernomor "${nama}" tidak mengubah rumus`);
    if (!rumusTanpaTitikPatah(rumus).length) throw new Error(`rumusTanpaTitikPatah menerima rumus bermutasi (${nama})`);
  }
  if (rumusTanpaTitikPatah(rumusContoh).length) throw new Error("rumusTanpaTitikPatah menolak rumus acuan yang sah");
}

const workflow = fs.readFileSync(path.join(root, ".github", "workflows", "deploy-slides.yml"), "utf8");
if (/rsync -a \\\r?\n\s+--exclude='.git'/.test(workflow)) throw new Error("Pages workflow still copies repository root");
for (const required of ["Allowlist frontend publik", "Tolak artefak sensitif", "_site/functions", "*answers.js", "*questions.js"]) {
  if (!workflow.includes(required)) throw new Error(`Pages workflow missing ${required}`);
}

console.log(`Validated ${htmlFiles.length} HTML files, ${checkedScripts} inline scripts, and Pages security gates.`);
