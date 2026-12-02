<script setup>
import { computed, nextTick, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { errorCode, errorMessage } from '@/lib/errors'
import { safeRedirect } from '@/lib/redirect'
import { PASSWORD_MIN, validateCredentials } from '@/lib/validation'

const props = defineProps({
  mode: { type: String, default: 'login' },
})

const auth = useAuthStore()
const route = useRoute()
const router = useRouter()

const form = reactive({ email: '', password: '', confirmation: '' })
const touched = reactive({ email: false, password: false, confirmation: false })
const submitted = ref(false)
const pending = ref(false)
const serverError = ref('')
const showPassword = ref(false)
const formEl = ref(null)

const isLogin = computed(() => props.mode === 'login')
const keptQuery = computed(() => (route.query.redirect ? { redirect: route.query.redirect } : {}))
const sessionExpired = computed(() => route.query.session === 'expiree')
const errors = computed(() => validateCredentials(form, props.mode))

function visibleError(field) {
  return (submitted.value || touched[field]) && errors.value[field] ? errors.value[field] : ''
}

watch(
  () => props.mode,
  () => {
    submitted.value = false
    serverError.value = ''
    form.confirmation = ''
    Object.keys(touched).forEach((key) => (touched[key] = false))
  },
)

function useDemo() {
  form.email = 'alice@example.org'
  form.password = 'Passw0rd!'
  serverError.value = ''
}

async function submit() {
  submitted.value = true
  serverError.value = ''
  if (Object.keys(errors.value).length) {
    await nextTick()
    formEl.value?.querySelector('[aria-invalid="true"]')?.focus()
    return
  }

  pending.value = true
  try {
    const email = form.email.trim()
    if (isLogin.value) await auth.login(email, form.password)
    else await auth.register(email, form.password)
    router.replace(safeRedirect(route.query.redirect))
  } catch (err) {
    serverError.value = errorMessage(err)
    if (errorCode(err) === 'EMAIL_ALREADY_EXISTS') touched.email = true
  } finally {
    pending.value = false
  }
}
</script>

<template>
  <div class="auth page">
    <section class="auth__intro">
      <p class="kicker">
        <span>Guichet</span>
        <span>{{ isLogin ? 'Connexion' : 'Inscription' }}</span>
      </p>
      <h1 class="auth__title">
        <template v-if="isLogin">Bon retour <em>parmi nous</em>.</template>
        <template v-else>Votre carte <em>d’adhérent</em>.</template>
      </h1>
      <p class="auth__lede">
        <template v-if="isLogin">
          Présentez votre carte pour retrouver votre carnet&nbsp;: vos billets, vos notes, vos
          annotations.
        </template>
        <template v-else>
          Une adresse e-mail et un mot de passe suffisent. Votre carnet de favoris vous suit ensuite
          d’une séance à l’autre.
        </template>
      </p>
    </section>

    <section class="card" aria-labelledby="card-title">
      <header class="card__head">
        <span class="mono">SeenFlix · ciné-club</span>
        <span class="mono">Carte n°&nbsp;<span class="card__blank" aria-hidden="true"></span></span>
      </header>

      <nav class="card__tabs" aria-label="Choisir le formulaire">
        <RouterLink
          :to="{ name: 'login', query: keptQuery }"
          class="card__tab"
          :aria-current="isLogin ? 'page' : undefined"
        >
          J’ai une carte
        </RouterLink>
        <RouterLink
          :to="{ name: 'register', query: keptQuery }"
          class="card__tab"
          :aria-current="!isLogin ? 'page' : undefined"
        >
          Créer ma carte
        </RouterLink>
      </nav>

      <form ref="formEl" class="card__form" novalidate @submit.prevent="submit">
        <h2 id="card-title" class="visually-hidden">
          {{ isLogin ? 'Formulaire de connexion' : 'Formulaire d’inscription' }}
        </h2>

        <p v-if="sessionExpired && isLogin" class="notice" role="status">
          Votre session a expiré. Reconnectez-vous pour reprendre là où vous en étiez.
        </p>

        <div class="field">
          <label for="auth-email" class="label">Adresse e-mail</label>
          <input
            id="auth-email"
            v-model="form.email"
            class="field__input"
            type="email"
            autocomplete="email"
            inputmode="email"
            spellcheck="false"
            placeholder="vous@exemple.fr"
            :aria-invalid="Boolean(visibleError('email'))"
            aria-describedby="auth-email-error"
            @blur="touched.email = true"
          />
          <p id="auth-email-error" class="field__error">{{ visibleError('email') }}</p>
        </div>

        <div class="field">
          <div class="field__row">
            <label for="auth-password" class="label">Mot de passe</label>
            <button
              type="button"
              class="card__reveal mono"
              :aria-pressed="showPassword"
              @click="showPassword = !showPassword"
            >
              {{ showPassword ? 'Masquer' : 'Afficher' }}
            </button>
          </div>
          <input
            id="auth-password"
            v-model="form.password"
            class="field__input"
            :type="showPassword ? 'text' : 'password'"
            :autocomplete="isLogin ? 'current-password' : 'new-password'"
            :aria-invalid="Boolean(visibleError('password'))"
            aria-describedby="auth-password-hint auth-password-error"
            @blur="touched.password = true"
          />
          <p v-if="!isLogin" id="auth-password-hint" class="field__hint">
            Au moins {{ PASSWORD_MIN }}&nbsp;caractères.
          </p>
          <p id="auth-password-error" class="field__error">{{ visibleError('password') }}</p>
        </div>

        <div v-if="!isLogin" class="field">
          <label for="auth-confirmation" class="label">Confirmation du mot de passe</label>
          <input
            id="auth-confirmation"
            v-model="form.confirmation"
            class="field__input"
            :type="showPassword ? 'text' : 'password'"
            autocomplete="new-password"
            :aria-invalid="Boolean(visibleError('confirmation'))"
            aria-describedby="auth-confirmation-error"
            @blur="touched.confirmation = true"
          />
          <p id="auth-confirmation-error" class="field__error">
            {{ visibleError('confirmation') }}
          </p>
        </div>

        <p v-if="serverError" class="notice" role="alert">{{ serverError }}</p>

        <button type="submit" class="btn btn--signal card__submit" :disabled="pending">
          <template v-if="pending">{{
            isLogin ? 'Vérification…' : 'Impression de la carte…'
          }}</template>
          <template v-else>
            {{ isLogin ? 'Se connecter' : 'Créer mon compte' }}
            <span class="arrow" aria-hidden="true">→</span>
          </template>
        </button>
      </form>

      <footer v-if="isLogin" class="card__demo">
        <p>
          <span class="label">Compte de démonstration</span>
          <span class="mono">alice@example.org · Passw0rd!</span>
        </p>
        <button type="button" class="btn btn--quiet" @click="useDemo">Remplir</button>
      </footer>
    </section>
  </div>
</template>

<style scoped>
.auth {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 30rem);
  gap: 2.5rem clamp(2rem, 7vw, 6rem);
  align-items: start;
  padding-top: clamp(2rem, 6vw, 4.5rem);
}

.auth__intro {
  display: grid;
  gap: 1.5rem;
}

.auth__title {
  font-size: var(--step-4);
  font-weight: 620;
  letter-spacing: -0.03em;
  line-height: 0.95;
}

.auth__title em {
  font-weight: 400;
  color: var(--signal);
  font-variation-settings:
    'SOFT' 100,
    'WONK' 1;
}

.auth__lede {
  max-width: 32rem;
  font-size: var(--step-1);
  color: var(--ink-soft);
}

.card {
  position: relative;
  border: var(--rule);
  outline: 1px solid var(--ink);
  outline-offset: 5px;
  background: var(--paper-raised);
}

.card__head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 1rem;
  padding: 0.6rem 1rem;
  background: var(--ink);
  color: var(--paper);
  font-size: var(--step--2);
  text-transform: uppercase;
  letter-spacing: 0.12em;
}

.card__blank {
  display: inline-block;
  width: 4rem;
  border-bottom: 1px dotted currentColor;
}

.card__tabs {
  display: grid;
  grid-template-columns: 1fr 1fr;
  border-bottom: var(--rule);
}

.card__tab {
  display: grid;
  place-items: center;
  min-height: 3rem;
  padding: 0.5rem;
  font-family: var(--font-ui);
  font-size: var(--step--1);
  font-weight: 650;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  text-decoration: none;
  color: var(--ink-soft);
  background: var(--paper-deep);
}

.card__tab + .card__tab {
  border-left: var(--rule);
}

.card__tab[aria-current='page'] {
  color: var(--ink);
  background: transparent;
  box-shadow: inset 0 -3px 0 var(--signal);
}

.card__form {
  display: grid;
  gap: 1.1rem;
  padding: 1.5rem clamp(1rem, 4vw, 1.75rem) 1.75rem;
}

.field__row {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
}

.field__error:empty {
  display: none;
}

.card__reveal {
  padding: 0.2rem 0;
  border: 0;
  background: none;
  font-size: var(--step--2);
  text-transform: uppercase;
  letter-spacing: 0.1em;
  color: var(--ink-soft);
  cursor: pointer;
  text-decoration: underline dotted;
  text-underline-offset: 0.3em;
}

.card__submit {
  justify-self: start;
  min-width: 12rem;
  margin-top: 0.5rem;
}

.card__demo {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 0.5rem 1rem;
  padding: 0.85rem clamp(1rem, 4vw, 1.75rem);
  border-top: 1px dashed var(--ink-faint);
}

.card__demo p {
  display: grid;
  gap: 0.2rem;
}

.card__demo .label {
  color: var(--ink-soft);
  font-size: var(--step--2);
}

@media (max-width: 52rem) {
  .auth {
    grid-template-columns: 1fr;
  }
}
</style>
