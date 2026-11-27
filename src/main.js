import { createApp } from 'vue'
import App from './App.vue'
import router from './router'

import 'vuetify/styles'
import '@mdi/font/css/materialdesignicons.css'
import { createVuetify } from 'vuetify'
import * as components from 'vuetify/components'
import * as directives from 'vuetify/directives'

const vuetify = createVuetify({
  components,
  directives,
  theme: {
    defaultTheme: 'warm',
    themes: {
      warm: {
        dark: false,
        colors: {
          background: '#FFF8F1',
          surface: '#FFFFFF',
          primary: '#E85D2A',
          secondary: '#2F6F4E',
          accent: '#F4B740',
          success: '#3A9D5D',
          warning: '#E9A23B',
          error: '#D64545',
        },
      },
    },
  },
  defaults: {
    VBtn: { rounded: 'pill', class: 'text-none font-weight-bold' },
    VCard: { rounded: 'xl' },
    VChip: { rounded: 'pill' },
  },
})

const app = createApp(App)
app.use(router)
app.use(vuetify)
app.mount('#app')
