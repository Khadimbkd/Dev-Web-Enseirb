import axios from 'axios'

const SESSION_KEYS = ['accessToken', 'refreshToken', 'email']

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:3000',
  timeout: 10000,
})

// Les routes /auth (login, register) n'utilisent pas le token et gèrent elles-mêmes leurs 401.
function isAuthRequest(config) {
  return (config?.url || '').startsWith('/auth/')
}

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('accessToken')
  if (token && !isAuthRequest(config)) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// Token expiré ou invalide : on vide la session et on renvoie vers la page de connexion.
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && !isAuthRequest(error.config)) {
      SESSION_KEYS.forEach((key) => localStorage.removeItem(key))
      if (window.location.pathname !== '/login') {
        const redirect = encodeURIComponent(window.location.pathname + window.location.search)
        window.location.assign(`/login?redirect=${redirect}`)
      }
    }
    return Promise.reject(error)
  },
)
