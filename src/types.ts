export interface Photo {
  id: string
  source?: 'unsplash' | 'pexels'
  width: number
  height: number
  color: string
  description: string | null
  alt_description: string | null
  urls: { raw: string; full: string; regular: string; small: string; thumb: string }
  links: { html: string; download_location?: string }
  user: { name: string; username: string; links: { html: string } }
}

export type PhotoProvider = 'unsplash' | 'pexels'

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
