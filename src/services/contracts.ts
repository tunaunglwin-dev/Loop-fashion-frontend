export interface Credentials {
  email: string
  password: string
}

export interface Registration extends Credentials {
  username: string
}

export interface VerificationChallenge {
  challengeId: string
  demoCode?: string
}

export interface Member {
  displayName: string
  userId?: number
  profileId?: number
  email?: string
  role?: string
  avatarUrl?: string
  ownedShopId?: string
}

export interface ProfileInput {
  name: string
  bio: string
  birthDate: string
  gender: string
  photo: File | null
}

export type SkinTone = 'light' | 'light-medium' | 'medium' | 'tan' | 'deep' | 'dark'

export interface BodyMetrics {
  heightCm?: number
  weightKg?: number
  shoulderWidthCm?: number
  footLengthCm?: number
  skinTone?: SkinTone
  skinType?: 'Dry' | 'Normal' | 'Combination' | 'Oily'
  undertone?: 'Cool' | 'Neutral' | 'Warm'
}

export interface Outfit {
  id: string
  name: string
  description: string
  image: string
  additionalImages?: string[]
  tags: string[]
  shopId: string
}

export interface Shop {
  id: string
  name: string
  township?: string
  description: string
  image?: string
  tags: string[]
}

export interface ShopMatch {
  shop: Shop
  material?: string
  color?: string
}

export interface StorefrontDetails {
  description: string
  address?: string
  email?: string
  phone?: string
  viberContact?: string
  socialUrl?: string
}

export interface ShopRegistration {
  pageName: string
  pageImage: File | null
  viberContact: string
  socialUrl: string
  hotlineNumber: string
  email: string
  address: string
}

export interface StorePiece {
  id: string
  name: string
  image: string
  material?: string
  color?: string
  priceMmk?: number
  isNew?: boolean
  outfitId?: string
}

export interface ProductPost {
  name: string
  photo: File
  priceMmk?: number
}

export interface Storefront {
  shop: Shop
  logo?: string
  details: StorefrontDetails
  pieces: StorePiece[]
  handle?: string
  category?: string
  stats?: { posts: number; followers: number; following: number }
  canEdit: boolean
}

export interface ContactInput {
  name: string
  email: string
  message: string
}

export interface FitCheckInput {
  occasion: string
  style: string
  photo: File | null
}

export interface LoopServices {
  register(input: Registration): Promise<VerificationChallenge>
  verifyOtp(challengeId: string, code: string): Promise<Member>
  resendOtp(challengeId: string): Promise<VerificationChallenge>
  signIn(input: Credentials): Promise<Member>
  signOut(): Promise<void>
  continueWithGoogle(): Promise<Member>
  saveProfile(input: ProfileInput): Promise<Member>
  getProfile(): Promise<ProfileInput | null>
  saveBodyMetrics(input: BodyMetrics): Promise<void>
  listTags(): Promise<string[]>
  getInterests(): Promise<string[]>
  saveInterests(tags: string[]): Promise<void>
  listOutfits(): Promise<Outfit[]>
  listShops(): Promise<Shop[]>
  listShopMatches(outfitId: string): Promise<ShopMatch[]>
  getStorefront(shopId: string): Promise<Storefront | null>
  registerShop(input: ShopRegistration): Promise<Storefront>
  addStorePiece(shopId: string, input: ProductPost): Promise<Storefront>
  updateStorefront(shopId: string, input: StorefrontDetails): Promise<Storefront>
  submitContact(input: ContactInput): Promise<{ demo: boolean }>
  checkFit(input: FitCheckInput): Promise<{ note: string; outfits: Outfit[] }>
}
