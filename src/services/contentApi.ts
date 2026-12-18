import { apiBaseUrl } from './apiConfig'
import { apiRequest, ApiError } from './apiClient'
import type { LoopServices, Member, Outfit, ProfileInput, Shop, Storefront } from './contracts'
import { useDemoSession } from './demoSession'

interface ProfileDto {
  profileId: number; userId: number; profileName: string; profileImage?: string | null
  bio?: string | null; dateOfBirth?: string | null; gender?: string | null
}
interface HashtagDto { id: number; hashtagName: string; status: string }
interface ProfileHashtagDto { hashtagId: number; hashtagName: string }
interface PostDto {
  postId: number; title: string; description?: string; userId: number; imageServerId?: number
  hashtagIds?: number[]; imageUrl?: string; imageUrls?: string[]
}
interface PageDto {
  id: number; pageName: string; pageImage?: string; ownerId: number; address?: string
  email?: string; hotlineNumber?: string; viberContact?: string; socialUrl?: string; status?: string
}

const { session, setOwnedShop } = useDemoSession()
const profileKey = (userId: number) => `loop:profile:${apiBaseUrl}:${userId}`
function rememberProfile(profile: ProfileDto) {
  try { localStorage.setItem(profileKey(profile.userId), String(profile.profileId)) } catch { /* Storage may be disabled. */ }
}
function savedProfileId(userId: number): number | undefined {
  try { const id = Number(localStorage.getItem(profileKey(userId))); return id > 0 ? id : undefined } catch { return undefined }
}
function requireMember(): Member & { userId: number } {
  const member = session.member
  if (!member?.userId) throw new Error('Please sign in to continue.')
  return { ...member, userId: member.userId }
}
function imageUrl(value?: string | null): string | undefined {
  return value && /^https?:\/\//i.test(value) ? value : undefined
}
async function lookupProfile(member: Member): Promise<ProfileDto | null> {
  if (!member.userId) return null
  const id = member.profileId ?? savedProfileId(member.userId)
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
async function tags() {
  return (await apiRequest<HashtagDto[]>('/hashtags')).filter(tag => !tag.status || tag.status === 'ACTIVE')
}
async function pages() {
  return (await apiRequest<PageDto[]>('/pages')).filter(page => !page.status || page.status === 'ACTIVE')
}
function shop(page: PageDto): Shop {
  return { id: String(page.id), name: page.pageName, image: imageUrl(page.pageImage), description: '', tags: [], township: page.address }
}
function storefront(page: PageDto): Storefront {
  return {
    shop: shop(page), logo: imageUrl(page.pageImage), pieces: [],
    details: { description: '', address: page.address, email: page.email, phone: page.hotlineNumber, viberContact: page.viberContact, socialUrl: imageUrl(page.socialUrl) },
    canEdit: Boolean(session.member?.userId && session.member.userId === page.ownerId && canManageShop(session.member)),
  }
}
export function canManageShop(member: Member | null): boolean {
  const role = member?.role?.replace(/^ROLE_/, '')
  return role === 'SHOP_OWNER' || role === 'ADMIN'
}
export async function hydrateMember(member: Member): Promise<Member> {
  const [profile, shops] = await Promise.allSettled([lookupProfile(member), pages()])
  const updated = profile.status === 'fulfilled' && profile.value ? profileMember(member, profile.value) : member
  const owned = shops.status === 'fulfilled' ? shops.value.find(page => page.ownerId === member.userId) : undefined
  return owned ? { ...updated, ownedShopId: String(owned.id) } : updated
}

export const contentApi: Pick<LoopServices, 'saveProfile' | 'getProfile' | 'getInterests' | 'listTags' | 'saveInterests' | 'listOutfits' | 'listShops' | 'listShopMatches' | 'getStorefront' | 'registerShop' | 'updateStorefront' | 'addStorePiece' | 'checkFit'> = {
  async getProfile() {
    const profile = await lookupProfile(requireMember())
    return profile ? { name: profile.profileName, bio: profile.bio ?? '', birthDate: profile.dateOfBirth ?? '', gender: profile.gender ?? '', photo: null } : null
  },
  async saveProfile(input: ProfileInput) {
    const member = requireMember()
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
  async listOutfits() {
    const [posts, available] = await Promise.all([apiRequest<PostDto[]>('/posts'), tags()])
    return posts.filter(post => Number.isFinite(post.postId)).map(post => {
      const images = [...new Set([post.imageUrl, ...(post.imageUrls ?? [])].map(imageUrl).filter((url): url is string => Boolean(url)))]
      return { id: String(post.postId), name: post.title, description: post.description ?? '', image: images[0] ?? '', additionalImages: images.slice(1), tags: available.filter(tag => post.hashtagIds?.includes(tag.id)).map(tag => tag.hashtagName), shopId: '' }
    })
  },
  async listShops() { return (await pages()).map(shop) },
  async listShopMatches() { return [] },
  async getStorefront(shopId) {
    if (!/^\d+$/.test(shopId)) return null
    try { return storefront(await apiRequest<PageDto>(`/pages/${shopId}`)) }
    catch (error) { if (error instanceof ApiError && error.status === 404) return null; throw error }
  },
  async registerShop(input) {
    const member = requireMember()
    if (!canManageShop(member)) throw new Error('The current API requires a shop-owner account to create a page.')
    if (member.ownedShopId || (await pages()).some(page => page.ownerId === member.userId)) throw new Error('This account already owns a shop page.')
    if (input.pageImage) throw new Error('Shop image uploads are awaiting backend support. Create the page without an image.')
    const page = await apiRequest<PageDto>('/pages', { method: 'POST', authenticated: true, body: { pageName: input.pageName.trim(), ownerId: member.userId, email: input.email.trim() || null, address: input.address.trim() || null, hotlineNumber: input.hotlineNumber.trim() || null, viberContact: input.viberContact.trim() || null, socialUrl: input.socialUrl.trim() || null } })
    setOwnedShop(String(page.id))
    return storefront(page)
  },
  async updateStorefront(shopId, input) {
    const current = await contentApi.getStorefront(shopId)
    if (!current?.canEdit) throw new Error('Only the shop owner can edit this page.')
    return storefront(await apiRequest<PageDto>(`/pages/${shopId}`, { method: 'PATCH', authenticated: true, body: { address: input.address ?? '', email: input.email || '', hotlineNumber: input.phone ?? '' } }))
  },
  async addStorePiece() { throw new Error('The product API is awaiting backend support.') },
  async checkFit({ style }) {
    const outfits: Outfit[] = await contentApi.listOutfits()
    return { note: 'Suggestions are based on the available outfit hashtags.', outfits: outfits.filter(outfit => outfit.tags.includes(style)).slice(0, 3) }
  },
}
