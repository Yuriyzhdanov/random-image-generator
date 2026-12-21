import axios from 'axios'

const countries = {
  UA: { name: 'Ukraine', aliases: ['Ukraine', 'Ukrainian', 'Україна', 'Украина'] },
  PL: { name: 'Poland', aliases: ['Poland', 'Polish', 'Polska'] },
  CZ: { name: 'Czechia', aliases: ['Czechia', 'Czech Republic', 'Czech'] },
  SK: { name: 'Slovakia', aliases: ['Slovakia', 'Slovak'] },
  LT: { name: 'Lithuania', aliases: ['Lithuania', 'Lithuanian'] },
  LV: { name: 'Latvia', aliases: ['Latvia', 'Latvian'] },
  EE: { name: 'Estonia', aliases: ['Estonia', 'Estonian'] },
  GE: { name: 'Georgia', aliases: ['Georgia', 'Georgian'] },
  AM: { name: 'Armenia', aliases: ['Armenia', 'Armenian'] },
  KZ: { name: 'Kazakhstan', aliases: ['Kazakhstan', 'Kazakh'] },
  MD: { name: 'Moldova', aliases: ['Moldova', 'Moldovan'] },
}
const allowedSources = new Set(['europeana', 'wikimedia', 'openverse'])
const client = axios.create({ timeout: 18000, headers: { 'User-Agent': 'FrameStudio/2.0 (Eastern Europe Photography; contact: app operator)' } })

export async function searchEasternEurope({ country, query = '', page = 1, perPage = 18, sources = ['europeana', 'wikimedia', 'openverse'], era = '', category = '', orientation = '', color = '' }) {
  if (!countries[country]) throw Object.assign(new Error('Select a supported country.'), { status: 400 })
  const selected = sources.filter(source => allowedSources.has(source))
  const status = []
  const calls = selected.map(async source => {
    try {
      if (source === 'europeana' && !process.env.EUROPEANA_API_KEY) {
        status.push({ source, status: 'not_configured', message: 'Add EUROPEANA_API_KEY on the server.' }); return []
      }
      const results = source === 'europeana'
        ? await europeana(country, query, page, perPage)
        : source === 'wikimedia'
          ? await wikimedia(country, query, page, perPage)
          : await openverse(country, query, page, perPage)
      status.push({ source, status: 'ok', count: results.length })
      return results
    } catch (error) {
      status.push({ source, status: 'error', message: error.response?.status === 429 ? 'Source rate limit reached.' : 'Source temporarily unavailable.' })
      return []
    }
  })
  const batches = await Promise.all(calls)
  const phrase = [countries[country].name, query, category].filter(Boolean).join(' ').toLowerCase()
  let results = batches.flat().filter(item => item.countryCode === country && !isRussian(item))
  if (phrase) results = results.filter(item => phrase.split(/\s+/).some(word => item._search?.includes(word)) || item.countryCode === country)
  if (era) results = results.filter(item => eraMatches(item.year, era))
  if (orientation) results = results.filter(item => orientation === 'square' ? Math.abs(item.width - item.height) / Math.max(item.width, item.height) < 0.12 : orientation === 'landscape' ? item.width > item.height : item.height > item.width)
  if (category) results = results.filter(item => `${item.category || ''} ${item.description || ''} ${item.tags?.join(' ') || ''}`.toLowerCase().includes(category.toLowerCase()))
  if (color) results = results.filter(item => colorMatches(item, color))
  const hasMore = batches.some(batch => batch.length >= perPage)
  results = results.map(({ _search, _origin, ...item }) => item)
  return { results: results.slice(0, perPage), total: results.length, total_pages: hasMore ? page + 1 : page, sourceStatus: status }
}

async function europeana(country, query, page, perPage) {
  const q = [`COUNTRY:${country}`, query].filter(Boolean).join(' AND ')
  const { data } = await client.get('https://api.europeana.eu/record/v2/search.json', { params: { wskey: process.env.EUROPEANA_API_KEY, query: q, reusability: 'open', profile: 'rich', rows: perPage, start: (page - 1) * perPage } })
  return (data.items || []).map(item => {
    const rights = first(item.edmRights)
    const image = first(item.edmPreview) || first(item.edmIsShownBy)
    const provider = first(item.dataProvider) || first(item.provider) || ''
    const creator = first(item.dcCreator) || 'Unknown creator'
    const year = parseYear(first(item.year) || first(item.year_estimate) || '')
    return normalize({ id: `europeana-${item.id}`, source: 'europeana', country, title: first(item.title) || 'Untitled archival image', image, sourceUrl: `https://www.europeana.eu/item${item.id}`, creator, year, institution: provider, origin: `${provider} ${first(item.country) || ''}`, license: rights, licenseUrl: rights, width: 900, height: 650, tags: item.type ? [item.type] : [], search: `${provider} ${first(item.title)} ${creator}` })
  }).filter(Boolean)
}

async function wikimedia(country, query, page, perPage) {
  const countryText = countries[country].aliases[0]
  const { data } = await client.get('https://commons.wikimedia.org/w/api.php', { params: { action: 'query', generator: 'search', gsrsearch: `${countryText} ${query}`.trim(), gsrnamespace: 6, gsrlimit: perPage, gsroffset: (page - 1) * perPage, prop: 'imageinfo', iiprop: 'url|extmetadata|size', iiurlwidth: 900, format: 'json', origin: '*' } })
  return Object.values(data.query?.pages || {}).map(item => {
    const info = item.imageinfo?.[0]
    const meta = info?.extmetadata || {}
    const license = clean(meta.LicenseShortName?.value)
    const artist = clean(meta.Artist?.value) || 'Unknown creator'
    const source = clean(meta.Source?.value) || ''
    const title = String(item.title || '').replace(/^File:/, '')
    return normalize({ id: `wikimedia-${item.pageid}`, source: 'wikimedia', country, title, image: info?.thumburl || info?.url, sourceUrl: info?.descriptionurl || `https://commons.wikimedia.org/wiki/${encodeURIComponent(item.title)}`, creator: artist, year: parseYear(clean(meta.DateTimeOriginal?.value) || clean(meta.DateTime?.value)), institution: 'Wikimedia Commons', origin: source, license, licenseUrl: clean(meta.LicenseUrl?.value), width: info?.width, height: info?.height, tags: [], search: `${title} ${artist} ${source}` })
  }).filter(Boolean)
}

async function openverse(country, query, page, perPage) {
  const headers = {}
  if (process.env.OPENVERSE_CLIENT_ID && process.env.OPENVERSE_CLIENT_SECRET) {
    const token = await openverseToken()
    headers.Authorization = `Bearer ${token}`
  }
  const { data } = await client.get('https://api.openverse.org/v1/images/', { headers, params: { q: [countries[country].name, query].filter(Boolean).join(' '), page, page_size: perPage, license: 'cc0,pdm,by,by-sa,by-nc,by-nd,by-nc-sa,by-nc-nd' } })
  return (data.results || []).map(item => normalize({ id: `openverse-${item.id}`, source: 'openverse', country, title: item.title || 'Untitled image', image: item.thumbnail || item.url, sourceUrl: item.foreign_landing_url || item.detail_url, creator: item.creator || 'Unknown creator', year: parseYear(item.date_created), institution: item.source || item.provider || 'Openverse', origin: item.source || item.provider || '', license: item.license ? String(item.license).toUpperCase() : '', licenseUrl: item.license_url, width: item.width, height: item.height, tags: (item.tags || []).map(tag => tag.name).slice(0, 8), search: `${item.title} ${item.creator} ${item.source} ${(item.tags || []).map(tag => tag.name).join(' ')}` })).filter(Boolean)
}

let tokenCache
async function openverseToken() {
  if (tokenCache && tokenCache.expires > Date.now() + 60000) return tokenCache.token
  const params = new URLSearchParams({ grant_type: 'client_credentials', client_id: process.env.OPENVERSE_CLIENT_ID, client_secret: process.env.OPENVERSE_CLIENT_SECRET })
  const { data } = await client.post('https://api.openverse.org/v1/auth_tokens/token/', params, { headers: { 'Content-Type': 'application/x-www-form-urlencoded' } })
  tokenCache = { token: data.access_token, expires: Date.now() + Number(data.expires_in || 3600) * 1000 }
  return tokenCache.token
}

function normalize(item) {
  if (!item.image || !item.sourceUrl) return null
  const rights = String(item.license || '').trim()
  const status = !rights ? 'unknown' : /copyright|all rights reserved|restricted/i.test(rights) ? 'restricted' : 'verified'
  return { id: item.id, source: item.source, width: Number(item.width) || 900, height: Number(item.height) || 650, color: '#e8e5de', description: item.title, alt_description: item.title, urls: { raw: item.image, full: item.image, regular: item.image, small: item.image, thumb: item.image }, links: { html: item.sourceUrl }, user: { name: item.creator, username: item.creator, links: { html: item.sourceUrl } }, year: item.year, countryCode: item.country, countryName: countries[item.country].name, sourceCountry: countries[item.country].name, sourceInstitution: item.institution || item.source, category: item.tags?.[0], license: { label: rights || 'Usage terms not provided', url: item.licenseUrl, status }, rightsWarning: status === 'unknown' ? 'License details are not available from this record.' : status === 'restricted' ? 'This record may have restricted reuse terms.' : undefined, tags: item.tags || [], _origin: item.origin || '', _search: `${item.search || ''} ${item.title}`.toLowerCase() }
}
function isRussian(item) { return /russia|russian federation|росси|россий|\.ru\b|(?:^|[\s,])RU(?:$|[\s,])/i.test(`${item._origin} ${item.sourceInstitution} ${item.links.html}`) }
function eraMatches(year, era) { if (era === 'undated') return !year; if (!year) return false; if (era === 'pre-1900') return year < 1900; if (era === '1900-1945') return year >= 1900 && year <= 1945; if (era === '1946-1989') return year >= 1946 && year <= 1989; if (era === '1990-present') return year >= 1990; return true }
function colorMatches(item, color) { const text = `${item.description} ${item.category} ${(item.tags || []).join(' ')}`.toLowerCase(); const words = { monochrome: /black.?and.?white|monochrome|grayscale|b&w/, warm: /warm|sepia|sunset|red|orange|yellow/, cool: /blue|cyan|winter|cool/, green: /green|forest|foliage/ }; return words[color]?.test(text) || false }
function parseYear(value) { const match = String(value || '').match(/(?:1[0-9]{3}|20[0-2][0-9])/); return match ? Number(match[0]) : null }
function first(value) { return Array.isArray(value) ? value[0] : value }
function clean(value) { return String(value || '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim() }
