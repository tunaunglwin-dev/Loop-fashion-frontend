<script setup lang="ts">
import LoopLoader from "../components/LoopLoader.vue"
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import AccountPanel from '../components/AccountPanel.vue'
import { useSubmission } from '../features/forms/useSubmission'
import { useCollection } from '../features/catalog/useCollection'
import { services } from '../services'
import { useSession } from '../services/session'

const { session, setInterests } = useSession()
const selected = ref([...session.interests])
const { items: tags, busy: loading, error: loadError, reload } = useCollection(() => services.listTags())
const { busy, error, run } = useSubmission()
const router = useRouter()
const loadingSelection = ref(true)
const selectionError = ref('')
async function loadSelection() {
  loadingSelection.value = true
  selectionError.value = ''
  try { selected.value = await services.getInterests() }
  catch (cause) { selectionError.value = cause instanceof Error ? cause.message : 'Could not load your favourites.' }
  finally { loadingSelection.value = false }
}
onMounted(loadSelection)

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
      <LoopLoader v-if="loading || loadingSelection" label="Loading styles…" />
      <div v-else-if="selectionError" role="alert">
        <p>{{ selectionError }}</p>
        <button class="text-link" type="button" @click="loadSelection">Try again</button>
      </div>
      <div v-else-if="loadError" role="alert">
        <p>{{ loadError }}</p>
        <button class="text-link" type="button" @click="reload">Try again</button>
      </div>
      <p v-else-if="!tags.length" class="form-note">No hashtags are available yet. You can continue to Explore.</p>
      <div v-else class="tag-grid" role="group" aria-label="Favourite styles">
        <button v-for="tag in tags" :key="tag" type="button" class="button button-outline" :disabled="busy" :aria-pressed="selected.includes(tag)" @click="toggle(tag)">{{ tag }}</button>
      </div>
      <p v-if="error" class="form-error" role="alert">{{ error }}</p>
      <button class="button align-end" :disabled="busy || loading || loadingSelection || !!loadError || !!selectionError">
        <LoopLoader v-if="busy" compact label="Saving…" />
        <template v-else>Next</template>
      </button>
    </form>
  </AccountPanel>
</template>
