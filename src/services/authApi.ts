import { apiBaseUrl } from './apiConfig'
import type { Credentials, Member, Registration, VerificationChallenge } from './contracts'
import { OtpVerificationError } from './otpVerification'

interface AuthResponse {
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

async function authRequest<T>(path: string, body: object): Promise<T> {
  let response: Response
  try {
    response = await fetch(`${apiBaseUrl}/auth/${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(body),
    })
  } catch {
    throw new Error('Could not reach the Loop API. Please check your connection and try again.')
  }
  const result = await response.json().catch(() => null)
  if (!response.ok) {
    const message = typeof result?.message === 'string' ? result.message : `Authentication request failed (${response.status}).`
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
  tokens = response
  expiresAt = Date.now() + response.expiresInSeconds * 1000
  return { displayName: response.username, userId: response.userId, email: response.email, role: response.role }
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
      .finally(() => { refreshing = null })
  }
  return refreshing
}

export const authApi = {
  async register(input: Registration): Promise<VerificationChallenge> {
    await authRequest('register', { ...input, roleName: 'USER' })
    return { challengeId: input.email.trim().toLowerCase() }
  },
  async verifyOtp(email: string, code: string): Promise<Member> {
    return storeTokens(await authRequest<AuthResponse>('verify-otp', { email, otp: code }))
  },
  async resendOtp(email: string): Promise<VerificationChallenge> {
    await authRequest('resend-otp', { email })
    return { challengeId: email }
  },
  async signIn(input: Credentials): Promise<Member> {
    return storeTokens(await authRequest<AuthResponse>('login', { identifier: input.email, password: input.password }))
  },
  async continueWithGoogle(): Promise<Member> {
    throw new Error('Google sign-in is awaiting backend support. Please use your email and password.')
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
