<script setup lang="ts">
import { onMounted, onUnmounted } from 'vue'
import { photosApi } from '../services/photos'
import type { Photo } from '../types'

const props = defineProps<{ photo: Photo }>()
const emit = defineEmits<{ close: []; collect: [] }>()
const sourceName = ({ unsplash: 'Unsplash', pixabay: 'Pixabay', wikimedia: 'Wikimedia Commons', openverse: 'Openverse', europeana: 'Europeana' }[props.photo.source || 'unsplash'])
const sourceUrl = props.photo.links.html
const photographerUrl = props.photo.user.links.html

function escape(event: KeyboardEvent) { if (event.key === 'Escape') emit('close') }
function download() {
  if (props.photo.source === 'unsplash' && props.photo.links.download_location) {
    void photosApi.trackDownload(props.photo.links.download_location).catch(() => undefined)
  }
  window.open(props.photo.urls.full, '_blank', 'noopener,noreferrer')
}
onMounted(() => window.addEventListener('keydown', escape))
onUnmounted(() => window.removeEventListener('keydown', escape))
</script>

<template>
  <div class="modal-backdrop" role="presentation" @click.self="emit('close')">
    <section class="photo-modal" role="dialog" aria-modal="true" :aria-label="photo.alt_description || 'Photo details'">
      <button class="modal-close icon-button" aria-label="Close photo details" @click="emit('close')">×</button>
      <div class="modal-image" :style="{ backgroundColor: photo.color || '#e8e5de' }"><img :src="photo.urls.regular" :alt="photo.alt_description || photo.description || `Photo by ${photo.user.name}`" /></div>
      <aside class="modal-info">
        <div class="eyebrow">PHOTO DETAILS <span>✳</span></div>
        <h2>{{ photo.description || photo.alt_description || 'A moment worth keeping' }}</h2>
        <p class="modal-description">{{ photo.alt_description || 'A photograph discovered in the Frame inspiration library.' }}</p>
        <div class="author-card"><span class="author-avatar">{{ photo.user.name.slice(0, 1).toUpperCase() }}</span><div><span class="tiny-label">PHOTOGRAPHER</span><a :href="photographerUrl" target="_blank" rel="noreferrer">{{ photo.user.name }} <span>↗</span></a></div></div>
        <div class="photo-details-row"><div><span class="tiny-label">DIMENSIONS</span><strong>{{ photo.width }} × {{ photo.height }}</strong></div><div><span class="tiny-label">FORMAT</span><strong>{{ photo.width > photo.height ? 'Landscape' : photo.width < photo.height ? 'Portrait' : 'Square' }}</strong></div></div>
        <div class="modal-license"><span class="tiny-label">LICENSE</span><a v-if="photo.license?.url" :href="photo.license.url" target="_blank" rel="noreferrer">{{ photo.license.label }} ↗</a><strong v-else>{{ photo.license?.label || (photo.source === 'unsplash' || photo.source === 'pixabay' ? 'See source terms' : 'Usage terms unknown') }}</strong><p v-if="photo.rightsWarning">{{ photo.rightsWarning }}</p></div>
        <div class="modal-actions"><button class="button button-dark" @click="download">Open original <span>↗</span></button><button class="button button-outline" @click="emit('collect')">＋ Collection</button></div>
        <p class="attribution">Photo by <a :href="photographerUrl" target="_blank" rel="noreferrer">{{ photo.user.name }}</a> on <a :href="sourceUrl" target="_blank" rel="noreferrer">{{ sourceName }}</a></p>
      </aside>
    </section>
  </div>
</template>
