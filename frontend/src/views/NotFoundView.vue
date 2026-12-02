<script setup>
import StampBadge from '@/components/StampBadge.vue'
</script>

<template>
  <div class="lost page">
    <p class="kicker">
      <span>Erreur 404</span>
      <span>Bobine égarée</span>
    </p>

    <div class="lost__body">
      <p class="lost__code" aria-hidden="true">
        4<span>0</span>4
        <StampBadge class="lost__stamp" tone="signal" :tilt="-12">Hors programme</StampBadge>
      </p>
      <div class="lost__text">
        <h1 class="lost__title">Cette bobine n’est pas dans la cabine.</h1>
        <p class="muted">
          La page demandée n’existe pas, ou elle a été retirée de l’affiche. Reprenez depuis
          l’accueil ou lancez une recherche.
        </p>
        <div class="lost__actions">
          <RouterLink to="/" class="btn">Retour à l’accueil</RouterLink>
          <RouterLink :to="{ name: 'search' }" class="btn btn--signal">
            Chercher une œuvre <span class="arrow" aria-hidden="true">→</span>
          </RouterLink>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.lost {
  display: grid;
  gap: 2rem;
  padding-top: clamp(2rem, 5vw, 3.5rem);
}

.lost__body {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  align-items: center;
  gap: 2rem clamp(2rem, 6vw, 5rem);
}

.lost__code {
  position: relative;
  font-size: clamp(7rem, 22vw, 16rem);
  font-weight: 300;
  line-height: 0.8;
  letter-spacing: -0.06em;
  font-variation-settings:
    'SOFT' 100,
    'WONK' 1,
    'opsz' 144;
}

.lost__code span {
  font-style: italic;
  color: var(--signal);
}

.lost__stamp {
  position: absolute;
  right: -0.5rem;
  bottom: 0.4rem;
  font-size: var(--step--1);
  letter-spacing: 0.2em;
  background: var(--paper);
}

.lost__text {
  display: grid;
  gap: 1.1rem;
  max-width: 34rem;
}

.lost__title {
  font-size: var(--step-3);
}

.lost__actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
}

@media (max-width: 44rem) {
  .lost__body {
    grid-template-columns: 1fr;
  }
}
</style>
