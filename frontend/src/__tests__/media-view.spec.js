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
import MediaView from '@/views/MediaView.vue'
import { useAuthStore } from '@/stores/auth'
import { useFavoritesStore } from '@/stores/favorites'

const movie = {
  tmdbId: 603,
  type: 'movie',
  title: 'Matrix',
  originalTitle: 'The Matrix',
  tagline: 'Welcome to the Real World',
  overview: 'Un hacker découvre la vérité.',
  posterPath: '/p.jpg',
  backdropPath: '/b.jpg',
  releaseDate: '1999-03-30',
  runtime: 136,
  seasons: null,
  genres: ['Action', 'Science-fiction'],
  voteAverage: 8.2,
  directors: ['Lana Wachowski', 'Lilly Wachowski'],
  cast: [
    { name: 'Keanu Reeves', character: 'Neo' },
    { name: 'Carrie-Anne Moss', character: '' },
  ],
}

const show = {
  ...movie,
  tmdbId: 1396,
  type: 'tv',
  title: 'Breaking Bad',
  originalTitle: 'Breaking Bad',
  tagline: null,
  seasons: 5,
  runtime: 47,
  directors: ['Vince Gilligan'],
  releaseDate: '2008-01-20',
}

const mountMedia = (props = { type: 'movie', id: '603' }, extra = {}) =>
  mountApp(MediaView, { props, route: `/oeuvre/${props.type}/${props.id}`, ...extra })

const factsOf = (wrapper) =>
  Object.fromEntries(
    wrapper.findAll('.facts__row').map((row) => [row.find('dt').text(), plain(row.find('dd').text())]),
  )

beforeEach(() => {
  vi.clearAllMocks()
  vi.stubGlobal('localStorage', memoryStorage())
  getMediaDetails.mockResolvedValue(movie)
})

afterEach(() => {
  document.body.innerHTML = ''
  document.title = ''
})

describe('MediaView : fiche', () => {
  it('affiche un squelette pendant le chargement', async () => {
    getMediaDetails.mockReturnValue(new Promise(() => {}))
    const { wrapper } = await mountMedia()

    expect(wrapper.find('.media__skeleton').attributes('aria-busy')).toBe('true')
    expect(wrapper.find('[role="status"]').text()).toBe('Chargement de la fiche…')
    expect(wrapper.find('h1').exists()).toBe(false)
  })

  it('présente un film : titres, accroche, faits, synopsis et distribution', async () => {
    const { wrapper } = await mountMedia()

    expect(getMediaDetails).toHaveBeenCalledWith('movie', 603)
    expect(wrapper.find('h1').text()).toBe('Matrix')
    expect(plain(wrapper.find('.media__original').text())).toContain('The Matrix')
    expect(plain(wrapper.find('.media__tagline').text())).toContain('Welcome to the Real World')
    expect(factsOf(wrapper)).toEqual({
      Sortie: '30 mars 1999',
      Durée: '2 h 16',
      Genres: 'Action, Science-fiction',
      Réalisation: 'Lana Wachowski, Lilly Wachowski',
      'Note TMDB': '8,2 / 10',
    })
    expect(wrapper.find('.media__overview').text()).toBe('Un hacker découvre la vérité.')
    expect(wrapper.findAll('.cast li').map((li) => plain(li.text()))).toEqual([
      'Keanu ReevesNeo',
      'Carrie-Anne Moss—',
    ])
    expect(wrapper.find('.media__backdrop').attributes('src')).toContain('/w1280/b.jpg')
    expect(wrapper.find('.poster img').attributes('src')).toContain('/w500/p.jpg')
    expect(wrapper.find('[role="status"]').text()).toBe('Fiche chargée : Matrix.')
    expect(document.title).toBe('Matrix · SeenFlix')
  })

  it('adapte les libellés pour une série', async () => {
    getMediaDetails.mockResolvedValue(show)
    const { wrapper } = await mountMedia({ type: 'tv', id: '1396' })

    const facts = factsOf(wrapper)
    expect(facts['Première diffusion']).toBe('20 janvier 2008')
    expect(facts.Format).toBe('5 saisons, épisodes de 47 min')
    expect(facts.Création).toBe('Vince Gilligan')
    expect(facts.Durée).toBeUndefined()
    expect(wrapper.find('.media__original').exists()).toBe(false)
    expect(wrapper.find('.media__tagline').exists()).toBe(false)
  })

  it('met « Créateurs » au pluriel et « saison » au singulier', async () => {
    getMediaDetails.mockResolvedValue({ ...show, seasons: 1, runtime: null, directors: ['A', 'B'] })
    const { wrapper } = await mountMedia({ type: 'tv', id: '1396' })

    const facts = factsOf(wrapper)
    expect(facts.Créateurs).toBe('A, B')
    expect(facts.Format).toBe('1 saison')
  })

  it('gère une fiche sans synopsis, sans distribution et sans photogramme', async () => {
    getMediaDetails.mockResolvedValue({
      ...movie,
      overview: '',
      cast: [],
      backdropPath: null,
      voteAverage: 0,
      genres: [],
      directors: [],
    })
    const { wrapper } = await mountMedia()

    expect(wrapper.text()).toContain('Aucun synopsis')
    expect(wrapper.find('.cast').exists()).toBe(false)
    expect(wrapper.find('.media__backdrop').exists()).toBe(false)
    expect(wrapper.find('.media__band').classes()).toContain('hatch')
    expect(Object.keys(factsOf(wrapper))).toEqual(['Sortie', 'Durée'])
  })

  it('recharge la fiche quand l’identifiant change', async () => {
    const { wrapper } = await mountMedia()

    await wrapper.setProps({ id: '604' })

    expect(getMediaDetails).toHaveBeenLastCalledWith('movie', 604)
  })
})

describe('MediaView : erreurs', () => {
  it('explique qu’une œuvre est introuvable', async () => {
    getMediaDetails.mockRejectedValue(apiError('MEDIA_NOT_FOUND', 404))
    const { wrapper } = await mountMedia()

    expect(wrapper.find('.empty__title').text()).toBe('Cette bobine est introuvable.')
    expect(wrapper.find('.empty a').attributes('href')).toBe('/recherche')
    expect(wrapper.find('h1').exists()).toBe(false)
  })

  it('affiche les autres erreurs et permet de réessayer', async () => {
    getMediaDetails.mockRejectedValueOnce(apiError('TMDB_UNAVAILABLE', 500))
    const { wrapper } = await mountMedia()
    expect(wrapper.find('[role="alert"]').text()).toContain('TMDB')

    await wrapper.find('[role="alert"] button').trigger('click')
    await flushPromises()

    expect(getMediaDetails).toHaveBeenCalledTimes(2)
    expect(wrapper.find('h1').text()).toBe('Matrix')
  })
})

describe('MediaView : billet', () => {
  it('invite un visiteur à se connecter sans proposer de note', async () => {
    const { wrapper } = await mountMedia()

    expect(wrapper.find('.billet a.toggle__invite').exists()).toBe(true)
    expect(wrapper.find('.notes').exists()).toBe(false)
    expect(wrapper.find('.billet__hint').exists()).toBe(false)
  })

  it('explique à un utilisateur connecté comment noter', async () => {
    const { wrapper } = await mountMedia(undefined, {
      setup: (pinia) => useAuthStore(pinia).setTokens({ accessToken: 'acc' }),
    })

    expect(wrapper.find('.billet__hint').text()).toContain('Gardez ce billet')
    expect(wrapper.find('.notes').exists()).toBe(false)
  })

  it('propose la note et l’annotation quand l’œuvre est en favori', async () => {
    const { wrapper } = await mountMedia(undefined, {
      setup(pinia) {
        useAuthStore(pinia).setTokens({ accessToken: 'acc' })
        useFavoritesStore(pinia).items = [
          { id: 9, tmdbId: 603, type: 'movie', rating: 4, comment: null },
        ]
      },
    })

    expect(wrapper.find('.notes').exists()).toBe(true)
    expect(wrapper.find('.billet__hint').exists()).toBe(false)
    expect(wrapper.text()).toContain('En favori')
  })
})
