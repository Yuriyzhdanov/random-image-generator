<script setup lang="ts">
import { computed } from 'vue'
import { usePhotosStore } from '../stores/photos'
import type { Photo } from '../types'
const props = defineProps<{ photo: Photo }>()
const emit = defineEmits<{ open: [photo: Photo]; collect: [photo: Photo]; favorite: [photo: Photo] }>()
const store = usePhotosStore()
const isSaved = computed(() => store.isFavorite(props.photo.id))
const alt = computed(() => props.photo.alt_description || props.photo.description || `Photo by ${props.photo.user.name}`)
const sourceName = computed(() => ({ unsplash: 'Unsplash', pixabay: 'Pixabay', wikimedia: 'Wikimedia Commons', openverse: 'Openverse', europeana: 'Europeana' }[props.photo.source || 'unsplash']))
</script>

<template>
  <article class="photo-card" tabindex="0" @click="emit('open', photo)" @keydown.enter="emit('open', photo)">
    <div class="photo-frame" :style="{ backgroundColor: photo.color || '#e9e9e6' }">
      <img :src="photo.urls.small" :alt="alt" loading="lazy" decoding="async" />
      <div class="photo-overlay">
        <div class="card-actions">
          <button class="card-action" :class="{ 'is-saved': isSaved }" :aria-label="isSaved ? 'Remove from favorites' : 'Save to favorites'" :aria-pressed="isSaved" @click.stop="emit('favorite', photo)">{{ isSaved ? '♥' : '♡' }}</button>
          <button class="card-action" aria-label="Add to collection" @click.stop="emit('collect', photo)">＋</button>
        </div>
        <div class="photo-caption"><span class="photo-author">{{ photo.user.name }}</span><span>{{ sourceName }} · {{ photo.width }} × {{ photo.height }}</span><span>{{ photo.license?.label || 'License details' }}</span></div>
      </div>
    </div>
  </article>
</template>
