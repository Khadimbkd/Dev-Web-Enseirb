const NBSP = ' '

export function yearOf(date) {
  return date ? String(date).slice(0, 4) : null
}

export function formatRuntime(minutes) {
  if (!minutes) return null
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  if (!h) return `${m}${NBSP}min`
  return m ? `${h}${NBSP}h${NBSP}${String(m).padStart(2, '0')}` : `${h}${NBSP}h`
}

export function formatScore(value) {
  if (value == null || value === 0) return null
  return value.toLocaleString('fr-FR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })
}

export function formatDate(iso, options = { day: 'numeric', month: 'long', year: 'numeric' }) {
  if (!iso) return null
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return null
  return new Intl.DateTimeFormat('fr-FR', options).format(date)
}

export function formatStampDate(iso) {
  return formatDate(iso, { day: '2-digit', month: '2-digit', year: '2-digit' })
}

export function plural(count, singular, pluralForm = `${singular}s`) {
  return `${count}${NBSP}${count > 1 ? pluralForm : singular}`
}

export function typeLabel(type) {
  return type === 'tv' ? 'Série' : 'Film'
}

export function padIndex(n) {
  return String(n).padStart(2, '0')
}
