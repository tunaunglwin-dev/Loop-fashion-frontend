import { onMounted, shallowRef, ref } from 'vue'

export function useCollection<T>(load: () => Promise<T[]>) {
  const items = shallowRef<T[]>([])
  const busy = ref(true)
  const error = ref('')

  async function reload() {
    busy.value = true
    error.value = ''
    try {
      items.value = await load()
    } catch {
      error.value = 'This content could not load. Please try again.'
    } finally {
      busy.value = false
    }
  }

  onMounted(reload)
  return { items, busy, error, reload }
}
