import { describe, expect, it } from 'vitest'
import { safeRedirect } from '@/lib/redirect'

describe('safeRedirect', () => {
  it('accepte un chemin interne avec sa requête', () => {
    expect(safeRedirect('/recherche?q=matrix')).toBe('/recherche?q=matrix')
    expect(safeRedirect('/oeuvre/movie/603')).toBe('/oeuvre/movie/603')
  })

  it.each([
    undefined,
    null,
    '',
    'https://evil.example',
    '//evil.example',
    '/\\evil.example',
    'javascript:alert(1)',
    '/favoris\n',
    ['/favoris'],
  ])('refuse la cible %j', (target) => {
    expect(safeRedirect(target)).toBe('/favoris')
  })

  it('évite de renvoyer vers les pages de connexion', () => {
    expect(safeRedirect('/connexion?redirect=/favoris')).toBe('/favoris')
    expect(safeRedirect('/inscription', '/')).toBe('/')
  })
})
