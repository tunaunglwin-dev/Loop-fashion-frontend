import { rosyPieces, sampleOutfits, sampleShops, styleTags } from './catalog'
import type { LoopServices, Storefront, StorefrontDetails } from './contracts'
import { useDemoSession } from './demoSession'
import rosyGlow from '../assets/store-rosy-glow.jpg'

const demoOtp = '123456'
let pendingChallenge: { id: string; username: string } | undefined

const featuredShopIds = new Set(['civic-avenue', 'girls-and-me', '24k-elegence', 'min-chi'])
const rosyShopId = 'rosy-glow'
const businessEmail = 'business@loop.example'
const { session } = useDemoSession()
let rosyEdits: StorefrontDetails | undefined

function storefront(shopId: string): Storefront | null {
  const shop = sampleShops.find(item => item.id === shopId)
  if (!shop) return null
  if (shopId === rosyShopId) {
    return {
      shop,
      logo: rosyGlow,
      details: rosyEdits ?? { description: shop.description, address: 'Thidar Road, block 2x4, Tamwe Township, Yangon', email: 'rosyglow@gmail.com', phone: '+959683776164' },
      handle: '@rosyglow.studio',
      category: 'Independent womenswear',
      stats: { posts: 24, followers: 1800, following: 112 },
      pieces: rosyPieces,
      canEdit: session.member?.ownedShopId === shop.id,
    }
  }
  return {
    shop,
    details: { description: shop.description },
    pieces: sampleOutfits.filter(outfit => outfit.shopId === shop.id)
      .map(outfit => ({ id: outfit.id, name: outfit.name, image: outfit.image, outfitId: outfit.id })),
    canEdit: false,
  }
}

const occasionNotes: Record<string, string> = {
  Campus: 'Choose comfortable shoes and a light layer you can take off between classes.',
  'Café hangout': 'Pair a relaxed base with one colour or texture that stands out.',
  Work: 'Choose clean lines and finish with a simple jacket or structured layer.',
  Weekend: 'Start with comfortable separates and give one piece the focus.',
}

export const demoServices: LoopServices = {
  async register({ username }) {
    pendingChallenge = { id: crypto.randomUUID(), username: username.trim() }
    return { challengeId: pendingChallenge.id, demoCode: demoOtp }
  },
  async verifyOtp(challengeId, code) {
    if (pendingChallenge?.id !== challengeId) throw new Error('Start sign-up again to get a new code.')
    if (code !== demoOtp) throw new Error('That code did not match. Try the demo code shown below.')
    const displayName = pendingChallenge.username
    pendingChallenge = undefined
    return { displayName }
  },
  async resendOtp(challengeId) {
    if (pendingChallenge?.id !== challengeId) throw new Error('Start sign-up again to get a new code.')
    return { challengeId, demoCode: demoOtp }
  },
  async signIn({ email }) {
    if (email.toLowerCase() === businessEmail) {
      return { displayName: 'Rosy Glow', avatarUrl: rosyGlow, ownedShopId: rosyShopId }
    }
    return { displayName: email.split('@')[0] || 'Loop member' }
  },
  async continueWithGoogle() {
    return { displayName: 'Demo member' }
  },
  async saveProfile({ name }) {
    return { ...session.member, displayName: name.trim(), avatarUrl: session.member?.ownedShopId ? rosyGlow : undefined }
  },
  async saveBodyMetrics() {
    // The demo keeps measurements in the browser session.
  },
  async listTags() {
    return [...styleTags]
  },
  async saveInterests() {
    // The demo session retains selections for the current browser tab.
  },
  async listOutfits() {
    return sampleOutfits
  },
  async listShops() {
    return sampleShops
  },
  async listShopMatches(outfitId) {
    const outfit = sampleOutfits.find(item => item.id === outfitId)
    if (!outfit) return []

    if (outfitId === 'lean-and-old-skool') {
      return sampleShops.filter(shop => featuredShopIds.has(shop.id))
        .map(shop => ({ shop, material: 'Cotton blend', color: 'Sand' }))
    }

    const primaryShop = sampleShops.find(shop => shop.id === outfit.shopId)
    const relatedShops = sampleShops.filter(shop => shop.id !== outfit.shopId &&
      shop.tags.some(tag => outfit.tags.includes(tag)))
    return [...(primaryShop ? [primaryShop] : []), ...relatedShops].map(shop => ({ shop }))
  },
  async getStorefront(shopId) {
    return storefront(shopId)
  },
  async updateStorefront(shopId, input) {
    const current = storefront(shopId)
    if (!current?.canEdit) throw new Error('This shop page cannot be edited in the demo.')
    rosyEdits = { ...input }
    return { ...current, details: rosyEdits }
  },
  async submitContact() {
    return { demo: true }
  },
  async checkFit({ occasion, style }) {
    const matches = sampleOutfits.filter(outfit => outfit.tags.includes(style))
    const remaining = sampleOutfits.filter(outfit => !matches.includes(outfit))
    return {
      note: occasionNotes[occasion] ?? occasionNotes.Weekend!,
      outfits: [...matches, ...remaining].slice(0, 3),
    }
  },
}
