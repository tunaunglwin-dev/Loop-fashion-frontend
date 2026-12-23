<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import AccountPanel from '../components/AccountPanel.vue'
import FormField from '../components/FormField.vue'
import { useSubmission } from '../features/forms/useSubmission'
import { services } from '../services'
import { useDemoSession } from '../services/demoSession'
import { OTP_MAX_ATTEMPTS, OtpVerificationError } from '../services/otpVerification'

const code = ref('')
const notice = ref('')
const { busy, error, run } = useSubmission()
const { session, setMember, beginVerification, recordOtpFailure } = useDemoSession()
const router = useRouter()
const remaining = computed(() => Math.max(0, OTP_MAX_ATTEMPTS - session.otpAttempts))
const blocked = computed(() => session.otpBlockReason !== null)
const blockMessage = computed(() => session.otpBlockReason === 'limit'
  ? 'Too many incorrect attempts. Request a new verification code to continue.'
  : 'This verification code is no longer active. Request a new code to continue.')

function verify() {
  if (blocked.value) return
  return run(async () => {
    notice.value = ''
    if (!session.challenge) throw new Error('Start sign-up again to get a new code.')
    try {
      setMember(await services.verifyOtp(session.challenge.challengeId, code.value))
    } catch (cause) {
      if (cause instanceof OtpVerificationError) {
        recordOtpFailure(cause.reason)
        if (blocked.value) return
      }
      throw cause
    }
    await router.push('/profile/setup')
  })
}

function resend() {
  return run(async () => {
    notice.value = ''
    if (!session.challenge) throw new Error('Start sign-up again to get a new code.')
    const challenge = await services.resendOtp(session.challenge.challengeId)
    beginVerification(challenge)
    code.value = ''
    notice.value = challenge.demoCode ? `Your demo code is ${challenge.demoCode}.` : 'A new code was sent.'
  })
}
</script>

<template>
  <AccountPanel title="Verify OTP" variant="short">
    <form class="account-fields otp-form" @submit.prevent="verify">
      <FormField v-model="code" label="Enter the six-digit code from your email" name="code" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}" maxlength="6" :disabled="busy || blocked" required />
      <button class="button w-full" :disabled="busy || blocked">Verify</button>
      <p v-if="blocked" class="otp-alert form-error" role="alert">{{ blockMessage }}</p>
      <p v-else-if="session.otpAttempts > 0" class="form-note" role="status">{{ remaining }} {{ remaining === 1 ? 'attempt' : 'attempts' }} remaining.</p>
      <p class="account-switch">Didn’t receive a code? <button type="button" class="text-link" :disabled="busy" @click="resend">resend email</button></p>
      <p v-if="notice || (!blocked && session.challenge?.demoCode)" class="form-note" role="status">
        {{ notice || `Demo code: ${session.challenge?.demoCode}` }}
      </p>
      <p v-if="error" class="form-error" role="alert">{{ error }}</p>
    </form>
  </AccountPanel>
</template>

<style scoped>
.otp-alert { padding: .75rem; border: 1px solid currentColor; border-radius: .65rem; background: #fff4f4; text-align: center; overflow-wrap: anywhere; }
</style>
