<script setup lang="ts">
defineProps<{ label: string; compact?: boolean }>()
</script>

<template>
  <Transition name="finish" :duration="{ enter: 0, leave: 180 }">
    <span class="loop-loader" :class="{ compact }" role="status">
      <span class="wordmark" aria-hidden="true">
        <span v-for="(letter, index) in 'LOOP'" :key="index" :style="{ animationDelay: index * 110 + 'ms' }">{{ letter }}</span>
      </span>
      {{ label }}
    </span>
  </Transition>
</template>

<style scoped>
.loop-loader {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1rem;
  padding: 2.5rem 0;
  font-size: .875rem;
}
.wordmark {
  position: relative;
  display: inline-flex;
  gap: .07em;
  font: 750 2.25rem/1 'Lexend Variable', sans-serif;
  padding-bottom: .24em;
}
.wordmark::before, .wordmark::after {
  content: '';
  position: absolute;
  bottom: 0;
  left: 0;
  height: .075em;
  background: currentColor;
  border-radius: 1em;
}
.wordmark::before { width: 100%; opacity: .14; }
.wordmark::after {
  width: 100%;
  transform-origin: left;
  animation: sweep 1.6s ease-in-out infinite;
}
.finish-leave-active {
  position: absolute;
  pointer-events: none;
  transition: opacity 70ms 110ms;
}
.finish-leave-to { opacity: 0; }
.finish-leave-active .wordmark::after {
  animation: none;
  transform: scaleX(1);
}
.compact { flex-direction: row; padding: 0; gap: .7rem; font-size: inherit; }
.compact .wordmark { font-size: .85rem; }
.wordmark > span { animation: lift 1.55s ease-in-out infinite; }
@media (prefers-reduced-motion: reduce) {
  .wordmark > span { animation-name: glint; }
  .wordmark::after { animation-duration: 2.4s; }
}
@keyframes glint {
  0%, 60%, 100% { opacity: 1; }
  25% { opacity: .45; }
}
@keyframes lift {
  0%, 48%, 100% { transform: translateY(0); }
  22% { transform: translateY(-.26em) rotate(-6deg); }
  36% { transform: translateY(.035em); }
}
@keyframes sweep {
  0% { transform: translateX(0) scaleX(0); }
  45% { transform: translateX(12%) scaleX(.6); }
  100% { transform: translateX(100%) scaleX(0); }
}
</style>
