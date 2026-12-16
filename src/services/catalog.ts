import burgundy from '../assets/outfit-burgundy.jpg'
import black from '../assets/outfit-black.jpg'
import blue from '../assets/outfit-blue.jpg'
import green from '../assets/hero-green.jpg'
import pink from '../assets/hero-blue.jpg'
import neutral from '../assets/hero-neutral.jpg'
import streetEdit from '../assets/hero-olive.jpg'
import formStudio from '../assets/hero-pink.jpg'
import offDutyClub from '../assets/hero-orange.jpg'
import gingham from '../assets/feed-gingham.webp'
import striped from '../assets/feed-striped.webp'
import redBag from '../assets/feed-red-bag.webp'
import flatLay from '../assets/feed-flat-lay.webp'
import blackDress from '../assets/feed-black-dress.webp'
import civicAvenue from '../assets/shop-civic-avenue.jpg'
import girlsAndMe from '../assets/shop-girls-and-me.jpg'
import elegance from '../assets/shop-24k-elegence.jpg'
import minChi from '../assets/shop-min-chi.jpg'
import trackJacket from '../assets/rosy-track-jacket.jpg'
import plaidTop from '../assets/rosy-plaid-top.jpg'
import plaidLook from '../assets/rosy-plaid-look.jpg'
import streetGroup from '../assets/archive-street-group.webp'
import combatBoots from '../assets/archive-combat-boots.webp'
import graphicTee from '../assets/archive-graphic-tee.webp'
import whiteHoodie from '../assets/archive-white-hoodie.webp'
import skateLayers from '../assets/archive-skate-layers.webp'
import type { Outfit, Shop, StorePiece } from './contracts'

export const styleTags = [
  'street wear', 'casual', 'vintage', 'sporty', 'minimalist',
  'workwear', 'y2k', 'classic', 'smart casual',
]

export const sampleShops: Shop[] = [
  { id: 'civic-avenue', name: 'Civic Avenue', description: 'Explore tailored layers and coordinated separates.', image: civicAvenue, tags: ['classic', 'workwear', 'vintage'] },
  { id: 'girls-and-me', name: 'Girls & Me', description: 'Explore casual separates and denim looks.', image: girlsAndMe, tags: ['casual', 'vintage'] },
  { id: '24k-elegence', name: '24K Elegence', description: 'Explore everyday layers and streetwear.', image: elegance, tags: ['street wear', 'casual', 'sporty'] },
  { id: 'min-chi', name: 'Min Chi Clothings', description: 'Explore neutrals and soft everyday layers.', image: minChi, tags: ['minimalist', 'classic'] },
  { id: 'rosy-glow', name: 'Rosy Glow', township: 'Tamwe', description: 'Modern essentials, thoughtfully chosen for everyday dressing. Easy layers. Considered details. Pieces you’ll keep reaching for.', tags: ['classic', 'workwear', 'smart casual'] },
  { id: 'street', name: 'Street Edit', township: 'Sanchaung', description: 'Relaxed layers, graphic tees, and denim for everyday wear.', image: streetEdit, tags: ['street wear', 'casual', 'vintage'] },
  { id: 'studio', name: 'Form Studio', township: 'Kamayut', description: 'Clean lines, monochrome basics, and easy workwear.', image: formStudio, tags: ['minimalist', 'classic', 'workwear', 'smart casual'] },
  { id: 'club', name: 'Off-Duty Club', township: 'Bahan', description: 'Sport-inspired separates and weekend staples.', image: offDutyClub, tags: ['sporty', 'casual', 'y2k'] },
]

export const rosyPieces: StorePiece[] = [
  { id: 'trench', name: 'Everyday trench', image: trackJacket, material: 'Cotton blend', color: 'Sand', priceMmk: 64000, isNew: true },
  { id: 'soft-knit', name: 'The soft-knit set', image: plaidTop, material: 'Organic cotton', color: 'Ivory', priceMmk: 25000, isNew: true },
  { id: 'after-hours', name: 'After-hours dress', image: plaidLook, material: 'Fluid satin', color: 'Wine', priceMmk: 48000 },
]

export const sampleOutfits: Outfit[] = [
  { id: 'lean-and-old-skool', name: 'Lean and Old Skool', description: 'Pair a gingham blouse with a denim midi skirt and simple flats.', image: gingham, tags: ['vintage', 'casual', 'classic'], shopId: 'girls-and-me' },
  { id: 'striped-knit', name: 'Stripes and pleats', description: 'Balance a striped knit with a black pleated skirt and sneakers.', image: striped, tags: ['casual', 'classic'], shopId: 'civic-avenue' },
  { id: 'red-bag', name: 'A pop of red', description: 'Bring colour into a white tee and dark skirt with a red shoulder bag.', image: redBag, tags: ['casual', 'minimalist'], shopId: 'min-chi' },
  { id: 'navy-flat-lay', name: 'Off-duty navy', description: 'Style a navy skirt with a white tee, a cap, and relaxed sneakers.', image: flatLay, tags: ['casual', 'sporty'], shopId: '24k-elegence' },
  { id: 'black-dress', name: 'Café in black', description: 'Finish a black dress with a patterned tote and loafers.', image: blackDress, tags: ['minimalist', 'classic', 'smart casual'], shopId: 'min-chi' },
  { id: 'street-layers', name: 'Street layers', description: 'Build around loose denim and dark layers in contrasting textures.', image: streetGroup, tags: ['street wear', 'casual'], shopId: '24k-elegence' },
  { id: 'combat-boots', name: 'Combat boots and cargos', description: 'Offset chunky boots with wide cargos and a simple top.', image: combatBoots, tags: ['street wear', 'workwear'], shopId: 'street' },
  { id: 'graphic-tee', name: 'Graphic tee and camo', description: 'Layer a graphic tee over a light long-sleeve and finish with camo trousers.', image: graphicTee, tags: ['street wear', 'y2k'], shopId: '24k-elegence' },
  { id: 'hoodie-layers', name: 'Light hoodie and dark trousers', description: 'A pale hoodie and dark trousers make an easy, everyday contrast.', image: whiteHoodie, tags: ['minimalist', 'casual'], shopId: 'club' },
  { id: 'skate-layers', name: 'Skate layers', description: 'Pair a dark jacket with relaxed olive shorts and low-top shoes.', image: skateLayers, tags: ['sporty', 'street wear', 'casual'], shopId: 'club' },
  { id: 'burgundy', name: 'Burgundy and washed denim', description: 'Pair a roomy tee with wide-leg denim and keep the accessories simple.', image: burgundy, tags: ['street wear', 'casual'], shopId: 'street' },
  { id: 'black', name: 'An easy monochrome fit', description: 'Build around a black tee and washed charcoal jeans, then finish with low-top sneakers.', image: black, tags: ['minimalist', 'casual'], shopId: 'studio' },
  { id: 'blue', name: 'The weekend jersey', description: 'Let a bold jersey stand out against straight black trousers.', image: blue, tags: ['sporty', 'street wear'], shopId: 'club' },
  { id: 'green', name: 'Colour for a café day', description: 'Layer a light knit over a striped shirt and pick up the colour in your shoes.', image: green, tags: ['vintage', 'y2k'], shopId: 'street' },
  { id: 'pink', name: 'Soft tailoring', description: 'Pair a pastel blazer with a contrasting knit and keep the rest of the outfit simple.', image: pink, tags: ['workwear', 'smart casual'], shopId: 'studio' },
  { id: 'neutral', name: 'Everyday neutrals', description: 'Balance a cropped jacket with straight trousers in a darker shade.', image: neutral, tags: ['classic', 'smart casual'], shopId: 'studio' },
  { id: 'plaid-and-denim', name: 'Plaid and denim', description: 'Pair a fitted plaid top with relaxed denim.', image: plaidLook, additionalImages: [plaidTop], tags: ['casual', 'classic'], shopId: 'rosy-glow' },
]
