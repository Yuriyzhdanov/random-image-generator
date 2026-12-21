import axios from 'axios'

const http = axios.create({
  timeout: 18000,
  headers: { 'User-Agent': 'FrameStudio/2.1 (photo search; Wikimedia Commons and Openverse API client)' },
})
const cache = new Map()
const CACHE_TTL = 5 * 60 * 1000

export const ARCHIVE_SOURCES = ['openverse', 'wikimedia']

export async function searchArchiveProvider(source, query, page, perPage, orientation = '') {
  const key = JSON.stringify([source, query.trim().toLowerCase(), page, perPage, orientation])
  const cached = cache.get(key)
  if (cached && cached.expires > Date.now()) return cached.value
  const value = source === 'openverse'
    ? await searchOpenverse(query, page, perPage, orientation)
    : source === 'wikimedia'
      ? await searchWikimedia(query, page, perPage, orientation)
      : (() => { throw Object.assign(new Error('Unknown archive provider.'), { status: 400 }) })()
  cache.set(key, { value, expires: Date.now() + CACHE_TTL })
  for (const [cacheKey, item] of cache) if (item.expires <= Date.now()) cache.delete(cacheKey)
  while (cache.size > 200) cache.delete(cache.keys().next().value)
  return value
}

async function searchOpenverse(query, page, perPage, orientation) {
  const { data } = await http.get('https://api.openverse.org/v1/images/', { params: {
    q: query.trim() || 'photography', page, page_size: Math.min(perPage, 50),
    license: 'cc0,pdm,by,by-sa,by-nc,by-nd,by-nc-sa,by-nc-nd',
    aspect_ratio: orientation === 'landscape' ? 'wide' : orientation === 'portrait' ? 'tall' : undefined,
  } })
  const results = (data.results || []).map(item => {
    const thumbnail = item.thumbnail || item.url
    const license = String(item.license || '').toUpperCase()
    return normalize({
      id: `openverse-${item.id}`, source: 'openverse', title: item.title || 'Untitled open image', thumbnail,
      original: item.url || thumbnail, pageUrl: item.foreign_landing_url || item.detail_url,
      author: item.creator || 'Unknown creator', authorUrl: item.creator_url || item.foreign_landing_url || item.detail_url,
      width: item.width, height: item.height, license: license || 'Usage terms unknown', licenseUrl: item.license_url,
      licenseStatus: license ? 'verified' : 'unknown',
    })
  }).filter(Boolean)
  return { results: filterOrientation(results, orientation), total: Number(data.result_count) || results.length, total_pages: Math.min(Number(data.page_count) || page, 100) }
}

async function searchWikimedia(query, page, perPage, orientation) {
  const common = { format: 'json', formatversion: 2, origin: '*' }
  const params = {
    ...common, action: 'query', list: 'search', srnamespace: 6, srsearch: query.trim() || 'photograph',
    srlimit: Math.min(perPage, 50), sroffset: (page - 1) * Math.min(perPage, 50), srinfo: 'totalhits',
  }
  let search = await http.get('https://commons.wikimedia.org/w/api.php', { params })
  if (search.data.error?.code === 'cirrussearch-too-busy') {
    await new Promise(resolve => setTimeout(resolve, 450))
    search = await http.get('https://commons.wikimedia.org/w/api.php', { params })
  }
  if (search.data.error) throw new Error(search.data.error.info || 'Wikimedia Commons search failed.')
  const hits = search.data.query?.search || []
  if (!hits.length) return { results: [], total: 0, total_pages: page }
  const details = await http.get('https://commons.wikimedia.org/w/api.php', { params: {
    ...common, action: 'query', titles: hits.map(hit => hit.title).join('|'), prop: 'imageinfo',
    iiprop: 'url|extmetadata|size', iiurlwidth: 960,
  } })
  if (details.data.error) throw new Error(details.data.error.info || 'Wikimedia Commons metadata request failed.')
  const pages = details.data.query?.pages || []
  const byTitle = new Map(pages.map(item => [item.title, item]))
  const results = hits.map(hit => {
    const pageItem = byTitle.get(hit.title)
    const info = pageItem?.imageinfo?.[0]
    if (!info?.thumburl && !info?.url) return null
    const meta = info.extmetadata || {}
    const artist = stripHtml(meta.Artist?.value) || 'Unknown creator'
    const rights = stripHtml(meta.LicenseShortName?.value)
    const title = stripHtml(meta.ObjectName?.value) || hit.title.replace(/^File:/, '')
    const licenseStatus = rights ? (/all rights reserved|copyrighted/i.test(rights) ? 'restricted' : 'verified') : 'unknown'
    return normalize({
      id: `wikimedia-${pageItem.pageid}`, source: 'wikimedia', title, thumbnail: info.thumburl || info.url,
      original: info.url, pageUrl: info.descriptionurl || `https://commons.wikimedia.org/wiki/${encodeURIComponent(hit.title)}`,
      author: artist, authorUrl: info.descriptionurl, width: info.width, height: info.height,
      license: rights || 'Usage terms unknown', licenseUrl: stripHtml(meta.LicenseUrl?.value), licenseStatus,
    })
  }).filter(Boolean)
  const total = Number(search.data.query?.searchinfo?.totalhits) || results.length
  return { results: filterOrientation(results, orientation), total, total_pages: Math.max(page, Math.ceil(total / Math.min(perPage, 50))) }
}

function normalize(item) {
  if (!item.thumbnail || !item.pageUrl) return null
  const width = Number(item.width) || 1200
  const height = Number(item.height) || 800
  return {
    id: item.id, source: item.source, width, height, color: '#e9e9e6', description: item.title, alt_description: item.title,
    urls: { raw: item.original || item.thumbnail, full: item.original || item.thumbnail, regular: item.original || item.thumbnail, small: item.thumbnail, thumb: item.thumbnail },
    links: { html: item.pageUrl }, user: { name: item.author, username: item.author, links: { html: item.authorUrl || item.pageUrl } },
    license: { label: item.license, url: item.licenseUrl || undefined, status: item.licenseStatus },
    rightsWarning: item.licenseStatus !== 'verified' ? 'Reuse terms are unclear or restricted. Check the source page before reuse.' : undefined,
  }
}

function filterOrientation(results, orientation) {
  if (!orientation) return results
  return results.filter(photo => orientation === 'squarish'
    ? Math.abs(photo.width - photo.height) / Math.max(photo.width, photo.height) < 0.12
    : orientation === 'landscape' ? photo.width > photo.height : photo.height > photo.width)
}

function stripHtml(value) { return String(value || '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim() }
