import { api } from './client'

// Renvoie { accessToken } (et refreshToken quand le backend le fournira).
export async function login(email, password) {
  const { data } = await api.post('/auth/login', { email, password })
  return data
}

// Renvoie { id, email, createdAt } : l'inscription ne connecte pas l'utilisateur.
export async function register(email, password) {
  const { data } = await api.post('/auth/register', { email, password })
  return data
}
