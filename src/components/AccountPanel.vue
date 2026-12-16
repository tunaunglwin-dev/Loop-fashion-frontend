<script setup lang="ts">
defineProps<{ title: string; variant?: 'standard' | 'short' | 'wide' }>()
</script>

<template>
  <section class="account-panel" :class="`account-panel--${variant ?? 'standard'}`" aria-labelledby="page-title">
    <h1 id="page-title">{{ title }}</h1>
    <slot />
  </section>
</template>
