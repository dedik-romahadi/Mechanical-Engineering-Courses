/* TEMA-PREMIUM ADMIN: kerangka enam alat Admin/ seperti halaman modul. Isi, id, dan skrip halaman
   tidak diubah; h1 dan .sub hanya dipindah dari .wrap ke cover selebar layar, emoji judul pindah
   ke label di atasnya, dan bilah atas #navTop bermerek roda gigi ditambahkan. */
(function () {
  var NAMA = {
    'analyze-victims': 'Analisis Korban', 'berkas-tugas': 'Berkas Tugas CAD', 'recompute-obe-score': 'Recompute Exam',
    'rescale-deadline': 'Rescale Penalti', 'reset-soal': 'Reset Soal', 'verify-export-code': 'Verifikasi Kode'
  };
  var wrap = document.querySelector('.wrap'), h1 = wrap && wrap.querySelector('h1'), sub = wrap && wrap.querySelector('.sub');
  if (!h1 || !sub || document.getElementById('navTop')) return;
  function buat(tag, kelas, isi) {
    var e = document.createElement(tag);
    if (kelas) e.className = kelas;
    if (isi) e.textContent = isi;
    return e;
  }
  var berkas = location.pathname.split('/').pop().replace(/\.html$/, '');
  var kata = h1.textContent.trim().split(/\s+/), emoji = '';
  if (!/[A-Za-z]/.test(kata[0])) emoji = kata.shift() + ' ';
  var nama = NAMA.hasOwnProperty(berkas) ? NAMA[berkas] : kata.join(' ');

  var nav = buat('nav'), merek = buat('div', 'nav-brand'), s = buat('span'), teks = buat('span', 'tp-brand-teks');
  nav.id = 'navTop';
  var mk = buat('span', 'tp-brand-mk', nama), lbl = buat('span', 'tp-brand-lbl', 'Alat Admin');
  mk.setAttribute('data-pendek', nama);
  lbl.setAttribute('data-pendek', 'Alat Admin');
  s.appendChild(buat('span', 'tp-brand-mod tp-brand-mod-panjang', 'ADM'));
  teks.appendChild(mk); teks.appendChild(lbl); s.appendChild(teks); merek.appendChild(s); nav.appendChild(merek);

  var cover = buat('header', 'doc-head'), g = buat('div');
  g.innerHTML = window.__tpGigi || '';
  if (g.firstChild) cover.appendChild(g.firstChild);
  cover.appendChild(buat('div', 'doc-eyebrow', emoji + 'Alat Admin'));
  h1.textContent = kata.shift() + ' ';
  h1.appendChild(buat('em', '', kata.join(' ')));
  cover.appendChild(h1);
  cover.appendChild(sub);
  document.body.insertBefore(cover, wrap);
  document.body.insertBefore(nav, cover);
  if (document.getElementById('tabelWrap') || document.getElementById('tbl')) wrap.classList.add('tp-lebar');
})();
