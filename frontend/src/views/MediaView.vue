<script setup>
import { computed, watch } from 'vue'
import PosterImage from '@/components/PosterImage.vue'
import StampBadge from '@/components/StampBadge.vue'
import FavoriteToggle from '@/components/FavoriteToggle.vue'
import FavoriteNotes from '@/components/FavoriteNotes.vue'
import EmptyState from '@/components/EmptyState.vue'
import ErrorNotice from '@/components/ErrorNotice.vue'
import { useMediaStore } from '@/stores/media'
import { useFavoritesStore } from '@/stores/favorites'
import { useAuthStore } from '@/stores/auth'
import { useDocumentTitle } from '@/composables/useDocumentTitle'
import { errorCode, errorMessage } from '@/lib/errors'
import { imageUrl } from '@/lib/tmdb'
import { formatDate, formatRuntime, formatScore, typeLabel, yearOf } from '@/lib/format'

const props = defineProps({
  type: { type: String, required: true },
  id: { type: String, required: true },
})

const media = useMediaStore()
const favorites = useFavoritesStore()
const auth = useAuthStore()

const tmdbId = computed(() => Number(props.id))
const entry = computed(() => media.entry(props.type, tmdbId.value))
const item = computed(() => entry.value?.data ?? null)
const status = computed(() => entry.value?.status ?? 'loading')
const notFound = computed(() => errorCode(entry.value?.error) === 'MEDIA_NOT_FOUND')
const favorite = computed(() => favorites.find(props.type, tmdbId.value))

function load() {
  media.fetch(props.type, tmdbId.value).catch(() => {})
}

watch(() => [props.type, props.id], load, { immediate: true })

useDocumentTitle(() => item.value?.title)

const liveStatus = computed(() => {
  if (status.value === 'loading') return 'Chargement de la fiche…'
  if (item.value) return `Fiche chargée : ${item.value.title}.`
  return ''
})

const score = computed(() => formatScore(item.value?.voteAverage))

const facts = computed(() => {
  const d = item.value
  if (!d) return []
  return [
    { label: d.type === 'tv' ? 'Première diffusion' : 'Sortie', value: formatDate(d.releaseDate) },
    { label: 'Durée', value: d.type === 'movie' ? formatRuntime(d.runtime) : null },
    {
      label: 'Format',
      value:
        d.type === 'tv' && d.seasons
          ? `${d.seasons} saison${d.seasons > 1 ? 's' : ''}${d.runtime ? `, épisodes de ${formatRuntime(d.runtime)}` : ''}`
          : null,
    },
    { label: 'Genres', value: d.genres.join(', ') || null },
    {
      label: d.type === 'tv' ? (d.directors.length > 1 ? 'Créateurs' : 'Création') : 'Réalisation',
      value: d.directors.join(', ') || null,
    },
    { label: 'Note TMDB', value: score.value ? `${score.value} / 10` : null },
  ].filter((f) => f.value)
})
</script>

<template>
  <div class="media">
    <p class="visually-hidden" role="status">{{ liveStatus }}</p>

    <div v-if="status === 'loading'" class="page media__skeleton" aria-busy="true">
      <div class="media__band hatch"></div>
      <div class="media__layout">
        <div class="media__poster-skeleton hatch"></div>
        <div class="media__lines">
          <span class="hatch" style="width: 30%"></span>
          <span class="hatch media__line-title" style="width: 75%"></span>
          <span class="hatch" style="width: 90%"></span>
          <span class="hatch" style="width: 85%"></span>
          <span class="hatch" style="width: 60%"></span>
        </div>
      </div>
    </div>

    <div v-else-if="status === 'error'" class="page">
      <EmptyState v-if="notFound" mark="?" title="Cette bobine est introuvable.">
        <p>TMDB ne connaît aucune œuvre à cette adresse. Le lien est peut-être erroné.</p>
        <template #actions>
          <RouterLink :to="{ name: 'search' }" class="btn">Chercher une œuvre</RouterLink>
        </template>
      </EmptyState>
      <ErrorNotice v-else :message="errorMessage(entry.error)" @retry="load" />
    </div>

    <article v-else-if="item" class="page">
      <figure class="media__band" :class="{ hatch: !item.backdropPath }">
        <img
          v-if="item.backdropPath"
          :src="imageUrl(item.backdropPath, 'w1280')"
          alt=""
          class="media__backdrop"
        />
        <figcaption class="media__caption mono">
          Photogramme · {{ item.title
          }}<template v-if="yearOf(item.releaseDate)"> · {{ yearOf(item.releaseDate) }}</template>
        </figcaption>
      </figure>

      <div class="media__layout">
        <div class="media__poster">
          <PosterImage
            :path="item.posterPath"
            :title="item.title"
            :caption="yearOf(item.releaseDate) ?? ''"
            size="w500"
            eager
          />
        </div>

        <div class="media__head">
          <p class="kicker">
            <span>Fiche n°&nbsp;{{ item.tmdbId }}</span>
            <StampBadge :tone="item.type === 'tv' ? 'teal' : 'ink'" :tilt="-3">
              {{ typeLabel(item.type) }}
            </StampBadge>
          </p>

          <header class="media__heading">
            <h1 class="media__title">{{ item.title }}</h1>
            <p
              v-if="item.originalTitle && item.originalTitle !== item.title"
              class="media__original"
            >
              <span class="visually-hidden">Titre original&nbsp;: </span>{{ item.originalTitle }}
            </p>
            <p v-if="item.tagline" class="media__tagline">«&nbsp;{{ item.tagline }}&nbsp;»</p>
          </header>

          <dl class="facts">
            <div v-for="fact in facts" :key="fact.label" class="facts__row">
              <dt class="label">{{ fact.label }}</dt>
              <dd>{{ fact.value }}</dd>
            </div>
          </dl>
        </div>

        <section class="billet media__billet" aria-labelledby="billet-title">
          <h2 id="billet-title" class="label">Votre billet</h2>
          <FavoriteToggle :tmdb-id="item.tmdbId" :type="item.type" :title="item.title" large />
          <FavoriteNotes v-if="favorite" :key="favorite.id" :favorite="favorite" />
          <p v-else-if="auth.isLoggedIn" class="billet__hint">
            Gardez ce billet pour pouvoir le noter sur cinq et l’annoter.
          </p>
        </section>

        <div class="media__body">
          <section class="media__section" aria-labelledby="synopsis-title">
            <h2 id="synopsis-title" class="media__section-title">Synopsis</h2>
            <p v-if="item.overview" class="media__overview drop-cap">{{ item.overview }}</p>
            <p v-else class="muted">
              Aucun synopsis n’est disponible en français pour cette œuvre.
            </p>
          </section>

          <section v-if="item.cast.length" class="media__section" aria-labelledby="cast-title">
            <h2 id="cast-title" class="media__section-title">Distribution</h2>
            <ul class="cast">
              <li v-for="person in item.cast" :key="`${person.name}-${person.character}`">
                <span class="cast__name">{{ person.name }}</span>
                <span class="cast__leader" aria-hidden="true"></span>
                <span class="cast__role">{{ person.character || '—' }}</span>
              </li>
            </ul>
          </section>
        </div>
      </div>
    </article>
  </div>
</template>

<style scoped>
.media {
  padding-top: clamp(1rem, 3vw, 2rem);
}

.media__band {
  position: relative;
  height: clamp(11rem, 32vw, 24rem);
  margin: 0;
  overflow: hidden;
  border: var(--rule);
  background-color: var(--paper-deep);
}

.media__backdrop {
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center 30%;
  filter: var(--print-filter);
  mix-blend-mode: var(--print-blend);
  opacity: var(--print-opacity);
}

.media__caption {
  position: absolute;
  right: 0;
  bottom: 0;
  max-width: 100%;
  padding: 0.35rem 0.7rem;
  overflow: hidden;
  background: var(--paper);
  border-top: var(--rule);
  border-left: var(--rule);
  font-size: var(--step--2);
  text-transform: uppercase;
  letter-spacing: 0.1em;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.media__layout {
  display: grid;
  grid-template-columns: minmax(12rem, 19rem) minmax(0, 1fr);
  grid-template-rows: auto auto 1fr;
  grid-template-areas:
    'poster head'
    'billet head'
    'billet body';
  gap: 2rem clamp(2rem, 5vw, 4.5rem);
}

.media__poster,
.media__billet {
  margin-left: clamp(0rem, 2vw, 1.5rem);
}

.media__poster {
  grid-area: poster;
  align-self: start;
  margin-top: clamp(-9rem, -12vw, -4rem);
  position: relative;
  z-index: 1;
  border: var(--rule);
  outline: 6px solid var(--paper);
  background: var(--paper);
}

.media__head {
  grid-area: head;
  display: grid;
  align-content: start;
  gap: 2rem;
  padding-top: 2rem;
  min-width: 0;
}

.media__head .kicker {
  align-items: center;
}

.media__billet {
  grid-area: billet;
  align-self: start;
}

.billet {
  display: grid;
  gap: 1rem;
  padding: 1.1rem 1.1rem 1.25rem;
  border: 1.5px dashed var(--ink);
  background: var(--paper-raised);
}

.billet > .label {
  color: var(--ink-soft);
}

.billet__hint {
  font-family: var(--font-ui);
  font-size: var(--step--1);
  color: var(--ink-soft);
}

.media__body {
  grid-area: body;
  display: grid;
  align-content: start;
  gap: 2rem;
  min-width: 0;
}

.media__heading {
  display: grid;
  gap: 0.75rem;
}

.media__title {
  font-size: var(--step-5);
  font-weight: 650;
  line-height: 0.9;
  letter-spacing: -0.04em;
  overflow-wrap: break-word;
  hyphens: auto;
  font-variation-settings: 'opsz' 144;
}

.media__original {
  font-size: var(--step-2);
  font-style: italic;
  color: var(--ink-soft);
}

.media__tagline {
  max-width: 40rem;
  font-size: var(--step-1);
  font-style: italic;
  color: var(--signal);
}

.facts {
  display: grid;
  margin: 0;
  max-width: 44rem;
  border-top: var(--rule);
}

.facts__row {
  display: grid;
  grid-template-columns: minmax(8rem, 13rem) 1fr;
  gap: 1rem;
  align-items: baseline;
  padding: 0.6rem 0;
  border-bottom: var(--hairline);
}

.facts__row dt {
  color: var(--ink-soft);
}

.facts__row dd {
  margin: 0;
  font-variant-numeric: tabular-nums;
}

.media__section {
  display: grid;
  gap: 1rem;
  max-width: 44rem;
}

.media__section-title {
  font-size: var(--step-2);
  font-style: italic;
  font-weight: 500;
}

.media__overview {
  font-size: var(--step-1);
  line-height: 1.6;
}

.cast {
  display: grid;
  gap: 0.15rem 3rem;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 19rem), 1fr));
  margin: 0;
  padding: 0;
  list-style: none;
}

.cast li {
  display: flex;
  align-items: baseline;
  gap: 0.4rem;
  padding: 0.35rem 0;
  min-width: 0;
}

.cast__name {
  font-weight: 600;
  white-space: nowrap;
}

.cast__leader {
  flex: 1;
  min-width: 1rem;
  border-bottom: 1.5px dotted var(--ink-faint);
}

.cast__role {
  overflow: hidden;
  max-width: 55%;
  font-style: italic;
  text-align: right;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: var(--ink-soft);
}

.media__skeleton .media__band {
  border-color: var(--ink-faint);
}

.media__poster-skeleton {
  aspect-ratio: 2 / 3;
  margin-top: -4rem;
  position: relative;
  border: 1px solid var(--ink-faint);
}

.media__lines {
  display: grid;
  gap: 0.9rem;
  padding-top: 2rem;
}

.media__lines span {
  display: block;
  height: 1rem;
}

.media__lines .media__line-title {
  height: 4rem;
}

@media (max-width: 48rem) {
  .media__layout {
    grid-template-columns: 1fr;
    grid-template-rows: none;
    grid-template-areas:
      'poster'
      'head'
      'billet'
      'body';
  }

  .media__poster {
    width: min(11rem, 42vw);
    margin: -3.5rem 0 0 0.75rem;
  }

  .media__billet {
    margin-left: 0;
  }

  .media__caption {
    display: none;
  }

  .media__head {
    padding-top: 0;
  }

  .facts__row {
    grid-template-columns: 1fr;
    gap: 0.15rem;
  }
}
</style>
