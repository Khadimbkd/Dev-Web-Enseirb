import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { memoryStorage } from './helpers'

// Les vues ne servent pas ici : on teste seulement les routes, les gardes et les titres
vi.mock('@/views/HomeView.vue', () => ({ default: { render: () => null } }))
vi.mock('@/views/AuthView.vue', () => ({ default: { render: () => null } }))
vi.mock('@/views/SearchView.vue', () => ({ default: { render: () => null } }))
vi.mock('@/views/MediaView.vue', () => ({ default: { render: () => null } }))
vi.mock('@/views/FavoritesView.vue', () => ({ default: { render: () => null } }))
vi.mock('@/views/NotFoundView.vue', () => ({ default: { render: () => null } }))

import router from '@/router'
import { useAuthStore } from '@/stores/auth'

async function go(path) {
  await router.push(path)
  return router.currentRoute.value
}

describe('routeur', () => {
  beforeEach(async () => {
    vi.stubGlobal('localStorage', memoryStorage())
    window.scrollTo = vi.fn()
    setActivePinia(createPinia())
    await go('/')
  })

  it('affiche l’accueil avec le titre du site', async () => {
    const route = await go('/')
    expect(route.name).toBe('home')
    expect(document.title).toBe('SeenFlix · ciné-carnet')
  })

  it('renvoie un visiteur vers la connexion en gardant la page demandée', async () => {
    const route = await go('/favoris')
    expect(route.name).toBe('login')
    expect(route.query.redirect).toBe('/favoris')
  })

  it('laisse un utilisateur connecté ouvrir ses favoris', async () => {
    useAuthStore().setTokens({ accessToken: 'acc' })
    const route = await go('/favoris')
    expect(route.name).toBe('favorites')
    expect(document.title).toBe('Mes favoris · SeenFlix')
  })

  it('éloigne un utilisateur connecté des pages de connexion et d’inscription', async () => {
    useAuthStore().setTokens({ accessToken: 'acc' })
    expect((await go('/connexion')).name).toBe('favorites')
    expect((await go('/inscription')).name).toBe('favorites')
  })

  it('affiche la connexion et l’inscription à un visiteur', async () => {
    expect((await go('/connexion')).name).toBe('login')
    expect(document.title).toBe('Connexion · SeenFlix')
    expect((await go('/inscription')).name).toBe('register')
  })

  it('redirige les anciennes adresses en conservant la requête', async () => {
    const search = await go('/search?q=matrix')
    expect(search.name).toBe('search')
    expect(search.query.q).toBe('matrix')

    expect((await go('/login')).name).toBe('login')
    expect((await go('/register')).name).toBe('register')

    useAuthStore().setTokens({ accessToken: 'acc' })
    expect((await go('/favorites')).name).toBe('favorites')
  })

  it('n’accepte que les types movie et tv, avec un identifiant numérique', async () => {
    const ok = await go('/oeuvre/movie/603')
    expect(ok.name).toBe('media')
    expect(ok.params).toEqual({ type: 'movie', id: '603' })
    expect((await go('/oeuvre/tv/1396')).name).toBe('media')

    expect((await go('/oeuvre/book/1')).name).toBe('not-found')
    expect((await go('/oeuvre/movie/abc')).name).toBe('not-found')
  })

  it('affiche la page 404 pour une adresse inconnue', async () => {
    const route = await go('/n-importe-quoi')
    expect(route.name).toBe('not-found')
    expect(document.title).toBe('Bobine introuvable · SeenFlix')
  })

  it('remonte en haut de page à chaque nouvelle page, sauf pour une même page', async () => {
    const scroll = router.options.scrollBehavior
    const home = { name: 'home', path: '/' }
    const search = { name: 'search', path: '/recherche' }

    expect(scroll(search, home, null)).toEqual({ top: 0 })
    expect(scroll(search, search, null)).toBe(false)
    expect(scroll(search, home, { top: 120 })).toEqual({ top: 120 })
  })
})
