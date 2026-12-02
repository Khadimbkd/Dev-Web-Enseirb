import { createPinia, setActivePinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import { flushPromises, mount } from '@vue/test-utils'

// localStorage en mémoire : indépendant de l'environnement jsdom
export function memoryStorage() {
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

const Blank = { render: () => null }

// Mêmes noms et chemins que le vrai routeur, avec des pages vides
export function makeRouter() {
  return createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', name: 'home', component: Blank },
      { path: '/connexion', name: 'login', component: Blank, meta: { guestOnly: true } },
      { path: '/inscription', name: 'register', component: Blank, meta: { guestOnly: true } },
      { path: '/recherche', name: 'search', component: Blank },
      { path: '/oeuvre/:type/:id', name: 'media', component: Blank },
      { path: '/favoris', name: 'favorites', component: Blank, meta: { requiresAuth: true } },
      { path: '/:pathMatch(.*)*', name: 'not-found', component: Blank },
    ],
  })
}

// Monte un composant avec Pinia et le routeur de test, positionné sur `route`
// `setup(pinia)` s'exécute avant le montage : pour préparer la session ou les stores
export async function mountApp(
  component,
  { route = '/', props = {}, attachTo, slots, setup } = {},
) {
  const pinia = createPinia()
  setActivePinia(pinia)
  setup?.(pinia)
  const router = makeRouter()
  router.push(route)
  await router.isReady()
  const wrapper = mount(component, {
    props,
    slots,
    attachTo,
    global: { plugins: [pinia, router] },
  })
  await flushPromises()
  return { wrapper, router, pinia }
}

export function apiError(code, status = 400, message = 'erreur') {
  return { response: { status, data: { error: { code, message } } } }
}

// Le texte français utilise des espaces insécables (fines ou non) : on les ramène à des espaces simples
export const plain = (value) => String(value).replace(/[  ]/g, ' ')
