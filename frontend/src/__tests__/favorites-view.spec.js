import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { apiError, memoryStorage, mountApp, plain } from './helpers'

vi.mock('@/api/movies', () => ({ searchMedia: vi.fn(), getMediaDetails: vi.fn() }))
vi.mock('@/api/favorites', () => ({
  listFavorites: vi.fn(),
  addFavorite: vi.fn(),
  removeFavorite: vi.fn(),
  updateFavorite: vi.fn(),
}))

import { getMediaDetails } from '@/api/movies'
import * as favoritesApi from '@/api/favorites'
import FavoritesView from '@/views/FavoritesView.vue'
import { useAuthStore } from '@/stores/auth'

const matrix = { id: 1, tmdbId: 603, type: 'movie', rating: 5, comment: null, createdAt: '2026-01-01T10:00:00Z' }
const breaking = { id: 2, tmdbId: 1396, type: 'tv', rating: 3, comment: 'Top', createdAt: '2026-02-01T10:00:00Z' }
const inception = { id: 3, tmdbId: 27205, type: 'movie', rating: null, comment: null, createdAt: '2026-03-01T10:00:00Z' }

const titles = { 603: 'Matrix', 1396: 'Breaking Bad', 27205: 'Inception' }

const logIn = (pinia) => useAuthStore(pinia).setTokens({ accessToken: 'acc' })
const mountFavorites = () => mountApp(FavoritesView, { route: '/favoris', setup: logIn })
const shownTitles = (wrapper) => wrapper.findAll('.ticket__title').map((t) => t.text())

beforeEach(() => {
  vi.clearAllMocks()
  vi.stubGlobal('localStorage', memoryStorage())
  favoritesApi.listFavorites.mockResolvedValue([matrix, breaking, inception])
  getMediaDetails.mockImplementation(async (type, tmdbId) => ({
    tmdbId,
    type,
    title: titles[tmdbId],
    posterPath: null,
    releaseDate: '2000-01-01',
    runtime: 100,
    seasons: type === 'tv' ? 5 : null,
    genres: [],
  }))
})

afterEach(() => {
  vi.useRealTimers()
  document.body.innerHTML = ''
})

describe('FavoritesView : états', () => {
  it('affiche des billets fantômes pendant le chargement', async () => {
    favoritesApi.listFavorites.mockReturnValue(new Promise(() => {}))
    const { wrapper } = await mountFavorites()

    expect(wrapper.findAll('.tickets__skeleton')).toHaveLength(3)
    expect(wrapper.find('.carnet__count').exists()).toBe(false)
  })

  it('affiche l’erreur et permet de recharger', async () => {
    favoritesApi.listFavorites.mockRejectedValueOnce(apiError('INTERNAL_ERROR', 500))
    const { wrapper } = await mountFavorites()
    expect(wrapper.find('[role="alert"]').text()).toContain('serveur')

    await wrapper.find('[role="alert"] button').trigger('click')
    await flushPromises()

    expect(favoritesApi.listFavorites).toHaveBeenCalledTimes(2)
    expect(wrapper.findAll('.ticket')).toHaveLength(3)
  })

  it('invite à chercher une œuvre quand le carnet est vide', async () => {
    favoritesApi.listFavorites.mockResolvedValue([])
    const { wrapper } = await mountFavorites()

    expect(wrapper.find('.empty__title').text()).toBe('Aucun billet dans votre carnet.')
    expect(wrapper.find('.empty a').attributes('href')).toBe('/recherche')
    expect(wrapper.find('.toolbar').exists()).toBe(false)
  })

  it('affiche les billets du plus récent au plus ancien, avec le décompte', async () => {
    const { wrapper } = await mountFavorites()

    expect(shownTitles(wrapper)).toEqual(['Inception', 'Breaking Bad', 'Matrix'])
    expect(plain(wrapper.find('.carnet__count').text())).toBe('3 billets')
    expect(wrapper.findAll('.toolbar__chip-count').map((n) => n.text())).toEqual(['3', '2', '1'])
    expect(wrapper.findAll('.ticket__number').map((n) => n.text().slice(-2))).toEqual(['03', '02', '01'])
  })

  it('garde le billet lisible quand sa fiche est introuvable', async () => {
    getMediaDetails.mockRejectedValue(apiError('TMDB_UNAVAILABLE', 500))
    const { wrapper } = await mountFavorites()

    expect(plain(shownTitles(wrapper)[0])).toBe('Œuvre TMDB n° 27205')
    expect(wrapper.find('.ticket__warning').exists()).toBe(true)
  })
})

describe('FavoritesView : filtres et tris', () => {
  it('filtre par type et affiche les décomptes sur les pastilles', async () => {
    const { wrapper } = await mountFavorites()
    const chips = wrapper.findAll('.toolbar__chip-count').map((c) => c.text())
    expect(chips).toEqual(['3', '2', '1'])

    await wrapper.find('input[value="tv"]').setValue()
    expect(shownTitles(wrapper)).toEqual(['Breaking Bad'])

    await wrapper.find('input[value="movie"]').setValue()
    expect(shownTitles(wrapper)).toEqual(['Inception', 'Matrix'])
  })

  it('propose de tout afficher quand le filtre ne laisse rien', async () => {
    favoritesApi.listFavorites.mockResolvedValue([matrix, inception])
    const { wrapper } = await mountFavorites()

    await wrapper.find('input[value="tv"]').setValue()
    expect(wrapper.find('.carnet__none').text()).toContain('Aucune série')
    expect(wrapper.find('.tickets').exists()).toBe(false)

    await wrapper.find('.carnet__none button').trigger('click')
    expect(shownTitles(wrapper)).toHaveLength(2)
  })

  it('trie par titre puis par note', async () => {
    const { wrapper } = await mountFavorites()

    await wrapper.find('#favorites-sort').setValue('title')
    expect(shownTitles(wrapper)).toEqual(['Breaking Bad', 'Inception', 'Matrix'])

    await wrapper.find('#favorites-sort').setValue('rating')
    expect(shownTitles(wrapper)).toEqual(['Matrix', 'Breaking Bad', 'Inception'])
  })
})

describe('FavoritesView : retrait', () => {
  const removeButtonOf = (wrapper, index) => wrapper.findAll('.ticket__tear')[index]

  it('retire un billet et permet d’annuler', async () => {
    favoritesApi.removeFavorite.mockResolvedValue()
    favoritesApi.addFavorite.mockResolvedValue(inception)
    const { wrapper } = await mountFavorites()

    await removeButtonOf(wrapper, 0).trigger('click')
    await flushPromises()

    expect(favoritesApi.removeFavorite).toHaveBeenCalledWith(3)
    expect(shownTitles(wrapper)).toEqual(['Breaking Bad', 'Matrix'])
    expect(plain(wrapper.find('.carnet__live').text())).toContain('Retiré du carnet : Inception.')

    await wrapper.find('.carnet__live button').trigger('click')
    await flushPromises()

    expect(favoritesApi.addFavorite).toHaveBeenCalledWith(
      expect.objectContaining({ tmdbId: 27205, type: 'movie' }),
    )
    expect(plain(wrapper.find('.carnet__live').text())).toContain('Remis dans le carnet : Inception.')
    expect(shownTitles(wrapper)).toContain('Inception')
  })

  it('retire la possibilité d’annuler après huit secondes', async () => {
    favoritesApi.removeFavorite.mockResolvedValue()
    const { wrapper } = await mountFavorites()

    vi.useFakeTimers()
    await removeButtonOf(wrapper, 0).trigger('click')
    await vi.advanceTimersByTimeAsync(0)
    expect(wrapper.find('.carnet__live button').exists()).toBe(true)

    await vi.advanceTimersByTimeAsync(8000)
    expect(wrapper.find('.carnet__live button').exists()).toBe(false)
  })

  it('signale l’erreur et garde le billet quand le retrait échoue', async () => {
    favoritesApi.removeFavorite.mockRejectedValue(apiError('INTERNAL_ERROR', 500))
    const { wrapper } = await mountFavorites()

    await removeButtonOf(wrapper, 0).trigger('click')
    await flushPromises()

    expect(wrapper.find('.carnet__live').classes()).toContain('carnet__live--error')
    expect(wrapper.find('.carnet__live').text()).toContain('serveur')
    expect(shownTitles(wrapper)).toHaveLength(3)
    expect(wrapper.find('.carnet__live button').exists()).toBe(false)
  })

  it('signale l’erreur quand l’annulation échoue', async () => {
    favoritesApi.removeFavorite.mockResolvedValue()
    favoritesApi.addFavorite.mockRejectedValue(apiError('INTERNAL_ERROR', 500))
    const { wrapper } = await mountFavorites()

    await removeButtonOf(wrapper, 0).trigger('click')
    await flushPromises()
    await wrapper.find('.carnet__live button').trigger('click')
    await flushPromises()

    expect(wrapper.find('.carnet__live').classes()).toContain('carnet__live--error')
    expect(shownTitles(wrapper)).toHaveLength(2)
  })
})
