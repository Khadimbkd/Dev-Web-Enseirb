<script setup>
import { computed } from 'vue'
import PosterImage from './PosterImage.vue'
import RatingInput from './RatingInput.vue'
import FavoriteNotes from './FavoriteNotes.vue'
import { formatRuntime, formatStampDate, padIndex, typeLabel, yearOf } from '@/lib/format'

const props = defineProps({
  favorite: { type: Object, required: true },
  index: { type: Number, required: true },
  details: { type: Object, default: null },
  status: { type: String, default: 'loading' },
  compact: { type: Boolean, default: false },
  removing: { type: Boolean, default: false },
})

defineEmits(['remove'])

const title = computed(() => props.details?.title ?? `Œuvre TMDB n° ${props.favorite.tmdbId}`)
const to = computed(() => ({
  name: 'media',
  params: { type: props.favorite.type, id: props.favorite.tmdbId },
}))
const facts = computed(() => {
  const d = props.details
  if (!d) return [typeLabel(props.favorite.type)]
  return [
    typeLabel(d.type),
    yearOf(d.releaseDate),
    d.type === 'tv' && d.seasons ? `${d.seasons} saison${d.seasons > 1 ? 's' : ''}` : null,
    d.type === 'movie' ? formatRuntime(d.runtime) : null,
  ].filter(Boolean)
})
</script>

<template>
  <article class="ticket" :class="{ 'ticket--compact': compact }">
    <div class="ticket__stub" aria-hidden="true">
      <span class="ticket__admit">Admis</span>
      <span class="ticket__number mono">N°&nbsp;{{ padIndex(index) }}</span>
      <span class="ticket__date mono">{{ formatStampDate(favorite.createdAt) }}</span>
    </div>

    <div class="ticket__body">
      <RouterLink :to="to" class="ticket__poster" tabindex="-1" aria-hidden="true">
        <div v-if="status === 'loading'" class="ticket__poster-skeleton hatch"></div>
        <PosterImage
          v-else
          :path="details?.posterPath ?? null"
          :title="title"
          size="w185"
          :caption="facts[1] ?? ''"
        />
      </RouterLink>

      <div class="ticket__main">
        <p class="ticket__facts mono">
          <span class="visually-hidden"
            >Billet n°&nbsp;{{ index }}, ajouté le {{ formatStampDate(favorite.createdAt) }}.</span
          >
          {{ facts.join(' · ') }}
        </p>

        <h3 class="ticket__title">
          <span v-if="status === 'loading'" class="ticket__title-skeleton hatch">
            <span class="visually-hidden">Chargement du titre…</span>
          </span>
          <RouterLink v-else :to="to">{{ title }}</RouterLink>
        </h3>

        <p v-if="status === 'error'" class="ticket__warning">
          Fiche momentanément indisponible&nbsp;: le billet reste dans votre carnet.
        </p>
        <p v-else-if="details?.genres?.length && !compact" class="ticket__genres">
          {{ details.genres.slice(0, 3).join(', ') }}
        </p>

        <RatingInput v-if="compact" readonly :model-value="favorite.rating" label="Ma note sur 5" />
        <FavoriteNotes v-else :favorite="favorite" compact />

        <div v-if="!compact" class="ticket__actions">
          <button
            type="button"
            class="btn btn--quiet ticket__tear"
            :disabled="removing"
            @click="$emit('remove', favorite)"
          >
            {{ removing ? 'Retrait…' : 'Retirer du carnet'
            }}<span class="visually-hidden">&nbsp;: {{ title }}</span>
          </button>
        </div>
      </div>
    </div>
  </article>
</template>

<style scoped>
.ticket {
  --tear: 4.25rem;
  --notch: 0.7rem;
  position: relative;
  display: grid;
  grid-template-columns: var(--tear) 1fr;
  background: var(--ticket);
  color: var(--ink);
  mask:
    radial-gradient(circle var(--notch) at var(--tear) 0, #0000 97%, #000),
    radial-gradient(circle var(--notch) at var(--tear) 100%, #0000 97%, #000),
    radial-gradient(circle 0.3rem at 0 50%, #0000 95%, #000) 0 0 / 100% 0.9rem repeat-y;
  mask-composite: intersect;
  -webkit-mask-composite: source-in;
}

.ticket__stub {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  padding: 1.1rem 0.4rem 1.1rem 0.7rem;
  border-right: 2px dashed color-mix(in srgb, var(--ink) 35%, transparent);
  background: var(--signal);
  color: var(--on-signal);
}

.ticket__admit,
.ticket__number,
.ticket__date {
  writing-mode: vertical-rl;
  transform: rotate(180deg);
  white-space: nowrap;
}

.ticket__admit {
  font-family: var(--font-display);
  font-size: var(--step-1);
  font-style: italic;
  font-weight: 600;
  letter-spacing: 0.02em;
}

.ticket__number {
  font-size: var(--step--1);
  letter-spacing: 0.12em;
}

.ticket__date {
  font-size: var(--step--2);
}

.ticket__body {
  display: grid;
  grid-template-columns: clamp(4.25rem, 16vw, 7rem) 1fr;
  gap: 1rem;
  padding: 1.1rem 1.1rem 1rem 1.25rem;
  min-width: 0;
}

.ticket__poster {
  align-self: start;
  border: 1px solid var(--ink);
}

.ticket__poster-skeleton {
  aspect-ratio: 2 / 3;
}

.ticket__main {
  display: grid;
  align-content: start;
  gap: 0.55rem;
  min-width: 0;
}

.ticket__facts {
  font-size: var(--step--2);
  text-transform: uppercase;
  letter-spacing: 0.1em;
  color: var(--ink-soft);
}

.ticket__title {
  font-size: var(--step-2);
  font-weight: 600;
  line-height: 1.05;
  overflow-wrap: anywhere;
}

.ticket__title a {
  text-decoration: none;
}

.ticket__title a:hover {
  text-decoration: underline;
  text-decoration-thickness: 2px;
  text-decoration-color: var(--signal);
  text-underline-offset: 0.12em;
}

.ticket__title-skeleton {
  display: block;
  width: min(16rem, 80%);
  height: 1.4em;
}

.ticket__genres,
.ticket__warning {
  font-family: var(--font-ui);
  font-size: var(--step--1);
  color: var(--ink-soft);
}

.ticket__warning {
  color: var(--signal);
}

.ticket__actions {
  display: flex;
  justify-content: flex-end;
  padding-top: 0.4rem;
  border-top: 1px dashed var(--ink-faint);
}

.ticket__tear:hover:not(:disabled) {
  --btn-fg: var(--signal);
}

.ticket--compact {
  --tear: 3.25rem;
}

.ticket--compact .ticket__stub {
  padding-block: 0.8rem;
}

.ticket--compact .ticket__admit {
  font-size: var(--step-0);
}

.ticket--compact .ticket__date {
  display: none;
}

.ticket--compact .ticket__body {
  grid-template-columns: 3.5rem 1fr;
  gap: 0.8rem;
  padding: 0.8rem 0.9rem 0.8rem 1rem;
}

.ticket--compact .ticket__title {
  font-size: var(--step-1);
}

@media (max-width: 30rem) {
  .ticket {
    --tear: 3rem;
  }

  .ticket__admit {
    font-size: var(--step-0);
  }

  .ticket__date {
    display: none;
  }

  .ticket__body {
    gap: 0.8rem;
    padding-inline: 0.9rem 0.8rem;
  }
}
</style>
