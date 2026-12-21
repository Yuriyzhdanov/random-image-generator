<script setup lang="ts">
import { usePhotosStore } from '../stores/photos'
import PhotoGrid from '../components/PhotoGrid.vue'

const store = usePhotosStore()
const emit = defineEmits<{ openPhoto: [photo: import('../types').Photo]; collectPhoto: [photo: import('../types').Photo] }>()
</script>

<template>
  <section class="page-content inner-page">
    <div class="page-intro"><div class="eyebrow"><span class="eyebrow-line"></span> THE THINGS YOU KEEP</div><h1>Your <em>favorites.</em></h1><p>A personal little archive of images you want to return to.</p></div>
    <div class="collection-summary"><span><b>{{ store.favorites.length }}</b> saved {{ store.favorites.length === 1 ? 'image' : 'images' }}</span><RouterLink to="/collections" class="text-link">Organize into collections <span>↗</span></RouterLink></div>
    <PhotoGrid :photos="store.favorites" empty-title="A good place to begin" empty-text="Save the images that catch your eye and they’ll gather here." @open-photo="emit('openPhoto', $event)" @collect-photo="emit('collectPhoto', $event)" @favorite="store.toggleFavorite" />
  </section>
</template>
