<script setup>
import { ref } from 'vue'

defineProps({
  label: { type: String, required: true },
  items: { type: Array, required: true },
})

const paused = ref(false)
</script>

<template>
  <section class="marquee" :class="{ 'marquee--paused': paused }" :aria-label="label">
    <div class="marquee__label">
      <p class="label">{{ label }}</p>
      <button
        type="button"
        class="marquee__toggle"
        :aria-pressed="paused"
        @click="paused = !paused"
      >
        <span class="marquee__icon" aria-hidden="true"></span>
        <span class="visually-hidden">Mettre le défilement en pause</span>
      </button>
    </div>
    <div class="marquee__viewport">
      <ul class="marquee__track">
        <li v-for="item in items" :key="item.title" class="marquee__item">
          <RouterLink :to="{ name: 'search', query: { q: item.title } }">
            <span class="marquee__title">{{ item.title }}</span>
            <span class="marquee__meta meta">{{ item.meta }}</span>
          </RouterLink>
        </li>
      </ul>
      <ul class="marquee__track" aria-hidden="true">
        <li v-for="item in items" :key="item.title" class="marquee__item">
          <RouterLink :to="{ name: 'search', query: { q: item.title } }" tabindex="-1">
            <span class="marquee__title">{{ item.title }}</span>
            <span class="marquee__meta meta">{{ item.meta }}</span>
          </RouterLink>
        </li>
      </ul>
    </div>
  </section>
</template>

<style scoped>
.marquee {
  display: grid;
  grid-template-columns: auto 1fr;
  align-items: stretch;
  border-block: var(--rule);
  background: var(--ink);
  color: var(--paper);
}

.marquee__label {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0 0.4rem 0 1rem;
  background: var(--signal);
  color: var(--on-signal);
  white-space: nowrap;
}

.marquee__toggle {
  display: grid;
  place-items: center;
  width: 2.75rem;
  height: 2.75rem;
  padding: 0;
  border: 1.5px solid transparent;
  background: transparent;
  color: inherit;
  cursor: pointer;
}

.marquee__toggle:hover {
  border-color: currentColor;
}

.marquee__toggle:focus-visible {
  outline-color: var(--on-signal);
  outline-offset: -5px;
}

.marquee__icon {
  width: 0.75rem;
  height: 0.85rem;
  border-inline: 0.25rem solid currentColor;
}

.marquee--paused .marquee__icon {
  border: 0;
  border-left: 0.75rem solid currentColor;
  border-block: 0.45rem solid transparent;
  width: 0;
  height: 0;
}

.marquee--paused .marquee__track {
  animation-play-state: paused;
}

.marquee__viewport {
  display: flex;
  overflow: hidden;
  mask-image: linear-gradient(90deg, transparent, #000 2rem, #000 calc(100% - 2rem), transparent);
}

.marquee__track {
  display: flex;
  flex-shrink: 0;
  margin: 0;
  padding: 0;
  list-style: none;
  animation: scroll 60s linear infinite;
}

.marquee__viewport:hover .marquee__track,
.marquee__viewport:focus-within .marquee__track {
  animation-play-state: paused;
}

.marquee__item a {
  display: flex;
  align-items: baseline;
  gap: 0.6rem;
  padding: 0.85rem 1.4rem;
  color: inherit;
  text-decoration: none;
  white-space: nowrap;
}

.marquee__item a::after {
  content: '';
  align-self: center;
  width: 0.4rem;
  height: 0.55rem;
  margin-left: 1.4rem;
  background: var(--paper);
  opacity: 0.6;
}

.marquee__title {
  font-size: var(--step-1);
  font-style: italic;
  font-weight: 500;
}

.marquee__item a:hover .marquee__title,
.marquee__item a:focus-visible .marquee__title {
  text-decoration: underline;
  text-decoration-color: var(--signal);
  text-decoration-thickness: 2px;
  text-underline-offset: 0.2em;
}

.marquee__meta {
  font-size: var(--step--2);
  opacity: 0.75;
  text-transform: uppercase;
}

@keyframes scroll {
  to {
    transform: translateX(-100%);
  }
}

@media (max-width: 40rem) {
  .marquee {
    grid-template-columns: 1fr;
  }

  .marquee__label {
    padding-block: 0.45rem;
  }
}

@media (prefers-reduced-motion: reduce) {
  .marquee__viewport {
    overflow-x: auto;
  }

  .marquee__track {
    animation: none;
  }

  .marquee__track[aria-hidden='true'],
  .marquee__toggle {
    display: none;
  }
}
</style>
