<script setup lang="ts">
import { reactive } from 'vue'
import { useRouter } from 'vue-router'
import AccountPanel from '../components/AccountPanel.vue'
import FormField from '../components/FormField.vue'
import PhotoPicker from '../components/PhotoPicker.vue'
import type { ShopRegistration } from '../services/contracts'
import { useDemoSession } from '../services/demoSession'
import { services } from '../services'
import { useSubmission } from '../features/forms/useSubmission'
import { apiEnabled } from '../services/apiConfig'
import { canManageShop } from '../services/contentApi'

const { session } = useDemoSession()
const router = useRouter()
const { busy, error, run } = useSubmission()
const form = reactive<ShopRegistration>({
  pageName: '',
  pageImage: null,
  viberContact: '',
  socialUrl: '',
  hotlineNumber: '',
  email: '',
  address: '',
})
function submit() {
  return run(async () => {
    const store = await services.registerShop(form)
    await router.replace({ name: 'shop', query: { shop: store.shop.id } })
  })
}

function revealInvalidContact(event: Event) {
  const details = (event.target as HTMLElement).closest('details')
  if (details) details.open = true
}
</script>

<template>
  <AccountPanel class="shop-registration-panel" title="Register a shop page" variant="wide">
    <div v-if="session.member?.ownedShopId" class="profile-form">
      <p>This account already owns a shop page.</p>
      <RouterLink class="button align-end" :to="{ name: 'shop', query: { shop: session.member.ownedShopId } }">
        Open my storefront
      </RouterLink>
    </div>
    <form v-else class="profile-form shop-registration-form" @submit.prevent="submit" @invalid.capture="revealInvalidContact">
      <p v-if="session.member" class="form-note">Page owner: {{ session.member.displayName }}</p>
      <FormField v-model="form.pageName" label="Shop page name" name="pageName" autocomplete="organization"
        maxlength="120" pattern=".*\S.*" required />
      <section v-if="!apiEnabled" class="shop-registration-photo" aria-labelledby="shop-image-label">
        <h2 id="shop-image-label">Page image <span class="form-note">(optional)</span></h2>
        <PhotoPicker v-model="form.pageImage" variant="outfit" label="Upload page image" placeholder="No image" />
        <p class="form-note">JPG, PNG or WebP up to 8 MB.</p>
      </section>
      <p v-else class="form-note">Page picture upload will be available when the shop image endpoint is ready.</p>
      <details class="shop-registration-contacts">
        <summary>Contact details <span class="form-note">(optional)</span></summary>
        <div class="profile-fields">
          <FormField v-model="form.email" label="Shop email" name="email" type="email"
            autocomplete="email" maxlength="100" />
          <FormField v-model="form.hotlineNumber" label="Hotline number" name="hotlineNumber"
            type="tel" autocomplete="tel" maxlength="30" />
          <FormField v-model="form.viberContact" label="Viber contact" name="viberContact" maxlength="30" />
          <FormField v-model="form.socialUrl" label="Social link" name="socialUrl" type="url" />
          <FormField class="shop-registration-address" v-model="form.address" label="Shop address" name="address"
            autocomplete="street-address" multiline rows="2" />
        </div>
      </details>
      <p v-if="!apiEnabled" class="form-note">Demo shop pages are available until you reload the tab.</p>
      <p v-else-if="!canManageShop(session.member)" class="form-note">The current server requires shop-owner access to create a page.</p>
      <p v-if="error" class="form-error" role="alert">{{ error }}</p>
      <button class="button align-end" type="submit" :disabled="busy || (apiEnabled && !canManageShop(session.member))">
        {{ busy ? 'Creating shop page…' : 'Create shop page' }}
      </button>
    </form>
  </AccountPanel>
</template>

<style scoped>
.shop-registration-panel { width: min(var(--account-width), 36rem); }
.shop-registration-photo {
  display: grid;
  gap: .5rem;
  padding: .75rem;
  background: var(--color-canvas);
  border-radius: .75rem;
}
.shop-registration-photo :deep(.photo-picker) {
  grid-template-columns: auto minmax(0, 1fr);
  align-items: center;
  gap: .65rem;
}
.shop-registration-photo :deep(.photo-picker-actions) { min-width: 0; }
.shop-registration-photo :deep(.button) { padding-inline: .7rem; }
.shop-registration-photo :deep(.photo-preview) {
  width: 4rem;
  aspect-ratio: 1;
  border: 1px dashed var(--color-outline);
  border-radius: .55rem;
}
.shop-registration-contacts { border: 1px solid var(--color-outline); border-radius: .75rem; }
.shop-registration-contacts summary { min-height: 2.75rem; padding: .65rem .8rem; cursor: pointer; }
.shop-registration-contacts .profile-fields { padding: 0 .75rem .75rem; }
.shop-registration-address { grid-column: 1 / -1; }

@media (max-width: 42rem) {
  .shop-registration-form .profile-fields { grid-template-columns: minmax(0, 1fr); }
  .shop-registration-form > .button { width: 100%; }
}
</style>
