/**
 * Model 3D interaktif: rakitan engkol-peluncur (Pemodelan CAD, Modul 11, Gambar 3 dan 7).
 * Ukuran = Praktik Terbimbing langkah 1–5 (mm, sumbu Z ke atas, O = pusat lubang dasar).
 * Tampilan dibuat di shadow DOM supaya pewarnaan Tema Premium halaman tidak menyentuhnya.
 * Dimuat malas oleh blok MODEL-3D di halaman (scripts/model-3d.mjs).
 */
import * as T from './three-0.188.0.min.js';

export const R = 25, L = 90;
const LUBANG = 4;                       // jari-jari lubang ⌀8
const RAD = Math.PI / 180, PUTAR = Math.PI * 2;
const X_MIN = L - R, X_MAX = L + R;

/* ── Kinematika (Persamaan 2) ─────────────────────────────────────── */
export const posisiX = (th) => R * Math.cos(th) + Math.sqrt(L * L - (R * Math.sin(th)) ** 2);
export const miringBatang = (th) => -Math.asin(R * Math.sin(th) / L);
export const bungkus = (th) => ((th % PUTAR) + PUTAR) % PUTAR;
/** Sudut pada separuh putaran atas (0–180°) untuk posisi x; separuh bawah = −sudut. */
export const sudutDariX = (x) => Math.acos(Math.min(1, Math.max(-1, (R * R + x * x - L * L) / (2 * R * x))));

/** Menarik peluncur: di titik mati ada dua arah putar; pelacak ini meneruskan arah semula. */
export class PelacakPeluncur {
  constructor(th) {
    this.atas = bungkus(th) <= Math.PI;
    const x = posisiX(th);
    this.mati = Math.abs(x - X_MIN) < 0.15 || Math.abs(x - X_MAX) < 0.15;
  }
  ke(x) {
    const xs = Math.min(X_MAX, Math.max(X_MIN, x));
    const jarak = Math.min(xs - X_MIN, X_MAX - xs);
    if (jarak <= 0.15) this.mati = true;
    else if (this.mati && jarak > 0.3) { this.atas = !this.atas; this.mati = false; }
    const a = sudutDariX(xs);
    return bungkus(this.atas ? a : -a);
  }
}

/* ── Data komponen ────────────────────────────────────────────────── */
export const KOMPONEN = [
  { id: 'dasar', nama: 'Dasar', ukuran: '200 × 60 × 10 mm, alur 150 × 20 × 8', volume: '95.497,35', joint: 'Grounded (acuan diam)', urai: 0, pusat: [90, 0, 5] },
  { id: 'engkol', nama: 'Engkol', ukuran: '45 × 16 × 6 mm, 2 × ⌀8, r = 25', volume: '3.716,81', joint: 'Revolute di O dan A', urai: 26, pusat: [12.5, 0, 3] },
  { id: 'batang', nama: 'Batang', ukuran: '110 × 16 × 6 mm, 2 × ⌀8, l = 90', volume: '9.956,81', joint: 'Revolute di A dan B', urai: 58, pusat: [45, 0, 3] },
  { id: 'peluncur', nama: 'Peluncur', ukuran: '30 × 20 × 20 mm, ⌀8', volume: '10.994,69', joint: 'Slider pada alur, Revolute di B', urai: 26, pusat: [0, 0, 10] },
];

const koma = (v, d) => v.toFixed(d).replace('.', ',');

function lempeng(x0, y0, p, l, lubang, tebal, tumpul) {
  const s = new T.Shape();
  s.moveTo(x0, y0); s.lineTo(x0 + p, y0); s.lineTo(x0 + p, y0 + l); s.lineTo(x0, y0 + l); s.closePath();
  for (const [cx, cy] of lubang) { const h = new T.Path(); h.absarc(cx, cy, LUBANG, 0, PUTAR, true); s.holes.push(h); }
  return tebalkan(s, tebal, tumpul);
}
/** Tepi ditumpulkan ke DALAM (bevelOffset negatif), sehingga ukuran luar tetap persis. */
function tebalkan(s, tebal, b) {
  const g = new T.ExtrudeGeometry(s, b
    ? { depth: tebal - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 2, curveSegments: 40 }
    : { depth: tebal, bevelEnabled: false, curveSegments: 40 });
  if (b) g.translate(0, 0, b);
  return g;
}

/** Tekstur kekasaran bergaris halus (bekas pemesinan), dibuat dengan bilangan acak berbenih. */
function teksturGerinda() {
  const n = 128, d = new Uint8Array(n * n * 4);
  let a = 7;
  const acak = () => ((a = (a * 16807) % 2147483647) / 2147483647);
  for (let y = 0; y < n; y++) {
    const baris = 150 + acak() * 80;
    let v = baris;
    for (let x = 0; x < n; x++) {
      v += (acak() - 0.5) * 14 + (baris - v) * 0.12;
      const i = (y * n + x) * 4; d[i] = d[i + 1] = d[i + 2] = Math.max(0, Math.min(255, v)); d[i + 3] = 255;
    }
  }
  const t = new T.DataTexture(d, n, n, T.RGBAFormat);
  t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(1 / 70, 1 / 26);   // UV ekstrusi bersatuan mm
  t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
}

/** Bahan dan geometri keempat komponen (dipakai model interaktif dan sampul modul). */
export function bahanDanBentuk(tinggiPeluncur = 20) {
  const gerinda = teksturGerinda();
  const logam = (o) => new T.MeshStandardMaterial({ metalness: 0.88, roughness: 0.52, roughnessMap: gerinda, ...o });
  const bahan = {
    dasar: logam({ color: 0x6f757c }),
    engkol: new T.MeshPhysicalMaterial({ color: 0xffbf00, metalness: 0, roughness: 0.75, envMapIntensity: 0.55, clearcoat: 0.15, clearcoatRoughness: 0.35 }),
    // Ujung batang dan peluncur berpuncak sebidang (z = 22) menurut gambar kerja; batang digambar 0,05 mm
    // lebih tinggi (lihat dudukan) supaya kedua muka tidak berebut piksel.
    batang: logam({ color: 0xcfd2d6, roughness: 0.5 }),
    peluncur: logam({ color: 0x8f949b, roughness: 0.6 }),
  };
  const bentukDasar = () => {
    const u = new T.Shape();       // lapisan atas berbentuk U: alur terbuka di x = 190
    u.moveTo(-10, -30); u.lineTo(190, -30); u.lineTo(190, -10); u.lineTo(40, -10); u.lineTo(40, 10); u.lineTo(190, 10); u.lineTo(190, 30); u.lineTo(-10, 30); u.closePath();
    const h = new T.Path(); h.absarc(0, 0, LUBANG, 0, PUTAR, true); u.holes.push(h);
    const atas = tebalkan(u, 8, 0); atas.translate(0, 0, 2);
    return [lempeng(-10, -30, 200, 60, [[0, 0]], 2, 0), atas];
  };
  const geometri = {
    dasar: bentukDasar(),
    engkol: [lempeng(-10, -8, 45, 16, [[0, 0], [R, 0]], 6, 0.5)],
    batang: [lempeng(-10, -8, 110, 16, [[0, 0], [L, 0]], 6, 0.5)],
    peluncur: [lempeng(-15, -10, 30, 20, [[0, 0]], tinggiPeluncur, 0.6)],
  };
  return { bahan, geometri };
}

const GAYA = `
:host{display:block;color:#f5f5f5;font-family:'Plus Jakarta Sans','Inter',system-ui,sans-serif;font-size:14px;line-height:1.5}
*{box-sizing:border-box}
.pentas{position:relative;height:clamp(320px,56vw,500px);background:#141416;overflow:hidden;user-select:none;-webkit-user-select:none}
.akar:fullscreen{background:#0a0a0a;display:flex;flex-direction:column;overflow:auto}
.akar:fullscreen .pentas{flex:1;height:auto;min-height:50vh}
canvas{display:block;width:100%;height:100%;outline:none}
.nilai{position:absolute;left:14px;top:12px;display:grid;grid-template-columns:auto auto;gap:1px 10px;padding:9px 13px;background:rgba(10,10,10,.86);border:1px solid #38383c;border-radius:10px;pointer-events:none;font-variant-numeric:tabular-nums}
.nilai span{color:#b9b9bf}.nilai b{color:#FFD60A;font-weight:700;text-align:right}
.alat{position:absolute;right:12px;top:12px;display:flex;flex-direction:column;gap:6px}
.alat button{width:40px;height:40px;padding:0;font-size:18px;line-height:1}
.info{position:absolute;left:14px;bottom:12px;right:14px;pointer-events:none;display:flex}
.info div{padding:7px 12px;background:rgba(10,10,10,.86);border:1px solid #38383c;border-radius:10px;font-size:13px;max-width:100%}
.info b{color:#FFD60A}
.lab{position:absolute;left:0;top:0;padding:1px 7px;border-radius:6px;background:rgba(10,10,10,.82);color:#f5f5f5;font-size:12.5px;font-weight:600;white-space:nowrap;pointer-events:none;font-variant-numeric:tabular-nums}
.lab.u{color:#FFD60A}
.kendali{padding:16px 20px 18px;display:grid;gap:14px;border-top:1px solid #2a2a2e}
.baris{display:flex;flex-wrap:wrap;gap:10px 14px;align-items:center}
.grup{display:inline-flex;border:1px solid #45454b;border-radius:10px;overflow:hidden}
.grup button{border:0;border-radius:0}.grup button+button{border-left:1px solid #45454b}
button{font:600 13px/1.2 inherit;font-family:inherit;color:#f5f5f5;background:#1c1c1f;border:1px solid #45454b;border-radius:10px;padding:10px 14px;min-height:40px;cursor:pointer}
button:hover{background:#2a2a2e}
button[aria-pressed=true]{background:#FFD60A;color:#0a0a0a}
[data-komponen] button{display:inline-flex;align-items:center;gap:7px}
[data-komponen] button::before{content:'';width:9px;height:9px;border-radius:50%;background:#FFD60A}
[data-komponen] button[aria-pressed=true]{background:#1c1c1f;color:#f5f5f5}
[data-komponen] button[aria-pressed=false]{color:#9a9aa1;text-decoration:line-through}
[data-komponen] button[aria-pressed=false]::before{background:transparent;box-shadow:inset 0 0 0 2px #6a6a70}
button:focus-visible,input:focus-visible{outline:2px solid #FFD60A;outline-offset:2px}
label{display:flex;align-items:center;gap:12px;flex:1 1 240px;color:#d6d6da;font-size:13px}
input[type=range]{flex:1;min-width:110px;height:28px;accent-color:#FFD60A;cursor:pointer}
.ket{color:#b9b9bf;font-size:13px;margin:0}
.aktif{position:absolute;inset:0;display:none;align-items:flex-end;justify-content:center;background:rgba(10,10,10,.28);border:0;border-radius:0;width:100%;padding:0 0 14px}
.aktif span{background:#FFD60A;color:#0a0a0a;border-radius:12px;padding:12px 18px;font-size:14px;font-weight:700}
.sentuh .aktif{display:flex}.sentuh.hidup .aktif{display:none}
[hidden]{display:none!important}
@media(max-width:560px){.kendali{padding:14px}.nilai{left:8px;top:8px;padding:6px 9px;font-size:13px}.alat{right:8px;top:8px}.info{left:8px;right:8px;bottom:8px}}
`;

const ISI = `
<div class="akar">
  <div class="pentas">
    <div class="labels"></div>
    <div class="nilai"><span>θ</span><b data-n="th"></b><span>x</span><b data-n="x"></b><span>φ</span><b data-n="phi"></b></div>
    <button type="button" class="aktif"><span>Ketuk untuk Mulai</span></button>
    <div class="alat">
      <button type="button" data-a="dekat" aria-label="Perbesar" title="Perbesar">+</button>
      <button type="button" data-a="jauh" aria-label="Perkecil" title="Perkecil">−</button>
      <button type="button" data-a="penuh" aria-label="Layar penuh" title="Layar penuh">⛶</button>
    </div>
    <div class="info"><div></div></div>
  </div>
  <div class="kendali">
    <div class="baris">
      <span class="grup" role="group" aria-label="Mode">
        <button type="button" data-mode="gerak">Gerakkan</button><button type="button" data-mode="lepas">Lepas</button>
      </span>
      <span class="grup" role="group" aria-label="Cara menarik komponen" data-hanya="lepas">
        <button type="button" data-cara="geser">Geser</button><button type="button" data-cara="putar">Putar</button>
      </span>
      <button type="button" data-a="pasang" data-hanya="lepas">Pasang Lagi</button>
      <label data-hanya="lepas">Urai <input type="range" data-s="urai" min="0" max="100" step="1" value="0" aria-label="Jarak urai komponen"></label>
      <label data-hanya="gerak">θ <input type="range" data-s="th" min="0" max="360" step="1" aria-label="Sudut engkol θ dalam derajat"></label>
      <button type="button" data-a="jalan" data-hanya="gerak">▶ Putar Otomatis</button>
    </div>
    <div class="baris">
      <span class="grup" role="group" aria-label="Pandangan">
        <button type="button" data-p="iso">Isometrik</button><button type="button" data-p="atas">Atas</button><button type="button" data-p="depan">Depan</button><button type="button" data-p="kanan">Kanan</button>
      </span>
      <button type="button" data-a="ukuran" data-hanya="gerak" aria-pressed="true">Ukuran</button>
      <span class="grup" role="group" aria-label="Tampilkan komponen" data-komponen></span>
    </div>
    <p class="ket"></p>
  </div>
</div>`;

const KET = {
  gerak: 'Tahan engkol, batang, atau peluncur lalu geser: seluruh mekanisme ikut bergerak. Tarik area kosong untuk memutar pandangan; roda mouse atau cubit untuk memperbesar.',
  lepas: 'Tahan satu komponen lalu geser untuk memindahkan atau memutarnya sendiri. Tarik area kosong untuk memutar pandangan. Pasang Lagi mengembalikan semua komponen.',
};

export function pasang(host, opsi = {}) {
  const akarBayang = host.shadowRoot || host.attachShadow({ mode: 'open' });
  akarBayang.innerHTML = `<style>${GAYA}</style>${ISI}`;
  const $ = (s) => akarBayang.querySelector(s), $$ = (s) => [...akarBayang.querySelectorAll(s)];
  const akar = $('.akar'), pentas = $('.pentas');
  const tenang = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Perender: melempar galat bila WebGL tidak ada; pemanggil lalu menampilkan cadangan. */
  const perender = new T.WebGLRenderer({ antialias: true, powerPreference: 'low-power' });
  perender.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  perender.toneMapping = T.NeutralToneMapping; perender.toneMappingExposure = 0.92;
  perender.shadowMap.enabled = true; perender.shadowMap.type = T.PCFShadowMap;
  const kanvas = perender.domElement;
  kanvas.setAttribute('role', 'img');
  kanvas.setAttribute('aria-label', 'Model 3D rakitan engkol-peluncur: dasar, engkol, batang, peluncur');
  pentas.prepend(kanvas);

  const adegan = new T.Scene(); adegan.background = new T.Color(0x141416);
  const pmrem = new T.PMREMGenerator(perender);
  adegan.environment = pmrem.fromScene(new T.RoomEnvironment(), 0.03).texture; pmrem.dispose();
  adegan.environmentRotation.x = Math.PI / 2; adegan.environmentIntensity = 0.62;
  const kamera = new T.PerspectiveCamera(26, 1, 5, 4000); kamera.up.set(0, 0, 1);
  const lampu = new T.DirectionalLight(0xffffff, 1.7);
  lampu.position.set(40, -150, 260); lampu.target.position.set(85, 0, 0); lampu.castShadow = true;
  lampu.shadow.mapSize.setScalar(matchMedia('(pointer: coarse)').matches ? 1024 : 2048); lampu.shadow.bias = -0.0004; lampu.shadow.normalBias = 0.25; lampu.shadow.radius = 4;
  Object.assign(lampu.shadow.camera, { left: -190, right: 190, top: 190, bottom: -190, near: 20, far: 700 });
  adegan.add(lampu, lampu.target);

  const lantai = new T.Mesh(new T.PlaneGeometry(1200, 1200), new T.ShadowMaterial({ opacity: 0.45 }));
  lantai.position.z = -0.3; lantai.receiveShadow = true; adegan.add(lantai);
  const kisi = new T.GridHelper(600, 30, 0x34343a, 0x242428); kisi.rotation.x = Math.PI / 2; kisi.position.set(80, 0, -0.35); adegan.add(kisi);

  /* Komponen */
  const { bahan, geometri } = bahanDanBentuk();
  const bagian = KOMPONEN.map((k) => {
    const g = new T.Group(); g.name = k.id;
    const pusat = new T.Vector3(...k.pusat);
    for (const geo of geometri[k.id]) {
      const m = new T.Mesh(geo, bahan[k.id]); m.position.copy(pusat).negate(); m.castShadow = m.receiveShadow = true; m.userData.id = k.id; g.add(m);
    }
    adegan.add(g);
    return { ...k, g, pusat, geser: new T.Vector3(), putar: new T.Quaternion(), dudukPos: new T.Vector3(), dudukQ: new T.Quaternion() };
  });
  const per = Object.fromEntries(bagian.map((b) => [b.id, b]));

  /* Garis ukuran: sumbu X, r, l, dan x */
  const bahanGaris = new T.LineBasicMaterial({ color: 0xffd60a, depthTest: false, transparent: true });
  const garis = new T.LineSegments(new T.BufferGeometry(), bahanGaris); garis.renderOrder = 5; garis.frustumCulled = false; adegan.add(garis);
  const simpul = new Float32Array(3 * 2 * 8); garis.geometry.setAttribute('position', new T.Float32BufferAttribute(simpul, 3));
  const wadahLabel = $('.labels');
  const label = ['O', 'A', 'B', 'x', 'l', 'r'].map((id) => {
    const el = document.createElement('div'); el.className = 'lab' + (id.length === 1 && 'xlr'.includes(id) ? ' u' : ''); wadahLabel.append(el);
    return { id, el, p: new T.Vector3() };
  });

  /* Keadaan */
  const st = { th: 60 * RAD, mode: 'gerak', cara: 'geser', urai: 0, ukuran: true, jalan: false, sorot: null, pilih: null };
  let perlu = true;
  const minta = () => { perlu = true; };

  const sumbuZ = new T.Vector3(0, 0, 1), v1 = new T.Vector3(), v2 = new T.Vector3(), q1 = new T.Quaternion();
  function dudukan(id, th, pos, q) {
    if (id === 'engkol') { pos.set(0, 0, 10); q.setFromAxisAngle(sumbuZ, th); }
    else if (id === 'batang') { pos.set(R * Math.cos(th), R * Math.sin(th), 16.05); q.setFromAxisAngle(sumbuZ, miringBatang(th)); }
    else if (id === 'peluncur') { pos.set(posisiX(th), 0, 2); q.identity(); }
    else { pos.set(0, 0, 0); q.identity(); }
  }
  function susun() {
    for (const b of bagian) {
      dudukan(b.id, st.th, b.dudukPos, b.dudukQ);
      b.g.quaternion.copy(b.putar).multiply(b.dudukQ);
      b.g.position.copy(b.pusat).applyQuaternion(b.dudukQ).add(b.dudukPos).add(b.geser);
      b.g.position.z += b.urai * st.urai;
      b.g.updateMatrixWorld();
    }
    const utuh = terpasang();
    const c = R * Math.cos(st.th), s = R * Math.sin(st.th), x = posisiX(st.th), z = 22.4, y = -40;
    const seg = [
      [0, 0, z, c, s, z], [c, s, z, x, 0, z],                               // r dan l
      [0, 0, z, 0, y - 4, z], [x, 0, z, x, y - 4, z], [0, y, z, x, y, z],   // garis bantu dan garis ukur x
      [0, y - 2.5, z, 0, y + 2.5, z], [x, y - 2.5, z, x, y + 2.5, z], [0, 0, 10, 0, 0, z],
    ].flat();
    garis.geometry.attributes.position.array.set(seg); garis.geometry.attributes.position.needsUpdate = true;
    garis.visible = st.ukuran && utuh;
    label[0].p.set(0, 0, z); label[1].p.set(c, s, z); label[2].p.set(x, 0, z);
    label[3].p.set(x / 2, y, z); label[4].p.set((c + x) / 2, s / 2, z);
    const sisi = s > 0 && c < -0.42 * R ? -1 : s < 0 && c > -0.42 * R ? -1 : 1;     // sisi engkol yang tidak tertutup batang
    label[5].p.set(c / 2 + 17 * sisi * Math.sin(st.th), s / 2 - 17 * sisi * Math.cos(st.th), 10);
    teks(label[0].el, 'O'); teks(label[1].el, 'A'); teks(label[2].el, 'B');
    teks(label[3].el, `x = ${koma(x, 3)}`); teks(label[4].el, `l = ${L}`); teks(label[5].el, `r = ${R}`);
    const der = bungkus(st.th) / RAD;
    teks($n.th, `${koma(der, Math.abs(der - Math.round(der)) < 0.05 ? 0 : 1)}°`); teks($n.x, `${koma(x, 3)} mm`); teks($n.phi, `${koma(Math.abs(miringBatang(st.th)) / RAD, 2)}°`);
    if (akarBayang.activeElement !== geserTh || !st.jalan) geserTh.value = String(Math.round(der));
    geserTh.setAttribute('aria-valuetext', `${koma(der, 0)} derajat, x ${koma(x, 3)} milimeter`);
  }
  const teks = (el, t) => { if (el.textContent !== t) el.textContent = t; };
  const terpasang = () => st.urai < 0.005 && bagian.every((b) => b.geser.lengthSq() < 1e-4 && Math.abs(b.putar.w) > 0.99999);
  const $n = { th: $('[data-n=th]'), x: $('[data-n=x]'), phi: $('[data-n=phi]') };
  const geserTh = $('[data-s=th]'), geserUrai = $('[data-s=urai]');

  function sudutKe(th) { st.th = bungkus(th); minta(); }

  /* Label diproyeksikan ke layar; yang bertabrakan dengan label lebih penting disembunyikan. */
  function taruhLabel(w, h) {
    const tampil = garis.visible, kotak = [];
    for (const r of [$('.nilai'), $('.alat')]) kotak.push([r.offsetLeft, r.offsetTop, r.offsetLeft + r.offsetWidth, r.offsetTop + r.offsetHeight]);
    for (const l of label) {
      if (!tampil) { l.el.style.visibility = 'hidden'; continue; }
      v1.copy(l.p).project(kamera);
      const lw = l.el.offsetWidth, lh = l.el.offsetHeight;
      const titik = 'OAB'.includes(l.id);
      const px = (v1.x + 1) / 2 * w - lw / 2, py = (1 - v1.y) / 2 * h - (titik ? lh + 9 : lh / 2);
      const k = [px - 2, py - 1, px + lw + 2, py + lh + 1];
      const bentrok = k[0] < 0 || k[1] < 0 || k[2] > w || k[3] > h || kotak.some((o) => k[0] < o[2] && k[2] > o[0] && k[1] < o[3] && k[3] > o[1]);
      l.el.style.visibility = bentrok ? 'hidden' : 'visible';
      l.el.style.transform = `translate(${px.toFixed(1)}px,${py.toFixed(1)}px)`;
      if (!bentrok) kotak.push(k);
    }
  }

  /* Kamera */
  const PUSAT = new T.Vector3(86, -4, 6);
  const kendali = new T.OrbitControls(kamera, kanvas);
  kendali.enableDamping = !tenang; kendali.dampingFactor = 0.12; kendali.minDistance = 130; kendali.maxDistance = 1100;
  kendali.target.copy(PUSAT); kendali.enableZoom = false;
  kendali.addEventListener('change', minta);
  const ARAH = { iso: [1, -1, 1], atas: [0, -0.0001, 1], depan: [0, -1, 0.0001], kanan: [1, 0, 0.0001] };
  let animKamera = null, animPasang = null;
  /** Jarak kamera terdekat yang masih memuat seluruh rakitan (beserta garis ukur) dari arah tertentu. */
  function jarakPas(arah) {
    const c = kamera.clone(), sudut = [];
    for (const x of [-22, 190]) for (const y of [-46, 34]) for (const z of [0, 24]) sudut.push(new T.Vector3(x, y, z));
    let a = 130, b = 1100;
    for (let i = 0; i < 24; i++) {
      const j = (a + b) / 2; c.position.copy(arah).multiplyScalar(j).add(PUSAT); c.lookAt(PUSAT); c.updateMatrixWorld();
      const muat = sudut.every((p) => { v1.copy(p).project(c); return Math.abs(v1.x) < 0.93 && Math.abs(v1.y) < 0.88; });
      if (muat) b = j; else a = j;
    }
    return b;
  }
  function pandang(nama, langsung) {
    const arah = new T.Vector3(...ARAH[nama]).normalize(), jarak = jarakPas(arah);
    const tuju = { p: arah.multiplyScalar(jarak).add(PUSAT).add(v1.set(0, 0, 22 * st.urai)), t: PUSAT.clone().setZ(PUSAT.z + 22 * st.urai) };
    if (langsung || tenang) { kamera.position.copy(tuju.p); kendali.target.copy(tuju.t); kendali.update(); minta(); return; }
    animKamera = { mulai: performance.now(), p0: kamera.position.clone(), t0: kendali.target.clone(), ...tuju };
    minta();
  }
  function zum(f) {
    v1.copy(kamera.position).sub(kendali.target);
    v1.setLength(Math.min(kendali.maxDistance, Math.max(kendali.minDistance, v1.length() * f)));
    kamera.position.copy(kendali.target).add(v1); minta();
  }
  const halus = (t) => 1 - (1 - t) ** 3;

  /* Tarikan langsung */
  const sinar = new T.Raycaster(), penunjuk = new T.Vector2(), bidang = new T.Plane();
  let tarik = null; const jari = new Map(); let cubit = 0;
  const arahkan = (e) => {
    const r = kanvas.getBoundingClientRect();
    penunjuk.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2); sinar.setFromCamera(penunjuk, kamera);
  };
  const kena = () => sinar.intersectObjects(bagian.filter((b) => b.g.visible).map((b) => b.g), true)[0] || null;
  /** Mencari sudut di sekitar sudut sekarang yang membuat titik terpegang paling dekat ke kursor di layar. */
  function sudutTerdekat(id, lokal) {
    const nilai = (th) => {
      dudukan(id, th, v1, q1); v2.copy(lokal).applyQuaternion(q1).add(v1).project(kamera);
      return ((v2.x - penunjuk.x) * kamera.aspect) ** 2 + (v2.y - penunjuk.y) ** 2;
    };
    let baik = st.th, n0 = nilai(st.th);
    for (let d = -50; d <= 50; d += 2) { const n = nilai(st.th + d * RAD) + 1e-6 * d * d; if (n < n0) { n0 = n; baik = st.th + d * RAD; } }
    for (let lg = 1 * RAD; lg > 0.0005; lg /= 2) for (const c of [baik - lg, baik + lg]) { const n = nilai(c); if (n < n0) { n0 = n; baik = c; } }
    return baik;
  }
  /** Titik terdekat antara sinar kursor dan garis sejajar sumbu X lewat titik terpegang. */
  function xDiRel(p) {
    const o = sinar.ray.origin, d = sinar.ray.direction, wy = o.y - p.y, wz = o.z - p.z;
    const m = 1 - d.x * d.x; if (m < 0.02) return null;      // rel nyaris searah pandangan: tarikan tidak terukur
    const s = -(wy * d.y + wz * d.z) / m; return o.x + s * d.x;
  }
  function mulaiTarik(e) {
    if (e.button !== undefined && e.button > 0) return;
    jari.set(e.pointerId, [e.clientX, e.clientY]);
    if (e.pointerType !== 'mouse' && !akar.classList.contains('hidup')) return;
    if (tarik) { if (jari.size === 2) { selesaiTarik(); cubit = jarakJari(); kendali.enabled = false; } return; }
    arahkan(e); hidupkan();
    const h = kena(); if (!h) { pilih(null); return; }
    const b = per[h.object.userData.id]; pilih(b.id); animKamera = null;
    if (st.mode === 'gerak') {
      if (b.id === 'dasar') return;                      // dasar diam (grounded): tarikan memutar pandangan
      henti();
      dudukan(b.id, st.th, v1, q1);
      const lokal = h.point.clone().sub(v1).applyQuaternion(q1.clone().invert());
      tarik = { b, id: e.pointerId, lokal, titik: h.point.clone() };
      if (b.id === 'peluncur') { tarik.pelacak = new PelacakPeluncur(st.th); tarik.dx = posisiX(st.th) - (xDiRel(h.point) ?? h.point.x); }
      if (b.id === 'engkol') { bidang.set(sumbuZ, -h.point.z); tarik.sudut = Math.atan2(h.point.y, h.point.x); }
    } else {
      tarik = { b, id: e.pointerId, x: e.clientX, y: e.clientY };
      bidang.setFromNormalAndCoplanarPoint(kamera.getWorldDirection(v1), h.point); tarik.titik = h.point.clone();
    }
    kendali.enabled = false; kanvas.setPointerCapture(e.pointerId); kanvas.style.cursor = 'grabbing'; e.preventDefault();
  }
  const jarakJari = () => { const [a, b] = [...jari.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]); };
  function gerakTarik(e) {
    if (jari.has(e.pointerId)) jari.set(e.pointerId, [e.clientX, e.clientY]);
    if (cubit && jari.size === 2) { const j = jarakJari(); if (j > 0) { zum(cubit / j); cubit = j; } return; }
    if (!tarik) {
      if (e.pointerType === 'mouse' && !e.buttons) { arahkan(e); const h = kena(); sorot(h ? h.object.userData.id : null); }
      return;
    }
    if (e.pointerId !== tarik.id) return;
    arahkan(e);
    const { b } = tarik;
    if (st.mode === 'gerak') {
      if (b.id === 'peluncur') { const x = xDiRel(tarik.titik); if (x !== null) sudutKe(tarik.pelacak.ke(x + tarik.dx)); }
      else if (b.id === 'engkol' && Math.abs(sinar.ray.direction.z) > 0.25 && sinar.ray.intersectPlane(bidang, v1)) {
        if (Math.hypot(v1.x, v1.y) > 3) { const a = Math.atan2(v1.y, v1.x); sudutKe(st.th + Math.atan2(Math.sin(a - tarik.sudut), Math.cos(a - tarik.sudut))); tarik.sudut = a; }
      } else sudutKe(sudutTerdekat(b.id, tarik.lokal));
    } else if (st.cara === 'geser') {
      if (sinar.ray.intersectPlane(bidang, v1)) { b.geser.add(v2.copy(v1).sub(tarik.titik)); b.geser.clampLength(0, 260); tarik.titik.copy(v1); minta(); }
    } else {
      const kanan = v1.setFromMatrixColumn(kamera.matrixWorld, 0), atas = v2.setFromMatrixColumn(kamera.matrixWorld, 1);
      b.putar.premultiply(q1.setFromAxisAngle(atas, (e.clientX - tarik.x) * 0.01)).premultiply(q1.setFromAxisAngle(kanan, (e.clientY - tarik.y) * 0.01)).normalize();
      tarik.x = e.clientX; tarik.y = e.clientY; minta();
    }
  }
  function selesaiTarik() {
    if (!tarik) return;
    if (st.mode === 'gerak') sudutKe(Math.round(st.th / RAD) * RAD);      // berhenti di derajat bulat
    tarik = null; kendali.enabled = bolehPutar(); kanvas.style.cursor = '';
  }
  function lepasJari(e) {
    jari.delete(e.pointerId);
    if (cubit) { if (jari.size === 0) { cubit = 0; kendali.enabled = bolehPutar(); } return; }
    if (tarik && e.pointerId === tarik.id) selesaiTarik();
  }
  pentas.addEventListener('pointerdown', (e) => { if (e.target === kanvas) mulaiTarik(e); }, true);   // sebelum OrbitControls
  kanvas.addEventListener('pointermove', gerakTarik);
  for (const n of ['pointerup', 'pointercancel']) kanvas.addEventListener(n, lepasJari);
  kanvas.addEventListener('pointerleave', () => { if (!tarik) sorot(null); });

  /* Aktif/tidak: di layar sentuh halaman harus tetap bisa digulir sampai model diketuk. */
  const layarSentuh = matchMedia('(pointer: coarse)').matches;
  akar.classList.toggle('sentuh', layarSentuh);
  const bolehPutar = () => !layarSentuh || akar.classList.contains('hidup');
  function hidupkan() { akar.classList.add('hidup'); kendali.enabled = !tarik; kendali.enableZoom = true; kanvas.style.touchAction = 'none'; }
  function matikan() { akar.classList.remove('hidup'); kendali.enableZoom = false; kendali.enabled = bolehPutar(); kanvas.style.touchAction = 'pan-y'; }
  $('.aktif').addEventListener('click', hidupkan);
  document.addEventListener('pointerdown', (e) => { if (!e.composedPath().includes(host)) matikan(); }, true);
  matikan();

  /* Sorot dan keterangan komponen */
  function sorot(id) { if (st.sorot === id) return; st.sorot = id; kanvas.style.cursor = id && !(st.mode === 'gerak' && id === 'dasar') ? 'grab' : ''; warnai(); }
  function pilih(id) { st.pilih = id; warnai(); }
  function warnai() {
    for (const b of bagian) { const nyala = b.id === st.pilih ? 0.16 : b.id === st.sorot ? 0.09 : 0; bahan[b.id].emissive.setHex(0xffd60a); bahan[b.id].emissiveIntensity = nyala; }
    const b = per[st.sorot || st.pilih], kotak = $('.info div'); kotak.parentElement.hidden = !b;
    if (b) kotak.innerHTML = `<b>${b.nama}</b> · ${b.ukuran} · ${b.volume} mm³ · ${b.joint}`;
    minta();
  }

  /* Kendali */
  function mode(m) {
    st.mode = m; henti();
    $$('[data-mode]').forEach((t) => t.setAttribute('aria-pressed', String(t.dataset.mode === m)));
    $$('[data-hanya]').forEach((t) => { t.hidden = t.dataset.hanya !== m; });
    $('.ket').textContent = KET[m];
    if (m === 'gerak') rakit();
  }
  function cara(c) { st.cara = c; $$('[data-cara]').forEach((t) => t.setAttribute('aria-pressed', String(t.dataset.cara === c))); }
  function rakit() {
    if (terpasang()) return;
    animPasang = { mulai: performance.now(), lama: tenang ? 1 : 600, urai: st.urai, b: bagian.map((b) => [b, b.geser.clone(), b.putar.clone()]) }; minta();
  }
  /** Pusat pandangan ikut naik supaya susunan terurai tetap di dalam bingkai. */
  function aturUrai(u) { const dz = (u - st.urai) * 22; kendali.target.z += dz; kamera.position.z += dz; st.urai = u; }
  let waktuJalan = 0;
  function henti() { if (!st.jalan) return; st.jalan = false; tombolJalan(); }
  const tombolJalan = () => { const t = $('[data-a=jalan]'); t.textContent = st.jalan ? '⏸ Jeda' : '▶ Putar Otomatis'; t.setAttribute('aria-pressed', String(st.jalan)); };
  const aksi = {
    dekat: () => zum(0.85), jauh: () => zum(1 / 0.85), pasang: rakit,
    penuh: () => { if (document.fullscreenElement) document.exitFullscreen(); else akar.requestFullscreen?.().then(hidupkan).catch(() => {}); },
    jalan: () => { st.jalan = !st.jalan; waktuJalan = performance.now(); tombolJalan(); minta(); },
    ukuran: () => { st.ukuran = !st.ukuran; $('[data-a=ukuran]').setAttribute('aria-pressed', String(st.ukuran)); minta(); },
  };
  if (!akar.requestFullscreen) $('[data-a=penuh]').hidden = true;
  $('[data-komponen]').innerHTML = KOMPONEN.map((k) => `<button type="button" data-k="${k.id}" aria-pressed="true" title="Tampilkan atau sembunyikan ${k.nama.toLowerCase()}">${k.nama}</button>`).join('');
  akar.addEventListener('click', (e) => {
    const t = e.target.closest('button'); if (!t) return; const d = t.dataset;
    if (d.a) aksi[d.a](); else if (d.mode) mode(d.mode); else if (d.cara) cara(d.cara); else if (d.p) pandang(d.p);
    else if (d.k) { const g = per[d.k].g; g.visible = !g.visible; t.setAttribute('aria-pressed', String(g.visible)); minta(); }
  });
  geserTh.addEventListener('input', () => { henti(); sudutKe(Number(geserTh.value) * RAD); });
  geserUrai.addEventListener('input', () => { animPasang = null; aturUrai(Number(geserUrai.value) / 100); minta(); });

  /* Ukuran kanvas dan putaran gambar (hanya menggambar bila ada perubahan) */
  let lebar = 0, tinggi = 0, terlihat = true;
  function ukur() {
    const w = pentas.clientWidth, h = pentas.clientHeight; if (!w || !h || (w === lebar && h === tinggi)) return;
    const awal = !lebar, rasio = kamera.aspect; lebar = w; tinggi = h; kamera.aspect = w / h; kamera.updateProjectionMatrix(); perender.setSize(w, h, false);
    if (awal) pandang('iso', true); else if (kamera.aspect < rasio) zum(rasio / kamera.aspect); else minta();
  }
  new ResizeObserver(ukur).observe(pentas);
  new IntersectionObserver((k) => { terlihat = k[k.length - 1].isIntersecting; if (!terlihat) matikan(); else { waktuJalan = performance.now(); minta(); } }).observe(pentas);
  let berhenti = false;
  kanvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); berhenti = true; opsi.gagal?.(); });
  function putaran(t) {
    if (berhenti) return;
    requestAnimationFrame(putaran);
    if (!terlihat || !lebar) return;
    if (st.jalan) { st.th = bungkus(st.th + Math.min(500, Math.max(0, t - waktuJalan)) / 1000 * 50 * RAD); waktuJalan = t; perlu = true; }
    if (animKamera) {
      const k = Math.min(1, Math.max(0, (t - animKamera.mulai) / 450)), h = halus(k);
      kendali.target.lerpVectors(animKamera.t0, animKamera.t, h);
      const a = animKamera.p0.clone().sub(animKamera.t0), b = animKamera.p.clone().sub(animKamera.t), r = a.length() + (b.length() - a.length()) * h;
      kamera.position.copy(a.lerp(b, h).setLength(r)).add(kendali.target); perlu = true; if (k >= 1) animKamera = null;
    }
    if (animPasang) {
      const k = Math.min(1, Math.max(0, (t - animPasang.mulai) / animPasang.lama)), h = halus(k);
      for (const [b, g, q] of animPasang.b) { b.geser.copy(g).multiplyScalar(1 - h); b.putar.copy(q).slerp(q1.identity(), h); }
      aturUrai(animPasang.urai * (1 - h)); geserUrai.value = String(Math.round(st.urai * 100)); perlu = true;
      if (k >= 1) { for (const b of bagian) { b.geser.set(0, 0, 0); b.putar.identity(); } aturUrai(0); animPasang = null; }
    }
    if (kendali.enabled) kendali.update();
    if (!perlu) return;
    perlu = false; susun(); perender.render(adegan, kamera); taruhLabel(lebar, tinggi);
  }
  mode('gerak'); cara('geser'); warnai(); ukur(); requestAnimationFrame(putaran);

  return {
    st, bagian, kamera, kendali, sudutKe, pandang, posisiX, terpasang,
    /** Waktu CPU satu kali gambar (ms) dan jumlah segitiga; dipakai uji kinerja. */
    ukurGambar() { const t = performance.now(); susun(); perender.render(adegan, kamera); return { ms: performance.now() - t, ...perender.info.render }; },
    /** Titik layar (piksel klien) untuk titik dunia; dipakai uji otomatis. */
    layar(x, y, z) { v1.set(x, y, z).project(kamera); const r = kanvas.getBoundingClientRect(); return [r.left + (v1.x + 1) / 2 * r.width, r.top + (1 - v1.y) / 2 * r.height]; },
  };
}
