<script setup lang="ts">
import { computed, ref } from 'vue'
import type { Outfit } from '../../services/contracts'

const props = defineProps<{ outfit: Outfit; primary?: boolean; matchesOpen: boolean }>()
const emit = defineEmits<{ filter: [tag: string]; matches: [trigger: HTMLButtonElement] }>()
const liked = ref(false)
const photoIndex = ref(0)
const photos = computed(() => [props.outfit.image, ...new Set(props.outfit.additionalImages)].filter(
  (photo, index) => Boolean(photo) && (index === 0 || photo !== props.outfit.image),
))

</script>

<template>
  <article class="feed-story">
    <img v-if="photos.length" :src="photos[photoIndex] ?? outfit.image" alt="" :loading="primary ? 'eager' : 'lazy'" />
    <p v-else class="feed-photo-unavailable">Outfit image unavailable</p>
    <div v-if="photos.length" class="reel-progress" role="group" aria-label="Outfit photos">
      <button v-for="(photo, index) in photos" :key="photo" type="button"
        :aria-label="`Photo ${index + 1} of ${photos.length}`" :aria-pressed="photoIndex === index"
        @click="photoIndex = index"></button>
    </div>
    <div class="feed-story-tools">
      <button class="reel-control" type="button" aria-label="See matching outfits" title="See matching outfits"
        :aria-expanded="matchesOpen" :aria-controls="matchesOpen ? 'outfit-matches' : undefined"
        @click="emit('matches', $event.currentTarget as HTMLButtonElement)">
        <span class="reel-grid-icon" aria-hidden="true"><i></i><i></i><i></i><i></i></span>
      </button>
      <button class="reel-control" type="button" aria-label="Like outfit" :aria-pressed="liked" @click="liked = !liked">
        <span aria-hidden="true">{{ liked ? '♥' : '♡' }}</span>
      </button>
      <RouterLink class="reel-control" aria-label="Find matching shops" title="Find matching shops"
        :to="{ name: 'shop', query: { outfit: outfit.id } }">
        <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor"
          stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round">
          <path d="m22 2-7 20-4-9-9-4 20-7ZM11 13l5-5" />
        </svg>
      </RouterLink>
    </div>
    <div class="feed-story-content">
      <h2 tabindex="-1">{{ outfit.name }}</h2>
      <ul class="feed-story-tags" aria-label="Styles">
        <li v-for="tag in outfit.tags" :key="tag">
          <button type="button" @click="emit('filter', tag)">#{{ tag }}</button>
        </li>
      </ul>
    </div>
  </article>
</template>
