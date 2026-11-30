/**
 * Video tutorial pengerjaan Tugas — memasang pemutar video di kartu tugas (tab Tugas) halaman modul CAD.
 *
 * PERMINTAAN DOSEN (30 November 2026): video tutorial pengerjaan Tugas 5 Modul 9 (kolom sendi–sendi, P_cr Euler vs
 * analisis Buckling CalculiX), rekaman klik GUI FreeCAD dengan narasi ElevenLabs. Contoh memakai N = 0 supaya tidak
 * membuka angka jawaban mahasiswa mana pun (N = dua digit akhir NIM); mahasiswa memakai N di soalnya sendiri.
 *
 * YANG DIPASANG (bertanda, idempoten; jalan kedua melaporkan 0 halaman berubah):
 *   VIDEO-TUTORIAL:BLOK  kartu pemutar <video controls preload="none" poster> + tombol bab, di kartu tugas
 *                        sesudah gambar soal (#gambar-cK) dan sebelum isian berkas/angka.
 * Gaya kartu memakai CSS video-praktik-style yang sudah dipasang scripts/video-praktik.mjs di halaman yang sama.
 * Berkas video dan poster: Pemodelan-Computer-Aided-Design/Video/. Tanpa pustaka, tanpa host luar.
 *
 * Regenerasi modul (bangun.py N) membuang blok ini: jalankan ulang skrip ini sesudah bangun.py dan video-praktik.mjs.
 *
 * Pakai:
 *   node scripts/video-tutorial-tugas.mjs            # terapkan
 *   node scripts/video-tutorial-tugas.mjs --periksa  # laporan saja
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const KURSUS = "Pemodelan-Computer-Aided-Design";
export const VIDEO_TUTORIAL = [
  {
    modul: 9,
    tugas: "c5",
    nomor: 5,
    berkas: "Modul-9-Tutorial-Tugas-5-Kolom-Tekuk.mp4",
    poster: "Modul-9-Tutorial-Tugas-5-Kolom-Tekuk.jpg",
    judul: "Tekuk kolom sendi–sendi (P<sub>cr</sub> Euler vs Buckling CalculiX)",
    durasi: "6:16",
    bab: [
      ["1 · Hitung P<sub>cr</sub> Euler", 12.9],
      ["2 · Model kolom", 90.5],
      ["3 · Material", 145.6],
      ["4 · Tumpuan sendi", 163.6],
      ["5 · Beban tekan", 210.7],
      ["6 · Mesh dan Buckling", 239.7],
      ["7 · Hasil dan simpan", 282],
    ],
  },
];

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const periksa = process.argv.includes("--periksa");
const fmt = (d) => `${Math.floor(d / 60)}:${String(Math.floor(d % 60)).padStart(2, "0")}`;
const polos = (s) => s.replace(/<[^>]+>/g, "");

export function blok(v) {
  const id = `vt-m${v.modul}-${v.tugas}`;
  const tombol = v.bab
    .map(([label, t]) => `<button type="button" data-t="${t}" onclick="var v=document.getElementById('${id}');v.currentTime=${t};v.play()" aria-label="Lompat ke langkah ${polos(label)} (${fmt(t)})">${label} <span aria-hidden="true">· ${fmt(t)}</span></button>`)
    .join("\n          ");
  return `      <!-- VIDEO-TUTORIAL:BLOK BEGIN ${v.tugas} v1 -->
      <div class="video-praktik" id="video-tutorial-${v.tugas}">
        <div class="vp-kepala"><span class="vp-ikon" aria-hidden="true">🎬</span><span class="vp-judul">Video tutorial Tugas ${v.nomor}: ${v.judul}</span><span class="vp-meta">FreeCAD · narasi · ${v.durasi}</span></div>
        <video id="${id}" controls preload="none" playsinline poster="../Video/${v.poster}" aria-label="Video tutorial pengerjaan Tugas ${v.nomor} Modul ${v.modul}">
          <source src="../Video/${v.berkas}" type="video/mp4">
          Peramban Anda tidak mendukung pemutar video.
        </video>
        <div class="vp-bab" role="group" aria-label="Lompat ke langkah">
          ${tombol}
        </div>
        <p class="vp-cat">Contoh memakai <strong>N = 0</strong>; ganti dengan N yang tertulis di soal Anda, jadi angka jawaban Anda berbeda dari angka di video. Tekan spasi untuk menjeda bila perlu menyalin langkahnya.</p>
      </div>
      <!-- VIDEO-TUTORIAL:BLOK END ${v.tugas} v1 -->
`;
}

const rxBlok = (k) => new RegExp(`[ \\t]*<!-- VIDEO-TUTORIAL:BLOK BEGIN ${k} v\\d+ -->[\\s\\S]*?<!-- VIDEO-TUTORIAL:BLOK END ${k} v\\d+ -->\\n`);

export function pasang(html, v) {
  const tanpa = html.replace(rxBlok(v.tugas), "");
  const g = tanpa.indexOf(`<div class="tugas-gambar" id="gambar-${v.tugas}">`);
  if (g < 0) throw new Error(`gambar-${v.tugas} tidak ditemukan`);
  const titik = tanpa.indexOf('\n      <div class="comp-code-wrap">', g);
  const kartuBerikut = tanpa.indexOf('class="comp-card', g);
  if (titik < 0 || (kartuBerikut >= 0 && titik > kartuBerikut)) throw new Error(`isian berkas kartu ${v.tugas} tidak ditemukan`);
  return tanpa.slice(0, titik + 1) + blok(v) + tanpa.slice(titik + 1);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  let ubah = 0;
  for (const v of VIDEO_TUTORIAL) {
    const rel = `${KURSUS}/Modul/Modul-${v.modul}.html`;
    const f = path.join(root, rel);
    const html = fs.readFileSync(f, "utf8");
    if (!html.includes('id="video-praktik-style"')) throw new Error(`${rel} belum memuat CSS video-praktik-style; jalankan node scripts/video-praktik.mjs dulu`);
    const baru = pasang(html, v);
    if (baru !== html) {
      ubah++;
      if (!periksa) fs.writeFileSync(f, baru);
      console.log(`${periksa ? "perlu diperbarui" : "diperbarui"}: ${rel} (${v.tugas})`);
    }
  }
  console.log(`${ubah} halaman ${periksa ? "perlu diperbarui" : "berubah"}`);
  if (periksa && ubah) process.exit(1);
}
