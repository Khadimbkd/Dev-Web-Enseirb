import { api } from './client'

export async function searchMedia(q, { signal } = {}) {
  const { data } = await api.get('/movies/search', { params: { q }, signal })
  return data
}

export async function getMediaDetails(type, tmdbId) {
  const { data } = await api.get(`/movies/${type}/${tmdbId}`)
  return data
}
