<script setup>
import { ref, computed, watch } from 'vue'
import { SUGGEST_MAX_MISSING, filterRecipes, allIngredients } from '@/utils/filterRecipes'
import localRecipes from '@/data/localRecipes.json'
import { youtubeUrl, googleUrl } from '@/utils/recipeLinks'
import { findOnlineRecipes } from '@/utils/mealdb'
import { t, locale, ingredientName, recipeName, toCanonical } from '@/i18n'
import {
  userIngredients,
  addIngredient,
  removeIngredient,
  clearIngredients,
  setIngredients,
} from '@/stores/ingredients'

const search = ref('')
const suggestions = allIngredients(localRecipes)

const results = computed(() =>
  filterRecipes(localRecipes, userIngredients.value, { maxMissing: SUGGEST_MAX_MISSING }),
)
const available = computed(() => suggestions.filter((s) => !userIngredients.value.includes(s)))
const quickPicks = computed(() => available.value.slice(0, 8))
// Dropdown shows names in the current language; the store maps them back to canonical keys.
const dropdownItems = computed(() => available.value.map(ingredientName))

// Online ideas are fetched on demand (the free API is rate limited) and cleared when
// the ingredients change, so they never describe a different fridge.
const online = ref({ status: 'idle', recipes: [] })
let searchId = 0

async function searchOnline() {
  const id = ++searchId
  online.value = { status: 'loading', recipes: [] }
  try {
    const recipes = await findOnlineRecipes(userIngredients.value.map(toCanonical))
    if (id === searchId) online.value = { status: 'done', recipes }
  } catch {
    if (id === searchId) online.value = { status: 'error', recipes: [] }
  }
}

watch(
  userIngredients,
  () => {
    searchId++
    online.value = { status: 'idle', recipes: [] }
  },
  { deep: true },
)

const onlineYoutube = (recipe) =>
  recipe.youtube ??
  `https://www.youtube.com/results?search_query=${encodeURIComponent(`${recipe.name} recipe`)}`

function submit() {
  addIngredient(search.value)
  search.value = ''
}
</script>

<template>
  <v-container class="py-6 py-md-10" style="max-width: 960px">
    <!-- Hero -->
    <section class="text-center mb-8">
      <h1 class="text-h3 text-md-h2 font-weight-black mb-3">
        {{ t('home.title.before') }}<span class="text-primary">{{ t('home.title.highlight') }}</span
        >{{ t('home.title.after') }}
      </h1>
      <p class="text-medium-emphasis text-body-1 text-md-h6 font-weight-regular">
        {{ t('home.subtitle') }}
      </p>
    </section>

    <!-- Ingredient input -->
    <v-card class="pa-4 pa-md-6 mb-8" elevation="0" border>
      <form class="d-flex ga-2 align-center" @submit.prevent="submit">
        <v-combobox
          :model-value="userIngredients"
          v-model:search="search"
          :items="dropdownItems"
          multiple
          clear-on-select
          :label="t('home.addLabel')"
          :placeholder="t('home.addPlaceholder')"
          prepend-inner-icon="mdi-fridge-outline"
          variant="solo-filled"
          flat
          rounded="pill"
          hide-details
          hide-no-data
          @update:model-value="setIngredients"
        >
          <template #selection />
        </v-combobox>
        <v-btn type="submit" color="primary" size="large" height="56" icon="mdi-plus" />
      </form>

      <div v-if="userIngredients.length" class="mt-4">
        <div class="d-flex align-center justify-space-between mb-2">
          <span class="text-overline text-medium-emphasis">{{ t('home.yourIngredients') }}</span>
          <v-btn variant="text" size="small" color="error" @click="clearIngredients">
            {{ t('home.clearAll') }}
          </v-btn>
        </div>
        <v-chip
          v-for="ing in userIngredients"
          :key="ing"
          color="primary"
          variant="tonal"
          closable
          class="mr-2 mb-2"
          @click:close="removeIngredient(ing)"
        >
          {{ ingredientName(ing) }}
        </v-chip>
      </div>

      <div v-if="quickPicks.length" class="mt-4">
        <div class="text-overline text-medium-emphasis mb-2">{{ t('home.quickAdd') }}</div>
        <v-chip
          v-for="ing in quickPicks"
          :key="ing"
          variant="outlined"
          prepend-icon="mdi-plus"
          size="small"
          class="mr-2 mb-2"
          @click="addIngredient(ing)"
        >
          {{ ingredientName(ing) }}
        </v-chip>
      </div>
    </v-card>

    <!-- Results -->
    <div class="d-flex align-center justify-space-between flex-wrap ga-3 mb-4">
      <h2 class="text-h5 font-weight-bold">
        {{ t('home.recipes') }}
        <v-chip v-if="results.length" size="small" color="secondary" class="ml-1">
          {{ results.length }}
        </v-chip>
      </h2>
      <v-btn
        color="secondary"
        size="large"
        prepend-icon="mdi-ferris-wheel"
        :disabled="results.length < 2"
        :to="{ name: 'roulette' }"
      >
        {{ t('home.spin') }}
      </v-btn>
    </div>

    <v-card v-if="!results.length" class="text-center pa-10" elevation="0" border>
      <div class="empty-emoji mb-2">🥕</div>
      <div class="text-h6 font-weight-bold">
        {{ userIngredients.length ? t('home.noMatches') : t('home.emptyFridge') }}
      </div>
      <div class="text-medium-emphasis">
        {{ userIngredients.length ? t('home.tryMore') : t('home.addSome') }}
      </div>
    </v-card>

    <TransitionGroup v-else name="list" tag="div" class="recipe-grid">
      <v-card v-for="recipe in results" :key="recipe.id" class="recipe-card" elevation="0" border>
        <v-card-item>
          <template #prepend>
            <div class="recipe-emoji">{{ recipe.emoji ?? '🍽️' }}</div>
          </template>
          <v-card-title class="font-weight-bold">{{ recipeName(recipe) }}</v-card-title>
          <v-card-subtitle v-if="recipe.time">
            <v-icon icon="mdi-clock-outline" size="small" /> {{ recipe.time }} min
          </v-card-subtitle>
        </v-card-item>

        <v-card-text>
          <v-progress-linear
            :model-value="recipe.match * 100"
            :color="recipe.missing.length ? 'warning' : 'success'"
            rounded
            height="8"
            class="mb-3"
          />
          <div v-if="!recipe.missing.length" class="text-success font-weight-bold">
            <v-icon icon="mdi-check-circle" size="small" /> {{ t('home.haveAll') }}
          </div>
          <div v-else class="text-warning font-weight-bold">
            <v-icon icon="mdi-cart-outline" size="small" /> {{ t('home.missing') }}
            {{ recipe.missing.map(ingredientName).join(', ') }}
          </div>
        </v-card-text>

        <v-card-actions class="px-4 pb-4 pt-0">
          <v-btn
            :href="youtubeUrl(recipe)"
            target="_blank"
            rel="noopener"
            size="small"
            variant="tonal"
            color="red"
            prepend-icon="mdi-youtube"
          >
            {{ t('home.watch') }}
          </v-btn>
          <v-btn
            :href="googleUrl(recipe)"
            target="_blank"
            rel="noopener"
            size="small"
            variant="text"
            prepend-icon="mdi-magnify"
          >
            {{ t('home.search') }}
          </v-btn>
        </v-card-actions>
      </v-card>
    </TransitionGroup>

    <!-- Online ideas -->
    <section v-if="userIngredients.length" class="mt-12">
      <div class="d-flex align-center justify-space-between flex-wrap ga-3 mb-1">
        <h2 class="text-h5 font-weight-bold">
          {{ t('online.title') }}
          <v-chip
            v-if="online.status === 'done' && online.recipes.length"
            size="small"
            color="secondary"
            class="ml-1"
          >
            {{ online.recipes.length }}
          </v-chip>
        </h2>
        <v-btn
          v-if="online.status !== 'done'"
          color="primary"
          variant="tonal"
          prepend-icon="mdi-web"
          :loading="online.status === 'loading'"
          @click="searchOnline"
        >
          {{ online.status === 'error' ? t('online.retry') : t('online.search') }}
        </v-btn>
      </div>
      <p class="text-medium-emphasis mb-4">
        {{ t('online.subtitle') }}
        <template v-if="locale === 'es'"> {{ t('online.languageNote') }}</template>
      </p>

      <v-alert v-if="online.status === 'error'" type="warning" variant="tonal" class="mb-4">
        {{ t('online.error') }}
      </v-alert>

      <v-card
        v-else-if="online.status === 'done' && !online.recipes.length"
        class="text-center pa-8"
        elevation="0"
        border
      >
        <div class="text-medium-emphasis">{{ t('online.empty') }}</div>
      </v-card>

      <div v-else-if="online.recipes.length" class="recipe-grid">
        <v-card
          v-for="recipe in online.recipes"
          :key="recipe.id"
          class="recipe-card"
          elevation="0"
          border
        >
          <v-img :src="`${recipe.image}/medium`" :alt="recipe.name" height="160" cover />
          <v-card-item>
            <v-card-title class="font-weight-bold">{{ recipe.name }}</v-card-title>
            <v-card-subtitle>
              {{ [recipe.area, recipe.category].filter(Boolean).join(' · ') }}
            </v-card-subtitle>
          </v-card-item>

          <v-card-text>
            <v-progress-linear
              :model-value="recipe.match * 100"
              :color="recipe.missing.length ? 'warning' : 'success'"
              rounded
              height="8"
              class="mb-3"
            />
            <div v-if="!recipe.missing.length" class="text-success font-weight-bold">
              <v-icon icon="mdi-check-circle" size="small" /> {{ t('home.haveAll') }}
            </div>
            <div v-else class="text-warning font-weight-bold">
              <v-icon icon="mdi-cart-outline" size="small" /> {{ t('online.alsoNeed') }}
              {{ recipe.missing.join(', ') }}
            </div>
          </v-card-text>

          <v-card-actions class="px-4 pb-4 pt-0">
            <v-btn
              :href="onlineYoutube(recipe)"
              target="_blank"
              rel="noopener"
              size="small"
              variant="tonal"
              color="red"
              prepend-icon="mdi-youtube"
            >
              {{ t('home.watch') }}
            </v-btn>
            <v-btn
              :href="recipe.source"
              target="_blank"
              rel="noopener"
              size="small"
              variant="text"
              prepend-icon="mdi-open-in-new"
            >
              {{ t('online.fullRecipe') }}
            </v-btn>
          </v-card-actions>
        </v-card>
      </div>
    </section>
  </v-container>
</template>

<style scoped>
.recipe-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 16px;
}

.recipe-emoji {
  font-size: 2rem;
  width: 52px;
  height: 52px;
  display: grid;
  place-items: center;
  border-radius: 16px;
  background: rgba(var(--v-theme-primary), 0.1);
}

.recipe-card {
  display: flex;
  flex-direction: column;
  transition:
    transform 0.2s ease,
    box-shadow 0.2s ease;
}

.recipe-card:hover {
  transform: translateY(-3px);
  box-shadow: 0 10px 24px rgba(0, 0, 0, 0.08) !important;
}

.recipe-card .v-card-actions {
  margin-top: auto;
}

.empty-emoji {
  font-size: 3rem;
}

.list-enter-active,
.list-leave-active {
  transition: all 0.25s ease;
}

.list-enter-from,
.list-leave-to {
  opacity: 0;
  transform: scale(0.96);
}

@media (prefers-reduced-motion: reduce) {
  .recipe-card,
  .list-enter-active,
  .list-leave-active {
    transition: none;
  }

  .recipe-card:hover {
    transform: none;
  }
}
</style>
