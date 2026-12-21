import { defineStore } from 'pinia'
import { ref } from 'vue'
import { photosApi } from '../services/photos'
import type { ArchiveCountryCode, ArchiveSource, Photo } from '../types'

export const useEasternEuropeStore = defineStore('easternEurope', () => {
  const country = ref<ArchiveCountryCode>('UA')
  const era = ref('')
  const category = ref('')
  const color = ref('')
  const orientation = ref('')
  const query = ref('')
  const sources = ref<ArchiveSource[]>(['europeana', 'wikimedia', 'openverse'])
  const photos = ref<Photo[]>([])
  const sourceStatus = ref<{ source: ArchiveSource; status: 'ok' | 'not_configured' | 'error'; message?: string; count?: number }[]>([])
  const page = ref(0)
  const totalPages = ref(1)
  const loading = ref(false)
  const error = ref('')

  async function load(reset = false) {
    if (loading.value) return
    if (reset) { page.value = 0; photos.value = []; error.value = '' }
    if (page.value >= totalPages.value) return
    loading.value = true
    try {
      const result = await photosApi.easternEurope({ country: country.value, query: query.value, era: era.value, category: category.value, color: color.value, orientation: orientation.value, page: page.value + 1, sources: sources.value })
      const ids = new Set(photos.value.map(photo => photo.id))
      photos.value = [...photos.value, ...result.results.filter(photo => !ids.has(photo.id))]
      sourceStatus.value = result.sourceStatus
      page.value += 1
      totalPages.value = result.total_pages
    } catch (reason) { error.value = reason instanceof Error ? reason.message : 'Could not load the archive.' }
    finally { loading.value = false }
  }
  function update() { return load(true) }
  return { country, era, category, color, orientation, query, sources, photos, sourceStatus, page, totalPages, loading, error, load, update }
})
