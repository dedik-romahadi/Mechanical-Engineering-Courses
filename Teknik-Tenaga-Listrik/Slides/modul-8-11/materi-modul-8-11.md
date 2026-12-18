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

<DataContoh :pecah="2" :isi="['@P = 300@ MW (PLTU)', '@\\cos\\varphi = 0{,}9@', 'panjang 120 km', '@R = 9{,}6\\ \\Omega@ tiap fasa']" />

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

<DataContoh :isi="['@w = 9@ N/m', '@L = 350@ m', '@T = 25@ kN (30 °C) → 21 kN (75 °C)', 'tinggi tiang 30 m']" />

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

<DataContoh :isi="['@m = 0{,}87@', '@\\delta = 1@', '@r = 1{,}05@ cm', '@D = 500@ cm', 'jarak kawat berkas 40 cm']" />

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

<div class="qa">
<QuizAnim jenis="rugi" />
<Quiz
  :n="1"
  q="Daya dan kawatnya sama, tetapi tegangan transmisi dinaikkan dua kali lipat. Rugi daya saluran menjadi …"
  :options="['Setengahnya', 'Seperempatnya', 'Tetap', 'Dua kali lipat']"
  :answer="1"
  explain="Rugi sebanding dengan 1/V<sub>L</sub><sup>2</sup>, jadi tegangan 2 kali membuat rugi tinggal <b>¼</b>. Contoh: 150 kV rugi 47,4 MW, 500 kV hanya 4,3 MW."
/>
</div>

---
transition: swirl
title: "Cek Pemahaman 2"
class: qz
---

<div class="qa">
<QuizAnim jenis="berkas" />
<Quiz
  :n="2"
  q="Mengapa SUTET 275 kV dan 500 kV memakai kawat berkas, bukan satu kawat besar?"
  :options="['Agar kawat lebih ringan dipasang', 'Agar tegangan kritis korona naik dan korona hilang', 'Agar resistansi kawat naik', 'Agar andongan nol']"
  :answer="1"
  explain="Berkas memperbesar jari-jari efektif kawat, sehingga <b>tegangan kritis korona V<sub>c</sub> naik</b>. Contoh modul: tunggal 118,8 kV berkorona pada 275 kV, berkas 2 naik menjadi 672,8 kV."
/>
</div>

---
transition: slide-left
title: "Modul 9 · Parameter dari Geometri"
---

<div class="kunci"><em>Jarak dan ukuran kawat</em> menentukan L dan C</div>

<div class="rumus">

$L=0{,}2\cdot\ln\dfrac{\text{GMD}}{\text{GMR}}\ \text{mH/km}\qquad C=\dfrac{0{,}05563}{\ln(\text{GMD}/r)}\ \mu\text{F/km}$

<DataContoh :pecah="1" :isi="['ACSR 240, @r = 1{,}09@ cm', 'berkas: jarak 40 cm', '@V_L = 150@ kV']" />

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

<DataContoh :isi="['ACSR 240', '@V_L = 150@ kV', '@C = 8{,}50@ nF/km', 'frekuensi 50 Hz']" />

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

<DataContoh :isi="['ACSR 240, @V_L = 150@ kV', '@Z_c = 400\\ \\Omega@', '@\\text{SIL} = 56{,}3@ MW', 'panjang 400 km, tanpa rugi', '@\\mathbf{V}_S@ tetap, beban @\\cos\\varphi = 1@']" />

</div>

<ProfilSIL />

<div class="ket">

Di bawah SIL, C menghasilkan Q lebih banyak daripada yang diserap L; di atas SIL sebaliknya.

</div>

---
transition: swirl
title: "Cek Pemahaman 3"
class: qz
---

<div class="qa">
<QuizAnim jenis="sil" />
<Quiz
  :n="3"
  q="Saluran transmisi panjang dibebani tepat sebesar SIL. Bagaimana profil tegangannya?"
  :options="['Naik ke ujung terima', 'Turun ke ujung terima', 'Rata dari ujung ke ujung', 'Nol di tengah saluran']"
  :answer="2"
  explain="Pada beban = SIL, daya reaktif yang dihasilkan C <b>sama</b> dengan yang diserap L, sehingga besar tegangan sama di sepanjang saluran."
/>
</div>

---
transition: swirl
title: "Cek Pemahaman 4"
class: qz
---

<div class="qa">
<QuizAnim jenis="ferranti" />
<Quiz
  :n="4"
  q="Saluran 400 km diberi tegangan di ujung kirim, tetapi ujung terima belum dibebani. Tegangan ujung terima menjadi …"
  :options="['Lebih tinggi dari ujung kirim', 'Lebih rendah dari ujung kirim', 'Sama dengan ujung kirim', 'Nol karena tidak ada beban']"
  :answer="0"
  explain="Kapasitansi saluran tetap mengalirkan arus pengisian walau beban nol, sehingga tegangan ujung terima <b>naik sekitar 9,9 %</b>. Inilah efek Ferranti; penangkalnya reaktor shunt."
/>
</div>

---
transition: slide-left
title: "Modul 10 · Kapasitor Shunt"
---

<div class="kunci">Kapasitor memasok Q di tempat, <em>arus penyulang turun</em></div>

<div class="rumus">

$Q_C=P\cdot(\tan\varphi_1-\tan\varphi_2)\qquad I_2=I_1\cdot\dfrac{\cos\varphi_1}{\cos\varphi_2}$

<DataContoh :pecah="2" :isi="['@P = 4@ MW di ujung', '@\\cos\\varphi_1 = 0{,}8@', '@V_L = 20@ kV', '@R = 3{,}2\\ \\Omega@ penyulang']" />

</div>

<SegitigaDaya />

<div class="ket">

$P$ tetap. Dari 0,95 ke 1,0 hematnya kecil, jadi sasaran praktis 0,90–0,95. **M** motor

</div>

---
transition: zoom
title: "Modul 10 · Aturan Dua Pertiga"
---

<div class="kunci">Satu kapasitor: <em>⅔ ukuran, di ⅔ panjang</em></div>

<div class="rumus">

$Q_C=\tfrac{2}{3}\cdot Q_{beban}\ \text{pada}\ \tfrac{2}{3}\cdot\ell\ \Rightarrow\ \text{rugi reaktif turun}\ \tfrac{8}{9}$

<DataContoh :pecah="1" :isi="['beban reaktif merata sepanjang @\\ell@', '@Q_{beban} = 1@ dan @\\ell = 1@ (per satuan)']" />

</div>

<DuaPertiga />

<div class="ket">

Luas kuning menggambarkan arus reaktif yang masih mengalir; coba pasang di ujung atau penuh 100 %.

</div>

---
transition: slide-left
title: "Modul 10 · Regulator Tegangan"
---

<div class="kunci">Regulator <em>menggeser tegangan</em>, bukan mengurangi rugi</div>

<div class="rumus">

$V_{out}=V_{in}\cdot(1+0{,}00625\cdot n),\quad n=-16\ldots+16$

<DataContoh :pecah="1" :isi="['penyulang 20 kV, @\\ell = 12@ km', 'rel 19,4 kV dan ujung 18,9 kV pada @n = 0@']" />

</div>

<Regulator />

<div class="ket">

Batas wajar ±5 % dari 20 kV. Kapasitor untuk Q dan rugi, regulator untuk profil tegangan; keduanya saling melengkapi.

</div>

---
transition: swirl
title: "Cek Pemahaman 5"
class: qz
---

<div class="qa">
<QuizAnim jenis="duapertiga" />
<Quiz
  :n="5"
  q="Beban reaktif tersebar merata sepanjang penyulang. Di mana satu kapasitor paling banyak mengurangi rugi?"
  :options="['Di rel gardu, ukuran penuh', 'Di ujung penyulang, ukuran penuh', '⅔ ukuran, di ⅔ panjang penyulang', '½ ukuran, di tengah penyulang']"
  :answer="2"
  explain="Aturan dua pertiga memberi pengurangan rugi reaktif terbesar, <b>8/9 atau 88,9 %</b>. Di ujung atau berukuran penuh hanya 66,7 %; di rel gardu rugi penyulang tidak berkurang."
/>
</div>

---
transition: swirl
title: "Cek Pemahaman 6"
class: qz
---

<div class="qa">
<QuizAnim jenis="segitiga" />
<Quiz
  :n="6"
  q="Kapasitor dipasang untuk memperbaiki cos φ dari 0,8 menjadi 0,95. Besaran mana yang tidak berubah?"
  :options="['Arus penyulang', 'Daya aktif P', 'Daya semu S', 'Rugi penyulang']"
  :answer="1"
  explain="Kapasitor hanya memasok daya reaktif Q. <b>Daya aktif P tetap</b>, sedangkan Q, S, arus, dan rugi turun. Contoh modul: arus 144,3 A menjadi 121,5 A."
/>
</div>

---
transition: slide-left
title: "Modul 11 · Dua Tingkat Tegangan"
---

<div class="kunci">Jauh pakai 20 kV, <em>dekat rumah baru 400 V</em></div>

<div class="rumus">

$S=\sqrt{3}\cdot V_L\cdot I$

<DataContoh :isi="['gardu 250 kVA', 'JTM @V_L = 20@ kV', 'JTR @V_L = 400@ V']" />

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

<DataContoh :pecah="2" :isi="['@d = 1{,}3@ kW (rumah 1300 VA)', '@F_{krg} = 2{,}0@', '@\\cos\\varphi = 0{,}9@', 'trafo standar 25–250 kVA']" />

</div>

<FaktorBeban />

<div class="ket">

Trafo dipilih dari puncak serempak, bukan daya terpasang.

</div>

---
transition: slide-left
title: "Modul 11 · Keandalan"
---

<div class="kunci">Loop memulihkan <em>lebih banyak rumah, lebih cepat</em></div>

<div class="rumus">

$\text{SAIFI}=\dfrac{\sum N_i}{N}\qquad \text{SAIDI}=\dfrac{\sum N_i\cdot t_i}{N}$

<DataContoh :isi="['4 seksi × 6 rumah, @N = 24@', 'gangguan di seksi 2']" />

</div>

<Keandalan />

<div class="ket">

**PMT** pemutus tenaga · **NO** *normally open*, saklar yang biasanya terbuka. SAIFI hanya turun bila gangguannya dicegah.

</div>

---
transition: swirl
title: "Cek Pemahaman 7"
class: qz
---

<div class="qa">
<QuizAnim jenis="trafo" />
<Quiz
  :n="7"
  q="Gardu memasok 80 rumah, masing-masing 1300 VA. Ukuran trafo ditentukan oleh …"
  :options="['Jumlah daya terpasang, 80 × 1300 VA', 'Energi listrik sebulan', 'Puncak serempak semua rumah', 'Jumlah rumah saja']"
  :answer="2"
  explain="Tidak semua rumah mencapai puncak bersamaan. Dengan faktor keragaman 2,0, <b>puncak serempak</b> 52 kW atau 57,8 kVA, jadi trafo 100 kVA cukup, bukan 104 kVA terpasang."
/>
</div>
---
transition: swirl
title: "Cek Pemahaman 8"
class: qz
---

<div class="qa">
<QuizAnim jenis="loop" />
<Quiz
  :n="8"
  q="Penyulang radial diubah menjadi loop dengan titik NO. Indeks mana yang membaik?"
  :options="['SAIFI turun, SAIDI tetap', 'SAIDI turun, SAIFI tetap', 'Keduanya tetap', 'Keduanya naik']"
  :answer="1"
  explain="Semua pelanggan tetap sempat padam saat PMT trip, jadi <b>SAIFI tetap</b>. Hilir cepat dipulihkan dari arah lain, jadi <b>SAIDI turun</b>."
/>
</div>

---
transition: fade
title: "Ingat Empat Ini"
class: akhir
---

<div class="kunci">Kirim, modelkan, kompensasi, <em>bagi</em></div>

<Penutup />
