import { test } from 'node:test'
import assert from 'node:assert/strict'
import { filterRecipes } from './filterRecipes.js'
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
