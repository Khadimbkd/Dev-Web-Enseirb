const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export const PASSWORD_MIN = 8

export function validateCredentials({ email, password, confirmation }, mode) {
  const errors = {}
  const trimmed = email.trim()

  if (!trimmed) errors.email = 'Indiquez votre adresse e-mail.'
  else if (!EMAIL_PATTERN.test(trimmed)) errors.email = 'Cette adresse e-mail semble incomplète.'

  if (!password) errors.password = 'Indiquez votre mot de passe.'
  else if (password.length < PASSWORD_MIN) {
    errors.password = `Le mot de passe doit contenir au moins ${PASSWORD_MIN} caractères.`
  }

  if (mode === 'register' && confirmation !== password) {
    errors.confirmation = 'Les deux mots de passe ne correspondent pas.'
  }

  return errors
}
