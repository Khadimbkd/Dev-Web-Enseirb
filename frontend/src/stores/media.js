import { defineStore } from 'pinia'
import { ref } from 'vue'
import { getMediaDetails } from '@/api/movies'
import { mediaKey } from '@/lib/tmdb'

export const useMediaStore = defineStore('media', () => {
  const entries = ref({})
  const inflight = new Map()

  function entry(type, tmdbId) {
    return entries.value[mediaKey(type, tmdbId)] ?? null
  }

  function details(type, tmdbId) {
    return entry(type, tmdbId)?.data ?? null
  }

  function fetch(type, tmdbId) {
    const key = mediaKey(type, tmdbId)
    const current = entries.value[key]
    if (current?.status === 'ready') return Promise.resolve(current.data)
    if (inflight.has(key)) return inflight.get(key)

    entries.value[key] = { status: 'loading', data: null, error: null }
    const request = getMediaDetails(type, tmdbId)
      .then((data) => {
        entries.value[key] = { status: 'ready', data, error: null }
        return data
      })
      .catch((error) => {
        entries.value[key] = { status: 'error', data: null, error }
        throw error
      })
      .finally(() => inflight.delete(key))
    inflight.set(key, request)
    return request
  }

  return { entries, entry, details, fetch }
})
