<script setup lang="ts">
import { onBeforeUnmount, ref, watch } from 'vue'
import { preparePhoto } from '../validation/photo'

defineProps<{ label: string; placeholder: string; variant?: 'outfit' }>()
const model = defineModel<File | null>({ required: true })
const input = ref<HTMLInputElement>()
const preview = ref('')
const error = ref('')

watch(model, file => {
  URL.revokeObjectURL(preview.value)
  preview.value = file ? URL.createObjectURL(file) : ''
}, { immediate: true })

const processing = ref(false)
async function pick(event: Event) {
  const target = event.target as HTMLInputElement
  const file = target.files?.[0]
  target.value = ''
  if (!file) return
  processing.value = true
  target.setCustomValidity('Wait for the photo to finish processing.')
  error.value = ''
  try {
    model.value = await preparePhoto(file)
  } catch (cause) {
    error.value = cause instanceof Error && !(cause instanceof DOMException)
      ? cause.message : 'This photo could not be opened. Choose another image.'
  } finally {
    target.setCustomValidity('')
    processing.value = false
  }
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
      <input ref="input" class="sr-only" tabindex="-1" aria-label="Choose image" type="file" accept="image/jpeg,image/png,image/webp" @change="pick" />
      <div class="photo-picker-actions">
        <button type="button" class="button" :disabled="processing" :class="{ 'button-outline': variant === 'outfit' }" @click="input?.click()">{{ processing ? 'Preparing photo…' : preview ? 'Change photo' : label }}</button>
        <button v-if="preview" type="button" :disabled="processing" class="text-link photo-remove" @click="remove">Remove photo</button>
      </div>
    </div>
    <p v-if="error" class="form-error" role="alert">{{ error }}</p>
  </div>
</template>
