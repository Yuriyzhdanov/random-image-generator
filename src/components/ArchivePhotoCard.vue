<script setup lang="ts">
import { computed } from 'vue'
import { usePhotosStore } from '../stores/photos'
import type { Photo } from '../types'
const props = defineProps<{ photo: Photo }>()
const emit = defineEmits<{ open: [Photo]; collect: [Photo]; favorite: [Photo] }>()
const store = usePhotosStore()
const saved = computed(() => store.isFavorite(props.photo.id))
</script>
<template>
  <article class="photo-card archive-card" tabindex="0" @click="emit('open', photo)" @keydown.enter="emit('open', photo)">
    <div class="photo-frame" :style="{ backgroundColor: photo.color }"><img :src="photo.urls.small" :alt="photo.alt_description || photo.description || 'Archival photograph'" loading="lazy" decoding="async" />
      <div class="photo-overlay"><div class="card-actions"><button class="card-action" :aria-pressed="saved" :aria-label="saved ? 'Remove favorite' : 'Add favorite'" @click.stop="emit('favorite', photo)">{{ saved ? '♥' : '♡' }}</button><button class="card-action" aria-label="Add to collection" @click.stop="emit('collect', photo)">＋</button><button class="card-action" aria-label="View record" @click.stop="emit('open', photo)">↗</button></div><div class="photo-caption"><div class="photo-author">{{ photo.countryName }}</div><span class="caption-hint">VIEW RECORD</span></div></div>
    </div>
    <div class="photo-meta"><span>{{ photo.description }}</span><span class="photo-ratio">{{ photo.year || '—' }}</span></div>
    <div class="archive-attribution"><span>{{ photo.user.name }} · {{ photo.sourceInstitution }}</span><span>{{ photo.source }}</span></div>
    <div class="archive-license" :class="`license-${photo.license?.status || 'unknown'}`">{{ photo.license?.label || 'Usage terms unknown' }}<span v-if="photo.license?.status !== 'verified'"> · check terms</span></div>
  </article>
</template>
