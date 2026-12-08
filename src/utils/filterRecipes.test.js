import { test } from 'node:test'
import assert from 'node:assert/strict'
import { filterRecipes, SUGGEST_MAX_MISSING } from './filterRecipes.js'
import recipes from '../data/localRecipes.json' with { type: 'json' }

test('pantry staples are not counted as missing', () => {
  const result = filterRecipes(recipes, ['potato', 'egg', 'onion'])
  const tortilla = result.find((r) => r.name === 'Potato Tortilla')
  assert.ok(tortilla)
  assert.deepEqual(tortilla.missing, [])
})

test('plurals and casing are normalized', () => {
  const result = filterRecipes(recipes, ['Potatoes', 'EGGS', 'onions'])
  assert.equal(result[0].name, 'Potato Tortilla')
})

test('recipes with no matched ingredient are excluded', () => {
  assert.deepEqual(filterRecipes(recipes, []), [])
})

test('recipes missing more than maxMissing are excluded', () => {
  const result = filterRecipes(recipes, ['chicken'])
  assert.ok(result.every((r) => r.missing.length <= 1))
})

test('only recipes you can fully make are suggested', () => {
  const result = filterRecipes(recipes, ['chicken', 'butter', 'milk', 'mushrooms'])
  const names = result.map((r) => r.name)
  assert.ok(names.includes('Creamy Chicken & Mushrooms'))
  assert.ok(!names.includes('Mashed Potatoes'))
  assert.ok(!names.includes('Scrambled Eggs'))
  assert.ok(result.every((r) => r.missing.length === 0))
})

test('a single common ingredient suggests recipes when a few extras are allowed', () => {
  const result = filterRecipes(recipes, ['chicken', 'tomato'], { maxMissing: SUGGEST_MAX_MISSING })
  assert.ok(result.length > 0)
  assert.ok(result.every((r) => r.missing.length <= SUGGEST_MAX_MISSING))
})
