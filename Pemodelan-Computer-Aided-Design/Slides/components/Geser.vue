<!-- Geser.vue — slider bertema: label (HTML), nilai, dan satuan. -->
<template>
  <label class="gs">
    <span class="gs-lb" v-html="label"></span>
    <input type="range" :min="min" :max="max" :step="step" :value="modelValue" :style="{ '--p': persen + '%' }"
      @input="$emit('update:modelValue', Number($event.target.value))" @keydown.stop />
    <b>{{ tampil ?? modelValue }}</b>
  </label>
</template>

<script setup>
import { computed } from 'vue'
const props = defineProps({ label: String, min: Number, max: Number, step: Number, modelValue: Number, tampil: String })
defineEmits(['update:modelValue'])
const persen = computed(() => ((props.modelValue - props.min) / (props.max - props.min)) * 100)
</script>

<style scoped>
.gs { display: grid; grid-template-columns: auto 1fr auto; align-items: center; gap: 10px; font-size: 14px; color: #d1d1d6; }
.gs b { font-family: 'Outfit', sans-serif; color: #fff; min-width: 62px; text-align: right; font-size: 15px; }
.gs input { appearance: none; height: 6px; border-radius: 6px; width: 100%; cursor: pointer; background: linear-gradient(90deg, #ffd60a var(--p), #3a3a3e var(--p)); }
.gs input::-webkit-slider-thumb { appearance: none; width: 20px; height: 20px; border-radius: 50%; background: #ffd60a; border: 4px solid #0a0a0a; outline: 2px solid #ffd60a; }
.gs input::-moz-range-thumb { width: 14px; height: 14px; border-radius: 50%; background: #ffd60a; border: 3px solid #0a0a0a; }
</style>
