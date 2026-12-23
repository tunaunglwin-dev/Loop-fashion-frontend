<script setup lang="ts">
import { ref, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import AccountPanel from '../components/AccountPanel.vue'
import FormField from '../components/FormField.vue'
import { useSubmission } from '../features/forms/useSubmission'
import { services } from '../services'
import { useDemoSession } from '../services/demoSession'
import googleMark from '../assets/google-mark.png'
import { apiEnabled } from '../services/apiConfig'

const props = defineProps<{ registration: boolean }>()
const username = ref('')
const email = ref('')
const password = ref('')
const { busy, error, run } = useSubmission()
const router = useRouter()
const route = useRoute()
const { beginVerification, setMember } = useDemoSession()

function destinationAfterSignIn() {
  const next = route.query.next
  if (next === 'fit-check') return { name: next }
}

watch(() => props.registration, () => {
  password.value = ''
  error.value = ''
})

function submit() {
  return run(async () => {
    const credentials = { email: email.value.trim(), password: password.value }
    if (props.registration) {
      if (!username.value.trim()) throw new Error('Enter a username.')
      const challenge = await services.register({ ...credentials, username: username.value.trim() })
      beginVerification(challenge)
      await router.push({ name: 'verify' })
    } else {
      const member = await services.signIn(credentials)
      setMember(member)
      const destination = destinationAfterSignIn()
      if (destination) {
        await router.replace(destination)
      } else {
        await router.push(member.ownedShopId ? { name: 'shop', query: { shop: member.ownedShopId } } : '/explore')
      }
    }
  })
}

function googleDemo() {
  return run(async () => {
    const isRegistration = props.registration
    setMember(await services.continueWithGoogle())
    if (isRegistration) await router.push({ name: 'profile' })
    else await router.replace(destinationAfterSignIn() ?? '/explore')
  })
}
</script>

<template>
  <AccountPanel :title="registration ? 'Create Account' : 'Login Account'">
    <form class="account-fields credentials-form" :class="{ 'credentials-form--sign-in': !registration }" @submit.prevent="submit">
      <p v-if="!apiEnabled" class="form-note auth-preview-notice">Preview mode. Use sample account details.</p>
      <FormField v-if="registration" v-model="username" label="username" name="username" autocomplete="username" minlength="3" maxlength="50" required />
      <FormField v-model="email" label="email" name="email" type="email" autocomplete="email" maxlength="254" required />
      <FormField v-model="password" label="password" name="password" type="password" :autocomplete="registration ? 'new-password' : 'current-password'" :minlength="registration ? 8 : undefined" :maxlength="registration && apiEnabled ? 72 : 128" required />
      <p v-if="error" class="form-error" role="alert">{{ error }}</p>
      <button class="button w-full credentials-submit" type="submit" :disabled="busy">{{ registration ? 'Sign Up' : 'Sign in' }}</button>
      <div class="form-divider"><span>OR</span></div>
      <button class="button button-outline google-button w-full" type="button" :disabled="busy || apiEnabled" aria-describedby="google-demo" @click="googleDemo">
        <img :src="googleMark" width="28" height="28" alt="" /> continue with Google
      </button>
      <span id="google-demo" :class="apiEnabled ? 'form-note' : 'sr-only'">{{ apiEnabled ? 'Google sign-in is coming soon.' : 'Opens a demo session. Google account access will be available after API integration.' }}</span>
      <p class="account-switch">
        {{ registration ? 'Already have an account?' : 'New to Loop?' }}
        <RouterLink :to="registration ? '/sign-in' : '/sign-up'">{{ registration ? 'Sign in' : 'Sign up' }}</RouterLink>
      </p>
    </form>
  </AccountPanel>
</template>
