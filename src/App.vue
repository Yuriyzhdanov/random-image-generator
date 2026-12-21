<script setup lang="ts">
import { computed, ref } from 'vue'
import { RouterLink, RouterView, useRoute } from 'vue-router'
import { usePhotosStore } from './stores/photos'
import type { Photo } from './types'
import PhotoModal from './components/PhotoModal.vue'
import CollectionPicker from './components/CollectionPicker.vue'

const route = useRoute()
const store = usePhotosStore()
const selectedPhoto = ref<Photo | null>(null)
const collectPhoto = ref<Photo | null>(null)
const title = computed(() => ({ discover: 'Discover', random: 'Random', favorites: 'Favorites', collections: 'Collections' }[String(route.name)] || 'Discover'))
const navItems = [
  { label: 'Discover', to: '/', icon: '⌕' },
  { label: 'Random', to: '/random', icon: '↗' },
  { label: 'Favorites', to: '/favorites', icon: '♡', count: true },
  { label: 'Collections', to: '/collections', icon: '▤' },
]
</script>

<template>
  <div class="app-shell">
    <header class="topbar">
      <RouterLink to="/" class="brand"><span class="brand-mark">f.</span><span>frame<span class="brand-period">.</span></span></RouterLink>
      <nav class="nav-list" aria-label="Main navigation">
        <RouterLink v-for="item in navItems" :key="item.to" :to="item.to" class="nav-link">
          <span class="nav-icon">{{ item.icon }}</span><span>{{ item.label }}</span>
          <span v-if="item.count && store.favorites.length" class="nav-count">{{ store.favorites.length }}</span>
        </RouterLink>
      </nav>
      <div class="topbar-title">{{ title }}</div>
    </header>
    <main class="main-area"><RouterView v-slot="{ Component }"><Transition name="fade" mode="out-in"><component :is="Component" @open-photo="selectedPhoto = $event" @collect-photo="collectPhoto = $event" /></Transition></RouterView></main>
    <PhotoModal v-if="selectedPhoto" :photo="selectedPhoto" @close="selectedPhoto = null" @collect="collectPhoto = selectedPhoto; selectedPhoto = null" />
    <CollectionPicker v-if="collectPhoto" :photo="collectPhoto" @close="collectPhoto = null" />
  </div>
</template>
