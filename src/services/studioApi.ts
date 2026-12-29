import { apiRequest } from './apiClient'
import { isAdmin } from './access'
import { useSession } from './session'
import { catalogImages } from './contentApi'
import { httpsUrl } from '../validation/rules'

interface RecordDto {
  id: number
  title?: string
  description?: string
  longString?: string
  sourceProductId?: number
  imageServerId?: number
  imageUrls?: string[]
  imageUrl?: string
  outfitImage?: string
  outfitName?: string
  caption?: string
  placeId?: number
  bodyTypeId?: number
  hashtagId?: number
  hashtagIds?: number[]
  hashtags?: { id: number }[]
}

export interface Draft {
  title: string
  caption: string
  selected: number[]
  image: File | null
}

function adminId() {
  const { member } = useSession().session
  if (!isAdmin(member) || !member?.userId) throw new Error('Admin access required.')
  return member.userId
}

export function studioApi(trending: boolean) {
  const base = trending ? '/trending-outfits' : '/posts'
  const auth = { authenticated: true }
  async function list(signal: AbortSignal) {
    adminId()
    const rows = await apiRequest<RecordDto[]>(base, { ...auth, signal })
    return rows.filter(row => Number.isSafeInteger(row.id)).map(row => ({
      row, id: row.id,
      title: (trending ? row.outfitName : row.title) ?? '',
      caption: (trending ? row.caption : row.description) ?? '',
      selected: trending ? (row.hashtagId ? [row.hashtagId] : []) : row.hashtagIds ?? row.hashtags?.map(t => t.id) ?? [],
      url: httpsUrl(trending ? row.outfitImage : row.imageUrl ?? row.imageUrls?.[0]),
    }))
  }
  async function photo(row: RecordDto) {
    return (await catalogImages(row.imageServerId))[0]
  }
  async function save(draft: Draft, current?: RecordDto) {
    const userId = adminId()
    const { image, selected } = draft
    const title = draft.title.trim()
    const caption = draft.caption.trim()
    if (!title || (trending && !caption)) throw new Error('Complete the required fields.')
    const fields = trending
      ? { outfitName: title, caption, hashtagId: selected[0] ?? null }
      : { title, description: caption, hashtagIds: selected }
    const form = new FormData()
    if (!current) {
      if (!image) throw new Error('Choose an image to publish.')
      const path = trending ? base + '?userId=' + userId : base + '/user/' + userId
      const request = trending ? { ...fields, outfitImage: image.name } : fields
      form.append('request', new Blob([JSON.stringify(request)], { type: 'application/json' }))
      form.append(trending ? 'file' : 'files', image)
      await apiRequest(path, { ...auth, method: 'POST', body: form })
      return
    }
    let { imageServerId, outfitImage } = current
    if (image) {
      form.append('files', image)
      const result = await apiRequest<{id:number; imageUrls?:string[]; image1?:string}>('/images', { ...auth, method:'POST', body:form })
      imageServerId = result.id
      outfitImage = httpsUrl(result.imageUrls?.[0] ?? result.image1)
      if (trending ? !outfitImage : !Number.isSafeInteger(imageServerId)) throw new Error('No usable image reference returned.')
    }
    if (adminId() !== userId) throw new Error('Session changed. Please reopen the editor.')
    const body = trending
      ? { ...fields, outfitImage, description:current.description, placeId:current.placeId, bodyTypeId:current.bodyTypeId }
      : { ...fields, imageServerId, longString:current.longString, sourceProductId:current.sourceProductId }
    await apiRequest(base + '/' + current.id, { ...auth, method:'PUT', body })
  }
  async function remove(id: number) {
    adminId()
    await apiRequest(base + '/' + id, { ...auth, method:'DELETE' })
  }
  return { list, photo, save, remove }
}
