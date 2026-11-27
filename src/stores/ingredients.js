import { ref, watch } from 'vue'
import { toCanonical } from '@/i18n'

const STORAGE_KEY = 'what-to-eat:ingredients'

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY))
    return Array.isArray(saved) ? saved : []
  } catch {
    return []
  }
}

// Shared across views (Home ⇄ Roulette) and persisted between visits.
export const userIngredients = ref(load())

watch(userIngredients, (value) => localStorage.setItem(STORAGE_KEY, JSON.stringify(value)), {
  deep: true,
})

export function addIngredient(raw) {
  const value = String(raw ?? '')
    .trim()
    .toLowerCase()
  if (value && !userIngredients.value.includes(value)) userIngredients.value.push(value)
}

export function removeIngredient(ing) {
  userIngredients.value = userIngredients.value.filter((i) => i !== ing)
}

export function setIngredients(values) {
  userIngredients.value = [...new Set(values.map(toCanonical).filter(Boolean))]
}

export function clearIngredients() {
  userIngredients.value = []
}
