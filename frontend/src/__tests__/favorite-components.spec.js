import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { apiError, memoryStorage, mountApp, plain } from './helpers'

vi.mock('@/api/favorites', () => ({
  listFavorites: vi.fn(),
  addFavorite: vi.fn(),
  removeFavorite: vi.fn(),
  updateFavorite: vi.fn(),
}))

import * as favoritesApi from '@/api/favorites'
import FavoriteToggle from '@/components/FavoriteToggle.vue'
import FavoriteNotes from '@/components/FavoriteNotes.vue'
import TicketStub from '@/components/TicketStub.vue'
import { useAuthStore } from '@/stores/auth'
import { useFavoritesStore } from '@/stores/favorites'

const saved = { id: 7, tmdbId: 603, type: 'movie', rating: null, comment: null }

function logIn(pinia) {
  useAuthStore(pinia).setTokens({ accessToken: 'acc' })
}

beforeEach(() => {
  vi.clearAllMocks()
  vi.stubGlobal('localStorage', memoryStorage())
})

describe('FavoriteToggle', () => {
  const props = { tmdbId: 603, type: 'movie', title: 'Matrix' }

  it('invite un visiteur à se connecter, en revenant sur la page courante', async () => {
    const { wrapper } = await mountApp(FavoriteToggle, { props, route: '/oeuvre/movie/603' })
    const link = wrapper.find('a.toggle__invite')
    expect(link.text()).toContain('Se connecter')
    expect(new URL(link.attributes('href'), 'http://x').searchParams.get('redirect')).toBe(
      '/oeuvre/movie/603',
    )
    expect(wrapper.find('button').exists()).toBe(false)
  })

  it('ajoute aux favoris puis propose de les retirer', async () => {
    favoritesApi.addFavorite.mockResolvedValue(saved)
    const { wrapper } = await mountApp(FavoriteToggle, { props, setup: logIn })

    await wrapper.find('button.btn').trigger('click')
    await flushPromises()

    expect(favoritesApi.addFavorite).toHaveBeenCalledWith({
      tmdbId: 603,
      type: 'movie',
      rating: undefined,
      comment: undefined,
    })
    expect(plain(wrapper.find('.toggle__status').text())).toContain('« Matrix » ajouté à vos favoris.')
    expect(wrapper.text()).toContain('En favori')
    expect(wrapper.find('button').text()).toContain('Retirer des favoris')
  })

  it('retire un favori existant', async () => {
    favoritesApi.removeFavorite.mockResolvedValue()
    const { wrapper } = await mountApp(FavoriteToggle, {
      props,
      setup(pinia) {
        logIn(pinia)
        useFavoritesStore(pinia).items = [saved]
      },
    })

    await wrapper.find('button').trigger('click')
    await flushPromises()

    expect(favoritesApi.removeFavorite).toHaveBeenCalledWith(7)
    expect(wrapper.find('.toggle__status').text()).toContain('retiré de vos favoris')
    expect(wrapper.find('button').text()).toContain('Ajouter aux favoris')
  })

  it('affiche l’erreur et laisse l’état inchangé quand l’ajout échoue', async () => {
    favoritesApi.addFavorite.mockRejectedValue(apiError('TMDB_UNAVAILABLE', 500))
    const { wrapper } = await mountApp(FavoriteToggle, { props, setup: logIn })

    await wrapper.find('button.btn').trigger('click')
    await flushPromises()

    const status = wrapper.find('.toggle__status')
    expect(status.classes()).toContain('toggle__status--error')
    expect(status.text()).toContain('TMDB')
    expect(wrapper.find('button').text()).toContain('Ajouter aux favoris')
  })

  it('affiche l’erreur quand le retrait échoue', async () => {
    favoritesApi.removeFavorite.mockRejectedValue(apiError('INTERNAL_ERROR', 500))
    const { wrapper } = await mountApp(FavoriteToggle, {
      props,
      setup(pinia) {
        logIn(pinia)
        useFavoritesStore(pinia).items = [saved]
      },
    })

    await wrapper.find('button').trigger('click')
    await flushPromises()

    expect(wrapper.find('.toggle__status').classes()).toContain('toggle__status--error')
    expect(wrapper.text()).toContain('En favori')
  })

  it('désactive l’ajout tant que la liste des favoris charge', async () => {
    const { wrapper } = await mountApp(FavoriteToggle, {
      props,
      setup(pinia) {
        logIn(pinia)
        useFavoritesStore(pinia).status = 'loading'
      },
    })
    expect(wrapper.find('button').attributes('disabled')).toBeDefined()
  })

  it('met en avant le bouton dans sa version large', async () => {
    const { wrapper } = await mountApp(FavoriteToggle, {
      props: { ...props, large: true },
      setup: logIn,
    })
    expect(wrapper.classes()).toContain('toggle--large')
    expect(wrapper.find('button').classes()).toContain('btn--signal')
  })
})

describe('FavoriteNotes : note', () => {
  const favorite = { ...saved, rating: 2 }

  beforeEach(() => {
    vi.useFakeTimers()
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  async function mountNotes(extra = favorite) {
    const mounted = await mountApp(FavoriteNotes, { props: { favorite: extra } })
    return mounted.wrapper
  }

  it('enregistre la note après un court délai', async () => {
    favoritesApi.updateFavorite.mockResolvedValue({ ...favorite, rating: 4 })
    const wrapper = await mountNotes()

    await wrapper.findAll('[role="radio"]')[3].trigger('click')
    expect(favoritesApi.updateFavorite).not.toHaveBeenCalled()

    await vi.advanceTimersByTimeAsync(400)

    expect(favoritesApi.updateFavorite).toHaveBeenCalledWith(7, { rating: 4 })
    expect(plain(wrapper.find('.notes__status').text())).toBe('Note enregistrée : 4 sur 5.')
  })

  it('n’envoie qu’une requête quand on change plusieurs fois de note', async () => {
    favoritesApi.updateFavorite.mockResolvedValue({ ...favorite, rating: 5 })
    const wrapper = await mountNotes()

    await wrapper.findAll('[role="radio"]')[3].trigger('click')
    await wrapper.findAll('[role="radio"]')[4].trigger('click')
    await vi.advanceTimersByTimeAsync(400)

    expect(favoritesApi.updateFavorite).toHaveBeenCalledTimes(1)
    expect(favoritesApi.updateFavorite).toHaveBeenCalledWith(7, { rating: 5 })
  })

  it('efface la note quand on clique de nouveau sur la même', async () => {
    favoritesApi.updateFavorite.mockResolvedValue({ ...favorite, rating: null })
    const wrapper = await mountNotes()

    await wrapper.findAll('[role="radio"]')[1].trigger('click')
    await vi.advanceTimersByTimeAsync(400)

    expect(favoritesApi.updateFavorite).toHaveBeenCalledWith(7, { rating: null })
    expect(wrapper.find('.notes__status').text()).toBe('Note effacée.')
  })

  it('revient à l’ancienne note et signale l’erreur si l’enregistrement échoue', async () => {
    favoritesApi.updateFavorite.mockRejectedValue(apiError('INTERNAL_ERROR', 500))
    const wrapper = await mountNotes()

    await wrapper.findAll('[role="radio"]')[3].trigger('click')
    await vi.advanceTimersByTimeAsync(400)

    expect(wrapper.find('.notes__status').classes()).toContain('notes__status--error')
    expect(wrapper.find('.notes__status').text()).toContain('serveur')
    expect(wrapper.findAll('[role="radio"]')[1].attributes('aria-checked')).toBe('true')
  })

  it('enregistre tout de suite la note en attente quand le composant disparaît', async () => {
    favoritesApi.updateFavorite.mockResolvedValue({ ...favorite, rating: 4 })
    const wrapper = await mountNotes()

    await wrapper.findAll('[role="radio"]')[3].trigger('click')
    wrapper.unmount()

    expect(favoritesApi.updateFavorite).toHaveBeenCalledWith(7, { rating: 4 })
  })

  it('suit la note du favori quand elle change de l’extérieur', async () => {
    const wrapper = await mountNotes()
    await wrapper.setProps({ favorite: { ...favorite, rating: 5 } })
    expect(wrapper.findAll('[role="radio"]')[4].attributes('aria-checked')).toBe('true')
  })
})

describe('FavoriteNotes : annotation', () => {
  async function mountNotes(favorite = saved) {
    const { wrapper } = await mountApp(FavoriteNotes, {
      props: { favorite },
      attachTo: document.body,
    })
    return wrapper
  }

  it('propose d’ajouter une annotation quand il n’y en a pas', async () => {
    const wrapper = await mountNotes()
    expect(wrapper.find('blockquote').exists()).toBe(false)
    expect(wrapper.text()).toContain('Ajouter une annotation')
    wrapper.unmount()
  })

  it('affiche l’annotation existante et préremplit le formulaire', async () => {
    const wrapper = await mountNotes({ ...saved, comment: 'Culte' })
    expect(wrapper.find('blockquote').text()).toContain('Culte')

    await wrapper.find('button.btn').trigger('click')
    expect(wrapper.find('textarea').element.value).toBe('Culte')
    wrapper.unmount()
  })

  it('enregistre l’annotation et referme le formulaire', async () => {
    favoritesApi.updateFavorite.mockResolvedValue({ ...saved, comment: 'Chef-d’œuvre' })
    const wrapper = await mountNotes()

    await wrapper.find('button.btn').trigger('click')
    await wrapper.find('textarea').setValue('  Chef-d’œuvre  ')
    expect(plain(wrapper.find('.notes__counter').text())).toBe('16 / 500')
    await wrapper.find('form').trigger('submit')
    await flushPromises()

    expect(favoritesApi.updateFavorite).toHaveBeenCalledWith(7, { comment: 'Chef-d’œuvre' })
    expect(wrapper.find('textarea').exists()).toBe(false)
    expect(wrapper.find('.notes__status').text()).toBe('Annotation enregistrée.')
    wrapper.unmount()
  })

  it('efface l’annotation quand le champ est vide', async () => {
    favoritesApi.updateFavorite.mockResolvedValue({ ...saved, comment: null })
    const wrapper = await mountNotes({ ...saved, comment: 'Culte' })

    await wrapper.find('button.btn').trigger('click')
    await wrapper.find('textarea').setValue('   ')
    await wrapper.find('form').trigger('submit')
    await flushPromises()

    expect(favoritesApi.updateFavorite).toHaveBeenCalledWith(7, { comment: null })
    expect(wrapper.find('.notes__status').text()).toBe('Annotation effacée.')
    wrapper.unmount()
  })

  it('enregistre avec Ctrl+Entrée et annule avec Échap', async () => {
    favoritesApi.updateFavorite.mockResolvedValue({ ...saved, comment: 'Vu' })
    const wrapper = await mountNotes()

    await wrapper.find('button.btn').trigger('click')
    await wrapper.find('textarea').setValue('Vu')
    await wrapper.find('textarea').trigger('keydown', { key: 'Enter', ctrlKey: true })
    await flushPromises()
    expect(favoritesApi.updateFavorite).toHaveBeenCalledWith(7, { comment: 'Vu' })

    await wrapper.find('button.btn').trigger('click')
    await wrapper.find('textarea').trigger('keydown', { key: 'Escape' })
    expect(wrapper.find('textarea').exists()).toBe(false)
    expect(favoritesApi.updateFavorite).toHaveBeenCalledTimes(1)
    wrapper.unmount()
  })

  it('annule la modification avec le bouton Annuler', async () => {
    const wrapper = await mountNotes()

    await wrapper.find('button.btn').trigger('click')
    const buttons = wrapper.findAll('.notes__actions button')
    await buttons[0].trigger('click')

    expect(wrapper.find('textarea').exists()).toBe(false)
    expect(favoritesApi.updateFavorite).not.toHaveBeenCalled()
    wrapper.unmount()
  })

  it('garde le formulaire ouvert et signale l’erreur si l’enregistrement échoue', async () => {
    favoritesApi.updateFavorite.mockRejectedValue(apiError('INTERNAL_ERROR', 500))
    const wrapper = await mountNotes()

    await wrapper.find('button.btn').trigger('click')
    await wrapper.find('textarea').setValue('Vu')
    await wrapper.find('form').trigger('submit')
    await flushPromises()

    expect(wrapper.find('textarea').exists()).toBe(true)
    expect(wrapper.find('.notes__status').classes()).toContain('notes__status--error')
    wrapper.unmount()
  })
})

describe('TicketStub', () => {
  const favorite = {
    id: 1,
    tmdbId: 603,
    type: 'movie',
    rating: 3,
    comment: null,
    createdAt: '2026-12-01T10:00:00Z',
  }
  const details = {
    type: 'movie',
    title: 'Matrix',
    posterPath: '/m.jpg',
    releaseDate: '1999-03-30',
    runtime: 136,
    seasons: null,
    genres: ['Action', 'Science-fiction', 'Thriller', 'Cyberpunk'],
  }
  const mountTicket = (props) =>
    mountApp(TicketStub, { props: { favorite, index: 4, details, status: 'ready', ...props } })

  it('présente le film : titre, lien, faits et trois genres au plus', async () => {
    const { wrapper } = await mountTicket()
    expect(wrapper.find('h3 a').text()).toBe('Matrix')
    expect(wrapper.find('h3 a').attributes('href')).toBe('/oeuvre/movie/603')
    expect(plain(wrapper.find('.ticket__facts').text())).toMatch(/Film · 1999 · 2 h 16/)
    expect(wrapper.find('.ticket__genres').text()).toBe('Action, Science-fiction, Thriller')
    expect(wrapper.find('.ticket__number').text()).toContain('04')
    expect(wrapper.find('.ticket__date').text()).toBe('01/12/26')
  })

  it('indique le nombre de saisons d’une série, au singulier comme au pluriel', async () => {
    const tv = { ...details, type: 'tv', seasons: 5, runtime: null }
    const plural = await mountTicket({ details: tv })
    expect(plain(plural.wrapper.find('.ticket__facts').text())).toContain('Série · 1999 · 5 saisons')

    const single = await mountTicket({ details: { ...tv, seasons: 1 } })
    expect(plain(single.wrapper.find('.ticket__facts').text())).toContain('1 saison')
    expect(plain(single.wrapper.find('.ticket__facts').text())).not.toContain('1 saisons')
  })

  it('affiche un squelette pendant le chargement de la fiche', async () => {
    const { wrapper } = await mountTicket({ details: null, status: 'loading' })
    expect(wrapper.find('.ticket__title-skeleton').exists()).toBe(true)
    expect(wrapper.find('.ticket__poster-skeleton').exists()).toBe(true)
    expect(wrapper.text()).toContain('Chargement du titre')
  })

  it('garde le billet lisible quand la fiche est indisponible', async () => {
    const { wrapper } = await mountTicket({ details: null, status: 'error' })
    expect(wrapper.find('.ticket__warning').text()).toContain('Fiche momentanément indisponible')
    expect(plain(wrapper.find('h3 a').text())).toBe('Œuvre TMDB n° 603')
    expect(wrapper.find('.ticket__facts').text()).toContain('Film')
  })

  it('demande le retrait du billet', async () => {
    const { wrapper } = await mountTicket()
    await wrapper.find('.ticket__tear').trigger('click')
    expect(wrapper.emitted('remove')).toEqual([[favorite]])
  })

  it('désactive le retrait en cours', async () => {
    const { wrapper } = await mountTicket({ removing: true })
    expect(wrapper.find('.ticket__tear').attributes('disabled')).toBeDefined()
    expect(wrapper.find('.ticket__tear').text()).toContain('Retrait…')
  })

  it('n’affiche que la note, sans édition, en version compacte', async () => {
    const { wrapper } = await mountTicket({ compact: true })
    expect(plain(wrapper.find('.punch[role="img"]').attributes('aria-label'))).toContain('3 sur 5')
    expect(wrapper.find('.ticket__tear').exists()).toBe(false)
    expect(wrapper.find('.notes').exists()).toBe(false)
    expect(wrapper.find('.ticket__genres').exists()).toBe(false)
  })
})
