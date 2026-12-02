import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import * as authApi from '@/api/auth'

const KEYS = ['accessToken', 'refreshToken', 'email']

function read(key) {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

function write(key, value) {
  try {
    if (value) localStorage.setItem(key, value)
    else localStorage.removeItem(key)
  } catch {
    /* stockage indisponible (navigation privée stricte) : la session reste en mémoire */
  }
}

export const useAuthStore = defineStore('auth', () => {
  const accessToken = ref(read('accessToken'))
  const refreshToken = ref(read('refreshToken'))
  const email = ref(read('email'))

  const isLoggedIn = computed(() => Boolean(accessToken.value))

  function setTokens(tokens) {
    accessToken.value = tokens.accessToken
    write('accessToken', tokens.accessToken)
    if (tokens.refreshToken) {
      refreshToken.value = tokens.refreshToken
      write('refreshToken', tokens.refreshToken)
    }
  }

  async function login(emailValue, password) {
    const tokens = await authApi.login(emailValue, password)
    setTokens(tokens)
    email.value = emailValue
    write('email', emailValue)
  }

  async function register(emailValue, password) {
    await authApi.register(emailValue, password)
    await login(emailValue, password)
  }

  function syncFromStorage() {
    accessToken.value = read('accessToken')
    refreshToken.value = read('refreshToken')
    email.value = read('email')
  }

  function logout() {
    accessToken.value = null
    refreshToken.value = null
    email.value = null
    KEYS.forEach((key) => write(key, null))
  }

  return {
    accessToken,
    refreshToken,
    email,
    isLoggedIn,
    setTokens,
    login,
    register,
    logout,
    syncFromStorage,
  }
})
