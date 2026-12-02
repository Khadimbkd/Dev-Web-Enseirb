import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { api, connectSession } from '@/api/client'

function reply(config, status, data) {
  const response = { status, data, headers: {}, config, statusText: String(status) }
  if (status >= 400) {
    const error = new Error(`HTTP ${status}`)
    error.isAxiosError = true
    error.config = config
    error.response = response
    return Promise.reject(error)
  }
  return Promise.resolve(response)
}

describe('client API : renouvellement du token', () => {
  let session
  let calls

  beforeEach(() => {
    calls = []
    session = {
      access: 'expired',
      refresh: 'ref-1',
      expired: false,
    }
    connectSession({
      getAccessToken: () => session.access,
      getRefreshToken: () => session.refresh,
      setTokens: ({ accessToken, refreshToken }) => {
        session.access = accessToken
        session.refresh = refreshToken
      },
      expire: vi.fn(() => {
        session.expired = true
      }),
    })
  })

  afterEach(() => {
    delete api.defaults.adapter
  })

  function useServer(handler) {
    api.defaults.adapter = (config) => {
      calls.push({ url: config.url, auth: config.headers.Authorization, data: config.data })
      return handler(config)
    }
  }

  it('renouvelle une seule fois pour des requêtes simultanées puis les rejoue', async () => {
    useServer((config) => {
      if (config.url === '/auth/refresh') {
        return reply(config, 200, { accessToken: 'fresh', refreshToken: 'ref-2' })
      }
      if (config.headers.Authorization === 'Bearer fresh') return reply(config, 200, ['ok'])
      return reply(config, 401, { error: { code: 'INVALID_TOKEN' } })
    })

    const [a, b] = await Promise.all([api.get('/me/favorites'), api.get('/me/favorites')])

    expect(a.data).toEqual(['ok'])
    expect(b.data).toEqual(['ok'])
    expect(calls.filter((c) => c.url === '/auth/refresh')).toHaveLength(1)
    expect(session.refresh).toBe('ref-2')
    expect(session.expired).toBe(false)
  })

  it('ferme la session si le refresh token est refusé, sans boucler', async () => {
    useServer((config) =>
      reply(config, 401, {
        error: { code: config.url === '/auth/refresh' ? 'INVALID_REFRESH_TOKEN' : 'INVALID_TOKEN' },
      }),
    )

    await expect(api.get('/me/favorites')).rejects.toMatchObject({
      response: { status: 401 },
    })
    expect(session.expired).toBe(true)
    expect(calls.map((c) => c.url)).toEqual(['/me/favorites', '/auth/refresh'])
  })

  it('garde la session si le refresh échoue pour une raison réseau', async () => {
    useServer((config) => {
      if (config.url === '/auth/refresh') {
        const error = new Error('Network Error')
        error.config = config
        return Promise.reject(error)
      }
      return reply(config, 401, { error: { code: 'INVALID_TOKEN' } })
    })

    await expect(api.get('/me/favorites')).rejects.toMatchObject({ response: { status: 401 } })
    expect(session.expired).toBe(false)
    expect(session.refresh).toBe('ref-1')
  })

  it('adopte les tokens renouvelés par un autre onglet au lieu de fermer la session', async () => {
    useServer((config) => {
      if (config.url === '/auth/refresh') {
        session.access = 'from-other-tab'
        session.refresh = 'ref-other'
        return reply(config, 401, { error: { code: 'INVALID_REFRESH_TOKEN' } })
      }
      if (config.headers.Authorization === 'Bearer from-other-tab') {
        return reply(config, 200, ['ok'])
      }
      return reply(config, 401, { error: { code: 'INVALID_TOKEN' } })
    })

    const { data } = await api.get('/me/favorites')
    expect(data).toEqual(['ok'])
    expect(session.expired).toBe(false)
  })

  it('laisse passer les erreurs 401 des routes /auth', async () => {
    useServer((config) => reply(config, 401, { error: { code: 'INVALID_CREDENTIALS' } }))

    await expect(api.post('/auth/login', {})).rejects.toBeTruthy()
    expect(calls).toHaveLength(1)
    expect(calls[0].auth).toBeUndefined()
    expect(session.expired).toBe(false)
  })
})
