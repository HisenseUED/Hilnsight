import { createApp } from 'vue'
import ElementPlus from 'element-plus'
import 'element-plus/dist/index.css'
// Pangea 主题映射必须在 element-plus 样式之后加载
import '@/styles/tokens.scss'
import '@/styles/element-pangea-theme.scss'
import { registerPangeaTheme } from '@/theme/echarts-pangea'
import App from './App.vue'

registerPangeaTheme()

createApp(App).use(ElementPlus).mount('#app')
