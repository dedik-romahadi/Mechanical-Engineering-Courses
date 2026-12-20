/* TEMA-PREMIUM: (1) emoji berwarna -> ikon garis satu warna (font Noto Emoji),
   (2) teks terang di atas latar kuning -> hitam, (3) teks < 12 px -> 12 px.
   Bekerja bertahap: hanya subpohon yang berubah yang diproses ulang. */
(function () {
  var RX = /\p{Extended_Pictographic}(?:️|‍\p{Extended_Pictographic}|[\u{1F3FB}-\u{1F3FF}])*/gu;
  var LEWATI = { SCRIPT: 1, STYLE: 1, TEXTAREA: 1, INPUT: 1, NOSCRIPT: 1, OPTION: 1 };
  var SATU = /rgba?\((\d+), (\d+), (\d+)(?:, ([\d.]+))?\)/;
  var SEMUA = /rgba?\((\d+), (\d+), (\d+)(?:, ([\d.]+))?\)/g;
  function kuning(r, g, b) { return r > 200 && g > 160 && b < 120; }

  /* Latar efektif: warna latar pekat, atau gradien yang semua warnanya kuning pekat. */
  var cache = new Map();
  function latar(el) {
    if (cache.has(el)) return cache.get(el);
    var hasil = null, cs = getComputedStyle(el);
    var m = cs.backgroundColor.match(SATU);
    if (m && (m[4] === undefined || +m[4] > 0.5)) hasil = kuning(+m[1], +m[2], +m[3]);
    else if (cs.backgroundImage.indexOf('linear-gradient') === 0 &&
             cs.webkitBackgroundClip !== 'text' && cs.backgroundClip !== 'text' &&
             cs.backgroundImage.indexOf('), linear') < 0) {
      var w = cs.backgroundImage.match(SEMUA) || [], semua = w.length > 0;
      for (var i = 0; i < w.length; i++) {
        var k = w[i].match(SATU);
        if (!(k[4] === undefined || +k[4] > 0.5) || !kuning(+k[1], +k[2], +k[3])) { semua = false; break; }
      }
      if (semua) hasil = true;
    }
    if (hasil === null) hasil = el.parentElement && el.parentElement !== document.documentElement ? latar(el.parentElement) : false;
    cache.set(el, hasil);
    return hasil;
  }

  function bungkus(akar) {
    var w = document.createTreeWalker(akar, NodeFilter.SHOW_TEXT, {
      acceptNode: function (n) {
        var p = n.parentElement;
        if (!p || LEWATI[p.tagName] || p.closest('svg,.tp-emoji,[contenteditable="true"]')) return NodeFilter.FILTER_REJECT;
        RX.lastIndex = 0;
        return RX.test(n.nodeValue) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
      }
    });
    var daftar = [];
    while (w.nextNode()) daftar.push(w.currentNode);
    daftar.forEach(function (n) {
      var teks = n.nodeValue, frag = document.createDocumentFragment(), akhir = 0, m;
      RX.lastIndex = 0;
      while ((m = RX.exec(teks))) {
        if (m.index > akhir) frag.appendChild(document.createTextNode(teks.slice(akhir, m.index)));
        var s = document.createElement('span');
        s.className = 'tp-emoji';
        s.textContent = m[0];
        frag.appendChild(s);
        akhir = m.index + m[0].length;
      }
      if (akhir < teks.length) frag.appendChild(document.createTextNode(teks.slice(akhir)));
      n.parentNode.replaceChild(frag, n);
    });
  }

  /* Warna ikon, kontras teks, dan ukuran minimum untuk satu subpohon. */
  function rapikan(akar) {
    var semua = akar.querySelectorAll ? akar.querySelectorAll('*') : [];
    for (var i = -1; i < semua.length; i++) {
      var el = i < 0 ? akar : semua[i];
      if (!el.classList || LEWATI[el.tagName] || el.closest('svg')) continue;
      if (el.classList.contains('tp-emoji')) { el.classList.toggle('tp-emoji-gelap', latar(el)); continue; }
      var adaTeks = false;
      for (var n = el.firstChild; n; n = n.nextSibling) if (n.nodeType === 3 && n.nodeValue.trim()) { adaTeks = true; break; }
      if (!adaTeks) continue;
      var cs = getComputedStyle(el);
      if (latar(el)) {
        if (cs.webkitBackgroundClip === 'text' || cs.backgroundClip === 'text') el.classList.add('tp-teks-gelap');
        else {
          var c = (cs.color.match(/\d+/g) || [0, 0, 0]).map(Number);
          if (0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2] > 140) el.classList.add('tp-teks-gelap');
        }
      } else if (el.classList.contains('tp-teks-gelap')) el.classList.remove('tp-teks-gelap');
      if (!el.classList.contains('tp-min') && parseFloat(cs.fontSize) < 12 &&
          !el.closest('.katex,math,sup,sub')) el.classList.add('tp-min');
    }
  }

  /* Merek bilah atas "NAMA // KODE" menjadi logo: lambang roda gigi kuning berisi kode
     (.tp-brand-mod, bertitik hidup) dan wordmark dua baris: nama mata kuliah (.tp-brand-mk) dan
     label kode (.tp-brand-lbl). Nama diambil dari folder mata kuliah di alamat halaman. */
  var NAMA_MK = {
    'Engineering-Mathematics': 'Matematika 4', 'Getaran-Mekanik': 'Getaran Mekanik',
    'Optimalisasi-dan-Automasi': 'Optimalisasi & Otomasi', 'Pemodelan-Computer-Aided-Design': 'Pemodelan CAD',
    'Sistem-Kendali-Cerdas': 'Sistem Kendali Cerdas', 'Teknik-Tenaga-Listrik': 'Teknik Tenaga Listrik'
  };
  /* Nama dan label pendek untuk ponsel (dipakai CSS lewat data-pendek). */
  var NAMA_PENDEK = {
    'Teknik Tenaga Listrik': 'Tenaga Listrik', 'Optimalisasi & Otomasi': 'Optimalisasi',
    'Sistem Kendali Cerdas': 'Kendali Cerdas'
  };
  function labelPendek(k) {
    if (k === 'UTS') return 'Ujian Tengah';
    if (k === 'UAS') return 'Ujian Akhir';
    return labelKode(k);
  }
  function namaMK(cadangan) {
    var seg = decodeURIComponent(location.pathname).split('/');
    for (var k = 0; k < seg.length; k++) if (NAMA_MK.hasOwnProperty(seg[k])) return NAMA_MK[seg[k]];
    return cadangan;
  }
  function labelKode(k) {
    var m = /^M(\d+)$/.exec(k);
    if (m) return 'Modul ' + m[1];
    if (k === 'UTS') return 'Ujian Tengah Semester';
    if (k === 'UAS') return 'Ujian Akhir Semester';
    return k;
  }
  function merek() {
    var s = document.querySelector('#navTop .nav-brand > span:not(.pulse)');
    if (!s || s.querySelector('.tp-brand-mod')) return;
    var t = s.textContent, i = t.lastIndexOf('//');
    if (i < 0) return;
    var kode = t.slice(i + 2).trim(), nama = t.slice(0, i).trim();
    if (!kode) return;
    /* Kode diseragamkan (keputusan dosen 20 Des 2026): P1 (Pertemuan) ditampilkan M1 (Modul) seperti
       mata kuliah lain. Teks sumber "NAMA // P1" tidak diubah karena dibaca skrip lain. */
    kode = kode.replace(/^P(\d+)$/, 'M$1');
    var buat = function (kelas, isi) {
      var e = document.createElement('span');
      e.className = kelas;
      if (isi) e.textContent = isi;
      return e;
    };
    var ubin = buat('tp-brand-mod', kode);
    if (kode.length > 2) ubin.classList.add('tp-brand-mod-panjang');
    var mk = namaMK(nama), teks = buat('tp-brand-teks');
    var eMk = buat('tp-brand-mk', mk), eLbl = buat('tp-brand-lbl', labelKode(kode));
    eMk.setAttribute('data-pendek', NAMA_PENDEK[mk] || mk);
    eLbl.setAttribute('data-pendek', labelPendek(kode));
    teks.appendChild(eMk);
    teks.appendChild(eLbl);
    s.textContent = '';
    s.title = mk + ' \u2014 ' + labelKode(kode);
    s.appendChild(ubin);
    s.appendChild(teks);
  }

  /* Label tab dua kata atau lebih (Setup Python, Pembagian Kelompok, Setup FreeCAD) ditulis dua
     baris supaya hemat tempat (permintaan dosen 20 Des 2026): kata pertama, lalu sisanya. */
  function tabDuaBaris() {
    var tab = document.querySelectorAll('#navTop :is(#tab-setup,#tab-kelompok,#tab-python)');
    for (var i = 0; i < tab.length; i++) {
      var t = tab[i];
      if (t.querySelector('.tp-tab-dua')) continue;
      var simpul = [];
      for (var c = t.firstChild; c; c = c.nextSibling) if (c.nodeType === 3 && c.nodeValue.trim()) simpul.push(c);
      if (simpul.length !== 1) continue;
      var kata = simpul[0].nodeValue.trim().split(/\s+/);
      var emoji = /^[^A-Za-z0-9]+$/.test(kata[0]) ? kata.shift() + ' ' : '';
      if (kata.length < 2) continue;
      var w = document.createElement('span');
      w.className = 'tp-tab-dua';
      w.appendChild(document.createTextNode(kata[0]));
      w.appendChild(document.createElement('br'));
      w.appendChild(document.createTextNode(kata.slice(1).join(' ')));
      simpul[0].nodeValue = emoji;
      t.insertBefore(w, simpul[0].nextSibling);
      if (!t.title) t.title = kata.join(' ');
    }
  }

  /* Tab bilah atas yang meluap (layar sempit) digulir: tepi yang masih menyimpan tab dipudarkan
     (.tp-gulir-kiri / .tp-gulir-kanan), hanya saat memang ada yang tersembunyi. */
  function tepiTab() {
    var t = document.querySelector('#navTop .nav-tabs');
    if (!t) return;
    var f = function () {
      t.classList.toggle('tp-gulir-kiri', t.scrollLeft > 2);
      t.classList.toggle('tp-gulir-kanan', t.scrollLeft + t.clientWidth < t.scrollWidth - 2);
    };
    f();
    t.addEventListener('scroll', f, { passive: true });
    window.addEventListener('resize', f);
    if (window.ResizeObserver) new ResizeObserver(f).observe(t);
    new MutationObserver(f).observe(t, { attributes: true, subtree: true, childList: true, attributeFilter: ['style', 'class'] });
  }

  function proses(akar) { bungkus(akar); rapikan(akar); }

  var antre = new Set(), tunggu = null;
  function jadwal(el) {
    if (!el || el.nodeType !== 1) return;
    antre.add(el);
    if (tunggu) return;
    tunggu = setTimeout(function () {
      tunggu = null;
      cache = new Map();
      var daftar = Array.from(antre);
      antre.clear();
      /* Buang simpul yang sudah tercakup leluhurnya atau sudah lepas dari dokumen. */
      daftar = daftar.filter(function (a) {
        if (!a.isConnected) return false;
        for (var j = 0; j < daftar.length; j++) if (daftar[j] !== a && daftar[j].contains(a)) return false;
        return true;
      });
      if (daftar.length > 40) daftar = [document.body];
      daftar.forEach(proses);
    }, 520);  /* sesudah transisi warna latar (.3 s) selesai */
  }

  function bersih(kelas) { return (kelas || '').replace(/\s*\btp-(?:teks-gelap|min|emoji-gelap|gulir-kiri|gulir-kanan|brand-mod-panjang)\b/g, '').trim(); }

  function mulai() {
    merek();
    tabDuaBaris();
    tepiTab();
    proses(document.body);
    new MutationObserver(function (ms) {
      for (var i = 0; i < ms.length; i++) {
        var m = ms[i], t = m.target;
        if (m.type === 'childList') {
          if (t.classList && t.classList.contains('tp-emoji')) continue;
          if (m.addedNodes.length) jadwal(t);
        } else if (m.type === 'characterData') {
          if (t.parentElement && !t.parentElement.classList.contains('tp-emoji')) jadwal(t.parentElement);
        } else if (t.classList && !t.classList.contains('tp-emoji') &&
                   bersih(m.oldValue) !== bersih(t.getAttribute('class'))) jadwal(t);
      }
    }).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeOldValue: true, attributeFilter: ['class'] });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mulai);
  else mulai();

  /* Jarak atas cover: bilah navigasi tetap (+ subnav, + banner Mode Preview) bisa
     setinggi 60-140 px tergantung lebar layar, jadi bagian cover yang tertutup
     dihitung dari ukuran nyata dan dipasang sebagai --tp-tutup pada tiap cover. */
  var COVER = '#page-modul .academic-hero,.sp-hero,.hero[data-tab]';
  var tungguCover = null;
  function aturCover() {
    tungguCover = null;
    var nav = document.getElementById('navTop');
    if (!nav) return;
    var bawahNav = nav.getBoundingClientRect().bottom;
    /* Subnav bagian modul adalah bilah tetap tersendiri di bawah navigasi. */
    var sub = document.getElementById('modulSubnav');
    if (sub && sub.getClientRects().length) {
      var cs = getComputedStyle(sub), rs = sub.getBoundingClientRect();
      if (cs.visibility !== 'hidden' && +cs.opacity > 0.1 && rs.height > 0) bawahNav = Math.max(bawahNav, rs.bottom);
    }
    var daftar = document.querySelectorAll(COVER);
    for (var i = 0; i < daftar.length; i++) {
      var h = daftar[i];
      if (!h.getClientRects().length) continue;
      var atasDok = h.getBoundingClientRect().top + window.scrollY;
      h.style.setProperty('--tp-tutup', Math.max(0, Math.round(bawahNav - atasDok)) + 'px');
    }
  }
  function jadwalCover() { if (!tungguCover) tungguCover = setTimeout(aturCover, 60); }
  function mulaiCover() {
    aturCover();
    window.addEventListener('resize', jadwalCover);
    window.addEventListener('load', jadwalCover);
    var nav = document.getElementById('navTop');
    if (window.ResizeObserver && nav) new ResizeObserver(jadwalCover).observe(nav);
    var sub = document.getElementById('modulSubnav');
    if (window.ResizeObserver && sub) new ResizeObserver(jadwalCover).observe(sub);
    var banner = document.getElementById('previewModeBanner');
    if (window.ResizeObserver && banner) new ResizeObserver(jadwalCover).observe(banner);
    /* Pindah tab menampilkan cover lain. */
    new MutationObserver(jadwalCover).observe(document.body, { attributes: true, subtree: true, attributeFilter: ['class'], attributeOldValue: false });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mulaiCover);
  else mulaiCover();
})();
