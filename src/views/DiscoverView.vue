<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { usePhotosStore } from '../stores/photos'
import { photosApi } from '../services/photos'
import PhotoGrid from '../components/PhotoGrid.vue'
import type { PhotoProvider, SourceAvailability } from '../types'

const store = usePhotosStore()
const route = useRoute()
const router = useRouter()
const term = ref(typeof route.query.q === 'string' ? route.query.q : '')
const sourceInfo = ref<SourceAvailability | null>(null)
const filtersOpen = ref(false)
const emit = defineEmits<{ openPhoto: [photo: import('../types').Photo]; collectPhoto: [photo: import('../types').Photo] }>()
const providers: { id: PhotoProvider; label: string }[] = [
  { id: 'all', label: 'All sources' }, { id: 'openverse', label: 'Openverse' }, { id: 'wikimedia', label: 'Wikimedia Commons' },
  { id: 'unsplash', label: 'Unsplash' }, { id: 'pixabay', label: 'Pixabay' },
]
const hasQuery = computed(() => Boolean(term.value.trim()))
const pageLabel = computed(() => `${store.page} / ${store.totalPages}`)

async function fetchPage(page = 1) {
  if (hasQuery.value || store.orientation) await store.search(term.value || 'photography', page)
  else await store.loadDiscover(page)
}
async function submit() {
  const value = term.value.trim()
  if (!value) { store.query = ''; await router.replace('/'); await store.loadDiscover(); return }
  store.query = value
  await router.replace({ path: '/', query: { q: value } })
  await store.search(value)
}
function clearQuery() { term.value = ''; store.query = ''; void router.replace('/'); void store.loadDiscover() }
function changePage(nextPage: number) { if (nextPage < 1 || nextPage > store.totalPages || store.loading) return; void fetchPage(nextPage) }

onMounted(async () => {
  sourceInfo.value = await photosApi.sources().catch(() => null)
  if (sourceInfo.value && !sourceInfo.value[store.provider]?.enabled) {
    const fallback = (['all', 'openverse', 'wikimedia', 'unsplash', 'pixabay'] as PhotoProvider[]).find(source => sourceInfo.value?.[source]?.enabled)
    if (fallback) store.provider = fallback
  }
  const value = typeof route.query.q === 'string' ? route.query.q : ''
  term.value = value
  if (value) await store.search(value)
  else await store.loadDiscover()
})
watch(() => route.query.q, value => {
  const query = typeof value === 'string' ? value : ''
  if (query !== term.value) term.value = query
  if (query) void store.search(query)
  else if (store.activeMode !== 'discover') void store.loadDiscover()
})
watch(() => store.provider, () => { void fetchPage(1) })
watch(() => store.orientation, () => { void fetchPage(1) })
</script>

<template>
  <section class="discover-page">
    <div class="search-intro"><p class="eyebrow">A VISUAL SEARCH SPACE</p><h1>Find images<br /><em>worth keeping.</em></h1></div>
    <form class="discovery-search" @submit.prevent="submit">
      <span class="search-mark" aria-hidden="true">⌕</span>
      <input v-model="term" aria-label="Search photographs" placeholder="Search photographs, places, ideas…" />
      <button v-if="term" class="search-clear" type="button" aria-label="Clear search" @click="clearQuery">×</button>
      <select v-model="store.provider" aria-label="Photo source">
        <option v-for="provider in providers" :key="provider.id" :value="provider.id" :disabled="sourceInfo ? !sourceInfo[provider.id]?.enabled : false">{{ provider.label }}{{ sourceInfo && !sourceInfo[provider.id]?.enabled ? ' · setup needed' : '' }}</option>
      </select>
      <button class="search-submit" type="submit" aria-label="Search photos">↵</button>
    </form>
    <p v-if="sourceInfo && !sourceInfo[store.provider]?.enabled" class="source-hint">{{ sourceInfo[store.provider]?.note }}</p>
    <div class="search-toolbar">
      <p class="result-context">{{ hasQuery ? `Results for “${term}”` : `Latest from ${providers.find(item => item.id === store.provider)?.label}` }}</p>
      <details class="filter-menu" :open="filtersOpen" @toggle="filtersOpen = ($event.target as HTMLDetailsElement).open">
        <summary><span>Filters</span><span class="filter-count">{{ store.orientation ? '1' : '0' }}</span><span class="filter-chevron">⌄</span></summary>
        <div class="filter-popover"><label for="orientation-filter">Orientation</label><select id="orientation-filter" v-model="store.orientation"><option value="">Any orientation</option><option value="landscape">Landscape</option><option value="portrait">Portrait</option><option value="squarish">Square</option></select><button v-if="store.orientation" class="filter-reset" @click="store.orientation = ''">Clear filter</button></div>
      </details>
    </div>
    <p v-if="store.sourceWarnings.length" class="source-warning">Some sources did not answer: {{ store.sourceWarnings.join(' · ') }}</p>
    <PhotoGrid :photos="store.photos" :loading="store.loading" :error="store.error" empty-title="No photographs found" empty-text="Try another search or choose a different source." @open-photo="emit('openPhoto', $event)" @collect-photo="emit('collectPhoto', $event)" @favorite="store.toggleFavorite" @retry="fetchPage(1)" />
    <nav v-if="store.photos.length" class="results-pagination" aria-label="Search results pages">
      <button class="page-button" :disabled="store.page <= 1 || store.loading" @click="changePage(store.page - 1)">← Previous</button>
      <span>Page {{ pageLabel }}</span>
      <button class="page-button" :disabled="store.page >= store.totalPages || store.loading" @click="changePage(store.page + 1)">Next →</button>
    </nav>
  </section>
</template>
