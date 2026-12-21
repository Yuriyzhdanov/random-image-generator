<script setup lang="ts">
import { ref } from 'vue'
import { usePhotosStore } from '../stores/photos'
import type { Photo } from '../types'

const props = defineProps<{ photo: Photo }>()
const emit = defineEmits<{ close: [] }>()
const store = usePhotosStore()
const name = ref('')
const creating = ref(false)
function create() {
  const collection = store.createCollection(name.value)
  if (collection) { store.addToCollection(collection.id, props.photo); name.value = ''; creating.value = false; emit('close') }
}
</script>

<template>
  <div class="modal-backdrop picker-backdrop" role="presentation" @click.self="emit('close')">
    <section class="picker-modal" role="dialog" aria-modal="true" aria-labelledby="picker-title">
      <button class="modal-close icon-button" aria-label="Close" @click="emit('close')">×</button>
      <div class="eyebrow">MAKE IT YOURS <span>✳</span></div><h2 id="picker-title">Save to a collection</h2><p class="picker-copy">Keep this image close for your next idea.</p>
      <div v-if="store.collections.length" class="collection-options">
        <button v-for="collection in store.collections" :key="collection.id" class="collection-option" @click="store.addToCollection(collection.id, photo); emit('close')">
          <span class="collection-option-mark">▤</span><span class="collection-option-name">{{ collection.name }}<small>{{ collection.photoIds.length }} {{ collection.photoIds.length === 1 ? 'image' : 'images' }}</small></span><span class="option-arrow">↗</span>
        </button>
      </div>
      <form v-if="creating" class="new-collection-form" @submit.prevent="create"><input v-model="name" autofocus maxlength="48" placeholder="Collection name" aria-label="Collection name" /><button class="button button-dark" :disabled="!name.trim()">Create</button></form>
      <button v-else class="new-collection-link" @click="creating = true">＋ Create new collection</button>
      <button v-if="!store.collections.length && !creating" class="button button-dark create-first" @click="creating = true">Create your first collection <span>↗</span></button>
    </section>
  </div>
</template>
