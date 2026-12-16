<script setup lang="ts">
import { reactive } from 'vue'
import { useRouter } from 'vue-router'
import AccountPanel from '../components/AccountPanel.vue'
import FormField from '../components/FormField.vue'
import PhotoPicker from '../components/PhotoPicker.vue'
import { useSubmission } from '../features/forms/useSubmission'
import { services } from '../services'
import type { ProfileInput } from '../services/contracts'
import { useDemoSession } from '../services/demoSession'

const { setMember } = useDemoSession()
const profile = reactive<ProfileInput>({ name: '', bio: '', birthDate: '', gender: '', photo: null })
const { busy, error, run } = useSubmission()
const router = useRouter()
const today = new Date().toLocaleDateString('en-CA')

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
      <PhotoPicker v-model="profile.photo" label="upload picture" placeholder="profile image" />
      <div class="profile-fields">
        <FormField v-model="profile.name" label="profile name" name="name" maxlength="60" required />
        <FormField v-model="profile.bio" label="bio" name="bio" maxlength="250" />
        <FormField v-model="profile.birthDate" label="date of birth" name="birthdate" type="date" :max="today" autocomplete="bday" />
        <FormField v-model="profile.gender" label="gender" name="gender" maxlength="50" />
      </div>
      <p v-if="error" role="alert" class="form-error">{{ error }}</p>
      <button class="button align-end" :disabled="busy">Next</button>
    </form>
  </AccountPanel>
</template>
