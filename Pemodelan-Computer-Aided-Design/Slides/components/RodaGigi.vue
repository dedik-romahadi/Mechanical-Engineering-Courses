<!-- RodaGigi.vue — sepasang roda gigi berkait, sama dengan hiasan cover halaman modul (scripts/tema-premium/roda_gigi.py). -->
<template>
  <svg :viewBox="kotakLihat" class="rg" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <g v-for="(g, i) in roda" :key="i" :transform="`translate(${g.x} ${g.y}) rotate(${g.fase})`">
      <g class="rg-putar" :style="{ animationDuration: g.periode + 's', animationDirection: i ? 'reverse' : 'normal' }">
        <path :d="g.d" /><circle :r="g.rf * 0.86" /><circle :r="g.rf * 0.42" /><circle :r="g.rf * 0.16" />
        <template v-if="g.n >= 16">
          <circle v-for="k in 6" :key="k" :r="g.rf * 0.14" :cx="0.68 * g.rf * Math.cos((k * Math.PI) / 3)" :cy="0.68 * g.rf * Math.sin((k * Math.PI) / 3)" />
        </template>
      </g>
    </g>
  </svg>
</template>

<script setup>
const props = defineProps({ a: { type: Number, default: 24 }, b: { type: Number, default: 14 }, sudut: { type: Number, default: 145 }, periode: { type: Number, default: 40 } })
const m = 12
function profil(n) {
  const rp = (m * n) / 2, ra = rp + m, rf = rp - 1.25 * m, p = (2 * Math.PI) / n, t = []
  for (let i = 0; i < n; i++) {
    const c = i * p
    for (const [s, r] of [[-0.5, rf], [-0.27, rf], [-0.15, ra], [0.15, ra], [0.27, rf]]) t.push(`${(r * Math.cos(c + s * p)).toFixed(1)} ${(r * Math.sin(c + s * p)).toFixed(1)}`)
  }
  return { d: 'M' + t.join(' L') + ' Z', rf, ra, n }
}
const jarak = (m * (props.a + props.b)) / 2, t = (props.sudut * Math.PI) / 180
const A = profil(props.a), B = profil(props.b), pa = 360 / props.a, pb = 360 / props.b
const roda = [
  { ...A, x: 0, y: 0, fase: props.sudut % pa, periode: props.periode },
  { ...B, x: jarak * Math.cos(t), y: jarak * Math.sin(t), fase: (props.sudut + 180 + pb / 2) % pb, periode: (props.periode * props.b) / props.a },
]
const x0 = Math.min(-A.ra, roda[1].x - B.ra) - 3, x1 = Math.max(A.ra, roda[1].x + B.ra) + 3
const y0 = Math.min(-A.ra, roda[1].y - B.ra) - 3, y1 = Math.max(A.ra, roda[1].y + B.ra) + 3
const kotakLihat = `${x0} ${y0} ${x1 - x0} ${y1 - y0}`
</script>

<style scoped>
.rg { fill: none; stroke: #ffd60a; stroke-width: 2; overflow: visible; }
.rg-putar { animation: rg-putar linear infinite; }
@keyframes rg-putar { to { transform: rotate(360deg); } }
</style>
