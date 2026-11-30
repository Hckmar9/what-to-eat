import { test } from 'node:test'
import assert from 'node:assert/strict'
import { ingredientMatches, isOnlineStaple, scoreMeal, slimMeal } from './mealdb.js'

test('API ingredient names match the user ingredient they mean', () => {
  assert.ok(ingredientMatches('Chicken Breasts', 'chicken'))
  assert.ok(ingredientMatches('Button Mushrooms', 'mushroom'))
  assert.ok(ingredientMatches('Unsalted Butter', 'butter'))
  assert.ok(ingredientMatches('Spaghetti', 'pasta'))
  assert.ok(ingredientMatches('Parmesan', 'cheese'))
  assert.ok(ingredientMatches('Chicken Stock', 'broth'))
  assert.ok(ingredientMatches('Egg Yolks', 'egg'))
  assert.ok(ingredientMatches('Minced Beef', 'ground beef'))
})

test('different products are not counted as the user ingredient', () => {
  assert.ok(!ingredientMatches('Chicken Stock', 'chicken'))
  assert.ok(!ingredientMatches('Garlic Powder', 'garlic'))
  assert.ok(!ingredientMatches('Peanut Butter', 'butter'))
  assert.ok(!ingredientMatches('Coconut Milk', 'milk'))
  assert.ok(!ingredientMatches('Condensed Milk', 'milk'))
  assert.ok(!ingredientMatches('Egg Noodles', 'egg'))
  assert.ok(!ingredientMatches('Eggplant', 'egg'))
})

test('seasonings are staples, other peppers are not', () => {
  assert.ok(isOnlineStaple('Black Pepper'))
  assert.ok(isOnlineStaple('Vegetable Oil'))
  assert.ok(!isOnlineStaple('Red Pepper'))
})

test('scoreMeal lists what you have and what you would still need', () => {
  const meal = slimMeal({
    idMeal: '1',
    strMeal: 'Creamy Chicken',
    strIngredient1: 'Chicken Thighs',
    strIngredient2: 'Mushrooms',
    strIngredient3: 'Double Cream',
    strIngredient4: 'Salt',
    strIngredient5: '',
  })
  const result = scoreMeal(meal, ['chicken', 'mushroom', 'butter'])
  assert.deepEqual(result.matched, ['chicken thighs', 'mushrooms'])
  assert.deepEqual(result.missing, ['double cream'])
  assert.equal(result.id, 'mealdb-1')
})
