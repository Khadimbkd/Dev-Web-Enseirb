import '@fontsource-variable/fraunces/full.css'
import '@fontsource-variable/fraunces/full-italic.css'
import '@fontsource-variable/archivo-narrow/index.css'
import '@fontsource/ibm-plex-mono/400.css'
import '@fontsource/ibm-plex-mono/500.css'
import './assets/main.css'

import { createApp } from 'vue'
import { createPinia } from 'pinia'

import App from './App.vue'
import router from './router'
import { connectSession } from './api/client'
import { useAuthStore } from './stores/auth'

const app = createApp(App)
const pinia = createPinia()

app.use(pinia)
app.use(router)

const auth = useAuthStore(pinia)

connectSession({
  getAccessToken: () => auth.accessToken,
  getRefreshToken: () => auth.refreshToken,
  setTokens: (tokens) => auth.setTokens(tokens),
  expire() {
    auth.logout()
    const current = router.currentRoute.value
    if (current.name !== 'login') {
      router.push({ name: 'login', query: { redirect: current.fullPath, session: 'expiree' } })
    }
  },
})

window.addEventListener('storage', (event) => {
  if (event.key !== null && !['accessToken', 'refreshToken', 'email'].includes(event.key)) return
  auth.syncFromStorage()
  const current = router.currentRoute.value
  if (!auth.isLoggedIn && current.meta.requiresAuth) {
    router.push({ name: 'login', query: { redirect: current.fullPath } })
  }
})

app.mount('#app')
