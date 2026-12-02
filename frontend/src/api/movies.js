import { api } from './client'

// La route GET /movies/search n'est pas encore implémentée côté backend.
export async function searchMovies(q) {
  const { data } = await api.get('/movies/search', { params: { q } })
  return data
}
