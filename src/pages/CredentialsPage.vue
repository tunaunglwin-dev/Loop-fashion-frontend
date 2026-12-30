<script setup lang="ts">
import { onBeforeUnmount } from 'vue'
import LoopLoader from "../components/LoopLoader.vue"
import { ref, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import AccountPanel from '../components/AccountPanel.vue'
import FormField from '../components/FormField.vue'
import { useSubmission } from '../features/forms/useSubmission'
import { services } from '../services'
import { useSession } from '../services/session'

import { VerificationRequired } from '../services/authApi'
import { shopQuery } from '../app/router'
import { hydrateMember } from '../services/contentApi'
import { signedInHome, isAdmin, isOwner } from '../services/access'
import { limits } from '../validation/rules'

const props = defineProps<{ registration: boolean; portal?: 'owner' }>()
const username = ref('')
const email = ref('')
const password = ref('')
const { busy, error, run } = useSubmission()
const router = useRouter()
const request = new AbortController()
onBeforeUnmount(() => request.abort())
const route = useRoute()
const { beginVerification, setMember } = useSession()

function destinationAfterSignIn() {
  const next = route.query.next
  if (next === 'shop') return { name: 'shop', query: shopQuery(route.query) }
  if (typeof next === 'string' && ['fit-check', 'register-shop', 'interests', 'profile', 'body-metrics'].includes(next)) return { name: next }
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
      const challenge = await services.register({ ...credentials, roleName: props.portal === 'owner' ? 'SHOP_OWNER' : 'USER', username: username.value.trim() }, request.signal)
      beginVerification(challenge)
      await router.replace({ name: 'verify' })
    } else {
      let member
      try {
        member = await services.signIn(credentials, request.signal)
      } catch (cause) {
        if (!(cause instanceof VerificationRequired)) throw cause
        beginVerification({ challengeId: credentials.email.toLowerCase() })
        await router.replace({ name: 'verify' })
        return
      }
      if (props.portal === 'owner' && !isOwner(member)) {
        void services.signOut().catch(() => undefined)
        throw new Error('Use your shop owner account or register a new one.')
      }
      setMember(member)
      const destination = destinationAfterSignIn()
      void hydrateMember(member)
      await router.replace(isAdmin(member) ? '/admin' : destination ?? signedInHome(member))
    }
  })
}

</script>

<template>
  <AccountPanel :title="portal === 'owner' ? (registration ? 'Create shop owner account' : 'Shop owner sign in') : registration ? 'Create Account' : 'Login Account'">
    <form class="account-fields credentials-form" :class="{ 'credentials-form--sign-in': !registration }" @submit.prevent="submit">
      <p v-if="!registration && route.query.next === 'shop'" class="form-note">Sign in to browse shops.</p>
      <FormField :disabled="busy" v-if="registration" v-model="username" label="username" name="username" autocomplete="username" minlength="3" :maxlength="limits.username" required />
      <FormField :disabled="busy" v-model="email" label="email" name="email" type="email" autocomplete="email" :maxlength="limits.email" required />
      <FormField :disabled="busy" v-model="password" label="password" name="password" type="password" :autocomplete="registration ? 'new-password' : 'current-password'" :minlength="registration ? 8 : undefined" :maxlength="registration ? limits.password : limits.loginPassword" required />
      <p v-if="error" class="form-error" role="alert">{{ error }}</p>
      <button class="button w-full credentials-submit" type="submit" :disabled="busy">
        <LoopLoader v-if="busy" compact :label="registration ? 'Signing up…' : 'Signing in…'" />
        <template v-else>{{ registration ? 'Sign Up' : 'Sign in' }}</template>
      </button>
      <p v-if="!busy" class="account-switch">
        {{ registration ? 'Already have an account?' : 'New to Loop?' }}
        <RouterLink :to="portal === 'owner' ? (registration ? '/shop/sign-in' : '/shop/sign-up') : registration ? '/sign-in' : '/sign-up'">{{ registration ? 'Sign in' : 'Sign up' }}</RouterLink>
      </p>
      <RouterLink v-if="portal === 'owner'" class="account-switch" to="/sign-in">Personal sign in</RouterLink>
    </form>
  </AccountPanel>
</template>
