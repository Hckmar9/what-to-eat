<script setup>
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue'
import { Wheel } from 'spin-wheel'
import { SUGGEST_MAX_MISSING, filterRecipes } from '@/utils/filterRecipes'
import localRecipes from '@/data/localRecipes.json'
import { userIngredients } from '@/stores/ingredients'
import { youtubeUrl, googleUrl } from '@/utils/recipeLinks'
import { t, locale, ingredientName, recipeName } from '@/i18n'

const COLORS = ['#E85D2A', '#F4B740', '#2F6F4E', '#F08A5D', '#6BA368', '#C8553D']
const SPIN_DURATION = 4500

const wheelContainer = ref(null)
const spinning = ref(false)
const winner = ref(null)
const showWinner = ref(false)
let wheel = null

const recipes = computed(() =>
  filterRecipes(localRecipes, userIngredients.value, { maxMissing: SUGGEST_MAX_MISSING }),
)

// Ease-out quart: fast start, long satisfying slow-down.
const easeOut = (t) => 1 - Math.pow(1 - t, 4)

const wheelItems = () =>
  recipes.value.map((r) => ({ label: `${r.emoji ?? ''} ${recipeName(r)}`.trim() }))

function createWheel() {
  if (!wheelContainer.value || !recipes.value.length) return
  wheel = new Wheel(wheelContainer.value, {
    items: wheelItems(),
    itemBackgroundColors: COLORS,
    itemLabelColors: ['#FFFFFF'],
    itemLabelFont: 'Nunito, system-ui, sans-serif',
    itemLabelFontSizeMax: 44,
    itemLabelRadius: 0.9,
    itemLabelRadiusMax: 0.2,
    radius: 0.92,
    lineWidth: 2,
    lineColor: '#FFFFFF',
    borderWidth: 6,
    borderColor: '#FFFFFF',
    isInteractive: true,
    onSpin: () => {
      spinning.value = true
    },
    onRest: (event) => {
      spinning.value = false
      winner.value = recipes.value[event.currentIndex] ?? null
      showWinner.value = !!winner.value
    },
  })
}

function spin() {
  if (!wheel || spinning.value) return
  const index = Math.floor(Math.random() * recipes.value.length)
  const revolutions = 4 + Math.floor(Math.random() * 3)
  wheel.spinToItem(index, SPIN_DURATION, false, revolutions, 1, easeOut)
}

function spinAgain() {
  showWinner.value = false
  spin()
}

onMounted(async () => {
  // Wait for the web font so the canvas labels don't render with a fallback font.
  await document.fonts?.ready
  createWheel()
})
onBeforeUnmount(() => wheel?.remove())

// Re-label the wheel when the language changes.
watch(locale, () => {
  if (wheel && !spinning.value) wheel.items = wheelItems()
})
</script>

<template>
  <v-container class="py-6 py-md-10 text-center" style="max-width: 720px">
    <h1 class="text-h3 font-weight-black mb-2">{{ t('roulette.title') }}</h1>
    <p class="text-medium-emphasis mb-8">
      {{ t('roulette.subtitle') }}
    </p>

    <template v-if="recipes.length">
      <div class="wheel-wrapper mx-auto">
        <div class="pointer" />
        <div ref="wheelContainer" class="wheel" />
        <button class="hub" :disabled="spinning" :aria-label="t('roulette.spinAria')" @click="spin">
          <v-icon icon="mdi-silverware-fork-knife" size="28" />
        </button>
      </div>

      <div class="d-flex justify-center ga-3 mt-8 flex-wrap">
        <v-btn
          color="primary"
          size="x-large"
          prepend-icon="mdi-refresh"
          :loading="spinning"
          @click="spin"
        >
          {{ t('roulette.spin') }}
        </v-btn>
        <v-btn variant="tonal" size="x-large" prepend-icon="mdi-arrow-left" :to="{ name: 'home' }">
          {{ t('roulette.back') }}
        </v-btn>
      </div>
    </template>

    <v-card v-else class="pa-10" elevation="0" border>
      <div class="text-h2 mb-2">🤷</div>
      <div class="text-h6 font-weight-bold mb-1">{{ t('roulette.emptyTitle') }}</div>
      <div class="text-medium-emphasis mb-6">
        {{ t('roulette.emptyText') }}
      </div>
      <v-btn color="primary" prepend-icon="mdi-fridge-outline" :to="{ name: 'home' }">
        {{ t('roulette.addIngredients') }}
      </v-btn>
    </v-card>

    <!-- Winner dialog -->
    <v-dialog v-model="showWinner" max-width="420">
      <v-card v-if="winner" class="pa-6 text-center">
        <div class="winner-emoji mb-2">{{ winner.emoji ?? '🍽️' }}</div>
        <div class="text-overline text-medium-emphasis">{{ t('roulette.tonight') }}</div>
        <div class="winner-name mb-3">{{ recipeName(winner) }}</div>
        <div v-if="winner.time" class="text-medium-emphasis mb-3">
          <v-icon icon="mdi-clock-outline" size="small" /> {{ winner.time }} min
        </div>

        <v-alert
          v-if="winner.missing.length"
          type="warning"
          variant="tonal"
          density="compact"
          class="text-left mb-4"
          :text="t('roulette.youNeed', { items: winner.missing.map(ingredientName).join(', ') })"
        />
        <v-alert
          v-else
          type="success"
          variant="tonal"
          density="compact"
          class="text-left mb-4"
          :text="t('roulette.haveAll')"
        />

        <div class="d-flex justify-center ga-2 flex-wrap">
          <v-btn variant="tonal" prepend-icon="mdi-refresh" @click="spinAgain">{{
            t('roulette.spinAgain')
          }}</v-btn>
          <v-btn
            color="red"
            prepend-icon="mdi-youtube"
            :href="youtubeUrl(winner)"
            target="_blank"
            rel="noopener"
          >
            {{ t('roulette.watch') }}
          </v-btn>
        </div>
        <a :href="googleUrl(winner)" target="_blank" rel="noopener" class="search-link mt-3">
          {{ t('roulette.google') }}
        </a>
      </v-card>
    </v-dialog>
  </v-container>
</template>

<style scoped>
.wheel-wrapper {
  position: relative;
  width: min(100%, 480px);
  aspect-ratio: 1;
  border-radius: 50%;
  filter: drop-shadow(0 18px 30px rgba(232, 93, 42, 0.25));
}

.wheel {
  width: 100%;
  height: 100%;
}

.pointer {
  position: absolute;
  top: -6px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 2;
  width: 0;
  height: 0;
  border-left: 18px solid transparent;
  border-right: 18px solid transparent;
  border-top: 34px solid #2b2b2b;
  filter: drop-shadow(0 3px 3px rgba(0, 0, 0, 0.3));
}

.hub {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  z-index: 2;
  width: 72px;
  height: 72px;
  border-radius: 50%;
  background: #fff;
  color: rgb(var(--v-theme-primary));
  border: 4px solid rgb(var(--v-theme-primary));
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.2);
  cursor: pointer;
  transition: transform 0.15s ease;
}

.hub:hover:not(:disabled) {
  transform: translate(-50%, -50%) scale(1.08);
}

.hub:disabled {
  cursor: progress;
}

.winner-name {
  font-size: 2rem;
  font-weight: 900;
  line-height: 1.2;
}

.search-link {
  display: inline-block;
  color: rgba(var(--v-theme-on-surface), 0.6);
  font-size: 0.875rem;
}

.search-link:hover {
  color: rgb(var(--v-theme-primary));
}

.winner-emoji {
  font-size: 4rem;
  line-height: 1;
}

@media (prefers-reduced-motion: reduce) {
  .hub {
    transition: none;
  }
}
</style>
