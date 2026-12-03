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

import { searchMedia } from '@/api/movies'
import SearchView from '@/views/SearchView.vue'
import { useAuthStore } from '@/stores/auth'

const results = [
  { tmdbId: 603, type: 'movie', title: 'Matrix', overview: 'Un hacker.', posterPath: null, releaseDate: '1999-03-30' },
  { tmdbId: 1396, type: 'tv', title: 'Breaking Bad', overview: '', posterPath: '/b.jpg', releaseDate: '2008-01-20' },
]

const mountSearch = (route = '/recherche', extra = {}) => mountApp(SearchView, { route, ...extra })

beforeEach(() => {
  vi.clearAllMocks()
  vi.stubGlobal('localStorage', memoryStorage())
})

afterEach(() => {
  vi.useRealTimers()
})

describe('SearchView', () => {
  it('propose des pistes quand il n’y a pas de recherche', async () => {
    const { wrapper } = await mountSearch()

    expect(searchMedia).not.toHaveBeenCalled()
    expect(wrapper.find('h1').text()).toContain('Que voulez-vous revoir')
    expect(wrapper.findAll('.search__ideas li')).toHaveLength(6)
    expect(wrapper.find('.search__ideas a').attributes('href')).toBe('/recherche?q=Matrix')
  })

  it('affiche les résultats de l’adresse, avec leur nombre', async () => {
    searchMedia.mockResolvedValue(results)
    const { wrapper } = await mountSearch('/recherche?q=matrix')

    expect(searchMedia).toHaveBeenCalledWith('matrix', expect.objectContaining({ signal: expect.any(AbortSignal) }))
    expect(wrapper.findAll('.cell')).toHaveLength(2)
    expect(plain(wrapper.find('.search__summary').text())).toBe('2 résultats pour « matrix ».')
    expect(wrapper.find('#search-title, .search__title').text()).toContain('Résultats de la recherche')
    expect(wrapper.find('input[type="search"]').element.value).toBe('matrix')
  })

  it('accorde le résumé au singulier', async () => {
    searchMedia.mockResolvedValue([results[0]])
    const { wrapper } = await mountSearch('/recherche?q=matrix')
    expect(plain(wrapper.find('.search__summary').text())).toBe('1 résultat pour « matrix ».')
  })

  it('affiche un squelette pendant la recherche', async () => {
    searchMedia.mockReturnValue(new Promise(() => {}))
    const { wrapper } = await mountSearch('/recherche?q=matrix')

    expect(wrapper.findAll('.sheet__skeleton')).toHaveLength(8)
    expect(wrapper.find('.search__summary').text()).toContain('Recherche en cours')
  })

  it('invite un visiteur à se connecter, mais pas un utilisateur connecté', async () => {
    searchMedia.mockResolvedValue(results)
    const visitor = await mountSearch('/recherche?q=matrix')
    expect(visitor.wrapper.find('.search__visitor').text()).toContain('Vous consultez en visiteur')

    const member = await mountSearch('/recherche?q=matrix', {
      setup: (pinia) => useAuthStore(pinia).setTokens({ accessToken: 'acc' }),
    })
    expect(member.wrapper.find('.search__visitor').exists()).toBe(false)
  })

  it('explique quand il n’y a aucun résultat', async () => {
    searchMedia.mockResolvedValue([])
    const { wrapper } = await mountSearch('/recherche?q=zzzz')

    expect(plain(wrapper.find('.empty__title').text())).toBe('Rien à l’affiche pour « zzzz ».')
    expect(plain(wrapper.find('.search__summary').text())).toBe('Aucun résultat pour « zzzz ».')
    expect(wrapper.find('.sheet').exists()).toBe(false)
  })

  it('affiche l’erreur et permet de réessayer', async () => {
    searchMedia.mockRejectedValueOnce(apiError('TMDB_UNAVAILABLE', 500))
    searchMedia.mockResolvedValueOnce(results)
    const { wrapper } = await mountSearch('/recherche?q=matrix')

    expect(wrapper.find('[role="alert"]').text()).toContain('TMDB')
    expect(wrapper.find('.search__summary').text()).toBe('La recherche a échoué.')

    await wrapper.find('[role="alert"] button').trigger('click')
    await flushPromises()

    expect(searchMedia).toHaveBeenCalledTimes(2)
    expect(wrapper.findAll('.cell')).toHaveLength(2)
  })

  it('lance une recherche à la soumission et met l’adresse à jour', async () => {
    searchMedia.mockResolvedValue(results)
    const { wrapper, router } = await mountSearch()

    await wrapper.find('input[type="search"]').setValue('dune')
    await wrapper.find('form').trigger('submit')
    await flushPromises()

    expect(router.currentRoute.value.fullPath).toBe('/recherche?q=dune')
    expect(searchMedia).toHaveBeenCalledWith('dune', expect.anything())
    expect(wrapper.findAll('.cell')).toHaveLength(2)
  })

  it('relance la recherche quand on valide le même texte', async () => {
    searchMedia.mockResolvedValue(results)
    const { wrapper } = await mountSearch('/recherche?q=matrix')

    await wrapper.find('form').trigger('submit')
    await flushPromises()

    expect(searchMedia).toHaveBeenCalledTimes(2)
  })

  it('revient aux pistes quand on valide un champ vide', async () => {
    searchMedia.mockResolvedValue(results)
    const { wrapper, router } = await mountSearch('/recherche?q=matrix')

    await wrapper.find('input[type="search"]').setValue('')
    await wrapper.find('form').trigger('submit')
    await flushPromises()

    expect(router.currentRoute.value.fullPath).toBe('/recherche')
    expect(wrapper.find('.search__ideas').exists()).toBe(true)
  })

  it('cherche tout seul après une courte pause dans la saisie, pas avant', async () => {
    searchMedia.mockResolvedValue(results)
    const { wrapper, router } = await mountSearch()

    vi.useFakeTimers()
    await wrapper.find('input[type="search"]').setValue('dune')
    await vi.advanceTimersByTimeAsync(449)
    expect(searchMedia).not.toHaveBeenCalled()

    await vi.advanceTimersByTimeAsync(1)
    await vi.advanceTimersByTimeAsync(0)

    expect(router.currentRoute.value.fullPath).toBe('/recherche?q=dune')
    expect(searchMedia).toHaveBeenCalledWith('dune', expect.anything())
  })

  it('n’attend pas la pause pour un seul caractère', async () => {
    const { wrapper } = await mountSearch()

    vi.useFakeTimers()
    await wrapper.find('input[type="search"]').setValue('d')
    await vi.advanceTimersByTimeAsync(2000)

    expect(searchMedia).not.toHaveBeenCalled()
  })

  it('suit l’adresse quand on navigue (précédent, lien d’une piste)', async () => {
    searchMedia.mockResolvedValue(results)
    const { wrapper, router } = await mountSearch('/recherche?q=matrix')

    await router.push('/recherche?q=dune')
    await flushPromises()

    expect(searchMedia).toHaveBeenLastCalledWith('dune', expect.anything())
    expect(wrapper.find('input[type="search"]').element.value).toBe('dune')
    expect(document.title).toContain('')
  })

  it('annule la recherche en cours quand la page est quittée', async () => {
    let signal
    searchMedia.mockImplementation((q, options) => {
      signal = options.signal
      return new Promise((_, reject) => signal.addEventListener('abort', () => reject(new Error('abort'))))
    })
    const { wrapper } = await mountSearch('/recherche?q=matrix')

    wrapper.unmount()
    await flushPromises()

    expect(signal.aborted).toBe(true)
  })
})
