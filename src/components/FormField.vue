<script setup lang="ts">
defineOptions({ inheritAttrs: false })
defineProps<{ label: string; multiline?: boolean }>()
const model = defineModel<string>({ required: true })
</script>

<template>
  <label class="form-field">
    <span>{{ label }}</span>
    <textarea v-if="multiline" v-model="model" v-bind="$attrs" />
    <input v-else v-model="model" v-bind="$attrs" />
  </label>
</template>
