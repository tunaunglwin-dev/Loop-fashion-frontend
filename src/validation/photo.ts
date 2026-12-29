const maxBytes = 8 * 1024 * 1024
const maxSide = 2048

export async function preparePhoto(file: File) {
  if (!file.size || file.size > maxBytes) throw new Error('Choose an image up to 8 MB.')
  const bytes = new Uint8Array(await file.slice(0, 12).arrayBuffer())
  const header = String.fromCharCode(...bytes)
  const valid = (file.type === 'image/jpeg' && header.startsWith('\xff\xd8\xff')) ||
    (file.type === 'image/png' && header.startsWith('\x89PNG\r\n\x1a\n')) ||
    (file.type === 'image/webp' && header.startsWith('RIFF') && header.endsWith('WEBP'))
  if (!valid) throw new Error('Choose a valid JPG, PNG or WebP image.')

  const image = new Image()
  image.src = URL.createObjectURL(file)
  try {
    await image.decode()
    const { naturalWidth: width, naturalHeight: height } = image
    if (!width || !height || width * height > 48000000 || Math.max(width, height) > 12000) {
      throw new Error('Choose a smaller image, up to 48 megapixels and 12,000 pixels per side.')
    }
    const scale = maxSide / Math.max(width, height)
    if (scale >= 1) return file
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(width * scale))
    canvas.height = Math.max(1, Math.round(height * scale))
    const context = canvas.getContext('2d')
    if (!context) return file
    context.drawImage(image, 0, 0, canvas.width, canvas.height)
    const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, file.type, .9))
    if (!blob || blob.type !== file.type || blob.size >= file.size) return file
    return new File([blob], file.name, { type: blob.type })
  } finally {
    URL.revokeObjectURL(image.src)
  }
}
