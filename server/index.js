import dotenv from 'dotenv'
import express from 'express'
import axios from 'axios'
import { searchArchiveProvider, ARCHIVE_SOURCES } from './adapters/photoProviders.js'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const app = express()
dotenv.config({ path: ['.env.local', '.env'] })
const port = Number(process.env.PORT || 4174)
const host = process.env.HOST || (process.env.NODE_ENV === 'production' ? '0.0.0.0' : '127.0.0.1')
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const CACHE_TTL = 24 * 60 * 60 * 1000
const pixabayResponses = new Map()
const pixabayPhotos = new Map()
const pixabayImages = new Map()

const unsplash = axios.create({
  baseURL: 'https://api.unsplash.com',
  timeout: 15000,
  headers: process.env.UNSPLASH_ACCESS_KEY
    ? { Authorization: `Client-ID ${process.env.UNSPLASH_ACCESS_KEY}` }
    : {},
})
const pixabayHttp = axios.create({ baseURL: 'https://pixabay.com/api/', timeout: 15000 })

app.use(express.json({ limit: '32kb' }))

app.get('/api/sources', (_req, res) => res.json({
  all: { enabled: true },
  unsplash: { enabled: Boolean(process.env.UNSPLASH_ACCESS_KEY), note: 'Add UNSPLASH_ACCESS_KEY on the server.' },
  pixabay: { enabled: Boolean(process.env.PIXABAY_API_KEY), note: 'Add PIXABAY_API_KEY on the server.' },
  openverse: { enabled: true },
  wikimedia: { enabled: true },
}))

app.get('/api/photos', async (req, res) => {
  if (!requireProvider(req, res)) return
  try {
    if (provider(req) === 'all' || ARCHIVE_SOURCES.includes(provider(req))) {
      const result = await searchSources('', clamp(req.query.page, 1, 100), provider(req), String(req.query.orientation || ''))
      return res.json(result)
    }
    if (provider(req) === 'pixabay') {
      const data = await getPixabay({
        page: clamp(req.query.page, 1, 7),
        per_page: clamp(req.query.per_page, 3, 200, 18),
        image_type: 'photo',
        safesearch: true,
        order: 'popular',
      })
      return res.json(data.hits.map(normalizePixabayPhoto))
    }
    const response = await unsplash.get('/photos', {
      params: {
        page: clamp(req.query.page, 1, 1000),
        per_page: clamp(req.query.per_page, 1, 30, 18),
        order_by: req.query.order_by === 'oldest' ? 'oldest' : 'latest',
      },
    })
    copyRateHeaders(response, res)
    res.json(response.data.map(normalizeUnsplashPhoto))
  } catch (error) { sendPhotoProviderError(error, provider(req), res) }
})

app.get('/api/search/photos', async (req, res) => {
  if (!requireProvider(req, res)) return
  const query = String(req.query.query || '').trim().slice(0, 100)
  if (!query) return res.status(400).json({ message: 'Enter a search term.' })
  try {
    if (provider(req) === 'all' || ARCHIVE_SOURCES.includes(provider(req))) {
      const result = await searchSources(query, clamp(req.query.page, 1, 100), provider(req), String(req.query.orientation || ''))
      return res.json(result)
    }
    if (provider(req) === 'pixabay') {
      const params = {
        q: query,
        page: clamp(req.query.page, 1, 7),
        per_page: clamp(req.query.per_page, 3, 200, 18),
        image_type: 'photo',
        orientation: normalizePixabayOrientation(String(req.query.orientation || '')),
        colors: normalizePixabayColor(String(req.query.color || '')),
        safesearch: true,
        order: 'popular',
        lang: 'en',
      }
      const data = await getPixabay(params)
      const totalPages = Math.min(7, Math.ceil(data.totalHits / params.per_page))
      return res.json({ results: data.hits.map(normalizePixabayPhoto), total: data.total, total_pages: totalPages })
    }
    const response = await unsplash.get('/search/photos', {
      params: {
        query,
        page: clamp(req.query.page, 1, 1000),
        per_page: clamp(req.query.per_page, 1, 30, 18),
        orientation: ['landscape', 'portrait', 'squarish'].includes(String(req.query.orientation)) ? req.query.orientation : undefined,
        color: ['black_and_white', 'black', 'white', 'yellow', 'orange', 'red', 'purple', 'magenta', 'green', 'teal', 'blue'].includes(String(req.query.color)) ? req.query.color : undefined,
        content_filter: 'high',
      },
    })
    copyRateHeaders(response, res)
    res.json({ ...response.data, results: response.data.results.map(normalizeUnsplashPhoto) })
  } catch (error) { sendPhotoProviderError(error, provider(req), res) }
})

app.get('/api/photos/random', async (req, res) => {
  if (!requireProvider(req, res)) return
  try {
    if (provider(req) === 'all' || ARCHIVE_SOURCES.includes(provider(req))) {
      const result = await searchSources(String(req.query.query || '').trim().slice(0, 100), 1, provider(req), '')
      for (let index = result.results.length - 1; index > 0; index--) {
        const randomIndex = Math.floor(Math.random() * (index + 1))
        ;[result.results[index], result.results[randomIndex]] = [result.results[randomIndex], result.results[index]]
      }
      return res.json(result.results.slice(0, clamp(req.query.count, 1, 8, 1)))
    }
    if (provider(req) === 'pixabay') {
      const params = {
        q: String(req.query.query || '').trim().slice(0, 100) || undefined,
        page: 1,
        per_page: 200,
        image_type: 'photo',
        orientation: normalizePixabayOrientation(String(req.query.orientation || '')),
        colors: normalizePixabayColor(String(req.query.color || '')),
        safesearch: true,
      }
      const data = await getPixabay(params)
      const candidates = data.hits.map(normalizePixabayPhoto)
      for (let index = candidates.length - 1; index > 0; index--) {
        const randomIndex = Math.floor(Math.random() * (index + 1))
        ;[candidates[index], candidates[randomIndex]] = [candidates[randomIndex], candidates[index]]
      }
      return res.json(candidates.slice(0, clamp(req.query.count, 1, 8, 1)))
    }
    const response = await unsplash.get('/photos/random', {
      params: {
        count: clamp(req.query.count, 1, 8, 1),
        query: String(req.query.query || '').trim().slice(0, 120) || undefined,
        orientation: ['landscape', 'portrait', 'squarish'].includes(String(req.query.orientation)) ? req.query.orientation : undefined,
        content_filter: 'high',
      },
    })
    copyRateHeaders(response, res)
    res.json((Array.isArray(response.data) ? response.data : [response.data]).map(normalizeUnsplashPhoto))
  } catch (error) { sendPhotoProviderError(error, provider(req), res) }
})

app.get('/api/pixabay/image/:id', async (req, res) => {
  if (!requireProvider({ query: { source: 'pixabay' } }, res)) return
  const photoId = Number(req.params.id)
  if (!Number.isSafeInteger(photoId) || photoId < 1) return res.status(400).json({ message: 'Invalid Pixabay photo id.' })
  const size = ['preview', 'medium', 'large', 'original'].includes(String(req.query.size)) ? String(req.query.size) : 'medium'
  const cacheKey = `${photoId}:${size}`
  const cached = pixabayImages.get(cacheKey)
  if (cached && cached.expiresAt > Date.now()) {
    res.set('Content-Type', cached.contentType)
    res.set('Cache-Control', 'private, max-age=86400')
    return res.send(cached.bytes)
  }
  try {
    const hit = await getPixabayPhoto(photoId)
    if (!hit) return res.status(404).json({ message: 'This Pixabay photo is no longer available.' })
    const url = new URL(pixabayImageUrl(hit, size))
    if (!['pixabay.com', 'cdn.pixabay.com'].includes(url.hostname) && !url.hostname.endsWith('.pixabay.com')) {
      return res.status(502).json({ message: 'Pixabay returned an unexpected image host.' })
    }
    const response = await axios.get(url.toString(), { responseType: 'arraybuffer', timeout: 20000, maxContentLength: 25 * 1024 * 1024 })
    const image = { bytes: Buffer.from(response.data), contentType: response.headers['content-type'] || 'image/jpeg', expiresAt: Date.now() + CACHE_TTL }
    pixabayImages.set(cacheKey, image)
    res.set('Content-Type', image.contentType)
    res.set('Cache-Control', 'private, max-age=86400')
    res.send(image.bytes)
  } catch (error) { sendApiError(error, res) }
})

app.post('/api/track-download', async (req, res) => {
  if (!process.env.UNSPLASH_ACCESS_KEY) return res.status(503).json({ message: 'Unsplash is not configured on the server.' })
  const target = String(req.body?.downloadLocation || '')
  let url
  try { url = new URL(target) } catch { return res.status(400).json({ message: 'Invalid download location.' }) }
  if (url.origin !== 'https://api.unsplash.com' || !/^\/photos\/[\w-]+\/download$/.test(url.pathname)) {
    return res.status(400).json({ message: 'Invalid Unsplash download location.' })
  }
  try {
    const response = await unsplash.get(`${url.pathname}${url.search}`)
    res.json({ ok: response.status >= 200 && response.status < 300 })
  } catch (error) { sendApiError(error, res) }
})

async function searchSources(query, page, requestedSource, orientation) {
  const configured = {
    unsplash: Boolean(process.env.UNSPLASH_ACCESS_KEY),
    pixabay: Boolean(process.env.PIXABAY_API_KEY),
    openverse: true,
    wikimedia: true,
  }
  const sources = requestedSource === 'all'
    ? ['openverse', 'wikimedia', 'unsplash', 'pixabay'].filter(source => configured[source])
    : [requestedSource]
  const perSource = requestedSource === 'all' ? 12 : 24
  const settled = await Promise.allSettled(sources.map(async source => {
    if (ARCHIVE_SOURCES.includes(source)) return { source, ...(await searchArchiveProvider(source, query, page, perSource, orientation)) }
    if (source === 'unsplash') {
      const { data } = await unsplash.get('/search/photos', { params: {
        query: query.trim() || 'photography', page, per_page: perSource,
        orientation: ['landscape', 'portrait', 'squarish'].includes(orientation) ? orientation : undefined,
        content_filter: 'high',
      } })
      return { source, results: data.results.map(normalizeUnsplashPhoto), total: data.total, total_pages: data.total_pages }
    }
    const params = { q: query.trim() || 'photography', page: Math.min(page, 7), per_page: perSource, image_type: 'photo', orientation: normalizePixabayOrientation(orientation), safesearch: true, order: 'popular', lang: 'en' }
    const data = await getPixabay(params)
    return { source, results: data.hits.map(normalizePixabayPhoto), total: data.total, total_pages: Math.min(7, Math.ceil(data.totalHits / perSource)) }
  }))
  const sourceStatus = settled.map((item, index) => item.status === 'fulfilled'
    ? { source: sources[index], status: 'ok', count: item.value.results.length }
    : { source: sources[index], status: 'error', message: publicApiMessage(item.reason) })
  const successful = settled.filter(item => item.status === 'fulfilled').map(item => item.value)
  if (!successful.length) throw Object.assign(new Error('Every selected photo source is unavailable right now.'), { status: 502 })
  const results = deduplicate(interleave(successful.map(item => item.results)))
  return {
    results, total: successful.reduce((sum, item) => sum + (Number(item.total) || 0), 0),
    total_pages: Math.max(page, ...successful.map(item => Number(item.total_pages) || page)), sourceStatus,
  }
}

function interleave(groups) {
  const combined = []
  const max = Math.max(0, ...groups.map(group => group.length))
  for (let index = 0; index < max; index++) for (const group of groups) if (group[index]) combined.push(group[index])
  return combined
}

function deduplicate(photos) {
  const seen = new Set()
  return photos.filter(photo => {
    const keys = [photo.links?.html, photo.urls?.raw, photo.urls?.regular].filter(Boolean).map(canonicalUrl)
    if (keys.some(key => seen.has(key))) return false
    keys.forEach(key => seen.add(key))
    return true
  })
}

function canonicalUrl(value) {
  try { const url = new URL(value); url.hash = ''; url.search = ''; return `${url.hostname.toLowerCase()}${decodeURIComponent(url.pathname).replace(/\/$/, '')}` }
  catch { return String(value).trim().toLowerCase() }
}

function publicApiMessage(error) {
  const message = error.response?.data?.message || error.response?.data?.error?.info || error.message
  return String(message || 'Source temporarily unavailable.').slice(0, 180)
}

if (process.env.NODE_ENV === 'production') {
  app.use(express.static(path.join(root, 'dist')))
  app.get('*', (_req, res) => res.sendFile(path.join(root, 'dist', 'index.html')))
}

app.listen(port, host, () => console.log(`frame API listening on http://${host}:${port}`))

async function getPixabay(params) {
  const key = JSON.stringify(params)
  const cached = pixabayResponses.get(key)
  if (cached && cached.expiresAt > Date.now()) return cached.data
  const response = await pixabayHttp.get('', { params: { key: process.env.PIXABAY_API_KEY, ...params } })
  const item = { data: response.data, expiresAt: Date.now() + CACHE_TTL }
  pixabayResponses.set(key, item)
  for (const [cacheKey, value] of pixabayResponses) if (value.expiresAt <= Date.now()) pixabayResponses.delete(cacheKey)
  if (pixabayResponses.size > 250) pixabayResponses.delete(pixabayResponses.keys().next().value)
  return item.data
}

async function getPixabayPhoto(id) {
  const cached = pixabayPhotos.get(id)
  if (cached && cached.expiresAt > Date.now()) return cached.photo
  const data = await getPixabay({ id, image_type: 'photo', safesearch: true })
  const photo = data.hits?.[0]
  if (!photo) return null
  pixabayPhotos.set(id, { photo, expiresAt: Date.now() + CACHE_TTL })
  return photo
}

function pixabayImageUrl(photo, size) {
  if (size === 'preview') return photo.previewURL || photo.webformatURL
  if (size === 'large') return photo.largeImageURL || photo.webformatURL
  if (size === 'original') return photo.imageURL || photo.fullHDURL || photo.largeImageURL || photo.webformatURL
  return photo.webformatURL
}

function normalizePixabayPhoto(photo) {
  pixabayPhotos.set(photo.id, { photo, expiresAt: Date.now() + CACHE_TTL })
  return {
    id: `pixabay-${photo.id}`,
    source: 'pixabay',
    width: photo.imageWidth || photo.webformatWidth,
    height: photo.imageHeight || photo.webformatHeight,
    color: '#e8e5de',
    description: photo.tags || null,
    alt_description: photo.tags || null,
    urls: {
      raw: `/api/pixabay/image/${photo.id}?size=original`,
      full: `/api/pixabay/image/${photo.id}?size=original`,
      regular: `/api/pixabay/image/${photo.id}?size=large`,
      small: `/api/pixabay/image/${photo.id}?size=medium`,
      thumb: `/api/pixabay/image/${photo.id}?size=preview`,
    },
    links: { html: photo.pageURL },
    user: {
      name: photo.user || 'Pixabay contributor',
      username: photo.user || 'pixabay-contributor',
      links: { html: `https://pixabay.com/users/${encodeURIComponent(photo.user || 'pixabay-contributor')}-${photo.user_id}/` },
    },
  }
}

function normalizePixabayOrientation(orientation) {
  if (orientation === 'landscape') return 'horizontal'
  if (orientation === 'portrait') return 'vertical'
  return undefined
}

function normalizePixabayColor(color) {
  const mapped = ({ black_and_white: 'grayscale', teal: 'turquoise', purple: 'lilac', magenta: 'pink' })[color] || color
  return ['grayscale', 'red', 'orange', 'yellow', 'green', 'turquoise', 'blue', 'lilac', 'pink', 'white', 'gray', 'black', 'brown'].includes(mapped) ? mapped : undefined
}

function normalizeUnsplashPhoto(photo) { return { ...photo, source: 'unsplash' } }
function provider(req) { return ['all', 'unsplash', 'pixabay', ...ARCHIVE_SOURCES].includes(req.query.source) ? req.query.source : 'unsplash' }

function requireProvider(req, res) {
  const source = provider(req)
  const availability = source === 'all'
    ? { enabled: true }
    : source === 'unsplash' ? { enabled: Boolean(process.env.UNSPLASH_ACCESS_KEY), note: 'Add UNSPLASH_ACCESS_KEY to .env.local to enable Unsplash.' }
      : source === 'pixabay' ? { enabled: Boolean(process.env.PIXABAY_API_KEY), note: 'Add PIXABAY_API_KEY to .env.local to enable Pixabay.' }
        : { enabled: ARCHIVE_SOURCES.includes(source) }
  if (!availability?.enabled) {
    res.status(503).json({ message: availability?.note || `Add ${source.toUpperCase()} credentials to the server environment to enable ${source}.` })
    return false
  }
  return true
}

function clamp(value, min, max, fallback = min) {
  const number = Number(value)
  return Number.isFinite(number) ? Math.min(max, Math.max(min, Math.floor(number))) : fallback
}

function copyRateHeaders(response, res) {
  for (const name of ['x-ratelimit-limit', 'x-ratelimit-remaining', 'x-ratelimit-reset']) {
    if (response.headers[name]) res.set(name, response.headers[name])
  }
}

function sendApiError(error, res) {
  const status = error.response?.status || 502
  const providerName = error.config?.baseURL?.includes('pixabay.com') ? 'Pixabay' : 'Unsplash'
  const bodyMessage = typeof error.response?.data === 'string' ? error.response.data : error.response?.data?.message
  const message = error.response?.data?.errors?.join(' ') || bodyMessage || `Could not reach ${providerName}. Please try again.`
  res.status(status).json({ message })
}

function sendPhotoProviderError(error, source, res) {
  if (source === 'unsplash' || source === 'pixabay') return sendApiError(error, res)
  const status = error.response?.status || error.status || 502
  const apiMessage = error.response?.data?.message || error.response?.data?.error_description || error.response?.data?.error
  const message = typeof apiMessage === 'string' ? apiMessage : error.message || `Could not reach ${source}. Please try again.`
  res.status(status).json({ message })
}
