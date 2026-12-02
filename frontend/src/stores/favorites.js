import { defineStore } from 'pinia'
import { ref, computed, watch } from 'vue'
import * as favoritesApi from '@/api/favorites'
import { errorCode } from '@/lib/errors'
import { mediaKey } from '@/lib/tmdb'
import { useAuthStore } from './auth'

export const useFavoritesStore = defineStore('favorites', () => {
  const auth = useAuthStore()

  const items = ref([])
  const status = ref('idle')
  const error = ref(null)
  let pending = null
  let generation = 0

  const byMedia = computed(() => new Map(items.value.map((f) => [mediaKey(f.type, f.tmdbId), f])))
  const count = computed(() => items.value.length)

  function find(type, tmdbId) {
    return byMedia.value.get(mediaKey(type, Number(tmdbId))) ?? null
  }

  function load({ force = false } = {}) {
    if (!auth.isLoggedIn) return Promise.resolve([])
    if (pending) return pending
    if (status.value === 'ready' && !force) return Promise.resolve(items.value)

    if (status.value !== 'ready') status.value = 'loading'
    error.value = null
    const run = generation
    const request = favoritesApi
      .listFavorites()
      .then((list) => {
        if (run !== generation) return []
        items.value = list
        status.value = 'ready'
        return list
      })
      .catch((err) => {
        if (run !== generation) return []
        error.value = err
        status.value = 'error'
        throw err
      })
      .finally(() => {
        if (pending === request) pending = null
      })
    pending = request
    return request
  }

  async function add({ tmdbId, type, rating, comment }) {
    try {
      const favorite = await favoritesApi.addFavorite({
        tmdbId: Number(tmdbId),
        type,
        rating,
        comment,
      })
      items.value = [favorite, ...items.value]
      return favorite
    } catch (err) {
      if (errorCode(err) !== 'FAVORITE_ALREADY_EXISTS') throw err
      await load({ force: true })
      return find(type, tmdbId)
    }
  }

  async function remove(id) {
    const index = items.value.findIndex((f) => f.id === id)
    if (index === -1) return null
    const [removed] = items.value.splice(index, 1)
    try {
      await favoritesApi.removeFavorite(id)
      return removed
    } catch (err) {
      if (errorCode(err) === 'FAVORITE_NOT_FOUND') return removed
      items.value.splice(index, 0, removed)
      throw err
    }
  }

  async function update(id, changes) {
    const updated = await favoritesApi.updateFavorite(id, changes)
    items.value = items.value.map((f) => (f.id === id ? updated : f))
    return updated
  }

  function reset() {
    generation += 1
    pending = null
    items.value = []
    status.value = 'idle'
    error.value = null
  }

  watch(
    () => auth.isLoggedIn,
    (loggedIn) => {
      if (!loggedIn) reset()
    },
  )

  watch(
    () => auth.email,
    (now, before) => {
      if (!before || !now || now === before) return
      reset()
      load().catch(() => {})
    },
  )

  return { items, status, error, count, find, load, add, remove, update, reset }
})
