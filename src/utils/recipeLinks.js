// Lightweight "where to find the recipe" links — no API, just search URLs in the current language.
import { t, recipeName } from '@/i18n'

const query = (recipe) => encodeURIComponent(t('search.query', { name: recipeName(recipe) }))

export const youtubeUrl = (recipe) =>
  `https://www.youtube.com/results?search_query=${query(recipe)}`

export const googleUrl = (recipe) => `https://www.google.com/search?q=${query(recipe)}`
