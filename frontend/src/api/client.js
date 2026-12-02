import axios from 'axios'

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:3000',
  timeout: 10000,
})

let session = null
let refreshing = null

export function connectSession(handlers) {
  session = handlers
}

function isAuthRequest(config) {
  return (config?.url || '').startsWith('/auth/')
}

function isRefusedRefresh(error) {
  if (error?.noToken) return true
  const status = error?.response?.status
  return status === 400 || status === 401
}

function refreshTokens() {
  if (!refreshing) {
    const sent = session.getRefreshToken()
    refreshing = (
      sent
        ? api.post('/auth/refresh', { refreshToken: sent })
        : Promise.reject(Object.assign(new Error('Aucun refresh token'), { noToken: true }))
    )
      .then(({ data }) => session.setTokens(data))
      .catch((error) => {
        // Un autre onglet a pu faire tourner le refresh token entre-temps.
        const current = session.getRefreshToken()
        if (sent && current && current !== sent) return
        throw error
      })
      .finally(() => {
        refreshing = null
      })
  }
  return refreshing
}

api.interceptors.request.use((config) => {
  const token = session?.getAccessToken()
  if (token && !isAuthRequest(config)) {
    config.headers.Authorization = `Bearer ${token}`
    config.sentToken = token
  }
  return config
})

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const { config, response } = error
    if (
      !session ||
      response?.status !== 401 ||
      !config ||
      isAuthRequest(config) ||
      config.retried
    ) {
      throw error
    }
    config.retried = true

    if (!config.sentToken || config.sentToken === session.getAccessToken()) {
      try {
        await refreshTokens()
      } catch (refreshError) {
        if (isRefusedRefresh(refreshError)) session.expire()
        throw error
      }
    }
    return api(config)
  },
)
