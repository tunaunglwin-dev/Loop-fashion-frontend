<script setup lang="ts">
import { nextTick, reactive, ref, shallowRef, watch } from 'vue'
import PhotoPicker from '../components/PhotoPicker.vue'
import OutfitCard from '../components/OutfitCard.vue'
import { useSubmission } from '../features/forms/useSubmission'
import { useCollection } from '../features/catalog/useCollection'
import { services } from '../services'
import type { FitCheckInput, LoopServices } from '../services/contracts'
import { useDemoSession } from '../services/demoSession'

const { session, setFitCheckDraft } = useDemoSession()
const form = reactive<FitCheckInput>({ ...session.fitCheckDraft })
watch(form, () => setFitCheckDraft(form), { flush: 'sync' })
const occasions = ['Campus', 'Café hangout', 'Work', 'Weekend']
const { items: tags, error: tagError, busy: loading, reload } = useCollection(() => services.listTags())
const { busy, error, run } = useSubmission()
const result = shallowRef<Awaited<ReturnType<LoopServices['checkFit']>>>()
const suggestionsHeading = ref<HTMLHeadingElement>()

function submit() {
  return run(async () => {
    result.value = await services.checkFit(form)
    await nextTick()
    suggestionsHeading.value?.focus({ preventScroll: true })
    suggestionsHeading.value?.scrollIntoView({ block: 'start' })
  })
}
</script>

<template>
  <section class="content-shell fit-check-page">
    <div class="page-intro">
      <h1>Fit Check</h1>
      <p>Pick an occasion and a style to find outfit ideas.</p>
    </div>
    <form class="surface fit-workspace" @submit.prevent="submit">
      <fieldset class="fit-preferences" :disabled="busy">
        <legend>Your plans</legend>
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
        <p v-if="tagError" role="alert">{{ tagError }} <button type="button" class="text-link" @click="reload">Try again</button></p>
      </fieldset>
      <section class="fit-photo-panel" aria-labelledby="fit-photo">
        <h2 id="fit-photo">Outfit photo <span class="form-note">(optional)</span></h2>
        <PhotoPicker v-model="form.photo" variant="outfit" label="Add photo" placeholder="Preview your look" />
        <p class="form-note">JPG, PNG or WebP up to 8 MB. Your photo stays on this device.</p>
      </section>
      <div class="fit-submit-row">
        <p v-if="error" class="form-error" role="alert">{{ error }}</p>
        <button class="button" :disabled="busy || loading || !!tagError">{{ busy ? 'Finding suggestions…' : 'Get suggestions' }}</button>
      </div>
    </form>
    <aside class="fit-metrics-card" aria-labelledby="fit-metrics">
      <div>
        <h2 id="fit-metrics">Body metrics <span class="form-note">(optional)</span></h2>
        <p class="form-note">Save measurements and skin tone to your profile.</p>
      </div>
      <RouterLink class="button button-outline form-action-link" :to="{ name: 'body-metrics' }">
        {{ Object.keys(session.bodyMetrics).length ? 'Edit body metrics' : 'Add body metrics' }} <span aria-hidden="true">→</span>
      </RouterLink>
    </aside>
    <section v-if="result" class="fit-results" aria-labelledby="suggestions">
      <h2 id="suggestions" ref="suggestionsHeading" tabindex="-1">Outfit suggestions</h2>
      <p role="status">{{ result.note }}</p>
      <div class="catalog-grid shop-grid">
        <OutfitCard v-for="outfit in result.outfits" :key="outfit.id" :outfit="outfit" />
      </div>
    </section>
  </section>
</template>
