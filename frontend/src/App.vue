<script setup>
import { nextTick, ref, watch } from 'vue'
import { RouterView, useRouter } from 'vue-router'
import AppHeader from '@/components/AppHeader.vue'
import AppFooter from '@/components/AppFooter.vue'
import { useAuthStore } from '@/stores/auth'
import { useFavoritesStore } from '@/stores/favorites'

const auth = useAuthStore()
const favorites = useFavoritesStore()
const router = useRouter()
const main = ref(null)

watch(
  () => auth.isLoggedIn,
  (loggedIn) => {
    if (loggedIn) favorites.load().catch(() => {})
  },
  { immediate: true },
)

router.afterEach(async (to, from, failure) => {
  if (failure || !from.name || to.path === from.path) return
  await nextTick()
  main.value?.focus({ preventScroll: true })
})
</script>

<template>
  <a href="#contenu" class="skip-link">Aller au contenu</a>
  <AppHeader />
  <main id="contenu" ref="main" tabindex="-1" class="main">
    <RouterView />
  </main>
  <AppFooter />
</template>

<style>
#app {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
}

.main {
  flex: 1;
  outline: none;
}

.skip-link {
  position: absolute;
  top: 0.5rem;
  left: 0.5rem;
  z-index: 50;
  padding: 0.6rem 1rem;
  background: var(--ink);
  color: var(--paper);
  font-family: var(--font-ui);
  font-weight: 650;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  transform: translateY(-200%);
}

.skip-link:focus {
  transform: none;
}
</style>
