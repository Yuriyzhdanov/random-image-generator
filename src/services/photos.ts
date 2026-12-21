import axios from 'axios'
import type { Photo, PhotoProvider, SearchResponse, SourceAvailability } from '../types'

const http = axios.create({ baseURL: '/api', timeout: 20000 })

http.interceptors.response.use((response) => response, (error) => {
  if (axios.isCancel(error)) return Promise.reject(error)
  const message = error.response?.data?.message || (error.code === 'ECONNABORTED' ? 'The request took too long. Try again.' : 'Could not load photos. Check your connection and try again.')
  return Promise.reject(new Error(message))
})

export const photosApi = {
  async sources() {
    const { data } = await http.get<SourceAvailability>('/sources')
    return data
  },
  async latest(page = 1, source: PhotoProvider = 'unsplash', signal?: AbortSignal) {
    const { data } = await http.get<Photo[] | SearchResponse>('/photos', { params: { page, per_page: 18, source }, signal })
    return data
  },
  async search(query: string, page = 1, orientation = '', color = '', source: PhotoProvider = 'unsplash', signal?: AbortSignal) {
    const { data } = await http.get<SearchResponse>('/search/photos', { params: { query, page, per_page: 18, orientation, color, source }, signal })
    return data
  },
  async random(count = 1, query = '', source: PhotoProvider = 'unsplash', signal?: AbortSignal) {
    const { data } = await http.get<Photo | Photo[]>('/photos/random', { params: { count, query, source }, signal })
    return Array.isArray(data) ? data : [data]
  },
  async trackDownload(downloadLocation: string) {
    await http.post('/track-download', { downloadLocation })
  },
}
