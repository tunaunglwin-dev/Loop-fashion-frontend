<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import type { Outfit } from '../../services/contracts'

const props = defineProps<{ outfit: Outfit; primary?: boolean; matchesOpen: boolean }>()
const emit = defineEmits<{ filter: [tag: string]; matches: [trigger: HTMLButtonElement] }>()
const router = useRouter()
const shareStatus = ref('')
const photoIndex = ref(0)
const photos = computed(() => [props.outfit.image, ...new Set(props.outfit.additionalImages)].filter(
  (photo, index) => index === 0 || photo !== props.outfit.image,
))

async function copyLink() {
  const target = router.resolve({ path: '/explore', query: { look: props.outfit.id } })
  try {
    await navigator.clipboard.writeText(new URL(target.href, window.location.origin).href)
    shareStatus.value = 'Outfit link copied.'
  } catch {
    shareStatus.value = 'Could not copy the link. Open the outfit and copy its address.'
  }
}
</script>

<template>
  <article class="feed-story">
    <img :src="photos[photoIndex] ?? outfit.image" alt="" :loading="primary ? 'eager' : 'lazy'" />
    <div class="reel-progress" role="group" aria-label="Outfit photos">
      <button v-for="(photo, index) in photos" :key="photo" type="button"
        :aria-label="`Photo ${index + 1} of ${photos.length}`" :aria-pressed="photoIndex === index"
        @click="photoIndex = index"></button>
    </div>
    <RouterLink class="reel-control reel-shop-link" aria-label="Find matching shops"
      :to="{ name: 'shop', query: { outfit: outfit.id } }"><span aria-hidden="true">＋</span></RouterLink>
    <div class="feed-story-tools">
      <button class="reel-control" type="button" aria-label="See matching outfits" title="See matching outfits"
        :aria-expanded="matchesOpen" :aria-controls="matchesOpen ? 'outfit-matches' : undefined"
        @click="emit('matches', $event.currentTarget as HTMLButtonElement)">
        <span class="reel-grid-icon" aria-hidden="true"><i></i><i></i><i></i><i></i></span>
      </button>
      <button class="reel-control" type="button" aria-label="Copy outfit link" title="Copy outfit link" @click="copyLink"><span aria-hidden="true">➤</span></button>
    </div>
    <div class="feed-story-content">
      <h2 tabindex="-1">{{ outfit.name }}</h2>
      <ul class="feed-story-tags" aria-label="Styles">
        <li v-for="tag in outfit.tags" :key="tag">
          <button type="button" @click="emit('filter', tag)">#{{ tag }}</button>
        </li>
      </ul>
      <p v-if="shareStatus" role="status">{{ shareStatus }}</p>
    </div>
  </article>
</template>
