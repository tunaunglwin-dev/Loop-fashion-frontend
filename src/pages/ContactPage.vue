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
  <section class="content-shell contact-page">
    <div class="page-intro">
      <h1>Contact Loop</h1>
      <p>Send a question about outfits, local shops, or working with Loop.</p>
    </div>
    <div class="contact-layout">
      <form class="surface content-form contact-form" @submit.prevent="submit">
        <h2>Send a message</h2>
        <div class="content-form-fields">
          <FormField v-model="message.name" label="Name" autocomplete="name" maxlength="80" required />
          <FormField v-model="message.email" label="Email" type="email" autocomplete="email" maxlength="254" required />
        </div>
        <FormField v-model="message.message" label="Message" multiline rows="5" maxlength="2000" required />
        <p v-if="error" class="form-error" role="alert">{{ error }}</p>
        <p v-if="notice" class="contact-notice" role="status">{{ notice }}</p>
        <div class="contact-actions">
          <p class="form-note">Demo form. Use sample details.</p>
          <button class="button" :disabled="busy">{{ busy ? 'Submitting…' : 'Submit message' }}</button>
        </div>
      </form>
      <aside class="contact-links" aria-labelledby="contact-browse">
        <h2 id="contact-browse">Looking for a shop?</h2>
        <p class="form-note">Open a shop page to find its contact details, where available.</p>
        <RouterLink class="button button-outline form-action-link" :to="{ name: 'shop' }">Browse shops <span aria-hidden="true">→</span></RouterLink>
      </aside>
    </div>
  </section>
</template>
