<script setup lang="ts">
import { computed, ref } from 'vue'
import { usePhotosStore } from '../stores/photos'
import PhotoCard from '../components/PhotoCard.vue'

const store = usePhotosStore()
const name = ref('')
const selectedId = ref('')
const activeCollection = computed(() => store.collections.find(item => item.id === selectedId.value))
const collectionPhotos = computed(() => activeCollection.value?.photoIds.map(id => store.savedPhotos.find(photo => photo.id === id)).filter((photo): photo is NonNullable<typeof photo> => Boolean(photo)) || [])
const emit = defineEmits<{ openPhoto: [photo: import('../types').Photo]; collectPhoto: [photo: import('../types').Photo] }>()
function create() { const created = store.createCollection(name.value); if (created) { selectedId.value = created.id; name.value = '' } }
function remove(id: string) { store.deleteCollection(id); if (selectedId.value === id) selectedId.value = '' }
</script>

<template>
  <section class="page-content inner-page">
    <div class="page-intro"><div class="eyebrow"><span class="eyebrow-line"></span> LITTLE WORLDS OF YOUR OWN</div><h1>Collected <em>thoughts.</em></h1><p>Give your references a place to live. Follow a thread, build a mood, keep an idea close.</p></div>
    <form class="create-collection-bar" @submit.prevent="create"><span class="create-collection-mark">＋</span><input v-model="name" maxlength="48" aria-label="New collection name" placeholder="Name a new collection..." /><button class="button button-dark" :disabled="!name.trim()">Create collection <span>↗</span></button></form>
    <div v-if="store.collections.length" class="collections-layout">
      <aside class="collections-list"><div class="eyebrow">YOUR COLLECTIONS <span>{{ String(store.collections.length).padStart(2, '0') }}</span></div><button v-for="collection in store.collections" :key="collection.id" class="collection-row" :class="{ selected: collection.id === selectedId }" @click="selectedId = collection.id"><span class="collection-row-icon">▤</span><span class="collection-row-copy"><b>{{ collection.name }}</b><small>{{ collection.photoIds.length }} {{ collection.photoIds.length === 1 ? 'image' : 'images' }}</small></span><span class="collection-row-arrow">↗</span></button></aside>
      <div class="collection-content">
        <template v-if="activeCollection"><div class="collection-detail-head"><div><div class="eyebrow">A COLLECTION OF YOURS</div><h2>{{ activeCollection.name }} <span class="heading-dot">.</span></h2></div><button class="delete-collection" @click="remove(activeCollection.id)">Delete collection <span>×</span></button></div><div v-if="collectionPhotos.length" class="masonry-grid"><div v-for="photo in collectionPhotos" :key="photo.id" class="collection-photo-wrap"><PhotoCard :photo="photo" @open="emit('openPhoto', $event)" @collect="emit('collectPhoto', $event)" @favorite="store.toggleFavorite" /><button class="remove-from-collection" aria-label="Remove from collection" title="Remove from collection" @click="store.removeFromCollection(activeCollection.id, photo.id)">×</button></div></div><div v-else class="state-card compact-state"><span class="state-symbol">✳</span><h3>Every collection starts somewhere</h3><p>Save images to this collection from any photo card.</p><RouterLink to="/" class="text-link">Find some inspiration ↗</RouterLink></div></template>
        <div v-else class="state-card collection-select-state"><span class="state-symbol">↖</span><h3>Choose a collection</h3><p>Select one on the left, or create a new place for your ideas.</p></div>
      </div>
    </div>
    <div v-else class="empty-collections"><div class="empty-collection-art"><span>✳</span><i></i><b></b></div><h2>A place for your <em>ideas.</em></h2><p>Create your first collection and start gathering images around a mood, a project, or a passing thought.</p><RouterLink to="/" class="button button-dark">Explore and collect <span>↗</span></RouterLink></div>
  </section>
</template>
