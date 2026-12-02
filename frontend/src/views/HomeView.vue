<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'

const auth = useAuthStore()
const router = useRouter()
const query = ref('')

// Envoie vers la page de recherche, avec le texte tapé dans l'adresse
function goSearch() {
  const q = query.value.trim()
  router.push({ name: 'search', query: q ? { q } : {} })
}

const features = [
  {
    title: 'Recherchez',
    text: "Trouvez n'importe quel film ou n'importe quelle série par son titre.",
  },
  {
    title: 'Consultez les fiches',
    text: 'Affiche, synopsis, date de sortie : tout est réuni sur une seule fiche.',
  },
  {
    title: 'Gardez vos favoris',
    text: 'Construisez votre liste personnelle et retrouvez-la à tout moment.',
  },
]
</script>

<template>
  <main>
    <!-- Bandeau principal -->
    <section class="hero">
      <h1>Vos films et séries,<br /><span>au même endroit.</span></h1>
      <p class="subtitle">
        Recherchez une œuvre, découvrez sa fiche et gardez vos favoris avec SeenFlix.
      </p>

      <form class="hero-search" @submit.prevent="goSearch">
        <input
          v-model="query"
          type="text"
          placeholder="Rechercher un film ou une série…"
          aria-label="Rechercher un film ou une série"
        />
        <button type="submit" class="primary">Rechercher</button>
      </form>
    </section>

    <!-- Présentation des fonctionnalités -->
    <section class="features">
      <article v-for="feature in features" :key="feature.title" class="feature">
        <h2>{{ feature.title }}</h2>
        <p>{{ feature.text }}</p>
      </article>
    </section>

    <!-- Appel à l'action : change selon l'état de connexion -->
    <section class="cta">
      <template v-if="auth.isLoggedIn">
        <h2>Content de vous revoir !</h2>
        <p>Retrouvez les films et séries que vous avez mis de côté.</p>
        <RouterLink to="/favorites" class="primary-link">Voir mes favoris</RouterLink>
      </template>

      <template v-else>
        <h2>Prêt à créer votre liste ?</h2>
        <p>Créez un compte gratuit pour enregistrer vos favoris.</p>
        <RouterLink to="/login" class="primary-link">Créer un compte ou se connecter</RouterLink>
      </template>
    </section>
  </main>
</template>

<style scoped>
main { max-width: 1100px; margin: 0 auto; padding: 0 1rem 3rem; }

/* --- Bandeau principal --- */
.hero { text-align: center; padding: 4rem 0 3rem; }
.hero h1 { font-size: clamp(2rem, 5vw, 3.2rem); margin: 0 0 1rem; }
.hero h1 span { color: var(--accent); }
.subtitle { color: var(--muted); font-size: 1.1rem; margin: 0 auto 2rem; max-width: 520px; }

.hero-search {
  display: flex;
  gap: 0.5rem;
  max-width: 560px;
  margin: 0 auto;
}
.hero-search input { flex: 1; }
.primary {
  background: var(--accent);
  border-color: var(--accent);
  font-weight: 600;
}

/* --- Fonctionnalités --- */
.features {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
  gap: 1.5rem;
  margin: 2rem 0 3rem;
}
.feature {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 10px;
  padding: 1.5rem;
}
.icon { font-size: 2rem; margin-bottom: 0.5rem; }
.feature h2 { margin: 0 0 0.5rem; font-size: 1.2rem; }
.feature p { margin: 0; color: var(--muted); }

/* --- Appel à l'action --- */
.cta {
  text-align: center;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 10px;
  padding: 2.5rem 1rem;
}
.cta h2 { margin: 0 0 0.5rem; }
.cta p { color: var(--muted); margin: 0 0 1.5rem; }
.primary-link {
  display: inline-block;
  background: var(--accent);
  padding: 0.7rem 1.4rem;
  border-radius: 6px;
  font-weight: 600;
}
</style>