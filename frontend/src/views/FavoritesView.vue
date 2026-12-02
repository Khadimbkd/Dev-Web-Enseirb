<script setup>
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import TicketStub from '@/components/TicketStub.vue'
import EmptyState from '@/components/EmptyState.vue'
import ErrorNotice from '@/components/ErrorNotice.vue'
import { useFavoritesStore } from '@/stores/favorites'
import { useMediaStore } from '@/stores/media'
import { arrangeFavorites, countByType, FILTERS, SORTS } from '@/lib/favorites'
import { errorMessage } from '@/lib/errors'
import { plural } from '@/lib/format'

const UNDO_MS = 8000

const favorites = useFavoritesStore()
const media = useMediaStore()

const type = ref('all')
const sort = ref('recent')
const removing = ref(new Set())
const undo = ref(null)
const feedback = ref('')
const feedbackIsError = ref(false)
const undoButton = ref(null)
const heading = ref(null)
let undoTimer = null

favorites.load().catch(() => {})

watch(
  () => favorites.items,
  (items) => {
    items.forEach((f) => media.fetch(f.type, f.tmdbId).catch(() => {}))
  },
  { immediate: true },
)

const counts = computed(() => countByType(favorites.items))

const ranks = computed(() => {
  const chronological = [...favorites.items].sort(
    (a, b) => new Date(a.createdAt) - new Date(b.createdAt) || a.id - b.id,
  )
  return new Map(chronological.map((f, i) => [f.id, i + 1]))
})

const titleOf = (f) => media.details(f.type, f.tmdbId)?.title ?? null

const visible = computed(() =>
  arrangeFavorites(favorites.items, { type: type.value, sort: sort.value }, titleOf),
)

function say(message, isError = false) {
  feedback.value = message
  feedbackIsError.value = isError
}

function pinLeaving(el) {
  const { offsetTop, offsetLeft, offsetWidth } = el
  Object.assign(el.style, {
    top: `${offsetTop}px`,
    left: `${offsetLeft}px`,
    width: `${offsetWidth}px`,
  })
}

async function focusAfterRender(target) {
  await nextTick()
  ;(target.value ?? heading.value)?.focus()
}

function clearUndo() {
  clearTimeout(undoTimer)
  const hadFocus = undoButton.value && document.activeElement === undoButton.value
  undo.value = null
  if (hadFocus) focusAfterRender(heading)
}

async function remove(favorite) {
  const title = titleOf(favorite) ?? `l’œuvre n° ${favorite.tmdbId}`
  removing.value = new Set(removing.value).add(favorite.id)
  try {
    await favorites.remove(favorite.id)
    clearUndo()
    undo.value = { favorite, title }
    undoTimer = setTimeout(clearUndo, UNDO_MS)
    focusAfterRender(undoButton)
    say(`Retiré du carnet : ${title}.`)
  } catch (err) {
    say(errorMessage(err), true)
    focusAfterRender(heading)
  } finally {
    const next = new Set(removing.value)
    next.delete(favorite.id)
    removing.value = next
  }
}

async function restore() {
  if (!undo.value) return
  const { favorite, title } = undo.value
  clearUndo()
  try {
    await favorites.add(favorite)
    say(`Remis dans le carnet : ${title}.`)
  } catch (err) {
    say(errorMessage(err), true)
  }
}

onBeforeUnmount(() => clearTimeout(undoTimer))
</script>

<template>
  <div class="carnet page">
    <header class="carnet__head">
      <p class="kicker">
        <span>Mes favoris</span>
        <span v-if="favorites.status === 'ready'">
          {{ plural(counts.movie, 'film') }} · {{ plural(counts.tv, 'série') }}
        </span>
      </p>
      <h1 ref="heading" class="carnet__title" tabindex="-1">
        Mon carnet
        <span v-if="favorites.status === 'ready'" class="carnet__count">
          {{ plural(counts.all, 'billet') }}
        </span>
      </h1>
    </header>

    <div class="carnet__live" role="status" :class="{ 'carnet__live--error': feedbackIsError }">
      <template v-if="feedback">
        <span>{{ feedback }}</span>
        <button v-if="undo" ref="undoButton" type="button" class="btn btn--quiet" @click="restore">
          Annuler<span class="visually-hidden"> le retrait</span>
        </button>
      </template>
    </div>

    <ul
      v-if="favorites.status === 'loading' || favorites.status === 'idle'"
      class="tickets"
      aria-hidden="true"
    >
      <li v-for="n in 3" :key="n" class="tickets__skeleton hatch"></li>
    </ul>

    <ErrorNotice
      v-else-if="favorites.status === 'error'"
      :message="errorMessage(favorites.error)"
      @retry="favorites.load({ force: true }).catch(() => {})"
    />

    <EmptyState
      v-else-if="!favorites.items.length"
      mark="0"
      title="Aucun billet dans votre carnet."
    >
      <p>
        Cherchez un film ou une série, puis choisissez «&nbsp;Ajouter aux favoris&nbsp;»&nbsp;: le
        billet viendra se ranger ici, prêt à être noté et annoté.
      </p>
      <template #actions>
        <RouterLink :to="{ name: 'search' }" class="btn btn--signal">
          Chercher une œuvre <span class="arrow" aria-hidden="true">→</span>
        </RouterLink>
      </template>
    </EmptyState>

    <template v-else>
      <div class="toolbar">
        <fieldset class="toolbar__filter">
          <legend class="visually-hidden">Filtrer par type</legend>
          <label v-for="(label, key) in FILTERS" :key="key" class="toolbar__chip">
            <input v-model="type" type="radio" name="type" :value="key" class="visually-hidden" />
            <span>{{ label }}</span>
            <span class="mono toolbar__chip-count">{{ counts[key] }}</span>
          </label>
        </fieldset>

        <div class="toolbar__sort">
          <label for="favorites-sort" class="label">Trier par</label>
          <select id="favorites-sort" v-model="sort" class="toolbar__select">
            <option v-for="(label, key) in SORTS" :key="key" :value="key">{{ label }}</option>
          </select>
        </div>
      </div>

      <p v-if="!visible.length" class="carnet__none">
        {{ type === 'tv' ? 'Aucune série' : 'Aucun film' }} dans votre carnet pour l’instant.
        <button type="button" class="btn btn--quiet" @click="type = 'all'">Tout afficher</button>
      </p>

      <h2 class="visually-hidden">Billets</h2>
      <TransitionGroup
        v-if="visible.length"
        tag="ol"
        name="tear"
        class="tickets"
        @before-leave="pinLeaving"
      >
        <li v-for="favorite in visible" :key="favorite.id">
          <TicketStub
            :favorite="favorite"
            :index="ranks.get(favorite.id)"
            :details="media.details(favorite.type, favorite.tmdbId)"
            :status="media.entry(favorite.type, favorite.tmdbId)?.status ?? 'loading'"
            :removing="removing.has(favorite.id)"
            @remove="remove"
          />
        </li>
      </TransitionGroup>
    </template>
  </div>
</template>

<style scoped>
.carnet {
  display: grid;
  gap: 1.75rem;
  padding-top: clamp(2rem, 5vw, 3.5rem);
}

.carnet__head {
  display: grid;
  gap: 1.25rem;
}

.carnet__title {
  display: flex;
  align-items: baseline;
  flex-wrap: wrap;
  gap: 0.25rem 1.25rem;
  font-size: var(--step-5);
  font-weight: 650;
  letter-spacing: -0.04em;
  line-height: 0.9;
}

.carnet__count {
  font-size: var(--step-2);
  font-style: italic;
  font-weight: 400;
  letter-spacing: 0;
  color: var(--signal);
}

.carnet__live {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.5rem 1rem;
  min-height: 1.5rem;
  margin-block: -0.75rem;
  font-family: var(--font-ui);
  color: var(--teal);
}

.carnet__live--error {
  color: var(--signal);
  font-weight: 600;
}

.toolbar {
  display: flex;
  align-items: end;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 1rem 2rem;
  padding-bottom: 1rem;
  border-bottom: var(--rule);
}

.toolbar__filter {
  display: flex;
  flex-wrap: wrap;
  margin: 0;
  padding: 0;
  border: 0;
}

.toolbar__chip {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  min-height: 2.75rem;
  padding: 0 1rem;
  border: 1.5px solid var(--ink);
  font-family: var(--font-ui);
  font-size: var(--step--1);
  font-weight: 650;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  cursor: pointer;
  transition:
    background-color 0.15s,
    color 0.15s;
}

.toolbar__chip + .toolbar__chip {
  margin-left: -1.5px;
}

.toolbar__chip:hover {
  background: var(--ink-ghost);
}

.toolbar__chip:has(input:checked) {
  background: var(--ink);
  color: var(--paper);
}

.toolbar__chip:has(input:focus-visible) {
  outline: 2px solid var(--signal);
  outline-offset: 3px;
  position: relative;
  z-index: 1;
}

.toolbar__chip-count {
  font-size: var(--step--2);
  opacity: 0.75;
}

.toolbar__sort {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}

.toolbar__sort .label {
  color: var(--ink-soft);
}

.toolbar__select {
  min-height: 2.75rem;
  padding: 0 2rem 0 0.25rem;
  border: 0;
  border-bottom: 1.5px solid var(--ink);
  border-radius: 0;
  background:
    linear-gradient(45deg, transparent 50%, currentColor 50%) calc(100% - 0.95rem) 55% / 0.35rem
      0.35rem no-repeat,
    linear-gradient(135deg, currentColor 50%, transparent 50%) calc(100% - 0.6rem) 55% / 0.35rem
      0.35rem no-repeat;
  font-size: var(--step-0);
  font-style: italic;
  appearance: none;
  cursor: pointer;
}

.toolbar__select option {
  background: var(--paper);
  color: var(--ink);
  font-style: normal;
}

.carnet__none {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.5rem 1rem;
  padding: 2rem 0;
  font-style: italic;
  color: var(--ink-soft);
}

.tickets {
  position: relative;
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 34rem), 1fr));
  gap: 1.25rem 1.5rem;
  margin: 0;
  padding: 0;
  list-style: none;
}

.tickets > li {
  min-width: 0;
}

.tickets__skeleton {
  height: 12rem;
  border: 1px solid var(--ink-faint);
}

.tear-move {
  transition: transform 0.45s var(--ease-out);
}

.tear-enter-active {
  transition:
    opacity 0.35s,
    transform 0.35s var(--ease-out);
}

.tear-enter-from {
  opacity: 0;
  transform: translateY(-10px) rotate(-1deg);
}

.tear-leave-active {
  position: absolute;
  transition:
    opacity 0.45s ease-in,
    transform 0.45s ease-in;
  transform-origin: left bottom;
}

.tear-leave-to {
  opacity: 0;
  transform: translate(2.5rem, 1.25rem) rotate(7deg);
}
</style>
