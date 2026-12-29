import { onBeforeUnmount, onMounted, shallowRef, ref } from 'vue'

export function useCollection<T>(load: (signal: AbortSignal) => Promise<T[]>) {
  const items = shallowRef<T[]>([])
  const busy = ref(true)
  const error = ref('')

  let active: AbortController | undefined
  onBeforeUnmount(() => active?.abort())
  async function reload() {
    active?.abort()
    const controller = new AbortController()
    active = controller
    busy.value = true
    error.value = ''
    try {
      const data = await load(controller.signal)
      if (!controller.signal.aborted) items.value = data
    } catch {
      if (!controller.signal.aborted) error.value = 'This content could not load. Please try again.'
    } finally {
      if (!controller.signal.aborted) busy.value = false
    }
  }

  onMounted(reload)
  return { items, busy, error, reload }
}
