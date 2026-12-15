<!-- Angka.vue — kartu bacaan besar. status: '' | 'ok' | 'awas' | 'gagal' (hijau/merah hanya untuk makna). -->
<template>
  <div class="ak" :class="status">
    <span class="ak-lb" v-html="label"></span>
    <span class="ak-v">{{ nilai }}<small v-if="satuan"> {{ satuan }}</small></span>
    <span v-if="ket" class="ak-k" v-html="ket"></span>
  </div>
</template>

<script setup>
defineProps({ label: String, nilai: [String, Number], satuan: String, ket: String, status: { type: String, default: '' } })
</script>

<style scoped>
.ak { background: #1a1a1b; border: 1px solid #3a3a3e; border-radius: 18px; padding: 9px 16px; display: grid; gap: 1px; transition: border-color .25s; }
.ak-lb { font-size: 13px; color: #d1d1d6; }
.ak-v { font-family: 'Outfit', sans-serif; font-size: 29px; font-weight: 700; line-height: 1.15; color: #ffd60a; white-space: nowrap; }
.ak-v small { margin-left: 4px; font-size: 15px; font-weight: 500; color: #d1d1d6; }
.ak-k { font-size: 12.5px; color: #a1a1a6; line-height: 1.3; }
.ak.ok { border-color: #22c55e; } .ak.ok .ak-v { color: #22c55e; }
.ak.gagal { border-color: #ff5c5c; } .ak.gagal .ak-v { color: #ff5c5c; }
</style>
