import { apiBaseUrl } from './apiConfig'
import { getAccessToken } from './authApi'

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message)
  }
}

export async function apiRequest<T>(path: string, options: { method?: string; body?: object | FormData; authenticated?: boolean } = {}): Promise<T> {
  const headers = new Headers({ Accept: 'application/json' })
  if (options.authenticated) headers.set('Authorization', `Bearer ${await getAccessToken()}`)
  const multipart = options.body instanceof FormData
  if (options.body && !multipart) headers.set('Content-Type', 'application/json')
  let response: Response
  try {
    response = await fetch(`${apiBaseUrl}${path}`, {
      method: options.method ?? 'GET', headers,
      body: multipart ? options.body as FormData : options.body ? JSON.stringify(options.body) : undefined,
    })
  } catch {
    throw new Error('Could not reach the Loop API. Please try again.')
  }
  const result = await response.json().catch(() => null)
  if (!response.ok) {
    const fieldMessages = result?.fieldErrors && typeof result.fieldErrors === 'object'
      ? Object.values(result.fieldErrors).filter((message): message is string => typeof message === 'string' && message.trim().length > 0)
      : []
    const message = fieldMessages.join(' ') || (typeof result?.message === 'string' ? result.message : `Request failed (${response.status}).`)
    throw new ApiError(response.status, message)
  }
  return result as T
}
