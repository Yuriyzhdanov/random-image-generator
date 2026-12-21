<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { usePhotosStore } from '../stores/photos'
import PhotoGrid from '../components/PhotoGrid.vue'

const route = useRoute()
const router = useRouter()
const store = usePhotosStore()
const term = ref(typeof route.query.q === 'string' ? route.query.q : '')
const orientationOptions = [{ label: 'Any shape', value: '' }, { label: 'Landscape', value: 'landscape' }, { label: 'Portrait', value: 'portrait' }, { label: 'Square', value: 'squarish' }]
const colorOptions = [{ label: 'Any color', value: '' }, { label: 'Warm', value: 'orange' }, { label: 'Green', value: 'green' }, { label: 'Blue', value: 'blue' }, { label: 'Neutral', value: 'black_and_white' }]
const popular = ['quiet mornings', 'sculpture', 'coastal light', 'design details']
const emit = defineEmits<{ openPhoto: [photo: import('../types').Photo]; collectPhoto: [photo: import('../types').Photo] }>()

async function submit() {
  const query = term.value.trim()
  if (!query) return
  if (route.query.q === query) await store.search(query)
  else await router.replace({ path: '/search', query: { q: query } })
}
watch(() => route.query.q, value => {
  const query = typeof value === 'string' ? value : ''
  term.value = query
  if (query) void store.search(query)
})
watch([() => store.orientation, () => store.color], () => { if (term.value.trim()) void store.search(term.value) })
onMounted(() => { if (term.value) void store.search(term.value) })
function choose(value: string) { term.value = value; void submit() }
</script>

<template>
  <section class="page-content inner-page">
    <div class="page-intro"><div class="eyebrow"><span class="eyebrow-line"></span> A LITTLE CURIOSITY GOES A LONG WAY</div><h1>Search the <em>feeling.</em></h1><p>Follow a word, a color, or a half-formed idea. See where it takes you.</p></div>
    <form class="large-search" @submit.prevent="submit"><span>⌕</span><input v-model="term" autofocus placeholder="Try ‘soft light’, ‘ceramics’, ‘a weekend away’..." aria-label="Search visual inspiration" /><button v-if="term" type="button" class="clear-search" aria-label="Clear search" @click="term = ''; store.photos = []; router.replace('/search')">×</button><button class="search-submit" aria-label="Search">↗</button></form>
    <div v-if="!term && store.searchHistory.length" class="history-row"><div class="eyebrow">RECENT THREADS</div><div class="history-items"><button v-for="item in store.searchHistory" :key="item" class="history-chip" @click="choose(item)">{{ item }} <span>↗</span></button><button class="clear-history" @click="store.clearHistory()">Clear history</button></div></div>
    <div v-else-if="!term" class="popular-searches"><div class="eyebrow">WORTH A LOOK</div><div class="popular-list"><button v-for="(item, index) in popular" :key="item" @click="choose(item)"><span>0{{ index + 1 }}</span>{{ item }} <b>↗</b></button></div></div>
    <div v-if="term" class="results-bar"><div class="section-heading compact"><div><div class="eyebrow">AN OPEN THREAD</div><h2>“{{ term }}” <span class="heading-dot">.</span></h2></div><span class="results-note">{{ store.loading ? 'Gathering results…' : 'Follow the thread wherever it leads.' }}</span></div>
      <div class="filter-row"><label>ORIENTATION <select v-model="store.orientation"><option v-for="option in orientationOptions" :key="option.value" :value="option.value">{{ option.label }}</option></select></label><label>COLOR <select v-model="store.color"><option v-for="option in colorOptions" :key="option.value" :value="option.value">{{ option.label }}</option></select></label><button v-if="store.orientation || store.color" class="reset-filters" @click="store.orientation = ''; store.color = ''">Reset filters ×</button></div>
      <PhotoGrid :photos="store.photos" :loading="store.loading" :error="store.error" :has-more="store.page < store.totalPages" empty-title="No images on this thread yet" empty-text="Try a different word or loosen your filters." @open-photo="emit('openPhoto', $event)" @collect-photo="emit('collectPhoto', $event)" @favorite="store.toggleFavorite" @load-more="store.search(term, store.page + 1)" @retry="store.search(term)" />
    </div>
  </section>
</template>
