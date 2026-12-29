import { apiBaseUrl } from './apiConfig'
import { requestJson } from './activity'
import type { Credentials, Member, Registration, VerificationChallenge } from './contracts'
import { OtpVerificationError } from './otpVerification'
import { useSession } from './session'
import { checkEmail, checkText, limits } from '../validation/rules'

export class VerificationRequired extends Error {}

interface AuthResponse {
  profileId?: number | null
  ownedShopId?: number
  accessToken: string
  refreshToken: string
  tokenType: string
  expiresInSeconds: number
  userId: number
  username: string
  email: string
  role: string
}

let tokens: AuthResponse | null = null
let expiresAt = 0
let refreshing: Promise<string> | null = null

async function authRequest<T>(path: string, body: object, signal?: AbortSignal): Promise<T> {
  const { response, result } = await requestJson(`${apiBaseUrl}/auth/${path}`, {
      method: 'POST', signal,
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(body),
  })
  signal?.throwIfAborted()
  if (!response.ok) {
    const fields = Object.entries(result?.fieldErrors ?? {})
      .filter(([, value]) => typeof value === 'string')
      .map(([field, value]) => `${field === 'identifier' ? 'Email' : field} ${value}`)
    const message = fields.join('. ') || result?.message || `Authentication request failed (${response.status}).`
    if (path === 'login' && (result?.code === 'EMAIL_NOT_VERIFIED' ||
        /please verify your email|email (?:is )?not verified/i.test(message))) {
      throw new VerificationRequired()
    }
    if (response.status >= 500) throw new Error('Loop is temporarily unavailable. Please try again.')
    if (path === 'login' && [400, 401, 403].includes(response.status)) {
      throw new Error('Check your email and password and try again.')
    }
    if (path === 'verify-otp') {
      if (response.status === 429 || /too many.*otp.*attempts/i.test(message)) {
        throw new OtpVerificationError('limit', message)
      }
      if (response.status === 400 && /invalid otp code/i.test(message)) {
        throw new OtpVerificationError('invalid', message)
      }
      if (response.status === 400 && /expired|no active otp/i.test(message)) {
        throw new OtpVerificationError('expired', message)
      }
    }
    throw new Error(message)
  }
  return result as T
}

function storeTokens(response: AuthResponse) {
  if (!response?.accessToken || !response.refreshToken || !Number.isSafeInteger(response.userId) ||
      !Number.isFinite(response.expiresInSeconds) || response.expiresInSeconds <= 0) {
    throw new Error('The server returned an incomplete session. Please sign in again.')
  }
  tokens = response
  expiresAt = Date.now() + response.expiresInSeconds * 1000
  return { profileId: response.profileId, ownedShopId: response.ownedShopId ? String(response.ownedShopId) : undefined, displayName: response.username, userId: response.userId, email: response.email, role: response.role }
}

export function expireSession(token: string) {
  if (!tokens || tokens.accessToken !== token) return
  tokens = null
  expiresAt = 0
  useSession().signOut()
}

export async function getAccessToken(): Promise<string> {
  if (!tokens) throw new Error('Please sign in to continue.')
  if (Date.now() < expiresAt - 30_000) return tokens.accessToken
  if (!refreshing) {
    const current = tokens
    refreshing = authRequest<AuthResponse>('refresh', { refreshToken: current.refreshToken })
      .then(response => {
        if (tokens !== current) throw new Error('Your session has ended. Please sign in again.')
        storeTokens(response)
        return response.accessToken
      })
      .catch(error => {
        expireSession(current.accessToken)
        throw error
      })
      .finally(() => { refreshing = null })
  }
  return refreshing
}

export const authApi = {
  async register(input: Registration, signal?: AbortSignal): Promise<VerificationChallenge> {
    checkEmail(input.email)
    checkText(input.username, 'Username', limits.username, 3)
    if (input.password.length < 8 || input.password.length > limits.password) throw new Error('Use 8–72 characters for your password.')
    await authRequest('register', { username: input.username.trim(), email: input.email, password: input.password, roleName: input.roleName === 'SHOP_OWNER' ? 'SHOP_OWNER' : 'USER' }, signal)
    return { challengeId: input.email.trim().toLowerCase() }
  },
  async verifyOtp(email: string, code: string, signal?: AbortSignal): Promise<Member> {
    checkEmail(email)
    if (!/^\d{6}$/.test(code)) throw new Error('Enter the six-digit verification code.')
    return storeTokens(await authRequest<AuthResponse>('verify-otp', { email, otp: code }, signal))
  },
  async resendOtp(email: string, signal?: AbortSignal): Promise<VerificationChallenge> {
    checkEmail(email)
    await authRequest('resend-otp', { email }, signal)
    return { challengeId: email }
  },
  async signIn(input: Credentials, signal?: AbortSignal): Promise<Member> {
    checkEmail(input.email)
    if (!input.password || input.password.length > limits.loginPassword) throw new Error('Check your password.')
    return storeTokens(await authRequest<AuthResponse>('login', { identifier: input.email, password: input.password }, signal))
  },
  async signOut(): Promise<void> {
    // Allow an in-flight refresh to finish before revoking the current token.
    await refreshing?.catch(() => undefined)
    const current = tokens
    tokens = null
    expiresAt = 0
    if (current) await authRequest('logout', { refreshToken: current.refreshToken })
  },
}
