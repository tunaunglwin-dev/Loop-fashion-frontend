<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import type { RouteLocationRaw } from 'vue-router'
import { useSession } from '../services/session'
import { isAdmin } from '../services/access'
import { services } from '../services'

defineProps<{ account: boolean }>()
const { session, signOut } = useSession()
const route = useRoute()
const router = useRouter()
const accountMenu = ref<HTMLDetailsElement>()
const drawer = ref<HTMLDialogElement>()
const drawerOpen = ref(false)
const mobileViewport = window.matchMedia('(max-width: 42rem)')

interface MenuLink {
  label: string
  to: RouteLocationRaw
}

const mainLinks = computed<MenuLink[]>(() => [
  { to: '/explore', label: 'Explore' },
  ...(session.member ? [{ to: { name: 'fit-check' }, label: 'Fit Check' }] : []),
  { to: '/shop', label: 'Shop' },
  { to: '/contact', label: 'Contact' },
])
const accountLinks = computed<MenuLink[]>(() => [
  ...(isAdmin(session.member) ? [{ label: 'Admin dashboard', to: '/admin' }] : []),
  { label: 'Profile Settings', to: { name: 'profile' } },
  ...(session.member?.ownedShopId ? [{ label: 'My storefront', to: { name: 'shop', query: { shop: session.member.ownedShopId } } }] : []),
  ...(!session.member?.ownedShopId ? [{ label: 'Create page', to: { name: 'register-shop' } }] : []),
  { label: 'Favourite hashtags', to: { name: 'interests' } },
  { label: 'Body metrics', to: { name: 'body-metrics' } },
])

watch(() => route.fullPath, () => {
  if (accountMenu.value) accountMenu.value.open = false
  closeDrawer()
})

function openDrawer() {
  if (!drawer.value || drawer.value.open) return
  drawer.value.showModal()
  drawerOpen.value = true
}

function closeDrawer() {
  drawerOpen.value = false
  drawer.value?.close()
}

function closeOnDesktop(event: MediaQueryListEvent) {
  if (!event.matches) closeDrawer()
}

onMounted(() => mobileViewport.addEventListener('change', closeOnDesktop))
onBeforeUnmount(() => mobileViewport.removeEventListener('change', closeOnDesktop))

const signingOut = ref(false)

async function leaveAccount() {
  if (signingOut.value) return
  signingOut.value = true
  closeDrawer()
  try {
    void services.signOut().catch(() => console.warn('Could not revoke the server session.'))
    if (route.meta.requiresMember) await router.replace('/explore')
  } finally {
    signOut()
    signingOut.value = false
  }
}
</script>

<template>
  <header :class="account ? 'account-header' : 'site-header'">
    <RouterLink class="wordmark" to="/explore" aria-label="Loop home">LOOP</RouterLink>
    <nav v-if="!account" class="desktop-nav" aria-label="Main navigation">
      <RouterLink v-for="link in mainLinks" :key="link.label" :to="link.to">{{ link.label }}</RouterLink>
      <details v-if="session.member" ref="accountMenu" class="profile-menu">
        <summary aria-label="Account menu">
          <img v-if="session.member.avatarUrl" :src="session.member.avatarUrl" alt="" width="52" height="52" />
          <span v-else class="account-avatar-placeholder" aria-hidden="true"></span>
        </summary>
        <div class="profile-menu-links">
          <RouterLink v-for="link in accountLinks" :key="link.label" :to="link.to" @click="accountMenu && (accountMenu.open = false)">{{ link.label }}</RouterLink>
          <button type="button" @click="leaveAccount">Sign out</button>
        </div>
      </details>
      <RouterLink v-else to="/sign-in">sign in</RouterLink>
    </nav>
    <button
      v-if="!account"
      type="button"
      class="drawer-toggle"
      aria-label="Open menu"
      aria-haspopup="dialog"
      aria-controls="mobile-navigation"
      :aria-expanded="drawerOpen"
      @click="openDrawer"
    >
      <span class="drawer-menu-icon" aria-hidden="true"></span>
    </button>
  </header>

  <Teleport v-if="!account" to="body">
    <dialog
      id="mobile-navigation"
      ref="drawer"
      class="mobile-drawer"
      aria-labelledby="mobile-navigation-title"
      @cancel.prevent="closeDrawer"
      @click.self="closeDrawer"
    >
      <div class="mobile-drawer-content">
        <div class="drawer-header">
          <h2 id="mobile-navigation-title" class="sr-only">Menu</h2>
          <RouterLink class="wordmark" to="/explore" aria-label="Loop home" @click="closeDrawer">LOOP</RouterLink>
          <button class="drawer-close" type="button" aria-label="Close menu" autofocus @click="closeDrawer">
            <span aria-hidden="true">×</span>
          </button>
        </div>
        <nav class="drawer-links" aria-label="Mobile navigation">
          <RouterLink v-for="link in mainLinks" :key="link.label" :to="link.to" @click="closeDrawer">{{ link.label }}</RouterLink>
        </nav>
        <div v-if="session.member" class="drawer-account">
          <p class="drawer-member">
            <img v-if="session.member.avatarUrl" :src="session.member.avatarUrl" alt="" width="40" height="40" />
            <span v-else class="account-avatar-placeholder" aria-hidden="true"></span>
            <span>{{ session.member.displayName }}</span>
          </p>
          <nav class="drawer-links" aria-label="Account">
            <RouterLink v-for="link in accountLinks" :key="link.label" :to="link.to" @click="closeDrawer">{{ link.label }}</RouterLink>
          </nav>
          <button class="button button-outline drawer-sign-in" type="button" @click="leaveAccount">Sign out</button>
        </div>
        <RouterLink v-else class="button drawer-sign-in" to="/sign-in" @click="closeDrawer">Sign in</RouterLink>
      </div>
    </dialog>
  </Teleport>
</template>
