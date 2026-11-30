import { ref, watchEffect } from 'vue'
import { normalize } from '@/utils/filterRecipes'

const STORAGE_KEY = 'what-to-eat:locale'
export const LOCALES = ['en', 'es']

export const locale = ref(
  LOCALES.includes(localStorage.getItem(STORAGE_KEY)) ? localStorage.getItem(STORAGE_KEY) : 'en',
)

watchEffect(() => {
  localStorage.setItem(STORAGE_KEY, locale.value)
  document.documentElement.lang = locale.value
})

const messages = {
  en: {
    'app.name': 'What to eat?',
    'home.title.before': 'What should I ',
    'home.title.highlight': 'eat',
    'home.title.after': ' today?',
    'home.subtitle':
      "Tell us what's in your fridge and we'll find something tasty. Can't decide? Spin the wheel.",
    'home.addLabel': 'Add an ingredient',
    'home.addPlaceholder': 'e.g. egg, rice, chicken…',
    'home.yourIngredients': 'Your ingredients',
    'home.clearAll': 'Clear all',
    'home.quickAdd': 'Quick add',
    'home.recipes': 'Recipes',
    'home.spin': 'Spin the roulette',
    'home.noMatches': 'No matches yet',
    'home.emptyFridge': 'Your fridge looks empty',
    'home.tryMore': 'Try adding a few more ingredients.',
    'home.addSome': 'Add some ingredients to see what you can cook.',
    'home.haveAll': 'You have everything!',
    'home.missing': 'Missing:',
    'home.watch': 'Watch recipe',
    'home.search': 'Search',
    'roulette.title': 'Feeling lucky? 🎲',
    'roulette.subtitle': 'Spin the wheel (or drag it) and let fate pick your next meal.',
    'roulette.spinAria': 'Spin the wheel',
    'roulette.spin': 'Spin!',
    'roulette.back': 'Back',
    'roulette.emptyTitle': 'Nothing to spin yet',
    'roulette.emptyText': 'Add your ingredients first so we know which recipes you can make.',
    'roulette.addIngredients': 'Add ingredients',
    'roulette.tonight': "Tonight you're having",
    'roulette.youNeed': "You'll need: {items}",
    'roulette.haveAll': 'You have everything you need!',
    'roulette.spinAgain': 'Spin again',
    'roulette.watch': 'Watch how to cook it',
    'roulette.google': 'or search the recipe on Google',
    'search.query': '{name} recipe',
    'online.title': 'Ideas from the web',
    'online.subtitle': 'Recipes from TheMealDB that use what you have. Most need a few extra things.',
    'online.search': 'Find recipes online',
    'online.empty': 'No close matches online. Try adding a few more ingredients.',
    'online.error': "Couldn't reach the recipe site. Try again in a moment.",
    'online.retry': 'Try again',
    'online.alsoNeed': "You'd also need:",
    'online.fullRecipe': 'Full recipe',
    'online.languageNote': '',
  },
  es: {
    'app.name': '¿Qué como?',
    'home.title.before': '¿Qué ',
    'home.title.highlight': 'como',
    'home.title.after': ' hoy?',
    'home.subtitle':
      'Dinos qué tienes en la nevera y te sugerimos algo rico. ¿No te decides? Gira la ruleta.',
    'home.addLabel': 'Añade un ingrediente',
    'home.addPlaceholder': 'ej. huevo, arroz, pollo…',
    'home.yourIngredients': 'Tus ingredientes',
    'home.clearAll': 'Borrar todo',
    'home.quickAdd': 'Añadir rápido',
    'home.recipes': 'Recetas',
    'home.spin': 'Girar la ruleta',
    'home.noMatches': 'Aún no hay coincidencias',
    'home.emptyFridge': 'Tu nevera parece vacía',
    'home.tryMore': 'Prueba a añadir algunos ingredientes más.',
    'home.addSome': 'Añade ingredientes para ver qué puedes cocinar.',
    'home.haveAll': '¡Tienes todo!',
    'home.missing': 'Falta:',
    'home.watch': 'Ver receta',
    'home.search': 'Buscar',
    'roulette.title': '¿Te sientes con suerte? 🎲',
    'roulette.subtitle': 'Gira la ruleta (o arrástrala) y deja que el destino elija tu comida.',
    'roulette.spinAria': 'Girar la ruleta',
    'roulette.spin': '¡Girar!',
    'roulette.back': 'Volver',
    'roulette.emptyTitle': 'Todavía no hay nada que girar',
    'roulette.emptyText': 'Primero añade tus ingredientes para saber qué recetas puedes preparar.',
    'roulette.addIngredients': 'Añadir ingredientes',
    'roulette.tonight': 'Hoy te toca',
    'roulette.youNeed': 'Necesitarás: {items}',
    'roulette.haveAll': '¡Tienes todo lo necesario!',
    'roulette.spinAgain': 'Girar otra vez',
    'roulette.watch': 'Ver cómo prepararla',
    'roulette.google': 'o busca la receta en Google',
    'search.query': 'receta {name}',
    'online.title': 'Ideas de internet',
    'online.subtitle':
      'Recetas de TheMealDB con lo que tienes. La mayoría necesitan algunas cosas más.',
    'online.search': 'Buscar recetas en internet',
    'online.empty': 'No hay recetas parecidas en internet. Prueba a añadir más ingredientes.',
    'online.error': 'No pudimos conectar con el sitio de recetas. Inténtalo de nuevo en un momento.',
    'online.retry': 'Reintentar',
    'online.alsoNeed': 'También necesitarías:',
    'online.fullRecipe': 'Receta completa',
    'online.languageNote': 'Estas recetas están en inglés.',
  },
}

/** Translate a UI string, with simple {placeholder} interpolation. */
export function t(key, params = {}) {
  const template = messages[locale.value][key] ?? messages.en[key] ?? key
  return template.replace(/\{(\w+)\}/g, (_, p) => params[p] ?? '')
}

/** Spanish names for the canonical (English) ingredients stored in recipes. */
const INGREDIENTS_ES = {
  potato: 'papa',
  egg: 'huevo',
  onion: 'cebolla',
  oil: 'aceite',
  salt: 'sal',
  rice: 'arroz',
  chicken: 'pollo',
  garlic: 'ajo',
  broth: 'caldo',
  'buffalo sauce': 'salsa búfalo',
  'lemon pepper': 'pimienta limón',
  butter: 'mantequilla',
  pasta: 'pasta',
  'olive oil': 'aceite de oliva',
  cheese: 'queso',
  tomato: 'tomate',
  'soy sauce': 'salsa de soja',
  bread: 'pan',
  lettuce: 'lechuga',
  milk: 'leche',
  flour: 'harina',
  sugar: 'azúcar',
  pepper: 'pimienta',
  water: 'agua',
  mushroom: 'champiñón',
  'bell pepper': 'pimiento',
  tortilla: 'tortilla',
  carrot: 'zanahoria',
  bean: 'frijol',
  'ground beef': 'carne molida',
  avocado: 'aguacate',
  lemon: 'limón',
  tuna: 'atún',
  mayonnaise: 'mayonesa',
  ham: 'jamón',
  bacon: 'tocino',
  corn: 'maíz',
  honey: 'miel',
  oat: 'avena',
  banana: 'plátano',
  yogurt: 'yogur',
  apple: 'manzana',
}

// Extra Spanish words people might type (regional variants, no accents).
const ES_ALIASES = {
  patata: 'potato',
  azucar: 'sugar',
  'salsa de soya': 'soy sauce',
  soya: 'soy sauce',
  manteca: 'butter',
  jitomate: 'tomato',
  champiñones: 'mushroom',
  hongo: 'mushroom',
  seta: 'mushroom',
  frijoles: 'bean',
  judia: 'bean',
  'carne picada': 'ground beef',
  palta: 'avocado',
  beicon: 'bacon',
  panceta: 'bacon',
  elote: 'corn',
  choclo: 'corn',
}

const stripAccents = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '')

const ES_TO_EN = new Map()
for (const [en, es] of Object.entries(INGREDIENTS_ES)) {
  ES_TO_EN.set(normalize(stripAccents(es)), en)
}
for (const [es, en] of Object.entries(ES_ALIASES)) ES_TO_EN.set(normalize(stripAccents(es)), en)

/** Display name of a canonical ingredient in the current language. */
export function ingredientName(ing) {
  return locale.value === 'es' ? (INGREDIENTS_ES[ing] ?? ing) : ing
}

/** Map anything the user typed (in either language) to the canonical ingredient key. */
export function toCanonical(raw) {
  const value = String(raw ?? '')
    .trim()
    .toLowerCase()
  if (!value) return ''
  if (INGREDIENTS_ES[value]) return value
  return ES_TO_EN.get(normalize(stripAccents(value))) ?? value
}

/** Recipe name in the current language. */
export function recipeName(recipe) {
  return (locale.value === 'es' && recipe.name_es) || recipe.name
}
