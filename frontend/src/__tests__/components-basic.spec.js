import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { mountApp, memoryStorage } from './helpers'
import EmptyState from '@/components/EmptyState.vue'
import ErrorNotice from '@/components/ErrorNotice.vue'
import StampBadge from '@/components/StampBadge.vue'
import FilmStrip from '@/components/FilmStrip.vue'
import PosterImage from '@/components/PosterImage.vue'
import SearchLine from '@/components/SearchLine.vue'
import AppFooter from '@/components/AppFooter.vue'
import PosterCard from '@/components/PosterCard.vue'
import AppHeader from '@/components/AppHeader.vue'
import ProgrammeMarquee from '@/components/ProgrammeMarquee.vue'
import { useAuthStore } from '@/stores/auth'
import { useFavoritesStore } from '@/stores/favorites'

vi.mock('@/api/favorites', () => ({
  listFavorites: vi.fn(),
  addFavorite: vi.fn(),
  removeFavorite: vi.fn(),
  updateFavorite: vi.fn(),
}))

beforeEach(() => {
  vi.stubGlobal('localStorage', memoryStorage())
})

describe('EmptyState', () => {
  it('affiche le titre, le texte et un repère par défaut', () => {
    const wrapper = mount(EmptyState, { props: { title: 'Rien ici' }, slots: { default: 'Détail' } })
    expect(wrapper.find('h2').text()).toBe('Rien ici')
    expect(wrapper.text()).toContain('Détail')
    expect(wrapper.find('.empty__mark').text()).toBe('∅')
    expect(wrapper.find('.empty__actions').exists()).toBe(false)
  })

  it('affiche les actions quand elles sont fournies', () => {
    const wrapper = mount(EmptyState, {
      props: { title: 'Rien', mark: '0' },
      slots: { actions: '<button>Agir</button>' },
    })
    expect(wrapper.find('.empty__mark').text()).toBe('0')
    expect(wrapper.find('.empty__actions button').text()).toBe('Agir')
  })
})

describe('ErrorNotice', () => {
  it('annonce l’erreur et propose de réessayer', async () => {
    const wrapper = mount(ErrorNotice, { props: { message: 'Panne' } })
    expect(wrapper.attributes('role')).toBe('alert')
    expect(wrapper.text()).toContain('Relâche')
    expect(wrapper.text()).toContain('Panne')

    await wrapper.find('button').trigger('click')
    expect(wrapper.emitted('retry')).toHaveLength(1)
    expect(wrapper.find('button').text()).toBe('Réessayer')
  })

  it('masque le bouton quand on ne peut pas réessayer', () => {
    const wrapper = mount(ErrorNotice, { props: { message: 'Panne', retry: false } })
    expect(wrapper.find('button').exists()).toBe(false)
  })
})

describe('StampBadge', () => {
  it('applique la teinte, l’inclinaison et l’effet de pression', () => {
    const wrapper = mount(StampBadge, {
      props: { tone: 'teal', tilt: 6, press: true },
      slots: { default: 'Tampon' },
    })
    expect(wrapper.classes()).toEqual(expect.arrayContaining(['stamp--teal', 'stamp--press']))
    expect(wrapper.attributes('style')).toContain('6deg')
    expect(wrapper.text()).toBe('Tampon')
  })

  it('a une teinte et une inclinaison par défaut', () => {
    const wrapper = mount(StampBadge)
    expect(wrapper.classes()).toContain('stamp--signal')
    expect(wrapper.classes()).not.toContain('stamp--press')
    expect(wrapper.attributes('style')).toContain('-4deg')
  })
})

describe('FilmStrip', () => {
  it('est purement décoratif', () => {
    expect(mount(FilmStrip).attributes('aria-hidden')).toBe('true')
  })
})

describe('PosterImage', () => {
  it('charge l’affiche TMDB avec un texte alternatif', () => {
    const wrapper = mount(PosterImage, { props: { path: '/a.jpg', title: 'Matrix' } })
    const img = wrapper.find('img')
    expect(img.attributes('src')).toBe('https://image.tmdb.org/t/p/w342/a.jpg')
    expect(img.attributes('alt')).toBe('Affiche de Matrix')
    expect(img.attributes('loading')).toBe('lazy')
  })

  it('charge tout de suite quand l’affiche est prioritaire, dans la taille demandée', () => {
    const wrapper = mount(PosterImage, {
      props: { path: '/a.jpg', title: 'Matrix', size: 'w500', eager: true },
    })
    expect(wrapper.find('img').attributes('src')).toContain('/w500/')
    expect(wrapper.find('img').attributes('loading')).toBe('eager')
  })

  it('marque l’image comme chargée', async () => {
    const wrapper = mount(PosterImage, { props: { path: '/a.jpg', title: 'Matrix' } })
    await wrapper.find('img').trigger('load')
    expect(wrapper.classes()).toContain('poster--loaded')
  })

  it('affiche une affiche de remplacement sans chemin', () => {
    const wrapper = mount(PosterImage, { props: { path: null, title: 'Matrix', caption: '1999' } })
    expect(wrapper.find('img').exists()).toBe(false)
    expect(wrapper.find('[role="img"]').attributes('aria-label')).toBe(
      'Affiche indisponible pour Matrix',
    )
    expect(wrapper.text()).toContain('SeenFlix présente')
    expect(wrapper.text()).toContain('1999')
  })

  it('utilise « Sans titre » quand le titre est vide', () => {
    const wrapper = mount(PosterImage, { props: { path: null } })
    expect(wrapper.text()).toContain('Sans titre')
    expect(wrapper.find('.poster__caption').exists()).toBe(false)
  })

  it('bascule sur l’affiche de remplacement si l’image échoue, puis réessaie avec un nouveau chemin', async () => {
    const wrapper = mount(PosterImage, { props: { path: '/a.jpg', title: 'Matrix' } })
    await wrapper.find('img').trigger('error')
    expect(wrapper.find('img').exists()).toBe(false)

    await wrapper.setProps({ path: '/b.jpg' })
    expect(wrapper.find('img').attributes('src')).toContain('/b.jpg')
  })
})

describe('SearchLine', () => {
  function mountLine(extra = {}) {
    const wrapper = mount(SearchLine, {
      props: {
        modelValue: '',
        'onUpdate:modelValue': (value) => wrapper.setProps({ modelValue: value }),
        ...extra,
      },
    })
    return wrapper
  }

  it('relie le champ à la valeur du modèle', async () => {
    const wrapper = mountLine({ modelValue: 'dune' })
    expect(wrapper.find('input').element.value).toBe('dune')

    await wrapper.find('input').setValue('matrix')
    expect(wrapper.emitted('update:modelValue').at(-1)).toEqual(['matrix'])
  })

  it('envoie le texte nettoyé à la soumission', async () => {
    const wrapper = mountLine()
    await wrapper.find('input').setValue('  dune  ')
    await wrapper.find('form').trigger('submit')
    expect(wrapper.emitted('submit')).toEqual([['dune']])
  })

  it('affiche l’invite, limite la saisie et signale l’occupation', () => {
    const wrapper = mountLine({ prompt: 'Je veux', busy: true })
    expect(wrapper.find('label').text()).toBe('Je veux')
    expect(wrapper.find('input').attributes('maxlength')).toBe('200')
    expect(wrapper.find('button').attributes('aria-busy')).toBe('true')
    expect(wrapper.find('form').attributes('role')).toBe('search')
  })
})

describe('ProgrammeMarquee', () => {
  const items = [
    { title: 'Parasite', meta: 'Bong · 2019' },
    { title: 'Playtime', meta: 'Tati · 1967' },
  ]

  it('liste les œuvres deux fois (la seconde piste est masquée) avec un lien de recherche', async () => {
    const { wrapper } = await mountApp(ProgrammeMarquee, { props: { label: 'Au programme', items } })
    const tracks = wrapper.findAll('.marquee__track')
    expect(tracks).toHaveLength(2)
    expect(tracks[1].attributes('aria-hidden')).toBe('true')
    expect(wrapper.find('a').attributes('href')).toBe('/recherche?q=Parasite')
    expect(wrapper.text()).toContain('Au programme')
  })

  it('met le défilement en pause', async () => {
    const { wrapper } = await mountApp(ProgrammeMarquee, { props: { label: 'Au programme', items } })
    expect(wrapper.classes()).not.toContain('marquee--paused')

    await wrapper.find('.marquee__toggle').trigger('click')
    expect(wrapper.classes()).toContain('marquee--paused')
    expect(wrapper.find('.marquee__toggle').attributes('aria-pressed')).toBe('true')
  })
})

describe('AppFooter', () => {
  it('propose la navigation et la mention TMDB', async () => {
    const { wrapper } = await mountApp(AppFooter)
    const hrefs = wrapper.findAll('a').map((a) => a.attributes('href'))
    expect(hrefs).toEqual(
      expect.arrayContaining(['/', '/recherche', '/favoris', 'https://www.themoviedb.org']),
    )
    expect(wrapper.text()).toContain('ni approuvé ni certifié par TMDB')
    expect(wrapper.text()).toContain(String(new Date().getFullYear()))
  })
})

describe('PosterCard', () => {
  const item = {
    tmdbId: 603,
    type: 'movie',
    title: 'Matrix',
    overview: '',
    posterPath: null,
    releaseDate: '1999-03-30',
  }

  it('présente l’œuvre avec un lien vers sa fiche', async () => {
    const { wrapper } = await mountApp(PosterCard, { props: { item, index: 3 } })
    expect(wrapper.find('.cell__head').text()).toContain('03')
    expect(wrapper.find('.cell__head').text()).toContain('Film · 1999')
    expect(wrapper.find('h3 a').attributes('href')).toBe('/oeuvre/movie/603')
    expect(wrapper.find('h3').text()).toBe('Matrix')
    expect(wrapper.find('.cell__overview').text()).toContain('Pas de synopsis en français')
  })

  it('affiche le synopsis et le libellé Série', async () => {
    const tv = { ...item, type: 'tv', overview: 'Un prof de chimie.', releaseDate: null }
    const { wrapper } = await mountApp(PosterCard, { props: { item: tv, index: 1 } })
    expect(wrapper.find('.cell__overview').text()).toBe('Un prof de chimie.')
    expect(wrapper.find('.cell__head').text()).toContain('Série')
    expect(wrapper.find('.cell__head').text()).not.toContain('·')
  })

  it('invite un visiteur à se connecter', async () => {
    const { wrapper } = await mountApp(PosterCard, { props: { item, index: 1 } })
    expect(wrapper.text()).toContain('Se connecter pour garder ce billet')
    expect(wrapper.find('.cell__stamp').exists()).toBe(false)
  })

  it('tamponne « En favori » quand l’œuvre est déjà dans le carnet', async () => {
    const { wrapper } = await mountApp(PosterCard, {
      props: { item, index: 1 },
      setup(pinia) {
        useAuthStore(pinia).setTokens({ accessToken: 'acc' })
        useFavoritesStore(pinia).items = [{ id: 9, tmdbId: 603, type: 'movie' }]
      },
    })
    expect(wrapper.find('.cell__stamp').text()).toBe('En favori')
  })
})

describe('AppHeader', () => {
  it('propose connexion et inscription à un visiteur, en gardant la page courante', async () => {
    const { wrapper } = await mountApp(AppHeader, { route: '/recherche?q=dune' })
    const hrefs = wrapper.findAll('a').map((a) => a.attributes('href'))
    const redirectOf = (path) =>
      new URL(hrefs.find((h) => h.startsWith(path)), 'http://seenflix.test').searchParams.get(
        'redirect',
      )
    expect(redirectOf('/connexion')).toBe('/recherche?q=dune')
    expect(redirectOf('/inscription')).toBe('/recherche?q=dune')
    expect(wrapper.text()).not.toContain('Mes favoris')
    expect(wrapper.find('.dateline').text()).toContain('Édition du')
  })

  it('ne garde pas de redirection depuis une page d’authentification', async () => {
    const { wrapper } = await mountApp(AppHeader, { route: '/connexion' })
    const hrefs = wrapper.findAll('a').map((a) => a.attributes('href'))
    expect(hrefs).toContain('/connexion')
    expect(hrefs).toContain('/inscription')
  })

  it('montre le compte, le lien vers les favoris et leur nombre', async () => {
    const { wrapper } = await mountApp(AppHeader, {
      setup(pinia) {
        const auth = useAuthStore(pinia)
        auth.setTokens({ accessToken: 'acc' })
        auth.email = 'alice@example.org'
        const favorites = useFavoritesStore(pinia)
        favorites.items = [{ id: 1 }, { id: 2 }]
        favorites.status = 'ready'
      },
    })
    expect(wrapper.find('.nav__email').text()).toBe('alice@example.org')
    expect(wrapper.find('a[href="/favoris"]').text()).toContain('2')
    expect(wrapper.text()).not.toContain('S’inscrire')
  })

  it('n’affiche pas le nombre tant que les favoris ne sont pas chargés', async () => {
    const { wrapper } = await mountApp(AppHeader, {
      setup: (pinia) => useAuthStore(pinia).setTokens({ accessToken: 'acc' }),
    })
    expect(wrapper.find('.nav__count').exists()).toBe(false)
  })

  it('déconnecte et renvoie à l’accueil depuis une page réservée', async () => {
    const { wrapper, router, pinia } = await mountApp(AppHeader, {
      route: '/favoris',
      setup: (pinia) => useAuthStore(pinia).setTokens({ accessToken: 'acc' }),
    })

    await wrapper.find('.nav__account button').trigger('click')
    await vi.waitFor(() => expect(router.currentRoute.value.name).toBe('home'))

    expect(useAuthStore(pinia).isLoggedIn).toBe(false)
  })

  it('reste sur la page quand elle est publique', async () => {
    const { wrapper, router } = await mountApp(AppHeader, {
      route: '/recherche',
      setup: (pinia) => useAuthStore(pinia).setTokens({ accessToken: 'acc' }),
    })

    await wrapper.find('.nav__account button').trigger('click')

    expect(router.currentRoute.value.name).toBe('search')
  })
})
