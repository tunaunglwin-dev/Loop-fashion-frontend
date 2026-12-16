<script setup lang="ts">
import { useDemoSession } from '../services/demoSession'
import whiteBoots from '../assets/archive-white-boots.webp'
import pastelPleats from '../assets/archive-pastel-pleats.webp'
import redPolo from '../assets/archive-red-polo.webp'
import layeredYellow from '../assets/archive-layered-yellow.webp'
import mintKnit from '../assets/archive-mint-knit.webp'
import neutralStreetwear from '../assets/archive-neutral-streetwear.webp'
import cutout from '../assets/pink-outfit.png'
import relaxedLayers from '../assets/archive-relaxed-layers.webp'
import burgundyKnit from '../assets/archive-burgundy-knit.webp'
import monochromeShorts from '../assets/archive-monochrome-shorts.webp'

const { session } = useDemoSession()
</script>

<template>
  <div class="landing page-width">
    <section class="hero" aria-labelledby="hero-title">
      <h1 id="hero-title">Stop Guessing What to Wear. Find the Exact Look Locally</h1>
      <div class="hero-collage">
        <img :src="whiteBoots" alt="White boots and a denim mini skirt" width="564" height="846" />
        <div class="hero-collage-stack">
          <img :src="pastelPleats" alt="Pink top and pastel pleated skirt" width="535" height="950" />
          <img :src="redPolo" alt="Red polo with relaxed dark trousers" width="564" height="846" />
        </div>
        <img :src="layeredYellow" alt="Yellow top layered over a striped shirt" width="564" height="752" />
        <img :src="mintKnit" alt="Mint knit over a white top with a blue skirt" width="535" height="950" />
        <img :src="neutralStreetwear" alt="Beige streetwear with a white beanie" width="760" height="950" />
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

    <section class="trending" aria-labelledby="trending-title">
      <h2 id="trending-title">Trending Outfit Previews</h2>
      <div class="trending-photos">
        <RouterLink :to="{ path: '/explore', query: { style: 'casual' } }">
          <img :src="relaxedLayers" alt="" width="760" height="950" loading="lazy" />
          <span>Casual</span>
        </RouterLink>
        <RouterLink :to="{ path: '/explore', query: { style: 'classic' } }">
          <img :src="burgundyKnit" alt="" width="535" height="950" loading="lazy" />
          <span>Classic</span>
        </RouterLink>
        <RouterLink :to="{ path: '/explore', query: { style: 'minimalist' } }">
          <img :src="monochromeShorts" alt="" width="760" height="950" loading="lazy" />
          <span>Minimalist</span>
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
