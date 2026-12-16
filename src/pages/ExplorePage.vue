<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import FeedStory from '../features/catalog/FeedStory.vue'
import { useCollection } from '../features/catalog/useCollection'
import { services } from '../services'
import { useDemoSession } from '../services/demoSession'
import type { Outfit } from '../services/contracts'

const route = useRoute()
const query = ref('')
const savedStyles = ref(false)
const featuredRegion = ref<HTMLElement>()
const matchesTitle = ref<HTMLElement>()
const { session } = useDemoSession()
const { items: outfits, busy, error, reload } = useCollection(() => services.listOutfits())
const needle = computed(() => query.value.trim().toLowerCase().replace(/^#/, ''))
const filtered = computed(() => outfits.value.filter(outfit => {
  const matchesSearch = [outfit.name, ...outfit.tags].join(' ').toLowerCase().includes(needle.value)
  return matchesSearch && (!savedStyles.value || !session.interests.length ||
    outfit.tags.some(tag => session.interests.includes(tag)))
}))
const featured = computed(() => filtered.value.find(outfit => outfit.id === route.query.look) ?? filtered.value[0])
const related = computed(() => {
  const active = featured.value
  const others = filtered.value.filter(outfit => outfit !== active)
  const sameStyle = (outfit: Outfit) => outfit.tags.some(tag => active?.tags.includes(tag))
  return [...others.filter(sameStyle), ...others.filter(outfit => !sameStyle(outfit))]
})
const columns = computed(() => {
  const gallery: Outfit[] = []
  const stories: Outfit[] = []
  related.value.forEach((outfit, index) => {
    const column = index >= 4 && index % 4 === 0 ? stories : gallery
    column.push(outfit)
  })
  return { gallery, stories }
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

function showMatches() {
  matchesTitle.value?.focus({ preventScroll: true })
  matchesTitle.value?.scrollIntoView({ block: 'start' })
}
</script>

<template>
  <section class="home-feed page-width" aria-labelledby="feed-title">
    <h1 id="feed-title" class="sr-only">Explore outfits</h1>
    <div class="home-search">
      <label class="catalog-search">
        <span class="sr-only">Search outfits</span>
        <input v-model="query" type="search" placeholder="Search" />
      </label>
      <label v-if="session.interests.length" class="check-option home-favourites">
        <input v-model="savedStyles" type="checkbox" /> My favourite styles
      </label>
    </div>
    <div ref="featuredRegion" class="home-feature">
      <p v-if="busy" class="feed-notice" role="status">Loading outfits…</p>
      <p v-else-if="error" class="feed-notice" role="alert">
        {{ error }} <button type="button" class="text-link" @click="reload">Try again</button>
      </p>
      <p v-else-if="!featured" class="feed-notice" role="status">No outfits match your search.</p>
      <FeedStory v-else :key="featured.id" :outfit="featured" primary @filter="filterStyle" @matches="showMatches" />
    </div>

    <section v-if="featured" class="feed-matches" aria-labelledby="matches-title">
      <h2 id="matches-title" ref="matchesTitle" tabindex="-1">Match Outfits</h2>
      <p v-if="!columns.gallery.length" class="feed-notice" role="status">No other outfits match these filters.</p>
      <ul v-else class="feed-gallery">
        <li v-for="outfit in columns.gallery" :key="outfit.id">
          <RouterLink :to="{ path: '/explore', query: { style: route.query.style, look: outfit.id } }">
            <img :src="outfit.image" :alt="outfit.name" width="275" height="426" loading="lazy" />
          </RouterLink>
        </li>
      </ul>
    </section>

    <div v-if="columns.stories.length" class="home-stories">
      <FeedStory v-for="outfit in columns.stories" :key="outfit.id" :outfit="outfit" @filter="filterStyle" />
    </div>
  </section>
</template>
