import dotenv from 'dotenv'
import express from 'express'
import axios from 'axios'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const app = express()
dotenv.config({ path: ['.env.local', '.env'] })
const port = Number(process.env.PORT || 4174)
const host = process.env.HOST || (process.env.NODE_ENV === 'production' ? '0.0.0.0' : '127.0.0.1')
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const api = axios.create({
  baseURL: 'https://api.unsplash.com',
  timeout: 15000,
  headers: process.env.UNSPLASH_ACCESS_KEY
    ? { Authorization: `Client-ID ${process.env.UNSPLASH_ACCESS_KEY}` }
    : {},
})
const pexels = axios.create({
  baseURL: 'https://api.pexels.com/v1',
  timeout: 15000,
  headers: process.env.PEXELS_API_KEY ? { Authorization: process.env.PEXELS_API_KEY } : {},
})

app.use(express.json({ limit: '32kb' }))

app.get('/api/photos', async (req, res) => {
  if (!requireProvider(req, res)) return
  try {
    if (provider(req) === 'pexels') {
      const response = await pexels.get('/curated', { params: { page: clamp(req.query.page, 1, 1000), per_page: clamp(req.query.per_page, 1, 80, 18) } })
      copyRateHeaders(response, res, true)
      return res.json(response.data.photos.map(normalizePexelsPhoto))
    }
    const response = await api.get('/photos', {
      params: {
        page: clamp(req.query.page, 1, 1000),
        per_page: clamp(req.query.per_page, 1, 30, 18),
        order_by: req.query.order_by === 'oldest' ? 'oldest' : 'latest',
      },
    })
    copyRateHeaders(response, res)
    res.json(response.data.map(normalizeUnsplashPhoto))
  } catch (error) { sendApiError(error, res) }
})

app.get('/api/search/photos', async (req, res) => {
  if (!requireProvider(req, res)) return
  const query = String(req.query.query || '').trim().slice(0, 120)
  if (!query) return res.status(400).json({ message: 'Enter a search term.' })
  try {
    if (provider(req) === 'pexels') {
      const response = await pexels.get('/search', {
        params: {
          query,
          page: clamp(req.query.page, 1, 1000),
          per_page: clamp(req.query.per_page, 1, 80, 18),
          orientation: req.query.orientation === 'squarish' ? 'square' : req.query.orientation,
          color: normalizePexelsColor(String(req.query.color || '')),
          locale: 'en-US',
        },
      })
      copyRateHeaders(response, res, true)
      return res.json({ results: response.data.photos.map(normalizePexelsPhoto), total: response.data.total_results, total_pages: Math.ceil(response.data.total_results / response.data.per_page) })
    }
    const response = await api.get('/search/photos', {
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
  } catch (error) { sendApiError(error, res) }
})

app.get('/api/photos/random', async (req, res) => {
  if (!requireProvider(req, res)) return
  try {
    if (provider(req) === 'pexels') {
      const count = clamp(req.query.count, 1, 8, 1)
      const query = String(req.query.query || '').trim().slice(0, 120)
      const orientation = req.query.orientation === 'squarish' ? 'square' : req.query.orientation
      const response = query
        ? await pexels.get('/search', { params: { query, per_page: 80, orientation, color: normalizePexelsColor(String(req.query.color || '')) } })
        : await pexels.get('/curated', { params: { per_page: 80 } })
      copyRateHeaders(response, res, true)
      const candidates = response.data.photos.map(normalizePexelsPhoto)
      for (let index = candidates.length - 1; index > 0; index--) {
        const randomIndex = Math.floor(Math.random() * (index + 1))
        ;[candidates[index], candidates[randomIndex]] = [candidates[randomIndex], candidates[index]]
      }
      return res.json(candidates.slice(0, count))
    }
    const response = await api.get('/photos/random', {
      params: {
        count: clamp(req.query.count, 1, 8, 1),
        query: String(req.query.query || '').trim().slice(0, 120) || undefined,
        orientation: ['landscape', 'portrait', 'squarish'].includes(String(req.query.orientation)) ? req.query.orientation : undefined,
        content_filter: 'high',
      },
    })
    copyRateHeaders(response, res)
    res.json((Array.isArray(response.data) ? response.data : [response.data]).map(normalizeUnsplashPhoto))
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
    const response = await api.get(`${url.pathname}${url.search}`)
    res.json({ ok: response.status >= 200 && response.status < 300 })
  } catch (error) { sendApiError(error, res) }
})

if (process.env.NODE_ENV === 'production') {
  app.use(express.static(path.join(root, 'dist')))
  app.get('*', (_req, res) => res.sendFile(path.join(root, 'dist', 'index.html')))
}

app.listen(port, host, () => console.log(`Frame API listening on http://${host}:${port}`))

function clamp(value, min, max, fallback = min) {
  const number = Number(value)
  return Number.isFinite(number) ? Math.min(max, Math.max(min, Math.floor(number))) : fallback
}

function copyRateHeaders(response, res, isPexels = false) {
  const names = isPexels
    ? ['x-ratelimit-limit', 'x-ratelimit-remaining', 'x-ratelimit-reset']
    : ['x-ratelimit-limit', 'x-ratelimit-remaining']
  for (const name of names) {
    if (response.headers[name]) res.set(name, response.headers[name])
  }
}

function provider(req) { return req.query.source === 'pexels' ? 'pexels' : 'unsplash' }

function requireProvider(req, res) {
  const source = provider(req)
  if (source === 'pexels' && !process.env.PEXELS_API_KEY) {
    res.status(503).json({ message: 'Add PEXELS_API_KEY to .env.local to enable Pexels.' })
    return false
  }
  if (source === 'unsplash' && !process.env.UNSPLASH_ACCESS_KEY) {
    res.status(503).json({ message: 'Add UNSPLASH_ACCESS_KEY to .env.local to enable Unsplash.' })
    return false
  }
  return true
}

function normalizePexelsColor(color) {
  if (!color) return undefined
  return ({ black_and_white: 'gray', teal: 'turquoise', purple: 'violet', magenta: 'pink' })[color] || color
}

function normalizePexelsPhoto(photo) {
  return {
    id: `pexels-${photo.id}`,
    source: 'pexels',
    width: photo.width,
    height: photo.height,
    color: photo.avg_color || '#e8e5de',
    description: null,
    alt_description: photo.alt || null,
    urls: {
      raw: photo.src.original,
      full: photo.src.original,
      regular: photo.src.large2x || photo.src.large,
      small: photo.src.medium,
      thumb: photo.src.tiny || photo.src.small,
    },
    links: { html: photo.url },
    user: { name: photo.photographer, username: photo.photographer_url.split('/').filter(Boolean).pop() || photo.photographer, links: { html: photo.photographer_url } },
  }
}

function normalizeUnsplashPhoto(photo) { return { ...photo, source: 'unsplash' } }

function sendApiError(error, res) {
  const status = error.response?.status || 502
  const providerName = error.config?.baseURL?.includes('pexels.com') ? 'Pexels' : 'Unsplash'
  const providerMessage = typeof error.response?.data?.error === 'string' ? error.response.data.error : undefined
  const message = error.response?.data?.errors?.join(' ') || error.response?.data?.message || providerMessage || `Could not reach ${providerName}. Please try again.`
  res.status(status).json({ message })
}
