<script setup lang="ts">
import { computed, reactive } from 'vue'
import { useRouter } from 'vue-router'
import AccountPanel from '../components/AccountPanel.vue'
import { useSubmission } from '../features/forms/useSubmission'
import { services } from '../services'
import type { BodyMetrics, SkinTone } from '../services/contracts'
import { useDemoSession } from '../services/demoSession'

const measurements = [
  { key: 'heightCm', label: 'height', min: 120, max: 220, initial: 160, unit: 'cm' },
  { key: 'weightKg', label: 'weight', min: 30, max: 180, initial: 75, unit: 'kg' },
  { key: 'shoulderWidthCm', label: 'shoulder width', min: 25, max: 70, initial: 38, unit: 'cm' },
  { key: 'footLengthCm', label: 'foot size', min: 18, max: 35, initial: 25, unit: 'cm' },
] as const
const tones = [
  { id: 'light', label: 'Light', color: '#ffceb6' },
  { id: 'light-medium', label: 'Light medium', color: '#febda3' },
  { id: 'medium', label: 'Medium', color: '#ffc48e' },
  { id: 'tan', label: 'Tan', color: '#d5a169' },
  { id: 'deep', label: 'Deep', color: '#825c34' },
  { id: 'dark', label: 'Dark', color: '#503425' },
] satisfies { id: SkinTone; label: string; color: string }[]
const skinTypes = ['Dry', 'Normal', 'Combination', 'Oily'] as const
const undertones = ['Cool', 'Neutral', 'Warm'] as const

const router = useRouter()
const { session, setBodyMetrics } = useDemoSession()
const { busy, error, run } = useSubmission()
const draft = reactive<BodyMetrics>({ ...session.bodyMetrics })
const skinIndex = computed(() => draft.skinType ? skinTypes.indexOf(draft.skinType) : 1)
const undertoneIndex = computed(() => draft.undertone ? undertones.indexOf(draft.undertone) : 1)

function valueFrom(event: Event) {
  return (event.target as HTMLInputElement).valueAsNumber
}

function next() {
  return run(async () => {
    const payload = { ...draft }
    if (Object.keys(payload).length) await services.saveBodyMetrics(payload)
    setBodyMetrics(payload)
    await router.push({ name: 'fit-check' })
  })
}
</script>

<template>
  <AccountPanel title="Select Body Metrics" variant="wide">
    <form class="body-metrics-form" @submit.prevent="next">
      <p class="form-note">These measurements are optional. Demo suggestions use your occasion and style.</p>
      <div class="metrics-fields">
        <label v-for="field in measurements" :key="field.key" class="metric">
          <span>{{ field.label }}</span>
          <input
            type="range"
            :min="field.min" :max="field.max" :value="draft[field.key] ?? field.initial"
            :aria-valuetext="draft[field.key] === undefined ? 'Not set' : `${draft[field.key]} ${field.unit}`"
            :disabled="busy"
            @input="draft[field.key] = valueFrom($event)"
          />
          <output>{{ draft[field.key] === undefined ? '—' : `${draft[field.key]} ${field.unit}` }}</output>
        </label>

        <fieldset :disabled="busy" class="metric-tones">
          <legend>skin tone</legend>
          <div class="tone-options">
            <label v-for="tone in tones" :key="tone.id" class="tone-option" :style="{ '--swatch': tone.color }">
              <input v-model="draft.skinTone" type="radio" name="skin-tone" :value="tone.id" />
              <span class="sr-only">{{ tone.label }}</span>
            </label>
          </div>
        </fieldset>

        <label class="metric">
          <span>skin type</span>
          <input type="range" min="0" :max="skinTypes.length - 1" :value="skinIndex" :disabled="busy"
            :aria-valuetext="draft.skinType ?? 'Not set'" @input="draft.skinType = skinTypes[valueFrom($event)]" />
          <output>{{ draft.skinType ?? '—' }}</output>
        </label>
        <label class="metric">
          <span>undertone</span>
          <input type="range" min="0" :max="undertones.length - 1" :value="undertoneIndex" :disabled="busy"
            :aria-valuetext="draft.undertone ?? 'Not set'" @input="draft.undertone = undertones[valueFrom($event)]" />
          <output>{{ draft.undertone ?? '—' }}</output>
        </label>
      </div>

      <p v-if="error" class="form-error" role="alert">{{ error }}</p>
      <div class="body-metrics-actions">
        <RouterLink :to="{ name: 'fit-check' }" class="button button-outline">Back to Fit Check</RouterLink>
        <button class="button" :disabled="busy">{{ busy ? 'Saving…' : 'Save measurements' }}</button>
      </div>
    </form>
  </AccountPanel>
</template>
