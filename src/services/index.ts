import { demoServices } from './demo'
import type { LoopServices } from './contracts'
import { apiEnabled } from './apiConfig'
import { authApi } from './authApi'
import { contentApi, hydrateMember } from './contentApi'

export const services: LoopServices = apiEnabled ? {
  ...demoServices, ...authApi, ...contentApi,
  async signIn(input) { return hydrateMember(await authApi.signIn(input)) },
  async verifyOtp(challengeId, code) { return hydrateMember(await authApi.verifyOtp(challengeId, code)) },
} : demoServices
