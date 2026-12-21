<script setup lang="ts">
import { computed } from 'vue'
import { usePhotosStore } from '../stores/photos'
import type { Photo } from '../types'

const props = defineProps<{ photo: Photo }>()
const emit = defineEmits<{ open: [photo: Photo]; collect: [photo: Photo]; favorite: [photo: Photo] }>()
const store = usePhotosStore()
const isSaved = computed(() => store.isFavorite(props.photo.id))
const alt = computed(() => props.photo.alt_description || props.photo.description || `Photo by ${props.photo.user.name}`)
const sourceName = computed(() => props.photo.source === 'pixabay' ? 'Pixabay' : 'Unsplash')
const sourceUrl = computed(() => props.photo.source === 'pixabay' ? props.photo.links.html : 'https://unsplash.com/?utm_source=frame_studio&utm_medium=referral')
const photographerUrl = computed(() => props.photo.source === 'pixabay' ? props.photo.user.links.html : `${props.photo.user.links.html}?utm_source=frame_studio&utm_medium=referral`)
</script>

<template>
  <article class="photo-card" tabindex="0" @click="emit('open', photo)" @keydown.enter="emit('open', photo)">
    <div class="photo-frame" :style="{ backgroundColor: photo.color || '#e8e5de' }">
      <img :src="photo.urls.small" :alt="alt" loading="lazy" decoding="async" />
      <div class="photo-overlay">
        <div class="card-actions">
          <button class="card-action" :class="{ 'is-saved': isSaved }" :aria-label="isSaved ? 'Remove from favorites' : 'Save to favorites'" :aria-pressed="isSaved" @click.stop="emit('favorite', photo)">{{ isSaved ? '♥' : '♡' }}</button>
          <button class="card-action" aria-label="Add to collection" @click.stop="emit('collect', photo)">＋</button>
          <button class="card-action" aria-label="View photo" @click.stop="emit('open', photo)">↗</button>
        </div>
        <div class="photo-caption"><div class="photo-author">{{ photo.user.name }}</div><span class="caption-hint">VIEW PHOTO</span></div>
      </div>
    </div>
    <div class="photo-meta"><span>{{ photo.description || photo.alt_description || 'Untitled study' }}</span><span class="photo-ratio">{{ Math.round(photo.width / photo.height * 100) / 100 }}</span></div>
    <div class="photo-byline">Photo by <a :href="photographerUrl" target="_blank" rel="noreferrer" @click.stop>{{ photo.user.name }}</a> on <a :href="sourceUrl" target="_blank" rel="noreferrer" @click.stop>{{ sourceName }}</a></div>
  </article>
</template>
