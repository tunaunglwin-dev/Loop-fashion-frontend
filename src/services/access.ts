import type { Member } from './contracts'

export const isAdmin = (member: Member | null) => member?.role?.replace(/^ROLE_/, '') === 'ADMIN'
export const isOwner = (member: Member | null) => member?.role?.replace(/^ROLE_/, '') === 'SHOP_OWNER'

export function signedInHome(member: Member, verified = false) {
  if (isAdmin(member)) return '/admin'
  if (isOwner(member)) return member.ownedShopId
    ? { name: 'shop', query: { shop: member.ownedShopId } }
    : '/shop/register'
  return verified || member.profileId === null ? '/profile/setup' : '/explore'
}
