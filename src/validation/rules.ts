export const limits = {
  username: 50, email: 254, password: 72, loginPassword: 128, otp: 6,
  profileName: 50, bio: 500, shopName: 120, shopEmail: 100, phone: 30,
  address: 250, url: 2048, product: 150, search: 100, price: 2147483647,
} as const

export function checkText(value: string, label: string, max: number, min = 0) {
  if (value.trim().length < min) throw new Error(`${label} needs at least ${min} character(s).`)
  if (value.length > max) throw new Error(`${label} must be at most ${max} characters.`)
  if (/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(value)) throw new Error(`Remove control characters from ${label}.`)
}

export function checkEmail(email: string, max: number = limits.email) {
  if (email.length > max || !/^[^\s@]+@[^\s@]+$/.test(email)) throw new Error('Enter a valid email address.')
}

export function httpsUrl(value?: string | null) {
  if (!value || value.length > limits.url) return
  try {
    const url = new URL(value)
    if (url.protocol === 'https:' && !url.username && !url.password) return url.href
  } catch { return }
}

export function checkContact(email = '', phone = '', address = '') {
  if (email.trim()) checkEmail(email.trim(), limits.shopEmail)
  checkText(phone, 'Phone', limits.phone)
  if (phone && !/^[+\d\s().-]+$/u.test(phone)) throw new Error('Enter a valid phone number.')
  checkText(address, 'Address', limits.address)
}
