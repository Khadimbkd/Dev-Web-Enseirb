import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/api/auth', () => ({
  login: vi.fn(),
  register: vi.fn(),
}))

import * as authApi from '@/api/auth'
import { useAuthStore } from '@/stores/auth'

function memoryStorage() {
  const data = new Map()
  return {
    get length() {
      return data.size
    },
    getItem: (key) => (data.has(key) ? data.get(key) : null),
    setItem: (key, value) => data.set(key, String(value)),
    removeItem: (key) => data.delete(key),
    clear: () => data.clear(),
  }
}

describe('store auth', () => {
  beforeEach(() => {
    vi.stubGlobal('localStorage', memoryStorage())
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('enregistre les jetons et l’e-mail après connexion', async () => {
    authApi.login.mockResolvedValue({ accessToken: 'acc-1', refreshToken: 'ref-1' })
    const auth = useAuthStore()

    await auth.login('alice@example.org', 'Passw0rd!')

    expect(auth.isLoggedIn).toBe(true)
    expect(localStorage.getItem('accessToken')).toBe('acc-1')
    expect(localStorage.getItem('refreshToken')).toBe('ref-1')
    expect(localStorage.getItem('email')).toBe('alice@example.org')
  })

  it('restaure la session depuis le localStorage', () => {
    localStorage.setItem('accessToken', 'acc-2')
    localStorage.setItem('refreshToken', 'ref-2')
    localStorage.setItem('email', 'bob@example.org')

    const auth = useAuthStore()

    expect(auth.isLoggedIn).toBe(true)
    expect(auth.email).toBe('bob@example.org')
  })

  it('remplace les deux jetons lors d’une rotation', () => {
    const auth = useAuthStore()
    auth.setTokens({ accessToken: 'acc-3', refreshToken: 'ref-3' })
    expect(auth.refreshToken).toBe('ref-3')
    expect(localStorage.getItem('refreshToken')).toBe('ref-3')
  })

  it('vide la session à la déconnexion', async () => {
    authApi.login.mockResolvedValue({ accessToken: 'acc-1', refreshToken: 'ref-1' })
    const auth = useAuthStore()
    await auth.login('alice@example.org', 'Passw0rd!')

    auth.logout()

    expect(auth.isLoggedIn).toBe(false)
    expect(localStorage.length).toBe(0)
  })

  it('inscrit puis connecte l’utilisateur', async () => {
    authApi.register.mockResolvedValue({ id: 1, email: 'new@example.org' })
    authApi.login.mockResolvedValue({ accessToken: 'acc-4', refreshToken: 'ref-4' })
    const auth = useAuthStore()

    await auth.register('new@example.org', 'motdepasse')

    expect(authApi.register).toHaveBeenCalledWith('new@example.org', 'motdepasse')
    expect(auth.accessToken).toBe('acc-4')
  })

  it('ne modifie pas la session si la connexion échoue', async () => {
    authApi.login.mockRejectedValue(new Error('401'))
    const auth = useAuthStore()

    await expect(auth.login('alice@example.org', 'mauvais')).rejects.toThrow()
    expect(auth.isLoggedIn).toBe(false)
  })

  it('se resynchronise sur les jetons écrits par un autre onglet', () => {
    const auth = useAuthStore()
    auth.setTokens({ accessToken: 'acc-5', refreshToken: 'ref-5' })

    localStorage.setItem('accessToken', 'acc-6')
    localStorage.setItem('refreshToken', 'ref-6')
    auth.syncFromStorage()
    expect(auth.refreshToken).toBe('ref-6')

    localStorage.clear()
    auth.syncFromStorage()
    expect(auth.isLoggedIn).toBe(false)
  })
})
