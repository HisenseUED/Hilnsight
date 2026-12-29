// Hilnsight 中英双语文案字典 + 响应式 locale。
// 数据与呈现分离：所有可见文案集中在这里，组件通过 useI18n().t(key) 取值，
// 语言切换只改 locale，不改组件结构。新增可见文案一律先加到这里，不在模板里写死。
// 事实源：原型 React 产物 src/i18n/dictionary.ts（zh / en）。

import { computed, ref } from 'vue'

export type Locale = 'zh' | 'en'

export type HistoryGroupKey = 'today' | 'earlier'

/** 历史对话状态（无 status 表示普通已读）：
 *  - replying：智能体正在回复，内容区保持运行中状态（转圈）
 *  - done：已完成但未读消息（绿点），用户点击后即已读、绿点消失
 *  - waiting：等待回复，即有用户待确认的问题，右侧需展示模糊问题卡片 */
export type HistoryStatus = 'replying' | 'done' | 'waiting'

export interface HistoryItem {
  id: string
  group: HistoryGroupKey
  titleKey: string
  status?: HistoryStatus
  /** 该历史条目对应的剧本场景 id（每条历史都是独立对话；点击即以此场景新开一轮对话）。
   *  不填则用标题文案建回显对话。 */
  sceneId?: string
}

/** 侧栏历史对话分组（时间维度）：今天 / 更早
 *  每条历史都是一个「独立对话」：点击直接以其 sceneId 对应的剧本新开一轮对话，
 *  不与其它历史条目共享、也不追加到当前对话。 */
export const historyItems: readonly HistoryItem[] = [
  { id: 'h-roi', group: 'today', titleKey: 'history.roiDrop', sceneId: 'roi-drop' },
  { id: 'h-keyword', group: 'today', titleKey: 'history.keywordNoConvert', status: 'replying', sceneId: 'keyword-no-convert' },
  { id: 'h-chart', group: 'today', titleKey: 'history.chartDemo', sceneId: 'chart-demo' },
  { id: 'h-diagnose', group: 'today', titleKey: 'history.perfVague', status: 'waiting', sceneId: 'diagnose' },
  { id: 'h-budget', group: 'today', titleKey: 'history.budgetOptimize', sceneId: 'optimize' },
  { id: 'h-creative', group: 'today', titleKey: 'history.creativeScript', sceneId: 'creative' },
  // 演示对话：集中展示模糊问题追问的各种菜单形态（单选卡 / 表单卡 × 待处理/已提交/已跳过/自定义输入）
  { id: 'h-clarify-demo', group: 'today', titleKey: 'history.clarifyShowcase', sceneId: 'clarify-showcase' },
  // 演示对话：点推荐问题模拟 7.2.9 的 8 种前端报错兜底场景
  { id: 'h-error-demo', group: 'today', titleKey: 'history.errorShowcase', sceneId: 'error-showcase' },
  // 「更早」原三条（空调预算 / 投放摘要 / 优先处理）合并为一条
  { id: 'h-daily-summary', group: 'earlier', titleKey: 'history.dailySummary', status: 'done', sceneId: 'daily-summary' },
]

/** 历史分组渲染顺序 */
export const historyGroupOrder: HistoryGroupKey[] = ['today', 'earlier']

type Dict = Record<string, string>

const zh: Dict = {
  'product.name': 'Hilnsight',
  'nav.newChat': '新对话',
  'nav.smartQuery': '智能问数',

  'history.group.today': '今天',
  'history.group.earlier': '更早',
  'history.label': '历史对话',
  'history.search.title': '搜索历史对话',
  'history.search.placeholder': '输入关键词搜索历史对话',
  'history.search.empty': '没有找到相关的历史对话',
  'history.status.waiting': '等待回复',
  'history.roiDrop': '为什么ROI下降了？',
  'history.keywordNoConvert': '哪些关键词花费高但没转化',
  'history.chartDemo': '看各广告系列的数据图表',
  'history.perfVague': '诊断一下最近的投放表现',
  'history.budgetOptimize': '帮我优化预算，把 CPA 降下来',
  'history.creativeScript': '为 TikTok 系列生成短视频脚本',
  'history.clarifyShowcase': '模糊问题追问演示（单选卡/表单卡全形态）',
  'history.errorShowcase': '报错兜底演示（8 种失败场景）',
  'history.costVague': '这个月广告花费有点高',
  'history.acBudgetOveruse': '空调预算是否超耗',
  'history.dailySummary': '生成今天的投放摘要，要求对比昨天',
  'history.priorityPlans': '哪些计划需要优先处理？',

  'user.name': '哈利',
  'user.region': '美国站 / 德国站 / 英国站 / 法国站 / 西班牙站',
  'lang.toggle': 'EN',
  'lang.switchTo': 'Switch to English',

  'user.menu.adminCenter': '管理中心',
  'user.menu.logout': '退出登录',

  'history.more': '更多',
  'history.menu.pin': '置顶',
  'history.menu.unpin': '取消置顶',
  'history.menu.rename': '重命名',
  'history.menu.delete': '删除对话',
  'history.group.pinned': '置顶会话',
  'history.delete.title': '删除会话',
  'history.delete.confirm': '确定删除该历史问题吗？',
  'history.delete.ok': '确定',
  'history.delete.cancel': '取消',

  'welcome.statusPill': 'GTM-Strategy Pro 4.5 · 智算引擎已就绪',
  'welcome.greeting': 'Hi，今天可以帮你做什么？',
  'composer.placeholder': '追问广告投放问题，例如：为什么ROI下滑？',
  'composer.send': '发送',
  'composer.thinking': 'AI 正在思考',

  'message.expand': '展开',
  'message.collapse': '收起',
  'message.aiGenerated': '内容由 AI 生成',
  'message.replying': '正在回复…',
  'message.taskRunning': '任务进行中…',
  'message.taskElapsed': '任务耗时',
  'error.cancel': '取消',
  'error.action.retry': '重试',
  'error.action.contact-admin': '联系管理员',
  'error.action.relogin': '重新登录',
  'error.contactToast': '已通知管理员（演示）',
  'error.reloginToast': '正在跳转登录页（演示）',
  'message.thinkingDone': '思考完成',
  'message.deliverables': '产物',
  'message.downloadStart': '开始下载',
  'message.like': '有用',
  'message.dislike': '没用',
  'message.copy': '复制',
  'message.feedback': '反馈',
  'message.quote': '引用追问',
  'feedback.title': '反馈',
  'feedback.cat.feature': '功能问题',
  'feedback.cat.model': '模型问题',
  'feedback.cat.data': '数据问题',
  'feedback.cat.content': '内容问题',
  'feedback.cat.demand': '需求反馈',
  'feedback.placeholder': '请输入内容',
  'feedback.cancel': '取消',
  'feedback.submit': '确认',
  'feedback.done': '反馈已提交，感谢您的意见',
  'composer.add': '添加附件',
  'composer.local': '本地上传',
  'composer.library': '文件库',
  'composer.uploadLimit': '单次最多上传3个文件，请先移除一个文件后再上传',
  'composer.uploadType': '仅支持xlsx、csv格式文件',
  'composer.uploadSize': '上传不能超过 20MB 文件',
  'composer.clearQuote': '删除引用',
  'welcome.refresh': '换一批',

  'rec.sellingPoint': '海信 65E7Q 的用户卖点价值是什么？',
  'rec.competitors': '海信 65E7Q 的竞品是谁？',
  'rec.urgentAnomaly': '当前最紧急的异常是什么？',
  'composer.awaitApproval': '有一项高风险操作等待你的批准，请先处理确认卡。',
  'confirm.awaiting': '等待批准',
  'confirm.cancel': '取消',
  'confirm.later': '稍后再说',
  'confirm.done.confirm': '已确认',
  'confirm.done.cancel': '已取消',
  'confirm.done.later': '已暂缓',

  'collapse.expand': '展开导航',
  'collapse.collapse': '收起导航',
  'collapse.close': '关闭导航',
  'theme.light': '浅色模式',
  'theme.dark': '深色模式',

  'agent.name': '智能助手',
  'process.view': '查看过程',
  'process.collapse': '收起过程',
  'panel.close': '关闭产物面板',
  'panel.title': '产物面板',
  'sidebar.aria': '会话管理',
}

const en: Dict = {
  'product.name': 'Hilnsight',
  'nav.newChat': 'New chat',
  'nav.smartQuery': 'Smart Query',

  'history.group.today': 'Today',
  'history.group.earlier': 'Earlier',
  'history.label': 'History',
  'history.search.title': 'Search conversations',
  'history.search.placeholder': 'Search history by keyword',
  'history.search.empty': 'No matching conversations',
  'history.status.waiting': 'Waiting',
  'history.roiDrop': 'Why did ROI drop?',
  'history.keywordNoConvert': "Which keywords cost a lot but don't convert?",
  'history.chartDemo': 'Show data charts for each ad campaign',
  'history.perfVague': 'Diagnose recent ad performance',
  'history.budgetOptimize': 'Help optimize budget and bring CPA down',
  'history.creativeScript': 'Generate short-video scripts for TikTok',
  'history.clarifyShowcase': 'Clarify prompt showcase (single-select & form cards)',
  'history.errorShowcase': 'Error fallback showcase (8 failure scenarios)',
  'history.costVague': 'Ad spend seems high this month',
  'history.acBudgetOveruse': 'Is the AC budget overspent?',
  'history.dailySummary': "Generate today's ad placement summary vs. yesterday",
  'history.priorityPlans': 'Which plans need to be prioritized?',

  'user.name': 'Harry',
  'user.region': 'US / Germany / UK / France / Spain',
  'lang.toggle': '中',
  'lang.switchTo': '切换为中文',

  'user.menu.adminCenter': 'Admin Center',
  'user.menu.logout': 'Log out',

  'history.more': 'More',
  'history.menu.pin': 'Pin',
  'history.menu.unpin': 'Unpin',
  'history.menu.rename': 'Rename',
  'history.menu.delete': 'Delete conversation',
  'history.group.pinned': 'Pinned',
  'history.delete.title': 'Delete conversation',
  'history.delete.confirm': 'Delete this history item?',
  'history.delete.ok': 'Confirm',
  'history.delete.cancel': 'Cancel',

  'welcome.statusPill': 'GTM-Strategy Pro 4.5 · Compute engine ready',
  'welcome.greeting': 'Hi, what can I help you with today?',
  'composer.placeholder':
    'Describe the competitor, operations or pricing question you want to analyze...',
  'composer.send': 'Send',
  'composer.thinking': 'AI is thinking',

  'message.expand': 'Expand',
  'message.collapse': 'Collapse',
  'message.aiGenerated': 'Generated by AI',
  'message.replying': 'Replying…',
  'message.taskRunning': 'Working…',
  'message.taskElapsed': 'Elapsed',
  'error.cancel': 'Cancel',
  'error.action.retry': 'Retry',
  'error.action.contact-admin': 'Contact admin',
  'error.action.relogin': 'Log in again',
  'error.contactToast': 'Administrator notified (demo)',
  'error.reloginToast': 'Redirecting to login (demo)',
  'message.thinkingDone': 'Thought',
  'message.deliverables': 'Deliverables',
  'message.downloadStart': 'Download started',
  'message.like': 'Helpful',
  'message.dislike': 'Not helpful',
  'message.copy': 'Copy',
  'message.feedback': 'Feedback',
  'message.quote': 'Quote & ask',
  'feedback.title': 'Feedback',
  'feedback.cat.feature': 'Feature issue',
  'feedback.cat.model': 'Model issue',
  'feedback.cat.data': 'Data issue',
  'feedback.cat.content': 'Content issue',
  'feedback.cat.demand': 'Feature request',
  'feedback.placeholder': 'Enter content',
  'feedback.cancel': 'Cancel',
  'feedback.submit': 'Confirm',
  'feedback.done': 'Feedback submitted, thank you',
  'composer.add': 'Add attachment',
  'composer.local': 'Upload from local',
  'composer.library': 'File library',
  'composer.uploadLimit': 'You can upload up to 3 files at a time. Remove one before adding more.',
  'composer.uploadType': 'Only xlsx and csv files are supported',
  'composer.uploadSize': 'File must not exceed 20MB',
  'composer.clearQuote': 'Remove quote',
  'welcome.refresh': 'Shuffle',

  'rec.sellingPoint': 'What are the user selling points of the Hisense 65E7Q?',
  'rec.competitors': 'Who are the competitors of the Hisense 65E7Q?',
  'rec.urgentAnomaly': 'What is the most urgent anomaly right now?',
  'composer.awaitApproval': 'A high-risk action is awaiting your approval. Resolve the confirm card first.',
  'confirm.awaiting': 'Awaiting approval',
  'confirm.cancel': 'Cancel',
  'confirm.later': 'Later',
  'confirm.done.confirm': 'Confirmed',
  'confirm.done.cancel': 'Cancelled',
  'confirm.done.later': 'Postponed',

  'collapse.expand': 'Expand navigation',
  'collapse.collapse': 'Collapse navigation',
  'collapse.close': 'Close navigation',
  'theme.light': 'Light mode',
  'theme.dark': 'Dark mode',

  'agent.name': 'Assistant',
  'process.view': 'View process',
  'process.collapse': 'Collapse process',
  'panel.close': 'Close artifact panel',
  'panel.title': 'Artifacts',
  'sidebar.aria': 'Conversations',
}

const dictionaries: Record<Locale, Dict> = { zh, en }

// 全局单例 locale（应用壳层状态，用 ref 而非状态管理库）
const locale = ref<Locale>('zh')

export function useI18n() {
  const t = (key: string): string => dictionaries[locale.value][key] ?? key

  const toggleLocale = () => {
    locale.value = locale.value === 'zh' ? 'en' : 'zh'
  }

  return {
    locale: computed(() => locale.value),
    t,
    toggleLocale,
  }
}
