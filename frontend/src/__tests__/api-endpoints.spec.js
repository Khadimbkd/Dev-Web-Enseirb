import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@/api/client', () => ({
  api: { get: vi.fn(), post: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}))

import { api } from '@/api/client'
import * as authApi from '@/api/auth'
import * as favoritesApi from '@/api/favorites'
import * as moviesApi from '@/api/movies'

beforeEach(() => {
  vi.clearAllMocks()
})

describe('api/auth', () => {
  it('envoie les identifiants à /auth/login et renvoie les jetons', async () => {
    api.post.mockResolvedValue({ data: { accessToken: 'a', refreshToken: 'r' } })
    const tokens = await authApi.login('a@b.fr', 'secret123')
    expect(api.post).toHaveBeenCalledWith('/auth/login', { email: 'a@b.fr', password: 'secret123' })
    expect(tokens).toEqual({ accessToken: 'a', refreshToken: 'r' })
  })

  it('envoie les identifiants à /auth/register', async () => {
    api.post.mockResolvedValue({ data: { id: 1, email: 'a@b.fr' } })
    const user = await authApi.register('a@b.fr', 'secret123')
    expect(api.post).toHaveBeenCalledWith('/auth/register', {
      email: 'a@b.fr',
      password: 'secret123',
    })
    expect(user).toEqual({ id: 1, email: 'a@b.fr' })
  })
})

describe('api/favorites', () => {
  it('liste les favoris', async () => {
    api.get.mockResolvedValue({ data: [{ id: 1 }] })
    expect(await favoritesApi.listFavorites()).toEqual([{ id: 1 }])
    expect(api.get).toHaveBeenCalledWith('/me/favorites')
  })

  it('n’envoie que tmdbId et type quand il n’y a ni note ni commentaire', async () => {
    api.post.mockResolvedValue({ data: { id: 5 } })
    await favoritesApi.addFavorite({ tmdbId: 603, type: 'movie', rating: undefined, comment: '' })
    expect(api.post).toHaveBeenCalledWith('/me/favorites', { tmdbId: 603, type: 'movie' })
  })

  it('ajoute la note et le commentaire quand ils existent, même une note à 0', async () => {
    api.post.mockResolvedValue({ data: { id: 5 } })
    await favoritesApi.addFavorite({ tmdbId: 603, type: 'tv', rating: 4, comment: 'Culte' })
    expect(api.post).toHaveBeenCalledWith('/me/favorites', {
      tmdbId: 603,
      type: 'tv',
      rating: 4,
      comment: 'Culte',
    })
  })

  it('modifie un favori avec PATCH', async () => {
    api.patch.mockResolvedValue({ data: { id: 5, rating: 3 } })
    expect(await favoritesApi.updateFavorite(5, { rating: 3 })).toEqual({ id: 5, rating: 3 })
    expect(api.patch).toHaveBeenCalledWith('/me/favorites/5', { rating: 3 })
  })

  it('supprime un favori avec DELETE', async () => {
    api.delete.mockResolvedValue({})
    await favoritesApi.removeFavorite(5)
    expect(api.delete).toHaveBeenCalledWith('/me/favorites/5')
  })
})

describe('api/movies', () => {
  it('cherche avec le paramètre q et transmet le signal d’annulation', async () => {
    api.get.mockResolvedValue({ data: [{ tmdbId: 603 }] })
    const controller = new AbortController()
    const results = await moviesApi.searchMedia('matrix', { signal: controller.signal })
    expect(api.get).toHaveBeenCalledWith('/movies/search', {
      params: { q: 'matrix' },
      signal: controller.signal,
    })
    expect(results).toEqual([{ tmdbId: 603 }])
  })

  it('cherche sans options', async () => {
    api.get.mockResolvedValue({ data: [] })
    await moviesApi.searchMedia('dune')
    expect(api.get).toHaveBeenCalledWith('/movies/search', { params: { q: 'dune' }, signal: undefined })
  })

  it('charge la fiche d’une œuvre', async () => {
    api.get.mockResolvedValue({ data: { tmdbId: 603 } })
    expect(await moviesApi.getMediaDetails('movie', 603)).toEqual({ tmdbId: 603 })
    expect(api.get).toHaveBeenCalledWith('/movies/movie/603')
  })
})
