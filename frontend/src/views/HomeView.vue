<script setup>
import { computed, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import SearchLine from '@/components/SearchLine.vue'
import ProgrammeMarquee from '@/components/ProgrammeMarquee.vue'
import TicketStub from '@/components/TicketStub.vue'
import StampBadge from '@/components/StampBadge.vue'
import { useAuthStore } from '@/stores/auth'
import { useFavoritesStore } from '@/stores/favorites'
import { useMediaStore } from '@/stores/media'
import { plural } from '@/lib/format'

const auth = useAuthStore()
const favorites = useFavoritesStore()
const media = useMediaStore()
const router = useRouter()

const query = ref('')

function search(q) {
  router.push({ name: 'search', query: q ? { q } : {} })
}

const programme = [
  { title: 'Les Enfants du paradis', meta: 'Carné · 1945' },
  { title: 'In the Mood for Love', meta: 'Wong Kar-wai · 2000' },
  { title: 'Twin Peaks', meta: 'Série · 1990' },
  { title: 'Le Voyage de Chihiro', meta: 'Miyazaki · 2001' },
  { title: 'Cléo de 5 à 7', meta: 'Varda · 1962' },
  { title: 'The Wire', meta: 'Série · 2002' },
  { title: 'Parasite', meta: 'Bong Joon-ho · 2019' },
  { title: 'La Haine', meta: 'Kassovitz · 1995' },
  { title: 'Portrait de la jeune fille en feu', meta: 'Sciamma · 2019' },
  { title: 'Le Bureau des légendes', meta: 'Série · 2015' },
  { title: 'Mulholland Drive', meta: 'Lynch · 2001' },
  { title: 'Playtime', meta: 'Tati · 1967' },
]

const steps = [
  {
    time: '00:00',
    title: 'Chercher',
    text: 'Un mot du titre suffit. SeenFlix interroge TMDB et dresse la planche contact des films et séries correspondants.',
  },
  {
    time: '00:02',
    title: 'Ouvrir la fiche',
    text: 'Affiche, réalisation, distribution, durée, synopsis : la fiche technique complète, comme dans un programme de salle.',
  },
  {
    time: '00:05',
    title: 'Garder le billet',
    text: 'Ajoutez l’œuvre à votre carnet, poinçonnez une note sur cinq et griffonnez une annotation pour vous en souvenir.',
  },
]

const latest = computed(() => favorites.items.slice(0, 3))

watch(
  latest,
  (list) => {
    list.forEach((f) => media.fetch(f.type, f.tmdbId).catch(() => {}))
  },
  { immediate: true },
)
</script>

<template>
  <div class="home">
    <section class="hero page" aria-labelledby="hero-title">
      <div class="hero__copy">
        <p class="kicker">
          <span>N°&nbsp;01</span>
          <span>Le carnet du cinéphile</span>
        </p>
        <h1 id="hero-title" class="hero__title">
          Tout ce que vous avez <em>vu</em>, consigné à l’encre.
        </h1>
        <p class="hero__lede">
          SeenFlix est un carnet de bord pour les films et les séries&nbsp;: on y cherche une œuvre,
          on en lit la fiche, on en garde le billet avec une note et quelques mots.
        </p>
        <SearchLine v-model="query" class="hero__search" @submit="search" />
      </div>

      <aside class="hero__aside" aria-label="En bref">
        <StampBadge tone="teal" :tilt="6" class="hero__stamp">Séance permanente</StampBadge>
        <dl class="hero__facts">
          <div>
            <dt class="label">Catalogue</dt>
            <dd>Films et séries de TMDB</dd>
          </div>
          <div>
            <dt class="label">Carnet</dt>
            <dd>Notes sur cinq, annotations</dd>
          </div>
          <div>
            <dt class="label">Tarif</dt>
            <dd>Gratuit, sur simple inscription</dd>
          </div>
        </dl>
      </aside>
    </section>

    <ProgrammeMarquee label="Au programme" :items="programme" />

    <section class="howto page" aria-labelledby="howto-title">
      <h2 id="howto-title" class="kicker howto__kicker">
        <span>N°&nbsp;02</span>
        <span>Mode d’emploi</span>
      </h2>
      <ol class="howto__list">
        <li v-for="(step, i) in steps" :key="step.title" class="howto__step">
          <p class="howto__reel mono">
            <span>Bobine&nbsp;{{ i + 1 }}</span>
            <span class="howto__time">{{ step.time }}</span>
          </p>
          <h3 class="howto__title">{{ step.title }}</h3>
          <p class="howto__text">{{ step.text }}</p>
        </li>
      </ol>
    </section>

    <section class="carnet page" aria-labelledby="carnet-title">
      <p class="kicker">
        <span>N°&nbsp;03</span>
        <span>{{ auth.isLoggedIn ? 'Votre carnet' : 'Carte d’adhérent' }}</span>
      </p>

      <div v-if="auth.isLoggedIn" class="carnet__grid">
        <div class="carnet__intro">
          <h2 id="carnet-title" class="carnet__title">
            <template v-if="favorites.status === 'ready'">
              {{ plural(favorites.count, 'billet') }} dans votre carnet.
            </template>
            <template v-else>Votre carnet vous attend.</template>
          </h2>
          <p class="muted">
            <template v-if="favorites.count">Les derniers billets que vous avez gardés.</template>
            <template v-else>
              Aucun billet pour l’instant&nbsp;: commencez par chercher une œuvre que vous avez
              aimée.
            </template>
          </p>
          <RouterLink :to="{ name: 'favorites' }" class="btn">
            Ouvrir le carnet <span class="arrow" aria-hidden="true">→</span>
          </RouterLink>
        </div>
        <ul v-if="latest.length" class="carnet__tickets">
          <li v-for="(favorite, i) in latest" :key="favorite.id">
            <TicketStub
              compact
              :favorite="favorite"
              :index="favorites.count - i"
              :details="media.details(favorite.type, favorite.tmdbId)"
              :status="media.entry(favorite.type, favorite.tmdbId)?.status ?? 'loading'"
            />
          </li>
        </ul>
      </div>

      <div v-else class="carnet__grid">
        <div class="carnet__intro">
          <h2 id="carnet-title" class="carnet__title">Prenez votre carte, gardez vos billets.</h2>
          <p class="muted">
            La recherche et les fiches sont ouvertes à tous. Pour tenir votre carnet de favoris,
            noter et annoter, il suffit d’une adresse e-mail.
          </p>
        </div>
        <div class="carnet__actions">
          <RouterLink :to="{ name: 'register' }" class="btn btn--signal">
            Créer mon compte <span class="arrow" aria-hidden="true">→</span>
          </RouterLink>
          <RouterLink :to="{ name: 'login' }" class="btn">J’ai déjà une carte</RouterLink>
        </div>
      </div>
    </section>
  </div>
</template>

<style scoped>
.home {
  display: grid;
  gap: clamp(3rem, 8vw, 6rem);
}

.hero {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(14rem, 18rem);
  gap: 2rem clamp(2rem, 6vw, 5rem);
  padding-top: clamp(2rem, 6vw, 4.5rem);
}

.hero__copy {
  display: grid;
  gap: clamp(1.25rem, 3vw, 2rem);
}

.hero__title {
  font-size: var(--step-5);
  font-weight: 640;
  line-height: 0.9;
  letter-spacing: -0.035em;
  font-variation-settings:
    'SOFT' 20,
    'opsz' 144;
  animation: ink-in 0.7s var(--ease-out) both;
}

.hero__title em {
  font-weight: 400;
  color: var(--signal);
  font-variation-settings:
    'SOFT' 100,
    'WONK' 1,
    'opsz' 144;
}

.hero__lede {
  max-width: 36rem;
  font-size: var(--step-1);
  line-height: 1.45;
  color: var(--ink-soft);
}

.hero__search {
  max-width: 44rem;
  margin-top: 0.5rem;
}

.hero__aside {
  position: relative;
  align-self: end;
  padding: 1.5rem 0 0 1.5rem;
  border-left: var(--rule);
}

.hero__stamp {
  position: absolute;
  top: -1.2rem;
  right: 0;
}

.hero__facts {
  display: grid;
  gap: 1.1rem;
  margin: 0;
}

.hero__facts div {
  display: grid;
  gap: 0.2rem;
  padding-bottom: 1rem;
  border-bottom: var(--hairline);
}

.hero__facts dt {
  color: var(--ink-soft);
}

.hero__facts dd {
  margin: 0;
  font-size: var(--step-1);
  font-style: italic;
}

.howto__kicker {
  font-weight: 400;
  line-height: inherit;
}

.howto__list {
  margin: 0;
  padding: 0;
  list-style: none;
}

.howto__step {
  display: grid;
  grid-template-columns: minmax(7rem, 10rem) minmax(0, 1fr) minmax(0, 1.2fr);
  align-items: baseline;
  gap: 0.5rem clamp(1rem, 3vw, 2.5rem);
  padding: 1.25rem 0;
  border-bottom: var(--hairline);
}

.howto__reel {
  display: grid;
  gap: 0.15rem;
  font-size: var(--step--2);
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--ink-soft);
}

.howto__time {
  font-size: var(--step-0);
  letter-spacing: 0.04em;
  color: var(--signal);
}

.howto__title {
  display: flex;
  align-items: baseline;
  gap: 0.6rem;
  font-size: var(--step-3);
  font-style: italic;
  font-weight: 450;
  font-variation-settings:
    'SOFT' 100,
    'WONK' 1;
}

.howto__title::after {
  content: '';
  flex: 1;
  min-width: 1.5rem;
  border-bottom: 1.5px dotted var(--ink-faint);
}

.howto__text {
  color: var(--ink-soft);
}

.carnet__grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1.25fr);
  gap: 2rem clamp(2rem, 6vw, 5rem);
  padding-top: 1.75rem;
}

.carnet__intro {
  display: grid;
  align-content: start;
  justify-items: start;
  gap: 1rem;
}

.carnet__title {
  font-size: var(--step-4);
  letter-spacing: -0.03em;
}

.carnet__tickets {
  display: grid;
  gap: 0.9rem;
  margin: 0;
  padding: 0;
  list-style: none;
}

.carnet__tickets li:nth-child(2) {
  transform: translateX(1.25rem) rotate(0.6deg);
}

.carnet__tickets li:nth-child(3) {
  transform: translateX(0.4rem) rotate(-0.5deg);
}

.carnet__actions {
  display: flex;
  flex-wrap: wrap;
  align-items: end;
  align-content: end;
  gap: 1rem;
}

@media (max-width: 56rem) {
  .hero {
    grid-template-columns: 1fr;
  }

  .hero__aside {
    max-width: 26rem;
  }

  .howto__step {
    grid-template-columns: 5.5rem minmax(0, 1fr);
  }

  .howto__title::after {
    display: none;
  }

  .howto__text {
    grid-column: 2;
  }

  .carnet__grid {
    grid-template-columns: 1fr;
  }

  .carnet__tickets li {
    transform: none !important;
  }
}
</style>
