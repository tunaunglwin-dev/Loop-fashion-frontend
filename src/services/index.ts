import type { LoopServices } from './contracts'
import { authApi } from './authApi'
import { contentApi } from './contentApi'

export const services: LoopServices = {
  ...authApi, ...contentApi,
}
