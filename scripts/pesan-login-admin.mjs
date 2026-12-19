/**
 * Pesan gagal login admin (dosen) yang sesuai penyebabnya, di semua halaman modul dan ujian.
 *
 * Gejala (19 Des 2026, dilaporkan dosen): saat login dosen, "Memverifikasi..." berputar lama
 * lalu muncul "Password admin salah", padahal password benar.
 *
 * Sebab: password diverifikasi oleh Cloud Function createAdminSession lalu
 * signInWithCustomToken (Firebase Auth); keduanya di server Google. Dari jaringan yang
 * memblokir Google, panggilan itu timeout (bawaan SDK 70 detik). _verifyAdminPw menangkap
 * error APA PUN dan mengembalikan false, lalu 86 halaman menampilkan teks tetap
 * "Password admin salah" / "Password salah". Akun terkunci (resource-exhausted) juga
 * tampil sebagai password salah. Hanya 10 halaman ujian yang sudah membaca kode error
 * (_adminAuthErrorText), dan itu pun tanpa kategori jaringan.
 *
 * Perbaikan (idempoten):
 *   1. _verifyAdminPw di semua halaman menyimpan kode dan detail error
 *      (window._lastAdminAuthCode / _lastAdminAuthDetails), seperti versi halaman ujian.
 *   2. _adminAuthErrorText dipasang (atau diganti) di semua halaman, dengan kategori baru:
 *      error jaringan/timeout → "Tidak dapat menghubungi server verifikasi (layanan Google)…".
 *   3. Semua teks tetap "Password (admin) salah" sesudah _verifyAdminPw diganti
 *      _adminAuthErrorText().
 *   4. Callable createAdminSession diberi timeout 25 detik (bukan 70 detik bawaan), supaya
 *      pesan jaringan muncul lebih cepat.
 *
 * Pakai:
 *   node scripts/pesan-login-admin.mjs            # terapkan
 *   node scripts/pesan-login-admin.mjs --periksa  # laporan saja (keluar 1 bila ada yang belum)
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const periksa = process.argv.includes("--periksa");

const VERIFY_LAMA = `async function _verifyAdminPw(input) {
  if (!input) return false;
  try {
    const result = await _createAdminSessionCallable({ password: input });
    const token = result && result.data && result.data.token;
    if (!token) throw new Error('Token sesi admin tidak diterima');
    await setPersistence(_auth, browserSessionPersistence);
    await signInWithCustomToken(_auth, token);
    window._lastAdminAuthError = '';
    return true;
  } catch(e) {
    window._lastAdminAuthError = e && e.message ? e.message : String(e);
    console.error('[Auth] Server authentication failed:', e);
    return false;
  }
}
`;

const VERIFY_BARU = `async function _verifyAdminPw(input) {
  if (!input) return false;
  try {
    const result = await _createAdminSessionCallable({ password: input });
    const token = result && result.data && result.data.token;
    if (!token) throw new Error('Token sesi admin tidak diterima');
    await setPersistence(_auth, browserSessionPersistence);
    await signInWithCustomToken(_auth, token);
    window._lastAdminAuthError = '';
    window._lastAdminAuthCode = '';
    window._lastAdminAuthDetails = null;
    return true;
  } catch(e) {
    window._lastAdminAuthError = e && e.message ? e.message : String(e);
    window._lastAdminAuthCode = e && e.code ? String(e.code) : '';
    window._lastAdminAuthDetails = e && e.details ? e.details : null;
    console.error('[Auth] Server authentication failed:', e);
    return false;
  }
}
`;

const TEKS_FN = `function _adminAuthErrorText() {
  const code = String(window._lastAdminAuthCode || '');
  const raw = String(window._lastAdminAuthError || '');
  if (code.includes('resource-exhausted')) {
    const match = raw.match(/Terlalu banyak percobaan, coba lagi dalam \\d+ detik/i);
    const seconds = Number(window._lastAdminAuthDetails && window._lastAdminAuthDetails.remainingSeconds);
    return '\\u26a0 ' + (match ? match[0] : \`Terlalu banyak percobaan, coba lagi dalam \${Number.isFinite(seconds) ? Math.max(1, Math.ceil(seconds)) : 60} detik\`);
  }
  if (code.includes('permission-denied')) return '\\u26a0 Password admin salah.';
  if (code.includes('invalid-argument')) return '\\u26a0 Password admin harus terdiri dari 8–256 karakter.';
  if (code.includes('failed-precondition')) return '\\u26a0 Konfigurasi autentikasi admin belum siap.';
  // Jaringan: timeout callable (deadline-exceeded), server tak terjangkau (unavailable), fetch
  // gagal (SDK Functions melaporkannya sebagai internal), atau Firebase Auth gagal tersambung.
  if (/deadline-exceeded|unavailable|internal|network-request-failed/.test(code) || /network|fetch|timeout|timed out/i.test(raw)) {
    return '\\u26a0 Tidak dapat menghubungi server verifikasi (layanan Google). Periksa koneksi internet; bila jaringan Anda memblokir layanan Google, aktifkan VPN atau pakai jaringan lain, lalu coba lagi.';
  }
  return '\\u26a0 Login admin gagal. Periksa koneksi lalu coba kembali.';
}
`;

const CALLABLE_LAMA = `httpsCallable(_functions, 'createAdminSession')`;
const CALLABLE_BARU = `httpsCallable(_functions, 'createAdminSession', { timeout: 25000 })`;

// Teks tetap tepat sesudah "const ok = await _verifyAdminPw(...);" diganti _adminAuthErrorText().
const SITUS = /(await _verifyAdminPw\([^;]*\);\s*\n\s*if ?\(!ok\) ?\{\s*(?:if \(errEl\) \{ )?errEl\.textContent ?= ?)'[^'\n]*'/g;

function proses(berkas) {
  const awal = fs.readFileSync(berkas, "utf8");
  if (!awal.includes("async function _verifyAdminPw(input)")) return null;
  let html = awal;
  if (html.includes(VERIFY_LAMA)) html = html.replace(VERIFY_LAMA, VERIFY_BARU);
  if (!html.includes(VERIFY_BARU)) throw new Error(`${berkas}: _verifyAdminPw berbentuk lain`);
  const re = /function _adminAuthErrorText\(\) \{\n[\s\S]*?\n\}\n/;
  if (re.test(html)) html = html.replace(re, () => TEKS_FN);
  else html = html.replace(VERIFY_BARU, () => VERIFY_BARU + "\n" + TEKS_FN);
  html = html.split(CALLABLE_LAMA).join(CALLABLE_BARU);
  html = html.replace(SITUS, "$1_adminAuthErrorText()");
  const sisa = html.match(/await _verifyAdminPw\([^;]*\);\s*\n\s*if ?\(!ok\) ?\{\s*(?:if \(errEl\) \{ )?errEl\.textContent ?=(?!\s*_adminAuthErrorText\(\))/);
  if (sisa) throw new Error(`${berkas}: masih ada pesan tetap sesudah _verifyAdminPw`);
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

let dengan = 0, berubah = 0;
for (const f of berkas) {
  const isi = fs.readFileSync(f, "utf8");
  if (!isi.includes("async function _verifyAdminPw(input)")) continue;
  dengan += 1;
  const hasil = proses(f);
  if (!hasil) continue;
  berubah += 1;
  if (periksa) console.log(`belum: ${path.relative(root, f)}`);
  else fs.writeFileSync(f, hasil);
}
console.log(`${dengan} halaman berlogin admin; ${berubah} ${periksa ? "perlu diperbarui" : "diperbarui"}.`);
if (periksa && berubah) process.exit(1);
