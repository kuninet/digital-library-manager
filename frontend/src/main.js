import { createApp } from 'vue'
import { createPinia } from 'pinia'
import router from './router'
import App from './App.vue'
import './style.css'

const app = createApp(App)
const pinia = createPinia()

app.use(pinia)
app.use(router)

app.mount('#app')

// UIストアの初期化
import { useUIStore } from './stores/ui.js'
const uiStore = useUIStore(pinia)
uiStore.initialize()