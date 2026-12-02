import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import RatingInput from '@/components/RatingInput.vue'

function lastEmitted(wrapper) {
  const events = wrapper.emitted('update:modelValue')
  return events?.at(-1)?.[0]
}

describe('RatingInput', () => {
  it('expose un groupe de cinq boutons radio', () => {
    const wrapper = mount(RatingInput, { props: { modelValue: 3 } })
    const radios = wrapper.findAll('[role="radio"]')
    expect(wrapper.find('[role="radiogroup"]').exists()).toBe(true)
    expect(radios).toHaveLength(5)
    expect(radios[2].attributes('aria-checked')).toBe('true')
    expect(radios.filter((r) => r.attributes('tabindex') === '0')).toHaveLength(1)
  })

  it('augmente et diminue la note avec les flèches, sans sortir des bornes', async () => {
    const wrapper = mount(RatingInput, { props: { modelValue: 5 } })
    const group = wrapper.find('[role="radiogroup"]')

    await group.trigger('keydown', { key: 'ArrowLeft' })
    expect(lastEmitted(wrapper)).toBe(4)

    await wrapper.setProps({ modelValue: 5 })
    await group.trigger('keydown', { key: 'ArrowRight' })
    expect(wrapper.emitted('update:modelValue')).toHaveLength(1)
  })

  it('part de 1 quand aucune note n’est encore donnée', async () => {
    const wrapper = mount(RatingInput, { props: { modelValue: null } })
    await wrapper.find('[role="radiogroup"]').trigger('keydown', { key: 'ArrowRight' })
    expect(lastEmitted(wrapper)).toBe(1)
  })

  it('accepte Début, Fin, les chiffres et efface avec Suppr', async () => {
    const wrapper = mount(RatingInput, { props: { modelValue: 2 } })
    const group = wrapper.find('[role="radiogroup"]')

    await group.trigger('keydown', { key: 'End' })
    expect(lastEmitted(wrapper)).toBe(5)

    await group.trigger('keydown', { key: 'Home' })
    expect(lastEmitted(wrapper)).toBe(1)

    await group.trigger('keydown', { key: '4' })
    expect(lastEmitted(wrapper)).toBe(4)

    await group.trigger('keydown', { key: 'Delete' })
    expect(lastEmitted(wrapper)).toBe(null)
  })

  it('efface la note en cliquant de nouveau sur la valeur choisie', async () => {
    const wrapper = mount(RatingInput, { props: { modelValue: 3 } })
    const radios = wrapper.findAll('[role="radio"]')

    await radios[2].trigger('click')
    expect(lastEmitted(wrapper)).toBe(null)

    await radios[0].trigger('click')
    expect(lastEmitted(wrapper)).toBe(1)
  })

  it('affiche une version en lecture seule accessible', () => {
    const wrapper = mount(RatingInput, { props: { modelValue: 4, readonly: true, label: 'Note' } })
    expect(wrapper.find('[role="radiogroup"]').exists()).toBe(false)
    expect(wrapper.attributes('aria-label')).toBe('Note : 4 sur 5')
  })
})
