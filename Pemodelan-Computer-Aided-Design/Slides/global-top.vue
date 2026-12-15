<!-- global-top.vue — header slide 2+: logo, judul slide dari frontmatter, roda gigi berputar. -->
<template>
  <div v-if="currentPage !== 1" class="gh">
    <div class="gh-l"><img src="/Only-Logo-UMB.png" alt="UMB" /><span>PEMODELAN CAD</span></div>
    <transition name="gh-swap" mode="out-in"><div class="gh-t" :key="currentPage">{{ judul }}</div></transition>
    <RodaGigi class="gh-g" :a="16" :b="10" :sudut="-25" :periode="14" />
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useNav } from '@slidev/client'
import RodaGigi from './components/RodaGigi.vue'
const { currentPage, currentSlideRoute } = useNav()
const judul = computed(() => currentSlideRoute.value?.meta?.slide?.title || '')
</script>

<style scoped>
.gh { position: fixed; top: 0; left: 0; right: 0; height: 44px; z-index: 100; background: #0a0a0a; border-bottom: 1px solid #3a3a3e; display: flex; align-items: center; justify-content: space-between; padding: 0 20px; }
.gh-l { display: flex; align-items: center; gap: 10px; font: 700 13px 'Outfit', sans-serif; letter-spacing: .06em; color: #ffd60a; } .gh-l img { height: 24px; }
.gh-t { position: absolute; left: 50%; transform: translateX(-50%); font: 600 16px 'Outfit', sans-serif; color: #f5f5f5; white-space: nowrap; background: #1a1a1b; border: 1px solid #3a3a3e; border-radius: 999px; padding: 4px 18px; }
.gh-g { height: 30px; width: auto; stroke-width: 5; }
.gh-swap-enter-active, .gh-swap-leave-active { transition: opacity .25s; } .gh-swap-enter-from, .gh-swap-leave-to { opacity: 0; }
</style>
