import { describe, expect, it } from 'vitest'
import { arrangeFavorites, countByType } from '@/lib/favorites'

const list = [
  { id: 1, tmdbId: 603, type: 'movie', rating: 4, createdAt: '2026-01-01T10:00:00Z' },
  { id: 2, tmdbId: 1396, type: 'tv', rating: null, createdAt: '2026-03-01T10:00:00Z' },
  { id: 3, tmdbId: 27205, type: 'movie', rating: 5, createdAt: '2026-02-01T10:00:00Z' },
  { id: 4, tmdbId: 1399, type: 'tv', rating: 4, createdAt: '2026-04-01T10:00:00Z' },
]

const titles = { 603: 'Matrix', 1396: 'Breaking Bad', 27205: 'Inception', 1399: 'Game of Thrones' }
const titleOf = (f) => titles[f.tmdbId]
const ids = (items) => items.map((f) => f.id)

describe('arrangeFavorites', () => {
  it('trie par date d’ajout, du plus récent au plus ancien, par défaut', () => {
    expect(ids(arrangeFavorites(list))).toEqual([4, 2, 3, 1])
  })

  it('trie par note décroissante, les œuvres non notées en dernier', () => {
    expect(ids(arrangeFavorites(list, { sort: 'rating' }))).toEqual([3, 4, 1, 2])
  })

  it('trie par titre selon l’ordre alphabétique français', () => {
    expect(ids(arrangeFavorites(list, { sort: 'title' }, titleOf))).toEqual([2, 4, 3, 1])
  })

  it('filtre par type sans modifier la liste d’origine', () => {
    const copy = [...list]
    expect(ids(arrangeFavorites(list, { type: 'tv' }))).toEqual([4, 2])
    expect(ids(arrangeFavorites(list, { type: 'movie', sort: 'rating' }))).toEqual([3, 1])
    expect(list).toEqual(copy)
  })
})

describe('countByType', () => {
  it('compte les films et les séries', () => {
    expect(countByType(list)).toEqual({ all: 4, movie: 2, tv: 2 })
    expect(countByType([])).toEqual({ all: 0, movie: 0, tv: 0 })
  })
})
