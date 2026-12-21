import { defineStore } from 'pinia'
import { ref, watch } from 'vue'
import { photosApi } from '../services/photos'
import type { Photo, PhotoCollection, PhotoProvider } from '../types'

const readSaved = <T>(key: string, fallback: T): T => {
  try {
    const value = localStorage.getItem(key)
    return value ? JSON.parse(value) as T : fallback
  } catch { return fallback }
}

export const usePhotosStore = defineStore('photos', () => {
  const photos = ref<Photo[]>([])
  const favorites = ref<Photo[]>(readSaved('frame-favorites', []))
  const savedPhotos = ref<Photo[]>(readSaved('frame-photo-cache', []))
  const collections = ref<PhotoCollection[]>(readSaved('frame-collections', []))
  const searchHistory = ref<string[]>(readSaved('frame-search-history', []))
  const loading = ref(false)
  const error = ref('')
  const sourceWarnings = ref<string[]>([])
  const page = ref(1)
  const totalPages = ref(1)
  const query = ref('')
  const orientation = ref('')
  const color = ref('')
  const activeMode = ref<'discover' | 'search' | 'random'>('discover')
  const provider = ref<PhotoProvider>(readSaved<PhotoProvider>('frame-provider', 'all'))
  let activeController: AbortController | null = null

  watch(favorites, value => localStorage.setItem('frame-favorites', JSON.stringify(value)), { deep: true })
  watch(savedPhotos, value => localStorage.setItem('frame-photo-cache', JSON.stringify(value)), { deep: true })
  watch(collections, value => localStorage.setItem('frame-collections', JSON.stringify(value)), { deep: true })
  watch(searchHistory, value => localStorage.setItem('frame-search-history', JSON.stringify(value)), { deep: true })
  watch(provider, value => localStorage.setItem('frame-provider', JSON.stringify(value)))

  async function run(task: (signal: AbortSignal) => Promise<void>) {
    activeController?.abort()
    const controller = new AbortController()
    activeController = controller
    loading.value = true
    error.value = ''
    try { await task(controller.signal) }
    catch (cause) { if (!controller.signal.aborted) error.value = cause instanceof Error ? cause.message : 'Something went wrong.' }
    finally { if (activeController === controller) { loading.value = false; activeController = null } }
  }

  async function loadDiscover(nextPage = 1) {
    activeMode.value = 'discover'
    page.value = nextPage
    await run(async signal => {
      const result = await photosApi.latest(nextPage, provider.value, signal)
      if (Array.isArray(result)) { photos.value = result; totalPages.value = 1000; sourceWarnings.value = [] }
      else { photos.value = result.results; totalPages.value = Math.max(1, result.total_pages); sourceWarnings.value = result.sourceStatus?.filter(status => status.status === 'error').map(status => `${status.source}: ${status.message}`) || [] }
    })
  }

  async function search(value: string, nextPage = 1) {
    query.value = value.trim()
    if (!query.value) return
    activeMode.value = 'search'
    page.value = nextPage
    await run(async signal => {
      const result = await photosApi.search(query.value, nextPage, orientation.value, color.value, provider.value, signal)
      photos.value = result.results
      totalPages.value = Math.min(result.total_pages, 1000)
      sourceWarnings.value = result.sourceStatus?.filter(status => status.status === 'error').map(status => `${status.source}: ${status.message}`) || []
      if (nextPage === 1) searchHistory.value = [query.value, ...searchHistory.value.filter(item => item !== query.value)].slice(0, 8)
    })
  }

  async function generate(count = 6, topic = '') {
    activeMode.value = 'random'
    query.value = topic
    await run(async signal => { photos.value = await photosApi.random(count, topic, provider.value, signal); page.value = 1 })
  }

  function toggleFavorite(photo: Photo) {
    cachePhoto(photo)
    const index = favorites.value.findIndex(item => item.id === photo.id)
    if (index >= 0) favorites.value.splice(index, 1)
    else favorites.value.unshift(photo)
  }

  function isFavorite(id: string) { return favorites.value.some(photo => photo.id === id) }

  function cachePhoto(photo: Photo) {
    const index = savedPhotos.value.findIndex(item => item.id === photo.id)
    if (index >= 0) savedPhotos.value[index] = photo
    else savedPhotos.value.unshift(photo)
  }

  function createCollection(name: string) {
    const clean = name.trim()
    if (!clean) return null
    const collection: PhotoCollection = { id: crypto.randomUUID(), name: clean, photoIds: [], createdAt: Date.now() }
    collections.value.unshift(collection)
    return collection
  }

  function addToCollection(collectionId: string, photo: Photo) {
    const collection = collections.value.find(item => item.id === collectionId)
    if (!collection) return
    cachePhoto(photo)
    if (!collection.photoIds.includes(photo.id)) collection.photoIds.push(photo.id)
  }

  function removeFromCollection(collectionId: string, photoId: string) {
    const collection = collections.value.find(item => item.id === collectionId)
    if (collection) collection.photoIds = collection.photoIds.filter(id => id !== photoId)
  }

  function deleteCollection(collectionId: string) { collections.value = collections.value.filter(item => item.id !== collectionId) }
  function clearHistory() { searchHistory.value = [] }

  return { photos, favorites, savedPhotos, collections, searchHistory, loading, error, sourceWarnings, page, totalPages, query, orientation, color, provider, activeMode, loadDiscover, search, generate, toggleFavorite, isFavorite, createCollection, addToCollection, removeFromCollection, deleteCollection, clearHistory }
})
