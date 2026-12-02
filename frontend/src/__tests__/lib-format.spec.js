import { afterEach, describe, expect, it } from 'vitest'
import { effectScope, nextTick, ref } from 'vue'
import {
  formatDate,
  formatRuntime,
  formatScore,
  formatStampDate,
  padIndex,
  plural,
  typeLabel,
  yearOf,
} from '@/lib/format'
import { imageUrl, mediaKey } from '@/lib/tmdb'
import { setDocumentTitle, useDocumentTitle } from '@/composables/useDocumentTitle'

const NBSP = '\u00a0'

describe('lib/format', () => {
  it('extrait l’année d’une date', () => {
    expect(yearOf('1999-03-30')).toBe('1999')
    expect(yearOf(null)).toBeNull()
    expect(yearOf('')).toBeNull()
  })

  it('formate une durée en heures et minutes', () => {
    expect(formatRuntime(0)).toBeNull()
    expect(formatRuntime(null)).toBeNull()
    expect(formatRuntime(45)).toBe(`45${NBSP}min`)
    expect(formatRuntime(120)).toBe(`2${NBSP}h`)
    expect(formatRuntime(136)).toBe(`2${NBSP}h${NBSP}16`)
    expect(formatRuntime(125)).toBe(`2${NBSP}h${NBSP}05`)
  })

  it('formate une note à la française et ignore les notes vides', () => {
    expect(formatScore(null)).toBeNull()
    expect(formatScore(undefined)).toBeNull()
    expect(formatScore(0)).toBeNull()
    expect(formatScore(8.2)).toBe('8,2')
    expect(formatScore(7)).toBe('7,0')
  })

  it('formate les dates, et renvoie null si elles sont absentes ou invalides', () => {
    expect(formatDate(null)).toBeNull()
    expect(formatDate('pas une date')).toBeNull()
    expect(formatDate('1999-03-30T12:00:00Z')).toBe('30 mars 1999')
    expect(formatStampDate('1999-03-30T12:00:00Z')).toBe('30/03/99')
  })

  it('accorde les pluriels avec une espace insécable', () => {
    expect(plural(0, 'billet')).toBe(`0${NBSP}billet`)
    expect(plural(1, 'billet')).toBe(`1${NBSP}billet`)
    expect(plural(3, 'billet')).toBe(`3${NBSP}billets`)
    expect(plural(2, 'cheval', 'chevaux')).toBe(`2${NBSP}chevaux`)
  })

  it('traduit le type et numérote avec deux chiffres', () => {
    expect(typeLabel('tv')).toBe('Série')
    expect(typeLabel('movie')).toBe('Film')
    expect(padIndex(7)).toBe('07')
    expect(padIndex(12)).toBe('12')
  })
})

describe('lib/tmdb', () => {
  it('construit l’URL d’une image selon la taille', () => {
    expect(imageUrl('/a.jpg')).toBe('https://image.tmdb.org/t/p/w342/a.jpg')
    expect(imageUrl('/a.jpg', 'w500')).toBe('https://image.tmdb.org/t/p/w500/a.jpg')
    expect(imageUrl(null)).toBeNull()
  })

  it('compose la clé d’une œuvre', () => {
    expect(mediaKey('movie', 603)).toBe('movie:603')
  })
})

describe('useDocumentTitle', () => {
  afterEach(() => {
    document.title = ''
  })

  it('compose le titre de la page, avec ou sans sujet', () => {
    setDocumentTitle('Recherche')
    expect(document.title).toBe('Recherche · SeenFlix')
    setDocumentTitle(null)
    expect(document.title).toBe('SeenFlix · ciné-carnet')
  })

  it('suit la valeur réactive et ignore une valeur vide', async () => {
    const title = ref('Fiche')
    const scope = effectScope()
    scope.run(() => useDocumentTitle(title))
    await nextTick()
    expect(document.title).toBe('Fiche · SeenFlix')

    title.value = 'Autre'
    await nextTick()
    expect(document.title).toBe('Autre · SeenFlix')

    title.value = null
    await nextTick()
    expect(document.title).toBe('Autre · SeenFlix')
    scope.stop()
  })
})
