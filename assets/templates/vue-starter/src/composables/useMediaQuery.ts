import { onBeforeUnmount, ref, type Ref } from 'vue'

/**
 * 响应式媒体查询。返回一个 ref<boolean>，窗口尺寸变化时自动更新。
 * 事实源：沉浸式工作台壳层的 use-media-query（断点驱动停靠/抽屉切换）。
 */
export function useMediaQuery(query: string): Ref<boolean> {
  const matches = ref(typeof window === 'undefined' ? false : window.matchMedia(query).matches)

  if (typeof window !== 'undefined') {
    const mql = window.matchMedia(query)
    const update = () => {
      matches.value = mql.matches
    }
    update()
    mql.addEventListener('change', update)
    onBeforeUnmount(() => mql.removeEventListener('change', update))
  }

  return matches
}
