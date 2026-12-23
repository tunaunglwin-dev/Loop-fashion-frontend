import { rosyPieces, sampleOutfits, sampleShops, styleTags } from './catalog'
import type { LoopServices, Storefront, StorefrontDetails, StorePiece } from './contracts'
import { useDemoSession } from './demoSession'
import { OtpVerificationError } from './otpVerification'
import rosyGlow from '../assets/store-rosy-glow.jpg'

const demoOtp = '123456'
let pendingChallenge: { id: string; username: string } | undefined

const featuredShopIds = new Set(['civic-avenue', 'girls-and-me', '24k-elegence', 'min-chi'])
const rosyShopId = 'rosy-glow'
const businessEmail = 'business@loop.example'
const { session, setOwnedShop } = useDemoSession()
const registeredShops = new Map<string, Storefront>()
const postedPieces = new Map<string, StorePiece[]>()
let rosyEdits: StorefrontDetails | undefined

function storefront(shopId: string): Storefront | null {
  const registered = registeredShops.get(shopId)
  if (registered) return { ...registered, pieces: postedPieces.get(shopId) ?? [], canEdit: session.member?.ownedShopId === shopId }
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
      pieces: [...(postedPieces.get(shopId) ?? []), ...rosyPieces],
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
    if (code !== demoOtp) throw new OtpVerificationError('invalid', 'That code did not match. Try the demo code shown below.')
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
  async signOut() {
    pendingChallenge = undefined
  },
  async continueWithGoogle() {
    return { displayName: 'Demo member' }
  },
  async saveProfile({ name }) {
    return { ...session.member, displayName: name.trim(), avatarUrl: session.member?.ownedShopId === rosyShopId ? rosyGlow : undefined }
  },
  async getProfile() { return null },
  async getInterests() { return [...session.interests] },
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
    return [...sampleShops, ...Array.from(registeredShops.values(), store => store.shop)]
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
  async registerShop(input) {
    if (!session.member) throw new Error('Sign in before registering a shop page.')
    if (session.member.ownedShopId) throw new Error('This account already owns a shop page.')
    const name = input.pageName.trim()
    if (!name || name.length > 120) throw new Error('Enter a shop page name of up to 120 characters.')
    const socialUrl = input.socialUrl.trim()
    if (socialUrl && !/^https?:\/\//i.test(socialUrl)) {
      throw new Error('Use an HTTP or HTTPS link for the social page.')
    }
    const image = input.pageImage ? URL.createObjectURL(input.pageImage) : undefined
    const id = crypto.randomUUID()
    const store: Storefront = {
      shop: { id, name, image, tags: [], description: '' },
      logo: image,
      details: {
        description: '',
        address: input.address.trim(),
        email: input.email.trim(),
        phone: input.hotlineNumber.trim(),
        viberContact: input.viberContact.trim(),
        socialUrl,
      },
      pieces: [],
      canEdit: true,
    }
    registeredShops.set(id, store)
    setOwnedShop(id)
    return store
  },
  async updateStorefront(shopId, input) {
    const current = storefront(shopId)
    if (!current?.canEdit) throw new Error('This shop page cannot be edited in the demo.')
    if (registeredShops.has(shopId)) {
      const updated = { ...current, details: { ...current.details, ...input } }
      registeredShops.set(shopId, updated)
      return updated
    }
    rosyEdits = { ...input }
    return { ...current, details: rosyEdits }
  },
  async addStorePiece(shopId, input) {
    const current = storefront(shopId)
    if (!current?.canEdit) throw new Error('Only the shop owner can add products.')
    const name = input.name.trim()
    if (!name || name.length > 120) throw new Error('Enter a product name of up to 120 characters.')
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(input.photo.type) || input.photo.size > 8 * 1024 * 1024) {
      throw new Error('Choose a JPG, PNG, or WebP image up to 8 MB.')
    }
    if (input.priceMmk !== undefined && (!Number.isSafeInteger(input.priceMmk) || input.priceMmk < 0)) {
      throw new Error('Enter a whole, non-negative price in MMK.')
    }
    const piece: StorePiece = {
      id: crypto.randomUUID(), name, image: URL.createObjectURL(input.photo), priceMmk: input.priceMmk, isNew: true,
    }
    postedPieces.set(shopId, [piece, ...(postedPieces.get(shopId) ?? [])])
    return { ...current, pieces: [piece, ...current.pieces] }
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
