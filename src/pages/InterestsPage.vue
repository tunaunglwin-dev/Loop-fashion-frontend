<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import AccountPanel from '../components/AccountPanel.vue'
import { useSubmission } from '../features/forms/useSubmission'
import { useCollection } from '../features/catalog/useCollection'
import { services } from '../services'
import { useDemoSession } from '../services/demoSession'

const { session, setInterests } = useDemoSession()
const selected = ref([...session.interests])
const { items: tags, busy: loading, error: loadError, reload } = useCollection(() => services.listTags())
const { busy, error, run } = useSubmission()
const router = useRouter()

function toggle(tag: string) {
  selected.value = selected.value.includes(tag) ? selected.value.filter(item => item !== tag) : [...selected.value, tag]
}

function submit() {
  return run(async () => {
    await services.saveInterests(selected.value)
    setInterests(selected.value)
    await router.push('/explore')
  })
}
</script>

<template>
  <AccountPanel title="Select your favourites" variant="wide">
    <form class="interests-form" @submit.prevent="submit">
      <p v-if="loading" role="status">Loading styles…</p>
      <div v-else-if="loadError" role="alert">
        <p>{{ loadError }}</p>
        <button class="text-link" type="button" @click="reload">Try again</button>
      </div>
      <div v-else class="tag-grid" role="group" aria-label="Favourite styles">
        <button v-for="tag in tags" :key="tag" type="button" class="button button-outline" :aria-pressed="selected.includes(tag)" @click="toggle(tag)">{{ tag }}</button>
      </div>
      <p v-if="error" class="form-error" role="alert">{{ error }}</p>
      <button class="button align-end" :disabled="busy || loading || !!loadError">Next</button>
    </form>
  </AccountPanel>
</template>
