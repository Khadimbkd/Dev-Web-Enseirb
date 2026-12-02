<script setup>
import { useId } from 'vue'

const model = defineModel({ type: String, default: '' })

defineProps({
  prompt: { type: String, default: 'Je cherche' },
  autofocus: { type: Boolean, default: false },
  busy: { type: Boolean, default: false },
})

const emit = defineEmits(['submit'])
const id = useId()
</script>

<template>
  <form class="search-line" role="search" @submit.prevent="emit('submit', model.trim())">
    <label :for="id" class="search-line__prompt">{{ prompt }}</label>
    <input
      :id="id"
      v-model="model"
      class="search-line__input"
      type="search"
      name="q"
      enterkeyhint="search"
      autocomplete="off"
      spellcheck="false"
      maxlength="200"
      placeholder="un titre de film ou de série"
      :autofocus="autofocus"
    />
    <button type="submit" class="btn btn--signal search-line__submit" :aria-busy="busy">
      <span>Chercher</span>
      <span class="arrow" aria-hidden="true">→</span>
    </button>
  </form>
</template>

<style scoped>
.search-line {
  display: flex;
  align-items: flex-end;
  flex-wrap: wrap;
  gap: 0.5rem 1rem;
}

.search-line__prompt {
  padding-bottom: 0.45rem;
  font-size: var(--step-2);
  font-style: italic;
  font-weight: 400;
  white-space: nowrap;
}

.search-line__input {
  flex: 1 1 14rem;
  min-width: 0;
  min-height: 3rem;
  padding: 0.25rem 0.1rem;
  border: 0;
  border-bottom: 2px solid var(--ink);
  border-radius: 0;
  background: transparent;
  font-size: var(--step-2);
  font-weight: 560;
}

.search-line__input::placeholder {
  color: var(--ink-soft);
  opacity: 0.9;
  font-style: italic;
  font-weight: 400;
}

.search-line__input:focus {
  outline: none;
  border-bottom-color: var(--signal);
  box-shadow: 0 2px 0 var(--signal);
  background: linear-gradient(transparent 70%, var(--ink-ghost) 70%);
}
.search-line__input::-webkit-search-cancel-button {
  cursor: pointer;
}

.search-line__submit {
  min-height: 3rem;
}
</style>
