<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { usePhotosStore } from '../stores/photos'
import PhotoGrid from '../components/PhotoGrid.vue'

const store = usePhotosStore()
const topic = ref('')
const featured = computed(() => store.photos[0])
const providerName = computed(() => store.provider === 'pixabay' ? 'Pixabay' : 'Unsplash')
const sourceUrl = computed(() => store.provider === 'pixabay' ? 'https://www.pixabay.com/' : 'https://unsplash.com/?utm_source=frame_studio&utm_medium=referral')
const emit = defineEmits<{ openPhoto: [photo: import('../types').Photo]; collectPhoto: [photo: import('../types').Photo] }>()
onMounted(() => { if (store.activeMode !== 'random' || !store.photos.length) void store.generate(6) })
</script>

<template>
  <section class="page-content inner-page">
    <div class="random-heading"><div class="page-intro"><div class="eyebrow"><span class="eyebrow-line"></span> LET THE ALGORITHM WANDER</div><h1>Leave room for <em>surprise.</em></h1><p>A little visual serendipity, whenever you need a fresh perspective.</p></div><div class="random-stamp">R<br /><span>✳</span><br />ND</div></div>
    <form class="random-controls" @submit.prevent="store.generate(6, topic)"><label class="random-topic"><span>OPTIONAL DIRECTION</span><input v-model="topic" placeholder="A mood, place, or idea..." /></label><label class="random-quantity"><span>IN THE MIX</span><select @change="store.generate(Number(($event.target as HTMLSelectElement).value), topic)"><option value="6">A handful · 6</option><option value="1">One image · 1</option><option value="8">A generous set · 8</option></select></label><button class="button button-dark generate-button" :disabled="store.loading">{{ store.loading ? 'Finding a moment…' : 'Find me something' }} <span>{{ store.loading ? '◌' : '↗' }}</span></button></form>
    <p v-if="store.provider === 'pixabay'" class="provider-note">Pixabay has no random endpoint; this set is sampled from its current curated feed.</p>
    <div v-if="store.error" class="random-error">{{ store.error }} <button @click="store.generate(6, topic)">Try again ↗</button></div>
    <div v-else-if="featured" class="random-feature-wrap"><div class="random-feature-label"><span>YOUR LATEST FIND</span><span>01 / {{ String(store.photos.length).padStart(2, '0') }}</span></div><button class="random-feature" @click="emit('openPhoto', featured)"><img :src="featured.urls.regular" :alt="featured.alt_description || `Photo by ${featured.user.name}`" /><span class="random-feature-overlay"><span>OPEN PHOTO ↗</span><span>{{ featured.user.name }}</span></span></button><div class="random-caption"><div><span class="tiny-label">A MOMENT FROM THE ARCHIVE</span><p>{{ featured.description || featured.alt_description || 'An unexpected point of view.' }}</p><span class="random-attribution">Photo by <a :href="featured.source === 'pixabay' ? featured.user.links.html : `${featured.user.links.html}?utm_source=frame_studio&amp;utm_medium=referral`" target="_blank" rel="noreferrer">{{ featured.user.name }}</a> on <a :href="featured.source === 'pixabay' ? featured.links.html : sourceUrl" target="_blank" rel="noreferrer">{{ featured.source === 'pixabay' ? 'Pixabay' : providerName }}</a></span></div><button class="text-link" @click="store.toggleFavorite(featured)">{{ store.isFavorite(featured.id) ? '♥ Saved' : '♡ Save this' }}</button></div></div>
    <div class="section-heading random-more"><div><div class="eyebrow">THE REST OF THE ROLL</div><h2>Keep wandering <span class="heading-dot">.</span></h2></div><button class="text-link" :disabled="store.loading" @click="store.generate(6, topic)">Roll again <span>↻</span></button></div>
    <PhotoGrid :photos="store.photos.slice(1)" :loading="store.loading && !store.photos.length" @open-photo="emit('openPhoto', $event)" @collect-photo="emit('collectPhoto', $event)" @favorite="store.toggleFavorite" />
  </section>
</template>
