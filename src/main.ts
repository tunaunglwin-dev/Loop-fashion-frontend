import { createApp } from 'vue'
import '@fontsource-variable/lexend'
import '@fontsource-variable/source-serif-4'
import { router } from './app/router'
import App from './app/App.vue'
import './styles/theme.css'
import './styles/catalog.css'
import './styles/navigation.css'

createApp(App).use(router).mount('#app')
