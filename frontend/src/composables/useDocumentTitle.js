import { watchEffect, toValue } from 'vue'

export const SITE_NAME = 'SeenFlix'

export function setDocumentTitle(title) {
  document.title = title ? `${title} · ${SITE_NAME}` : `${SITE_NAME} · ciné-carnet`
}

export function useDocumentTitle(title) {
  watchEffect(() => {
    const value = toValue(title)
    if (value) setDocumentTitle(value)
  })
}
