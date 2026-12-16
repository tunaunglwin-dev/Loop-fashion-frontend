<script setup lang="ts">
import { nextTick, ref, watch } from 'vue'
import { RouterView, useRoute } from 'vue-router'
import SiteHeader from '../components/SiteHeader.vue'
import SiteFooter from '../components/SiteFooter.vue'
import { useDemoSession } from '../services/demoSession'

const route = useRoute()
const { session } = useDemoSession()
const content = ref<HTMLElement>()

watch(() => route.fullPath.split('#', 1)[0], (_page, _previous, onCleanup) => {
  if (!content.value || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

  const fade = content.value.animate(
    [{ opacity: 0.76 }, { opacity: 1 }],
    { duration: 180, easing: 'ease-out' },
  )
  onCleanup(() => fade.cancel())
}, { flush: 'post' })

watch(() => route.path, async () => {
  document.title = `${String(route.meta.title ?? 'Loop Fashion')} | Loop`
  await nextTick()
  content.value?.focus({ preventScroll: true })
})
</script>

<template>
  <a class="skip-link" href="#content">Skip to content</a>
  <SiteHeader :account="route.meta.account === true" />
  <main id="content" ref="content" tabindex="-1">
    <RouterView v-if="!route.meta.requiresMember || session.member" />
  </main>
  <SiteFooter />
</template>
