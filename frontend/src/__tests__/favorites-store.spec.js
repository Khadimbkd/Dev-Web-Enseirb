import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/api/favorites', () => ({
  listFavorites: vi.fn(),
  addFavorite: vi.fn(),
  removeFavorite: vi.fn(),
  updateFavorite: vi.fn(),
}))

import * as favoritesApi from '@/api/favorites'
import { useAuthStore } from '@/stores/auth'
import { useFavoritesStore } from '@/stores/favorites'

describe('store favoris', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('ignore une liste arrivée après la déconnexion', async () => {
    let resolve
    favoritesApi.listFavorites.mockReturnValue(new Promise((r) => (resolve = r)))
    const auth = useAuthStore()
    auth.setTokens({ accessToken: 'acc', refreshToken: 'ref' })
    const favorites = useFavoritesStore()

    const loading = favorites.load()
    favorites.reset()
    resolve([{ id: 1, tmdbId: 603, type: 'movie' }])
    await loading

    expect(favorites.items).toEqual([])
    expect(favorites.status).toBe('idle')
  })
})
