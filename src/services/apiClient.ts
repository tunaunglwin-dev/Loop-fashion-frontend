import { apiBaseUrl } from './apiConfig'
import { requestJson } from './activity'
import { expireSession, getAccessToken } from './authApi'

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message)
  }
}

export async function apiRequest<T>(path: string, options: { method?: string; body?: object | FormData; authenticated?: boolean; signal?: AbortSignal } = {}): Promise<T> {
  const headers = new Headers({ Accept: 'application/json' })
  const token = options.authenticated ? await getAccessToken() : undefined
  if (token) headers.set('Authorization', `Bearer ${token}`)
  const multipart = options.body instanceof FormData
  if (options.body && !multipart) headers.set('Content-Type', 'application/json')
  const { response, result } = await requestJson(`${apiBaseUrl}${path}`, {
      method: options.method ?? 'GET', headers, signal: options.signal,
      body: multipart ? options.body as FormData : options.body ? JSON.stringify(options.body) : undefined,
  })
  if (!response.ok) {
    if (token && response.status === 401) {
      expireSession(token)
      throw new ApiError(401, 'Your session expired. Please sign in again.')
    }
    if (response.status >= 500) throw new ApiError(response.status, 'Loop is temporarily unavailable. Please try again.')
    if (response.status === 403) throw new ApiError(403, 'You do not have permission to perform this action.')
    const fieldMessages = result?.fieldErrors && typeof result.fieldErrors === 'object'
      ? Object.values(result.fieldErrors).filter((message): message is string => typeof message === 'string' && message.trim().length > 0)
      : []
    const message = fieldMessages.join(' ') || (typeof result?.message === 'string' ? result.message : `Request failed (${response.status}).`)
    throw new ApiError(response.status, message)
  }
  return result as T
}
