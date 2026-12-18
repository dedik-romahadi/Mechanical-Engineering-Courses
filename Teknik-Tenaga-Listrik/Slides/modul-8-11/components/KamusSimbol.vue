<!-- KamusSimbol.vue — arti simbol dan singkatan deck TTL, 20 per slide. prop `bagian`: 'transmisi' | 'distribusi'.
     Kartu menyala bergiliran; klik kartu untuk berhenti di simbol itu, klik lagi untuk melanjutkan. -->
<template>
  <div class="ks">
    <button v-for="(s, i) in isi" :key="i" :class="{ on: i === kini, tahan: tahan && i === kini }" :style="{ animationDelay: i * 0.03 + 's' }" @click="pilih(i)">
      <span class="ks-s" v-html="tex(s[0])"></span><span class="ks-t"><b>{{ s[1] }}</b><small>{{ s[2] }}</small></span>
    </button>
  </div>
</template>

<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue'
import katex from 'katex'
const props = defineProps({ bagian: { type: String, default: 'transmisi' } })
const tex = (t) => katex.renderToString(t, { throwOnError: false })
const R = String.raw
// [simbol, arti, satuan atau catatan]
const DATA = {
  transmisi: [
    ['P', 'daya aktif yang dikirim', 'W, kW, MW'], ['V_L', 'tegangan antarsaluran', 'kV (kilovolt)'], ['I', 'arus tiap fasa', 'A (ampere)'], [R`\cos\varphi`, 'faktor daya', 'tanpa satuan, 0 sampai 1'], ['R', 'resistansi kawat', 'Ω (ohm)'],
    [R`P_{rugi}`, 'daya hilang jadi panas', 'W, MW'], ['S', 'andongan, lengkung kawat', 'm'], ['w', 'berat kawat tiap meter', 'N/m'], ['L', 'gawang (M8), induktansi (M9)', 'm; mH/km'], ['T', 'gaya tarik kawat', 'N, kN'],
    ['V_c', 'tegangan kritis korona', 'kV, tegangan fasa'], [R`m,\ \delta`, 'faktor permukaan, kerapatan udara', 'tanpa satuan'], [R`r,\ D`, 'jari-jari kawat, jarak antarfasa', 'cm'], [R`\text{GMD}`, 'jarak rata-rata antarfasa', 'geometric mean distance'], [R`\text{GMR}`, 'jari-jari efektif kawat', 'geometric mean radius'],
    ['C', 'kapasitansi saluran', 'nF/km'], [R`Z,\ Y`, 'impedansi seri, admitansi shunt', 'Ω, S (siemens)'], [R`\mathbf{V}_S,\ \mathbf{V}_R`, 'tegangan ujung kirim, terima', 'kV; I untuk arusnya'], ['Z_c', 'impedansi karakteristik', 'Ω'], [R`\text{SIL}`, 'beban alami saluran, MW', 'surge impedance loading'],
  ],
  distribusi: [
    ['Q', 'daya reaktif', 'kVAR: kilovolt-ampere reaktif'], ['Q_C', 'daya reaktif kapasitor', 'kVAR'], [R`\varphi_1,\ \varphi_2`, 'sudut faktor daya', 'sebelum, sesudah kapasitor'], [R`I_1,\ I_2`, 'arus sebelum, sesudah', 'A'], [R`\Delta V`, 'jatuh tegangan', 'V atau %'],
    ['X', 'reaktansi sampai kapasitor', 'Ω'], [R`\ell`, 'panjang penyulang', 'km'], [R`Q_{beban}`, 'daya reaktif seluruh beban', 'kVAR'], ['n', 'tingkat regulator (M10), jumlah rumah (M11)', 'tanpa satuan'], [R`V_{in},\ V_{out}`, 'tegangan masuk, keluar', 'regulator, kV'],
    ['S', 'daya semu', 'kVA: kilovolt-ampere'], ['d', 'beban puncak satu rumah', 'kW'], [R`F_{krg}`, 'faktor keragaman', 'puncak tak bersamaan, ≥ 1'], [R`P_{serempak}`, 'puncak gabungan', 'semua rumah, kW'], [R`S_{gardu}`, 'daya semu gardu', 'kVA'],
    [R`\text{SAIFI}`, 'rata-rata kali padam', 'kali/pelanggan/tahun'], [R`\text{SAIDI}`, 'rata-rata lama padam', 'jam/pelanggan/tahun'], [R`N_i,\ t_i`, 'pelanggan padam, lamanya', 'gangguan ke-i'], ['N', 'jumlah semua pelanggan', 'pelanggan'], [R`\textstyle\sum`, 'jumlahkan semua gangguan', 'sigma besar'],
  ],
}
const isi = DATA[props.bagian], kini = ref(0), tahan = ref(false)
let id = 0
function pilih(i) { if (tahan.value && kini.value === i) tahan.value = false; else { kini.value = i; tahan.value = true } }
onMounted(() => { id = setInterval(() => { if (!tahan.value) kini.value = (kini.value + 1) % isi.length }, 1700) })
onBeforeUnmount(() => clearInterval(id))
</script>

<style scoped>
.ks { display: grid; grid-template-columns: repeat(4, 1fr); gap: 7px 9px; margin-top: 4px; width: 868px; align-self: center; }
.ks button { display: grid; grid-template-columns: auto 1fr; align-items: center; gap: 8px; height: 69px; text-align: left; background: #1a1a1b; border: 1px solid #3a3a3e; border-radius: 16px; padding: 0 9px 0 6px; transition: background .25s, border-color .25s, transform .25s; animation: naik .5s cubic-bezier(.22,1,.36,1) both; }
.ks-s { min-width: 52px; text-align: center; font-size: 18px; color: #ffd60a; white-space: nowrap; }
.ks-t b { display: block; font: 600 14.5px/1.2 'Outfit', sans-serif; color: #fff; } .ks-t small { display: block; font-size: 12px; line-height: 1.25; color: #a1a1a6; margin-top: 3px; }
.ks .on { background: #ffd60a; border-color: #ffd60a; transform: translateY(-3px); } .ks .on .ks-s, .ks .on b { color: #0a0a0a; } .ks .on small { color: #3a3a3e; } .ks .tahan { outline: 2px solid #fff; }
</style>
