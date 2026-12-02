import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { apiError, memoryStorage, mountApp, plain } from './helpers'

vi.mock('@/api/auth', () => ({ login: vi.fn(), register: vi.fn() }))
vi.mock('@/api/favorites', () => ({
  listFavorites: vi.fn(),
  addFavorite: vi.fn(),
  removeFavorite: vi.fn(),
  updateFavorite: vi.fn(),
}))

import * as authApi from '@/api/auth'
import AuthView from '@/views/AuthView.vue'
import { useAuthStore } from '@/stores/auth'

const tokens = { accessToken: 'acc', refreshToken: 'ref' }

async function mountAuth(mode = 'login', route = '/connexion') {
  return mountApp(AuthView, { props: { mode }, route, attachTo: document.body })
}

async function fill(wrapper, { email, password, confirmation }) {
  if (email !== undefined) await wrapper.find('#auth-email').setValue(email)
  if (password !== undefined) await wrapper.find('#auth-password').setValue(password)
  if (confirmation !== undefined) await wrapper.find('#auth-confirmation').setValue(confirmation)
}

beforeEach(() => {
  vi.clearAllMocks()
  vi.stubGlobal('localStorage', memoryStorage())
})

afterEach(() => {
  document.body.innerHTML = ''
})

describe('AuthView : connexion', () => {
  it('affiche le formulaire de connexion et le compte de démonstration', async () => {
    const { wrapper } = await mountAuth()
    expect(wrapper.find('h1').text()).toContain('Bon retour')
    expect(wrapper.find('#auth-confirmation').exists()).toBe(false)
    expect(wrapper.find('.card__demo').text()).toContain('alice@example.org')
    expect(wrapper.find('.card__submit').text()).toContain('Se connecter')
  })

  it('refuse un formulaire vide, affiche les erreurs et met le focus sur le premier champ fautif', async () => {
    const { wrapper } = await mountAuth()

    await wrapper.find('form').trigger('submit')

    expect(authApi.login).not.toHaveBeenCalled()
    expect(wrapper.find('#auth-email-error').text()).toBe('Indiquez votre adresse e-mail.')
    expect(wrapper.find('#auth-password-error').text()).toBe('Indiquez votre mot de passe.')
    expect(wrapper.find('#auth-email').attributes('aria-invalid')).toBe('true')
    expect(document.activeElement).toBe(wrapper.find('#auth-email').element)
  })

  it('affiche l’erreur d’un champ dès qu’on le quitte', async () => {
    const { wrapper } = await mountAuth()
    expect(wrapper.find('#auth-email-error').text()).toBe('')

    await wrapper.find('#auth-email').setValue('pas-un-email')
    await wrapper.find('#auth-email').trigger('blur')

    expect(wrapper.find('#auth-email-error').text()).toBe('Cette adresse e-mail semble incomplète.')
  })

  it('connecte l’utilisateur et l’envoie vers ses favoris', async () => {
    authApi.login.mockResolvedValue(tokens)
    const { wrapper, router, pinia } = await mountAuth()

    await fill(wrapper, { email: '  alice@example.org ', password: 'Passw0rd!' })
    await wrapper.find('form').trigger('submit')
    await flushPromises()

    expect(authApi.login).toHaveBeenCalledWith('alice@example.org', 'Passw0rd!')
    expect(useAuthStore(pinia).isLoggedIn).toBe(true)
    expect(router.currentRoute.value.fullPath).toBe('/favoris')
  })

  it('revient à la page demandée avant la connexion', async () => {
    authApi.login.mockResolvedValue(tokens)
    const { wrapper, router } = await mountAuth('login', '/connexion?redirect=%2Frecherche')

    await fill(wrapper, { email: 'alice@example.org', password: 'Passw0rd!' })
    await wrapper.find('form').trigger('submit')
    await flushPromises()

    expect(router.currentRoute.value.fullPath).toBe('/recherche')
  })

  it('refuse une redirection vers un autre site', async () => {
    authApi.login.mockResolvedValue(tokens)
    const { wrapper, router } = await mountAuth('login', '/connexion?redirect=%2F%2Fevil.example')

    await fill(wrapper, { email: 'alice@example.org', password: 'Passw0rd!' })
    await wrapper.find('form').trigger('submit')
    await flushPromises()

    expect(router.currentRoute.value.fullPath).toBe('/favoris')
  })

  it('affiche l’erreur du serveur et reste sur la page', async () => {
    authApi.login.mockRejectedValue(apiError('INVALID_CREDENTIALS', 401))
    const { wrapper, router } = await mountAuth()

    await fill(wrapper, { email: 'alice@example.org', password: 'mauvais-mdp' })
    await wrapper.find('form').trigger('submit')
    await flushPromises()

    expect(wrapper.find('[role="alert"]').text()).toBe('Adresse e-mail ou mot de passe incorrect.')
    expect(router.currentRoute.value.path).toBe('/connexion')
    expect(wrapper.find('.card__submit').attributes('disabled')).toBeUndefined()
  })

  it('désactive le bouton pendant la vérification', async () => {
    authApi.login.mockReturnValue(new Promise(() => {}))
    const { wrapper } = await mountAuth()

    await fill(wrapper, { email: 'alice@example.org', password: 'Passw0rd!' })
    await wrapper.find('form').trigger('submit')

    expect(wrapper.find('.card__submit').attributes('disabled')).toBeDefined()
    expect(wrapper.find('.card__submit').text()).toContain('Vérification…')
  })

  it('remplit les champs avec le compte de démonstration', async () => {
    const { wrapper } = await mountAuth()
    await wrapper.find('.card__demo button').trigger('click')
    expect(wrapper.find('#auth-email').element.value).toBe('alice@example.org')
    expect(wrapper.find('#auth-password').element.value).toBe('Passw0rd!')
  })

  it('affiche ou masque le mot de passe', async () => {
    const { wrapper } = await mountAuth()
    expect(wrapper.find('#auth-password').attributes('type')).toBe('password')

    await wrapper.find('.card__reveal').trigger('click')
    expect(wrapper.find('#auth-password').attributes('type')).toBe('text')
    expect(wrapper.find('.card__reveal').text()).toBe('Masquer')

    await wrapper.find('.card__reveal').trigger('click')
    expect(wrapper.find('#auth-password').attributes('type')).toBe('password')
  })

  it('prévient quand la session a expiré', async () => {
    const { wrapper } = await mountAuth('login', '/connexion?session=expiree')
    expect(wrapper.find('.notice[role="status"]').text()).toContain('Votre session a expiré')
  })

  it('conserve la redirection dans les onglets de connexion et d’inscription', async () => {
    const { wrapper } = await mountAuth('login', '/connexion?redirect=%2Frecherche')
    const hrefs = wrapper.findAll('.card__tab').map((a) => a.attributes('href'))
    expect(hrefs[0]).toContain('/connexion')
    expect(hrefs[1]).toContain('/inscription')
    expect(hrefs.every((h) => h.includes('redirect='))).toBe(true)
  })
})

describe('AuthView : inscription', () => {
  it('affiche le formulaire d’inscription sans compte de démonstration', async () => {
    const { wrapper } = await mountAuth('register', '/inscription')
    expect(wrapper.find('h1').text()).toContain('carte')
    expect(wrapper.find('#auth-confirmation').exists()).toBe(true)
    expect(plain(wrapper.find('#auth-password-hint').text())).toBe('Au moins 8 caractères.')
    expect(wrapper.find('.card__demo').exists()).toBe(false)
  })

  it('vérifie la longueur du mot de passe et sa confirmation', async () => {
    const { wrapper } = await mountAuth('register', '/inscription')

    await fill(wrapper, { email: 'a@b.fr', password: 'court', confirmation: 'autre' })
    await wrapper.find('form').trigger('submit')

    expect(authApi.register).not.toHaveBeenCalled()
    expect(plain(wrapper.find('#auth-password-error').text())).toContain('au moins 8 caractères')
    expect(wrapper.find('#auth-confirmation-error').text()).toBe(
      'Les deux mots de passe ne correspondent pas.',
    )
  })

  it('crée le compte puis connecte l’utilisateur', async () => {
    authApi.register.mockResolvedValue({ id: 1, email: 'bob@example.org' })
    authApi.login.mockResolvedValue(tokens)
    const { wrapper, router } = await mountAuth('register', '/inscription')

    await fill(wrapper, {
      email: 'bob@example.org',
      password: 'MotDePasse1',
      confirmation: 'MotDePasse1',
    })
    await wrapper.find('form').trigger('submit')
    await flushPromises()

    expect(authApi.register).toHaveBeenCalledWith('bob@example.org', 'MotDePasse1')
    expect(authApi.login).toHaveBeenCalledWith('bob@example.org', 'MotDePasse1')
    expect(router.currentRoute.value.fullPath).toBe('/favoris')
  })

  it('signale une adresse déjà utilisée', async () => {
    authApi.register.mockRejectedValue(apiError('EMAIL_ALREADY_EXISTS', 409))
    const { wrapper } = await mountAuth('register', '/inscription')

    await fill(wrapper, {
      email: 'alice@example.org',
      password: 'MotDePasse1',
      confirmation: 'MotDePasse1',
    })
    await wrapper.find('form').trigger('submit')
    await flushPromises()

    expect(wrapper.find('[role="alert"]').text()).toContain('Un compte existe déjà')
    expect(authApi.login).not.toHaveBeenCalled()
  })

  it('efface l’erreur du serveur quand on change de formulaire', async () => {
    authApi.login.mockRejectedValue(apiError('INVALID_CREDENTIALS', 401))
    const { wrapper } = await mountAuth()

    await fill(wrapper, { email: 'alice@example.org', password: 'mauvais-mdp' })
    await wrapper.find('form').trigger('submit')
    await flushPromises()
    expect(wrapper.find('[role="alert"]').exists()).toBe(true)

    await wrapper.setProps({ mode: 'register' })

    expect(wrapper.find('[role="alert"]').exists()).toBe(false)
    expect(wrapper.find('#auth-confirmation').exists()).toBe(true)
  })
})
