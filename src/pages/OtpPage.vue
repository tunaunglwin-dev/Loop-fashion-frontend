<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import AccountPanel from '../components/AccountPanel.vue'
import FormField from '../components/FormField.vue'
import { useSubmission } from '../features/forms/useSubmission'
import { services } from '../services'
import { useDemoSession } from '../services/demoSession'

const code = ref('')
const notice = ref('')
const { busy, error, run } = useSubmission()
const { session, setMember, beginVerification } = useDemoSession()
const router = useRouter()

function verify() {
  return run(async () => {
    notice.value = ''
    if (!session.challenge) throw new Error('Start sign-up again to get a new code.')
    setMember(await services.verifyOtp(session.challenge.challengeId, code.value))
    await router.push('/profile/setup')
  })
}

function resend() {
  return run(async () => {
    notice.value = ''
    if (!session.challenge) throw new Error('Start sign-up again to get a new code.')
    const challenge = await services.resendOtp(session.challenge.challengeId)
    beginVerification(challenge)
    notice.value = challenge.demoCode ? `Your demo code is ${challenge.demoCode}.` : 'A new code was sent.'
  })
}
</script>

<template>
  <AccountPanel title="Verify OTP" variant="short">
    <form class="account-fields otp-form" @submit.prevent="verify">
      <FormField v-model="code" label="Enter the six-digit code from your email" name="code" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}" maxlength="6" required />
      <button class="button w-full" :disabled="busy">Verify</button>
      <p class="account-switch">Didn’t receive a code? <button type="button" class="text-link" :disabled="busy" @click="resend">resend email</button></p>
      <p v-if="notice || session.challenge?.demoCode" class="form-note" role="status">
        {{ notice || `Demo code: ${session.challenge?.demoCode}` }}
      </p>
      <p v-if="error" class="form-error" role="alert">{{ error }}</p>
    </form>
  </AccountPanel>
</template>
