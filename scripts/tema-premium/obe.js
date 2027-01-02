/* TEMA-PREMIUM OBE: menyusun kerangka halaman Penilaian OBE seperti halaman modul. Isi, id, dan
   skrip halaman tidak diubah; elemen yang ada hanya dipindah tempat:
     - bilah atas #navTop: merek roda gigi, pemilih mode (#modebar) sebagai kapsul tab, chip peran,
       dan tombol Logout (di luar #modebar, supaya kliknya tidak dianggap memilih mode);
     - cover selebar layar dengan roda gigi; judul dua warna. */
(function () {
  var NAMA = {
    'Engineering-Mathematics': ['Matematika 4'], 'Getaran-Mekanik': ['Getaran Mekanik'],
    'Optimalisasi-dan-Automasi': ['Optimalisasi & Otomasi', 'Optimalisasi'],
    'Pemodelan-Computer-Aided-Design': ['Pemodelan CAD'],
    'Sistem-Kendali-Cerdas': ['Sistem Kendali Cerdas', 'Kendali Cerdas'],
    'Teknik-Tenaga-Listrik': ['Teknik Tenaga Listrik', 'Tenaga Listrik']
  };
  var badan = document.body, cover = document.querySelector('.doc-head'), mode = document.getElementById('modebar');
  if (!cover || !mode || document.getElementById('navTop')) return;
  function buat(tag, kelas, isi) {
    var e = document.createElement(tag);
    if (kelas) e.className = kelas;
    if (isi) e.textContent = isi;
    return e;
  }
  var judul = cover.querySelector('.doc-title'), teksJudul = judul.textContent.trim();
  var n = [teksJudul];
  decodeURIComponent(location.pathname).split('/').forEach(function (s) { if (NAMA.hasOwnProperty(s)) n = NAMA[s]; });

  var nav = buat('nav'), merek = buat('div', 'nav-brand'), s = buat('span');
  nav.id = 'navTop';
  var teks = buat('span', 'tp-brand-teks'), mk = buat('span', 'tp-brand-mk', n[0]), lbl = buat('span', 'tp-brand-lbl', 'Penilaian OBE');
  mk.setAttribute('data-pendek', n[1] || n[0]);
  lbl.setAttribute('data-pendek', 'Nilai OBE');
  s.title = n[0] + ' \u2014 Penilaian OBE';
  s.appendChild(buat('span', 'tp-brand-mod tp-brand-mod-panjang', 'OBE'));
  teks.appendChild(mk); teks.appendChild(lbl); s.appendChild(teks); merek.appendChild(s); nav.appendChild(merek);

  var peran = document.getElementById('roleChip'), keluar = document.getElementById('logoutBtn');
  nav.appendChild(mode);
  if (peran) { peran.className = 'nav-badge'; peran.style.marginLeft = ''; nav.appendChild(peran); }
  if (keluar) { keluar.className = 'nav-logout'; keluar.textContent = '🚪 Logout'; keluar.title = 'Logout'; nav.appendChild(keluar); }
  mode.className = 'nav-tabs';
  Array.prototype.slice.call(mode.children).forEach(function (x) {
    if (x.classList.contains('modebtn')) x.classList.add('nav-tab'); else x.remove();
  });
  badan.insertBefore(cover, badan.firstChild);
  badan.insertBefore(nav, cover);

  var kata = teksJudul.split(/\s+/);
  if (kata.length > 1) {
    judul.textContent = kata.shift() + ' ';
    judul.appendChild(buat('em', '', kata.join(' ')));
  }
  var g = buat('div');
  g.innerHTML = window.__tpGigi || '';
  if (g.firstChild) cover.insertBefore(g.firstChild, cover.firstChild);

  /* Ponsel: tab digulir mendatar, jadi tab yang aktif digeser ke tengah. */
  function tengahkan() {
    document.querySelectorAll('.mode.active .tabbar').forEach(function (b) {
      var a = b.querySelector('.tab.active');
      if (a) b.scrollLeft += a.getBoundingClientRect().left - b.getBoundingClientRect().left - (b.clientWidth - a.offsetWidth) / 2;
    });
  }
  var amat = new MutationObserver(tengahkan);
  document.querySelectorAll('.mode,.tab').forEach(function (x) { amat.observe(x, { attributes: true, attributeFilter: ['class'] }); });
})();
