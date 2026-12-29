<script setup lang="ts">
import { computed, ref, nextTick, watch, provide, onMounted, onBeforeUnmount } from 'vue'
import { ElTooltip, ElMessage } from 'element-plus'
import { IconLayout, IconRefresh, IconSearch } from '@arco-design/web-vue/es/icon'
import type {
  DataResult, ConversationScene, ConversationTurn, MetricClarify, ClarifyCandidate, ClarifyForm, UserAttachment,
} from '@/types/conversation'
import { matchScene, buildEchoScene, buildTurn, scenarios } from '@/data/scenarios'
import type { Decision } from '@/types/conversation'
import { detectClarify, routeReply } from '@/data/clarify'
import {
  errorScenarios, buildErrorFallback, detectErrorScenario,
  type ErrorFallback, type ErrorScenario,
} from '@/data/errorFallback'
import { useI18n, type HistoryStatus } from '@/i18n'
import { useMediaQuery } from '@/composables/useMediaQuery'
import WorkbenchShell from '@/components/shell/WorkbenchShell.vue'
import SessionSidebar from '@/components/shell/SessionSidebar.vue'
import FullDataPanel from '@/components/artifact/FullDataPanel.vue'
import { FULL_DATA_KEY, type FullDataTarget } from '@/composables/useFullData'
import ConversationFlow from '@/components/conversation/ConversationFlow.vue'
import ConversationToc from '@/components/conversation/ConversationToc.vue'
import ClarifyCard from '@/components/conversation/ClarifyCard.vue'
import ErrorAlert from '@/components/conversation/ErrorAlert.vue'
import UserMessage from '@/components/conversation/UserMessage.vue'
import Composer from '@/components/conversation/Composer.vue'
import WelcomeScreen from '@/components/conversation/WelcomeScreen.vue'

const { t } = useI18n()
const activeScene = ref<ConversationScene | null>(null)

// 引用追问：当前被引用的 AI 回复文本（显示在输入框上方的灰色条）
const quotedText = ref<string | null>(null)
function onQuote(text: string) {
  quotedText.value = text
}
function clearQuote() {
  quotedText.value = null
}

/* ---------- 模糊指标澄清态 ---------- */
// 当前待澄清卡片（存在时对话区显示：用户气泡 + 澄清卡片，且不阻塞输入框）
const pendingClarify = ref<MetricClarify | null>(null)
// 澄清态下用户发的那条模糊问题（展示为用户气泡）
const clarifyUserText = ref('')
// 澄清态下该条模糊问题随消息发送的文件（气泡上方的文件卡片）
const clarifyAttachments = ref<UserAttachment[] | undefined>(undefined)
// 当前澄清对应的「等待回复」历史条目 id（从侧栏点进来时记录）
const waitingHistoryId = ref<string | null>(null)
// 已解决的历史条目 id：传给侧栏，等待回复标签随即消失
const resolvedHistoryId = ref<string | null>(null)
// 当前对话是否处于「智能体正在回复」态（点击 replying 历史条目时进入，或发送后短暂的生成阶段）
const sceneRunning = ref(false)

/* ---------- 发送后的「生成中」阶段 ----------
 * 每次发消息，先让最后一轮进入运行态（shimmer 头 + 步骤逐条点亮 + logo 右侧实时计时），
 * 过几秒再落回复。运行期间用 running 覆盖该轮的 execution 步骤状态，结束后恢复真实步骤。 */
const genTimers: ReturnType<typeof setTimeout>[] = []

function clearGenTimers() {
  while (genTimers.length) clearTimeout(genTimers.pop()!)
}

// 运行态步骤覆盖：首个 running、其余 pending（无步骤则留空）
function toRunningExecution(exec: ConversationTurn['execution']): ConversationTurn['execution'] {
  if (!exec) return exec
  const steps = exec.steps?.map((s, i) => ({
    ...s,
    status: i === 0 ? ('running' as const) : ('pending' as const),
  }))
  return { ...exec, steps }
}

// 让某一轮进入「生成中」：保存其最终执行步骤，逐条点亮，到点后恢复并结束运行态
function beginGenerating(turn: ConversationTurn) {
  clearGenTimers()
  const finalExec = turn.execution
  const steps = finalExec?.steps ?? []
  sceneRunning.value = true

  // 进入运行态：首步 running、其余 pending
  if (finalExec) turn.execution = toRunningExecution(finalExec)

  // 每步停留约 800ms，逐条把前面的步标记 completed、当前步标记 running
  const stepMs = 800
  steps.forEach((_, idx) => {
    if (idx === 0) return // 第 0 步初始即 running
    genTimers.push(
      setTimeout(() => {
        if (!turn.execution?.steps) return
        turn.execution = {
          ...turn.execution,
          steps: turn.execution.steps.map((s, i) => ({
            ...s,
            status: i < idx ? 'completed' : i === idx ? 'running' : 'pending',
          })),
        }
      }, stepMs * idx),
    )
  })

  // 总时长：步骤跑完再多停 700ms（无步骤时固定 1.6s），到点恢复真实步骤并结束运行态
  const total = steps.length ? stepMs * steps.length + 700 : 1600
  genTimers.push(
    setTimeout(() => {
      if (finalExec) turn.execution = finalExec // 恢复真实（全完成）步骤
      sceneRunning.value = false
    }, total),
  )
}

/* ---------- 高风险待批准：最后一轮有未决定的确认卡时，输入框整体阻断 ---------- */
const awaitingApproval = computed(() => {
  const turns = activeScene.value?.turns
  const last = turns?.[turns.length - 1]
  return !sceneRunning.value && !!last?.assistant?.confirm && !last.assistant.decision
})

function onConfirmDecide(turnId: string, decision: Decision) {
  const turn = activeScene.value?.turns.find((x) => x.id === turnId)
  if (!turn?.assistant) return
  // 写回同一轮（替换对象以触发更新，不改动剧本常量），结果文案由 AssistantMessage 渲染
  turn.assistant = { ...turn.assistant, decision }
}

/* ---------- 全量数据展示面板（右侧，替代原产物面板）----------
 * 对话里任意数据结果块点「全量数据」→ 打开；再次点击同一个块 → 关闭；点另一个块 → 切换。*/
const fullDataTarget = ref<FullDataTarget | null>(null)
const panelOpen = computed(() => fullDataTarget.value !== null)

function toggleFullData(data: DataResult, ownerId: symbol) {
  fullDataTarget.value = fullDataTarget.value?.ownerId === ownerId ? null : { data, ownerId }
}
function closeFullData() {
  fullDataTarget.value = null
}
provide(FULL_DATA_KEY, { target: fullDataTarget, toggle: toggleFullData })

/* ---------- 侧栏停靠/抽屉响应式（完全对齐沉浸式工作台实测契约）----------
   三档断点 980 / 740 / 659。
   sidebarDocked = sidebarOpen && (panelOpen ? !below980 : !below660)：
     有产物面板时需 ≥980 才停靠，否则 ≥660；不够宽则侧栏降级为抽屉浮层。*/
const below660 = useMediaQuery('(max-width: 659px)')
const below740 = useMediaQuery('(max-width: 739px)')
const below980 = useMediaQuery('(max-width: 979px)')

// 停靠侧栏的开关（宽屏；挤压右侧内容区）
const sidebarOpen = ref(true)
// 抽屉侧栏的开关（窄屏；浮层覆盖，不挤内容）
const sidebarDrawerOpen = ref(false)

// 当前能否以"停靠"形态占位
const sidebarDocked = computed(
  () => sidebarOpen.value && (panelOpen.value ? !below980.value : !below660.value),
)
// 当前屏幕宽度是否只能用抽屉（无法停靠）
const mustUseDrawer = computed(() => (panelOpen.value ? below980.value : below660.value))
// 产物面板在 <740 或无法并列时强制全屏覆盖
const panelFullscreen = computed(() => panelOpen.value && below740.value)

// 收起：停靠态收起停靠侧栏；抽屉态关抽屉
function collapseSidebar() {
  if (mustUseDrawer.value) sidebarDrawerOpen.value = false
  else sidebarOpen.value = false
}

// 展开导航入口：窄屏开抽屉，宽屏恢复停靠
function expandSidebar() {
  if (mustUseDrawer.value) sidebarDrawerOpen.value = true
  else sidebarOpen.value = true
}

// 主区左上角是否显示「展开导航」入口：停靠态收起、或窄屏抽屉未开时
const showExpandEntry = computed(() => !sidebarDocked.value && !sidebarDrawerOpen.value)

/* ---------- 输入框上方的推荐问题 ---------- */
// 候选池：汇总当前场景所有 turn 的 followUps，去重后作为「换一批」的来源
const followupPool = computed<string[]>(() => {
  const scene = activeScene.value
  if (!scene) return []
  const all: string[] = []
  for (const turn of scene.turns) {
    if (turn.assistant?.followUps) all.push(...turn.assistant.followUps)
  }
  return Array.from(new Set(all))
})

// 「换一批」偏移量：每次 +3 轮转展示
const followupOffset = ref(0)

// 当前展示的 3 条推荐问题（从池中按 offset 取 3 条，循环轮转）
const followups = computed<string[]>(() => {
  const pool = followupPool.value
  if (pool.length === 0) return []
  const out: string[] = []
  const count = Math.min(3, pool.length)
  for (let i = 0; i < count; i++) {
    out.push(pool[(followupOffset.value + i) % pool.length])
  }
  return out
})

// 换一批：偏移 +3，轮转到池里的下一组
function shuffleFollowups() {
  if (followupPool.value.length === 0) return
  followupOffset.value = (followupOffset.value + 3) % followupPool.value.length
}

/* ---------- 对话快捷目录（右侧 TOC）---------- */
// 滚动容器与各轮用户提问
const scrollRef = ref<HTMLElement | null>(null)
const tocActiveIndex = ref(0)

// 目录项 = 当前场景「每条用户消息」的提问文本 + 其所在轮次索引（用于滚动定位）。
// 只统计有用户消息的轮次：模糊问题澄清等「仅智能体回复」的补充轮（userText 为空）
// 属于上一条用户消息，不单独占一个目录项。
const tocEntries = computed<{ text: string; turnIndex: number }[]>(() =>
  activeScene.value
    ? activeScene.value.turns
        .map((turn, i) => ({ text: turn.userText, turnIndex: i }))
        .filter((e) => !!e.text)
    : [],
)

// 目录展示文本列表
const tocItems = computed<string[]>(() => tocEntries.value.map((e) => e.text))

// 根据滚动位置计算当前高亮项：取「已越过滚动容器顶部一定阈值」的最后一轮
// 点击目录项后，平滑滚动动画期间锁定自动高亮，避免滚动监听与点击选中打架导致延迟/闪烁
let tocClickLock = false
let tocClickLockTimer: ReturnType<typeof setTimeout> | null = null

function updateTocActive() {
  if (tocClickLock) return // 点击锁定期间不按滚动重算
  const container = scrollRef.value
  if (!container) return
  const threshold = container.getBoundingClientRect().top + 80 // 容器顶部下移 80px 作为判定线
  // 以「有用户消息的轮次」为基准计算当前高亮目录项
  const entries = tocEntries.value
  let active = 0
  entries.forEach((entry, idx) => {
    const el = container.querySelector<HTMLElement>(`[data-turn-index="${entry.turnIndex}"]`)
    if (el && el.getBoundingClientRect().top <= threshold) active = idx
  })
  tocActiveIndex.value = active
}

// 点击目录项：立即高亮 + 平滑滚动到对应轮次（index 是目录项索引，需映射回真实轮次）
function scrollToTurn(index: number) {
  const container = scrollRef.value
  if (!container) return
  const entry = tocEntries.value[index]
  if (!entry) return
  const target = container.querySelector<HTMLElement>(`[data-turn-index="${entry.turnIndex}"]`)
  if (!target) return
  // 立即置为选中（不等滚动动画）
  tocActiveIndex.value = index
  // 锁定自动高亮，待平滑滚动结束后解锁
  tocClickLock = true
  if (tocClickLockTimer) clearTimeout(tocClickLockTimer)
  tocClickLockTimer = setTimeout(() => {
    tocClickLock = false
  }, 600)
  target.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

// 绑定/解绑滚动监听（场景切换时重算）
function bindScrollListener() {
  const container = scrollRef.value
  if (!container) return
  container.addEventListener('scroll', updateTocActive, { passive: true })
  updateTocActive()
}
function unbindScrollListener() {
  scrollRef.value?.removeEventListener('scroll', updateTocActive)
}

// 场景变化后：等 DOM 更新再重算高亮并重绑监听
watch(
  () => activeScene.value?.id,
  async () => {
    unbindScrollListener()
    tocActiveIndex.value = 0
    await nextTick()
    bindScrollListener()
  },
)

onBeforeUnmount(unbindScrollListener)

function enterScene(scene: ConversationScene) {
  // 浅拷贝 + 复制 turns 数组：避免后续「追问追加轮次」直接改动预设剧本常量
  clearGenTimers() // 切场景：清掉上一个会话未结束的生成计时，避免误触发结束
  activeScene.value = { ...scene, turns: [...scene.turns] }
  pendingClarify.value = null
  clarifyAnswer.value = null
  clarifyUserText.value = ''
  sceneRunning.value = false // 默认非运行态；replying 历史在 onOpenHistory 里再置 true
  followupOffset.value = 0 // 新场景重置推荐问题轮转
  // 切换会话时清理上一个会话的产物
  closeFullData()
  chatError.value = null
  failedSend.value = null
}

// 发问：
// - 当前已有对话 → 在本对话里追加一轮（多轮对话，不切场景、不跳转）
// - 尚无对话 → 命中剧本则进剧本，否则用原文建新对话
function runQuestion(text: string, files?: UserAttachment[]) {
  if (activeScene.value) {
    appendTurn(text, files)
    return
  }
  const matched = matchScene(text)
  enterScene(matched ?? buildEchoScene(text))
  // 新对话首轮：把随消息发送的文件挂到首轮用户消息上
  // enterScene 已写入 activeScene；显式声明类型，避免 TS 沿用上面 if 之后的 null 收窄
  const scene = activeScene.value as ConversationScene | null
  if (files?.length && scene && scene.turns.length) {
    scene.turns[0] = { ...scene.turns[0], attachments: files }
  }
  // 新对话首轮：进入发送后的「生成中」阶段（shimmer + 计时 + 步骤点亮）
  const lastTurn = scene?.turns[scene.turns.length - 1]
  if (lastTurn?.assistant) beginGenerating(lastTurn)
}

// 在当前对话场景末尾追加一轮，并滚动到新一轮
async function appendTurn(text: string, files?: UserAttachment[]) {
  const scene = activeScene.value
  if (!scene) return
  sceneRunning.value = false // 发起新一轮 → 上一轮运行态结束
  const turn = buildTurn(text)
  if (files?.length) turn.attachments = files
  scene.turns.push(turn)
  // 新一轮进入「生成中」阶段（shimmer + 计时 + 步骤点亮），到点后落回复
  if (turn.assistant) beginGenerating(turn)
  // 追加后重算目录、滚动到底部。产物面板只在用户点击产物入口时打开，这里不自动拉起
  await nextTick()
  const container = scrollRef.value
  if (container) {
    container.scrollTo({ top: container.scrollHeight, behavior: 'smooth' })
  }
  updateTocActive()
}

/* ---------- 报错兜底（7.2.9）---------- */
// 当前展示的报错条（对话区底部、输入框上方）；null = 无报错
const chatError = ref<ErrorFallback | null>(null)
// 发送失败的那条提问（用于「重试」：重新提交原问题并重新生成）
const failedSend = ref<{ turnId: string; text: string; files?: UserAttachment[] } | null>(null)

// 模拟一次发送失败：把用户消息落进对话（无智能体回复），并在输入框上方显示报错条
async function showSendFailure(text: string, files: UserAttachment[] | undefined, scenario: ErrorScenario) {
  const turn: ConversationTurn = {
    id: `t-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    userText: text,
    attachments: files,
  }
  sceneRunning.value = false
  if (activeScene.value) {
    activeScene.value.turns.push(turn)
  } else {
    // 首页 / 澄清态下发送失败：落成一个只有这条用户消息的新对话
    pendingClarify.value = null
    clarifyAnswer.value = null
    clarifyUserText.value = ''
    closeFullData()
    activeScene.value = {
      id: `chat-${Date.now()}`,
      title: text.slice(0, 20) || '新对话',
      trigger: [],
      risk: 'low',
      turns: [turn],
    }
  }
  failedSend.value = { turnId: turn.id, text, files }
  chatError.value = buildErrorFallback(scenario)
  await nextTick()
  const container = scrollRef.value
  if (container) container.scrollTo({ top: container.scrollHeight, behavior: 'smooth' })
  updateTocActive()
}

// 取消：仅关闭报错条（保留已发出的用户消息）
function dismissError() {
  chatError.value = null
}

// 重试：移除失败的那一轮，重新提交原问题并重新生成（重试不再模拟报错）
function retryAfterError() {
  const failed = failedSend.value
  chatError.value = null
  failedSend.value = null
  if (!failed) return
  const scene = activeScene.value
  if (scene) {
    const i = scene.turns.findIndex((t) => t.id === failed.turnId)
    if (i >= 0) scene.turns.splice(i, 1)
  }
  onSend(failed.text, failed.files, { skipError: true })
}

// 联系管理员 / 重新登录：演示态仅提示并关闭报错条
function contactAdminAfterError() {
  chatError.value = null
  ElMessage.success(t('error.contactToast'))
}
function reloginAfterError() {
  chatError.value = null
  ElMessage.success(t('error.reloginToast'))
}

// 真实断网：浏览器 offline 事件 → 显示「网络异常」；恢复在线后自动收起
function onBrowserOffline() {
  const sc = errorScenarios.find((s) => s.id === 'network')
  if (sc) chatError.value = buildErrorFallback(sc)
}
function onBrowserOnline() {
  if (chatError.value?.id === 'network' && !failedSend.value) chatError.value = null
}
onMounted(() => {
  window.addEventListener('offline', onBrowserOffline)
  window.addEventListener('online', onBrowserOnline)
})
onBeforeUnmount(() => {
  window.removeEventListener('offline', onBrowserOffline)
  window.removeEventListener('online', onBrowserOnline)
  clearGenTimers()
})

function onSend(rawText: string, files?: UserAttachment[], opts?: { skipError?: boolean }) {
  // 待批准期间不接受新指令（覆盖输入框、推荐问题行等所有入口）
  if (awaitingApproval.value) return
  // 引用追问：若存在引用，拼到发送文本前面，发送后清空引用
  const text = quotedText.value
    ? `> ${quotedText.value}\n\n${rawText}`
    : rawText
  if (quotedText.value) quotedText.value = null

  // —— 报错兜底：发送新消息先收起旧报错；含演示触发词则模拟该场景的发送失败 ——
  chatError.value = null
  if (!opts?.skipError) {
    const scenario = detectErrorScenario(text)
    if (scenario) {
      showSendFailure(text, files, scenario)
      return
    }
  }

  // —— 澄清已解决：把澄清问答落为一段对话，后续输入当作正常追问（可继续提问）——
  if (pendingClarify.value && clarifyAnswer.value) {
    promoteClarifyToScene()
    appendTurn(text, files)
    return
  }

  // —— 澄清态（未解决）：对下一条输入做意图路由 ——
  if (pendingClarify.value) {
    const route = routeReply(text, pendingClarify.value)
    if (route.type === 'option') {
      // 命中候选：等同选中，继续原问题
      pendingClarify.value = null
      clarifyAnswer.value = null
      clarifyUserText.value = ''
      runQuestion(route.resolvedText, files)
      return
    }
    if (route.type === 'new-metric') {
      // 命中新口径：按新口径继续
      pendingClarify.value = null
      clarifyAnswer.value = null
      clarifyUserText.value = ''
      runQuestion(route.resolvedText, files)
      return
    }
    // 切换新问题：跳过澄清卡片，按新问题处理（重新走检测）
    pendingClarify.value = null
    clarifyAnswer.value = null
    clarifyUserText.value = ''
    // 继续向下走正常检测流程
  }

  // —— 正常输入：先做模糊检测 ——
  const detect = detectClarify(text)

  // 表单澄清（多字段：下拉/输入/文本域）→ 作为一轮助手消息内联进对话流（多轮不清空历史）
  if (detect.kind === 'clarify-form') {
    appendClarifyFormTurn(text, detect.form, files)
    return
  }

  if (detect.kind === 'clarify') {
    // 必须澄清：插入澄清卡片，不进场景、不阻塞输入框
    activeScene.value = null
    closeFullData()
    clarifyUserText.value = text
    clarifyAttachments.value = files // 澄清视图的用户气泡同样带文件卡片
    pendingClarify.value = detect.card
    return
  }
  // default-fill / none：直接继续原问题（default-fill 已由默认知识补全时间范围）
  runQuestion(text, files)
}

/* ---------- 表单澄清：内联进对话流 ---------- */
// 把一轮「用户提问 + 表单澄清卡」追加进当前对话（无对话则新建），保留多轮历史
async function appendClarifyFormTurn(text: string, form: ClarifyForm, files?: UserAttachment[]) {
  const turn: ConversationTurn = {
    id: `t-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    userText: text,
    attachments: files,
    assistant: {
      content: '为了更准确地帮你处理，请先补充下面的信息：',
      clarify: form,
    },
  }
  if (activeScene.value) {
    activeScene.value.turns.push(turn)
  } else {
    activeScene.value = {
      id: `chat-${Date.now()}`,
      title: text.slice(0, 20) || '新对话',
      trigger: [],
      risk: 'low',
      turns: [turn],
    }
    closeFullData()
  }
  await nextTick()
  const container = scrollRef.value
  if (container) container.scrollTo({ top: container.scrollHeight, behavior: 'smooth' })
  updateTocActive()
}

// 表单澄清提交 → 直接追加一轮智能体回复（不回显用户填写的答案总结）
function onClarifyFormSubmit(_values: Record<string, unknown>) {
  if (isClarifyShowcase()) return // 演示对话：各形态卡片仅展示，不追加回复
  appendAssistantReply()
}

// 表单澄清跳过 → 同样直接给出回复（按默认口径）
function onClarifyFormSkip() {
  if (isClarifyShowcase()) return
  appendAssistantReply()
}

// 是否处于「模糊问题追问演示」对话（集中展示各形态，不走真实追加回复）
function isClarifyShowcase(): boolean {
  return activeScene.value?.id === 'clarify-showcase'
}

// 追加一轮「仅智能体回复」：不显示用户答案总结气泡，直接给出智能体回复。
async function appendAssistantReply() {
  const scene = activeScene.value
  if (!scene) return
  scene.turns.push({
    id: `t-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    userText: '', // 不回显用户填写的答案
    assistant: {
      content:
        '已根据你补充的信息完成分析。以下是对应的结论与建议，如需进一步下钻可继续在本对话里追问。',
      followUps: ['为什么ROI下降了？', '诊断我的 Google 广告表现', '帮我生成一版素材脚本'],
    },
  })
  await nextTick()
  const container = scrollRef.value
  if (container) container.scrollTo({ top: container.scrollHeight, behavior: 'smooth' })
  updateTocActive()
}

// 澄清态下的「已回答」场景：提交/跳过后，澄清卡保留其结束态（已提交/已跳过），
// 答案场景渲染在卡片下方，不把卡片顶掉。
const clarifyAnswer = ref<ConversationScene | null>(null)

// 把「已解决的澄清问答」落为一段正常对话场景：
// 原模糊问题作为首轮用户提问，clarifyAnswer 的首轮回复作为该轮的智能体回复；
// 之后退出澄清视图，进入对话视图，后续输入即可正常追问。
function promoteClarifyToScene() {
  const answer = clarifyAnswer.value
  const userText = clarifyUserText.value
  const firstTurn = answer?.turns[0]
  activeScene.value = {
    id: `chat-${Date.now()}`,
    title: userText.slice(0, 20) || '新对话',
    trigger: [],
    risk: 'low',
    turns: [
      {
        id: `t-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        userText,
        attachments: clarifyAttachments.value,
        execution: firstTurn?.execution,
        assistant: firstTurn?.assistant ?? { content: '已根据你的选择完成分析。' },
      },
      // 保留 clarifyAnswer 里可能存在的后续轮次
      ...(answer ? answer.turns.slice(1) : []),
    ],
  }
  // 退出澄清视图
  pendingClarify.value = null
  clarifyAnswer.value = null
  clarifyUserText.value = ''
  clarifyAttachments.value = undefined
}

// 问题已解决：清除对应「等待回复」历史条目的标签
function markWaitingResolved() {
  if (waitingHistoryId.value) {
    resolvedHistoryId.value = waitingHistoryId.value
    waitingHistoryId.value = null
  }
}

// 澄清卡片：点击候选 → 用该口径得到答案，卡片保留「已提交」态
function onClarifyResolve(candidate: ClarifyCandidate) {
  const card = pendingClarify.value
  if (!card) return
  const resolved = `${card.originalText}（按「${candidate.label}」口径）`
  const matched = matchScene(resolved)
  clarifyAnswer.value = matched
    ? { ...matched, turns: [...matched.turns] }
    : buildEchoScene(resolved)
  markWaitingResolved() // 解决问题 → 侧栏等待回复标签消失
}

// 澄清卡片：跳过 → 不带口径继续，卡片保留「已跳过」态
function onClarifySkip() {
  const card = pendingClarify.value
  if (!card) return
  const matched = matchScene(card.originalText)
  clarifyAnswer.value = matched
    ? { ...matched, turns: [...matched.turns] }
    : buildEchoScene(card.originalText)
  markWaitingResolved() // 跳过也算解决 → 侧栏等待回复标签消失
}

function onNewSession() {
  clearGenTimers()
  activeScene.value = null
  pendingClarify.value = null
  clarifyAnswer.value = null
  clarifyUserText.value = ''
  sceneRunning.value = false
  closeFullData()
  chatError.value = null
  failedSend.value = null
}

// 点击历史条目：打开该条目对应的「独立对话」。
// 每条历史都是独立对话——整条切换到其剧本（不追加到当前对话、不与其它条目共享）。
// status=waiting（等待回复）时走澄清检测，右侧展示模糊问题卡片；未配 sceneId 时用标题文案建回显对话。
function onOpenHistory(payload: { id: string; sceneId?: string; text: string; status?: HistoryStatus }) {
  // 先清理澄清态，避免残留卡片
  pendingClarify.value = null
  clarifyAnswer.value = null
  clarifyUserText.value = ''
  // 等待回复：有用户待确认的问题 → 以模糊问题卡片形式展示；记录该历史 id 以便解决后清标签
  if (payload.status === 'waiting') {
    activeScene.value = null
    waitingHistoryId.value = payload.id
    onSend(payload.text)
    return
  }
  const scene = payload.sceneId
    ? scenarios.find((s) => s.id === payload.sceneId)
    : undefined
  enterScene(scene ?? buildEchoScene(payload.text))
  // 正在回复：进入对话后，最后一轮以「运行中」状态呈现（enterScene 已重置为 false）
  if (payload.status === 'replying') sceneRunning.value = true
}

// 抽屉态点击历史：打开独立对话并关闭抽屉
function onOpenHistoryDrawer(payload: { id: string; sceneId?: string; text: string; status?: HistoryStatus }) {
  onOpenHistory(payload)
  sidebarDrawerOpen.value = false
}

</script>

<template>
  <WorkbenchShell
    :panel-open="panelOpen"
    :panel-fullscreen="panelFullscreen"
    :sidebar-docked="sidebarDocked"
    :drawer-open="sidebarDrawerOpen && !panelFullscreen"
    @close-drawer="sidebarDrawerOpen = false"
  >
    <!-- 停靠侧栏（宽屏，挤压右侧内容）-->
    <template #sidebar>
      <SessionSidebar
        :active-id="activeScene?.id ?? null"
        :resolved-history-id="resolvedHistoryId"
        @open-history="onOpenHistory"
        @new="onNewSession"
        @collapse="collapseSidebar"
      />
    </template>

    <!-- 抽屉侧栏（窄屏，浮层覆盖）-->
    <template #drawer>
      <SessionSidebar
        drawer
        :active-id="activeScene?.id ?? null"
        :resolved-history-id="resolvedHistoryId"
        @open-history="onOpenHistoryDrawer"
        @new="() => { onNewSession(); sidebarDrawerOpen = false }"
        @collapse="sidebarDrawerOpen = false"
      />
    </template>

    <template #main>
      <!-- 侧栏未停靠/抽屉未开时，主区左上角保留「展开导航」入口（参考沉浸式工作台实测契约）-->
      <header v-if="showExpandEntry" class="main-header">
        <el-tooltip :content="t('collapse.expand')" placement="right">
          <button
            type="button"
            class="main-header__expand"
            :aria-label="t('collapse.expand')"
            @click="expandSidebar"
          >
            <IconLayout :size="18" />
          </button>
        </el-tooltip>
      </header>

      <!-- 引导态：欢迎屏（含居中 Composer），不渲染底部 Composer -->
      <WelcomeScreen v-if="!activeScene && !pendingClarify" @pick="onSend" />

      <!-- 澄清态：用户气泡 + 问题澄清卡片（+ 提交/跳过后在卡片下方渲染智能体回复）+ 底部 Composer -->
      <template v-else-if="pendingClarify">
        <div class="main-scroll">
          <div class="main-scroll__flow main-scroll__clarify">
            <UserMessage :text="clarifyUserText" :attachments="clarifyAttachments" />
            <ClarifyCard :card="pendingClarify" @resolve="onClarifyResolve" @skip="onClarifySkip" />
            <!-- 已提交/已跳过后：智能体回复渲染在卡片下方（卡片保留结束态，不被顶掉）-->
            <ConversationFlow
              v-if="clarifyAnswer"
              :scene="clarifyAnswer"
            />
          </div>
        </div>
        <div class="main-composer">
          <!-- 报错兜底条：文字显示在输入框上方，底部 26px 钻进输入框后面 -->
          <div v-if="chatError" class="main-error">
            <ErrorAlert
              :error="chatError"
              @retry="retryAfterError"
              @dismiss="dismissError"
              @contact-admin="contactAdminAfterError"
              @relogin="reloginAfterError"
            />
          </div>
          <Composer class="main-composer__bar" @send="onSend" />
        </div>
      </template>

      <!-- 对话态：对话流 + 右侧快捷目录 + 底部 Composer -->
      <template v-else>
        <div ref="scrollRef" class="main-scroll">
          <ConversationFlow
            class="main-scroll__flow"
            :scene="activeScene!"
            :running="sceneRunning"
            @follow-up="onSend"
            @clarify-submit="onClarifyFormSubmit"
            @clarify-skip="onClarifyFormSkip"
            @quote="onQuote"
            @confirm-decide="onConfirmDecide"
          />
        </div>

        <!-- 右侧对话快捷目录：绝对定位于内容区右侧、上下居中；多轮（≥2 轮）且产物面板未打开时才显示 -->
        <div v-if="tocItems.length > 1 && !panelOpen" class="main-toc">
          <ConversationToc
            :items="tocItems"
            :active-index="tocActiveIndex"
            @jump="scrollToTurn"
          />
        </div>
        <div class="main-composer">
          <!-- 推荐问题行：位于输入框上方，与输入框间隔 16px，右侧换一批 -->
          <div v-if="followups.length" class="main-recs">
            <div class="main-recs__list">
              <button
                v-for="(rec, i) in followups"
                :key="i"
                type="button"
                class="main-recs__item"
                @click="onSend(rec)"
              >
                <IconSearch :size="14" />
                <span>{{ rec }}</span>
              </button>
            </div>
            <el-tooltip :content="t('welcome.refresh')" placement="top">
              <button
                type="button"
                class="main-recs__shuffle"
                :aria-label="t('welcome.refresh')"
                @click="shuffleFollowups"
              >
                <IconRefresh :size="16" />
              </button>
            </el-tooltip>
          </div>
          <!-- 报错兜底条：文字显示在输入框上方，底部 26px 钻进输入框后面 -->
          <div v-if="chatError" class="main-error">
            <ErrorAlert
              :error="chatError"
              @retry="retryAfterError"
              @dismiss="dismissError"
              @contact-admin="contactAdminAfterError"
              @relogin="reloginAfterError"
            />
          </div>
          <Composer
            class="main-composer__bar"
            :quote="quotedText"
            :disabled="awaitingApproval"
            :disabled-hint="t('composer.awaitApproval')"
            @send="onSend"
            @clear-quote="clearQuote"
          />
        </div>
      </template>
    </template>

    <template #panel>
      <FullDataPanel v-if="fullDataTarget" :data="fullDataTarget.data" @close="closeFullData" />
    </template>
  </WorkbenchShell>
</template>

<style scoped lang="scss">
/* 侧栏收起后，主区左上角的「展开导航」入口 */
.main-header {
  display: flex;
  align-items: center;
  height: 56px;
  padding: 0 12px;
  flex-shrink: 0;
}

.main-header__expand {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  color: var(--ads-text-1);
  background: none;
  border: none;
  border-radius: 50%; // icon 按钮 hover 底色圆形（全站统一）
  cursor: pointer;

  &:hover {
    background: var(--ads-fill-2);
  }
}

.main-scroll {
  position: relative; // 为右侧对话目录提供定位上下文
  flex: 1;
  overflow-y: auto;

  // 隐藏右侧滚动条（保留滚动能力）
  scrollbar-width: none; // Firefox
  -ms-overflow-style: none; // 旧 Edge/IE
  &::-webkit-scrollbar {
    width: 0;
    height: 0;
  }
}

/* 右侧对话快捷目录：绝对定位于内容区右侧、上下居中（相对 .workbench__main）；距右侧滚动条 8px */
.main-toc {
  position: absolute;
  top: 50%;
  right: 8px;
  transform: translateY(-50%);
  z-index: 5;
}

.main-scroll__flow {
  /* 对话区阅读宽度契约：阅读上限 800（见 interaction-design.md 2.2）；
     桌面与产物面板分栏时下限 420 由壳层保证，移动端不保留桌面最小宽度约束，故此处用 min() 防溢出 */
  width: min(100%, 800px);
  margin: 0 auto;
  padding: 24px;
}

/* 澄清态对话区：用户气泡与澄清卡片的纵向间距 */
.main-scroll__clarify {
  display: flex;
  flex-direction: column;
  gap: var(--ads-gap-turn);
}

.main-composer {
  padding: 12px 24px 20px;
  background: var(--ads-bg-white);
}

/* 输入框上方推荐问题行（与输入框间隔 16px，左列表 + 右换一批） */
.main-recs {
  display: flex;
  align-items: center;
  gap: 12px;
  width: min(100%, 800px);
  margin: 0 auto 16px; // 距输入框 16px
}

.main-recs__list {
  display: flex;
  flex: 1;
  flex-wrap: wrap;
  gap: 8px;
  min-width: 0;
}

.main-recs__item {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  max-width: 100%;
  padding: 7px 14px;
  font-size: 14px;
  color: var(--ads-text-2);
  background: var(--ads-bg-white);
  border: 1px solid var(--ads-border-2);
  border-radius: var(--ads-radius-pill);
  cursor: pointer;
  transition: background 0.15s;

  span {
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  svg {
    flex-shrink: 0;
    color: var(--ads-text-2);
  }

  &:hover {
    background: var(--ads-fill-2);
  }
}

.main-recs__shuffle {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  width: 36px;
  height: 36px;
  color: var(--ads-text-2);
  background: var(--ads-bg-white);
  border: 1px solid var(--ads-border-2);
  border-radius: 50%;
  cursor: pointer;
  transition: background 0.15s;

  &:hover {
    background: var(--ads-fill-2);
  }
}

.main-composer__bar {
  position: relative;
  z-index: 1; // 高于报错兜底条，使其视觉上钻进输入框后方
  width: min(100%, 800px);
  margin: 0 auto;
}

/* 报错兜底条：与输入框同宽对齐，置于输入框之上并在 z-index 上压在其后方 */
.main-error {
  position: relative;
  z-index: 0;
  width: min(100%, 800px);
  margin: 0 auto;
}
</style>
