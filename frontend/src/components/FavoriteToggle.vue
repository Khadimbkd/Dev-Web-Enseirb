<script setup>
import { computed, nextTick, ref } from 'vue'
import { useRoute } from 'vue-router'
import StampBadge from './StampBadge.vue'
import { useAuthStore } from '@/stores/auth'
import { useFavoritesStore } from '@/stores/favorites'
import { errorMessage } from '@/lib/errors'

const props = defineProps({
  tmdbId: { type: Number, required: true },
  type: { type: String, required: true },
  title: { type: String, required: true },
  large: { type: Boolean, default: false },
})

const auth = useAuthStore()
const favorites = useFavoritesStore()
const route = useRoute()

const pending = ref(false)
const justAdded = ref(false)
const status = ref('')
const failed = ref(false)
const addButton = ref(null)
const removeButton = ref(null)

async function refocus(target) {
  await nextTick()
  target.value?.focus()
}

const favorite = computed(() => favorites.find(props.type, props.tmdbId))

async function add() {
  pending.value = true
  status.value = ''
  failed.value = false
  try {
    await favorites.add({ tmdbId: props.tmdbId, type: props.type })
    justAdded.value = true
    refocus(removeButton)
    status.value = `« ${props.title} » ajouté à vos favoris.`
  } catch (err) {
    failed.value = true
    status.value = errorMessage(err)
  } finally {
    pending.value = false
  }
}

async function remove() {
  pending.value = true
  status.value = ''
  failed.value = false
  try {
    await favorites.remove(favorite.value.id)
    justAdded.value = false
    refocus(addButton)
    status.value = `« ${props.title} » retiré de vos favoris.`
  } catch (err) {
    failed.value = true
    status.value = errorMessage(err)
  } finally {
    pending.value = false
  }
}
</script>

<template>
  <div class="toggle" :class="{ 'toggle--large': large }">
    <RouterLink
      v-if="!auth.isLoggedIn"
      :to="{ name: 'login', query: { redirect: route.fullPath } }"
      class="toggle__invite"
    >
      Se connecter pour garder ce billet
    </RouterLink>

    <template v-else-if="favorite">
      <StampBadge tone="signal" :tilt="-6" :press="justAdded">En favori</StampBadge>
      <button
        ref="removeButton"
        type="button"
        class="btn btn--quiet"
        :disabled="pending"
        @click="remove"
      >
        {{ pending ? 'Retrait…' : 'Retirer des favoris'
        }}<span class="visually-hidden">&nbsp;: {{ title }}</span>
      </button>
    </template>

    <button
      v-else
      type="button"
      class="btn"
      :class="{ 'btn--signal': large }"
      ref="addButton"
      :disabled="pending || favorites.status === 'loading'"
      @click="add"
    >
      <span
        >{{ pending ? 'Ajout…' : 'Ajouter aux favoris'
        }}<span class="visually-hidden">&nbsp;: {{ title }}</span></span
      >
      <span class="arrow" aria-hidden="true">+</span>
    </button>

    <p class="toggle__status" :class="{ 'toggle__status--error': failed }" role="status">
      {{ status }}
    </p>
  </div>
</template>

<style scoped>
.toggle {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem 0.9rem;
}

.toggle__invite {
  font-family: var(--font-ui);
  font-size: var(--step--1);
  font-weight: 600;
  letter-spacing: 0.04em;
  color: var(--ink-soft);
  text-decoration: underline;
  text-decoration-style: dotted;
  text-underline-offset: 0.3em;
}

.toggle__invite:hover {
  color: var(--signal);
}

.toggle__status {
  flex-basis: 100%;
  font-family: var(--font-ui);
  font-size: var(--step--1);
  color: var(--teal);
}

.toggle__status:empty {
  margin: 0;
  flex-basis: 0;
}

.toggle__status--error {
  color: var(--signal);
  font-weight: 600;
}

.toggle--large .btn {
  min-height: 3.25rem;
  padding-inline: 1.5rem;
}

.toggle--large :deep(.stamp) {
  font-size: var(--step--1);
}
</style>
