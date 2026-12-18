---
theme: default
title: Transmisi sampai Distribusi
titleTemplate: '%s — Teknik Tenaga Listrik'
info: |
  ## Transmisi sampai Distribusi
  Ringkasan Modul 8–11, Teknik Tenaga Listrik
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

<Sampul />

---
transition: slide-left
title: "Arti Simbol · Transmisi"
---

<div class="kunci">Simbol untuk <em>saluran transmisi</em> (Modul 8–9)</div>

<KamusSimbol bagian="transmisi" />

---
transition: slide-left
title: "Arti Simbol · Distribusi"
---

<div class="kunci">Simbol untuk <em>kompensasi dan distribusi</em> (Modul 10–11)</div>

<KamusSimbol bagian="distribusi" />

---
transition: slide-left
title: "Modul 8 · Tegangan Tinggi"
---

<div class="kunci">Naikkan tegangan, <em>rugi turun kuadratnya</em></div>

<div class="rumus">

$I=\dfrac{P}{\sqrt{3}\cdot V_L\cdot\cos\varphi}\qquad P_{rugi}=3\cdot I^2\cdot R\ \propto\ \dfrac{1}{V_L^2}$

</div>

<RugiTegangan />

<div class="ket">

**SUTT** saluran udara tegangan tinggi, 70–150 kV · **SUTET** saluran udara tegangan ekstra tinggi, 275–500 kV · $\propto$ sebanding dengan

</div>

---
transition: zoom
title: "Modul 8 · Andongan"
---

<div class="kunci">Kawat panas <em>memuai dan makin melengkung</em></div>

<div class="rumus">

$S=\dfrac{w\cdot L^2}{8\cdot T}$

</div>

<Andongan />

<div class="ket">

Jarak bebas ke tanah dihitung pada **suhu tertinggi**, saat andongan paling dalam. Garis abu adalah kawat saat 30 °C.

</div>

---
transition: slide-left
title: "Modul 8 · Korona"
---

<div class="kunci">Udara di sekitar kawat bisa <em>ikut menghantar</em></div>

<div class="rumus">

$V_c=21{,}1\cdot m\cdot\delta\cdot r\cdot\ln\dfrac{D}{r}$

</div>

<Korona />

<div class="ket">

Bandingkan $V_c$ dengan tegangan fasa $V_L/\sqrt{3}$. Kawat berkas menaikkan $V_c$, karena itu SUTET selalu memakai berkas.

</div>

---
transition: swirl
title: "Cek Pemahaman 1"
class: qz
---

<Quiz
  :n="1"
  q="Daya dan kawatnya sama, tetapi tegangan transmisi dinaikkan dua kali lipat. Rugi daya saluran menjadi …"
  :options="['Setengahnya', 'Seperempatnya', 'Tetap', 'Dua kali lipat']"
  :answer="1"
  explain="Rugi sebanding dengan 1/V<sub>L</sub><sup>2</sup>, jadi tegangan 2 kali membuat rugi tinggal <b>¼</b>. Contoh: 150 kV rugi 47,4 MW, 500 kV hanya 4,3 MW."
/>

---
transition: slide-left
title: "Modul 9 · Parameter dari Geometri"
---

<div class="kunci"><em>Jarak dan ukuran kawat</em> menentukan L dan C</div>

<div class="rumus">

$L=0{,}2\cdot\ln\dfrac{\text{GMD}}{\text{GMR}}\ \text{mH/km}\qquad C=\dfrac{0{,}05563}{\ln(\text{GMD}/r)}\ \mu\text{F/km}$

</div>

<Parameter />

<div class="ket">

Kawat berkas berperilaku seperti satu kawat yang lebih gemuk: L turun, C naik, beban alami naik.

</div>

---
transition: flip
title: "Modul 9 · Model π"
---

<div class="kunci">Makin panjang saluran, <em>makin perlu C</em></div>

<div class="rumus">

$\mathbf{V}_S=\left(1+\dfrac{Y\cdot Z}{2}\right)\cdot\mathbf{V}_R+Z\cdot\mathbf{I}_R$

</div>

<ModelPanjang />

<div class="ket">

Pendek < 80 km, menengah 80–250 km, panjang > 250 km. **Efek Ferranti**: tegangan ujung terima naik saat beban ringan.

</div>

---
transition: slide-left
title: "Modul 9 · Beban Alami"
---

<div class="kunci">Beban sama dengan SIL, <em>tegangan rata</em> dari ujung ke ujung</div>

<div class="rumus">

$\text{SIL}=\dfrac{V_L^2}{Z_c}$

</div>

<ProfilSIL />

<div class="ket">

Saluran 400 km. Di bawah SIL, C menghasilkan Q lebih banyak daripada yang diserap L; di atas SIL sebaliknya.

</div>

---
transition: swirl
title: "Cek Pemahaman 2"
class: qz
---

<Quiz
  :n="2"
  q="Saluran transmisi panjang dibebani tepat sebesar SIL. Bagaimana profil tegangannya?"
  :options="['Naik ke ujung terima', 'Turun ke ujung terima', 'Rata dari ujung ke ujung', 'Nol di tengah saluran']"
  :answer="2"
  explain="Pada beban = SIL, daya reaktif yang dihasilkan C <b>sama</b> dengan yang diserap L, sehingga besar tegangan sama di sepanjang saluran."
/>

---
transition: slide-left
title: "Modul 10 · Kapasitor Shunt"
---

<div class="kunci">Kapasitor memasok Q di tempat, <em>arus penyulang turun</em></div>

<div class="rumus">

$Q_C=P\cdot(\tan\varphi_1-\tan\varphi_2)\qquad I_2=I_1\cdot\dfrac{\cos\varphi_1}{\cos\varphi_2}$

</div>

<SegitigaDaya />

<div class="ket">

Beban 4 MW di ujung penyulang 20 kV; $P$ tetap. Dari 0,95 ke 1,0 hematnya kecil, jadi sasaran praktis 0,90–0,95. **M** motor

</div>

---
transition: zoom
title: "Modul 10 · Aturan Dua Pertiga"
---

<div class="kunci">Satu kapasitor: <em>⅔ ukuran, di ⅔ panjang</em></div>

<div class="rumus">

$Q_C=\tfrac{2}{3}\cdot Q_{beban}\ \text{pada}\ \tfrac{2}{3}\cdot\ell\ \Rightarrow\ \text{rugi reaktif turun}\ \tfrac{8}{9}$

</div>

<DuaPertiga />

<div class="ket">

Berlaku untuk beban merata. Luas kuning menggambarkan arus reaktif yang masih mengalir; coba pasang di ujung atau penuh 100 %.

</div>

---
transition: slide-left
title: "Modul 10 · Regulator Tegangan"
---

<div class="kunci">Regulator <em>menggeser tegangan</em>, bukan mengurangi rugi</div>

<div class="rumus">

$V_{out}=V_{in}\cdot(1+0{,}00625\cdot n),\quad n=-16\ldots+16$

</div>

<Regulator />

<div class="ket">

Batas wajar ±5 % dari 20 kV. Kapasitor untuk Q dan rugi, regulator untuk profil tegangan; keduanya saling melengkapi.

</div>

---
transition: swirl
title: "Cek Pemahaman 3"
class: qz
---

<Quiz
  :n="3"
  q="Beban reaktif tersebar merata sepanjang penyulang. Di mana satu kapasitor paling banyak mengurangi rugi?"
  :options="['Di rel gardu, ukuran penuh', 'Di ujung penyulang, ukuran penuh', '⅔ ukuran, di ⅔ panjang penyulang', '½ ukuran, di tengah penyulang']"
  :answer="2"
  explain="Aturan dua pertiga memberi pengurangan rugi reaktif terbesar, <b>8/9 atau 88,9 %</b>. Di ujung atau berukuran penuh hanya 66,7 %; di rel gardu rugi penyulang tidak berkurang."
/>

---
transition: slide-left
title: "Modul 11 · Dua Tingkat Tegangan"
---

<div class="kunci">Jauh pakai 20 kV, <em>dekat rumah baru 400 V</em></div>

<div class="rumus">

$S=\sqrt{3}\cdot V_L\cdot I$

</div>

<DuaTingkat />

<div class="ket">

**GI** gardu induk · **JTM** jaringan tegangan menengah · **JTR** jaringan tegangan rendah, 380/220 V. Arus JTR besar, jadi JTR dibuat pendek.

</div>

---
transition: flip
title: "Modul 11 · Memilih Trafo"
---

<div class="kunci">Tidak semua rumah <em>puncak bersamaan</em></div>

<div class="rumus">

$P_{serempak}=\dfrac{n\cdot d}{F_{krg}}\qquad S_{gardu}=\dfrac{P_{serempak}}{\cos\varphi}$

</div>

<FaktorBeban />

<div class="ket">

Rumah 1300 VA: $d=1{,}3$ kW, $F_{krg}=2{,}0$, $\cos\varphi=0{,}9$. Trafo dipilih dari puncak serempak, bukan daya terpasang.

</div>

---
transition: slide-left
title: "Modul 11 · Keandalan"
---

<div class="kunci">Loop memulihkan <em>lebih banyak rumah, lebih cepat</em></div>

<div class="rumus">

$\text{SAIFI}=\dfrac{\sum N_i}{N}\qquad \text{SAIDI}=\dfrac{\sum N_i\cdot t_i}{N}$

</div>

<Keandalan />

<div class="ket">

**PMT** pemutus tenaga · **NO** *normally open*, saklar yang biasanya terbuka. SAIFI hanya turun bila gangguannya dicegah.

</div>

---
transition: swirl
title: "Cek Pemahaman 4"
class: qz
---

<Quiz
  :n="4"
  q="Penyulang radial diubah menjadi loop dengan titik NO. Indeks mana yang membaik?"
  :options="['SAIFI turun, SAIDI tetap', 'SAIDI turun, SAIFI tetap', 'Keduanya tetap', 'Keduanya naik']"
  :answer="1"
  explain="Semua pelanggan tetap sempat padam saat PMT trip, jadi <b>SAIFI tetap</b>. Hilir cepat dipulihkan dari arah lain, jadi <b>SAIDI turun</b>."
/>

---
transition: fade
title: "Ingat Empat Ini"
class: akhir
---

<div class="kunci">Kirim, modelkan, kompensasi, <em>bagi</em></div>

<Penutup />
