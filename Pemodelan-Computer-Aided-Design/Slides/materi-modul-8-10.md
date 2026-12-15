---
theme: default
title: Simulasi sampai Optimasi
titleTemplate: '%s — Pemodelan CAD'
info: |
  ## Simulasi sampai Optimasi
  Ringkasan Modul 8–10, Pemodelan Computer Aided Design (CAD)
  S1 Teknik Mesin, Universitas Mercu Buana
author: Dedik Romahadi
colorSchema: dark
highlighter: shiki
lineNumbers: false
drawings:
  persist: false
transition: slide-left
# Alamat slide memakai #/N: GitHub Pages tidak punya halaman /N, jadi F5 di tengah deck dulu 404.
routerMode: hash
mdc: true
fonts:
  sans: 'Plus Jakarta Sans'
  custom: 'Outfit'
  weights: '400,500,600,700,800'
layout: none
---

<div class="cover">
  <RodaGigi class="cv-kanan" :a="24" :b="14" :sudut="145" :periode="60" />
  <RodaGigi class="cv-kiri" :a="18" :b="10" :sudut="-40" :periode="46" />
  <header class="cv-h">
    <img src="./Logo/Logo-UMB.png" alt="Universitas Mercu Buana" />
    <span><b>Universitas Mercu Buana</b>Program Studi Teknik Mesin</span>
    <em>Pemodelan CAD</em>
  </header>
  <main>
    <div class="cv-tag">Ringkasan Modul 8–10</div>
    <h1>Simulasi sampai <em>Optimasi</em></h1>
    <p>Uji di komputer, baca hasilnya, perbaiki desainnya</p>
    <div class="cv-au">Dedik Romahadi, S.T., M.Sc.</div>
  </main>
  <footer class="cv-f">
    <span>Semester Gasal 2026/2027</span>
    <button class="cam-btn" :class="{ on: camOn }" @click.stop="toggleCam" :title="camOn ? 'Matikan kamera' : 'Nyalakan kamera'">📷</button>
  </footer>
</div>

<script setup>
import { camOn, toggleCam } from './useCamera'
</script>

---
transition: fade
title: "Tiga Modul, Satu Siklus"
---

<div class="kunci">Desain yang baik lahir dari <em>tiga langkah yang diulang</em></div>

<SiklusDesain />

<div class="ket">

**CAD** *computer aided design*, menggambar dan menguji benda di komputer

</div>

---
transition: slide-left
title: "Arti Simbol · Ukuran Benda"
---

<div class="kunci">Simbol untuk <em>ukuran</em></div>

<KamusSimbol bagian="ukuran" />

---
transition: slide-left
title: "Arti Simbol · Beban, Bahan, dan Tanda"
---

<div class="kunci">Simbol untuk <em>beban, bahan, dan tanda hitung</em></div>

<KamusSimbol bagian="beban" />

---
transition: slide-left
title: "Arti Simbol · Hasil Perhitungan"
---

<div class="kunci">Simbol untuk <em>hasil</em></div>

<KamusSimbol bagian="hasil" />

---
transition: slide-left
title: "Modul 8 · Cara Kerja Simulasi"
---

<div class="kunci">Benda dipotong <em>kecil-kecil</em>, lalu dihitung satu per satu</div>

<div class="rumus">

$[K]\cdot\{u\}=\{F\}$

</div>

<LimaLangkah />

<div class="ket">

**FEM** *finite element method* (metode elemen hingga) · **mesh** kumpulan potongan · **CalculiX** mesin hitung FreeCAD<br>$[K]$ kekakuan semua potongan · $\{u\}$ pergeseran tiap titik · $\{F\}$ gaya di tiap titik

</div>

---
transition: zoom
title: "Modul 8 · Mesh"
---

<div class="kunci">Potongan makin halus, hasil <em>makin tepat</em></div>

<div class="rumus">

$e=\dfrac{|\sigma_{simulasi}-\sigma_{rumus}|}{\sigma_{rumus}}\cdot 100\%$

</div>

<MeshHalus />

<div class="ket">

$e$ selisih dari rumus · $\sigma$ tegangan, gaya dalam bahan per luas (**MPa** = megapascal). Berhenti menghaluskan saat hasilnya berubah di bawah 2–5%.

</div>

---
transition: slide-up
title: "Modul 8 · Tiga Pertanyaan"
---

<div class="kunci">Satu model bisa menjawab <em>tiga pertanyaan</em></div>

<TigaUji />

<div class="ket">

$\delta$ lendutan · $F$ gaya · $L$ panjang · $E$ kekakuan bahan · $I$ momen inersia (kekakuan bentuk) · $q$ laju kalor · $k$ daya hantar kalor · $A$ luas penampang · $\Delta T$ beda suhu · $f_1$ frekuensi alami pertama · $\beta_1$ = 1,875 · $\rho$ massa jenis

</div>

---
transition: slide-left
title: "Modul 9 · Membaca Warna"
---

<div class="kunci">Merah = <em>paling tertekan</em>, bukan otomatis rusak</div>

<div class="rumus">

$\sigma=\dfrac{6\cdot F\cdot L}{b\cdot h^2}\qquad SF=\dfrac{\sigma_y}{\sigma}\geq 2$

</div>

<BacaWarna />

<div class="ket">

$b,\ h$ lebar, tebal balok · $SF$ faktor keamanan (*safety factor*) · $\sigma_y$ batas luluh, tegangan saat bahan mulai rusak: 250 MPa untuk baja ini

</div>

---
transition: glide
title: "Modul 9 · Kuat dan Kaku"
---

<div class="kunci">Tidak patah saja <em>belum cukup</em></div>

<div class="rumus">

$\dfrac{6\cdot F\cdot L}{b\cdot h^2}\leq\dfrac{\sigma_y}{SF}\qquad \dfrac{4\cdot F\cdot L^3}{E\cdot b\cdot h^3}\leq\dfrac{L}{250}$

</div>

<KuatKaku />

<div class="ket">

Kiri syarat **kuat** (tidak rusak), kanan syarat **kaku** (tidak banyak melengkung). Coba geser ke 17 mm.

</div>

---
transition: slide-right
title: "Modul 9 · Lubang"
---

<div class="kunci">Lubang membuat gaya <em>berdesakan</em>, seperti air di sela batu</div>

<div class="rumus">

$\sigma_{maks}=K_t\cdot\sigma_{nom}\qquad \sigma_{nom}=\dfrac{F}{(W-d)\cdot t}$

</div>

<LubangAliran />

<div class="ket">

$K_t$ faktor konsentrasi tegangan · $\sigma_{nom}$ tegangan rata-rata · $W,\ t$ lebar, tebal pelat · $d$ diameter lubang

</div>

---
transition: flip
title: "Modul 9 · Tekuk"
---

<div class="kunci">Batang langsing bisa gagal <em>sebelum bahannya rusak</em></div>

<div class="rumus">

$P_{cr}=\dfrac{\pi^2\cdot E\cdot I}{(K\cdot L)^2}$

</div>

<TekukKolom />

<div class="ket">

$P_{cr}$ beban kritis tekuk · $K$ faktor tumpuan, bernilai 1 bila kedua ujung berengsel · **kN** kilonewton, setara berat sekitar 100 kg

</div>

---
transition: swirl
title: "Cek Pemahaman 1"
class: qz
---

<Quiz
  :n="1"
  q="Simulasi menunjukkan warna merah di dekat jepitan, dengan faktor keamanan 3. Apa artinya?"
  :options="['Komponen pasti patah di situ', 'Bagian itu paling tertekan, tetapi masih aman', 'Simulasinya salah dan harus diulang', 'Bahannya harus diganti']"
  :answer="1"
  explain="Merah hanya menandai nilai <b>tertinggi</b> pada gambar. Faktor keamanan 3 berarti bahannya masih sanggup menahan 3 kali tegangan itu."
/>

---
transition: slide-left
title: "Modul 10 · Fillet"
---

<div class="kunci">Bulatkan sudutnya, <em>titik merah mereda</em></div>

<div class="rumus">

$\sigma_{maks}=K_t\cdot\sigma_{nom}\qquad K_t\approx 1+0{,}5\cdot\sqrt{\dfrac{h}{r}}$

</div>

<FilletKt />

<div class="ket">

**fillet** sudut dalam yang dibulatkan · $r$ radius fillet · $h$ tinggi undakan poros (5 mm)

</div>

---
transition: zoom
title: "Modul 10 · Rusuk"
---

<div class="kunci">Rusuk tipis, <em>kekakuan melonjak</em></div>

<div class="rumus">

$\delta=\dfrac{F\cdot L^3}{3\cdot E\cdot I}\qquad I=\sum\left(I_i+A_i\cdot d_i^2\right)$

</div>

<RusukTumbuh />

<div class="ket">

$I_i,\ A_i$ momen inersia dan luas tiap bagian · $d_i$ jaraknya dari garis tengah. Makin jauh, makin kaku, seperti kertas dilipat tegak.

</div>

---
transition: slide-up
title: "Modul 10 · Lebih Ringan"
---

<div class="kunci">Sama kakunya, <em>jauh lebih ringan</em></div>

<Timbangan />

<div class="ket">

$I_x$ momen inersia profil I · $B,\ H$ lebar, tinggi profil · $t_f,\ t_w$ tebal sayap, badan · $h$ tebal balok · indeks $Al$ aluminium

</div>

---
transition: glide
title: "Modul 10 · Model Parametrik"
---

<div class="kunci">Ubah <em>satu angka</em>, seluruh model ikut berubah</div>

<div class="rumus">

$h_{perlu}=\sqrt{\dfrac{6\cdot F\cdot L}{b\cdot\sigma_{izin}}}$

</div>

<SatuSel />

<div class="ket">

**parametrik** ukuran model diikat ke tabel Spreadsheet · $h_{perlu}$ tebal minimum (21,5 mm) · $\sigma_{izin}=\sigma_y:SF$ tegangan yang dibolehkan

</div>

---
transition: swirl
title: "Cek Pemahaman 2"
class: qz
---

<Quiz
  :n="2"
  q="Sebuah pelat sudah kuat, tetapi terlalu banyak melengkung. Perbaikan mana yang paling hemat bahan?"
  :options="['Menambah rusuk', 'Menebalkan seluruh pelat', 'Membuat lubang', 'Memperhalus mesh']"
  :answer="0"
  explain="Rusuk 30 mm membuat pelat contoh <b>22 kali</b> lebih kaku dengan tambahan massa 32%. Menebalkan pelat dua kali hanya 8 kali lebih kaku, massanya naik 100%."
/>

---
transition: fade
title: "Ingat Tiga Ini"
class: akhir
---

<div class="kunci">Uji, baca, perbaiki, <em>ulangi</em></div>

<div class="tiga">
  <div><i>1</i><b>Uji</b><span>Potong jadi mesh, beri tumpuan dan beban, lalu hitung</span></div>
  <div><i>2</i><b>Baca</b><span>Cari titik merah, cek kuat, kaku, dan tekuk</span></div>
  <div><i>3</i><b>Perbaiki</b><span>Fillet, rusuk, bentuk, atau bahan, satu per satu</span></div>
</div>

<div class="tutup"><RodaGigi :a="18" :b="10" :sudut="-12" :periode="30" /><span>Terima kasih</span></div>
