import { checkText, checkContact, httpsUrl as imageUrl, limits } from '../validation/rules'
import { apiBaseUrl } from './apiConfig'
import { apiRequest, ApiError } from './apiClient'
import type { LoopServices, Member, Outfit, ProfileInput, Shop, Storefront } from './contracts'
import { useSession } from './session'

interface ProfileDto {
  profileId: number; userId: number; profileName: string; profileImage?: string | null
  bio?: string | null; dateOfBirth?: string | null; gender?: string | null
}
interface HashtagDto { id: number; hashtagName: string; status: string }
interface ProfileHashtagDto { hashtagId: number; hashtagName: string }
interface PostDto {
  id?: number; postId?: number; title: string; description?: string; userId: number; imageServerId?: number
  hashtagIds?: number[]; hashtags?: HashtagDto[]; imageUrl?: string; imageUrls?: string[]
}
interface ProductDto { id: number; productName: string; price: number; imageServerId?: number }
interface ImageDto { imageUrls?: string[]; image1?: string; image2?: string; image3?: string; image4?: string; image5?: string }
interface PageDto {
  id: number; pageName: string; pageImage?: string; ownerId: number; address?: string
  email?: string; hotlineNumber?: string; viberContact?: string; socialUrl?: string; status?: string
}

const { session, setOwnedShop } = useSession()
const profileKey = (userId: number) => `loop:profile:${apiBaseUrl}:${userId}`
function rememberProfile(profile: ProfileDto) {
  try { localStorage.setItem(profileKey(profile.userId), String(profile.profileId)) } catch { /* Storage may be disabled. */ }
}
function savedProfileId(userId: number): number | undefined {
  try { const id = Number(localStorage.getItem(profileKey(userId))); return Number.isSafeInteger(id) && id > 0 ? id : undefined } catch { return undefined }
}
function requireMember(): Member & { userId: number } {
  const member = session.member
  if (!member?.userId) throw new Error('Please sign in to continue.')
  return { ...member, userId: member.userId }
}
export async function catalogImages(id?: number, signal?: AbortSignal): Promise<string[]> {
  if (!id) return []
  try {
    const result = await apiRequest<ImageDto>(`/images/${id}`, { authenticated: Boolean(session.member), signal })
    return [...new Set((result.imageUrls ?? [result.image1, result.image2, result.image3, result.image4, result.image5]).map(imageUrl).filter((url): url is string => Boolean(url)))]
  } catch (error) {
    if (signal?.aborted) throw error
    return []
  }
}
async function lookupProfile(member: Member): Promise<ProfileDto | null> {
  if (!member.userId) return null
  const id = member.profileId === undefined ? savedProfileId(member.userId) : member.profileId
  if (!id) return null
  try {
    const profile = await apiRequest<ProfileDto>(`/profiles/${id}`, { authenticated: true })
    return profile.userId === member.userId ? profile : null
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null
    throw error
  }
}
function profileMember(member: Member, profile: ProfileDto): Member {
  rememberProfile(profile)
  return { ...member, profileId: profile.profileId, displayName: profile.profileName, avatarUrl: imageUrl(profile.profileImage) }
}
let tagCache: HashtagDto[] | undefined
let tagExpiry = 0
let tagRequest: Promise<HashtagDto[]> | undefined
export async function tags() {
  if (tagCache && Date.now() < tagExpiry) return tagCache
  if (!tagRequest) {
    tagRequest = apiRequest<HashtagDto[]>('/hashtags').then(rows => {
      tagCache = rows.filter(tag => !tag.status || tag.status === 'ACTIVE')
      tagExpiry = Date.now() + 60000
      return tagCache
    }).finally(() => { tagRequest = undefined })
  }
  return tagRequest
}
async function pages(signal?: AbortSignal) {
  return (await apiRequest<PageDto[]>('/pages', { signal })).filter(page => !page.status || page.status === 'ACTIVE')
}
function shop(page: PageDto): Shop {
  return { id: String(page.id), name: page.pageName, image: imageUrl(page.pageImage), description: '', tags: [], township: page.address }
}
async function storefront(page: PageDto): Promise<Storefront> {
  const products = await apiRequest<ProductDto[]>(`/products/page/${page.id}`)
  const pieces = await Promise.all(products.map(async product => ({
    id: String(product.id), name: product.productName, priceMmk: product.price,
    image: (await catalogImages(product.imageServerId))[0] ?? '',
  })))
  return {
    shop: shop(page), logo: imageUrl(page.pageImage), pieces,
    details: { description: '', address: page.address, email: page.email, phone: page.hotlineNumber, viberContact: page.viberContact, socialUrl: imageUrl(page.socialUrl) },
    canEdit: Boolean(session.member?.userId && session.member.userId === page.ownerId && canManageShop(session.member)),
  }
}
export function canManageShop(member: Member | null): boolean {
  const role = member?.role?.replace(/^ROLE_/, '')
  return role === 'SHOP_OWNER' || role === 'ADMIN'
}
async function ownedPage(id: string) {
  const member = requireMember()
  if (!canManageShop(member) || !/^\d+$/.test(id)) throw new Error('Shop owner access required.')
  const page = await apiRequest<PageDto>('/pages/' + id)
  if (page.ownerId !== member.userId || String(page.id) !== id) throw new Error('Only the owner can update this shop.')
  return page
}

export async function hydrateMember(member: Member) {
  const current = session.member
  const { setMember } = useSession()
  const [profile, shops] = await Promise.allSettled([
    lookupProfile(member),
    canManageShop(member) && !member.ownedShopId ? pages() : [],
  ])
  if (!current || session.member !== current) return
  const updated = profile.status === 'fulfilled' && profile.value ? profileMember(current, profile.value) : current
  const owned = shops.status === 'fulfilled' ? shops.value.find(page => page.ownerId === member.userId) : undefined
  if (owned || updated !== current) setMember(owned ? { ...updated, ownedShopId: String(owned.id) } : updated)
}

export const contentApi: Pick<LoopServices, 'saveBodyMetrics' | 'saveProfile' | 'getProfile' | 'getInterests' | 'listTags' | 'saveInterests' | 'listOutfits' | 'listShops' | 'listShopMatches' | 'getStorefront' | 'registerShop' | 'updateStorefront' | 'addStorePiece' | 'checkFit'> = {
  async saveBodyMetrics(input) {
    const { userId } = requireMember()
    const base = '/user-body-metrics'
    let existing
    try {
      existing = await apiRequest<{ id?: number; userId: number; bodyTypeId?: number; hashtagId?: number }>(base + '/users/' + userId, { authenticated: true })
    } catch (error) {
      if (!(error instanceof ApiError && error.status === 404)) throw error
    }
    if (existing && (!existing.id || existing.userId !== userId)) {
      throw new Error('The server did not provide a measurement ID for this account. Updates are unavailable.')
    }
    const body = {
      userId, height: input.heightCm, weight: input.weightKg, shoulderWidth: input.shoulderWidthCm,
      footSize: input.footLengthCm, skinTone: input.skinTone, underTone: input.undertone,
      skinType: input.skinType, bodyTypeId: existing?.bodyTypeId, hashtagId: existing?.hashtagId,
    }
    await apiRequest(existing ? base + '/' + existing.id : base, {
      method: existing ? 'PUT' : 'POST', authenticated: true, body,
    })
  },
  async getProfile() {
    const profile = await lookupProfile(requireMember())
    return profile ? { name: profile.profileName, bio: profile.bio ?? '', birthDate: profile.dateOfBirth ?? '', gender: profile.gender ?? '', photo: null } : null
  },
  async saveProfile(input: ProfileInput) {
    const member = requireMember()
    checkText(input.name, 'Profile name', limits.profileName, 1)
    checkText(input.bio, 'Bio', limits.bio)
    const existing = await lookupProfile(member)
    const form = new FormData()
    form.append('profile', new Blob([JSON.stringify({ userId: member.userId, profileName: input.name.trim(), bio: input.bio.trim(), dateOfBirth: input.birthDate || null, gender: input.gender.trim() || null })], { type: 'application/json' }))
    if (input.photo) form.append('profileImage', input.photo)
    const profile = await apiRequest<ProfileDto>(existing ? `/profiles/${existing.profileId}` : '/profiles', { method: existing ? 'PUT' : 'POST', body: form, authenticated: true })
    return profileMember(member, profile)
  },
  async listTags() { return [...new Set((await tags()).map(tag => tag.hashtagName))] },
  async getInterests() {
    const profile = await lookupProfile(requireMember())
    if (!profile) return []
    return (await apiRequest<ProfileHashtagDto[]>(`/profile-hashtags/profile/${profile.profileId}`, { authenticated: true })).map(tag => tag.hashtagName)
  },
  async saveInterests(selected) {
    const profile = await lookupProfile(requireMember())
    if (!profile) throw new Error('Create your profile before saving favourite hashtags.')
    const [available, current] = await Promise.all([tags(), apiRequest<ProfileHashtagDto[]>(`/profile-hashtags/profile/${profile.profileId}`, { authenticated: true })])
    const wanted = new Set(selected.map(name => available.find(tag => tag.hashtagName === name)?.id))
    if (wanted.has(undefined)) throw new Error('A selected hashtag is no longer available. Refresh and try again.')
    const existing = new Set(current.map(tag => tag.hashtagId))
    for (const tag of available) {
      if (wanted.has(tag.id) && !existing.has(tag.id)) await apiRequest('/profile-hashtags', { method: 'POST', body: { profileId: profile.profileId, hashtagId: tag.id }, authenticated: true })
    }
    for (const tag of current) {
      if (!wanted.has(tag.hashtagId)) await apiRequest(`/profile-hashtags/profile/${profile.profileId}/hashtag/${tag.hashtagId}`, { method: 'DELETE', authenticated: true })
    }
  },
  async listOutfits(signal) {
    const [posts, available] = await Promise.all([apiRequest<PostDto[]>('/posts', { signal }), tags()])
    return Promise.all(posts.filter(post => Number.isFinite(post.id ?? post.postId)).map(async post => {
      const images = [...new Set([post.imageUrl, ...(post.imageUrls ?? []), ...(post.imageUrls?.length || post.imageUrl ? [] : await catalogImages(post.imageServerId, signal))].map(imageUrl).filter((url): url is string => Boolean(url)))]
      return { id: String(post.id ?? post.postId), name: post.title, description: post.description ?? '', image: images[0] ?? '', additionalImages: images.slice(1), tags: (post.hashtags ?? available.filter(tag => post.hashtagIds?.includes(tag.id))).map(tag => tag.hashtagName), shopId: '' }
    }))
  },
  async listShops(signal) { return (await pages(signal)).map(shop) },
  async listShopMatches(outfitId, signal) {
    if (!/^\d+$/.test(outfitId)) return []
    return (await apiRequest<PageDto[]>(`/pages/match/post/${outfitId}`, { signal })).map(page => ({ shop: shop(page) }))
  },
  async getStorefront(shopId) {
    if (!/^\d+$/.test(shopId)) return null
    try { return storefront(await apiRequest<PageDto>(`/pages/${shopId}`)) }
    catch (error) { if (error instanceof ApiError && error.status === 404) return null; throw error }
  },
  async registerShop(input) {
    const member = requireMember()
    if (!canManageShop(member)) throw new Error('The current API requires a shop-owner account to create a page.')
    checkText(input.pageName, 'Shop name', limits.shopName, 1)
    checkText(input.viberContact, 'Viber contact', limits.phone)
    checkContact(input.email, input.hotlineNumber, input.address)
    if (input.socialUrl.trim() && !imageUrl(input.socialUrl)) throw new Error('Use an HTTPS link without embedded credentials.')
    if (member.ownedShopId || (await pages()).some(page => page.ownerId === member.userId)) throw new Error('This account already owns a shop page.')
    const form = new FormData()
    form.append('request', new Blob([JSON.stringify({ pageName: input.pageName.trim(), email: input.email.trim() || null, address: input.address.trim() || null, hotlineNumber: input.hotlineNumber.trim() || null, viberContact: input.viberContact.trim() || null, socialUrl: input.socialUrl.trim() || null })], { type: 'application/json' }))
    if (input.pageImage) form.append('file', input.pageImage)
    const page = await apiRequest<PageDto>(`/pages/owner/${member.userId}`, { method: 'POST', authenticated: true, body: form })
    setOwnedShop(String(page.id))
    return storefront(page)
  },
  async updateStorefront(shopId, input) {
    checkContact(input.email, input.phone, input.address)
    const page = await ownedPage(shopId)
    // Preserve fields omitted from the contact form.
    return storefront(await apiRequest<PageDto>(`/pages/${shopId}`, { method: 'PUT', authenticated: true, body: { pageName: page.pageName, pageImage: page.pageImage, viberContact: page.viberContact, socialUrl: page.socialUrl, address: input.address ?? '', email: input.email || '', hotlineNumber: input.phone ?? '' } }))
  },
  async addStorePiece(shopId, input) {
    checkText(input.name, 'Product name', limits.product, 1)
    const price = input.priceMmk ?? 0
    if (!Number.isSafeInteger(price) || price < 0 || price > limits.price) throw new Error('Enter a valid whole MMK price.')
    await ownedPage(shopId)
    const form = new FormData()
    form.append('request', new Blob([JSON.stringify({ productName: input.name.trim(), pageId: Number(shopId), quantity: 0, price: input.priceMmk ?? 0 })], { type: 'application/json' }))
    form.append('files', input.photo)
    await apiRequest('/products', { method: 'POST', body: form, authenticated: true })
    const updated = await contentApi.getStorefront(shopId)
    if (!updated) throw new Error('Product saved, but the shop could not reload.')
    return updated
  },
  async checkFit({ style }) {
    const outfits: Outfit[] = await contentApi.listOutfits()
    return { note: 'Suggestions are based on the available outfit hashtags.', outfits: outfits.filter(outfit => outfit.tags.includes(style)).slice(0, 3) }
  },
}
