import { describe, expect, it } from 'vitest'
import { validateCredentials } from '@/lib/validation'
import { errorMessage } from '@/lib/errors'

describe('validateCredentials', () => {
  it('valide un couple e-mail / mot de passe correct', () => {
    expect(validateCredentials({ email: 'a@b.fr', password: '12345678' }, 'login')).toEqual({})
  })

  it('signale un e-mail invalide et un mot de passe trop court', () => {
    const errors = validateCredentials({ email: 'alice@', password: 'court' }, 'login')
    expect(Object.keys(errors)).toEqual(['email', 'password'])
  })

  it('exige une confirmation identique à l’inscription', () => {
    const form = { email: 'a@b.fr', password: '12345678', confirmation: '1234567' }
    expect(validateCredentials(form, 'register').confirmation).toBeTruthy()
    expect(validateCredentials(form, 'login').confirmation).toBeUndefined()
  })
})

describe('errorMessage', () => {
  const httpError = (code, message = '') => ({
    isAxiosError: true,
    response: { data: { error: { code, message } } },
  })

  it('traduit les codes connus du backend', () => {
    expect(errorMessage(httpError('INVALID_CREDENTIALS'))).toMatch(/incorrect/)
    expect(errorMessage(httpError('TMDB_UNAVAILABLE'))).toMatch(/TMDB/)
  })

  it('nettoie les messages de validation', () => {
    const message = errorMessage(httpError('VALIDATION_ERROR', 'email: Email invalide'))
    expect(message).toBe('Email invalide.')
  })

  it('distingue un serveur injoignable', () => {
    expect(errorMessage({ isAxiosError: true })).toMatch(/joindre le serveur/)
  })
})
