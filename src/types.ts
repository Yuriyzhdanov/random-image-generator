export interface Photo {
  id: string
  source?: PhotoSource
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
  license?: { label: string; url?: string; status: 'verified' | 'unknown' | 'restricted' }
  rightsWarning?: string
  dominantColor?: string
  tags?: string[]
}

export type PhotoSource = 'unsplash' | 'pixabay' | 'wikimedia' | 'openverse' | 'europeana'
export type PhotoProvider = 'all' | 'unsplash' | 'pixabay' | 'wikimedia' | 'openverse'
export type SourceAvailability = Record<PhotoProvider, { enabled: boolean; note?: string }>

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
  sourceStatus?: Array<{ source: PhotoSource; status: 'ok' | 'error'; count?: number; message?: string }>
}
