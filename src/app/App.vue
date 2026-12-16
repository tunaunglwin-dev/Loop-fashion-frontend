<script setup lang="ts">
import { nextTick, ref, watch } from 'vue'
import { RouterView, useRoute } from 'vue-router'
import SiteHeader from '../components/SiteHeader.vue'
import SiteFooter from '../components/SiteFooter.vue'
import { useDemoSession } from '../services/demoSession'

const route = useRoute()
const { session } = useDemoSession()
const content = ref<HTMLElement>()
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
