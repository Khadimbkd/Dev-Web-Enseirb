<script setup>
import FilmStrip from './FilmStrip.vue'

const year = new Date().getFullYear()
</script>

<template>
  <footer class="footer">
    <FilmStrip />
    <div class="footer__inner page">
      <div class="footer__colophon">
        <p class="footer__mark">Seen<em>Flix</em></p>
        <p class="muted">
          Un carnet pour consigner les films et les séries qui comptent. Imprimé à l’encre
          numérique, {{ year }}.
        </p>
      </div>

      <nav class="footer__nav" aria-label="Pied de page">
        <p class="label">Sommaire</p>
        <ul>
          <li><RouterLink to="/" class="ink-link">Accueil</RouterLink></li>
          <li>
            <RouterLink :to="{ name: 'search' }" class="ink-link">Chercher une œuvre</RouterLink>
          </li>
          <li><RouterLink :to="{ name: 'favorites' }" class="ink-link">Mes favoris</RouterLink></li>
        </ul>
      </nav>

      <div class="footer__tmdb">
        <p class="label">Source des données</p>
        <p>
          Ce produit utilise l’API TMDB mais n’est ni approuvé ni certifié par TMDB.
          <a href="https://www.themoviedb.org" class="ink-link" rel="noopener" target="_blank">
            themoviedb.org<span class="visually-hidden"> (nouvel onglet)</span>
          </a>
        </p>
      </div>
    </div>
  </footer>
</template>

<style scoped>
.footer {
  margin-top: clamp(4rem, 10vw, 7rem);
}

.footer__inner {
  display: grid;
  grid-template-columns: 1.4fr 1fr 1.2fr;
  gap: 2rem 3rem;
  padding-block: 2.5rem 3rem;
  font-size: var(--step--1);
}

.footer__colophon {
  display: grid;
  align-content: start;
  gap: 0.6rem;
  max-width: 24rem;
}

.footer__mark {
  font-size: var(--step-3);
  font-weight: 700;
  letter-spacing: -0.03em;
  line-height: 1;
}

.footer__mark em {
  font-weight: 400;
  color: var(--signal);
}

.footer__nav ul {
  display: grid;
  gap: 0.35rem;
  margin: 0.75rem 0 0;
  padding: 0;
  list-style: none;
}

.footer__tmdb {
  display: grid;
  align-content: start;
  gap: 0.75rem;
}

@media (max-width: 52rem) {
  .footer__inner {
    grid-template-columns: 1fr 1fr;
  }

  .footer__colophon {
    grid-column: 1 / -1;
  }
}

@media (max-width: 32rem) {
  .footer__inner {
    grid-template-columns: 1fr;
  }
}
</style>
