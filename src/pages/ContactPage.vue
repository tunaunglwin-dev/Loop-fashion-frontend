<script setup lang="ts">
import { reactive, ref } from 'vue'
import FormField from '../components/FormField.vue'
import { useSubmission } from '../features/forms/useSubmission'
import { services } from '../services'

const message = reactive({ name: '', email: '', message: '' })
const notice = ref('')
const { busy, error, run } = useSubmission()

function submit() {
  return run(async () => {
    notice.value = ''
    const input = { name: message.name.trim(), email: message.email.trim(), message: message.message.trim() }
    if (!input.name || !input.message) throw new Error('Enter your name and a message.')
    const receipt = await services.submitContact(input)
    notice.value = receipt.demo ? 'Demo submission complete. No message was sent.' : 'Your message was sent.'
    Object.assign(message, { name: '', email: '', message: '' })
  })
}
</script>

<template>
  <section class="content-shell content-shell--narrow">
    <div class="page-intro">
      <h1>Contact Loop</h1>
      <p>Send a question about outfits, local shops, or working with Loop.</p>
    </div>
    <form class="surface content-form" @submit.prevent="submit">
      <p class="form-note">Demo form. Use sample details to try a submission.</p>
      <div class="content-form-fields">
        <FormField v-model="message.name" label="Name" autocomplete="name" maxlength="80" required />
        <FormField v-model="message.email" label="Email" type="email" autocomplete="email" maxlength="254" required />
      </div>
      <FormField v-model="message.message" label="Message" multiline rows="3" maxlength="2000" required />
      <p v-if="error" class="form-error" role="alert">{{ error }}</p>
      <p v-if="notice" role="status">{{ notice }}</p>
      <button class="button align-end" :disabled="busy">Submit message</button>
    </form>
  </section>
</template>
