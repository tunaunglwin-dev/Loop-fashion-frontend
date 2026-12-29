import { ref } from 'vue'

export const pendingRequests = ref(0)

export async function requestJson(url: string, options: RequestInit) {
  const controller = new AbortController()
  const cancel = () => controller.abort()
  options.signal?.addEventListener('abort', cancel, { once: true })
  const timer = setTimeout(cancel, options.body instanceof FormData ? 90000 : 45000)
  pendingRequests.value++
  try {
    if (options.signal?.aborted) cancel()
    const response = await fetch(url, { ...options, signal: controller.signal, redirect: 'error' })
    const body = await response.text()
    let result
    if (body) {
      try { result = JSON.parse(body) }
      catch {
        if (response.ok) throw new Error('Unexpected response from Loop. Please try again.')
      }
    }
    return { response, result }
  } catch (error) {
    if (options.signal?.aborted) throw error
    if (controller.signal.aborted) throw new Error('Loop took too long to respond. Check your connection and try again.')
    if (error instanceof TypeError) throw new Error('Could not reach Loop. Please check your connection.')
    throw error
  } finally {
    clearTimeout(timer)
    options.signal?.removeEventListener('abort', cancel)
    pendingRequests.value--
  }
}
