<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import ShopListing from '../features/catalog/ShopListing.vue'
import ShopStorefront from '../features/catalog/ShopStorefront.vue'

const route = useRoute()
const outfitId = computed(() => typeof route.query.outfit === 'string' ? route.query.outfit : '')
const shopId = computed(() => typeof route.query.shop === 'string' ? route.query.shop : '')
</script>

<template>
  <ShopStorefront v-if="shopId" :key="shopId" :shop-id="shopId" :outfit-id="outfitId" />
  <ShopListing v-else :key="outfitId" :outfit-id="outfitId || undefined" />
</template>
