// Online recipe ideas from TheMealDB (https://www.themealdb.com/api.php).
// The free test key "1" is public, so no secret or backend is needed.
import { PANTRY_STAPLES, normalize } from './filterRecipes.js'

const API = 'https://www.themealdb.com/api/json/v1/1'

// ---------------------------------------------------------------------------
// Matching: TheMealDB names ingredients freely ("Chicken Breasts", "Unsalted
// Butter", "Spaghetti"), so we compare them against the user's canonical
// ingredients word by word.
// ---------------------------------------------------------------------------

// Seasonings that, like PANTRY_STAPLES, we assume every kitchen has.
const ONLINE_STAPLES = [
  ...PANTRY_STAPLES,
  'black pepper',
  'ground black pepper',
  'sea salt',
  'vegetable oil',
  'sunflower oil',
  'caster sugar',
  'granulated sugar',
  'cold water',
  'warm water',
  'boiling water',
  'ice',
].map((s) => words(s).join(' '))

// API word → the canonical ingredient it means.
const WORD_ALIASES = {
  stock: 'broth',
  spaghetti: 'pasta',
  penne: 'pasta',
  linguine: 'pasta',
  fettuccine: 'pasta',
  tagliatelle: 'pasta',
  macaroni: 'pasta',
  rigatoni: 'pasta',
  fusilli: 'pasta',
  farfalle: 'pasta',
  lasagne: 'pasta',
  parmesan: 'cheese',
  mozzarella: 'cheese',
  cheddar: 'cheese',
  feta: 'cheese',
  gruyere: 'cheese',
  ricotta: 'cheese',
  mince: 'ground beef',
  minced: 'ground',
  shallot: 'onion',
  scallion: 'onion',
}

// The user's ingredient followed by one of these still counts ("chicken breast", "egg yolk").
const PART_WORDS = new Set([
  'breast',
  'thigh',
  'leg',
  'wing',
  'drumstick',
  'fillet',
  'yolk',
  'white',
  'clove',
  'piece',
])

// Look like a match by their last word but are different products.
const NOT_THE_SAME = new Set(
  [
    'peanut butter',
    'coconut milk',
    'condensed milk',
    'evaporated milk',
    'almond milk',
    'oat milk',
    'soy milk',
    'coconut cream',
    'cocoa butter',
    'butter bean',
  ].map((s) => words(s).join(' ')),
)

function words(text) {
  return String(text)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .split(/[^a-z]+/)
    .filter(Boolean)
    .map(normalize)
}

function apiWords(text) {
  return words(text).flatMap((w) => (WORD_ALIASES[w] ?? w).split(' '))
}

const endsWith = (arr, tail) =>
  tail.length <= arr.length && tail.every((w, i) => arr[arr.length - tail.length + i] === w)

export function isOnlineStaple(apiIngredient) {
  return ONLINE_STAPLES.includes(apiWords(apiIngredient).join(' '))
}

/** Does an API ingredient ("Chicken Breasts") count as the user's one ("chicken")? */
export function ingredientMatches(apiIngredient, userIngredient) {
  const api = apiWords(apiIngredient)
  const user = words(userIngredient)
  if (!user.length || NOT_THE_SAME.has(words(apiIngredient).join(' '))) return false
  if (endsWith(api, user)) return true
  // "chicken breast": the user's words, then a single part word at the end.
  return PART_WORDS.has(api.at(-1)) && endsWith(api.slice(0, -1), user)
}

/** Ingredient names from a TheMealDB meal object (strIngredient1..20). */
export function mealIngredients(meal) {
  const list = []
  for (let i = 1; i <= 20; i++) {
    const value = meal[`strIngredient${i}`]?.trim()
    if (value) list.push(value.toLowerCase())
  }
  return [...new Set(list)]
}

/** The fields we keep (and cache) from a TheMealDB meal. */
export function slimMeal(meal) {
  return {
    id: meal.idMeal,
    name: meal.strMeal,
    image: meal.strMealThumb,
    area: meal.strArea,
    category: meal.strCategory,
    youtube: meal.strYoutube || null,
    source: meal.strSource || `https://www.themealdb.com/meal/${meal.idMeal}`,
    ingredients: mealIngredients(meal),
  }
}

/** Add matched/missing ingredients to a slim meal, like filterRecipes does for local ones. */
export function scoreMeal(meal, userIngredients) {
  const required = meal.ingredients.filter((ing) => !isOnlineStaple(ing))
  const matched = required.filter((ing) => userIngredients.some((u) => ingredientMatches(ing, u)))
  const missing = required.filter((ing) => !matched.includes(ing))
  return {
    ...meal,
    id: `mealdb-${meal.id}`,
    matched,
    missing,
    match: required.length ? matched.length / required.length : 1,
  }
}

// ---------------------------------------------------------------------------
// Fetching. The free key is rate limited, so: few requests, low concurrency,
// one retry on 429, and a localStorage cache (meals rarely change).
// ---------------------------------------------------------------------------

const CACHE_KEY = 'what-to-eat:mealdb:v1'
const CACHE_TTL = 7 * 24 * 60 * 60 * 1000
const pending = new Map()
let store = null

function readStore() {
  if (store) return store
  try {
    store = JSON.parse(localStorage.getItem(CACHE_KEY)) ?? {}
  } catch {
    store = {}
  }
  return store
}

function writeStore() {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(store))
  } catch {
    // Storage full or unavailable: start over rather than fail the search.
    store = {}
  }
}

function cached(key, load) {
  const hit = readStore()[key]
  if (hit && Date.now() - hit.t < CACHE_TTL) return Promise.resolve(hit.v)
  if (pending.has(key)) return pending.get(key)
  const promise = load()
    .then((value) => {
      readStore()[key] = { t: Date.now(), v: value }
      writeStore()
      return value
    })
    .finally(() => pending.delete(key))
  pending.set(key, promise)
  return promise
}

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

async function get(path, retries = 1) {
  const response = await fetch(`${API}${path}`)
  if (response.status === 429 && retries > 0) {
    await wait(2000)
    return get(path, retries - 1)
  }
  if (!response.ok) throw new Error(`TheMealDB responded ${response.status}`)
  return response.json()
}

// TheMealDB filters by exact ingredient name, so try singular and plural ("mushroom(s)").
function searchTerms(ingredient) {
  const base = ingredient.trim().toLowerCase()
  const plural = /(o|s|sh|ch|x)$/.test(base) ? `${base}es` : `${base}s`
  return [base, plural].map((t) => t.replace(/\s+/g, '_'))
}

async function mealIdsWith(ingredient) {
  const lists = await Promise.all(
    searchTerms(ingredient).map((term) =>
      cached(`filter:${term}`, () =>
        get(`/filter.php?i=${encodeURIComponent(term)}`).then((d) =>
          (d.meals ?? []).map((m) => m.idMeal),
        ),
      ),
    ),
  )
  return new Set(lists.flat())
}

const lookupMeal = (id) =>
  cached(`meal:${id}`, () =>
    get(`/lookup.php?i=${id}`).then((d) => (d.meals?.[0] ? slimMeal(d.meals[0]) : null)),
  )

async function mapLimited(items, limit, fn) {
  const results = Array.from({ length: items.length })
  let next = 0
  const worker = async () => {
    while (next < items.length) {
      const i = next++
      results[i] = await fn(items[i])
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker))
  return results
}

/**
 * Recipe ideas from the web that use the user's ingredients, fewest missing first.
 * Only recipes where the user already has at least `minMatch` of the ingredients are kept.
 * @param {string[]} userIngredients canonical (English) ingredient names
 */
export async function findOnlineRecipes(
  userIngredients,
  { maxMissing = 3, minMatch = 0.5, maxLookups = 24, limit = 12 } = {},
) {
  const mine = userIngredients.filter((ing) => !PANTRY_STAPLES.includes(normalize(ing)))
  if (!mine.length) return []

  // Meals that use more of the user's ingredients get looked up first. Rare ingredients
  // weigh more, so "chicken" (few meals) outranks "butter" (hundreds of meals).
  const hits = new Map()
  for (const ids of await Promise.all(mine.map(mealIdsWith))) {
    const weight = 1 / Math.log2(ids.size + 2)
    for (const id of ids) hits.set(id, (hits.get(id) ?? 0) + weight)
  }
  const candidates = [...hits]
    .sort((a, b) => b[1] - a[1])
    .slice(0, maxLookups)
    .map(([id]) => id)

  // One failed lookup shouldn't sink the whole search; only fail if all of them did.
  let failures = 0
  const meals = await mapLimited(candidates, 3, (id) =>
    lookupMeal(id).catch(() => {
      failures++
      return null
    }),
  )
  if (candidates.length && failures === candidates.length) {
    throw new Error('Could not reach TheMealDB')
  }

  return meals
    .filter(Boolean)
    .map((meal) => scoreMeal(meal, mine))
    .filter((r) => r.matched.length > 0 && r.missing.length <= maxMissing && r.match >= minMatch)
    .sort((a, b) => a.missing.length - b.missing.length || b.match - a.match)
    .slice(0, limit)
}
