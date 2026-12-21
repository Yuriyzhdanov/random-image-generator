<script setup lang="ts">
import type { Photo } from '../types'
import PhotoCard from './PhotoCard.vue'

defineProps<{ photos: Photo[]; loading?: boolean; error?: string; hasMore?: boolean; emptyTitle?: string; emptyText?: string }>()
const emit = defineEmits<{ openPhoto: [photo: Photo]; collectPhoto: [photo: Photo]; favorite: [photo: Photo]; loadMore: [] ; retry: [] }>()
</script>

<template>
  <div v-if="error" class="state-card error-card"><span class="state-symbol">!</span><h3>We couldn't load the photos</h3><p>{{ error }}</p><button class="button button-dark" @click="emit('retry')">Try again <span>↗</span></button></div>
  <div v-else-if="!photos.length && loading" class="loading-grid" aria-label="Loading photos"><div v-for="n in 9" :key="n" class="skeleton" :style="{ '--delay': `${n * 70}ms` }"></div></div>
  <div v-else-if="!photos.length" class="state-card"><span class="state-symbol">✳</span><h3>{{ emptyTitle || 'Nothing here yet' }}</h3><p>{{ emptyText || 'Try a different search or come back in a little while.' }}</p></div>
  <template v-else>
    <div class="masonry-grid">
      <PhotoCard v-for="photo in photos" :key="photo.id" :photo="photo" @open="emit('openPhoto', $event)" @collect="emit('collectPhoto', $event)" @favorite="emit('favorite', $event)" />
    </div>
    <div v-if="loading" class="load-progress"><span></span>Finding more inspiration...</div>
    <div v-else-if="hasMore" class="load-more-wrap"><button class="button button-outline" @click="emit('loadMore')">Load more <span>↓</span></button></div>
  </template>
</template>
