<script setup lang="ts">
import { onBeforeUnmount, ref, watch } from 'vue'

defineProps<{ label: string; placeholder: string; variant?: 'outfit' }>()
const model = defineModel<File | null>({ required: true })
const input = ref<HTMLInputElement>()
const preview = ref('')
const error = ref('')

watch(model, file => {
  URL.revokeObjectURL(preview.value)
  preview.value = file ? URL.createObjectURL(file) : ''
}, { immediate: true })

function pick(event: Event) {
  const target = event.target as HTMLInputElement
  const file = target.files?.[0]
  target.value = ''
  if (!file) return
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 8 * 1024 * 1024) {
    error.value = 'Choose a JPG, PNG, or WebP image under 8 MB.'
    return
  }
  model.value = file
  error.value = ''
}

function remove() {
  model.value = null
  error.value = ''
}

onBeforeUnmount(() => URL.revokeObjectURL(preview.value))
</script>

<template>
  <div :class="{ 'outfit-picker': variant === 'outfit' }">
    <div class="photo-picker">
      <div class="photo-preview">
        <img v-if="preview" :src="preview" alt="Selected photo preview" />
        <span v-else>{{ placeholder }}</span>
      </div>
      <input ref="input" type="file" accept="image/jpeg,image/png,image/webp" hidden @change="pick" />
      <div class="photo-picker-actions">
        <button type="button" class="button" :class="{ 'button-outline': variant === 'outfit' }" @click="input?.click()">{{ preview ? 'Change photo' : label }}</button>
        <button v-if="preview && variant === 'outfit'" type="button" class="text-link photo-remove" @click="remove">Remove photo</button>
      </div>
    </div>
    <p v-if="error" class="form-error" role="alert">{{ error }}</p>
  </div>
</template>
