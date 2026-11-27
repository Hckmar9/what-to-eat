<script setup>
import { locale, t } from '@/i18n'
</script>

<template>
  <v-app>
    <v-app-bar flat color="transparent" class="px-2">
      <RouterLink :to="{ name: 'home' }" class="brand">
        <span class="brand-icon">🍽️</span>
        <span class="text-h6 font-weight-black">{{ t('app.name') }}</span>
      </RouterLink>
      <v-spacer />
      <v-btn-toggle
        v-model="locale"
        mandatory
        density="comfortable"
        rounded="pill"
        variant="outlined"
        color="primary"
        class="mr-2"
        aria-label="Language"
      >
        <v-btn value="en" size="small">EN</v-btn>
        <v-btn value="es" size="small">ES</v-btn>
      </v-btn-toggle>
    </v-app-bar>

    <v-main>
      <RouterView v-slot="{ Component }">
        <Transition name="fade" mode="out-in">
          <component :is="Component" />
        </Transition>
      </RouterView>
    </v-main>
  </v-app>
</template>

<style>
html,
body {
  font-family: 'Nunito', system-ui, sans-serif;
}

.v-application {
  font-family: 'Nunito', system-ui, sans-serif !important;
  background:
    radial-gradient(circle at 10% 0%, #ffe3cf 0, transparent 40%),
    radial-gradient(circle at 100% 30%, #e3f1e6 0, transparent 35%), rgb(var(--v-theme-background)) !important;
}

.brand {
  display: flex;
  align-items: center;
  gap: 8px;
  color: inherit;
  text-decoration: none;
}

.brand-icon {
  font-size: 1.6rem;
}

.fade-enter-active,
.fade-leave-active {
  transition:
    opacity 0.2s ease,
    transform 0.2s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
  transform: translateY(8px);
}
</style>
