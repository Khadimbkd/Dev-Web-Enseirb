const collator = new Intl.Collator('fr', { sensitivity: 'base', numeric: true })

const byRecent = (a, b) => new Date(b.createdAt) - new Date(a.createdAt) || b.id - a.id

export const SORTS = {
  recent: 'Date d’ajout',
  rating: 'Note',
  title: 'Titre',
}

export const FILTERS = {
  all: 'Tous',
  movie: 'Films',
  tv: 'Séries',
}

export function arrangeFavorites(favorites, { type = 'all', sort = 'recent' } = {}, titleOf) {
  const list = type === 'all' ? [...favorites] : favorites.filter((f) => f.type === type)

  if (sort === 'rating') {
    return list.sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0) || byRecent(a, b))
  }
  if (sort === 'title') {
    const title = (f) => titleOf?.(f) ?? ''
    return list.sort((a, b) => collator.compare(title(a), title(b)) || byRecent(a, b))
  }
  return list.sort(byRecent)
}

export function countByType(favorites) {
  return favorites.reduce(
    (acc, f) => {
      acc.all += 1
      acc[f.type] += 1
      return acc
    },
    { all: 0, movie: 0, tv: 0 },
  )
}
