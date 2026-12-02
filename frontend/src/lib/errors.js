const MESSAGES = {
  INVALID_CREDENTIALS: 'Adresse e-mail ou mot de passe incorrect.',
  EMAIL_ALREADY_EXISTS: 'Un compte existe déjà avec cette adresse e-mail.',
  FAVORITE_ALREADY_EXISTS: 'Cette œuvre est déjà dans votre carnet.',
  FAVORITE_NOT_FOUND: 'Ce billet n’existe plus dans votre carnet.',
  MEDIA_NOT_FOUND: 'Cette œuvre est introuvable sur TMDB.',
  TMDB_UNAVAILABLE:
    'La cabine de projection (TMDB) ne répond pas pour le moment. Réessayez dans un instant.',
  UNAUTHORIZED: 'Votre session a expiré. Reconnectez-vous pour continuer.',
  INVALID_TOKEN: 'Votre session a expiré. Reconnectez-vous pour continuer.',
  INVALID_REFRESH_TOKEN: 'Votre session a expiré. Reconnectez-vous pour continuer.',
  INTERNAL_ERROR: 'Le serveur a rencontré un problème. Réessayez plus tard.',
}

export function errorCode(error) {
  return error?.response?.data?.error?.code ?? null
}

function validationMessage(raw) {
  if (!raw) return 'Certaines informations saisies sont invalides.'
  return raw
    .split('; ')
    .map((part) => part.replace(/^[\w.]+:\s*/, ''))
    .map((part) => (/[.!?]$/.test(part) ? part : `${part}.`))
    .join(' ')
}

export function errorMessage(error, fallback = 'Une erreur inattendue est survenue.') {
  if (!error) return fallback
  if (error.code === 'ECONNABORTED') return 'Le serveur met trop de temps à répondre.'
  if (error.isAxiosError && !error.response) {
    return 'Impossible de joindre le serveur SeenFlix. Vérifiez qu’il est bien lancé.'
  }
  const code = errorCode(error)
  if (code === 'VALIDATION_ERROR') return validationMessage(error.response.data.error.message)
  return MESSAGES[code] ?? error.response?.data?.error?.message ?? fallback
}
