/**
 * Sampul 3D modul "Dari Komponen ke Rakitan" (Pemodelan CAD, Modul 11): komponen lepas melayang di sisi kiri,
 * rakitan engkol-peluncur bekerja di sisi kanan; bagian tengah dikosongkan untuk judul.
 * Hiasan saja: tidak menerima klik dan disembunyikan dari pembaca layar. Dimuat blok SAMPUL-3D di halaman
 * (scripts/model-3d.mjs); bila gagal, roda gigi Tema Premium tetap tampil.
 */
import * as T from './three-0.188.0.min.js';
import { R, L, posisiX, miringBatang, bahanDanBentuk } from './engkol-peluncur.js';

const DETIK_PER_PUTARAN = 14;

export function pasang(wadah, opsi = {}) {
  // Gambar diam: pengguna meminta kurangi gerakan, atau memori perangkat kecil. `lambat` diisi saat berjalan.
  const tenang = matchMedia('(prefers-reduced-motion: reduce)').matches || (navigator.deviceMemory || 8) <= 2;
  let lambat = false, hitung = 0, mulai = 0;
  const sentuh = matchMedia('(pointer: coarse)').matches;
  const perender = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
  perender.setPixelRatio(Math.min(devicePixelRatio || 1, sentuh ? 1.25 : 1.5));
  perender.toneMapping = T.NeutralToneMapping; perender.toneMappingExposure = 0.66;
  perender.setClearColor(0x000000, 0);
  const kanvas = perender.domElement;
  wadah.append(kanvas);

  const adegan = new T.Scene();
  const pmrem = new T.PMREMGenerator(perender);
  adegan.environment = pmrem.fromScene(new T.RoomEnvironment(), 0.03).texture; pmrem.dispose();
  adegan.environmentRotation.x = Math.PI * 0.86; adegan.environmentIntensity = 0.75;     // langit-langit bercahaya menghadap kamera
  const kamera = new T.PerspectiveCamera(24, 1, 10, 3000); kamera.up.set(0, 0, 1);
  const lampu = new T.DirectionalLight(0xffffff, 1.6); lampu.position.set(-120, -220, 200); adegan.add(lampu, lampu.target);
  lampu.castShadow = true; lampu.shadow.mapSize.setScalar(sentuh ? 512 : 1024); lampu.shadow.normalBias = 0.3; lampu.shadow.radius = 4;
  perender.shadowMap.enabled = true; perender.shadowMap.type = T.PCFShadowMap;

  // Peluncur praktik (20 mm) ditembus batang (langkah 6 modul); sampul memakai rancangan perbaikannya, 14 mm.
  const TINGGI_PELUNCUR = 14;
  const { bahan, geometri } = bahanDanBentuk(TINGGI_PELUNCUR);
  bahan.dasar.color.set(0x5a5a5e); bahan.dasar.metalness = 0.25; bahan.dasar.roughness = 0.7; bahan.batang.color.set(0xe0e0e3); bahan.batang.metalness = 0.6; bahan.peluncur.color.set(0xa2a2a7); bahan.peluncur.metalness = 0.5;     // abu netral Tema Premium
  const buat = (id) => { const g = new T.Group(); for (const geo of geometri[id]) { const m = new T.Mesh(geo, bahan[id]); m.castShadow = m.receiveShadow = true; g.add(m); } return g; };

  /* Rakitan (kanan): sumbu X model menghadap ke bawah layar, muka atas menghadap kamera. */
  const rakitan = new T.Group(), badan = new T.Group(), komponen = {};
  for (const id of Object.keys(geometri)) badan.add(komponen[id] = buat(id));
  badan.position.set(-90, 0, -10);                       // pusat pelat di titik asal grup
  rakitan.add(badan); adegan.add(rakitan);
  const hadap = new T.Quaternion(0.5, 0.5, -0.5, 0.5);    // X model → bawah layar, Y → kanan, Z → kamera
  function mekanisme(th) {
    komponen.engkol.position.set(0, 0, 10); komponen.engkol.rotation.z = th;
    komponen.batang.position.set(R * Math.cos(th), R * Math.sin(th), 16.05); komponen.batang.rotation.z = miringBatang(th);
    komponen.peluncur.position.set(posisiX(th), 0, 2);
  }

  /* Komponen lepas (kiri): x dan y = letak dalam pecahan lebar sisi dan tinggi sampul. */
  const lepas = [
    { id: 'peluncur', x: 0.66, y: 0.17, pusat: [0, 0, -TINGGI_PELUNCUR / 2], miring: [0.55, 0.2, 0.75], laju: 0.9 },
    { id: 'batang', x: 0.34, y: 0.46, pusat: [-45, 0, -3], miring: [0.3, -0.28, 0.62], laju: 0.7 },
    { id: 'engkol', x: 0.64, y: 0.82, pusat: [-12.5, 0, -3], miring: [0.45, 0.42, -0.5], laju: 1.1 },
  ].map((k) => { const luar = new T.Group(), dalam = buat(k.id); dalam.position.set(...k.pusat); luar.add(dalam); adegan.add(luar); return { ...k, luar, letak: new T.Vector3() }; });

  let lebar = 0, tinggi = 0, skala = 1;
  const LEBAR_TEKS = 860, JARAK = 900;
  const letak = new T.Vector3(), putar1 = new T.Quaternion(), euler = new T.Group().rotation;
  function ukuran() {
    lebar = wadah.clientWidth; tinggi = wadah.clientHeight;
    if (!lebar || !tinggi) return;
    perender.setSize(lebar, tinggi, false);
    kamera.aspect = lebar / tinggi; kamera.updateProjectionMatrix();
    kamera.position.set(0, -JARAK, 0); kamera.lookAt(0, 0, 0);
    const mm = 2 * JARAK * Math.tan(kamera.fov * Math.PI / 360) / tinggi;     // satuan adegan per piksel di bidang y = 0
    const titik = (v, px, py) => v.set((px - lebar / 2) * mm, 0, (tinggi / 2 - py) * mm);
    const sisi = (lebar - LEBAR_TEKS) / 2, lapang = sisi >= 130;
    const tutup = Math.max(0, parseFloat(getComputedStyle(wadah.parentElement).paddingTop) - 36) || 0;     // bagian atas yang tertutup menu
    const tampak = tinggi - tutup;                        // pada 180° engkol menonjol 25 mm di atas pelat
    const px = lapang ? Math.min((tampak - 30) / 250, sisi * 0.94 / 78) : Math.min(3.4, Math.max(2.6, lebar * 0.0062));   // piksel per mm
    skala = px * mm;
    titik(letak, lapang ? lebar - sisi * 0.56 : lebar - 26 * px, tutup + (lapang ? 12 : 40) + 134 * px);
    // Lampu mengikuti rakitan supaya peta bayangan yang kecil tetap tajam di sana.
    lampu.target.position.copy(letak); lampu.position.copy(letak).add(new T.Vector3(-120, -220, 200).multiplyScalar(skala));
    const b = 150 * skala; Object.assign(lampu.shadow.camera, { left: -b, right: b, top: b, bottom: -b, near: 20 * skala, far: 700 * skala }); lampu.shadow.camera.updateProjectionMatrix();
    for (const k of lepas) { k.luar.visible = lapang; titik(k.letak, sisi * k.x, tutup + 12 + 240 * px * k.y); }
    // Tengah sampul diredupkan supaya judul dan paragraf tetap mudah dibaca.
    const topeng = lapang
      ? `linear-gradient(90deg,#000 ${sisi - 30}px,rgba(0,0,0,.1) ${sisi + 70}px,rgba(0,0,0,.1) calc(100% - ${sisi + 70}px),#000 calc(100% - ${sisi - 30}px))`
      : 'linear-gradient(90deg,rgba(0,0,0,.1) 20%,rgba(0,0,0,.28) 100%)';
    kanvas.style.maskImage = topeng; kanvas.style.webkitMaskImage = topeng;
  }

  const arah = { x: 0, y: 0, tx: 0, ty: 0 };
  let waktu = 0, lalu = 0, terlihat = true, rangka = 0;
  function gambar() {
    mekanisme(Math.PI / 3 + waktu / DETIK_PER_PUTARAN * Math.PI * 2);
    const ayun = Math.sin(waktu / 9);
    rakitan.position.copy(letak); rakitan.scale.setScalar(skala);
    rakitan.quaternion.setFromEuler(euler.set(0.36 + arah.y * 0.06, -0.09 + ayun * 0.03, 0.13 + ayun * 0.08 + arah.x * 0.08, 'ZXY')).multiply(hadap);
    for (const k of lepas) {
      const f = waktu * 0.28 * k.laju;
      k.luar.position.copy(k.letak); k.luar.position.z += Math.sin(f * 2.1) * 7 * skala; k.luar.scale.setScalar(skala);
      k.luar.quaternion.setFromEuler(euler.set(k.miring[0] + arah.y * 0.08, k.miring[1] + Math.sin(f) * 0.25, k.miring[2] + Math.cos(f * 0.8) * 0.3 + arah.x * 0.14, 'ZXY')).multiply(hadap);
    }
    perender.render(adegan, kamera);
  }
  function putar(t) {
    rangka = 0;
    if (!terlihat || document.hidden || lambat) return;
    if (!lalu || t - lalu > 30) {                          // paling banyak ±30 gambar per detik: gerakannya pelan, baterai hemat
      waktu += lalu ? Math.min(0.1, (t - lalu) / 1000) : 0; lalu = t;
      arah.x += (arah.tx - arah.x) * 0.08; arah.y += (arah.ty - arah.y) * 0.08;
      gambar();
      if (!hitung++) mulai = t;
      else if (hitung === 24) { if (t - mulai > 23 * 160) lambat = true; hitung = 0; }   // < ±6 gambar/detik: berhenti sebagai gambar diam
    }
    rangka = requestAnimationFrame(putar);
  }
  function jalan() {
    if (tenang || lambat) { gambar(); return; }
    if (!rangka && terlihat && !document.hidden) { lalu = 0; hitung = 0; rangka = requestAnimationFrame(putar); }
  }

  new ResizeObserver(() => { ukuran(); if (lebar) gambar(); }).observe(wadah);
  new IntersectionObserver((k) => { terlihat = k[k.length - 1].isIntersecting; if (terlihat) jalan(); }).observe(wadah);
  document.addEventListener('visibilitychange', jalan);
  if (!sentuh && !tenang) addEventListener('pointermove', (e) => { arah.tx = e.clientX / innerWidth * 2 - 1; arah.ty = e.clientY / innerHeight * 2 - 1; }, { passive: true });
  kanvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); terlihat = false; if (opsi.gagal) opsi.gagal(); });

  ukuran(); gambar(); jalan();
  return { ke(t) { waktu = t; gambar(); }, keadaan: () => ({ waktu, berputar: !!rangka, lambat, tenang, gambar: perender.info.render.frame }) };
}
