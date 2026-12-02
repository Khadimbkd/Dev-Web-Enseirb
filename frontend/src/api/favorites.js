import { api } from './client'

export async function listFavorites() {
  const { data } = await api.get('/me/favorites')
  return data
}

export async function addFavorite({ tmdbId, type, rating, comment }) {
  const body = { tmdbId, type }
  if (rating != null) body.rating = rating
  if (comment) body.comment = comment
  const { data } = await api.post('/me/favorites', body)
  return data
}

export async function updateFavorite(id, changes) {
  const { data } = await api.patch(`/me/favorites/${id}`, changes)
  return data
}

export async function removeFavorite(id) {
  await api.delete(`/me/favorites/${id}`)
}
