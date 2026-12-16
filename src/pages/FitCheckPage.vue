<script setup lang="ts">
import { reactive, shallowRef } from 'vue'
import PhotoPicker from '../components/PhotoPicker.vue'
import OutfitCard from '../components/OutfitCard.vue'
import { useSubmission } from '../features/forms/useSubmission'
import { useCollection } from '../features/catalog/useCollection'
import { services } from '../services'
import type { FitCheckInput, LoopServices } from '../services/contracts'
import { useDemoSession } from '../services/demoSession'

const form = reactive<FitCheckInput>({ occasion: '', style: '', photo: null })
const { session } = useDemoSession()
const occasions = ['Campus', 'Café hangout', 'Work', 'Weekend']
const { items: tags, error: tagError, busy: loading, reload } = useCollection(() => services.listTags())
const { busy, error, run } = useSubmission()
const result = shallowRef<Awaited<ReturnType<LoopServices['checkFit']>>>()

function submit() {
  return run(async () => {
    result.value = undefined
    result.value = await services.checkFit(form)
  })
}
</script>

<template>
  <section class="content-shell">
    <div class="page-intro">
      <h1>Fit Check</h1>
      <p>Choose where you’re going and how you want to dress. Add a photo to preview your look.</p>
      <RouterLink class="fit-metrics-link text-link" :to="{ name: 'body-metrics' }">
        {{ Object.keys(session.bodyMetrics).length ? 'Edit body metrics' : 'Add optional body metrics' }}
      </RouterLink>
    </div>
    <form class="surface content-form fit-form" @submit.prevent="submit">
      <PhotoPicker v-model="form.photo" label="add outfit photo" placeholder="outfit photo" />
      <div class="content-form-fields">
        <label class="form-field"><span>Occasion</span>
          <select v-model="form.occasion" required>
            <option value="" disabled>Choose an occasion</option>
            <option v-for="occasion in occasions" :key="occasion">{{ occasion }}</option>
          </select>
        </label>
        <label class="form-field"><span>Style</span>
          <select v-model="form.style" required :disabled="loading || !!tagError">
            <option value="" disabled>{{ loading ? 'Loading styles…' : 'Choose a style' }}</option>
            <option v-for="tag in tags" :key="tag">{{ tag }}</option>
          </select>
        </label>
      </div>
      <p v-if="tagError" role="alert">{{ tagError }} <button type="button" class="text-link" @click="reload">Try again</button></p>
      <p class="form-note">Demo suggestions use your style and occasion. The photo stays on this device.</p>
      <p v-if="error" class="form-error" role="alert">{{ error }}</p>
      <button class="button align-end" :disabled="busy || loading || !!tagError">Get suggestions</button>
    </form>
    <section v-if="result" class="fit-results" aria-labelledby="suggestions">
      <h2 id="suggestions" tabindex="-1">Outfit suggestions</h2>
      <p role="status">{{ result.note }}</p>
      <div class="catalog-grid shop-grid">
        <OutfitCard v-for="outfit in result.outfits" :key="outfit.id" :outfit="outfit" />
      </div>
    </section>
  </section>
</template>
