<script setup>
defineProps({
  title: { type: String, default: 'Relâche' },
  message: { type: String, required: true },
  retryLabel: { type: String, default: 'Réessayer' },
  retry: { type: Boolean, default: true },
})

defineEmits(['retry'])
</script>

<template>
  <div class="relache" role="alert">
    <p class="relache__title">{{ title }}</p>
    <p class="relache__message">{{ message }}</p>
    <button v-if="retry" type="button" class="btn" @click="$emit('retry')">
      {{ retryLabel }}
    </button>
  </div>
</template>

<style scoped>
.relache {
  display: grid;
  justify-items: start;
  gap: 0.75rem;
  max-width: 36rem;
  margin-block: 2rem;
  padding: 1.5rem 1.6rem 1.6rem;
  border: 2px solid var(--signal);
  outline: 1px solid var(--signal);
  outline-offset: 4px;
  background: var(--paper-raised);
}

.relache__title {
  font-family: var(--font-ui);
  font-size: var(--step-2);
  font-weight: 700;
  letter-spacing: 0.22em;
  text-transform: uppercase;
  color: var(--signal);
}

.relache__message {
  font-size: var(--step-0);
}
</style>
