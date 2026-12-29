<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute, RouterLink } from 'vue-router'
import PhotoPicker from '../components/PhotoPicker.vue'
import FormField from '../components/FormField.vue'
import { useCollection } from '../features/catalog/useCollection'
import { useSubmission } from '../features/forms/useSubmission'
import { studioApi } from '../services/studioApi'
import { tags } from '../services/contentApi'

const modules = [
  { id: 'explore', name: 'Explore', action: 'Publish a photo post', icon: 'M3 5h18v14H3z M3 16l6-6 5 5 3-3 4 4 M16 8h.01' },
  { id: 'trending', name: 'Trending', action: 'Feature an outfit', icon: 'M3 17l7-7 4 4 7-9 M14 5h7v7' },
]
const route = useRoute()
const preview = import.meta.env.DEV && route.name === 'admin-preview'
const active = modules.find(item => item.id === route.query.module)
const trending = computed(() => active?.id === 'trending')
const api = studioApi(trending.value)
const library = useCollection(signal => preview || !active ? Promise.resolve([]) : api.list(signal))
type Entry = Awaited<ReturnType<typeof api.list>>[number]
const editing = ref<Entry>()
const artwork = ref('')
const notice = ref('')
const pane = ref<'editor' | 'library'>('editor')
const { busy, error, run } = useSubmission()
const { items, error: tagError, reload } = useCollection(() => preview || !active ? Promise.resolve([]) : tags())
const title = ref('')
const caption = ref('')
const selected = ref<number[]>([])
const image = ref<File | null>(null)
watch(image, (file, _, clean) => {
  artwork.value = file ? URL.createObjectURL(file) : ''
  const url = artwork.value
  clean(() => { if (url) URL.revokeObjectURL(url) })
})

function openEditor(entry?: Entry) {
  editing.value = entry
  title.value = entry?.title ?? ''
  caption.value = entry?.caption ?? ''
  selected.value = [...(entry?.selected ?? [])]
  image.value = null
  notice.value = error.value = ''
  pane.value = 'editor'
  if (entry && !entry.url && !preview) void api.photo(entry.row).then(url => {
    if (editing.value?.id === entry.id) editing.value.url = url
  })
}

function publish() {
  if (preview) return
  run(async () => {
    notice.value = ''
    await api.save({ title:title.value, caption:caption.value, selected:selected.value, image:image.value }, editing.value?.row)
    const message = (editing.value ? 'Updated ' : 'Published ') + title.value
    openEditor()
    notice.value = message
    pane.value = 'library'
    await library.reload()
  })
}

function remove(entry: Entry) {
  if (preview || busy.value || !window.confirm('Delete “' + entry.title + '” from ' + active?.name + '? This cannot be undone.')) return
  run(async () => {
    notice.value = ''
    await api.remove(entry.id)
    if (editing.value?.id === entry.id) openEditor()
    pane.value = 'library'
    notice.value = 'Deleted ' + entry.title
    await library.reload()
  })
}
</script>

<template>
  <section class="studio" :class="{collection: active}">
    <RouterLink v-if="active" class="studio-back" :to="route.path">← Admin dashboard</RouterLink>
    <div class="heading">
    <div>
    <h1>{{ active?.name ?? 'Admin dashboard' }}</h1>
    <p v-if="!active" class="subtitle">{{ new Intl.DateTimeFormat('en-GB', {dateStyle:'full'}).format(new Date()) }}</p>
    </div>
    <img v-if="!active" class="loop-art" src="../assets/studio-loop.png" alt="" />

      <div v-if="active" class="switcher">
        <button :aria-pressed="pane === 'editor'" :disabled="busy" @click="pane='editor'; error=notice=''">{{ editing ? 'Edit' : '+ Create' }}</button>
        <button :aria-pressed="pane === 'library'" :disabled="busy" @click="pane='library'; error=notice=''">Library</button>
      </div>
    </div>
    <p v-if="preview" class="preview-note">{{ route.meta.previewNotice }}</p>
    <h2 v-if="!active" class="module-title">Modules</h2>
    <div v-if="!active" class="modules">
      <RouterLink v-for="item in modules" :key="item.id" :title="item.name" :aria-label="item.name" :to="{ path: route.path, query: { module: item.id } }">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path :d="item.icon" /></svg>
        <span>{{ item.name }}</span>
      </RouterLink>
    </div>
    <template v-else>
      <p v-if="notice" role="status" class="message">{{ notice }}</p>
      <section v-if="pane === 'library'" class="shelf">
        <p v-if="library.busy.value">Loading library…</p>
        <button v-else-if="library.error.value" class="button" @click="library.reload">Reload library</button>
        <p v-else-if="!library.items.value.length">{{ preview ? 'The live library is hidden in preview.' : 'Nothing published yet.' }}</p>
        <article v-for="entry in library.items.value" v-else :key="entry.id">
          <img v-if="entry.url" :src="entry.url" alt="" loading="lazy" />
          <div v-else class="monogram">{{ entry.title.slice(0,1) }}</div>
          <strong>{{ entry.title }}</strong>
          <div class="actions">
            <button :disabled="busy" @click="openEditor(entry)">Edit</button>
            <button :disabled="busy" @click="remove(entry)">Delete</button>
          </div>
        </article>
      </section>
      <form v-else class="workspace" @submit.prevent="publish">
        <fieldset class="editor" :disabled="busy">
        <div class="upload">
        <PhotoPicker v-model="image" :label="editing ? 'Replace image' : 'Choose image'" placeholder="Image" variant="outfit" />
        <small>JPG, PNG or WebP · Up to 8 MB</small>
        </div>
        <FormField v-model="title" name="title" :label="trending ? 'Outfit name' : 'Post title'" :maxlength="trending ? 150 : 180" required />
        <FormField v-model="caption" name="caption" multiline rows="3" :label="trending ? 'Caption' : 'Description (optional)'" :maxlength="255" :required="trending" />
        <div v-if="tagError"><button type="button" class="text-link" @click="reload">Retry loading hashtags</button></div>
        <div v-else-if="items.length">
          <p>{{ trending ? 'Hashtag' : 'Hashtags' }} (optional)</p>
          <div class="chips">
            <button v-for="tag in items" :key="tag.id" type="button" :aria-pressed="selected.includes(tag.id)"
              @click="selected = selected.includes(tag.id) ? selected.filter(id => id !== tag.id) : trending ? [tag.id] : [...selected, tag.id]">{{ tag.hashtagName }}</button>
          </div>
        </div>
        <p v-if="error" role="alert" class="form-error">{{ error }}</p>
      <div class="publish-row">
        <button v-if="editing" :disabled="busy" type="button" @click="openEditor()">Cancel edit</button>
        <button type="submit" class="button" :disabled="preview || busy">{{ busy ? 'Saving…' : editing ? 'Save changes' : 'Publish to ' + active.name }}</button>
      </div>
      </fieldset>
      <aside class="preview-pane">
        <figure class="proof" :class="{trend: trending}">
          <img v-if="artwork || editing?.url" :src="artwork || editing?.url" alt="Outfit preview" />
          <span v-else class="ghost">LOOP</span>
          <small>Live preview</small>
          <figcaption>
            <strong>{{ title || (trending ? 'Outfit name' : 'Post title') }}</strong>
            <p v-if="caption">{{ caption }}</p>
            <span v-for="tag in items.filter(t => selected.includes(t.id))" :key="tag.id">#{{ tag.hashtagName }} </span>
          </figcaption>
        </figure>
      </aside>
      </form>
      <p v-if="error && pane === 'library'" role="alert" class="form-error">{{ error }}</p>
    </template>
  </section>
</template>

<style scoped>
.preview-note { color:#505050; font-size:.9rem; margin-bottom:1.25rem; }
.studio {padding:clamp(1rem,4vw,4rem)}
.studio.collection {padding-block:clamp(.5rem,2vh,1.75rem)}
.studio h1 {font:650 clamp(1.45rem,3vw,2rem)/1.2 var(--font-sans);letter-spacing:-.035em}
.heading {display:flex;align-items:center;justify-content:space-between;gap:1rem;flex-wrap:wrap;margin-bottom:1.5rem}
.subtitle {color:#666;font-size:.9rem;margin-top:.45rem}
.studio-back {display:inline-flex;align-items:center;min-height:44px;margin-bottom:.5rem}
.studio-back { color:inherit; text-decoration:none; font-size:.9rem; }
.editor { background:white; color:#151515; border:1px solid #ddd; border-radius:1.25rem; box-shadow:0 8px 30px #00000009; padding:clamp(1rem,4vw,2rem); display:grid; gap:1rem; min-width:0; margin:0; overflow-wrap:anywhere; }
.studio.collection {padding-inline:var(--gutter)}
.studio:not(.collection) {padding:0 0 3rem;display:flex;flex-direction:column}
.studio:not(.collection) .heading {
  position:relative;overflow:hidden;background:#111;color:white;
  padding:clamp(2rem,7vh,5rem) var(--gutter);margin:0;
}
.studio:not(.collection) h1 {font-size:clamp(1.75rem,3.6vw,3rem);letter-spacing:-.045em}
.studio:not(.collection) .subtitle {color:#c7c7c7;font-size:.94rem;margin-top:.65rem}
.loop-art {position:absolute;right:var(--gutter);width:min(37%,28rem);height:100%;object-fit:cover;object-position:50% 49%;mix-blend-mode:screen;pointer-events:none}
.module-title {font-size:1.3rem;font-weight:600;letter-spacing:-.02em;margin:clamp(1.5rem,5vh,3rem) var(--gutter) 1.5rem}
.studio:not(.collection) .preview-note {order:1;margin:2rem var(--gutter) 0;font-size:.84rem}
.modules {display:flex;flex-wrap:wrap;gap:1.5rem clamp(1rem,3vw,2.75rem);padding-inline:var(--gutter)}
@media(max-width:38rem){
  .loop-art {position:static;width:11rem;height:5rem;object-fit:cover;margin:-.75rem auto 0}
  .studio:not(.collection) .heading {flex-direction:column;text-align:center;padding-block:1.4rem;gap:1rem}
  .studio:not(.collection) .heading > div {position:relative;z-index:1}
}
.modules a {
  display:grid;justify-items:center;gap:.85rem;width:clamp(6.5rem,11vw,8rem);
  text-decoration:none;color:inherit;font-size:clamp(1.1rem,1.5vw,1.25rem);font-weight:600;border-radius:1rem;
}
.modules svg {
  background:linear-gradient(145deg,#303030,#090909 80%); stroke:white;stroke-width:1.55;
  stroke-linecap:round;stroke-linejoin:round;fill:none;
  width:clamp(6rem,10vw,7.5rem);aspect-ratio:1;padding:clamp(1.5rem,2.6vw,2rem);border-radius:26%;
  box-shadow:inset 0 1px 1px #ffffff40,0 3px 5px #0001,0 10px 20px -8px #0004;
  transition:transform .18s,box-shadow .18s;
}
@media(hover:hover){.modules a:hover svg {transform:translateY(-4px);box-shadow:0 14px 24px -9px #0005}}
.modules a:active svg {transform:scale(.95)}
.chips { display:flex; flex-wrap:wrap; gap:.5rem; margin-top:.6rem; }
.chips button {max-width:100%;overflow-wrap:anywhere; border:1px solid #ccc; border-radius:2rem; padding:.6rem 1rem; min-height:44px; background:white; color:black; }
.chips [aria-pressed=true] { background:black; color:white; }


.switcher,.actions {display:flex;gap:.3rem;background:#dedede;border-radius:2rem;padding:.25rem}
.switcher {width:min(100%,17rem)}
.switcher button,.actions button {flex:1;min-height:44px;border-radius:2rem;font-size:.9rem}
.switcher [aria-pressed=true],.actions button:first-child {background:#111;color:white}
.workspace {
  display:grid;grid-template-columns:minmax(0,1.5fr) minmax(16rem,1fr);
  background:white;border-radius:1.35rem;box-shadow:0 6px 28px #00000009;
  border:1px solid #e5e5e5;overflow:hidden;
}
.editor {border:none;box-shadow:none;padding:clamp(1rem,2.5vw,2.25rem);grid-template-columns:minmax(0,1fr);align-content:center}
.editor :deep(.form-field > span) {margin:0;font-weight:550;font-size:.9rem}
.editor :deep(.form-field :is(input,textarea)) {border-color:#ccc;border-radius:.8rem}
.upload {background:#f6f6f6;padding:.85rem 1rem;border-radius:1rem}
.upload small {display:block;color:#626262;margin-top:.5rem;font-size:.8rem}
.preview-pane {display:grid;place-items:center;background:#efefef;padding:1.25rem;min-width:0}
.publish-row {display:flex;align-items:center;flex-wrap:wrap;gap:.75rem}
.publish-row button {min-height:44px}
.publish-row .button {flex:1;min-width:0}
.editor :deep(.photo-picker) {display:flex;align-items:center;gap:.75rem;flex-wrap:wrap}
.editor :deep(.photo-preview) {width:3.75rem;border-radius:1rem}
.editor :deep(.photo-picker-actions) {flex:1;min-width:9rem}

.proof {width:min(100%,clamp(12rem,32vh,17rem));position:relative;isolation:isolate;background:linear-gradient(145deg,#585858,#141414);border-radius:1.5rem;overflow:hidden;color:white;aspect-ratio:3/4;display:grid;place-items:center;box-shadow:var(--shadow-surface)}
.proof img {position:absolute;width:100%;height:100%;object-fit:cover;z-index:-1}
.ghost {font-size:2rem;letter-spacing:.1em;opacity:.18;font-weight:700}
.proof small,.proof figcaption {position:absolute;background:#1118;backdrop-filter:blur(5px)}
.proof small {left:1rem;top:1rem;border-radius:2rem;padding:.4rem .8rem;font-size:.75rem}
.proof figcaption {bottom:0;width:100%;padding:1rem;max-height:65%;overflow:auto;overflow-wrap:anywhere}
.proof strong {font-size:1rem}
.proof p,.proof span:not(.ghost) {font-size:.85rem}
.trend figcaption {width:90%;bottom:5%;border-radius:1rem;background:#ffffffe0;color:#111}
.shelf {display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,14rem),1fr));gap:1rem}
.shelf article,.message {padding:1rem;background:white;border-radius:1.25rem;overflow-wrap:anywhere;box-shadow:var(--shadow-surface)}
.message {margin-bottom:1rem}
.shelf article {display:grid;gap:1rem}
.shelf img,.monogram {aspect-ratio:4/3;object-fit:cover;width:100%;border-radius:.9rem;background:#eee;display:grid;place-items:center;font-size:2rem}
.actions {background:#f4f4f4;align-self:end}
@media(max-width:44rem){
.workspace {grid-template-columns:minmax(0,1fr)}
.preview-pane {padding:.85rem}
.proof {width:min(100%,12rem)}
.publish-row {flex-direction:column-reverse}
.publish-row .button {width:100%;min-width:0}
.switcher {width:100%}
.heading {gap:.75rem;margin-bottom:1rem}
.switcher {max-width:none}
.editor :deep(.photo-picker) {display:flex;flex-wrap:wrap}
}
</style>
