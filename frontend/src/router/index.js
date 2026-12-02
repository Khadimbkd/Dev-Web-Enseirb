import { createRouter, createWebHistory } from 'vue-router'
import HomeView from '@/views/HomeView.vue'
import { useAuthStore } from '@/stores/auth'
import { setDocumentTitle } from '@/composables/useDocumentTitle'

const AuthView = () => import('@/views/AuthView.vue')

export const routes = [
  { path: '/', name: 'home', component: HomeView, meta: { title: null } },
  {
    path: '/connexion',
    name: 'login',
    component: AuthView,
    props: { mode: 'login' },
    meta: { title: 'Connexion', guestOnly: true },
  },
  {
    path: '/inscription',
    name: 'register',
    component: AuthView,
    props: { mode: 'register' },
    meta: { title: 'Inscription', guestOnly: true },
  },
  {
    path: '/recherche',
    name: 'search',
    component: () => import('@/views/SearchView.vue'),
    meta: { title: 'Recherche' },
  },
  {
    path: '/oeuvre/:type(movie|tv)/:id(\\d+)',
    name: 'media',
    component: () => import('@/views/MediaView.vue'),
    props: true,
    meta: { title: 'Fiche' },
  },
  {
    path: '/favoris',
    name: 'favorites',
    component: () => import('@/views/FavoritesView.vue'),
    meta: { title: 'Mes favoris', requiresAuth: true },
  },
  { path: '/login', redirect: (to) => ({ name: 'login', query: to.query }) },
  { path: '/register', redirect: (to) => ({ name: 'register', query: to.query }) },
  { path: '/search', redirect: (to) => ({ name: 'search', query: to.query }) },
  { path: '/favorites', redirect: { name: 'favorites' } },
  {
    path: '/:pathMatch(.*)*',
    name: 'not-found',
    component: () => import('@/views/NotFoundView.vue'),
    meta: { title: 'Bobine introuvable' },
  },
]

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
  scrollBehavior(to, from, savedPosition) {
    if (savedPosition) return savedPosition
    if (to.name === from.name && to.path === from.path) return false
    return { top: 0 }
  },
})

router.beforeEach((to) => {
  const auth = useAuthStore()
  if (to.meta.requiresAuth && !auth.isLoggedIn) {
    return { name: 'login', query: { redirect: to.fullPath } }
  }
  if (to.meta.guestOnly && auth.isLoggedIn) {
    return { name: 'favorites' }
  }
})

router.afterEach((to) => {
  setDocumentTitle(to.meta.title)
})

export default router
