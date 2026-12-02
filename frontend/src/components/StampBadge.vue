<script setup>
defineProps({
  tone: { type: String, default: 'signal' },
  tilt: { type: Number, default: -4 },
  press: { type: Boolean, default: false },
})
</script>

<template>
  <span
    class="stamp"
    :class="[`stamp--${tone}`, { 'stamp--press': press }]"
    :style="{ '--tilt': `${tilt}deg` }"
  >
    <slot />
  </span>
</template>

<style scoped>
.stamp {
  --stamp-color: var(--signal);
  position: relative;
  display: inline-block;
  padding: calc(0.28em + 5px) calc(0.55em + 5px) calc(0.2em + 5px);
  color: var(--stamp-color);
  font-family: var(--font-ui);
  font-size: var(--step--2);
  font-weight: 700;
  letter-spacing: 0.18em;
  line-height: 1;
  text-transform: uppercase;
  white-space: nowrap;
  transform: rotate(var(--tilt));
}

.stamp::before,
.stamp::after {
  content: '';
  position: absolute;
  inset: 0;
  border: 1px solid var(--stamp-color);
  mask-image: var(--speckle);
  mask-size: 120px 120px;
  pointer-events: none;
}

.stamp::after {
  inset: 3px;
  border-width: 2px;
}

.stamp--teal {
  --stamp-color: var(--teal);
}

.stamp--ink {
  --stamp-color: var(--ink);
}

.stamp--ochre {
  --stamp-color: var(--ochre);
}

.stamp--press {
  animation: stamp-press 0.42s cubic-bezier(0.3, 1.6, 0.5, 1) both;
}

@keyframes stamp-press {
  0% {
    opacity: 0;
    transform: rotate(calc(var(--tilt) - 8deg)) scale(1.9);
  }
  60% {
    opacity: 1;
  }
  100% {
    transform: rotate(var(--tilt)) scale(1);
  }
}
</style>
