<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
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
const matchTrigger = ref<HTMLButtonElement>()
const matchesTitle = ref<HTMLElement>()
const { items: outfits, busy, error, reload } = useCollection(() => services.listOutfits())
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

watch([query, () => route.query.look], () => { matchId.value = undefined })

async function showMatches(outfit: Outfit, trigger: HTMLButtonElement) {
  const alreadyOpen = matchesExpanded.value && activeMatch.value?.id === outfit.id
  matchId.value = outfit.id
  matchTrigger.value = trigger
  matchesExpanded.value = !alreadyOpen
  if (!matchesExpanded.value) return
  await nextTick()
  matchesTitle.value?.focus({ preventScroll: true })
  matchesTitle.value?.scrollIntoView({ block: 'nearest' })
}

function closeMatches() {
  if (!matchesExpanded.value) return
  matchesExpanded.value = false
  matchTrigger.value?.focus()
}
</script>

<template>
  <section class="home-feed page-width" :class="{ 'home-feed--matches': featured }" aria-labelledby="feed-title">
    <h1 id="feed-title" class="sr-only">Explore outfits</h1>
    <div class="home-search">
      <label class="catalog-search">
        <span class="sr-only">Search outfits</span>
        <input v-model="query" type="search" placeholder="Search" />
      </label>
    </div>
    <div ref="featuredRegion" class="home-feature">
      <p v-if="busy" class="feed-notice" role="status">Loading outfits…</p>
      <p v-else-if="error" class="feed-notice" role="alert">
        {{ error }} <button type="button" class="text-link" @click="reload">Try again</button>
      </p>
      <p v-else-if="!featured" class="feed-notice" role="status">No outfits match your search.</p>
      <div v-else class="reel-sequence">
        <FeedStory
          v-for="(outfit, index) in stories" :key="outfit.id" :outfit="outfit" :primary="index === 0"
          :matches-open="matchesExpanded && activeMatch?.id === outfit.id"
          @filter="filterStyle" @matches="showMatches(outfit, $event)"
        />
      </div>
    </div>

    <section v-if="featured" id="outfit-matches" class="feed-matches" aria-labelledby="matches-title" @keydown.esc="closeMatches">
      <div class="feed-matches-heading">
        <h2 id="matches-title" ref="matchesTitle" tabindex="-1">Match Outfits</h2>
        <button type="button" :aria-expanded="matchesExpanded" aria-controls="match-photos"
          :aria-label="matchesExpanded ? 'Fold matching outfits' : 'Expand matching outfits'"
          @click="matchesExpanded = !matchesExpanded">{{ matchesExpanded ? '−' : '+' }}</button>
      </div>
      <div v-show="matchesExpanded" id="match-photos">
      <p v-if="!related.length" class="feed-notice" role="status">No other outfits match these filters.</p>
      <ul v-else class="feed-gallery">
        <li v-for="outfit in related" :key="outfit.id">
          <RouterLink :to="{ path: '/explore', query: { style: route.query.style, look: outfit.id } }">
            <img :src="outfit.image" :alt="outfit.name" width="275" height="426" loading="lazy" />
          </RouterLink>
        </li>
      </ul>
      </div>
    </section>

  </section>
</template>
