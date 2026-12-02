<script setup>
import { computed } from 'vue'
import PosterImage from './PosterImage.vue'
import StampBadge from './StampBadge.vue'
import FavoriteToggle from './FavoriteToggle.vue'
import { useFavoritesStore } from '@/stores/favorites'
import { padIndex, typeLabel, yearOf } from '@/lib/format'

const props = defineProps({
  item: { type: Object, required: true },
  index: { type: Number, required: true },
})

const favorites = useFavoritesStore()

const year = computed(() => yearOf(props.item.releaseDate))
const to = computed(() => ({
  name: 'media',
  params: { type: props.item.type, id: props.item.tmdbId },
}))
const isFavorite = computed(() => Boolean(favorites.find(props.item.type, props.item.tmdbId)))
</script>

<template>
  <article class="cell">
    <div class="cell__head mono">
      <span>N°&nbsp;{{ padIndex(index) }}</span>
      <span
        >{{ typeLabel(item.type) }}<template v-if="year"> · {{ year }}</template></span
      >
    </div>

    <RouterLink :to="to" class="cell__poster" tabindex="-1" aria-hidden="true">
      <PosterImage :path="item.posterPath" :title="item.title" :caption="year ?? ''" />
      <StampBadge v-if="isFavorite" class="cell__stamp" tone="signal" :tilt="-9">
        En favori
      </StampBadge>
    </RouterLink>

    <h3 class="cell__title">
      <RouterLink :to="to">{{ item.title }}</RouterLink>
    </h3>

    <p class="cell__overview">
      {{ item.overview || 'Pas de synopsis en français pour cette œuvre.' }}
    </p>

    <FavoriteToggle
      class="cell__action"
      :tmdb-id="item.tmdbId"
      :type="item.type"
      :title="item.title"
    />
  </article>
</template>

<style scoped>
.cell {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  height: 100%;
  padding: 1rem 1rem 1.1rem;
  background: var(--paper);
}

.cell__head {
  display: flex;
  justify-content: space-between;
  gap: 0.5rem;
  color: var(--ink-soft);
  font-size: var(--step--2);
  text-transform: uppercase;
  letter-spacing: 0.08em;
}

.cell__poster {
  position: relative;
  display: block;
  border: 1px solid var(--ink);
}

.cell__poster :deep(.poster) {
  transition: filter 0.3s;
}

.cell__poster:hover :deep(.poster) {
  filter: contrast(1.08) saturate(1.1);
}

.cell__stamp {
  position: absolute;
  right: 0.6rem;
  bottom: 0.9rem;
  background: var(--paper);
}

.cell__title {
  font-size: var(--step-1);
  font-weight: 600;
  line-height: 1.1;
}

.cell__title a {
  text-decoration: none;
  background: linear-gradient(var(--signal), var(--signal)) left bottom / 0 2px no-repeat;
  transition: background-size 0.3s var(--ease-out);
}

.cell__title a:hover,
.cell__title a:focus-visible {
  background-size: 100% 2px;
}

.cell__overview {
  display: -webkit-box;
  -webkit-line-clamp: 3;
  line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
  font-size: var(--step--1);
  line-height: 1.5;
  color: var(--ink-soft);
}

.cell__action {
  margin-top: auto;
  padding-top: 0.5rem;
  border-top: var(--hairline);
}

@media (max-width: 34rem) {
  .cell {
    gap: 0.6rem;
    padding: 0.6rem;
  }

  .cell__head {
    flex-direction: column;
    gap: 0;
  }

  .cell__overview {
    display: none;
  }

  .cell__action :deep(.btn:not(.btn--quiet)) {
    width: 100%;
    padding-inline: 0.5rem;
    letter-spacing: 0.06em;
    line-height: 1.15;
  }
}
</style>
