<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { IconCheck, IconLoading, IconRecord, IconRight } from '@arco-design/web-vue/es/icon'
import type { Execution } from '@/types/conversation'
import { useI18n } from '@/i18n'

const props = defineProps<{
  execution: Execution
  running?: boolean
  /** 耗时文案：运行中为实时计时（如 00:03），完成后为总耗时（如 1分36秒）。 */
  duration?: string
}>()
const emit = defineEmits<{ (e: 'open-artifact', id: string): void }>()

const { t } = useI18n()

// 执行中默认展开过程；完成后默认收起（结论优先）。running 态切换时同步默认展开态。
const expanded = ref(!!props.running)
watch(
  () => props.running,
  (run) => {
    expanded.value = !!run
  },
)

// 折叠头状态文案：运行中「任务进行中…」+ 计时；完成「任务耗时 + 总耗时」。
const statusLabel = computed(() => {
  if (props.running) {
    return props.duration
      ? `${t('message.taskRunning')} ${props.duration}`
      : t('message.taskRunning')
  }
  return props.duration ? `${t('message.taskElapsed')} ${props.duration}` : t('message.taskElapsed')
})
</script>

<template>
  <section class="exec" aria-live="polite">
    <!-- 折叠头：状态文案（运行中 shimmer 扫光）+ 右侧可旋转 chevron -->
    <button
      class="exec__head"
      type="button"
      :aria-expanded="expanded"
      @click="expanded = !expanded"
    >
      <span class="exec__status" :class="{ 'exec__status--running': running }">{{ statusLabel }}</span>
      <IconRight class="exec__chevron" :class="{ 'exec__chevron--open': expanded }" :size="16" />
    </button>

    <!-- 展开区：L1 结论 + L2/L3 步骤（grid 行高过渡，展开/收起双向动画） -->
    <div class="exec__disclosure" :class="{ 'exec__disclosure--open': expanded }" :aria-hidden="!expanded">
      <div class="exec__disclosure-inner">
        <div class="exec__content">
          <p v-if="execution.conclusion" class="exec__conclusion">{{ execution.conclusion }}</p>

          <ol v-if="execution.steps?.length" class="exec__steps">
            <li v-for="step in execution.steps" :key="step.id" class="exec__step">
              <span class="exec__step-icon" :class="`exec__step-icon--${step.status}`">
                <IconCheck v-if="step.status === 'completed'" :size="14" />
                <IconLoading v-else-if="step.status === 'running'" :size="14" spin />
                <IconRecord v-else :size="14" />
              </span>
              <span
                class="exec__step-title"
                :class="{ 'exec__step-title--pending': step.status === 'pending' }"
              >{{ step.title }}</span>
            </li>
          </ol>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped lang="scss">
.exec {
  display: flex;
  flex-direction: column;
}

/* 折叠头：行高 24，状态文案 + 右侧 chevron */
.exec__head {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  align-self: flex-start;
  height: 24px;
  padding: 0;
  background: none;
  border: none;
  cursor: pointer;
  font: inherit;
  color: var(--ads-text-3);
  transition: color 0.15s;

  &:hover {
    color: var(--ads-text-1);
  }
}

.exec__status {
  font-size: 14px;
  line-height: 22px;
}

/* 运行中：文字 shimmer 扫光（移植自参考应用 shadcn tw-shimmer，改用 --ads token）
   原理：以 currentColor 为底、叠一条更亮的高光，用 background-clip:text 裁进文字，
   背景横向平移产生从右往左的扫光。 */
.exec__status--running {
  --_spread: 48px; // 高光宽度（约 3ch + 一点余量）
  --_base: var(--ads-text-3);
  --_highlight: var(--ads-text-1);

  background-image: linear-gradient(
    110deg,
    var(--_base) calc(50% - var(--_spread)),
    color-mix(in oklab, var(--_highlight), var(--_base) 50%) calc(50% - var(--_spread) * 0.5),
    var(--_highlight) 50%,
    color-mix(in oklab, var(--_highlight), var(--_base) 50%) calc(50% + var(--_spread) * 0.5),
    var(--_base) calc(50% + var(--_spread))
  );
  background-repeat: no-repeat;
  background-size: calc(200% + var(--_spread) * 2) 100%;
  background-position: 100% 0;
  background-clip: text;
  -webkit-background-clip: text;
  color: transparent;
  -webkit-text-fill-color: transparent;
  animation: exec-shimmer 1.6s linear infinite;
}

@keyframes exec-shimmer {
  from {
    background-position: 100% 0;
  }
  to {
    background-position: 0 0;
  }
}

/* 右侧 chevron：展开时顺时针旋转 90° 指向下方 */
.exec__chevron {
  flex-shrink: 0;
  color: var(--ads-text-3);
  transition: transform 0.2s ease;

  &--open {
    transform: rotate(90deg);
  }
}

/* 展开/收起：grid 行高 0fr↔1fr 过渡，避免条件卸载截断收起动画 */
.exec__disclosure {
  display: grid;
  grid-template-rows: 0fr;
  opacity: 0;
  transition: grid-template-rows 0.2s ease, opacity 0.2s ease;

  &--open {
    grid-template-rows: 1fr;
    opacity: 1;
  }
}

.exec__disclosure-inner {
  min-height: 0;
  overflow: hidden;
}

.exec__content {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding-top: 12px;
}

.exec__conclusion {
  margin: 0;
  font-size: 14px;
  line-height: 22px;
  color: var(--ads-text-2);
}

.exec__steps {
  list-style: none;
  margin: 0;
  padding: 0 0 0 4px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.exec__step {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  color: var(--ads-text-2);
}

.exec__step-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;

  &--completed {
    color: var(--ads-success);
  }
  &--running {
    color: var(--ads-primary);
  }
  &--pending {
    color: var(--ads-text-4);
  }
}

.exec__step-title--pending {
  color: var(--ads-text-4);
}

@media (prefers-reduced-motion: reduce) {
  /* 尊重减弱动态偏好：关掉 shimmer 扫光，回退为纯文字色 */
  .exec__status--running {
    animation: none;
    background-image: none;
    color: var(--ads-text-1);
    -webkit-text-fill-color: var(--ads-text-1);
  }
  /* 关掉 Arco IconLoading 的内建旋转 */
  .exec__step-icon--running :deep(.arco-icon-spin) {
    animation: none;
  }
  .exec__chevron {
    transition: none;
  }
  .exec__disclosure {
    transition: none;
  }
}
</style>
