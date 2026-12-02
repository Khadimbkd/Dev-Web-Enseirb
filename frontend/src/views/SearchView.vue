<script setup>
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import SearchLine from '@/components/SearchLine.vue'
import PosterCard from '@/components/PosterCard.vue'
import EmptyState from '@/components/EmptyState.vue'
import ErrorNotice from '@/components/ErrorNotice.vue'
import { searchMedia } from '@/api/movies'
import { useAuthStore } from '@/stores/auth'
import { useDocumentTitle } from '@/composables/useDocumentTitle'
import { errorMessage } from '@/lib/errors'
import { plural } from '@/lib/format'

const DEBOUNCE_MS = 450

const auth = useAuthStore()
const route = useRoute()
const router = useRouter()

const routeQuery = computed(() => (typeof route.query.q === 'string' ? route.query.q.trim() : ''))
const input = ref(routeQuery.value)
const results = ref([])
const status = ref('idle')
const error = ref(null)

let controller = null
let timer = null

const suggestions = ['Matrix', 'Agnès Varda', 'Breaking Bad', 'Miyazaki', 'Kaamelott', 'Dune']

useDocumentTitle(() => (routeQuery.value ? `« ${routeQuery.value} » · Recherche` : null))

const summary = computed(() => {
  const q = `« ${routeQuery.value} »`
  if (status.value === 'loading') return `Recherche en cours pour ${q}…`
  if (status.value === 'error') return 'La recherche a échoué.'
  if (status.value === 'ready') {
    return results.value.length
      ? `${plural(results.value.length, 'résultat')} pour ${q}.`
      : `Aucun résultat pour ${q}.`
  }
  return ''
})

async function run(q) {
  controller?.abort()
  if (!q) {
    results.value = []
    status.value = 'idle'
    return
  }
  controller = new AbortController()
  const { signal } = controller
  status.value = 'loading'
  error.value = null
  try {
    const data = await searchMedia(q, { signal })
    results.value = data
    status.value = 'ready'
  } catch (err) {
    if (signal.aborted) return
    error.value = err
    status.value = 'error'
  }
}

function go(q, replace = false) {
  clearTimeout(timer)
  const next = q.trim()
  if (next === routeQuery.value) {
    if (!replace) run(next)
    return
  }
  router[replace ? 'replace' : 'push']({ name: 'search', query: next ? { q: next } : {} })
}

watch(
  routeQuery,
  (q) => {
    if (q !== input.value.trim()) input.value = q
    run(q)
  },
  { immediate: true },
)

watch(input, (value) => {
  clearTimeout(timer)
  const q = value.trim()
  if (q === routeQuery.value || (q.length > 0 && q.length < 2)) return
  timer = setTimeout(() => go(q, true), DEBOUNCE_MS)
})

onBeforeUnmount(() => {
  clearTimeout(timer)
  controller?.abort()
})
</script>

<template>
  <div class="search page">
    <header class="search__head">
      <p class="kicker">
        <span>Recherche</span>
        <span>Films &amp; séries · source TMDB</span>
      </p>
      <h1 class="search__title">
        <template v-if="routeQuery">
          Planche contact<span class="visually-hidden"> pour «&nbsp;{{ routeQuery }}&nbsp;»</span>
        </template>
        <template v-else>Que voulez-vous revoir&nbsp;?</template>
      </h1>
      <SearchLine v-model="input" :busy="status === 'loading'" @submit="go" />
      <p class="search__summary mono" role="status" aria-live="polite">{{ summary }}</p>
    </header>

    <p
      v-if="!auth.isLoggedIn && status === 'ready' && results.length"
      class="search__visitor notice"
    >
      Vous consultez en visiteur.
      <RouterLink :to="{ name: 'login', query: { redirect: route.fullPath } }" class="ink-link">
        Connectez-vous</RouterLink
      >
      ou
      <RouterLink :to="{ name: 'register', query: { redirect: route.fullPath } }" class="ink-link">
        créez un compte</RouterLink
      >
      pour ajouter ces œuvres à vos favoris.
    </p>

    <ul v-if="status === 'loading'" class="sheet" aria-hidden="true">
      <li v-for="n in 8" :key="n" class="sheet__skeleton">
        <span class="sheet__skeleton-line hatch" style="width: 40%"></span>
        <span class="sheet__skeleton-poster hatch"></span>
        <span class="sheet__skeleton-line hatch" style="width: 80%"></span>
        <span class="sheet__skeleton-line hatch" style="width: 60%"></span>
      </li>
    </ul>

    <ErrorNotice
      v-else-if="status === 'error'"
      title="Relâche"
      :message="errorMessage(error)"
      @retry="run(routeQuery)"
    />

    <EmptyState
      v-else-if="status === 'ready' && !results.length"
      mark="0"
      :title="`Rien à l’affiche pour « ${routeQuery} ».`"
    >
      <p>
        Vérifiez l’orthographe, essayez le titre original ou un seul mot-clé. La recherche porte sur
        les films et les séries référencés par TMDB.
      </p>
    </EmptyState>

    <template v-else-if="status === 'ready'">
      <h2 class="visually-hidden">Résultats</h2>
      <ol class="sheet">
        <li v-for="(item, i) in results" :key="`${item.type}-${item.tmdbId}`">
          <PosterCard :item="item" :index="i + 1" />
        </li>
      </ol>
    </template>

    <section v-else class="search__ideas" aria-labelledby="ideas-title">
      <h2 id="ideas-title" class="label">Pistes pour commencer</h2>
      <ul>
        <li v-for="(idea, i) in suggestions" :key="idea">
          <RouterLink :to="{ name: 'search', query: { q: idea } }">
            <span class="mono" aria-hidden="true">{{ String(i + 1).padStart(2, '0') }}</span>
            {{ idea }}
          </RouterLink>
        </li>
      </ul>
    </section>
  </div>
</template>

<style scoped>
.search {
  display: grid;
  gap: 2rem;
  padding-top: clamp(2rem, 5vw, 3.5rem);
}

.search__head {
  display: grid;
  gap: 1.5rem;
}

.search__title {
  font-size: var(--step-4);
  font-weight: 620;
  letter-spacing: -0.03em;
}

.search__summary {
  min-height: 1.5em;
  color: var(--ink-soft);
  text-transform: uppercase;
  letter-spacing: 0.08em;
  font-size: var(--step--2);
}

.search__visitor {
  max-width: 48rem;
}

.sheet {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 13.5rem), 1fr));
  gap: 1px;
  margin: 0;
  padding: 1px;
  list-style: none;
  background: var(--ink);
}

@media (max-width: 34rem) {
  .sheet {
    grid-template-columns: repeat(auto-fill, minmax(min(100%, 9.5rem), 1fr));
  }
}

.sheet > li {
  min-width: 0;
}

.sheet__skeleton {
  display: grid;
  align-content: start;
  gap: 0.75rem;
  padding: 1rem;
  background: var(--paper);
}

.sheet__skeleton-line {
  display: block;
  height: 0.9rem;
}

.sheet__skeleton-poster {
  display: block;
  aspect-ratio: 2 / 3;
}

.search__ideas {
  display: grid;
  gap: 1rem;
  max-width: 40rem;
}

.search__ideas h2 {
  color: var(--ink-soft);
}

.search__ideas ul {
  margin: 0;
  padding: 0;
  list-style: none;
  border-top: var(--rule);
}

.search__ideas a {
  display: flex;
  align-items: baseline;
  gap: 1.25rem;
  padding: 0.75rem 0;
  border-bottom: var(--hairline);
  font-size: var(--step-2);
  font-style: italic;
  text-decoration: none;
  transition:
    padding 0.25s var(--ease-out),
    color 0.2s;
}

.search__ideas a:hover,
.search__ideas a:focus-visible {
  padding-left: 0.75rem;
  color: var(--signal);
}

.search__ideas .mono {
  font-style: normal;
  color: var(--ink-soft);
}
</style>
