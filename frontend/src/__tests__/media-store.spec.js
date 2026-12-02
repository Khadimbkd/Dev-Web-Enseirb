import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/api/movies', () => ({ getMediaDetails: vi.fn(), searchMedia: vi.fn() }))

import { getMediaDetails } from '@/api/movies'
import { useMediaStore } from '@/stores/media'

describe('store media', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('ne connaît rien d’une œuvre avant de l’avoir chargée', () => {
    const media = useMediaStore()
    expect(media.entry('movie', 603)).toBeNull()
    expect(media.details('movie', 603)).toBeNull()
  })

  it('charge une fiche et la garde en mémoire', async () => {
    getMediaDetails.mockResolvedValue({ tmdbId: 603, title: 'Matrix' })
    const media = useMediaStore()

    await media.fetch('movie', 603)

    expect(media.entry('movie', 603).status).toBe('ready')
    expect(media.details('movie', 603)).toEqual({ tmdbId: 603, title: 'Matrix' })
  })

  it('ne recharge pas une fiche déjà prête', async () => {
    getMediaDetails.mockResolvedValue({ tmdbId: 603, title: 'Matrix' })
    const media = useMediaStore()

    await media.fetch('movie', 603)
    const again = await media.fetch('movie', 603)

    expect(again.title).toBe('Matrix')
    expect(getMediaDetails).toHaveBeenCalledTimes(1)
  })

  it('partage une seule requête entre des appels simultanés', async () => {
    let resolve
    getMediaDetails.mockReturnValue(new Promise((r) => (resolve = r)))
    const media = useMediaStore()

    const first = media.fetch('tv', 1396)
    const second = media.fetch('tv', 1396)
    expect(media.entry('tv', 1396).status).toBe('loading')
    resolve({ tmdbId: 1396, title: 'Breaking Bad' })

    expect(await first).toBe(await second)
    expect(getMediaDetails).toHaveBeenCalledTimes(1)
  })

  it('mémorise l’erreur, la propage, et permet de réessayer', async () => {
    const failure = new Error('TMDB indisponible')
    getMediaDetails.mockRejectedValueOnce(failure)
    const media = useMediaStore()

    await expect(media.fetch('movie', 1)).rejects.toBe(failure)
    expect(media.entry('movie', 1)).toMatchObject({ status: 'error', error: failure, data: null })

    getMediaDetails.mockResolvedValueOnce({ tmdbId: 1, title: 'Retour' })
    await media.fetch('movie', 1)
    expect(media.entry('movie', 1).status).toBe('ready')
    expect(getMediaDetails).toHaveBeenCalledTimes(2)
  })

  it('distingue un film d’une série de même identifiant', async () => {
    getMediaDetails.mockImplementation(async (type) => ({ tmdbId: 1, type }))
    const media = useMediaStore()

    await media.fetch('movie', 1)
    await media.fetch('tv', 1)

    expect(media.details('movie', 1).type).toBe('movie')
    expect(media.details('tv', 1).type).toBe('tv')
  })
})
