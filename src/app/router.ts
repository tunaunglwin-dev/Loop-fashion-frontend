import { createRouter, createWebHistory } from 'vue-router'
import { useDemoSession } from '../services/demoSession'

export const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  scrollBehavior(to, from, saved) {
    return saved ?? (to.fullPath === from.fullPath ? false : { top: 0 })
  },
  routes: [
    { path: '/', component: () => import('../pages/LandingPage.vue'), meta: { title: 'Fashion close to home' } },
    { path: '/explore', component: () => import('../pages/ExplorePage.vue'), meta: { title: 'Explore' } },
    { path: '/shop', name: 'shop', component: () => import('../pages/ShopPage.vue'), meta: { title: 'Shop' } },
    { path: '/contact', component: () => import('../pages/ContactPage.vue'), meta: { title: 'Contact' } },
    { path: '/fit-check', name: 'fit-check', component: () => import('../pages/FitCheckPage.vue'), meta: { title: 'Fit Check', requiresMember: true } },
    { path: '/sign-in', name: 'sign-in', component: () => import('../pages/CredentialsPage.vue'), props: { registration: false }, meta: { title: 'Sign in' } },
    { path: '/sign-up', name: 'sign-up', component: () => import('../pages/CredentialsPage.vue'), props: { registration: true }, meta: { title: 'Sign up' } },
    { path: '/shop/register', name: 'register-shop', component: () => import('../pages/RegisterShopPage.vue'), meta: { title: 'Register a shop page', requiresMember: true } },
    { path: '/verify', name: 'verify', component: () => import('../pages/OtpPage.vue'), meta: { title: 'Verify OTP', account: true } },
    { path: '/profile/setup', name: 'profile', component: () => import('../pages/ProfilePage.vue'), meta: { title: 'Create profile', requiresMember: true } },
    { path: '/profile/body-metrics', name: 'body-metrics', component: () => import('../pages/BodyMetricsPage.vue'), meta: { title: 'Select Body Metrics', requiresMember: true } },
    { path: '/interests', name: 'interests', component: () => import('../pages/InterestsPage.vue'), meta: { title: 'Select your favourites', requiresMember: true } },
    { path: '/:pathMatch(.*)*', component: () => import('../pages/NotFoundPage.vue'), meta: { title: 'Page not found' } },
  ],
})

router.beforeEach(to => {
  const { session } = useDemoSession()
  if (to.name === 'verify' && !session.challenge) return { name: 'sign-up' }
  if (to.meta.requiresMember && !session.member) {
    return to.name === 'fit-check'
      ? { name: 'sign-in', query: { next: to.name } }
      : { name: 'sign-in' }
  }
})
