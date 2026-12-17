import { readonly, reactive } from 'vue'
import type { BodyMetrics, FitCheckInput, Member, VerificationChallenge } from './contracts'

const emptyFitCheck: FitCheckInput = { occasion: '', style: '', photo: null }
const state = reactive({
  member: null as Member | null,
  challenge: null as VerificationChallenge | null,
  interests: [] as string[],
  bodyMetrics: {} as BodyMetrics,
  fitCheckDraft: { ...emptyFitCheck },
})
let localAvatarUrl = ''

function clearLocalAvatar() {
  if (localAvatarUrl) URL.revokeObjectURL(localAvatarUrl)
  localAvatarUrl = ''
}

export function useDemoSession() {
  return {
    session: readonly(state),
    beginVerification(challenge: VerificationChallenge) {
      state.challenge = challenge
    },
    setMember(member: Member, photo?: File | null) {
      clearLocalAvatar()
      if (photo && !member.avatarUrl) localAvatarUrl = URL.createObjectURL(photo)
      state.member = localAvatarUrl ? { ...member, avatarUrl: localAvatarUrl } : member
      state.challenge = null
    },
    setInterests(tags: string[]) {
      state.interests = [...tags]
    },
    setOwnedShop(shopId: string) {
      if (state.member) state.member.ownedShopId = shopId
    },
    setBodyMetrics(metrics: BodyMetrics) {
      state.bodyMetrics = { ...metrics }
    },
    setFitCheckDraft(draft: FitCheckInput) {
      state.fitCheckDraft = { ...draft }
    },
    signOut() {
      clearLocalAvatar()
      state.member = null
      state.interests = []
      state.bodyMetrics = {}
      state.fitCheckDraft = { ...emptyFitCheck }
      state.challenge = null
    },
  }
}
