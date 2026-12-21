<script setup lang="ts">
import { onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { usePhotosStore } from '../stores/photos'
import PhotoGrid from '../components/PhotoGrid.vue'

const store = usePhotosStore()
const router = useRouter()
const topics = ['Slow living', 'Architecture', 'Still life', 'Nature', 'Interiors', 'Travel']
const emit = defineEmits<{ openPhoto: [photo: import('../types').Photo]; collectPhoto: [photo: import('../types').Photo] }>()
function explore(topic: string) { void router.push({ path: '/search', query: { q: topic } }) }
onMounted(() => { if (!store.photos.length || store.activeMode !== 'discover') void store.loadDiscover() })
</script>

<template>
  <section class="page-content">
    <div class="hero-block">
      <div class="hero-copy"><div class="eyebrow"><span class="eyebrow-line"></span> A SPACE TO NOTICE</div><h1>Find your next<br /><em>point of view.</em></h1><p>A considered collection of images, ideas, and quiet moments to come back to.</p><div class="hero-actions"><RouterLink to="/search" class="button button-dark">Explore the archive <span>↗</span></RouterLink><RouterLink to="/random" class="button button-text">Surprise me <span>↗</span></RouterLink></div></div>
      <div class="hero-art" aria-label="Abstract composition"><div class="hero-art-back"></div><div class="hero-art-cream"></div><div class="hero-art-circle"></div><div class="hero-art-orbit"></div><div class="hero-art-note">COLLECT<br />WHAT<br />MOVES YOU</div><span class="hero-art-index">FIG. 01</span><span class="hero-art-spark">✳</span></div>
      <span class="hero-number">01 — 06</span>
    </div>
    <div class="topic-rail"><span class="topic-label">A PLACE TO START</span><button v-for="topic in topics" :key="topic" class="topic-chip" @click="explore(topic)">{{ topic }} <span>↗</span></button></div>
    <div class="section-heading"><div><div class="eyebrow">THE LATEST</div><h2>Discover <span class="heading-dot">.</span></h2></div><RouterLink to="/search" class="text-link">See the full archive <span>↗</span></RouterLink></div>
    <PhotoGrid :photos="store.photos" :loading="store.loading" :error="store.error" :has-more="store.page < store.totalPages" empty-title="The gallery is taking a moment" empty-text="Try again in a little while." @open-photo="emit('openPhoto', $event)" @collect-photo="emit('collectPhoto', $event)" @favorite="store.toggleFavorite" @load-more="store.loadDiscover(store.page + 1)" @retry="store.loadDiscover()" />
    <footer class="page-footer"><span>FRAME STUDIO © 2026</span><span>GATHERED WITH INTENTION · PHOTOS PROVIDED BY <a :href="store.provider === 'pixabay' ? 'https://www.pixabay.com/' : 'https://unsplash.com/?utm_source=frame_studio&utm_medium=referral'" target="_blank" rel="noreferrer">{{ store.provider === 'pixabay' ? 'PIXABAY' : 'UNSPLASH' }} ↗</a></span></footer>
  </section>
</template>
