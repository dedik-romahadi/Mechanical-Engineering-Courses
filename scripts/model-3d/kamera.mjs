/** Arah kamera ortografik foto render (dari benda ke kamera), sumbu Z ke atas. */
const r = Math.PI / 180;
/** Proyeksi _iso(x, y, z) generator gambar: putar `az` derajat mengelilingi Z, lalu miringkan `el`. Garis gambar lama tetap pas di atas foto. */
export const miring = (az, el) => [-Math.sin(az * r) * Math.cos(el * r), -Math.cos(az * r) * Math.cos(el * r), Math.sin(el * r)].map((v) => Number(v.toFixed(6)));
export const ISO = [1, -1, 1], ATAS = [0, 0, 1], DEPAN = [0, -1, 0], KANAN = [1, 0, 0], KIRI = [-1, 0, 0];
/** Proyeksi yang dipakai _iso()/iso() di scripts/cad-modul (az 35, el 28). */
export const ISO35 = miring(35, 28);
