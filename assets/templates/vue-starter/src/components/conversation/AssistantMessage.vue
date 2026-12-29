<script setup lang="ts">
import { computed, ref, watch, onMounted, onBeforeUnmount } from 'vue'
import { ElTooltip, ElMessage, ElDialog, ElCheckboxGroup, ElCheckbox, ElInput, ElButton } from 'element-plus'
import {
  IconThumbUp,
  IconThumbUpFill,
  IconThumbDown,
  IconThumbDownFill,
  IconCopy,
  IconQuote,
} from '@arco-design/web-vue/es/icon'
import type { AssistantMessage, Execution } from '@/types/conversation'
import { useAppConfig } from '@/data/scenarios'
import { useI18n } from '@/i18n'
import brandLogo from '@/assets/brand-logo.svg'
import ExecutionProcess from '@/components/process/ExecutionProcess.vue'
import ChartBlock from '@/components/artifact/ChartBlock.vue'
import DataResultBlock from '@/components/artifact/DataResultBlock.vue'
import ClarifyFormCard from '@/components/conversation/ClarifyFormCard.vue'
import ClarifyCard from '@/components/conversation/ClarifyCard.vue'
import ConfirmCard from '@/components/conversation/ConfirmCard.vue'
import type { Decision } from '@/types/conversation'

const props = defineProps<{
  message: AssistantMessage
  execution?: Execution
  running?: boolean
}>()
const emit = defineEmits<{
  (e: 'open-artifact', id: string): void
  (e: 'follow-up', text: string): void
  (e: 'clarify-submit', values: Record<string, unknown>): void
  (e: 'clarify-skip'): void
  /** 引用追问：把拉选的正文文本作为引用 */
  (e: 'quote', text: string): void
  /** 确认卡决定（确认 / 取消 / 稍后） */
  (e: 'confirm-decide', decision: Decision): void
}>()

const { t } = useI18n()
const config = useAppConfig()

/* ---------- 耗时（logo 右侧，间隔 16px）----------
 * 运行中：实时计时（mm:ss，从本条进入运行态起每秒 +1）。
 * 完成后：展示总耗时（如「1分36秒」）。
 *   - 由运行态切到完成态：冻结实际计时得到总耗时；
 *   - 加载即完成（历史/预置剧本直接渲染）：由 thinkingSeconds 或正文长度推出稳定演示值。
 * duration 同时下传给 ExecutionProcess 的折叠头。 */
function pad(n: number): string {
  return String(n).padStart(2, '0')
}

// 把秒数格式化为中文总耗时：<60s → 「12秒」；≥60s → 「1分36秒」
function formatTotal(secs: number): string {
  const s = Math.max(0, Math.round(secs))
  if (s < 60) return `${s}秒`
  return `${Math.floor(s / 60)}分${pad(s % 60)}秒`
}

// 把秒数格式化为实时计时 mm:ss
function formatClock(secs: number): string {
  const s = Math.max(0, Math.floor(secs))
  return `${pad(Math.floor(s / 60))}:${pad(s % 60)}`
}

// 该条消息进入运行态的起始时刻；经过的秒数
const startedAt = ref<number>(Date.now())
const elapsedSec = ref(0)
let timer: ReturnType<typeof setInterval> | null = null

function startTimer() {
  startedAt.value = Date.now()
  elapsedSec.value = 0
  stopTimer()
  timer = setInterval(() => {
    elapsedSec.value = (Date.now() - startedAt.value) / 1000
  }, 500)
}
function stopTimer() {
  if (timer) {
    clearInterval(timer)
    timer = null
  }
}

// 完成态下冻结的总耗时（秒）；null 表示用 thinkingSeconds 推导（非真实运行过来的场景）
const frozenTotal = ref<number | null>(null)

// 非运行场景（历史/预置剧本直接渲染）的稳定演示耗时
const fallbackTotal = computed(
  () => props.message.thinkingSeconds ?? 1.8 + (props.message.content.length % 30) / 10,
)

onMounted(() => {
  if (props.running) startTimer()
})
onBeforeUnmount(stopTimer)

// running 态切换：进入运行 → 开始计时；运行结束 → 冻结实际耗时
watch(
  () => props.running,
  (run, prev) => {
    if (run) {
      startTimer()
      frozenTotal.value = null
    } else {
      stopTimer()
      // 由运行态切过来才用真实计时；否则（一上来就是完成态）用 fallback
      frozenTotal.value = prev ? elapsedSec.value : null
    }
  },
)

// 下传给 ExecutionProcess 折叠头的耗时文案：运行中实时计时，完成后总耗时
const durationText = computed(() => {
  if (props.running) return formatClock(elapsedSec.value)
  const total = frozenTotal.value ?? fallbackTotal.value
  return formatTotal(total)
})

/* ---------- 引用追问：拉选正文文字 → 选区上方浮出「引用追问」胶囊 ---------- */
const rootRef = ref<HTMLElement | null>(null)
const quoteBtn = ref<{ visible: boolean; top: number; left: number; text: string }>({
  visible: false,
  top: 0,
  left: 0,
  text: '',
})

// 拉选结束（mouseup）：若选区非空且落在本条消息的正文区内，则在选区上方显示胶囊
function onBodyMouseUp() {
  const sel = window.getSelection()
  const text = sel?.toString().trim() ?? ''
  if (!text || !sel || sel.rangeCount === 0 || !rootRef.value) {
    quoteBtn.value.visible = false
    return
  }
  // 选区必须落在本组件内
  const range = sel.getRangeAt(0)
  if (!rootRef.value.contains(range.commonAncestorContainer)) {
    quoteBtn.value.visible = false
    return
  }
  const rect = range.getBoundingClientRect()
  const rootRect = rootRef.value.getBoundingClientRect()
  // 相对组件定位：选区水平中点、上边缘上方
  quoteBtn.value = {
    visible: true,
    top: rect.top - rootRect.top - 40, // 胶囊高 32 + 8 间距
    left: rect.left - rootRect.left + rect.width / 2,
    text,
  }
}

// 点击「引用追问」：抛出引用文本，收起胶囊并清空选区
function onQuote() {
  emit('quote', quoteBtn.value.text)
  quoteBtn.value.visible = false
  window.getSelection()?.removeAllRanges()
}

// 点击别处 / 滚动时收起胶囊
function hideQuoteBtn() {
  quoteBtn.value.visible = false
}
if (typeof window !== 'undefined') {
  window.addEventListener('scroll', hideQuoteBtn, true)
}
onBeforeUnmount(() => {
  if (typeof window !== 'undefined') window.removeEventListener('scroll', hideQuoteBtn, true)
})

// 点赞/点踩互斥状态
const feedbackState = ref<'like' | 'dislike' | null>(null)

function onLike() {
  feedbackState.value = feedbackState.value === 'like' ? null : 'like'
  if (feedbackState.value === 'like') ElMessage.success(t('message.like'))
}
function onDislike() {
  const next = feedbackState.value === 'dislike' ? null : 'dislike'
  feedbackState.value = next
  // 点踩：切换 icon + 变色，同时弹出反馈弹窗（取消点踩时不弹）
  if (next === 'dislike') openFeedback()
}
async function onCopy() {
  // 复制正文纯文本：去掉常见 markdown 标记
  const text = props.message.content
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/\*\*(.+?)\*\*/g, '$1')
    .replace(/`([^`]+?)`/g, '$1')
    .replace(/^\s*[-*]\s+/gm, '• ')
  try {
    await navigator.clipboard.writeText(text)
    ElMessage.success(t('message.copy'))
  } catch {
    ElMessage.success(t('message.copy'))
  }
}
/* ---------- 反馈弹窗 ---------- */
const feedbackVisible = ref(false)
const feedbackCats = ref<string[]>([])
const feedbackText = ref('')

// 问题分类选项（对标附图：单行 5 项）
const feedbackCategories = [
  'feedback.cat.feature',
  'feedback.cat.model',
  'feedback.cat.data',
  'feedback.cat.content',
  'feedback.cat.demand',
] as const

function openFeedback() {
  feedbackCats.value = []
  feedbackText.value = ''
  feedbackVisible.value = true
}

function submitFeedback() {
  feedbackVisible.value = false
  ElMessage.success(t('feedback.done'))
}

/* ---------- 轻量 Markdown 渲染 ----------
 * 数据回显内容是 markdown，这里做一个无依赖的子集渲染：
 * 标题 # ~ ######、无序列表 - / *、有序列表 1.、**加粗**、*斜体*、`行内代码`、
 * [链接](url)、分割线 ---、段落与换行。先转义 HTML 再按行解析，避免 XSS。*/
function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
}

// 行内标记：加粗 / 斜体 / 行内代码 / 链接
function renderInline(s: string): string {
  return s
    .replace(/`([^`]+?)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+?)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[^*])\*([^*\n]+?)\*(?!\*)/g, '$1<em>$2</em>')
    .replace(/\[([^\]]+?)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>')
}

const renderedContent = computed(() => {
  const lines = escapeHtml(props.message.content).split('\n')
  const html: string[] = []
  let listType: 'ul' | 'ol' | null = null

  const closeList = () => {
    if (listType) {
      html.push(`</${listType}>`)
      listType = null
    }
  }

  for (const raw of lines) {
    const line = raw.trimEnd()
    // 空行：结束列表、作为段落分隔
    if (!line.trim()) {
      closeList()
      continue
    }
    // 分割线
    if (/^---+$/.test(line.trim())) {
      closeList()
      html.push('<hr>')
      continue
    }
    // 标题 #..######
    const h = line.match(/^(#{1,6})\s+(.*)$/)
    if (h) {
      closeList()
      const level = h[1].length
      html.push(`<h${level}>${renderInline(h[2])}</h${level}>`)
      continue
    }
    // 有序列表 1. / 1)
    const ol = line.match(/^\s*\d+[.)]\s+(.*)$/)
    if (ol) {
      if (listType !== 'ol') {
        closeList()
        html.push('<ol>')
        listType = 'ol'
      }
      html.push(`<li>${renderInline(ol[1])}</li>`)
      continue
    }
    // 无序列表 - / *
    const ul = line.match(/^\s*[-*]\s+(.*)$/)
    if (ul) {
      if (listType !== 'ul') {
        closeList()
        html.push('<ul>')
        listType = 'ul'
      }
      html.push(`<li>${renderInline(ul[1])}</li>`)
      continue
    }
    // 普通段落
    closeList()
    html.push(`<p>${renderInline(line)}</p>`)
  }
  closeList()
  return html.join('')
})
</script>

<template>
  <div ref="rootRef" class="assistant-message" @mouseup="onBodyMouseUp">
    <!-- 引用追问浮层：拉选正文后显示在选区上方（PillButton 青绿胶囊）-->
    <button
      v-if="quoteBtn.visible"
      type="button"
      class="assistant-message__quote-btn"
      :style="{ top: `${quoteBtn.top}px`, left: `${quoteBtn.left}px` }"
      @mousedown.prevent
      @click="onQuote"
    >
      <IconQuote :size="14" />
      <span>{{ t('message.quote') }}</span>
    </button>

    <!-- 身份开场：logo + 名称 -->
    <div class="assistant-message__identity">
      <img class="assistant-message__avatar" :src="brandLogo" alt="" aria-hidden="true" />
      <span class="assistant-message__name">{{ config.agentName }}</span>
    </div>

    <!-- 执行过程 -->
    <ExecutionProcess
      v-if="execution"
      class="assistant-message__exec"
      :execution="execution"
      :running="running"
      :duration="durationText"
      @open-artifact="emit('open-artifact', $event)"
    />

    <!-- 正在回复中（无执行过程时的兜底打字指示）：有 execution 时由其 shimmer 头承载运行态 -->
    <div v-if="running && !execution" class="assistant-message__typing" aria-live="polite">
      <span class="assistant-message__typing-dots" aria-hidden="true">
        <i></i><i></i><i></i>
      </span>
      <span class="assistant-message__typing-text">{{ t('message.replying') }}</span>
    </div>

    <!-- 已完成：正文（结论） -->
    <div v-if="!running" class="assistant-message__body" v-html="renderedContent" />

    <!-- 对话内图表产物 -->
    <div v-if="!running && message.inlineCharts?.length" class="assistant-message__charts">
      <ChartBlock v-for="(c, i) in message.inlineCharts" :key="i" :spec="c" />
    </div>

    <!-- 数据结果块（表格 + 多类型图表，7.2.4） -->
    <DataResultBlock v-if="!running && message.dataResult" class="assistant-message__data" :data="message.dataResult" />

    <!-- 产物：暂无该概念，已隐藏（Deliverable 数据结构保留，恢复时重新渲染即可）-->

    <!-- 原因摘要（对标 hiinsight-demo 的「原因摘要」分节） -->
    <template v-if="!running && message.reasons?.length">
      <div class="assistant-message__sec-title">
        <span class="assistant-message__sec-bar assistant-message__sec-bar--warn" />
        原因摘要
      </div>
      <ul class="assistant-message__list">
        <li v-for="(r, i) in message.reasons" :key="i">{{ r }}</li>
      </ul>
    </template>

    <!-- 推荐动作（对标 hiinsight-demo 的「推荐动作」分节） -->
    <template v-if="!running && message.recommendedActions?.length">
      <div class="assistant-message__sec-title">
        <span class="assistant-message__sec-bar assistant-message__sec-bar--success" />
        推荐动作
      </div>
      <ol class="assistant-message__list">
        <li v-for="(a, i) in message.recommendedActions" :key="i">{{ a }}</li>
      </ol>
    </template>

    <!-- 澄清表单 -->
    <ClarifyFormCard
      v-if="!running && message.clarify"
      class="assistant-message__card"
      :form="message.clarify"
      @submit="emit('clarify-submit', $event)"
      @skip="emit('clarify-skip')"
    />

    <!-- 单指标口径澄清卡（内联在回复里，仅用于演示展示结束态；无 preset 时才可交互）-->
    <ClarifyCard
      v-if="!running && message.metricClarify"
      class="assistant-message__card"
      :card="message.metricClarify"
    />

    <!-- 高风险强确认卡 + 决定后的结果回写 -->
    <ConfirmCard
      v-if="!running && message.confirm"
      class="assistant-message__card"
      :data="message.confirm"
      :decision="message.decision"
      @decide="emit('confirm-decide', $event)"
    />
    <p
      v-if="!running && message.decision && message.approvalOutcomes"
      class="assistant-message__outcome"
      role="status"
    >
      {{ message.approvalOutcomes[message.decision] }}
    </p>
    <!-- 底部：AI 生成声明 + 反馈操作（运行中不显示）-->
    <div v-if="!running" class="assistant-message__footer">
      <p class="assistant-message__ai-note">{{ t('message.aiGenerated') }}</p>
      <div class="assistant-message__actions">
        <el-tooltip :content="t('message.like')" placement="top">
          <button
            type="button"
            class="assistant-message__action"
            :class="{ 'assistant-message__action--like-active': feedbackState === 'like' }"
            :aria-label="t('message.like')"
            @click="onLike"
          >
            <IconThumbUpFill v-if="feedbackState === 'like'" :size="16" />
            <IconThumbUp v-else :size="16" />
          </button>
        </el-tooltip>
        <el-tooltip :content="t('message.dislike')" placement="top">
          <button
            type="button"
            class="assistant-message__action"
            :class="{ 'assistant-message__action--dislike-active': feedbackState === 'dislike' }"
            :aria-label="t('message.dislike')"
            @click="onDislike"
          >
            <IconThumbDownFill v-if="feedbackState === 'dislike'" :size="16" />
            <IconThumbDown v-else :size="16" />
          </button>
        </el-tooltip>
        <el-tooltip :content="t('message.copy')" placement="top">
          <button type="button" class="assistant-message__action" :aria-label="t('message.copy')" @click="onCopy">
            <IconCopy :size="16" />
          </button>
        </el-tooltip>
      </div>
    </div>

    <!-- 反馈弹窗（对标 Figma 70:31633） -->
    <el-dialog
      v-model="feedbackVisible"
      :title="t('feedback.title')"
      width="600"
      align-center
      class="feedback-dialog"
    >
      <el-checkbox-group v-model="feedbackCats" class="feedback-dialog__cats">
        <el-checkbox v-for="cat in feedbackCategories" :key="cat" :value="cat" :label="t(cat)" />
      </el-checkbox-group>
      <el-input
        v-model="feedbackText"
        type="textarea"
        class="feedback-dialog__text"
        :rows="6"
        resize="none"
        :placeholder="t('feedback.placeholder')"
      />
      <template #footer>
        <el-button @click="feedbackVisible = false">{{ t('feedback.cancel') }}</el-button>
        <el-button type="primary" @click="submitFeedback">{{ t('feedback.submit') }}</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<style scoped lang="scss">
.assistant-message__outcome {
  margin: 12px 0 0;
  font-size: 14px;
  line-height: 22px;
  color: var(--ads-text-1);
}
.assistant-message {
  position: relative; // 为引用追问浮层提供定位上下文
  display: flex;
  flex-direction: column;
}

/* 引用追问胶囊（PillButton）：青绿底白字，绝对定位于选区上方 */
.assistant-message__quote-btn {
  position: absolute;
  z-index: 20;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 32px;
  padding: 0 14px;
  transform: translateX(-50%); // 水平居中到选区中点
  font-size: 13px;
  font-weight: 500;
  color: var(--ads-on-primary);
  background: var(--ads-primary);
  border: none;
  border-radius: var(--ads-radius-pill);
  box-shadow: var(--ads-shadow-2);
  cursor: pointer;
  white-space: nowrap;
  transition: background 0.15s;

  &:hover {
    background: color-mix(in oklab, var(--ads-primary) 85%, #000);
  }

  .arco-icon {
    color: var(--ads-on-primary);
  }
}

.assistant-message__identity {
  display: flex;
  align-items: center;
  gap: 4px; // logo 与名称间距 4px
  margin-bottom: var(--ads-gap-identity);
}

.assistant-message__avatar {
  width: 28px;
  height: 28px;
  flex-shrink: 0;
  object-fit: contain;
}

.assistant-message__name {
  font-size: 14px;
  font-weight: 600;
  color: var(--ads-text-1);
}

.assistant-message__exec {
  margin-bottom: var(--ads-gap-exec);
}

.assistant-message__body {
  font-size: 14px;
  line-height: 22px;
  color: var(--ads-text-1);

  // —— Markdown 渲染样式 ——
  :deep(p) {
    margin: 0 0 8px;

    &:last-child {
      margin-bottom: 0;
    }
  }

  :deep(strong) {
    font-weight: 600;
  }

  :deep(em) {
    font-style: italic;
  }

  :deep(h1),
  :deep(h2),
  :deep(h3),
  :deep(h4),
  :deep(h5),
  :deep(h6) {
    margin: 14px 0 6px;
    font-weight: 600;
    line-height: 1.4;
    color: var(--ads-text-1);

    &:first-child {
      margin-top: 0;
    }
  }

  :deep(h1) {
    font-size: 18px;
  }
  :deep(h2) {
    font-size: 16px;
  }
  :deep(h3) {
    font-size: 15px;
  }
  :deep(h4),
  :deep(h5),
  :deep(h6) {
    font-size: 14px;
  }

  :deep(ul),
  :deep(ol) {
    margin: 6px 0 8px;
    padding-left: 20px;

    li {
      margin: 3px 0;
    }
  }

  :deep(code) {
    padding: 1px 5px;
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 13px;
    color: var(--ads-primary-active);
    background: var(--ads-fill-2);
    border-radius: 4px;
  }

  :deep(a) {
    color: var(--ads-primary);
    text-decoration: none;

    &:hover {
      text-decoration: underline;
    }
  }

  :deep(hr) {
    margin: 12px 0;
    border: none;
    border-top: 1px solid var(--ads-border-2);
  }
}

/* 正在回复中：打字动画 + 文案 */
.assistant-message__typing {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 14px;
  line-height: 22px;
  color: var(--ads-text-3);
}

.assistant-message__typing-dots {
  display: inline-flex;
  align-items: center;
  gap: 4px;

  i {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: var(--ads-primary);
    opacity: 0.4;
    animation: typing-bounce 1.2s infinite ease-in-out;

    &:nth-child(2) {
      animation-delay: 0.2s;
    }
    &:nth-child(3) {
      animation-delay: 0.4s;
    }
  }
}

@keyframes typing-bounce {
  0%,
  60%,
  100% {
    opacity: 0.4;
    transform: translateY(0);
  }
  30% {
    opacity: 1;
    transform: translateY(-3px);
  }
}

.assistant-message__charts {
  margin-top: 12px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.assistant-message__data {
  margin-top: 12px;
}

/* 分节小标题（原因摘要 / 推荐动作），对标 hiinsight-demo 的 sec-title mini */
.assistant-message__sec-title {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 16px 0 6px;
  font-size: 13px;
  font-weight: 600;
  color: var(--ads-text-1);
}

.assistant-message__sec-bar {
  width: 4px;
  height: 14px;
  border-radius: 4px;
  background: var(--ads-primary);

  &--warn {
    background: var(--ads-warning);
  }

  &--success {
    background: var(--ads-success);
  }
}

/* 分节列表（原因 ul / 动作 ol） */
.assistant-message__list {
  margin: 0;
  padding-left: 18px;
  font-size: 14px;
  line-height: 22px;
  color: var(--ads-text-1);

  li {
    margin: 3px 0;
  }
}

.assistant-message__artifacts {
  margin-top: 12px;
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.assistant-message__artifact-link {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 8px 12px;
  font-size: 13px;
  color: var(--ads-text-1);
  background: var(--ads-fill-1);
  border: 1px solid var(--ads-border-2);
  border-radius: var(--ads-radius-base);
  cursor: pointer;

  &:hover {
    border-color: var(--ads-primary);
    color: var(--ads-primary-active);
  }
}

.assistant-message__card {
  margin-top: 12px;
}

/* 反馈弹窗（对标附图：单行分类 + 大文本域） */
.feedback-dialog__cats {
  display: flex;
  flex-wrap: wrap; // 宽度不足时自动换行，避免选项被截断
  gap: 12px 20px; // 行距 12 / 列距 20
  margin-bottom: 16px;
}

.feedback-dialog__text {
  width: 100%;

  // 输入后的正文文字色值 text-1（规范一致）
  :deep(.el-textarea__inner) {
    color: var(--ads-text-1);
  }
}

/* 底部：AI 生成声明 + 反馈操作 */
.assistant-message__footer {
  margin-top: 12px;
}

.assistant-message__ai-note {
  margin: 0;
  font-size: 12px;
  color: var(--ads-text-3); // AI 生成声明用 text-3
}

.assistant-message__actions {
  display: flex;
  align-items: center;
  gap: 2px;
  margin-top: 4px;
}

.assistant-message__action {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  color: var(--ads-text-3);
  background: none;
  border: none;
  border-radius: 50%; // icon 按钮 hover 底色圆形（全站统一）
  cursor: pointer;
  transition: background 0.15s, color 0.15s;

  &:hover {
    color: var(--ads-text-2);
    background: var(--ads-fill-2);
  }

  // 点赞选中：fill 图标 + primary-6 图标色（背景透明）
  &--like-active {
    color: var(--ads-primary); // primary-6

    &:hover {
      color: var(--ads-primary);
      background: none;
    }
  }

  // 点踩选中：fill 图标 + fill-3 图标色（背景透明）
  &--dislike-active {
    color: var(--ads-fill-3);

    &:hover {
      color: var(--ads-fill-3);
      background: none;
    }
  }
}
</style>

<!-- 非 scoped：ElDialog teleport 到 body，样式需对标 HTML 规范（12px 圆角 + shadow-3） -->
<style lang="scss">
/* 反馈弹窗：弹窗外壳（标题/关闭/圆角/阴影/内边距）全走全局 dialog 规范，
   这里只保留反馈特有的问题分类复选框样式。 */
.feedback-dialog.el-dialog {
  // 问题分类复选框：未选描边灰色，选中为青绿填充 + 青绿描边，16px 盒 + 4px 圆角
  .feedback-dialog__cats .el-checkbox__inner {
    width: 16px;
    height: 16px;
    border-radius: 4px;
    border-color: var(--ads-border-3);
  }

  // 选中态：描边改为品牌色（与填充色一致）
  .feedback-dialog__cats .el-checkbox.is-checked .el-checkbox__inner {
    background: var(--ads-primary);
    border-color: var(--ads-primary);
  }

  .feedback-dialog__cats .el-checkbox {
    height: auto; // 取消 Element 固定高度，随内容自适应
    margin-right: 0; // 间距交给 flex gap 控制
    gap: 6px; // 勾选框与文字间距

    .el-checkbox__label {
      padding-left: 6px;
      font-size: 14px;
      font-weight: 400; // 常规粗细（选中态也不加粗）
      color: var(--ads-text-1);
      white-space: nowrap; // 单个选项文字不折行，整体靠容器 flex-wrap 换行
    }
  }
}
</style>
