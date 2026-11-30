// Basic items almost every kitchen has; they never count as "missing".
export const PANTRY_STAPLES = ['salt', 'pepper', 'oil', 'olive oil', 'water', 'sugar']

// "Potatoes" → "potato", "eggs" → "egg"
export function normalize(ingredient) {
  const value = ingredient.toLowerCase().trim()
  if (value.endsWith('oes')) return value.slice(0, -2)
  if (value.endsWith('s') && !value.endsWith('ss') && value.length > 3) return value.slice(0, -1)
  return value
}

export function filterRecipes(recipes, userIngredients, { maxMissing = 0 } = {}) {
  const have = new Set([...userIngredients, ...PANTRY_STAPLES].map(normalize))

  return recipes
    .map((recipe) => {
      const missing = recipe.ingredients.filter((ing) => !have.has(normalize(ing)))
      const required = recipe.ingredients.filter((ing) => !PANTRY_STAPLES.includes(normalize(ing)))
      const matched = required.filter((ing) => have.has(normalize(ing)))
      const match = required.length ? matched.length / required.length : 1
      return { ...recipe, missing, matched, match }
    })
    .filter((recipe) => recipe.matched.length > 0 && recipe.missing.length <= maxMissing)
    .sort((a, b) => a.missing.length - b.missing.length || b.match - a.match)
}

export function allIngredients(recipes) {
  return [...new Set(recipes.flatMap((r) => r.ingredients))]
    .filter((ing) => !PANTRY_STAPLES.includes(ing))
    .sort()
}
