<script setup lang="ts">
import { computed, ref, shallowRef, watch } from 'vue'
import FormField from '../../components/FormField.vue'
import PhotoPicker from '../../components/PhotoPicker.vue'
import { useSubmission } from '../forms/useSubmission'
import { services } from '../../services'
import { useDemoSession } from '../../services/demoSession'
import type { Storefront, StorePiece } from '../../services/contracts'
import { apiEnabled } from '../../services/apiConfig'

const props = defineProps<{ shopId: string; outfitId: string }>()
const { session } = useDemoSession()
const store = shallowRef<Storefront | null>(null)
const loading = ref(true)
const loadError = ref('')
const newOnly = ref(false)
const pieceDialog = ref<HTMLDialogElement>()
const editDialog = ref<HTMLDialogElement>()
const productDialog = ref<HTMLDialogElement>()
const productName = ref('')
const productPrice = ref('')
const productPhoto = shallowRef<File | null>(null)
const { busy: posting, error: postError, run: post } = useSubmission()
const piecesHeading = ref<HTMLElement>()
const selected = shallowRef<StorePiece>()
const description = ref('')
const address = ref('')
const email = ref('')
const phone = ref('')
const notice = ref('')
const { busy, error, run } = useSubmission()
const pieces = computed(() => store.value?.pieces.filter(piece => !newOnly.value || piece.isNew) ?? [])
const canEdit = computed(() => store.value?.canEdit === true && session.member?.ownedShopId === props.shopId)
const amount = new Intl.NumberFormat('en')
let request = 0

async function load() {
  const current = ++request
  loading.value = true
  loadError.value = ''
  try {
    const response = await services.getStorefront(props.shopId)
    if (current === request) store.value = response
  } catch {
    if (current === request) loadError.value = 'This shop could not load. Please try again.'
  } finally {
    if (current === request) loading.value = false
  }
}

watch(() => session.member?.ownedShopId, load, { immediate: true })

function showPiece(piece: StorePiece) {
  selected.value = piece
  pieceDialog.value?.showModal()
}

function showEdit() {
  if (!canEdit.value || !store.value) return
  const details = store.value.details
  description.value = details.description
  address.value = details.address ?? ''
  email.value = details.email ?? ''
  phone.value = details.phone ?? ''
  error.value = ''
  notice.value = ''
  editDialog.value?.showModal()
}

function save() {
  return run(async () => {
    const text = description.value.trim()
    if (!apiEnabled && !text) throw new Error('Enter a shop description.')
    store.value = await services.updateStorefront(props.shopId, {
      description: text,
      address: address.value.trim(),
      email: email.value.trim(),
      phone: phone.value.trim(),
    })
    editDialog.value?.close()
    notice.value = apiEnabled ? 'Shop details updated.' : 'Demo shop details updated in this session.'
  })
}

function showAll() {
  newOnly.value = false
  piecesHeading.value?.focus()
  piecesHeading.value?.scrollIntoView({ block: 'start' })
}

function showProductForm() {
  if (!canEdit.value) return
  productName.value = ''
  productPrice.value = ''
  productPhoto.value = null
  postError.value = ''
  productDialog.value?.showModal()
}

function addProduct() {
  return post(async () => {
    const photo = productPhoto.value
    if (!photo) throw new Error('Upload a product photo.')
    store.value = await services.addStorePiece(props.shopId, {
      name: productName.value,
      photo,
      priceMmk: productPrice.value === '' ? undefined : Number(productPrice.value),
    })
    newOnly.value = false
    productDialog.value?.close()
    productPhoto.value = null
    notice.value = 'Product added to your demo storefront.'
  })
}
</script>

<template>
  <section class="storefront page-width">
    <RouterLink class="button button-outline store-navigation storefront-back" :to="{ name: 'shop', query: outfitId ? { outfit: outfitId } : {} }">
      <span aria-hidden="true">←</span>
      {{ outfitId ? 'Back to matching shops' : 'View all shops' }}
    </RouterLink>
    <p v-if="loading" role="status">Loading shop…</p>
    <p v-else-if="loadError" role="alert">{{ loadError }} <button class="text-link" type="button" @click="load">Try again</button></p>
    <h1 v-else-if="!store">Shop not found</h1>
    <template v-else>
      <article class="store-overview">
        <img v-if="store.logo" :src="store.logo" alt="" width="242" height="242" />
        <span v-else class="store-initials" aria-hidden="true">{{ store.shop.name.split(' ').slice(0, 2).map(word => word[0]).join('') }}</span>
        <div class="store-info">
          <h1>{{ store.shop.name }}</h1>
          <p v-if="store.handle || store.category" class="store-meta">{{ [store.handle, store.category].filter(Boolean).join(' · ') }}</p>
          <p v-if="store.details.description">{{ store.details.description }}</p>
          <dl v-if="store.details.address || store.details.email || store.details.phone || store.details.viberContact || store.details.socialUrl" class="store-contacts">
            <div v-if="store.details.address">
              <dt>Visit the studio</dt>
              <dd>{{ store.details.address }}</dd>
            </div>
            <div v-if="store.details.email || store.details.phone || store.details.viberContact || store.details.socialUrl">
              <dt>Get in touch</dt>
              <dd v-if="store.details.email">{{ store.details.email }}</dd>
              <dd v-if="store.details.phone">{{ store.details.phone }}</dd>
              <dd v-if="store.details.viberContact">Viber {{ store.details.viberContact }}</dd>
              <dd v-if="store.details.socialUrl"><a class="text-link" :href="store.details.socialUrl">Social page</a></dd>
            </div>
          </dl>
          <p v-if="store.stats" class="store-meta">
            {{ amount.format(store.stats.posts) }} posts · {{ amount.format(store.stats.followers) }} followers · {{ amount.format(store.stats.following) }} following
          </p>
        </div>
        <button v-if="canEdit" type="button" class="button store-edit" @click="showEdit">Edit page</button>
      </article>
      <p v-if="notice" class="storefront-notice" role="status">{{ notice }}</p>

      <section aria-labelledby="pieces-title" class="store-pieces">
        <div class="store-pieces-header">
          <div>
            <h2 id="pieces-title" ref="piecesHeading" tabindex="-1">Latest from the page</h2>
            <p class="store-meta">Shop the looks you love.</p>
          </div>
          <div v-if="store.pieces.length" class="store-piece-filters" role="group" aria-label="Filter pieces">
            <button type="button" class="button button-outline compact-button" :aria-pressed="!newOnly" @click="newOnly = false">All pieces</button>
            <button type="button" class="button button-outline compact-button" :aria-pressed="newOnly" @click="newOnly = true">New in</button>
          </div>
          <button v-if="canEdit && !apiEnabled" class="button compact-button store-add-product" type="button" @click="showProductForm">Add product</button>
        </div>
        <p v-if="!pieces.length" role="status">{{ newOnly ? 'No new pieces are listed.' : 'No pieces are listed yet.' }}</p>
        <div v-else class="matched-shop-grid">
          <article v-for="piece in pieces" :key="piece.id" class="matched-shop-card">
            <img :src="piece.image" alt="" width="436" height="428" loading="lazy" />
            <div>
              <h3>{{ piece.name }}</h3>
              <p v-if="piece.material || piece.color">{{ [piece.material, piece.color].filter(Boolean).join(' · ') }}</p>
              <div class="store-piece-action">
                <strong v-if="piece.priceMmk !== undefined">{{ amount.format(piece.priceMmk) }} MMK</strong>
                <RouterLink v-if="piece.outfitId" class="button compact-button" :to="{ path: '/explore', query: { look: piece.outfitId } }">View outfit</RouterLink>
                <button v-else type="button" class="button compact-button" @click="showPiece(piece)">Shop this look</button>
              </div>
            </div>
          </article>
        </div>
        <button v-if="store.pieces.length" class="button button-outline store-navigation store-all-pieces" type="button" @click="showAll">
          Explore all pieces <span aria-hidden="true">→</span>
        </button>
      </section>

      <dialog ref="pieceDialog" class="store-dialog" aria-labelledby="piece-dialog-title">
        <article v-if="selected">
          <h2 id="piece-dialog-title">{{ selected.name }}</h2>
          <p v-if="selected.priceMmk !== undefined">{{ amount.format(selected.priceMmk) }} MMK</p>
          <p class="form-note">Demo listing. Contact the shop to ask about availability.</p>
          <div class="store-dialog-actions">
            <button type="button" class="button button-outline compact-button" @click="pieceDialog?.close()">Close</button>
            <RouterLink class="button compact-button" to="/contact" @click="pieceDialog?.close()">Contact</RouterLink>
          </div>
        </article>
      </dialog>
      <dialog ref="editDialog" class="store-dialog" aria-labelledby="edit-dialog-title" @cancel.prevent="!busy && editDialog?.close()">
        <form @submit.prevent="save">
          <h2 id="edit-dialog-title">Edit shop page</h2>
          <p v-if="!apiEnabled" class="form-note">Edits are temporary in this demo.</p>
          <FormField v-if="!apiEnabled" v-model="description" label="Description" multiline rows="3" maxlength="500" required />
          <FormField v-model="address" label="Address" maxlength="250" />
          <FormField v-model="email" label="Email" type="email" :maxlength="apiEnabled ? 100 : 254" />
          <FormField v-model="phone" label="Phone" type="tel" :maxlength="apiEnabled ? 30 : 40" />
          <p v-if="error" class="form-error" role="alert">{{ error }}</p>
          <div class="store-dialog-actions">
            <button type="button" class="button button-outline compact-button" :disabled="busy" @click="editDialog?.close()">Cancel</button>
            <button class="button compact-button" :disabled="busy">Save</button>
          </div>
        </form>
      </dialog>
      <dialog v-if="canEdit" ref="productDialog" class="store-dialog store-product-dialog"
        aria-labelledby="product-dialog-title" @cancel.prevent="!posting && productDialog?.close()">
        <form @submit.prevent="addProduct">
          <h2 id="product-dialog-title">Add a product</h2>
          <FormField v-model="productName" label="Product name" maxlength="120" required />
          <FormField v-model="productPrice" label="Price in MMK (optional)" inputmode="numeric" pattern="[0-9]+" />
          <PhotoPicker v-model="productPhoto" variant="outfit" label="Upload product photo" placeholder="Product photo" />
          <p class="form-note">Products are saved for this demo session.</p>
          <p v-if="postError" class="form-error" role="alert">{{ postError }}</p>
          <div class="store-dialog-actions">
            <button type="button" class="button button-outline compact-button" :disabled="posting" @click="productDialog?.close()">Cancel</button>
            <button class="button compact-button" :disabled="posting">{{ posting ? 'Adding…' : 'Add product' }}</button>
          </div>
        </form>
      </dialog>
    </template>
  </section>
</template>
