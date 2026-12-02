import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { memoryStorage, mountApp, plain } from './helpers'

vi.mock('@/api/movies', () => ({ searchMedia: vi.fn(), getMediaDetails: vi.fn() }))
vi.mock('@/api/favorites', () => ({
  listFavorites: vi.fn(),
  addFavorite: vi.fn(),
  removeFavorite: vi.fn(),
  updateFavorite: vi.fn(),
}))

import { getMediaDetails } from '@/api/movies'
import * as favoritesApi from '@/api/favorites'
import HomeView from '@/views/HomeView.vue'
import NotFoundView from '@/views/NotFoundView.vue'
import App from '@/App.vue'
import { useAuthStore } from '@/stores/auth'
import { useFavoritesStore } from '@/stores/favorites'

const saved = (id) => ({
  id,
  tmdbId: 100 + id,
  type: 'movie',
  rating: 4,
  comment: null,
  createdAt: `2026-01-0${id}T10:00:00Z`,
})

function logIn(pinia) {
  useAuthStore(pinia).setTokens({ accessToken: 'acc' })
}

beforeEach(() => {
  vi.clearAllMocks()
  vi.stubGlobal('localStorage', memoryStorage())
  favoritesApi.listFavorites.mockResolvedValue([])
  getMediaDetails.mockImplementation(async (type, tmdbId) => ({
    tmdbId,
    type,
    title: `Film ${tmdbId}`,
    posterPath: null,
    releaseDate: '2000-01-01',
    runtime: 100,
    genres: [],
  }))
})

afterEach(() => {
  document.body.innerHTML = ''
})

describe('HomeView : visiteur', () => {
  it('présente le site et propose de créer un compte ou de se connecter', async () => {
    const { wrapper } = await mountApp(HomeView)

    expect(wrapper.find('h1').text()).toContain('consigné à l’encre')
    expect(wrapper.find('.marquee').exists()).toBe(true)
    expect(wrapper.findAll('.howto__step')).toHaveLength(3)
    expect(wrapper.find('a[href="/inscription"]').text()).toContain('Créer mon compte')
    expect(wrapper.find('a[href="/connexion"]').text()).toContain('J’ai déjà une carte')
    expect(wrapper.find('.carnet__tickets').exists()).toBe(false)
  })

  it('lance une recherche depuis le champ principal', async () => {
    const { wrapper, router } = await mountApp(HomeView)

    await wrapper.find('.hero__search input').setValue('matrix')
    await wrapper.find('.hero__search').trigger('submit')
    await flushPromises()

    expect(router.currentRoute.value.fullPath).toBe('/recherche?q=matrix')
  })

  it('ouvre la page de recherche sans mot-clé quand le champ est vide', async () => {
    const { wrapper, router } = await mountApp(HomeView)

    await wrapper.find('.hero__search').trigger('submit')
    await flushPromises()

    expect(router.currentRoute.value.fullPath).toBe('/recherche')
  })
})

describe('HomeView : utilisateur connecté', () => {
  it('invite à commencer quand le carnet est vide', async () => {
    const { wrapper } = await mountApp(HomeView, {
      setup(pinia) {
        logIn(pinia)
        useFavoritesStore(pinia).status = 'ready'
      },
    })

    expect(plain(wrapper.find('.carnet__title').text())).toBe('0 billet dans votre carnet.')
    expect(wrapper.text()).toContain('Aucun billet pour l’instant')
    expect(wrapper.find('.carnet__tickets').exists()).toBe(false)
  })

  it('montre les trois derniers billets, numérotés à rebours, et charge leurs fiches', async () => {
    const { wrapper } = await mountApp(HomeView, {
      setup(pinia) {
        logIn(pinia)
        const favorites = useFavoritesStore(pinia)
        favorites.items = [1, 2, 3, 4, 5].map(saved)
        favorites.status = 'ready'
      },
    })

    const tickets = wrapper.findAll('.ticket')
    expect(tickets).toHaveLength(3)
    expect(plain(wrapper.find('.carnet__title').text())).toBe('5 billets dans votre carnet.')
    expect(tickets[0].find('.ticket__number').text()).toContain('05')
    expect(tickets[2].find('.ticket__number').text()).toContain('03')
    expect(getMediaDetails).toHaveBeenCalledTimes(3)
    expect(tickets[0].find('h3 a').text()).toBe('Film 101')
    expect(wrapper.find('a[href="/favoris"]').text()).toContain('Ouvrir le carnet')
  })

  it('affiche un message d’attente tant que les favoris ne sont pas chargés', async () => {
    const { wrapper } = await mountApp(HomeView, { setup: logIn })
    expect(wrapper.find('.carnet__title').text()).toBe('Votre carnet vous attend.')
  })
})

describe('NotFoundView', () => {
  it('annonce l’erreur 404 et propose deux issues', async () => {
    const { wrapper } = await mountApp(NotFoundView, { route: '/inconnu' })

    expect(wrapper.find('h1').text()).toContain('pas dans la cabine')
    expect(wrapper.text()).toContain('Hors programme')
    expect(wrapper.find('a[href="/"]').text()).toContain('Retour à l’accueil')
    expect(wrapper.find('a[href="/recherche"]').text()).toContain('Chercher une œuvre')
  })
})

describe('App', () => {
  it('assemble le lien d’évitement, l’en-tête, le contenu et le pied de page', async () => {
    const { wrapper } = await mountApp(App)

    expect(wrapper.find('.skip-link').attributes('href')).toBe('#contenu')
    expect(wrapper.find('header.masthead').exists()).toBe(true)
    expect(wrapper.find('main#contenu').exists()).toBe(true)
    expect(wrapper.find('footer.footer').exists()).toBe(true)
  })

  it('ne charge pas les favoris d’un visiteur', async () => {
    await mountApp(App)
    expect(favoritesApi.listFavorites).not.toHaveBeenCalled()
  })

  it('charge les favoris d’un utilisateur déjà connecté', async () => {
    await mountApp(App, { setup: logIn })
    expect(favoritesApi.listFavorites).toHaveBeenCalledTimes(1)
  })

  it('charge les favoris dès que l’utilisateur se connecte', async () => {
    const { pinia } = await mountApp(App)
    expect(favoritesApi.listFavorites).not.toHaveBeenCalled()

    logIn(pinia)
    await flushPromises()

    expect(favoritesApi.listFavorites).toHaveBeenCalledTimes(1)
  })

  it('donne le focus au contenu après un changement de page', async () => {
    const { router } = await mountApp(App, { attachTo: document.body })

    await router.push('/recherche')
    await flushPromises()

    expect(document.activeElement?.id).toBe('contenu')
  })

  it('ne déplace pas le focus quand la page ne change pas', async () => {
    const { router } = await mountApp(App, { attachTo: document.body })
    document.activeElement?.blur?.()

    await router.push('/')
    await flushPromises()

    expect(document.activeElement?.id).not.toBe('contenu')
  })
})
