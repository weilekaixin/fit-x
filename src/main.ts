import { createSSRApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'

// uni-app x Vue3 入口：必须导出 createApp 返回 { app }
export function createApp() {
  const app = createSSRApp(App)
  app.use(createPinia())
  return { app }
}
