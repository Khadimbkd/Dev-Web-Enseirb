import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { nextTick } from 'vue'
import { apiError } from './helpers'

vi.mock('@/api/favorites', () => ({
  listFavorites: vi.fn(),
  addFavorite: vi.fn(),
  removeFavorite: vi.fn(),
  updateFavorite: vi.fn(),
}))

import * as favoritesApi from '@/api/favorites'
import { useAuthStore } from '@/stores/auth'
import { useFavoritesStore } from '@/stores/favorites'

const matrix = { id: 1, tmdbId: 603, type: 'movie', rating: null, comment: null }
const inception = { id: 2, tmdbId: 27205, type: 'movie', rating: 5, comment: null }

function loggedInStore() {
  const auth = useAuthStore()
  auth.setTokens({ accessToken: 'acc', refreshToken: 'ref' })
  auth.email = 'alice@example.org'
  return { auth, favorites: useFavoritesStore() }
}

describe('store favoris : chargement', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('ne charge rien sans session', async () => {
    const favorites = useFavoritesStore()
    expect(await favorites.load()).toEqual([])
    expect(favoritesApi.listFavorites).not.toHaveBeenCalled()
  })

  it('charge la liste puis la garde en mémoire', async () => {
    favoritesApi.listFavorites.mockResolvedValue([matrix, inception])
    const { favorites } = loggedInStore()

    await favorites.load()
    await favorites.load()

    expect(favorites.status).toBe('ready')
    expect(favorites.count).toBe(2)
    expect(favoritesApi.listFavorites).toHaveBeenCalledTimes(1)
  })

  it('recharge si on le demande, et partage les appels simultanés', async () => {
    favoritesApi.listFavorites.mockResolvedValue([matrix])
    const { favorites } = loggedInStore()
    await favorites.load()

    const [a, b] = [favorites.load({ force: true }), favorites.load({ force: true })]
    await Promise.all([a, b])

    expect(favoritesApi.listFavorites).toHaveBeenCalledTimes(2)
  })

  it('mémorise l’erreur de chargement et la propage', async () => {
    const failure = apiError('INTERNAL_ERROR', 500)
    favoritesApi.listFavorites.mockRejectedValue(failure)
    const { favorites } = loggedInStore()

    await expect(favorites.load()).rejects.toBe(failure)

    expect(favorites.status).toBe('error')
    expect(favorites.error).toEqual(failure)
  })

  it('retrouve un favori par type et identifiant, même passé en texte', async () => {
    favoritesApi.listFavorites.mockResolvedValue([matrix])
    const { favorites } = loggedInStore()
    await favorites.load()

    expect(favorites.find('movie', '603')).toEqual(matrix)
    expect(favorites.find('tv', 603)).toBeNull()
  })
})

describe('store favoris : ajout, modification, retrait', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('ajoute un favori en tête de liste, avec un identifiant numérique', async () => {
    favoritesApi.addFavorite.mockResolvedValue(inception)
    const { favorites } = loggedInStore()
    favorites.items = [matrix]

    const added = await favorites.add({ tmdbId: '27205', type: 'movie' })

    expect(added).toEqual(inception)
    expect(favorites.items.map((f) => f.id)).toEqual([2, 1])
    expect(favoritesApi.addFavorite).toHaveBeenCalledWith({
      tmdbId: 27205,
      type: 'movie',
      rating: undefined,
      comment: undefined,
    })
  })

  it('traite un doublon comme un succès : recharge et renvoie le favori existant', async () => {
    favoritesApi.addFavorite.mockRejectedValue(apiError('FAVORITE_ALREADY_EXISTS', 409))
    favoritesApi.listFavorites.mockResolvedValue([matrix])
    const { favorites } = loggedInStore()

    const result = await favorites.add({ tmdbId: 603, type: 'movie' })

    expect(result).toEqual(matrix)
    expect(favoritesApi.listFavorites).toHaveBeenCalledTimes(1)
  })

  it('propage les autres erreurs d’ajout', async () => {
    const failure = apiError('INTERNAL_ERROR', 500)
    favoritesApi.addFavorite.mockRejectedValue(failure)
    const { favorites } = loggedInStore()

    await expect(favorites.add({ tmdbId: 603, type: 'movie' })).rejects.toBe(failure)
    expect(favorites.items).toEqual([])
  })

  it('remplace un favori modifié', async () => {
    favoritesApi.updateFavorite.mockResolvedValue({ ...matrix, rating: 4 })
    const { favorites } = loggedInStore()
    favorites.items = [matrix, inception]

    const updated = await favorites.update(1, { rating: 4 })

    expect(updated.rating).toBe(4)
    expect(favorites.items[0].rating).toBe(4)
    expect(favorites.items[1]).toEqual(inception)
  })

  it('retire un favori tout de suite, puis confirme auprès du serveur', async () => {
    favoritesApi.removeFavorite.mockResolvedValue()
    const { favorites } = loggedInStore()
    favorites.items = [matrix, inception]

    const removed = await favorites.remove(1)

    expect(removed).toEqual(matrix)
    expect(favorites.items).toEqual([inception])
    expect(favoritesApi.removeFavorite).toHaveBeenCalledWith(1)
  })

  it('remet le favori à sa place si le serveur refuse le retrait', async () => {
    const failure = apiError('INTERNAL_ERROR', 500)
    favoritesApi.removeFavorite.mockRejectedValue(failure)
    const { favorites } = loggedInStore()
    favorites.items = [matrix, inception]

    await expect(favorites.remove(2)).rejects.toBe(failure)

    expect(favorites.items.map((f) => f.id)).toEqual([1, 2])
  })

  it('considère comme retiré un favori déjà supprimé côté serveur', async () => {
    favoritesApi.removeFavorite.mockRejectedValue(apiError('FAVORITE_NOT_FOUND', 404))
    const { favorites } = loggedInStore()
    favorites.items = [matrix]

    expect(await favorites.remove(1)).toEqual(matrix)
    expect(favorites.items).toEqual([])
  })

  it('ignore le retrait d’un favori inconnu', async () => {
    const { favorites } = loggedInStore()
    expect(await favorites.remove(99)).toBeNull()
    expect(favoritesApi.removeFavorite).not.toHaveBeenCalled()
  })
})

describe('store favoris : session', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('se vide à la déconnexion', async () => {
    favoritesApi.listFavorites.mockResolvedValue([matrix])
    const { auth, favorites } = loggedInStore()
    await favorites.load()

    auth.logout()
    await nextTick()

    expect(favorites.items).toEqual([])
    expect(favorites.status).toBe('idle')
    expect(favorites.error).toBeNull()
  })

  it('recharge la liste quand un autre compte se connecte', async () => {
    favoritesApi.listFavorites.mockResolvedValueOnce([matrix]).mockResolvedValueOnce([inception])
    const { auth, favorites } = loggedInStore()
    await favorites.load()

    auth.email = 'bob@example.org'
    await nextTick()
    await vi.waitFor(() => expect(favorites.items).toEqual([inception]))

    expect(favoritesApi.listFavorites).toHaveBeenCalledTimes(2)
  })
})
