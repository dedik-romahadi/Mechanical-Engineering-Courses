/**
 * Memasang logam.js dan kanvas.js ke skrip animasi halaman modul Getaran Mekanik yang memakainya (idempoten).
 *   node scripts/getaran-modul/pasang-kanvas.mjs            memasang atau memperbarui
 *   node scripts/getaran-modul/pasang-kanvas.mjs --periksa  hanya memeriksa; keluar 1 bila berbeda
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const AKAR = join(dirname(fileURLToPath(import.meta.url)), '..', '..'), baca = (f) => readFileSync(join(AKAR, f), 'utf8').replace(/\r\n/g, '\n').trimEnd();
const isi = `${baca('scripts/cad-modul/animasi/logam.js')}\n${baca('scripts/getaran-modul/kanvas.js')}\n`, AWAL = '// LOGAM KANVAS —', AKHIR = '// AKHIR ALAT GETARAN KANVAS\n', periksa = process.argv.includes('--periksa');
let beda = 0, pakai = 0;
for (let n = 1; n <= 14; n++) {
  const f = join(AKAR, `Getaran-Mekanik/Modul/Modul-${n}.html`), lama = readFileSync(f, 'utf8'), a = lama.indexOf(AWAL), e = lama.indexOf(AKHIR);
  const polos = a < 0 ? lama : lama.slice(0, a) + lama.slice(e + AKHIR.length); if (a >= 0 && e < a) throw Error(`Modul ${n}: penanda akhir hilang`);
  let baru = polos;
  if (/_(gt|lg)[A-Z]\w*\(/.test(polos)) {
    pakai++; const j = polos.indexOf('function drawForumCanvas'), s = polos.indexOf('<script>\n', polos.lastIndexOf('</script>', j)) + 9; if (j < 0 || s < 9 || s > j) throw Error(`Modul ${n}: skrip animasi tidak ditemukan`);
    baru = polos.slice(0, s) + isi + polos.slice(s);
  }
  if (baru !== lama) { beda++; if (!periksa) writeFileSync(f, baru); console.log(`Modul ${n}: ${periksa ? 'berbeda' : 'diperbarui'}`); }
}
console.log(`${pakai} halaman memakai alat getaran kanvas; ${beda} ${periksa ? 'berbeda' : 'diperbarui'}.`); if (periksa && beda) process.exit(1);
