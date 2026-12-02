<template>
  <div class="film-strip" aria-hidden="true"></div>
</template>

<style scoped>
.film-strip {
  height: 26px;
  background-color: var(--ink);
  background-image:
    repeating-linear-gradient(90deg, var(--paper) 0 9px, transparent 9px 22px),
    repeating-linear-gradient(90deg, var(--paper) 0 9px, transparent 9px 22px);
  background-size:
    100% 6px,
    100% 6px;
  background-position:
    4px 4px,
    4px calc(100% - 4px);
  background-repeat: no-repeat;
}
</style>
