<script setup>
import { computed, ref, watch } from 'vue'
import { imageUrl } from '@/lib/tmdb'

const props = defineProps({
  path: { type: String, default: null },
  title: { type: String, default: '' },
  caption: { type: String, default: '' },
  size: { type: String, default: 'w342' },
  eager: { type: Boolean, default: false },
})

const failed = ref(false)
const loaded = ref(false)
watch(
  () => props.path,
  () => {
    failed.value = false
    loaded.value = false
  },
)

const src = computed(() => (failed.value ? null : imageUrl(props.path, props.size)))
</script>

<template>
  <div class="poster" :class="{ 'poster--loaded': loaded }">
    <img
      v-if="src"
      :src="src"
      :alt="`Affiche de ${title}`"
      :loading="eager ? 'eager' : 'lazy'"
      decoding="async"
      @load="loaded = true"
      @error="failed = true"
    />
    <div v-else class="poster__blank" role="img" :aria-label="`Affiche indisponible pour ${title}`">
      <span class="poster__brand mono" aria-hidden="true">SeenFlix présente</span>
      <span class="poster__title" aria-hidden="true">{{ title || 'Sans titre' }}</span>
      <span v-if="caption" class="poster__caption mono" aria-hidden="true">{{ caption }}</span>
    </div>
  </div>
</template>

<style scoped>
.poster {
  position: relative;
  aspect-ratio: 2 / 3;
  overflow: hidden;
  background: var(--paper-deep);
  container-type: inline-size;
}

.poster img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  opacity: 0;
  transition: opacity 0.4s;
}

.poster--loaded img {
  opacity: 1;
}

.poster__blank {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  padding: 9cqi 8cqi;
  border: 1.5px solid var(--ink);
  outline: 1px solid var(--ink);
  outline-offset: -6px;
  background: var(--paper-raised);
  color: var(--ink);
  text-align: left;
}

.poster__brand,
.poster__caption {
  font-size: max(9px, 6.5cqi);
  text-transform: uppercase;
  letter-spacing: 0.12em;
  color: var(--ink-soft);
}

.poster__title {
  font-family: var(--font-display);
  font-size: max(14px, 13cqi);
  font-style: italic;
  font-weight: 600;
  line-height: 0.98;
  overflow-wrap: anywhere;
  font-variation-settings:
    'SOFT' 100,
    'WONK' 1;
  display: -webkit-box;
  -webkit-line-clamp: 5;
  line-clamp: 5;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.poster__caption {
  align-self: flex-end;
  color: var(--signal);
}
</style>
