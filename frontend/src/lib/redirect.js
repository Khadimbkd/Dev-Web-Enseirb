const AUTH_PATHS = ['/connexion', '/inscription', '/login', '/register']

export function safeRedirect(target, fallback = '/favoris') {
  if (typeof target !== 'string' || !target.startsWith('/')) return fallback
  if (target.startsWith('//') || target.startsWith('/\\')) return fallback
  if (/[\u0000-\u001f\u007f]/.test(target)) return fallback
  const path = target.split(/[?#]/)[0]
  if (AUTH_PATHS.includes(path)) return fallback
  return target
}
