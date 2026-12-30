<script setup lang="ts">
import cover from '../assets/hero-blue.jpg'
const email = import.meta.env.VITE_CONTACT_EMAIL?.trim() || 'loop.hub@gmail.com'
</script>

<template>
  <section class="reach" aria-labelledby="contact-title">
    <img :src="cover" alt="" />
    <div class="details">
      <h1 id="contact-title">Contact Loop</h1>
      <div>
        <h2>Talk to the team</h2>
        <a :href="'mailto:' + email">{{ email }} ↗</a>
        <a href="tel:+959980821444">09980821444 ↗</a>
      </div>
      <div>
        <h2>Ask a shop</h2>
        <p>For sizing, stock or delivery, open the shop’s page and use its listed contact details.</p>
        <RouterLink class="button" :to="{ name: 'shop' }">Browse shops <span aria-hidden="true">→</span></RouterLink>
      </div>
    </div>
  </section>
</template>

<style scoped>
.reach { width: min(810px, 92%); margin: clamp(24px, 6vw, 72px) auto; display:grid; grid-template-columns: 32% 1fr; background:white; border-radius:20px; overflow:hidden; box-shadow:0 8px 36px #0000000c }
.reach img { width:100%; height:100%; object-fit:cover; object-position:center 22%; filter:grayscale(1) }
.details { padding:clamp(24px, 4vw, 52px); align-self:center; overflow-wrap:anywhere }
h1 { font-size:clamp(28px, 4vw, 42px); letter-spacing:-.04em }
.details div { border-top:1px solid #ddd; margin-top:24px; padding-top:20px }
h2 { font-size:18px; margin-bottom:8px }
p { color:#555; line-height:1.6; margin-bottom:22px }
a { color:inherit }
.details a:not(.button) { display:flex; align-items:center; min-height:44px; width:fit-content; text-underline-offset:4px; text-decoration-color:#aaa }
.details a:hover { text-decoration-color:currentColor }
.button { background:#101010; color:white; gap:18px; text-decoration:none; padding-inline:22px }
@media(max-width:600px) {
  .reach { grid-template-columns:100% }
  .reach img { height:150px; object-position:center 16% }
  .button { width:100% }
}
</style>
