<script setup lang="ts">
import { limits } from '../validation/rules'
import LoopLoader from "../components/LoopLoader.vue"
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import FeedStory from '../features/catalog/FeedStory.vue'
import { useCollection } from '../features/catalog/useCollection'
import { services } from '../services'
import type { Outfit } from '../services/contracts'

const route = useRoute()
const query = ref('')
const featuredRegion = ref<HTMLElement>()
const matchId = ref<string>()
const matchesExpanded = ref(true)
const viewingMatches = ref(false)
const phoneLayout = window.matchMedia('(max-width: 42rem)')
const onPhone = ref(phoneLayout.matches)
function syncLayout() {
  onPhone.value = phoneLayout.matches
  viewingMatches.value = false
}
onMounted(() => phoneLayout.addEventListener('change', syncLayout))
onUnmounted(() => phoneLayout.removeEventListener('change', syncLayout))
const matchesVisible = computed(() => matchesExpanded.value && (!onPhone.value || viewingMatches.value))
const matchTrigger = ref<HTMLButtonElement>()
const matchesTitle = ref<HTMLElement>()
const { items: outfits, busy, error, reload } = useCollection(signal => services.listOutfits(signal))
const needle = computed(() => query.value.trim().toLowerCase().replace(/^#/, ''))
const filtered = computed(() => outfits.value.filter(outfit => {
  return [outfit.name, ...outfit.tags].join(' ').toLowerCase().includes(needle.value)
}))
const featured = computed(() => filtered.value.find(outfit => outfit.id === route.query.look) ?? filtered.value[0])
const stories = computed(() => featured.value ? [featured.value, ...filtered.value.filter(outfit => outfit !== featured.value)] : [])
const activeMatch = computed(() => stories.value.find(outfit => outfit.id === matchId.value) ?? featured.value)
const related = computed(() => {
  const active = activeMatch.value
  const others = filtered.value.filter(outfit => outfit !== active)
  const sameStyle = (outfit: Outfit) => outfit.tags.some(tag => active?.tags.includes(tag))
  return [...others.filter(sameStyle), ...others.filter(outfit => !sameStyle(outfit))]
})
watch(() => route.query.style, style => {
  query.value = typeof style === 'string' ? style : ''
}, { immediate: true })
watch(() => route.query.look, async look => {
  if (!look) return
  await nextTick()
  featuredRegion.value?.querySelector('h2')?.focus({ preventScroll: true })
})

function filterStyle(tag: string) {
  query.value = tag
  featuredRegion.value?.scrollIntoView({ block: 'nearest' })
}

watch([query, () => route.query.look], () => {
  matchId.value = undefined
  viewingMatches.value = false
})

async function showMatches(outfit: Outfit, trigger: HTMLButtonElement) {
  const alreadyOpen = matchesVisible.value && activeMatch.value?.id === outfit.id
  matchId.value = outfit.id
  matchTrigger.value = trigger
  matchesExpanded.value = !alreadyOpen
  viewingMatches.value = onPhone.value && !alreadyOpen
  if (!matchesExpanded.value) return
  await nextTick()
  matchesTitle.value?.focus({ preventScroll: true })
  matchesTitle.value?.scrollIntoView({ block: 'nearest' })
}

function closeMatches() {
  if (!matchesExpanded.value) return
  matchesExpanded.value = false
  viewingMatches.value = false
  void nextTick(() => matchTrigger.value?.focus())
}
</script>

<template>
  <section class="home-feed page-width" :class="{ 'home-feed--matches': featured, 'home-feed--viewing-matches': viewingMatches }" aria-labelledby="feed-title">
    <h1 id="feed-title" class="sr-only">Explore outfits</h1>
    <div class="home-search">
      <label class="catalog-search">
        <span class="sr-only">Search outfits</span>
        <input v-model="query" type="search" :maxlength="limits.search" placeholder="Search" />
      </label>
    </div>
    <div ref="featuredRegion" class="home-feature">
      <LoopLoader v-if="busy" label="Loading outfits…" />
      <p v-else-if="error" class="feed-notice" role="alert">
        {{ error }} <button type="button" class="text-link" @click="reload">Try again</button>
      </p>
      <div v-else-if="!featured" class="feed-notice feed-empty">
        <p role="status">{{ query ? 'No outfits match your search.' : 'No outfits are available yet.' }}</p>
        <button v-if="query" type="button" class="button button-outline compact-button" @click="query = ''">Clear search</button>
        <RouterLink v-else class="button compact-button" to="/shop">Browse shops</RouterLink>
      </div>
      <FeedStory v-else :key="featured.id" :outfit="featured" primary
        :matches-open="matchesVisible && activeMatch?.id === featured.id"
        @filter="filterStyle" @matches="showMatches(featured, $event)"
      />
    </div>

    <section v-if="featured" id="outfit-matches" class="feed-matches" aria-labelledby="matches-title" @keydown.esc="closeMatches">
      <div class="feed-matches-heading">
        <button class="feed-matches-back" type="button" aria-label="Back to outfits" @click="closeMatches">←</button>
        <h2 id="matches-title" ref="matchesTitle" tabindex="-1">Match Outfits</h2>
        <button class="feed-matches-fold" type="button" :aria-expanded="matchesExpanded" aria-controls="match-photos"
          :aria-label="matchesExpanded ? 'Fold matching outfits' : 'Expand matching outfits'"
          @click="matchesExpanded = !matchesExpanded">{{ matchesExpanded ? '−' : '+' }}</button>
      </div>
      <div v-show="matchesExpanded" id="match-photos">
      <p v-if="!related.length" class="feed-notice" role="status">No other outfits match these filters.</p>
      <ul v-else class="feed-gallery">
        <li v-for="outfit in related" :key="outfit.id">
          <RouterLink :to="{ path: '/explore', query: { style: route.query.style, look: outfit.id } }">
            <img v-if="outfit.image" :src="outfit.image" :alt="outfit.name" width="275" height="426" loading="lazy" />
            <span v-else class="feed-gallery-placeholder">{{ outfit.name }}</span>
          </RouterLink>
        </li>
      </ul>
      </div>
    </section>

    <div v-if="stories.length > 1" class="reel-sequence">
      <FeedStory v-for="outfit in stories.slice(1)" :key="outfit.id" :outfit="outfit"
        :matches-open="matchesVisible && activeMatch?.id === outfit.id"
        @filter="filterStyle" @matches="showMatches(outfit, $event)"
      />
    </div>
  </section>
</template>
