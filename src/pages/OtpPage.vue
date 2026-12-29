<script setup lang="ts">
import { onBeforeUnmount } from 'vue'
import { signedInHome } from '../services/access'
import { checkEmail, limits } from '../validation/rules'
import LoopLoader from "../components/LoopLoader.vue"
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import AccountPanel from '../components/AccountPanel.vue'
import FormField from '../components/FormField.vue'
import { useSubmission } from '../features/forms/useSubmission'
import { services } from '../services'
import { useSession } from '../services/session'
import { OTP_MAX_ATTEMPTS, OtpVerificationError } from '../services/otpVerification'

const code = ref('')
const resending = ref(false)
const notice = ref('')
const { busy, error, run } = useSubmission()
const { session, setMember, beginVerification, recordOtpFailure } = useSession()
const email = ref('')
const router = useRouter()
const request = new AbortController()
onBeforeUnmount(() => request.abort())
const remaining = computed(() => Math.max(0, OTP_MAX_ATTEMPTS - session.otpAttempts))
const blocked = computed(() => session.otpBlockReason !== null)
const blockMessage = computed(() => session.otpBlockReason === 'limit'
  ? 'Too many incorrect attempts. Request a new verification code to continue.'
  : 'This verification code is no longer active. Request a new code to continue.')

function verify() {
  if (blocked.value) return
  return run(async () => {
    notice.value = ''
    const address = session.challenge?.challengeId ?? email.value.trim().toLowerCase()
    checkEmail(address)
    if (!session.challenge) beginVerification({ challengeId: address })
    try {
      setMember(await services.verifyOtp(address, code.value, request.signal))
    } catch (cause) {
      if (cause instanceof OtpVerificationError) {
        recordOtpFailure(cause.reason)
        if (blocked.value) return
      }
      throw cause
    }
    if (session.member) await router.replace(signedInHome(session.member, true))
  })
}

function resend() {
  return run(async () => {
    notice.value = ''
    const address = session.challenge?.challengeId ?? email.value.trim().toLowerCase()
    if (!address) throw new Error('Enter your registration email first.')
    resending.value = true
    const challenge = await services.resendOtp(address, request.signal).finally(() => { resending.value = false })
    beginVerification(challenge)
    code.value = ''
    notice.value = 'A new code was sent.'
  })
}
</script>

<template>
  <AccountPanel title="Verify OTP" variant="short">
    <form class="account-fields otp-form" @submit.prevent="verify">
      <FormField v-if="!session.challenge" v-model="email" label="Registration email" :maxlength="limits.email" type="email" autocomplete="email" required />
      <p v-else class="form-note">Enter the code for {{ session.challenge.challengeId }}.</p>
      <FormField v-model="code" label="Enter the six-digit code from your email" name="code" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}" :maxlength="limits.otp" :disabled="busy || blocked" required />
      <button class="button w-full" :disabled="busy || blocked">
        <LoopLoader v-if="busy" compact :label="resending ? 'Sending…' : 'Verifying…'" />
        <template v-else>Verify</template>
      </button>
      <p v-if="blocked" class="otp-alert form-error" role="alert">{{ blockMessage }}</p>
      <p v-else-if="session.otpAttempts > 0" class="form-note" role="status">{{ remaining }} {{ remaining === 1 ? 'attempt' : 'attempts' }} remaining.</p>
      <p class="account-switch">Didn’t receive a code? <button type="button" class="text-link" :disabled="busy" @click="resend">resend email</button></p>
      <p v-if="notice" class="form-note" role="status">
        {{ notice }}
      </p>
      <p v-if="error" class="form-error" role="alert">{{ error }}</p>
    </form>
  </AccountPanel>
</template>

<style scoped>
.otp-alert { padding: .75rem; border: 1px solid currentColor; border-radius: .65rem; background: #fff4f4; text-align: center; overflow-wrap: anywhere; }
</style>
