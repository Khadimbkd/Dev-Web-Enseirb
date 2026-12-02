<script setup>
import { computed, ref } from 'vue'

const props = defineProps({
  modelValue: { type: Number, default: null },
  label: { type: String, default: 'Note' },
  max: { type: Number, default: 5 },
  readonly: { type: Boolean, default: false },
  disabled: { type: Boolean, default: false },
})

const emit = defineEmits(['update:modelValue'])

const buttons = ref([])
const hovered = ref(null)

const values = computed(() => Array.from({ length: props.max }, (_, i) => i + 1))
const shown = computed(() => hovered.value ?? props.modelValue ?? 0)
const focusIndex = computed(() => (props.modelValue ? props.modelValue - 1 : 0))
const summary = computed(() =>
  props.modelValue ? `${props.modelValue} sur ${props.max}` : 'non noté',
)

function choose(value) {
  if (props.disabled) return
  const next = value === props.modelValue ? null : value
  emit('update:modelValue', next)
}

function select(value) {
  if (props.disabled || value === props.modelValue) return
  emit('update:modelValue', value)
  buttons.value[(value ?? 1) - 1]?.focus()
}

function onKeydown(event) {
  const current = props.modelValue ?? 0
  const keys = {
    ArrowRight: Math.min(props.max, current + 1),
    ArrowUp: Math.min(props.max, current + 1),
    ArrowLeft: current > 1 ? current - 1 : 1,
    ArrowDown: current > 1 ? current - 1 : 1,
    Home: 1,
    End: props.max,
  }
  if (event.key in keys) {
    event.preventDefault()
    select(keys[event.key])
  } else if (/^[1-9]$/.test(event.key) && Number(event.key) <= props.max) {
    event.preventDefault()
    select(Number(event.key))
  } else if (['Delete', 'Backspace', '0'].includes(event.key)) {
    event.preventDefault()
    if (props.modelValue === null || props.disabled) return
    emit('update:modelValue', null)
    buttons.value[0]?.focus()
  }
}
</script>

<template>
  <div v-if="readonly" class="punch" role="img" :aria-label="`${label} : ${summary}`">
    <span
      v-for="value in values"
      :key="value"
      class="punch__hole"
      :class="{ 'punch__hole--on': value <= (modelValue ?? 0) }"
    ></span>
  </div>

  <div
    v-else
    class="punch punch--interactive"
    role="radiogroup"
    :aria-label="label"
    :aria-disabled="disabled || undefined"
    @keydown="onKeydown"
    @mouseleave="hovered = null"
  >
    <button
      v-for="(value, index) in values"
      :key="value"
      ref="buttons"
      type="button"
      role="radio"
      class="punch__hole"
      :class="{ 'punch__hole--on': value <= shown, 'punch__hole--preview': hovered !== null }"
      :aria-checked="value === modelValue"
      :aria-label="`${value} sur ${max}`"
      :tabindex="index === focusIndex ? 0 : -1"
      :disabled="disabled"
      @click="choose(value)"
      @mouseenter="hovered = value"
    ></button>
  </div>
</template>

<style scoped>
.punch {
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
}

.punch__hole {
  --size: 0.85rem;
  width: var(--size);
  height: var(--size);
  padding: 0;
  border: 1.5px solid var(--ink);
  border-radius: 50%;
  background: transparent;
  transition:
    background-color 0.15s,
    transform 0.15s,
    border-color 0.15s;
}

.punch__hole--on {
  border-color: var(--signal);
  background: var(--signal);
  box-shadow: inset 0 0 0 2px var(--paper-raised);
}

.punch--interactive .punch__hole {
  --size: 1.4rem;
  position: relative;
  cursor: pointer;
}

.punch--interactive .punch__hole::after {
  content: '';
  position: absolute;
  inset: -0.35rem -0.2rem;
}

.punch--interactive .punch__hole:hover:not(:disabled) {
  transform: scale(1.12);
}

.punch__hole--preview.punch__hole--on {
  opacity: 0.75;
}

.punch__hole:disabled {
  cursor: progress;
  opacity: 0.6;
}
</style>
