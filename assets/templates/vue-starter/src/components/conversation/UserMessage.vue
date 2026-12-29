<script setup lang="ts">
import { ref, onMounted, nextTick, watch } from 'vue'
import { ElTooltip, ElMessage } from 'element-plus'
import { IconCopy, IconFile, IconFilePdf } from '@arco-design/web-vue/es/icon'
import { useI18n } from '@/i18n'
import type { UserAttachment } from '@/types/conversation'

const props = defineProps<{ text: string; attachments?: UserAttachment[] }>()

// 文件卡片图标：PDF 专属，其余通用文件图标
function fileIcon(a: UserAttachment) {
  return a.typeLabel.toUpperCase() === 'PDF' ? IconFilePdf : IconFile
}
const { t } = useI18n()

// 行高 22px，最多展示 8 行后折叠（对标 Figma 342:10416）
const LINE_HEIGHT = 22
const MAX_LINES = 8
const MAX_HEIGHT = LINE_HEIGHT * MAX_LINES // 176px

const textRef = ref<HTMLElement | null>(null)
const overflow = ref(false) // 内容是否超过 8 行
const expanded = ref(false) // 是否已展开

async function measure() {
  await nextTick()
  const el = textRef.value
  if (!el) return
  // 临时解除折叠高度限制测量真实高度
  const prev = el.style.maxHeight
  el.style.maxHeight = 'none'
  overflow.value = el.scrollHeight > MAX_HEIGHT + 2 // +2 容差
  el.style.maxHeight = prev
}

onMounted(measure)
watch(() => props.text, measure)

// 展开：一次性展开显示全部内容（展开后按钮消失，无收起）
function toggle() {
  expanded.value = true
}

// 复制用户消息
async function copyText() {
  try {
    await navigator.clipboard.writeText(props.text)
    ElMessage.success(t('message.copy'))
  } catch {
    ElMessage.success(t('message.copy'))
  }
}
</script>

<template>
  <div class="user-message">
    <!-- 随消息发送的文件：气泡上方、右对齐的文件卡片 -->
    <div v-if="attachments?.length" class="user-message__files">
      <div v-for="(f, i) in attachments" :key="i" class="user-message__file">
        <span class="user-message__file-icon">
          <component :is="fileIcon(f)" :size="20" />
        </span>
        <span class="user-message__file-info">
          <span class="user-message__file-name" :title="f.name">{{ f.name }}</span>
          <span class="user-message__file-meta">{{ f.typeLabel }} · {{ f.sizeLabel }}</span>
        </span>
      </div>
    </div>

    <div class="user-message__bubble">
      <div
        ref="textRef"
        class="user-message__text"
        :class="{ 'user-message__text--clamped': overflow && !expanded }"
      >
        {{ text }}
      </div>
      <!-- 内容 >8 行且未展开时显示「展开」；点击后气泡展开显示全部，按钮消失（不提供收起）-->
      <button
        v-if="overflow && !expanded"
        type="button"
        class="user-message__toggle"
        @click="toggle"
      >
        {{ t('message.expand') }}
      </button>
    </div>

    <!-- 气泡下方复制按钮：距右，hover 用户消息时显示 -->
    <div class="user-message__actions">
      <el-tooltip :content="t('message.copy')" placement="top">
        <button type="button" class="user-message__copy" :aria-label="t('message.copy')" @click="copyText">
          <IconCopy :size="15" />
        </button>
      </el-tooltip>
    </div>
  </div>
</template>

<style scoped lang="scss">
.user-message {
  display: flex;
  flex-direction: column;
  align-items: flex-end; // 整体右对齐

  // hover 消息时显示复制按钮
  &:hover .user-message__copy {
    opacity: 1;
  }
}

/* 文件卡片区：气泡上方，右对齐，与气泡间距 8px，多个文件横向排列并可换行 */
.user-message__files {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 8px;
  max-width: 540px;
  margin-bottom: 8px;
}

.user-message__file {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 240px;
  max-width: 100%;
  padding: 10px 12px;
  background: var(--ads-bg-white);
  border: 1px solid var(--ads-border-2);
  border-radius: var(--ads-radius-card);
}

.user-message__file-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: none;
  width: 40px;
  height: 40px;
  color: var(--ads-text-2);
  background: var(--ads-fill-2);
  border-radius: var(--ads-radius-base);
}

.user-message__file-info {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-width: 0;
  gap: 2px;
}

.user-message__file-name {
  overflow: hidden;
  font-size: 14px;
  font-weight: 500;
  white-space: nowrap;
  text-overflow: ellipsis;
  color: var(--ads-text-1);
}

.user-message__file-meta {
  font-size: 12px;
  color: var(--ads-text-3);
}

.user-message__bubble {
  max-width: 540px; // 气泡最大宽度 540px（对标 Figma 342:10416）
  padding: 10px 14px;
  font-size: 14px;
  line-height: 22px;
  color: var(--ads-text-1);
  background: var(--ads-primary-bg); // 淡青绿背景
  border-radius: var(--ads-radius-card); // 12px
}

/* 气泡下方操作行：右对齐 */
.user-message__actions {
  display: flex;
  justify-content: flex-end;
  margin-top: 4px;
}

.user-message__copy {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  opacity: 0; // 默认隐藏，hover 消息时淡入
  color: var(--ads-text-3);
  background: none;
  border: none;
  border-radius: 50%; // icon 按钮 hover 底色圆形（全站统一）
  cursor: pointer;
  transition: opacity 0.15s, background 0.15s, color 0.15s;

  // 与智能体回复的点赞/点踩/复制 hover 统一：灰底 + text-2
  &:hover {
    color: var(--ads-text-2);
    background: var(--ads-fill-2);
  }
}

.user-message__text {
  white-space: pre-wrap; // 保留换行
  word-break: break-word;

  // 超过 8 行时折叠：裁切到 8 行高度
  &--clamped {
    max-height: 176px; // 22px × 8
    overflow: hidden;
  }
}

// 「展开 / 收起」链接：青绿色
.user-message__toggle {
  margin-top: 4px;
  padding: 0;
  font-size: 14px;
  color: var(--ads-primary-active);
  background: none;
  border: none;
  cursor: pointer;

  &:hover {
    color: var(--ads-primary-hover);
  }
}
</style>
