<script setup lang="ts">
import { useSession } from '../services/session'
import { useCollection } from '../features/catalog/useCollection'
import { httpsUrl } from '../validation/rules'
import { apiRequest } from '../services/apiClient'
import whiteBoots from '../assets/archive-white-boots.webp'
import portrait from '../assets/hero-print.jpg'
import orangeSuit from '../assets/hero-orange.jpg'
import layeredYellow from '../assets/archive-layered-yellow.webp'
import mintKnit from '../assets/archive-mint-knit.webp'
import oliveLook from '../assets/hero-olive.jpg'
import cutout from '../assets/pink-outfit.png'

const { session } = useSession()
interface TrendingLook { id: number; outfitName: string; outfitImage?: string; hashtagName?: string }
const { items: trending } = useCollection(async signal => {
  const looks = await apiRequest<TrendingLook[]>('/trending-outfits', { signal })
  return looks.filter(look => httpsUrl(look.outfitImage)).slice(0, 3)
})
</script>

<template>
  <div class="landing page-width">
    <section class="hero" aria-labelledby="hero-title">
      <h1 id="hero-title">Stop Guessing What to Wear. Find the Exact Look Locally</h1>
      <div class="hero-collage">
        <img :src="whiteBoots" alt="White boots and a denim mini skirt" width="564" height="846" />
        <div class="hero-collage-stack">
          <img :src="portrait" alt="Woman holding a seaside photograph" width="640" height="360" />
          <img :src="orangeSuit" alt="Bright orange suit" width="197" height="217" />
        </div>
        <img :src="layeredYellow" alt="Yellow top layered over a striped shirt" width="564" height="752" />
        <img :src="mintKnit" alt="Mint knit over a white top with a blue skirt" width="535" height="950" />
        <img :src="oliveLook" alt="White sweater and olive trousers" width="205" height="217" />
      </div>
      <p>Loop pairs outfit styling advice with local clothing shops, so you can go from inspiration to finding the right jacket, shirt, or pasoe.</p>
      <RouterLink class="button hero-cta" to="/explore">Explore</RouterLink>
    </section>

    <section class="curated-card" aria-labelledby="curated-title">
      <div>
        <h2 id="curated-title">Discover Curated Outfits</h2>
        <p>Browse practical styling guides built for campus days, cafe hangouts, and everyday street style.</p>
      </div>
      <img :src="cutout" alt="Streetwear look with a pink jacket and beanie" width="288" height="573" />
    </section>


    <section v-if="trending.length" class="trending" aria-labelledby="trending-title">
      <h2 id="trending-title">Trending Outfit Previews</h2>
      <div class="trending-photos">
        <RouterLink v-for="look in trending" :key="look.id" :to="{ path: '/explore', query: { style: look.hashtagName } }">
          <img :src="look.outfitImage" alt="" loading="lazy" />
          <span>{{ look.outfitName }}</span>
        </RouterLink>
      </div>
    </section>

    <section class="everyone" aria-labelledby="everyone-title">
      <h2 id="everyone-title">Built for Everyone</h2>
      <div class="everyone-grid">
        <RouterLink to="/shop">Find local shops</RouterLink>
        <RouterLink v-if="session.member" :to="{ name: 'fit-check' }">Try Fit Check</RouterLink>
        <RouterLink to="/contact">Contact Loop</RouterLink>
      </div>
    </section>
  </div>

</template>
