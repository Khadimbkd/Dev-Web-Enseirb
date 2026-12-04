<script setup>
import { computed, nextTick, onBeforeUnmount, ref, useId, watch } from 'vue'
import RatingInput from './RatingInput.vue'
import { useFavoritesStore } from '@/stores/favorites'
import { errorMessage } from '@/lib/errors'

const MAX_COMMENT = 500

const props = defineProps({
  favorite: { type: Object, required: true },
  compact: { type: Boolean, default: false },
})

const favorites = useFavoritesStore()
const id = useId()

const rating = ref(props.favorite.rating)
const editing = ref(false)
const draft = ref('')
const saving = ref(false)
const status = ref('')
const failed = ref(false)
const textarea = ref(null)
const editButton = ref(null)

const RATING_DELAY_MS = 400
let ratingTimer = null
let ratingSeq = 0
let ratingInFlight = 0

watch(
  () => props.favorite.rating,
  (value) => {
    if (!ratingTimer && !ratingInFlight) rating.value = value
  },
)

const remaining = computed(() => MAX_COMMENT - draft.value.length)

function announce(message, isError = false) {
  status.value = message
  failed.value = isError
}

function saveRating(value) {
  rating.value = value
  announce('')
  clearTimeout(ratingTimer)
  ratingTimer = setTimeout(() => commitRating(value), RATING_DELAY_MS)
}

async function commitRating(value) {
  ratingTimer = null
  const seq = ++ratingSeq
  ratingInFlight += 1
  try {
    const updated = await favorites.update(props.favorite.id, { rating: value })
    if (seq !== ratingSeq || ratingTimer) return
    rating.value = updated.rating
    announce(value ? `Note enregistrée : ${value} sur 5.` : 'Note effacée.')
  } catch (err) {
    if (seq !== ratingSeq || ratingTimer) return
    rating.value = props.favorite.rating
    announce(errorMessage(err), true)
  } finally {
    ratingInFlight -= 1
  }
}

onBeforeUnmount(() => {
  if (!ratingTimer) return
  clearTimeout(ratingTimer)
  commitRating(rating.value)
})

async function startEditing() {
  draft.value = props.favorite.comment ?? ''
  editing.value = true
  announce('')
  await nextTick()
  textarea.value?.focus()
}

async function stopEditing() {
  editing.value = false
  await nextTick()
  editButton.value?.focus()
}

async function saveComment() {
  if (saving.value || remaining.value < 0) return
  saving.value = true
  try {
    const comment = draft.value.trim() || null
    await favorites.update(props.favorite.id, { comment })
    announce(comment ? 'Annotation enregistrée.' : 'Annotation effacée.')
    await stopEditing()
  } catch (err) {
    announce(errorMessage(err), true)
  } finally {
    saving.value = false
  }
}

function onKeydown(event) {
  if (event.key === 'Escape') {
    event.preventDefault()
    stopEditing()
  } else if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
    event.preventDefault()
    saveComment()
  }
}
</script>

<template>
  <div class="notes" :class="{ 'notes--compact': compact }">
    <div class="notes__rating">
      <span class="label" aria-hidden="true">Ma note</span>
      <RatingInput :model-value="rating" label="Ma note sur 5" @update:model-value="saveRating" />
    </div>

    <div class="notes__comment">
      <template v-if="!editing">
        <blockquote v-if="favorite.comment" class="notes__quote">
          «&nbsp;{{ favorite.comment }}&nbsp;»
        </blockquote>
        <button ref="editButton" type="button" class="btn btn--quiet" @click="startEditing">
          {{ favorite.comment ? 'Modifier l’annotation' : 'Ajouter une annotation' }}
        </button>
      </template>

      <form v-else class="notes__form" @submit.prevent="saveComment">
        <label :for="`${id}-comment`" class="label">Annotation</label>
        <textarea
          :id="`${id}-comment`"
          ref="textarea"
          v-model="draft"
          class="notes__textarea"
          rows="3"
          :maxlength="MAX_COMMENT"
          :aria-describedby="`${id}-counter`"
          placeholder="Ce que vous en avez pensé, en quelques mots…"
          @keydown="onKeydown"
        ></textarea>
        <div class="notes__actions">
          <span
            :id="`${id}-counter`"
            class="meta notes__counter"
            :class="{ 'notes__counter--low': remaining <= 40 }"
          >
            {{ draft.length }}&nbsp;/&nbsp;{{ MAX_COMMENT }}
          </span>
          <button type="button" class="btn btn--quiet" @click="stopEditing">Annuler</button>
          <button type="submit" class="btn" :disabled="saving">
            {{ saving ? 'Enregistrement…' : 'Enregistrer' }}
          </button>
        </div>
      </form>
    </div>

    <p class="notes__status" :class="{ 'notes__status--error': failed }" role="status">
      {{ status }}
    </p>
  </div>
</template>

<style scoped>
.notes {
  display: grid;
  gap: 0.85rem;
}

.notes__rating {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.5rem 1rem;
}

.notes__quote {
  margin: 0 0 0.25rem;
  font-style: italic;
  font-size: var(--step-0);
  line-height: 1.45;
  overflow-wrap: anywhere;
}

.notes__comment > .btn--quiet {
  justify-content: flex-start;
  margin-left: -0.25rem;
  text-align: left;
  line-height: 1.3;
}

.notes__form {
  display: grid;
  gap: 0.4rem;
}

.notes__textarea {
  width: 100%;
  min-height: 5.5rem;
  padding: 0.6rem 0.7rem;
  border: 1.5px solid var(--ink);
  border-radius: 0;
  background-color: var(--paper-raised);
  background-image: repeating-linear-gradient(
    transparent 0 calc(1.55em - 1px),
    var(--ink-faint) calc(1.55em - 1px) 1.55em
  );
  background-attachment: local;
  background-position: 0 0.6rem;
  line-height: 1.55;
  font-family: var(--font-display);
  font-size: var(--step-0);
  resize: vertical;
}

.notes__textarea:focus {
  outline: 2px solid var(--signal);
  outline-offset: 2px;
}

.notes__actions {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.5rem 1rem;
}

.notes__counter {
  margin-right: auto;
  color: var(--ink-soft);
}

.notes__counter--low {
  color: var(--signal);
  font-weight: 500;
}

.notes__status {
  font-family: var(--font-ui);
  font-size: var(--step--1);
  color: var(--teal);
}

.notes__status--error {
  color: var(--signal);
  font-weight: 600;
}

.notes--compact .notes__quote {
  font-size: var(--step--1);
}
</style>
