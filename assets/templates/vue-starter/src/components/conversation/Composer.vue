<script setup lang="ts">
import { ref, computed, watch, nextTick, useTemplateRef, type Component } from 'vue'
import { ElInput, ElMessage, ElPopover } from 'element-plus'
import {
  IconPlus,
  IconStop,
  IconClose,
  IconFile,
  IconFileImage,
  IconFileVideo,
  IconFileAudio,
  IconFilePdf,
  IconUpload,
  IconFolder,
  IconRight,
} from '@arco-design/web-vue/es/icon'
import { useAppConfig } from '@/data/scenarios'
import { useI18n } from '@/i18n'
import type { UserAttachment } from '@/types/conversation'

const props = defineProps<{ 
  disabled?: boolean
  disabledHint?: string
  loading?: boolean // AI 思考/加载状态
  quote?: string | null // 引用追问：被引用的 AI 回复文本
  defaultRows?: number // 默认展示的行高（如首页新建对话默认 2 行），未填则按单行
}>()
const emit = defineEmits<{ 
  (e: 'send', text: string, files?: UserAttachment[]): void
  (e: 'stop'): void // 新增：暂停/停止事件
  (e: 'clear-quote'): void // 删除引用
}>()

const { t } = useI18n()
const config = useAppConfig()
const text = ref('')
const inputRef = useTemplateRef<InstanceType<typeof ElInput>>('inputRef')

// 单行内容高度 = line-height 22px（textarea 内层 padding 上下各 6px 由 scrollHeight 之外计入）
const LINE_HEIGHT = 22

// 内容实际占用 > 1 行时为 true（含自动换行），由 measureMultiline 测量写入
const measuredMultiline = ref(false)

// 默认行数 > 1（如首页新建对话默认 2 行）：即使为空也使用多行布局（输入在上、工具栏在下）
const forcedMultiline = computed(() => (props.defaultRows ?? 1) > 1)

// 是否按多行布局渲染：测量为多行、配置了默认多行，或已选附件
// （有附件时必须切「输入在上、工具栏在下」，否则只能在 + 旁边的窄条里打字）
const isMultiline = computed(
  () => measuredMultiline.value || forcedMultiline.value || attachments.value.length > 0,
)

// 输入框最小行数：默认行数优先，否则 1 行
const minRows = computed(() => Math.max(1, props.defaultRows ?? 1))

/**
 * 用独立镜像元素测量内容行数，完全不依赖 Element Plus 的 autosize。
 * 关键：镜像宽度统一取「单行布局下 textarea 的可用宽度」，保证判断基准唯一、不抖动。
 */
function measureMultiline() {
  const textarea = inputRef.value?.$el?.querySelector('textarea') as HTMLTextAreaElement | undefined
  if (!textarea) return
  if (!text.value) {
    measuredMultiline.value = false
    return
  }

  // 单行布局下 textarea 的内容宽度：
  // 当前若已是多行（满宽），需减去左右按钮占位（+ 按钮 32 + 发送 32 + gap 8*2 = 80）还原窄宽
  const cs = getComputedStyle(textarea)
  const paddingX =
    parseFloat(cs.paddingLeft || '0') + parseFloat(cs.paddingRight || '0')
  let contentWidth = textarea.clientWidth - paddingX
  if (isMultiline.value) {
    contentWidth -= 80 // 还原到单行布局（左右按钮 + gap）占位宽度
  }
  if (contentWidth <= 0) return

  // 镜像元素：与 textarea 同字体/行高/换行规则，仅用于测高
  const mirror = document.createElement('div')
  mirror.style.position = 'absolute'
  mirror.style.visibility = 'hidden'
  mirror.style.zIndex = '-9999'
  mirror.style.top = '0'
  mirror.style.left = '0'
  mirror.style.width = `${contentWidth}px`
  mirror.style.font = cs.font
  mirror.style.lineHeight = cs.lineHeight
  mirror.style.letterSpacing = cs.letterSpacing
  mirror.style.whiteSpace = 'pre-wrap'
  mirror.style.wordBreak = 'break-word'
  mirror.style.overflowWrap = 'break-word'
  mirror.style.boxSizing = 'content-box'
  // 末尾加占位符，确保以换行符结尾时也能正确计高
  mirror.textContent = text.value + '\u200b'

  document.body.appendChild(mirror)
  const contentHeight = mirror.scrollHeight
  document.body.removeChild(mirror)

  // 内容高度超过 1.5 行即判定为多行（容差避免临界抖动）
  measuredMultiline.value = contentHeight > LINE_HEIGHT * 1.5
}

// 监听输入内容变化，nextTick 后测量（镜像法与 autosize 时机无关，单次即可）
watch(text, async () => {
  await nextTick()
  measureMultiline()
})

// 计算是否可以发送（有内容且未禁用；loading 状态下也可以点击用于暂停）
const canSend = computed(() => {
  if (props.loading) return true // loading 时可以点击暂停
  return !!text.value.trim() && !props.disabled
})

// 计算按钮状态类名
const sendButtonClass = computed(() => {
  if (props.loading) return 'composer__send--loading'
  if (canSend.value) return 'composer__send--active'
  return ''
})

function send() {
  // loading 状态：点击触发停止事件
  if (props.loading) {
    emit('stop')
    return
  }
  
  // 正常发送
  const value = text.value.trim()
  if (!value || props.disabled) return
  // 随消息带上已选文件（仅保留展示所需字段），发送后清空输入框内的附件
  const files: UserAttachment[] = attachments.value.map((a) => ({
    name: a.name,
    typeLabel: a.typeLabel,
    sizeLabel: a.sizeLabel,
  }))
  emit('send', value, files.length ? files : undefined)
  text.value = ''
  attachments.value = []
  measuredMultiline.value = false // 发送后重置测量态（配置了默认多行的仍保持多行布局）
}

/* ---------- 文件上传 ---------- */
interface Attachment {
  name: string // 文件名
  typeLabel: string // 类型标签（GIF / HTML / PDF…）
  sizeLabel: string // 大小标签（4.8 MB）
  icon: Component // 文件类型图标
}

const fileInputRef = ref<HTMLInputElement | null>(null)
const attachments = ref<Attachment[]>([])

/* ---------- + 菜单（本地上传 / 文件库）---------- */
const addMenuOpen = ref(false)
// 文件库二级飞出方向：true = 向上延伸（下方空间不足时，如对话态输入框在底部）
const flyoutUp = ref(false)

// 悬浮「文件库」时按可用空间决定飞出方向：预估飞出高度，若下方放不下则向上
function onLibraryHover(e: MouseEvent) {
  const anchor = (e.currentTarget as HTMLElement).getBoundingClientRect()
  // 飞出高度 ≈ 文件项数 × 40 + 上下内边距 12
  const flyoutHeight = libraryFiles.length * 40 + 12
  const spaceBelow = window.innerHeight - anchor.top
  // 顶部对齐时飞出从 anchor.top 往下延伸；下方不足则改为底部对齐（向上延伸）
  flyoutUp.value = spaceBelow < flyoutHeight + 16
}

// 文件库：已上传文件（原型用 mock）
interface LibraryFile {
  name: string
  typeLabel: string
  sizeLabel: string
  icon: Component
}
const libraryFiles: LibraryFile[] = [
  { name: '项目周报模板.xlsx', typeLabel: 'XLSX', sizeLabel: '86 KB', icon: IconFile },
  { name: '2026Q3 投放数据.csv', typeLabel: 'CSV', sizeLabel: '512 KB', icon: IconFile },
  { name: '各系列 ROI 明细.xlsx', typeLabel: 'XLSX', sizeLabel: '1.2 MB', icon: IconFile },
  { name: '关键词花费导出.csv', typeLabel: 'CSV', sizeLabel: '348 KB', icon: IconFile },
]

// 点击「本地上传」：关菜单 + 调起系统文件选择
function onPickLocal() {
  addMenuOpen.value = false
  if (props.disabled) return
  fileInputRef.value?.click()
}

// 从文件库选择一个文件：加入附件（遵守数量上限，不重复）
function onPickLibrary(file: LibraryFile) {
  addMenuOpen.value = false
  if (props.disabled) return
  if (attachments.value.length >= MAX_ATTACHMENTS) {
    ElMessage.warning(t('composer.uploadLimit'))
    return
  }
  if (attachments.value.some((a) => a.name === file.name)) return
  attachments.value.push({
    name: file.name,
    typeLabel: file.typeLabel,
    sizeLabel: file.sizeLabel,
    icon: file.icon,
  })
}

// 文件大小格式化：B / KB / MB
function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`
}

// 从文件名取类型标签（扩展名大写），无扩展名时回退到 MIME 大类
function getTypeLabel(file: File): string {
  const dot = file.name.lastIndexOf('.')
  if (dot > -1 && dot < file.name.length - 1) {
    return file.name.slice(dot + 1).toUpperCase()
  }
  return (file.type.split('/')[1] || file.type || 'FILE').toUpperCase()
}

// 按 MIME 大类选图标
function getFileIcon(file: File): Component {
  const mime = file.type
  if (mime.startsWith('image/')) return IconFileImage
  if (mime.startsWith('video/')) return IconFileVideo
  if (mime.startsWith('audio/')) return IconFileAudio
  if (mime === 'application/pdf') return IconFilePdf
  return IconFile
}

// 单次最多同时上传的文件数
const MAX_ATTACHMENTS = 3

// 允许的文件类型：xlsx、csv
const ACCEPT_EXT = ['xlsx', 'csv']
const ACCEPT_MIME = [
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', // xlsx
  'text/csv',
  'application/csv',
  'application/vnd.ms-excel', // 部分系统 csv/xls 回退
]
// 单文件大小上限：20MB
const MAX_FILE_SIZE = 20 * 1024 * 1024

// 校验单个文件：类型 / 大小。返回 null 表示通过，否则返回错误 toast key
function validateFile(file: File): 'composer.uploadType' | 'composer.uploadSize' | null {
  const dot = file.name.lastIndexOf('.')
  const ext = dot > -1 ? file.name.slice(dot + 1).toLowerCase() : ''
  const typeOk = ACCEPT_EXT.includes(ext) || (!!file.type && ACCEPT_MIME.includes(file.type))
  if (!typeOk) return 'composer.uploadType'
  if (file.size > MAX_FILE_SIZE) return 'composer.uploadSize'
  return null
}

// 选择文件后收集到 attachments（校验类型/大小 + 单次最多 3 个）
function onFileChange(e: Event) {
  const input = e.target as HTMLInputElement
  if (!input.files) return
  const incoming = Array.from(input.files)

  // 1) 逐个校验类型与大小，任一不符即 toast 并整体中止（不入队）
  let typeError = false
  let sizeError = false
  for (const file of incoming) {
    const err = validateFile(file)
    if (err === 'composer.uploadType') typeError = true
    else if (err === 'composer.uploadSize') sizeError = true
  }
  // 类型错误优先提示；其次大小错误
  if (typeError) {
    ElMessage.warning(t('composer.uploadType'))
    input.value = ''
    return
  }
  if (sizeError) {
    ElMessage.warning(t('composer.uploadSize'))
    input.value = ''
    return
  }

  // 2) 数量限制
  const remaining = MAX_ATTACHMENTS - attachments.value.length
  if (remaining <= 0) {
    ElMessage.warning(t('composer.uploadLimit'))
    input.value = ''
    return
  }

  for (const file of incoming.slice(0, remaining)) {
    attachments.value.push({
      name: file.name,
      typeLabel: getTypeLabel(file),
      sizeLabel: formatSize(file.size),
      icon: getFileIcon(file),
    })
  }

  // 本次选择的文件超过剩余额度 → 提示
  if (incoming.length > remaining) {
    ElMessage.warning(t('composer.uploadLimit'))
  }

  input.value = '' // 清空以便重复选同一文件
}

// 移除已选附件
function removeAttachment(index: number) {
  attachments.value.splice(index, 1)
}
</script>

<template>
  <div class="composer">
    <p v-if="disabled && disabledHint" class="composer__hint" role="status">{{ disabledHint }}</p>

    <!-- 隐藏的文件选择 input（由 + 按钮调起系统文件选择器） -->
    <input
      ref="fileInputRef"
      type="file"
      class="composer__file-input"
      accept=".xlsx,.csv"
      multiple
      @change="onFileChange"
    />

    <div
      class="composer__bar"
      :class="{
        'composer__bar--disabled': disabled,
        'composer__bar--multiline': isMultiline,
        'composer__bar--has-attachments': attachments.length > 0 || !!quote,
      }"
    >
      <!-- 引用追问条：输入框内上方灰色条（左竖线 + 引用文本单行省略 + 右 ✕ 删除）-->
      <div v-if="quote" class="composer__quote">
        <span class="composer__quote-bar" aria-hidden="true" />
        <span class="composer__quote-text">{{ quote }}</span>
        <button
          type="button"
          class="composer__quote-remove"
          :aria-label="t('composer.clearQuote')"
          @click="emit('clear-quote')"
        >
          <IconClose :size="14" />
        </button>
      </div>

      <!-- 已选附件列表（输入框内上方，距上/左/右 8px） -->
      <div v-if="attachments.length" class="composer__attachments">
        <div v-for="(file, i) in attachments" :key="i" class="composer__file-card">
          <span class="composer__file-icon">
            <component :is="file.icon" :size="20" />
          </span>
          <span class="composer__file-info">
            <span class="composer__file-name">{{ file.name }}</span>
            <span class="composer__file-meta">{{ file.typeLabel }} · {{ file.sizeLabel }}</span>
          </span>
          <button
            type="button"
            class="composer__file-remove"
            :aria-label="`移除 ${file.name}`"
            @click="removeAttachment(i)"
          >
            <IconClose :size="14" />
          </button>
        </div>
      </div>

      <!-- 输入行：单行横向 / 多行垂直 -->
      <div class="composer__row">
        <!-- 单行：+ 在左侧（点击弹出：本地上传 / 文件库）-->
      <el-popover
        v-if="!isMultiline"
        v-model:visible="addMenuOpen"
        placement="top-start"
        trigger="click"
        :width="200"
        :show-arrow="false"
        :offset="8"
        popper-class="composer-add-popper"
        :disabled="disabled"
      >
        <template #reference>
          <button type="button" class="composer__add" :aria-label="t('composer.add')" :disabled="disabled">
            <IconPlus :size="16" :stroke-width="4" />
          </button>
        </template>
        <!-- 菜单内容 -->
        <div class="add-menu">
          <button type="button" class="add-menu__item" @click="onPickLocal">
            <IconUpload :size="16" class="add-menu__icon" />
            <span class="add-menu__label">{{ t('composer.local') }}</span>
          </button>
          <div class="add-menu__sub" @mouseenter="onLibraryHover">
            <button type="button" class="add-menu__item">
              <IconFolder :size="16" class="add-menu__icon" />
              <span class="add-menu__label">{{ t('composer.library') }}</span>
              <IconRight :size="14" class="add-menu__arrow" />
            </button>
            <!-- 文件库二级飞出菜单：按可用空间向下 / 向上延伸 -->
            <div class="add-menu__flyout" :class="{ 'add-menu__flyout--up': flyoutUp }">
              <button
                v-for="f in libraryFiles"
                :key="f.name"
                type="button"
                class="add-menu__file"
                :title="f.name"
                @click="onPickLibrary(f)"
              >
                <component :is="f.icon" :size="16" class="add-menu__icon" />
                <span class="add-menu__file-name">{{ f.name }}</span>
              </button>
            </div>
          </div>
        </div>
      </el-popover>

      <el-input
        ref="inputRef"
        v-model="text"
        class="composer__input"
        type="textarea"
        :autosize="{ minRows, maxRows: 15 }"
        :disabled="disabled"
        :placeholder="config.composerPlaceholder"
        resize="none"
        @keydown.enter.exact.prevent="send"
      />

      <!-- 单行：发送按钮在右侧 -->
      <button
        v-if="!isMultiline"
        type="button"
        class="composer__send"
        :class="sendButtonClass"
        :disabled="!canSend"
        :aria-label="loading ? t('composer.thinking') : t('composer.send')"
        @click="send"
      >
        <!-- Loading 状态：Arco 停止图标（可点击终止） -->
        <IconStop v-if="loading" :size="18" />
        <!-- 发送图标（Figma 1115:10415 - 向上箭头） -->
        <svg v-else class="composer__send-icon" viewBox="0 0 20 20" width="18" height="18" fill="none" aria-hidden="true">
          <path d="M9.16666 15.8334V6.17841L4.75585 10.5892C4.43042 10.9147 3.9029 10.9147 3.57747 10.5892C3.25203 10.2638 3.25203 9.73627 3.57747 9.41084L9.4108 3.5775L9.47428 3.52054C9.80159 3.25358 10.2841 3.27241 10.5892 3.5775L16.4225 9.41084C16.748 9.73627 16.748 10.2638 16.4225 10.5892C16.0971 10.9147 15.5696 10.9147 15.2441 10.5892L10.8333 6.17841V15.8334C10.8333 16.2936 10.4602 16.6667 9.99999 16.6667C9.53976 16.6667 9.16666 16.2936 9.16666 15.8334Z" fill="currentColor" />
        </svg>
      </button>

      <!-- 多行：底部工具栏（左 + 按钮，右发送按钮） -->
      <div v-if="isMultiline" class="composer__toolbar">
        <el-popover
          v-model:visible="addMenuOpen"
          placement="top-start"
          trigger="click"
          :width="200"
          :show-arrow="false"
          :offset="8"
          popper-class="composer-add-popper"
          :disabled="disabled"
        >
          <template #reference>
            <button type="button" class="composer__add" :aria-label="t('composer.add')" :disabled="disabled">
              <IconPlus :size="16" :stroke-width="4" />
            </button>
          </template>
          <div class="add-menu">
            <button type="button" class="add-menu__item" @click="onPickLocal">
              <IconUpload :size="16" class="add-menu__icon" />
              <span class="add-menu__label">{{ t('composer.local') }}</span>
            </button>
            <div class="add-menu__sub">
              <button type="button" class="add-menu__item">
                <IconFolder :size="16" class="add-menu__icon" />
                <span class="add-menu__label">{{ t('composer.library') }}</span>
                <IconRight :size="14" class="add-menu__arrow" />
              </button>
              <div class="add-menu__flyout">
                <button
                  v-for="f in libraryFiles"
                  :key="f.name"
                  type="button"
                  class="add-menu__file"
                  :title="f.name"
                  @click="onPickLibrary(f)"
                >
                  <component :is="f.icon" :size="16" class="add-menu__icon" />
                  <span class="add-menu__file-name">{{ f.name }}</span>
                </button>
              </div>
            </div>
          </div>
        </el-popover>

        <button
          type="button"
          class="composer__send"
          :class="sendButtonClass"
          :disabled="!canSend"
          :aria-label="loading ? t('composer.thinking') : t('composer.send')"
          @click="send"
        >
          <!-- Loading 状态：Arco 停止图标（可点击终止） -->
          <IconStop v-if="loading" :size="18" />
          <!-- 发送图标（Figma 1115:10415 - 向上箭头） -->
          <svg v-else class="composer__send-icon" viewBox="0 0 20 20" width="18" height="18" fill="none" aria-hidden="true">
            <path d="M9.16666 15.8334V6.17841L4.75585 10.5892C4.43042 10.9147 3.9029 10.9147 3.57747 10.5892C3.25203 10.2638 3.25203 9.73627 3.57747 9.41084L9.4108 3.5775L9.47428 3.52054C9.80159 3.25358 10.2841 3.27241 10.5892 3.5775L16.4225 9.41084C16.748 9.73627 16.748 10.2638 16.4225 10.5892C16.0971 10.9147 15.5696 10.9147 15.2441 10.5892L10.8333 6.17841V15.8334C10.8333 16.2936 10.4602 16.6667 9.99999 16.6667C9.53976 16.6667 9.16666 16.2936 9.16666 15.8334Z" fill="currentColor" />
          </svg>
        </button>
      </div>
      </div>
      <!-- /composer__row -->
    </div>
  </div>
</template>

<style scoped lang="scss">
.composer {
  width: 100%;
}

/* 隐藏原生 file input */
.composer__file-input {
  display: none;
}

/* 引用追问条：灰底、左竖线 + 文本单行省略 + ✕ 删除（对标 Figma 784:9729）*/
.composer__quote {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  background: var(--ads-fill-1);
  border-radius: var(--ads-radius-card); // 10~12px
}

.composer__quote-bar {
  flex-shrink: 0;
  width: 1px;
  height: 16px;
  background: var(--ads-fill-3); // 引用竖线（fill-4 近似，用 fill-3 token）
}

.composer__quote-text {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  font-size: 14px;
  line-height: 22px;
  white-space: nowrap;
  text-overflow: ellipsis;
  color: var(--ads-text-3); // 引用文本用暗提示 text-3
}

/* 删除引用按钮：与文件卡片删除按钮一致（24×24 圆形、icon text-3、hover text-1 + fill-2 底）*/
.composer__quote-remove {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  width: 24px;
  height: 24px;
  color: var(--ads-text-3);
  background: none;
  border: none;
  border-radius: 50%;
  cursor: pointer;
  transition: background 0.15s, color 0.15s;

  &:hover {
    color: var(--ads-text-1);
    background: var(--ads-fill-2);
  }
}

/* 已选附件列表：文件卡片横向排列（位于输入框内上方，间距由 bar 的 padding 控制） */
.composer__attachments {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

/* 单个文件卡片 */
.composer__file-card {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 240px;
  max-width: 100%;
  padding: 10px 12px;
  background: var(--ads-bg-white);
  border: 1px solid var(--ads-border-2);
  border-radius: var(--ads-radius-card); // 12px
  transition: box-shadow 0.15s;

  &:hover {
    box-shadow: var(--ads-shadow-1);

    .composer__file-remove {
      opacity: 1;
    }
  }
}

/* 左侧图标方块（灰底圆角） */
.composer__file-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  width: 40px;
  height: 40px;
  color: var(--ads-text-2);
  background: var(--ads-fill-2);
  border-radius: var(--ads-radius-base); // 8px 左右
}

/* 中间信息：两行 */
.composer__file-info {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-width: 0;
  gap: 2px;
}

.composer__file-name {
  overflow: hidden;
  font-size: 14px;
  font-weight: 500;
  white-space: nowrap;
  text-overflow: ellipsis;
  color: var(--ads-text-1);
}

.composer__file-meta {
  font-size: 12px;
  color: var(--ads-text-3);
}

/* 右侧移除按钮 */
.composer__file-remove {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  width: 24px;
  height: 24px;
  opacity: 0; // 默认隐藏，hover 卡片时淡入
  color: var(--ads-text-3);
  background: none;
  border: none;
  border-radius: 50%;
  cursor: pointer;
  transition: opacity 0.15s, background 0.15s, color 0.15s;

  &:hover {
    color: var(--ads-text-1);
    background: var(--ads-fill-2);
  }
}

.composer__hint {
  margin: 0 0 8px;
  padding: 6px 10px;
  font-size: 12px;
  color: var(--ads-danger);
  background: var(--ads-danger-bg);
  border-radius: var(--ads-radius-base);
}

.composer__bar {
  display: flex;
  flex-direction: column; // 外层始终纵向：附件区在上，输入行在下
  gap: 8px;
  // 内边距：左右合计 20px（10+10）、上下合计 16px（8+8）
  padding: 8px 10px;
  background: var(--ads-bg-white);
  border: 1px solid var(--ads-border-2);
  border-radius: var(--ads-radius-pill); // 单行：问答输入框圆角 999px
  box-shadow: var(--ads-shadow-1);
  transition: box-shadow 0.15s; // 仅 box-shadow 过渡，圆角直接切换

  // hover 阴影加重一级（shadow-1 → shadow-2）
  &:hover {
    box-shadow: var(--ads-shadow-2);
  }

  &--disabled {
    opacity: 0.6;
  }

  // 多行 或 有附件时：圆角改为 24px，内边距 12/16
  &--multiline,
  &--has-attachments {
    padding: 12px 16px;
    border-radius: 24px;
  }
}

/* 输入行：单行横向（+ / 输入 / 发送），多行垂直（输入在上，工具栏在下） */
.composer__row {
  display: flex;
  align-items: center; // 单行：+ / 输入 / 发送 垂直居中对齐
  gap: 8px;

  // 多行时：垂直布局（输入框在上，底部工具栏在下）
  .composer__bar--multiline & {
    flex-direction: column;
    align-items: stretch;
  }
}

/* 多行时的底部工具栏 */
.composer__toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between; // 左 + 按钮，右发送按钮
}

/* 左侧 + 按钮 */
.composer__add {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  flex-shrink: 0;
  color: var(--ads-text-2);
  background: none;
  border: none;
  border-radius: 50%;
  cursor: pointer;

  &:hover:not(:disabled) {
    background: var(--ads-fill-1);
  }

  &:disabled {
    cursor: not-allowed;
  }
}

/* 中间输入：抹掉 Element textarea 的边框，由外层容器承载圆角描边 */
.composer__input {
  flex: 1;

  :deep(.el-textarea__inner) {
    padding: 6px 4px;
    max-height: 320px; // Figma 1115:10435 - 最高320px
    box-shadow: none;
    background: transparent;
    font-size: 16px; // 输入文字 16px
    line-height: 22px;
    color: var(--ads-text-1); // 文字色 text-1
    overflow-y: auto; // 超出后滚动

    &::placeholder {
      color: var(--ads-text-4); // 暗提示文字色 text-4，与设计规范一致
    }
  }
}

.composer__send-icon {
  display: block;
}

/* 右侧发送圆钮（Figma 1115:10415 - 深色按钮） */
.composer__send {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  flex-shrink: 0;
  color: var(--ads-text-4); // 默认：浅灰色
  background: var(--ads-fill-2); // 默认：浅灰背景
  border: none;
  border-radius: 50%;
  cursor: not-allowed;
  transition: background 0.15s, color 0.15s;

  &--active {
    color: var(--ads-on-primary); // 有内容：白色图标
    background: var(--ads-text-1); // 有内容：深色背景 #1D2129
    cursor: pointer;

    &:hover {
      background: var(--ads-text-2); // hover：稍浅 #4E5969
    }
  }
  
  &--loading {
    color: var(--ads-on-primary); // Loading：白色图标
    background: var(--ads-text-1); // Loading：深色背景（暂停按钮）
    cursor: pointer; // 可点击暂停
  }
}
</style>

<!-- 非 scoped：el-popover teleport 到 body，+ 菜单（本地上传 / 文件库）样式 -->
<style lang="scss">
.composer-add-popper.el-popover.el-popper {
  min-width: 200px;
  padding: 6px;
  border: 1px solid var(--ads-border-2);
  border-radius: 12px;
  box-shadow: var(--ads-shadow-3);
}

.add-menu {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

/* 一级项：本地上传 / 文件库 */
.add-menu__item {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  height: 40px;
  padding: 0 10px;
  border: none;
  background: none;
  border-radius: 8px;
  font-size: 14px;
  color: var(--ads-text-1);
  cursor: pointer;
  transition: background 0.15s;

  &:hover {
    background: var(--ads-fill-2);
  }
}

.add-menu__icon {
  flex: none;
  color: var(--ads-text-2);
}

.add-menu__label {
  flex: 1;
  text-align: left;
}

.add-menu__arrow {
  flex: none;
  color: var(--ads-text-3);
}

/* 文件库一项：hover 时展开右侧二级飞出菜单 */
.add-menu__sub {
  position: relative;

  &:hover .add-menu__flyout {
    display: block;
  }
}

/* 二级飞出：列出文件库已上传文件 */
.add-menu__flyout {
  display: none;
  position: absolute;
  top: -6px;
  left: 100%;
  margin-left: 4px;
  min-width: 240px;
  max-width: 300px;
  padding: 6px;
  background: var(--ads-bg-white);
  border: 1px solid var(--ads-border-2);
  border-radius: 12px;
  box-shadow: var(--ads-shadow-3);
  z-index: 1;
}

/* 下方空间不足：改为底部对齐，向上延伸 */
.add-menu__flyout--up {
  top: auto;
  bottom: -6px;
}

.add-menu__file {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  height: 40px;
  padding: 0 10px;
  border: none;
  background: none;
  border-radius: 8px;
  font-size: 14px;
  color: var(--ads-text-1);
  cursor: pointer;
  transition: background 0.15s;

  &:hover {
    background: var(--ads-fill-2);
  }
}

.add-menu__file-name {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
  text-align: left;
}
</style>
