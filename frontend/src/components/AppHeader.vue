<script setup>
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { useFavoritesStore } from '@/stores/favorites'
import { formatDate } from '@/lib/format'

const auth = useAuthStore()
const favorites = useFavoritesStore()
const route = useRoute()
const router = useRouter()

const today = new Date()
const edition = formatDate(today, {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
})
const issue = Math.floor((today - new Date(today.getFullYear(), 0, 0)) / 86400000)

const loginTarget = computed(() =>
  route.meta.guestOnly || route.name === 'not-found' ? {} : { redirect: route.fullPath },
)

function logout() {
  auth.logout()
  if (route.meta.requiresAuth) router.push({ name: 'home' })
}
</script>

<template>
  <div class="dateline page mono">
    <span class="dateline__edition">Édition du {{ edition }}</span>
    <span>N°&nbsp;{{ issue }}</span>
    <span class="dateline__price">Entrée libre</span>
  </div>

  <header class="masthead">
    <div class="masthead__inner page">
      <RouterLink to="/" class="wordmark" aria-label="SeenFlix, retour à l’accueil">
        <span class="wordmark__name">Seen<em>Flix</em></span>
        <span class="wordmark__tag mono">ciné-carnet</span>
      </RouterLink>

      <nav class="nav" aria-label="Navigation principale">
        <RouterLink :to="{ name: 'search' }" class="nav__link">Chercher</RouterLink>
        <RouterLink v-if="auth.isLoggedIn" :to="{ name: 'favorites' }" class="nav__link">
          Mes favoris
          <span v-if="favorites.status === 'ready'" class="nav__count mono">
            {{ favorites.count }}<span class="visually-hidden">&nbsp;billets</span>
          </span>
        </RouterLink>

        <div v-if="auth.isLoggedIn" class="nav__account">
          <span class="nav__email mono" :title="auth.email">{{ auth.email }}</span>
          <button type="button" class="btn btn--quiet" @click="logout">Déconnexion</button>
        </div>
        <div v-else class="nav__account">
          <RouterLink :to="{ name: 'login', query: loginTarget }" class="nav__link">
            Connexion
          </RouterLink>
          <RouterLink :to="{ name: 'register', query: loginTarget }" class="btn btn--signal">
            S’inscrire
          </RouterLink>
        </div>
      </nav>
    </div>
  </header>
</template>

<style scoped>
.dateline {
  display: flex;
  justify-content: space-between;
  gap: 1rem;
  padding-block: 0.5rem;
  font-size: var(--step--2);
  text-transform: uppercase;
  letter-spacing: 0.1em;
  color: var(--ink-soft);
}

.masthead {
  position: sticky;
  top: 0;
  z-index: 20;
  background: var(--paper);
  border-top: var(--rule);
  border-bottom: 4px double var(--ink);
}

.masthead__inner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 0.25rem 2rem;
  padding-block: 0.55rem;
}

.wordmark {
  display: inline-flex;
  align-items: baseline;
  gap: 0.6rem;
  color: var(--ink);
  text-decoration: none;
}

.wordmark__name {
  font-size: clamp(1.9rem, 1.4rem + 2vw, 2.6rem);
  font-weight: 700;
  letter-spacing: -0.035em;
  line-height: 1;
  font-variation-settings:
    'SOFT' 0,
    'WONK' 0,
    'opsz' 144;
}

.wordmark__name em {
  font-weight: 400;
  color: var(--signal);
  font-variation-settings:
    'SOFT' 100,
    'WONK' 1,
    'opsz' 144;
}

.wordmark__tag {
  font-size: var(--step--2);
  text-transform: uppercase;
  letter-spacing: 0.14em;
  color: var(--ink-soft);
}

.nav {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.25rem 1.5rem;
}

.nav__link {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  min-height: 2.75rem;
  font-family: var(--font-ui);
  font-size: var(--step--1);
  font-weight: 650;
  letter-spacing: 0.13em;
  text-transform: uppercase;
  text-decoration: none;
  color: var(--ink);
}

.nav__link::after {
  content: '';
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0.45rem;
  height: 2px;
  background: var(--signal);
  transform: scaleX(0);
  transform-origin: left;
  transition: transform 0.3s var(--ease-out);
}

.nav__link:hover::after,
.nav__link.router-link-active::after {
  transform: scaleX(1);
}

.nav__count {
  display: inline-grid;
  place-items: center;
  min-width: 1.5rem;
  height: 1.5rem;
  padding: 0 0.3rem;
  border-radius: 50%;
  background: var(--ink);
  color: var(--paper);
  font-size: var(--step--2);
  letter-spacing: 0;
}

.nav__account {
  display: flex;
  align-items: center;
  gap: 0.25rem 1rem;
}

.nav__account .btn--signal {
  min-height: 2.5rem;
}

.nav__email {
  max-width: 14rem;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: var(--ink-soft);
  font-size: var(--step--2);
}

@media (max-width: 48rem) {
  .dateline__price {
    display: none;
  }

  .nav__email {
    display: none;
  }
}

@media (max-width: 34rem) {
  .dateline__edition {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .masthead {
    top: calc(-1 * (1.9rem + 0.4rem + 0.25rem + 1.5px));
  }

  .masthead__inner {
    padding-block: 0.4rem 0.2rem;
  }

  .wordmark__name {
    font-size: 1.9rem;
  }

  .nav {
    width: 100%;
    justify-content: space-between;
    gap: 0.25rem 0.75rem;
    border-top: var(--hairline);
  }

  .nav__account {
    gap: 0.25rem 0.75rem;
  }

  .nav__link,
  .nav__account .btn {
    letter-spacing: 0.07em;
  }

  .nav__account .btn--quiet {
    padding-inline: 0;
  }

  .nav__account .btn--signal {
    padding-inline: 0.7rem;
    min-height: 2.25rem;
  }
}
</style>
