import { isAdmin, signedInHome } from '../services/access'
import { createRouter, createWebHistory, type LocationQuery } from 'vue-router'
import { useSession } from '../services/session'

export function shopQuery(query: LocationQuery) {
  const result: Record<string, string> = {}
  for (const key of ['shop', 'outfit']) {
    const id = query[key]
    if (typeof id === 'string' && /^\d{1,19}$/.test(id)) result[key] = id
  }
  return result
}

export const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  scrollBehavior(to, from, saved) {
    return saved ?? (to.fullPath === from.fullPath ? false : { top: 0 })
  },
  routes: [
    ...(import.meta.env.DEV && ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname) ? [{
      path: '/admin/preview', name: 'admin-preview', component: () => import('../pages/AdminPage.vue'),
      meta: { title: 'Admin preview', previewNotice: 'Local preview - Photos stay on this device. Publishing is disabled.' },
    }] : []),
    { path: '/', component: () => import('../pages/LandingPage.vue'), meta: { title: 'Fashion close to home' } },
    { path: '/explore', component: () => import('../pages/ExplorePage.vue'), meta: { title: 'Explore' } },
    { path: '/shop', name: 'shop', component: () => import('../pages/ShopPage.vue'), meta: { title: 'Shop', requiresMember: true } },
    { path: '/contact', component: () => import('../pages/ContactPage.vue'), meta: { title: 'Contact' } },
    { path: '/fit-check', name: 'fit-check', component: () => import('../pages/FitCheckPage.vue'), meta: { title: 'Fit Check', requiresMember: true } },
    { path: '/sign-in', name: 'sign-in', component: () => import('../pages/CredentialsPage.vue'), props: { registration: false }, meta: { title: 'Sign in' } },
    { path: '/sign-up', name: 'sign-up', component: () => import('../pages/CredentialsPage.vue'), props: { registration: true }, meta: { title: 'Sign up' } },
    { path: '/admin', name: 'admin', component: () => import('../pages/AdminPage.vue'), meta: { title: 'Admin dashboard', requiresMember: true } },
    { path: '/admin/sign-in', redirect: '/sign-in' },
    { path: '/shop/sign-in', name: 'owner-login', component: () => import('../pages/CredentialsPage.vue'), props: { registration: false, portal: 'owner' }, meta: { title: 'Shop owner sign in' } },
    { path: '/shop/sign-up', name: 'owner-register', component: () => import('../pages/CredentialsPage.vue'), props: { registration: true, portal: 'owner' }, meta: { title: 'Shop owner registration' } },
    { path: '/shop/register', name: 'register-shop', component: () => import('../pages/RegisterShopPage.vue'), meta: { title: 'Register a shop page', requiresMember: true } },
    { path: '/verify', name: 'verify', component: () => import('../pages/OtpPage.vue'), meta: { title: 'Verify OTP', account: true } },
    { path: '/profile/setup', name: 'profile', component: () => import('../pages/ProfilePage.vue'), meta: { title: 'Profile Settings', requiresMember: true } },
    { path: '/profile/body-metrics', name: 'body-metrics', component: () => import('../pages/BodyMetricsPage.vue'), meta: { title: 'Select Body Metrics', requiresMember: true } },
    { path: '/interests', name: 'interests', component: () => import('../pages/InterestsPage.vue'), meta: { title: 'Select your favourites', requiresMember: true } },
    { path: '/:pathMatch(.*)*', component: () => import('../pages/NotFoundPage.vue'), meta: { title: 'Page not found' } },
  ],
})

router.beforeEach(to => {
  const { session } = useSession()
  if (to.path === '/' && session.member) return isAdmin(session.member) ? '/admin' : '/explore'
  if (to.name === 'admin' && !isAdmin(session.member)) return session.member ? '/explore' : '/sign-in'
  if (to.name === 'register-shop' && !session.member) return '/shop/sign-in'
  if (session.member && ['sign-in', 'sign-up', 'verify', 'owner-login', 'owner-register'].includes(String(to.name))) return signedInHome(session.member)
  if (to.meta.requiresMember && !session.member) {
    return { name: 'sign-in', query: { next: String(to.name), ...(to.name === 'shop' ? shopQuery(to.query) : {}) } }
  }
})
