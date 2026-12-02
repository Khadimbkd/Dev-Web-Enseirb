<script setup>
defineProps({
  mark: { type: String, default: '∅' },
  title: { type: String, required: true },
})
</script>

<template>
  <section class="empty">
    <span class="empty__mark" aria-hidden="true">{{ mark }}</span>
    <div class="empty__body">
      <h2 class="empty__title">{{ title }}</h2>
      <div class="empty__text"><slot /></div>
      <div v-if="$slots.actions" class="empty__actions"><slot name="actions" /></div>
    </div>
  </section>
</template>

<style scoped>
.empty {
  display: grid;
  grid-template-columns: auto 1fr;
  gap: clamp(1rem, 4vw, 3rem);
  align-items: start;
  padding: clamp(2rem, 5vw, 3.5rem) 0;
  border-top: var(--hairline);
}

.empty__mark {
  font-size: clamp(4rem, 12vw, 8rem);
  line-height: 0.8;
  font-weight: 300;
  font-style: italic;
  color: var(--signal);
  font-variation-settings:
    'SOFT' 100,
    'WONK' 1;
}

.empty__body {
  display: grid;
  gap: 0.9rem;
  max-width: 38rem;
}

.empty__title {
  font-size: var(--step-3);
}

.empty__text {
  color: var(--ink-soft);
}

.empty__actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
  margin-top: 0.5rem;
}
</style>
