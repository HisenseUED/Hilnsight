// 「全量数据展示」面板的打开通道：
// WorkbenchView 提供（provide），对话里任意层级的数据结果块（DataResultBlock）注入（inject）后调用 open。
// 用 provide/inject 而不是逐层 emit：数据块嵌在 ConversationFlow → AssistantMessage 内，逐层透传过于繁琐。
import type { InjectionKey, Ref } from 'vue'
import type { DataResult } from '@/types/conversation'

export interface FullDataTarget {
  /** 要展示全量数据的结果 */
  data: DataResult
  /** 打开面板的数据块实例标识（用于高亮触发按钮；同一份数据在多个回答里出现时互不影响）*/
  ownerId: symbol
}

export interface FullDataContext {
  /** 当前面板展示的目标；null = 面板关闭 */
  target: Ref<FullDataTarget | null>
  /** 打开（或切换到）某个结果的全量数据；再次点击同一个则关闭 */
  toggle: (data: DataResult, ownerId: symbol) => void
}

export const FULL_DATA_KEY: InjectionKey<FullDataContext> = Symbol('full-data')
