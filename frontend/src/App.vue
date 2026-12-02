<script setup>
import { RouterLink, RouterView, useRouter } from 'vue-router'
import { useAuthStore } from './stores/auth'

const auth = useAuthStore()
const router = useRouter()

function logout() {
  auth.logout()
  router.push('/')
}
</script>

<template>
  <header class="topbar">
    <nav class="nav">
      <RouterLink to="/" class="brand">Seen<span>Flix</span></RouterLink>

      <div class="links">
        <RouterLink to="/search">Recherche</RouterLink>
        <RouterLink to="/favorites">Favoris</RouterLink>
      </div>

      <div class="user">
        <template v-if="auth.isLoggedIn">
          <span class="email">{{ auth.email }}</span>
          <button @click="logout">Déconnexion</button>
        </template>
        <RouterLink v-else to="/login" class="login-btn">Connexion</RouterLink>
      </div>
    </nav>
  </header>

  <RouterView />
</template>

<style scoped>
.topbar {
  border-bottom: 1px solid var(--border);
  background: var(--bg);
}
.nav {
  display: flex;
  align-items: center;
  gap: 2rem;
  max-width: 1100px;
  margin: 0 auto;
  padding: 1rem;
}
.brand {
  font-size: 1.4rem;
  font-weight: 800;
  color: var(--accent);
}
.links { display: flex; gap: 1.25rem; }
.links a { color: var(--muted); }
.links a:hover,
.links a.router-link-active { color: var(--text); }
.user {
  margin-left: auto;
  display: flex;
  align-items: center;
  gap: 1rem;
}
.email { color: var(--muted); font-size: 0.9rem; }
.login-btn {
  background: var(--accent);
  padding: 0.45rem 1rem;
  border-radius: 6px;
  font-weight: 600;
}
</style>