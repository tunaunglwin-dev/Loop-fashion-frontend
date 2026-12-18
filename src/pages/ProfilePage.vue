<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import AccountPanel from '../components/AccountPanel.vue'
import FormField from '../components/FormField.vue'
import PhotoPicker from '../components/PhotoPicker.vue'
import { useSubmission } from '../features/forms/useSubmission'
import { services } from '../services'
import type { ProfileInput } from '../services/contracts'
import { useDemoSession } from '../services/demoSession'
import { apiEnabled } from '../services/apiConfig'

const { setMember } = useDemoSession()
const profile = reactive<ProfileInput>({ name: '', bio: '', birthDate: '', gender: '', photo: null })
const { busy, error, run } = useSubmission()
const router = useRouter()
const today = new Date().toLocaleDateString('en-CA')
const loading = ref(apiEnabled)
const loadError = ref('')
async function loadProfile() {
  if (!apiEnabled) return
  loading.value = true
  loadError.value = ''
  try {
    const existing = await services.getProfile()
    if (existing) Object.assign(profile, existing)
  } catch (cause) {
    loadError.value = cause instanceof Error ? cause.message : 'Could not load your profile.'
  } finally { loading.value = false }
}
onMounted(loadProfile)

function submit() {
  return run(async () => {
    if (!profile.name.trim()) throw new Error('Enter a profile name.')
    const input = { ...profile, name: profile.name.trim(), bio: profile.bio.trim(), gender: profile.gender.trim() }
    setMember(await services.saveProfile(input), input.photo)
    await router.push({ name: 'interests' })
  })
}
</script>

<template>
  <AccountPanel title="Create Profile" variant="wide">
    <form class="profile-form" @submit.prevent="submit">
      <p v-if="loading" class="form-note" role="status">Loading your profile…</p>
      <p v-if="loadError" class="form-error" role="alert">{{ loadError }} <button type="button" class="text-link" @click="loadProfile">Try again</button></p>
      <PhotoPicker v-model="profile.photo" label="upload picture" placeholder="profile image" />
      <div class="profile-fields">
        <FormField v-model="profile.name" label="profile name" name="name" :maxlength="apiEnabled ? 50 : 60" required />
        <FormField v-model="profile.bio" label="bio" name="bio" maxlength="250" />
        <FormField v-model="profile.birthDate" label="date of birth" name="birthdate" type="date" :max="today" autocomplete="bday" />
        <FormField v-model="profile.gender" label="gender" name="gender" maxlength="50" />
      </div>
      <p v-if="error" role="alert" class="form-error">{{ error }}</p>
      <button class="button align-end" :disabled="busy || loading || !!loadError">Next</button>
    </form>
  </AccountPanel>
</template>
