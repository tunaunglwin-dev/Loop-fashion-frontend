import { ref } from 'vue'

export function useSubmission() {
  const busy = ref(false)
  const error = ref('')

  async function run(action: () => Promise<void>) {
    if (busy.value) return
    busy.value = true
    error.value = ''
    try {
      await action()
    } catch (cause) {
      error.value = cause instanceof Error ? cause.message : 'Something went wrong. Please try again.'
    } finally {
      busy.value = false
    }
  }

  return { busy, error, run }
}
