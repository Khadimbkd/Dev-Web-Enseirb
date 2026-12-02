import { api } from './client'

// Chaque favori : { id, tmdbId, type, rating, comment, createdAt }.
export async function listFavorites() {
  const { data } = await api.get('/me/favorites')
  return data
}

// tmdbId doit être un nombre. Erreur 409 (FAVORITE_ALREADY_EXISTS) si le favori existe déjà.
export async function addFavorite({ tmdbId, type, rating, comment }) {
  const { data } = await api.post('/me/favorites', { tmdbId, type, rating, comment })
  return data
}

// Erreur 404 (FAVORITE_NOT_FOUND) si le favori n'existe pas ou n'appartient pas à l'utilisateur.
export async function removeFavorite(id) {
  await api.delete(`/me/favorites/${id}`)
}
