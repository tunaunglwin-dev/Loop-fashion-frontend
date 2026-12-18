<script setup lang="ts">
import { computed, nextTick, reactive, ref, shallowRef, watch } from 'vue'
import PhotoPicker from '../components/PhotoPicker.vue'
import { useSubmission } from '../features/forms/useSubmission'
import { useCollection } from '../features/catalog/useCollection'
import { services } from '../services'
import type { FitCheckInput, LoopServices, ShopMatch } from '../services/contracts'
import { useDemoSession } from '../services/demoSession'
import { apiEnabled } from '../services/apiConfig'

const { session, setFitCheckDraft } = useDemoSession()
const form = reactive<FitCheckInput>({ ...session.fitCheckDraft })
watch(form, () => setFitCheckDraft(form), { flush: 'sync' })
const occasions = ['Campus', 'Café hangout', 'Work', 'Weekend']
const { items: tags, error: tagError, busy: loading, reload } = useCollection(() => services.listTags())
const { busy, error, run } = useSubmission()
const result = shallowRef<Awaited<ReturnType<LoopServices['checkFit']>>>()
const { items: catalog, busy: previewBusy } = useCollection(() => services.listOutfits())
const starterIds = ['lean-and-old-skool', 'black-dress', 'striped-knit']
const visibleOutfits = computed(() => {
  if (result.value) return result.value.outfits
  const starters = starterIds.flatMap(id => catalog.value.filter(outfit => outfit.id === id))
  return [...starters, ...catalog.value.filter(outfit => !starterIds.includes(outfit.id))].slice(0, 3)
})
const suggestionsHeading = ref<HTMLHeadingElement>()
const view = ref<'outfits' | 'shops'>('outfits')
const shopMatches = shallowRef<(ShopMatch & { outfitId: string })[]>()
const { busy: shopsBusy, error: shopsError, run: runShops } = useSubmission()

function loadShops() {
  const current = visibleOutfits.value
  if (!current.length || shopMatches.value) return
  return runShops(async () => {
    const groups = await Promise.all(current.map(async outfit =>
      (await services.listShopMatches(outfit.id)).map(match => ({ ...match, outfitId: outfit.id })),
    ))
    if (visibleOutfits.value !== current) return
    const seen = new Set<string>()
    shopMatches.value = groups.flat().filter(({ shop }) => {
      if (seen.has(shop.id)) return false
      seen.add(shop.id)
      return true
    })
  })
}

watch([view, visibleOutfits], ([activeView, outfits], [, previousOutfits]) => {
  if (outfits !== previousOutfits) shopMatches.value = undefined
  if (activeView === 'shops') void loadShops()
})

function submit() {
  return run(async () => {
    result.value = await services.checkFit(form)
    shopMatches.value = undefined
    view.value = 'outfits'
    await nextTick()
    suggestionsHeading.value?.focus({ preventScroll: true })
    suggestionsHeading.value?.scrollIntoView({ block: 'nearest' })
  })
}
</script>

<template>
  <section class="content-shell fit-check-page">
    <h1 class="sr-only">Fit Check</h1>
    <div class="fit-layout">
    <div>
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
        <button class="button" :disabled="busy || shopsBusy || loading || !!tagError">{{ busy ? 'Finding suggestions…' : 'Get suggestions' }}</button>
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
    </div>
    <section class="fit-results" aria-labelledby="suggestions">
      <h2 id="suggestions" ref="suggestionsHeading" tabindex="-1">Suggestions</h2>
      <div class="fit-result-switch" role="group" aria-label="Suggestion type">
        <button type="button" :aria-pressed="view === 'outfits'" @click="view = 'outfits'">Outfits</button>
        <button type="button" :aria-pressed="view === 'shops'" @click="view = 'shops'">Find matching shops</button>
      </div>
      <template v-if="view === 'outfits'">
        <p v-if="result" class="form-note" role="status">{{ result.note }}</p>
        <p v-else class="form-note">Choose an occasion and style to tailor these starter looks.</p>
        <p v-if="!result && previewBusy" class="form-note" role="status">Loading starter looks…</p>
        <div class="fit-result-grid">
          <RouterLink v-for="outfit in visibleOutfits" :key="outfit.id" class="fit-look"
            :to="{ path: '/explore', query: { look: outfit.id } }">
            <img v-if="outfit.image" :src="outfit.image" alt="" width="300" height="400" />
            <span>{{ outfit.name }}</span>
          </RouterLink>
        </div>
        <p v-if="result && !result.outfits.length" role="status">No outfits found.</p>
      </template>
      <p v-else-if="shopsBusy || (!result && previewBusy)" role="status">Loading matching shops…</p>
      <p v-else-if="shopsError" role="alert">{{ shopsError }} <button type="button" class="text-link" @click="loadShops">Try again</button></p>
      <div v-else-if="shopMatches?.length" class="fit-result-grid">
        <article v-for="{ shop, outfitId, material, color } in shopMatches" :key="shop.id" class="matched-shop-card">
          <img v-if="shop.image" :src="shop.image" alt="" width="300" height="200" loading="lazy" />
          <span v-else class="shop-card-placeholder" aria-hidden="true">{{ shop.name }}</span>
          <div>
            <h3>{{ shop.name }}</h3>
            <p v-if="material || color">{{ [material, color].filter(Boolean).join(' · ') }}</p>
            <RouterLink class="button compact-button" :aria-label="`Explore ${shop.name}`"
              :to="{ name: 'shop', query: { shop: shop.id, outfit: outfitId } }">Explore</RouterLink>
          </div>
        </article>
      </div>
      <p v-else role="status">{{ apiEnabled ? 'Outfit-to-shop matching is not available on the current API.' : 'No matching shops found.' }}</p>
    </section>
    </div>
  </section>
</template>
