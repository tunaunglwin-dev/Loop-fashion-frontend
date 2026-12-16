<script setup lang="ts">
import type { Outfit } from '../services/contracts'

defineProps<{ outfit: Outfit }>()
</script>

<template>
  <article class="catalog-card">
    <div class="catalog-card-body">
      <ul class="tag-list" aria-label="Styles">
        <li v-for="tag in outfit.tags" :key="tag">#{{ tag }}</li>
      </ul>
      <h2>{{ outfit.name }}</h2>
      <p>{{ outfit.description }}</p>
      <RouterLink :to="{ path: '/explore', query: { look: outfit.id } }">View outfit</RouterLink>
      <RouterLink :to="{ name: 'shop', query: { outfit: outfit.id } }">Find matching shops</RouterLink>
    </div>
  </article>
</template>
