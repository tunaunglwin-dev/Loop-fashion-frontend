<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue'

defineProps<{ label: string; placeholder: string }>()
const model = defineModel<File | null>({ required: true })
const input = ref<HTMLInputElement>()
const preview = ref('')
const error = ref('')

function pick(event: Event) {
  const target = event.target as HTMLInputElement
  const file = target.files?.[0]
  target.value = ''
  if (!file) return
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 8 * 1024 * 1024) {
    error.value = 'Choose a JPG, PNG, or WebP image under 8 MB.'
    return
  }
  URL.revokeObjectURL(preview.value)
  preview.value = URL.createObjectURL(file)
  model.value = file
  error.value = ''
}

onBeforeUnmount(() => URL.revokeObjectURL(preview.value))
</script>

<template>
  <div>
    <div class="photo-picker">
      <div class="photo-preview">
        <img v-if="preview" :src="preview" alt="Selected photo preview" />
        <span v-else>{{ placeholder }}</span>
      </div>
      <input ref="input" type="file" accept="image/jpeg,image/png,image/webp" hidden @change="pick" />
      <button type="button" class="button" @click="input?.click()">{{ preview ? 'change picture' : label }}</button>
    </div>
    <p v-if="error" class="form-error" role="alert">{{ error }}</p>
  </div>
</template>
