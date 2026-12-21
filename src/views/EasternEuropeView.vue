<script setup lang="ts">
import { onMounted, onUnmounted, ref, watch } from 'vue'
import { useEasternEuropeStore } from '../stores/easternEurope'
import { usePhotosStore } from '../stores/photos'
import ArchivePhotoCard from '../components/ArchivePhotoCard.vue'
import type { Photo } from '../types'

const store = useEasternEuropeStore()
const photosStore = usePhotosStore()
const sentinel = ref<HTMLElement | null>(null)
const emit = defineEmits<{ openPhoto: [photo: Photo]; collectPhoto: [photo: Photo] }>()
const countries = [['UA','Ukraine'],['PL','Poland'],['CZ','Czechia'],['SK','Slovakia'],['LT','Lithuania'],['LV','Latvia'],['EE','Estonia'],['GE','Georgia'],['AM','Armenia'],['KZ','Kazakhstan'],['MD','Moldova']]
let observer: IntersectionObserver | undefined
watch(() => [store.country, store.era, store.category, store.color, store.orientation, store.query, store.sources.join(',')], () => void store.update())
onMounted(() => {
  if (!store.photos.length) void store.load(true)
  if ('IntersectionObserver' in window && sentinel.value) {
    observer = new IntersectionObserver(entries => { if (entries[0]?.isIntersecting && !store.loading) void store.load() }, { rootMargin: '700px' })
    observer.observe(sentinel.value)
  }
})
onUnmounted(() => observer?.disconnect())
</script>
<template>
  <section class="page-content inner-page eastern-page">
    <div class="page-intro"><div class="eyebrow"><span class="eyebrow-line"></span> REGIONAL IMAGE ARCHIVE</div><h1>Eastern Europe<br /><em>Photography.</em></h1><p>Photographs and visual records from cultural institutions and open collections across the region.</p></div>
    <div class="archive-filters">
      <label><span>COUNTRY</span><select v-model="store.country"><option v-for="[code, name] in countries" :key="code" :value="code">{{ name }}</option></select></label>
      <label><span>PERIOD</span><select v-model="store.era"><option value="">Any era</option><option value="pre-1900">Before 1900</option><option value="1900-1945">1900–1945</option><option value="1946-1989">1946–1989</option><option value="1990-present">1990–present</option><option value="undated">Undated</option></select></label>
      <label><span>CATEGORY</span><select v-model="store.category"><option value="">Any category</option><option>Architecture</option><option>Portrait</option><option>Landscape</option><option>Document</option><option>Art</option></select></label>
      <label><span>COLOR</span><select v-model="store.color"><option value="">Any color</option><option>monochrome</option><option>warm</option><option>cool</option><option>green</option></select></label>
      <label><span>ORIENTATION</span><select v-model="store.orientation"><option value="">Any</option><option value="landscape">Landscape</option><option value="portrait">Portrait</option><option value="square">Square</option></select></label>
    </div>
    <div class="archive-sources"><span>Sources</span><label v-for="source in ['europeana','wikimedia','openverse']" :key="source"><input v-model="store.sources" type="checkbox" :value="source" /> {{ source === 'wikimedia' ? 'Wikimedia Commons' : source[0].toUpperCase() + source.slice(1) }}</label></div>
    <div v-if="store.sourceStatus.length" class="source-status"><span v-for="status in store.sourceStatus" :key="status.source" :class="{ 'status-muted': status.status !== 'ok' }">{{ status.source }}: {{ status.message || `${status.count || 0} records` }}</span></div>
    <div v-if="store.error" class="state-card error-card"><span class="state-symbol">!</span><h3>We couldn't load the archive</h3><p>{{ store.error }}</p><button class="button button-dark" @click="store.load(true)">Try again ↗</button></div>
    <div v-else-if="!store.photos.length && store.loading" class="loading-grid"><div v-for="n in 9" :key="n" class="skeleton"></div></div>
    <div v-else-if="!store.photos.length" class="state-card"><span class="state-symbol">✳</span><h3>No records match these filters</h3><p>Try another country or period, or enable another source.</p></div>
    <div v-else class="masonry-grid"><ArchivePhotoCard v-for="photo in store.photos" :key="photo.id" :photo="photo" @open="emit('openPhoto',$event)" @collect="emit('collectPhoto',$event)" @favorite="photosStore.toggleFavorite" /></div>
    <div ref="sentinel" class="archive-sentinel"><span v-if="store.loading">Finding more records…</span><button v-else-if="store.page < store.totalPages" class="button button-outline" @click="store.load()">Load more ↓</button></div>
    <p class="archive-note">Records link to their source pages. Usage rights can vary by item; verify the linked license before reuse. <a href="https://searcharchives.net.ua/" target="_blank" rel="noreferrer">Browse the Ukrainian state archives portal ↗</a></p>
  </section>
</template>
