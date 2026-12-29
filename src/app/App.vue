<script setup lang="ts">
import { computed, nextTick, onUnmounted, ref, watch } from 'vue'
import { RouterLink, RouterView, useRoute, useRouter } from 'vue-router'
import LoopLoader from '../components/LoopLoader.vue'
import { pendingRequests } from '../services/activity'
import SiteHeader from '../components/SiteHeader.vue'
import SiteFooter from '../components/SiteFooter.vue'
import { useSession } from '../services/session'

import { services } from '../services'

const route = useRoute()
const admin = computed(() => route.path === '/admin' || route.path.startsWith('/admin/'))
let leavingStudio = false
function leaveStudio() {
  leavingStudio = true
  void services.signOut().catch(() => console.warn('Session revocation failed'))
  useSession().signOut()
  leavingStudio = false
  void router.replace('/')
}
const { session } = useSession()
const content = ref<HTMLElement>()
const router = useRouter()
const navigating = ref(false)
let destination = ''
let hideTimer: number | undefined
const stopStart = router.beforeEach((to, from) => {
  if (to.path === from.path) return
  window.clearTimeout(hideTimer)
  destination = to.fullPath
  hideTimer = window.setTimeout(() => { navigating.value = true }, 140)
})
function finishNavigation(to: { fullPath: string }) {
  if (to.fullPath !== destination) return
  window.clearTimeout(hideTimer)
  navigating.value = false
}
const stopFinish = router.afterEach(finishNavigation)
const stopError = router.onError((_, to) => finishNavigation(to))
onUnmounted(() => {
  stopStart()
  stopFinish()
  stopError()
  window.clearTimeout(hideTimer)
})

watch(() => route.fullPath.split('#', 1)[0], (_page, _previous, onCleanup) => {
  if (!content.value || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

  const fade = content.value.animate(
    [{ opacity: 0.76 }, { opacity: 1 }],
    { duration: 180, easing: 'ease-out' },
  )
  onCleanup(() => fade.cancel())
}, { flush: 'post' })

watch(() => session.member, member => {
  if (!member && !leavingStudio && route.meta.requiresMember) void router.replace({ name: 'sign-in', query: { next: String(route.name) } })
}, { flush: 'sync' })

watch(() => route.path, async () => {
  document.title = `${String(route.meta.title ?? 'Loop Fashion')} | Loop`
  await nextTick()
  content.value?.focus({ preventScroll: true })
})
</script>

<template>
  <a class="skip-link" href="#content">Skip to content</a>
  <div :class="admin ? 'studio-frame' : 'public-frame'">
  <header v-if="admin" class="studio-bar">
    <RouterLink class="wordmark" :to="route.path">LOOP</RouterLink>
    <span class="studio-name">Studio</span>
    <div v-if="route.name === 'admin' && session.member" class="identity">
      <b aria-hidden="true">{{ session.member.displayName?.slice(0,1).toUpperCase() || 'A' }}</b>
      <div><strong>{{ session.member.displayName?.toLowerCase() === 'admin' ? 'Administrator' : session.member.displayName + ' · Admin' }}</strong><small>{{ session.member.email }}</small></div>
    </div>
    <button v-if="route.name === 'admin'" @click="leaveStudio">Sign out</button>
    <small v-else-if="route.meta.previewNotice" class="badge">Preview</small>
  </header>
  <SiteHeader v-else :account="route.meta.account === true" />
  <main id="content" ref="content" tabindex="-1">
    <RouterView :key="route.name === 'admin' || route.meta.previewNotice ? route.fullPath : route.path" v-if="!route.meta.requiresMember || session.member" />
  </main>
  <footer v-if="admin" class="studio-foot"><strong>LOOP</strong> Content studio <span>© {{ new Date().getFullYear() }}</span></footer>
  <SiteFooter v-else />
  </div>
  <LoopLoader v-if="navigating || pendingRequests" class="activity" compact label="Loading…" />
</template>

<style scoped>
.public-frame { display:contents; }
.studio-frame #content { display:flex; flex-direction:column; }
.studio-frame {
  width:100%; min-height:100vh; min-height:100dvh; display:flex; flex-direction:column;
  --gutter:max(clamp(1rem,5vw,4rem), calc((100% - 70rem)/2));
  background:#fafafa;
}
.studio-bar,.studio-foot { display:flex; align-items:center; gap:.7rem; padding:.9rem var(--gutter); }
.studio-bar { background:#111; color:white; position:relative; }
.studio-bar::after {content:"";position:absolute;inset:auto var(--gutter) 0;height:1px;background:#ffffff26}
.studio-bar :focus-visible {outline-color:white}
.studio-bar .wordmark { color:white; font-size:clamp(1.15rem,4vw,1.7rem); }
.studio-name { font-size:.95rem; color:#ddd; padding-left:.85rem; border-left:1px solid #555; }
.studio-bar button,.badge { margin-left:1rem; padding:0 .95rem; min-height:44px; border-radius:2rem; background:#ffffff0d; border:1px solid #ffffff45; color:white; font-size:.85rem; }
.studio-bar button:hover {background:white;color:#111}
.badge {margin-left:auto;display:grid;place-items:center;min-height:32px}
.identity {margin-left:auto;display:flex;align-items:center;gap:.7rem;min-width:0;overflow-wrap:anywhere;font-size:.88rem}
.identity b {flex:none;width:2.55rem;aspect-ratio:1;display:grid;place-items:center;background:#333;border-radius:50%;font-size:1.1rem}
.identity small {display:block;color:#ccc;font-size:.78rem}
.studio-foot { font-size:.8rem; color:#555; background:transparent;border-top:1px solid #ddd; }
.studio-foot span { margin-left:auto; }
@media(max-width:40rem){
  .studio-bar {flex-wrap:wrap;gap:.65rem;padding-block:.75rem}
  .identity {order:1;flex-basis:100%;margin:0;font-size:.8rem}
  .identity b {width:2rem}
  .studio-bar button {margin-left:auto}
}
.loop-loader.activity {
  position: fixed;
  bottom: calc(1rem + env(safe-area-inset-bottom));
  left: 50%;
  transform: translateX(-50%);
  z-index: 100;
  pointer-events: none;
  padding: .75rem 1.1rem;
  border-radius: 2rem;
  background: #111;
  color: white;
  box-shadow: 0 4px 18px #0002;
  font-size: .875rem;
}
.studio-frame ~ .activity { left:auto;right:1rem;transform:none;bottom:.35rem; }
main:has(.loop-loader) ~ .activity { display: none; }
</style>
