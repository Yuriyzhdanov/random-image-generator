<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { RouterLink, RouterView, useRoute, useRouter } from 'vue-router'
import { usePhotosStore } from './stores/photos'
import type { Photo } from './types'
import PhotoModal from './components/PhotoModal.vue'
import CollectionPicker from './components/CollectionPicker.vue'

const route = useRoute()
const router = useRouter()
const store = usePhotosStore()
const searchTerm = ref('')
const selectedPhoto = ref<Photo | null>(null)
const collectPhoto = ref<Photo | null>(null)
const menuOpen = ref(false)
const sectionTitle = computed(() => ({ discover: 'Discover', search: 'Search', random: 'Random', favorites: 'Favorites', collections: 'Collections', about: 'About', easternEurope: 'Eastern Europe' }[String(route.name)] || 'Discover'))
const providerUrl = computed(() => store.provider === 'pixabay' ? 'https://www.pixabay.com/' : 'https://unsplash.com/?utm_source=frame_studio&utm_medium=referral')
const providerName = computed(() => store.provider === 'pixabay' ? 'Pixabay' : 'Unsplash')
const navItems = [
  { label: 'Discover', to: '/', icon: '✳' },
  { label: 'Search', to: '/search', icon: '⌕' },
  { label: 'Random', to: '/random', icon: '↗' },
  { label: 'Favorites', to: '/favorites', icon: '♡', count: true },
  { label: 'Collections', to: '/collections', icon: '▤' },
  { label: 'Eastern Europe', to: '/eastern-europe', icon: '⌖' },
  { label: 'About', to: '/about', icon: '◌' },
]

function search() {
  const value = searchTerm.value.trim()
  if (!value) return
  router.push({ path: '/search', query: { q: value } })
  menuOpen.value = false
}

onMounted(() => {
  if (route.name === 'search' && typeof route.query.q === 'string') searchTerm.value = route.query.q
})
watch(() => route.query.q, value => { if (typeof value === 'string') searchTerm.value = value })
watch(() => store.provider, () => {
  if (route.name === 'discover') void store.loadDiscover()
  else if (route.name === 'search' && typeof route.query.q === 'string') void store.search(route.query.q)
  else if (route.name === 'random') void store.generate(6, store.query)
})
</script>

<template>
  <div class="app-shell">
    <aside class="sidebar" :class="{ 'sidebar-open': menuOpen }">
      <RouterLink to="/" class="brand" @click="menuOpen = false">
        <span class="brand-mark">f.</span><span>frame<span class="brand-period">.</span></span>
      </RouterLink>
      <div class="sidebar-caption">YOUR VISUAL SPACE</div>
      <nav class="nav-list" aria-label="Main navigation">
        <RouterLink v-for="item in navItems" :key="item.to" :to="item.to" class="nav-link" @click="menuOpen = false">
          <span class="nav-icon">{{ item.icon }}</span><span>{{ item.label }}</span>
          <span v-if="item.count && store.favorites.length" class="nav-count">{{ store.favorites.length }}</span>
        </RouterLink>
      </nav>
      <div class="sidebar-bottom">
        <div class="sidebar-note"><span class="note-sparkle">✳</span><p>A small space for<br />big inspiration.</p></div>
        <span class="sidebar-version">FRAME STUDIO · 2026</span>
      </div>
    </aside>

    <main class="main-area">
      <header class="topbar">
        <button class="mobile-menu icon-button" aria-label="Toggle navigation" @click="menuOpen = !menuOpen">☰</button>
        <div class="breadcrumb"><span>Workspace</span><span class="crumb-slash">/</span><strong>{{ sectionTitle }}</strong></div>
        <form class="top-search" @submit.prevent="search">
          <span class="search-glyph">⌕</span>
          <input v-model="searchTerm" aria-label="Search photos" placeholder="Search photos, moods, places..." />
          <kbd>↵</kbd>
        </form>
        <div class="provider-control"><label class="sr-only" for="photo-provider">Photo source</label><select id="photo-provider" v-model="store.provider" aria-label="Photo provider"><option value="unsplash">Unsplash</option><option value="pixabay">Pixabay</option></select><a :href="providerUrl" target="_blank" rel="noreferrer">Photos by {{ providerName }} ↗</a></div>
        <RouterLink to="/favorites" class="top-favorite" aria-label="Favorites">♡<span v-if="store.favorites.length">{{ store.favorites.length }}</span></RouterLink>
      </header>
      <div class="view-wrap"><RouterView v-slot="{ Component }"><Transition name="fade" mode="out-in"><component :is="Component" @open-photo="selectedPhoto = $event" @collect-photo="collectPhoto = $event" /></Transition></RouterView></div>
    </main>

    <PhotoModal v-if="selectedPhoto" :photo="selectedPhoto" @close="selectedPhoto = null" @collect="collectPhoto = selectedPhoto; selectedPhoto = null" />
    <CollectionPicker v-if="collectPhoto" :photo="collectPhoto" @close="collectPhoto = null" />
    <div v-if="menuOpen" class="mobile-scrim" @click="menuOpen = false"></div>
  </div>
</template>
