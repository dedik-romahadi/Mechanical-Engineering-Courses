<!--
  Quiz.vue — Soal pilihan ganda interaktif.
-->
<template>
  <div class="quiz">
    <div class="quiz-head">
      <span class="quiz-no" v-if="n">{{ n }}</span>
      <span class="quiz-q" v-html="q"></span>
    </div>
    <div class="quiz-opts">
      <button v-for="(opt, i) in options" :key="i" class="quiz-opt" :class="stateOf(i)" @click="pick(i)">
        <span class="quiz-key">{{ letters[i] }}</span>
        <span class="quiz-text" v-html="opt"></span>
        <span class="quiz-mark" v-if="revealed && i === answer">✓</span>
        <span class="quiz-mark wrong" v-else-if="revealed && i === selected">✗</span>
      </button>
    </div>
    <transition name="quiz-fade">
      <div v-if="revealed" class="quiz-feedback" :class="correct ? 'ok' : 'no'">
        <div class="quiz-verdict">
          {{ correct ? '🎉 Tepat!' : '✗ Belum tepat' }}
          <span class="quiz-ans" v-if="!correct">— Jawaban: <b>{{ letters[answer] }}</b></span>
        </div>
        <div class="quiz-explain" v-if="explain" v-html="explain"></div>
        <button class="quiz-retry" @click="reset">Coba lagi ↺</button>
      </div>
    </transition>
    <div v-if="revealed && correct" class="quiz-burst" aria-hidden="true">
      <span class="cf-emoji">🎉</span>
      <i v-for="k in 28" :key="k" class="cf" :style="cfStyle(k)"></i>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
const props = defineProps({
  q: { type: String, default: '' },
  options: { type: Array, default: () => [] },
  answer: { type: Number, default: 0 },
  explain: { type: String, default: '' },
  n: { type: [Number, String], default: null },
})
const letters = ['A', 'B', 'C', 'D', 'E', 'F']
const selected = ref(null)
const revealed = ref(false)
const correct = computed(() => selected.value === props.answer)
function pick(i) { if (revealed.value) return; selected.value = i; revealed.value = true }
function reset() { selected.value = null; revealed.value = false }
function stateOf(i) {
  if (!revealed.value) return ''
  if (i === props.answer) return 'is-correct'
  if (i === selected.value) return 'is-wrong'
  return 'is-dim'
}
/* Konfeti reward saat jawaban benar (deterministik per-indeks). */
const cfColors = ['#ffd60a', '#f5f5f5', '#a1a1a6', '#ffc300']
function cfStyle(k) {
  const ang = (k / 28) * Math.PI * 2 + (k % 3) * 0.35
  const dist = 100 + (k % 5) * 26
  const tx = Math.cos(ang) * dist
  const ty = Math.sin(ang) * dist * 0.5 + 75
  const sz = 6 + (k % 4) * 2
  return {
    '--tx': tx.toFixed(0) + 'px',
    '--ty': ty.toFixed(0) + 'px',
    '--r': (((k * 67) % 360) + 360) + 'deg',
    width: sz + 'px',
    height: (sz + (k % 2) * 4) + 'px',
    background: cfColors[k % cfColors.length],
    animationDelay: ((k % 6) * 22) + 'ms',
  }
}
</script>

<style scoped>
.quiz {
  border: 1px solid #3a3a3e;
  border-radius: 22px;
  background: #1a1a1b;
  padding: 15px 24px;
  margin: 5px 0;
  color: #f1f5f9;
  position: relative;
  transition: border-color 0.22s ease, box-shadow 0.22s ease;
}
.quiz:hover { border-color: rgba(255,214,10,0.5); box-shadow: 0 0 0 1px rgba(255,214,10,0.15), 0 6px 24px rgba(255,214,10,0.12); }
.quiz-head { display: flex; align-items: baseline; gap: 8px; margin-bottom: 14px; }
.quiz-no {
  flex: none; display: inline-flex; align-items: center; justify-content: center;
  width: 28px; height: 28px; border-radius: 50%;
  background: #ffd60a; color: #0a0a0a; font-weight: 700; font-size: 15px;
}
.quiz-q { font-size: 19px; font-weight: 600; line-height: 1.32; }
.quiz-opts { display: flex; flex-direction: column; gap: 8px; }
.quiz-opt {
  display: flex; align-items: center; gap: 9px;
  text-align: left; width: 100%;
  padding: 10px 14px; border-radius: 14px;
  border: 1px solid #3a3a3e; background: #141414;
  color: #f5f5f5; font-size: 16px; cursor: pointer;
  transition: all 0.15s ease;
}
.quiz-opt:hover { border-color: #ffd60a; background: #1a1a1b; }
.quiz-key {
  flex: none; width: 26px; height: 26px; border-radius: 50%;
  display: inline-flex; align-items: center; justify-content: center;
  background: rgba(255,214,10,.14); color: #ffd60a; font-weight: 700; font-size: 14px;
}
.quiz-text { flex: 1; }
.quiz-mark { font-weight: 800; color: #22c55e; }
.quiz-mark.wrong { color: #ff5c5c; }
.quiz-opt.is-correct { border-color: #22c55e; background: rgba(34,197,94,0.1); }
.quiz-opt.is-correct .quiz-key { background: #22c55e; color: #0a0a0a; }
.quiz-opt.is-wrong { border-color: #ff5c5c; background: rgba(255,92,92,0.1); }
.quiz-opt.is-wrong .quiz-key { background: #ff5c5c; color: #0a0a0a; }
.quiz-opt.is-dim { opacity: 0.5; }
.quiz-feedback { margin-top: 12px; padding: 10px 12px; border-radius: 6px; font-size: 15px; }
.quiz-feedback.ok { background: rgba(34,197,94,0.1); border: 1px solid rgba(34,197,94,0.35); }
.quiz-feedback.no { background: rgba(255,92,92,0.1); border: 1px solid rgba(255,92,92,0.35); }
.quiz-verdict { font-weight: 700; margin-bottom: 4px; }
.quiz-ans { font-weight: 500; }
.quiz-explain { color: #d1d1d6; line-height: 1.45; }
.quiz-retry {
  margin-top: 8px; font-size: 12px; color: #ffd60a;
  background: transparent; border: 1px solid #ffd60a;
  border-radius: 4px; padding: 3px 10px; cursor: pointer;
}
.quiz-retry:hover { background: #ffd60a; color: #0a0a0a; }
.quiz-fade-enter-active { transition: all 0.25s ease; }
.quiz-fade-enter-from { opacity: 0; transform: translateY(-6px); }

/* Reward saat benar: panel "pop" + konfeti menyembur dari kartu. */
.quiz-feedback.ok { animation: quiz-pop .42s cubic-bezier(.2,1.4,.4,1); }
@keyframes quiz-pop { 0% { transform: scale(.96); } 55% { transform: scale(1.025); } 100% { transform: scale(1); } }
.quiz-burst { position: absolute; left: 50%; top: 52%; width: 0; height: 0; pointer-events: none; z-index: 5; }
.cf {
  position: absolute; border-radius: 2px;
  transform: translate(-50%, -50%); opacity: 0;
  animation: cf-pop 1150ms cubic-bezier(.15,.7,.3,1) forwards;
}
@keyframes cf-pop {
  0% { opacity: 1; transform: translate(-50%, -50%) scale(.3) rotate(0deg); }
  78% { opacity: 1; }
  100% { opacity: 0; transform: translate(calc(-50% + var(--tx)), calc(-50% + var(--ty))) scale(.9) rotate(var(--r)); }
}
.cf-emoji {
  position: absolute; left: 50%; top: 50%; font-size: 32px; line-height: 1;
  transform: translate(-50%, -50%) scale(.3); opacity: 0;
  animation: cf-emoji 750ms ease-out forwards;
}
@keyframes cf-emoji {
  0% { opacity: 0; transform: translate(-50%, -50%) scale(.3); }
  30% { opacity: 1; transform: translate(-50%, -50%) scale(1.3); }
  100% { opacity: 0; transform: translate(-50%, -64%) scale(1.5); }
}
@media (prefers-reduced-motion: reduce) {
  .quiz-burst { display: none; }
  .quiz-feedback.ok { animation: none; }
}
</style>
