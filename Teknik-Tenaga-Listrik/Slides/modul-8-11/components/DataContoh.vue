<!-- DataContoh.vue — angka masukan contoh modul, di kanan persamaan dalam kotak .rumus.
     prop `isi`: daftar teks; bagian di antara @…@ dirender KaTeX, sisanya teks biasa. Angka sama dengan contoh modul.
     Pembatasnya @, bukan $, supaya markdown Slidev tidak ikut merender rumus di dalam atribut.
     prop `pecah`: jumlah chip di baris pertama bila chip perlu dua baris. Baris dipecah sendiri (bukan flex-wrap)
     supaya kotak rumus selebar baris terpanjang dan tidak menyisakan ruang kosong di kanan. -->
<template>
  <div class="dc">
    <div v-for="(baris, b) in barisan" :key="b" class="dc-b">
      <span v-for="(t, i) in baris" :key="i" class="dc-c" :style="{ animationDelay: 0.25 + (b * 9 + i) * 0.07 + 's' }" v-html="olah(t)"></span>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import katex from 'katex'
const props = defineProps({ isi: { type: Array, required: true }, pecah: { type: Number, default: 0 } })
const barisan = computed(() => (props.pecah ? [props.isi.slice(0, props.pecah), props.isi.slice(props.pecah)] : [props.isi]))
const olah = (t) => t.split('@').map((b, i) => (i % 2 ? katex.renderToString(b, { throwOnError: false }) : b)).join('')
</script>

<style scoped>
.dc { flex: 0 1 auto; display: grid; gap: 4px; border-left: 1px solid #3a3a3e; padding-left: 14px; text-align: left; }
.dc-b { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 5px; }
.dc-c { background: #232325; border: 1px solid #3a3a3e; border-radius: 999px; padding: 0 8px; font-size: 12px; line-height: 1.55; color: #fff; white-space: nowrap; animation: muncul .45s cubic-bezier(.22,1,.36,1) both; }
.dc-c :deep(.katex) { font-size: 1.05em; color: #fff; }
@keyframes muncul { from { opacity: 0; transform: translateY(4px); } }
</style>
