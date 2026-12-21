export interface Photo {
  id: string
  source?: 'unsplash' | 'pixabay' | 'europeana' | 'wikimedia' | 'openverse'
  width: number
  height: number
  color: string
  description: string | null
  alt_description: string | null
  urls: { raw: string; full: string; regular: string; small: string; thumb: string }
  links: { html: string; download_location?: string }
  user: { name: string; username: string; links: { html: string } }
  year?: number | null
  countryCode?: string
  countryName?: string
  sourceCountry?: string
  sourceInstitution?: string
  category?: string
  license?: { label: string; url?: string; status: 'verified' | 'unknown' | 'restricted' }
  rightsWarning?: string
  dominantColor?: string
  tags?: string[]
}

export type PhotoProvider = 'unsplash' | 'pixabay'

export type ArchiveCountryCode = 'UA' | 'PL' | 'CZ' | 'SK' | 'LT' | 'LV' | 'EE' | 'GE' | 'AM' | 'KZ' | 'MD'
export type ArchiveSource = 'europeana' | 'wikimedia' | 'openverse'

export interface ArchiveSearchResponse {
  results: Photo[]
  total: number
  total_pages: number
  sourceStatus: Array<{ source: ArchiveSource; status: 'ok' | 'not_configured' | 'error'; message?: string; count?: number }>
}

export interface PhotoCollection {
  id: string
  name: string
  photoIds: string[]
  createdAt: number
}

export interface SearchResponse {
  results: Photo[]
  total: number
  total_pages: number
}
