<script setup lang="ts">
import { limits } from '../validation/rules'
import LoopLoader from "../components/LoopLoader.vue"
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import AccountPanel from '../components/AccountPanel.vue'
import FormField from '../components/FormField.vue'
import PhotoPicker from '../components/PhotoPicker.vue'
import { useSubmission } from '../features/forms/useSubmission'
import { services } from '../services'
import type { ProfileInput } from '../services/contracts'
import { useSession } from '../services/session'
import { ApiError } from '../services/apiClient'

const { setMember } = useSession()
const profile = reactive<ProfileInput>({ name: '', bio: '', birthDate: '', gender: '', photo: null })
const { busy, error, run } = useSubmission()
const router = useRouter()
const yesterday = new Date()
yesterday.setDate(yesterday.getDate() - 1)
const latestYear = yesterday.getFullYear()
const latestMonth = yesterday.getMonth() + 1
const latestDay = yesterday.getDate()
const birthday = reactive({ day: '', month: '', year: '' })
const years = computed(() => Array.from({ length: 151 }, (_, index) => latestYear - index))
const months = computed(() => Array.from({ length: Number(birthday.year) === latestYear ? latestMonth : 12 }, (_, index) => ({
  value: String(index + 1),
  label: new Date(2000, index, 1).toLocaleString('en', { month: 'short' }),
})))
const days = computed(() => {
  const year = Number(birthday.year)
  const month = Number(birthday.month)
  const limit = year === latestYear && month === latestMonth
    ? latestDay
    : month ? new Date(year || 2000, month, 0).getDate() : 31
  return Array.from({ length: limit }, (_, index) => index + 1)
})
const genderOptions = ['Male', 'Female', 'Prefer not to say']
watch([() => birthday.year, () => birthday.month], () => {
  if (birthday.month && !months.value.some(month => month.value === birthday.month)) birthday.month = ''
  if (birthday.day && !days.value.includes(Number(birthday.day))) birthday.day = ''
})

function selectedBirthDate() {
  const { day, month, year } = birthday
  if (!day && !month && !year) return ''
  if (!day || !month || !year) throw new Error('Select a complete date of birth or leave it empty.')
  if (!months.value.some(option => option.value === month) || !days.value.includes(Number(day))) {
    throw new Error('Your date of birth must be in the past.')
  }
  return `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`
}
const loading = ref(true)
const loadError = ref('')
async function loadProfile() {
  loading.value = true
  loadError.value = ''
  try {
    const existing = await services.getProfile()
    if (existing) {
      Object.assign(profile, existing)
      if (!genderOptions.includes(profile.gender)) profile.gender = ''
      if (existing.birthDate) {
        const [year, month, day] = existing.birthDate.split('-')
        if (year && month && day) Object.assign(birthday, { year, month: String(Number(month)), day: String(Number(day)) })
      }
    }
  } catch (cause) {
    loadError.value = cause instanceof Error ? cause.message : 'Could not load your profile.'
  } finally { loading.value = false }
}
onMounted(loadProfile)

function submit() {
  return run(async () => {
    if (!profile.name.trim()) throw new Error('Enter a profile name.')
    const input = { ...profile, name: profile.name.trim(), bio: profile.bio.trim(), gender: profile.gender.trim(), birthDate: selectedBirthDate() }
    try {
      setMember(await services.saveProfile(input), input.photo)
    } catch (cause) {
      if (input.photo && cause instanceof ApiError && cause.status >= 500) {
        throw new Error('Could not save your profile with this photo. Try again or remove the photo to continue.')
      }
      throw cause
    }
    await router.push({ name: 'interests' })
  })
}
</script>

<template>
  <AccountPanel title="Profile Settings" variant="wide">
    <form class="profile-form" @submit.prevent="submit">
      <LoopLoader v-if="loading" label="Loading your profile…" />
      <p v-if="loadError" class="form-error" role="alert">{{ loadError }} <button type="button" class="text-link" @click="loadProfile">Try again</button></p>
      <PhotoPicker v-model="profile.photo" label="upload picture" placeholder="profile image" />
      <div class="profile-fields profile-details-fields">
        <FormField v-model="profile.name" label="Profile name" name="name" placeholder="Your profile name" :maxlength="limits.profileName" required />
        <FormField v-model="profile.bio" label="Bio" name="bio" placeholder="A little about you" :maxlength="limits.bio" />
        <fieldset class="profile-birthday">
          <legend>Date of birth <span>(optional)</span></legend>
          <div class="birthday-selects">
            <select v-model="birthday.day" aria-label="Birth day" autocomplete="bday-day">
              <option value="">Day</option>
              <option v-for="day in days" :key="day" :value="String(day)">{{ day }}</option>
            </select>
            <select v-model="birthday.month" aria-label="Birth month" autocomplete="bday-month">
              <option value="">Month</option>
              <option v-for="month in months" :key="month.value" :value="month.value">{{ month.label }}</option>
            </select>
            <select v-model="birthday.year" aria-label="Birth year" autocomplete="bday-year">
              <option value="">Year</option>
              <option v-for="year in years" :key="year" :value="String(year)">{{ year }}</option>
            </select>
          </div>
        </fieldset>
        <label class="form-field profile-gender">
          <span>Gender <small>(optional)</small></span>
          <select v-model="profile.gender" name="gender" autocomplete="sex">
            <option value="">Select gender</option>
            <option v-for="gender in genderOptions" :key="gender" :value="gender">{{ gender }}</option>
          </select>
        </label>
      </div>
      <p v-if="error" role="alert" class="form-error">{{ error }}</p>
      <button class="button align-end profile-next" :disabled="busy || loading || !!loadError">
        <LoopLoader v-if="busy" compact label="Saving…" />
        <template v-else>Next</template>
      </button>
    </form>
  </AccountPanel>
</template>

<style scoped>
.profile-details-fields { gap: 1rem 1.15rem; align-items: start; }
.profile-details-fields :deep(.form-field > span), .profile-birthday legend { margin-inline-start: .3rem; font-size: .9rem; font-weight: 500; }
.profile-details-fields :deep(input), .profile-details-fields select { min-height: 3rem; border: 1px solid #c9c9c9; border-radius: .85rem; background-color: #fafafa; color: var(--color-ink); }
.profile-details-fields :deep(input:focus), .profile-details-fields select:focus { outline: 2px solid var(--color-ink); outline-offset: 2px; background-color: var(--color-paper); }
.profile-details-fields :deep(input::placeholder) { color: #777; }
.profile-birthday { min-width: 0; margin: 0; padding: 0; border: 0; }
.profile-birthday legend { margin-bottom: .25rem; }
.profile-birthday legend span, .profile-gender small { font-size: .75rem; font-weight: 400; color: var(--color-muted); }
.birthday-selects { display: grid; grid-template-columns: minmax(0, .9fr) minmax(0, 1.1fr) minmax(0, 1fr); gap: .4rem; }
.profile-details-fields select { appearance: none; width: 100%; min-width: 0; padding: .7rem 1.65rem .7rem .7rem; font: inherit; background-image: linear-gradient(45deg, transparent 50%, currentColor 50%), linear-gradient(135deg, currentColor 50%, transparent 50%); background-position: calc(100% - 13px) 50%, calc(100% - 9px) 50%; background-size: 4px 4px; background-repeat: no-repeat; }
.birthday-selects select { font-size: .86rem; }
.profile-next { min-height: 3rem; }
@media (max-width: 42rem) {
  .profile-details-fields { grid-template-columns: minmax(0, 1fr); }
  .profile-next { width: 100%; }
}
@media (max-width: 22rem) {
  .birthday-selects { gap: .3rem; }
  .birthday-selects select { padding-inline-start: .5rem; padding-inline-end: 1.3rem; background-position: calc(100% - 11px) 50%, calc(100% - 7px) 50%; }
}
</style>
