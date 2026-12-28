/** Perender cetak: latar transparan, bayangan lembut di lantai, bahan dan cahaya studio yang sama dengan peraga halaman web. */
import { T, lingkungan, pasangStudio } from '/Model-3D/mesin.js';
let r = null, env = null;
function siapkan(w, h) {
  if (!r) {
    r = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); r.setPixelRatio(1); r.setClearColor(0x000000, 0);
    r.toneMapping = T.NeutralToneMapping; r.toneMappingExposure = 1.12; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap; env = lingkungan(r);
  }
  r.setSize(w, h, false);
}
/**
 * adegan: {benda: [Object3D], arah: [x, y, z], titik: {nama: [x, y, z]}, w, h, fov, lantai (z) atau null, terang}
 * Kamera mundur sampai semua titik sudut benda masuk bingkai; `kotak` hasil = bingkai benda tanpa bayangan (piksel), dipakai susun_word.py.
 */
export function cetak({ benda, arah = [1, -1.6, 0.8], titik = {}, w = 1800, h = 1500, fov = 18, lantai = 0, terang = 1, bayangan = 0.3 }) {
  siapkan(w, h);
  const adegan = new T.Scene(); pasangStudio(adegan, env, 0.95 * terang);
  const semua = new T.Group(); semua.add(...benda); adegan.add(semua); semua.updateMatrixWorld(true);
  semua.traverse((m) => { if (m.isMesh) { const s = m.castShadow !== null; m.castShadow = s && !m.material.transparent; m.receiveShadow = s; m.frustumCulled = false; m.geometry.computeBoundingBox(); } });
  const v = new T.Vector3(), pts = [], kotak = new T.Box3();
  semua.traverse((m) => { if (!m.isMesh || !m.visible || !m.geometry.attributes.position?.count) return; const P = m.geometry.attributes.position, n = P.count, langkah = Math.max(1, Math.floor(n / 900)); for (let i = 0; i < n; i += langkah) { v.fromBufferAttribute(P, i).applyMatrix4(m.matrixWorld); pts.push(v.clone()); kotak.expandByPoint(v); } });
  const pusat = kotak.getCenter(new T.Vector3()), J = kotak.getSize(new T.Vector3()).length() * 0.62;
  const lampu = new T.DirectionalLight(0xffffff, 2.6 * terang); lampu.position.set(pusat.x - J * 0.32, pusat.y - J * 0.55, pusat.z + J * 1.8); lampu.target.position.copy(pusat); lampu.castShadow = true;
  lampu.shadow.mapSize.setScalar(4096); lampu.shadow.bias = -0.0004; lampu.shadow.normalBias = J / 900; lampu.shadow.radius = 7; Object.assign(lampu.shadow.camera, { left: -J * 1.2, right: J * 1.2, top: J * 1.2, bottom: -J * 1.2, near: 1, far: J * 4 }); adegan.add(lampu, lampu.target);
  if (lantai !== null) { const l = new T.Mesh(new T.PlaneGeometry(J * 12, J * 12), new T.ShadowMaterial({ opacity: bayangan })); l.position.set(pusat.x, pusat.y, lantai - 0.2); l.receiveShadow = true; adegan.add(l); }
  const k = new T.PerspectiveCamera(fov, w / h, 5, 40000), a = new T.Vector3(...arah).normalize(); k.up.set(0, 0, 1);
  const t = pusat.clone(); let lo = 20, hi = 30000;
  const pas = (j) => { k.position.copy(a).multiplyScalar(j).add(t); k.lookAt(t); k.updateMatrixWorld(); let x0 = 9, x1 = -9, y0 = 9, y1 = -9; for (const q of pts) { v.copy(q).project(k); x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y); if (v.z >= 1) return null; } return [x0, x1, y0, y1]; };
  for (let u = 0; u < 3; u++) {
    lo = 20; hi = 30000; for (let i = 0; i < 28; i++) { const j = (lo + hi) / 2, q = pas(j); if (q && Math.max(-q[0], q[1], -q[2], q[3]) < 0.86) hi = j; else lo = j; }
    const q = pas(hi), T2 = Math.tan(fov * Math.PI / 360) * hi, kanan = new T.Vector3().setFromMatrixColumn(k.matrixWorld, 0), atas = new T.Vector3().setFromMatrixColumn(k.matrixWorld, 1);
    t.addScaledVector(kanan, (q[0] + q[1]) / 2 * T2 * w / h).addScaledVector(atas, (q[2] + q[3]) / 2 * T2);
  }
  pas(hi); r.render(adegan, k);
  const px = {}; for (const [n, q] of Object.entries(titik)) { v.set(...q).project(k); px[n] = [(v.x + 1) / 2 * w, (1 - v.y) / 2 * h]; }
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const q of pts) { v.copy(q).project(k); const X = (v.x + 1) / 2 * w, Y = (1 - v.y) / 2 * h; x0 = Math.min(x0, X); x1 = Math.max(x1, X); y0 = Math.min(y0, Y); y1 = Math.max(y1, Y); }
  const png = r.domElement.toDataURL('image/png');
  semua.traverse((m) => { if (m.isMesh) m.geometry.dispose(); }); return { png, w, h, kotak: [x0, y0, x1, y1], titik: px };
}
