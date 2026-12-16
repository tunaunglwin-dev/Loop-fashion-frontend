<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import type { Outfit } from '../../services/contracts'

const props = defineProps<{ outfit: Outfit; primary?: boolean }>()
const emit = defineEmits<{ filter: [tag: string]; matches: [] }>()
const router = useRouter()
const shareStatus = ref('')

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
    <img :src="outfit.image" alt="" :loading="primary ? 'eager' : 'lazy'" />
    <div v-if="primary" class="feed-story-tools">
      <button type="button" aria-label="See matching outfits" title="See matching outfits" @click="emit('matches')"><span aria-hidden="true">▦</span></button>
      <button type="button" aria-label="Copy outfit link" title="Copy outfit link" @click="copyLink"><span aria-hidden="true">↗</span></button>
    </div>
    <div class="feed-story-content">
      <h2 tabindex="-1">{{ outfit.name }}</h2>
      <p>{{ outfit.description }}</p>
      <ul class="feed-story-tags" aria-label="Styles">
        <li v-for="tag in outfit.tags" :key="tag">
          <button type="button" @click="emit('filter', tag)">#{{ tag }}</button>
        </li>
      </ul>
      <RouterLink class="button compact-button" :to="{ name: 'shop', query: { outfit: outfit.id } }">
        Find matching shops
      </RouterLink>
      <p v-if="shareStatus" role="status">{{ shareStatus }}</p>
    </div>
  </article>
</template>
