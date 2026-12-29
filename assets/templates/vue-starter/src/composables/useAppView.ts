// 顶层视图切换：工作台（对话） / 管理中心
// 单文件应用无 vue-router，用全局 ref 在 App.vue 层切换根视图。
import { ref, computed } from 'vue'

export type AppView = 'workbench' | 'admin'

const view = ref<AppView>('workbench')

export function useAppView() {
  return {
    view: computed(() => view.value),
    openAdmin: () => {
      view.value = 'admin'
    },
    openWorkbench: () => {
      view.value = 'workbench'
    },
  }
}
