<!-- DataContoh.vue — angka masukan contoh modul, di kanan persamaan dalam kotak .rumus.
     prop `isi`: daftar teks; bagian di antara @…@ dirender KaTeX, sisanya teks biasa. Angka sama dengan contoh modul.
     Pembatasnya @, bukan $, supaya markdown Slidev tidak ikut merender rumus di dalam atribut.
     Label dan chip sebaris dan mengisi sisa lebar kotak, supaya kotak rumus tidak menambah tinggi slide. -->
<template>
  <div class="dc">
    <span class="dc-j">Data contoh</span>
    <span v-for="(t, i) in isi" :key="i" class="dc-c" :style="{ animationDelay: 0.25 + i * 0.07 + 's' }" v-html="olah(t)"></span>
  </div>
</template>

<script setup>
import katex from 'katex'
defineProps({ isi: { type: Array, required: true } })
const olah = (t) => t.split('@').map((b, i) => (i % 2 ? katex.renderToString(b, { throwOnError: false }) : b)).join('')
</script>

<style scoped>
.dc { flex: 1 1 0; min-width: 300px; display: flex; flex-wrap: wrap; align-items: center; gap: 4px 5px; border-left: 1px solid #3a3a3e; padding-left: 14px; text-align: left; }
.dc-j { font: 700 10.5px/1 'Outfit', sans-serif; letter-spacing: .08em; text-transform: uppercase; color: #ffd60a; margin-right: 2px; }
.dc-c { background: #232325; border: 1px solid #3a3a3e; border-radius: 999px; padding: 0 8px; font-size: 12px; line-height: 1.55; color: #fff; white-space: nowrap; animation: muncul .45s cubic-bezier(.22,1,.36,1) both; }
.dc-c :deep(.katex) { font-size: 1.05em; color: #fff; }
@keyframes muncul { from { opacity: 0; transform: translateY(4px); } }
</style>
