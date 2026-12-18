<script setup lang="ts">
import { computed, ref } from 'vue'
import { useCollection } from './useCollection'
import { services } from '../../services'
import type { ShopMatch } from '../../services/contracts'
import { apiEnabled } from '../../services/apiConfig'

const props = defineProps<{ outfitId?: string }>()
const query = ref('')
const { items, busy, error, reload } = useCollection<ShopMatch>(async () => {
  if (props.outfitId) return services.listShopMatches(props.outfitId)
  return (await services.listShops()).map(shop => ({ shop }))
})
const needle = computed(() => query.value.trim().toLowerCase())
const filtered = computed(() => items.value.filter(({ shop, material, color }) =>
  [shop.name, shop.township, material, color, ...shop.tags].join(' ').toLowerCase().includes(needle.value),
))
</script>

<template>
  <section class="shop-listing page-width" aria-labelledby="shops-title">
    <h1 id="shops-title" class="sr-only">{{ outfitId ? 'Shops for the selected outfit' : 'Shop local' }}</h1>
    <RouterLink v-if="outfitId" class="button button-outline store-navigation storefront-back"
      :to="{ path: '/explore', query: { look: outfitId } }">
      <span aria-hidden="true">←</span> Back to selected outfit
    </RouterLink>
    <label class="catalog-search">
      <span class="sr-only">{{ outfitId ? 'Search matching shops' : 'Search shops' }}</span>
      <input v-model="query" type="search" placeholder="Search" />
    </label>
    <p v-if="busy" role="status">Loading shops…</p>
    <p v-else-if="error" role="alert">{{ error }} <button class="text-link" type="button" @click="reload">Try again</button></p>
    <div v-else-if="!items.length">
      <p role="status">{{ outfitId && apiEnabled ? 'Outfit-to-shop matching is not available on the current API.' : outfitId ? 'No shops are listed for this outfit.' : 'No shops are listed yet.' }}</p>
      <RouterLink v-if="outfitId" class="text-link" :to="{ name: 'shop' }">Browse all shops</RouterLink>
    </div>
    <p v-else-if="!filtered.length" role="status">No shops match your search.</p>
    <div v-else class="matched-shop-grid shop-listing-grid">
      <article v-for="{ shop, material, color } in filtered" :key="shop.id" class="matched-shop-card">
        <img v-if="shop.image" :src="shop.image" alt="" width="436" height="428" loading="lazy" />
        <span v-else class="shop-card-placeholder" aria-hidden="true">{{ shop.name }}</span>
        <div>
          <h2>{{ shop.name }}</h2>
          <p v-if="material || color">{{ [material, color].filter(Boolean).join(' · ') }}</p>
          <p v-else>{{ shop.township || shop.tags.slice(0, 2).join(' · ') }}</p>
          <RouterLink
            class="button compact-button"
            :aria-label="`Explore ${shop.name}`"
            :to="{ name: 'shop', query: { outfit: outfitId, shop: shop.id } }"
          >Explore</RouterLink>
        </div>
      </article>
    </div>
  </section>
</template>
