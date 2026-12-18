/**
 * Pesan "koneksi ke server login gagal" di pemilih peran (Mahasiswa / Dosen / Mode Preview).
 *
 * Gejala (18 Des 2026, dilaporkan dosen): tombol "Dosen" di TTL Modul-11 diklik tetapi
 * tidak ada reaksi apa pun.
 *
 * Sebab (diukur di halaman live): jaringan pengguna tidak bisa menjangkau server Google
 * (www.gstatic.com timeout 30 detik). Fungsi tombol peran (choseMahasiswa, choseDosen,
 * enterPreviewMode, submitVisitor) didefinisikan di dalam <script type="module"> yang
 * mengimpor Firebase dari gstatic. Impor gagal → modul tidak pernah dieksekusi → fungsi
 * tidak ada → klik hanya memunculkan "ReferenceError: choseDosen is not defined" di
 * konsol, tanpa pesan di layar. Hal yang sama terjadi selama Firebase masih dimuat di
 * jaringan lambat.
 *
 * Perbaikan: skrip klasik kecil disisipkan di awal <head>, tepat sesudah <meta charset>.
 * Harus sebelum stylesheet apa pun: skrip klasik menunggu stylesheet yang sedang dimuat,
 * dan stylesheet Google Fonts / Cloudflare (KaTeX) yang timeout menahan semua skrip
 * halaman ±30 detik (diukur 18 Des 2026). Skrip itu memasang fungsi pengganti sementara
 * (hanya bila fungsi asli belum ada). Saat diklik:
 *   - Firebase masih dimuat → tampil "Menghubungkan ke server login…", lalu fungsi asli
 *     dipanggil otomatis begitu tersedia;
 *   - modul gagal dimuat (event error pada <script type="module">, atau halaman sudah
 *     selesai dimuat tetapi fungsi asli tidak pernah ada) → tampil pesan gagal beserta
 *     saran dan tombol "Muat ulang".
 * Pesan gagal juga langsung tampil tanpa menunggu klik. Fungsi asli yang didefinisikan
 * kemudian menimpa fungsi pengganti, jadi perilaku normal tidak berubah.
 *
 * Idempoten: blok dikenali dari penanda KONEKSI-LOGIN dan ditulis ulang utuh.
 *
 * Pakai:
 *   node scripts/pesan-koneksi-login.mjs            # terapkan
 *   node scripts/pesan-koneksi-login.mjs --periksa  # laporan saja (keluar 1 bila ada yang belum)
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const periksa = process.argv.includes("--periksa");

const JANGKAR = `<div class="visitor-overlay" id="roleChooserOverlay"`;
const AWAL = "<!-- KONEKSI-LOGIN -->";
const AKHIR = "<!-- /KONEKSI-LOGIN -->";

const BLOK = `${AWAL}<style id="koneksi-login-gaya">
#koneksiLoginPesan{margin-top:14px;padding:12px 14px;border-radius:10px;font-size:.86rem;line-height:1.5;text-align:left;border:1px solid rgba(255,255,255,.25);background:rgba(255,255,255,.06);color:#fff}
#koneksiLoginPesan.gagal{border-color:#ffd400;background:rgba(255,212,0,.1)}
#koneksiLoginPesan ul{margin:6px 0 8px;padding-left:18px}
#koneksiLoginPesan button{margin-top:4px;padding:6px 14px;border-radius:8px;border:none;background:#ffd400;color:#111;font-weight:700;cursor:pointer}
</style><script id="koneksi-login">
/* KONEKSI-LOGIN (scripts/pesan-koneksi-login.mjs): pesan bila pustaka login (Firebase,
   dari server Google) belum atau gagal dimuat, supaya tombol peran tidak diam saja. */
(function () {
  var FN = ["choseMahasiswa", "choseDosen", "enterPreviewMode", "submitVisitor"];
  var pengganti = {};
  var gagalTampil = false;
  function asli(n) { return typeof window[n] === "function" && window[n] !== pengganti[n]; }
  function semuaPengganti() { return FN.every(function (n) { return !!pengganti[n] && !asli(n); }); }
  function pesan(html, gagal) {
    var modal = document.querySelector("#roleChooserOverlay .visitor-modal");
    if (!modal) return;
    var el = document.getElementById("koneksiLoginPesan");
    if (!el) { el = document.createElement("div"); el.id = "koneksiLoginPesan"; el.setAttribute("role", "alert"); modal.appendChild(el); }
    el.className = gagal ? "gagal" : "";
    el.innerHTML = html;
  }
  function hapusPesan() { var el = document.getElementById("koneksiLoginPesan"); if (el) el.remove(); }
  function gagal() {
    if (gagalTampil) return;
    gagalTampil = true;
    pesan("⚠️ <strong>Koneksi ke server login gagal.</strong> Halaman tidak dapat menghubungi server Google (Firebase), jadi login belum bisa dilakukan." +
      "<ul><li>Periksa koneksi internet Anda.</li><li>Coba jaringan lain (mis. hotspot ponsel) atau aktifkan VPN bila jaringan ini memblokir layanan Google.</li><li>Lalu muat ulang halaman.</li></ul>" +
      "<button type=\\"button\\" onclick=\\"location.reload()\\">↻ Muat ulang</button>", true);
  }
  function tunggu(n, args) {
    if (gagalTampil) return;
    pesan("⏳ Menghubungkan ke server login… Mohon tunggu sebentar.", false);
    var mulai = Date.now();
    (function cek() {
      if (asli(n)) { hapusPesan(); window[n].apply(window, args); return; }
      if (gagalTampil) return;
      if ((document.readyState === "complete" && Date.now() - mulai > 3000) || Date.now() - mulai > 60000) { gagal(); return; }
      setTimeout(cek, 300);
    })();
  }
  FN.forEach(function (n) {
    if (typeof window[n] === "function") return;
    pengganti[n] = function () { tunggu(n, Array.prototype.slice.call(arguments)); };
    window[n] = pengganti[n];
  });
  document.addEventListener("error", function (e) {
    var t = e.target;
    if (t && t.tagName === "SCRIPT" && t.type === "module") setTimeout(function () { if (semuaPengganti()) gagal(); }, 0);
  }, true);
  window.addEventListener("load", function () { setTimeout(function () { if (semuaPengganti()) gagal(); }, 3000); });
})();
</script>${AKHIR}
`;

function proses(berkas) {
  const awal = fs.readFileSync(berkas, "utf8");
  let html = awal;
  const i = html.indexOf(AWAL);
  if (i >= 0) {
    const j = html.indexOf(AKHIR, i);
    if (j < 0) throw new Error(`${berkas}: penanda akhir KONEKSI-LOGIN tidak ditemukan`);
    let k = j + AKHIR.length;
    if (html[k] === "\n") k += 1;
    html = html.slice(0, i) + html.slice(k);
  }
  if (!html.includes(JANGKAR)) return null;
  const m = /<meta charset[^>]*>\r?\n?/i.exec(html);
  if (!m) throw new Error(`${berkas}: <meta charset> tidak ditemukan`);
  const titik = m.index + m[0].length;
  html = html.slice(0, titik) + BLOK + html.slice(titik);
  return html === awal ? null : html;
}

const berkas = [];
for (const kursus of fs.readdirSync(root, { withFileTypes: true })) {
  if (!kursus.isDirectory()) continue;
  for (const sub of ["Exam", "Modul"]) {
    const dir = path.join(root, kursus.name, sub);
    if (!fs.existsSync(dir)) continue;
    for (const f of fs.readdirSync(dir)) if (f.endsWith(".html")) berkas.push(path.join(dir, f));
  }
}

let berubah = 0, dengan = 0;
for (const f of berkas) {
  const isi = fs.readFileSync(f, "utf8");
  if (!isi.includes(JANGKAR)) continue;
  dengan += 1;
  const hasil = proses(f);
  if (!hasil) continue;
  berubah += 1;
  if (periksa) console.log(`belum: ${path.relative(root, f)}`);
  else fs.writeFileSync(f, hasil);
}
console.log(`${dengan} halaman berpemilih peran; ${berubah} ${periksa ? "perlu diperbarui" : "diperbarui"}.`);
if (periksa && berubah) process.exit(1);
