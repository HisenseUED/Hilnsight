<script setup lang="ts">
import { ref, computed } from 'vue'
import { ElRadioGroup, ElRadio, ElButton, ElInput, ElDatePicker } from 'element-plus'
import { IconUp, IconDown } from '@arco-design/web-vue/es/icon'
import type { MetricClarify, ClarifyCandidate } from '@/types/conversation'

const props = defineProps<{ card: MetricClarify }>()
const emit = defineEmits<{
  /** 选中某候选并提交 */
  (e: 'resolve', candidate: ClarifyCandidate): void
  /** 跳过澄清，按默认候选继续 */
  (e: 'skip'): void
}>()

// 「其他（自行输入）」选项的内置 key：选中后出现输入框，用户自己填写口径
const CUSTOM_KEY = '__custom__'

const selected = ref<string>('')
const customText = ref('')
// 时间范围（仅当 card.dateRange 存在时展示）
const dateRange = ref<[Date, Date] | null>(null)
const collapsed = ref(false)

// 当前是否选中「其他」
const isCustom = computed(() => selected.value === CUSTOM_KEY)
// 口径是否已选定（候选 or「其他」且填了内容）
const metricPicked = computed(() =>
  isCustom.value ? !!customText.value.trim() : !!selected.value,
)
// 时间范围是否满足（未配置或非必填时视为满足）
const dateOk = computed(() => {
  const dr = props.card.dateRange
  if (!dr?.required) return true
  return !!dateRange.value && dateRange.value.length === 2
})
// 可提交：口径已定 + 时间范围满足
const canSubmit = computed(() => metricPicked.value && dateOk.value)

// 时间范围展示文本（只读态用）
const dateRangeText = computed(() => {
  const v = dateRange.value
  if (!v || v.length !== 2) return '—'
  const fmt = (d: Date) => d.toLocaleDateString()
  return `${fmt(v[0])} 至 ${fmt(v[1])}`
})
// 结束态：submitted=已提交 / skipped=已跳过（二者互斥）
// 支持 preset 预置结束态，用于演示对话里直接展示「已提交/已跳过」而不用手动操作
const submitted = ref(props.card.preset?.state === 'submitted')
const skipped = ref(props.card.preset?.state === 'skipped')
const submittedLabel = ref(props.card.preset?.label ?? '')

function onSubmit() {
  if (!canSubmit.value) return
  // 自定义输入：构造一个临时候选，key 固定为 custom，label 为用户输入
  const c: ClarifyCandidate = isCustom.value
    ? { key: 'custom', label: customText.value.trim() }
    : props.card.candidates.find((x) => x.key === selected.value)!
  submitted.value = true
  submittedLabel.value = c.label
  emit('resolve', c)
}

</script>

<template>
  <!-- 引导语气泡 + 澄清卡片 -->
  <div class="clarify">
    <p class="clarify__lead">{{ card.lead }}</p>

    <div class="clarify__card" :class="{ 'clarify__card--done': submitted || skipped }">
      <!-- 卡片头：标题 + 右上角结束标签（已提交/已跳过）+ 折叠 -->
      <header class="clarify__head">
        <span class="clarify__title">{{ card.title }}</span>
        <span v-if="submitted" class="clarify__badge clarify__badge--done">已提交</span>
        <span v-else-if="skipped" class="clarify__badge clarify__badge--skip">已跳过</span>
        <button
          type="button"
          class="clarify__collapse"
          :aria-label="collapsed ? '展开' : '收起'"
          @click="collapsed = !collapsed"
        >
          <IconDown v-if="collapsed" :size="16" />
          <IconUp v-else :size="16" />
        </button>
      </header>

      <!-- 已提交只读态：显示所选口径（含时间范围）-->
      <div v-if="submitted" v-show="!collapsed" class="clarify__result">
        <p class="clarify__q">1. 请选择要分析的口径</p>
        <p class="clarify__a">{{ submittedLabel }}</p>
        <template v-if="card.dateRange">
          <p class="clarify__q clarify__q--second">2. {{ card.dateRange.label }}</p>
          <p class="clarify__a">{{ card.preset?.values?.dateRange ?? dateRangeText }}</p>
        </template>
      </div>

      <!-- 已跳过只读态：问题只读、内容为空 -->
      <div v-else-if="skipped" v-show="!collapsed" class="clarify__result">
        <p class="clarify__q">1. 请选择要分析的口径</p>
        <p class="clarify__a clarify__a--empty">—</p>
        <template v-if="card.dateRange">
          <p class="clarify__q clarify__q--second">2. {{ card.dateRange.label }}</p>
          <p class="clarify__a clarify__a--empty">—</p>
        </template>
      </div>

      <!-- 候选单选 -->
      <template v-else-if="!collapsed">
        <div class="clarify__body">
          <p class="clarify__q"><span class="clarify__req">*</span> 请选择要分析的口径</p>
          <el-radio-group v-model="selected" class="clarify__options">
            <el-radio
              v-for="c in card.candidates"
              :key="c.key"
              :value="c.key"
              class="clarify__option"
            >
              {{ c.label }}
              <span v-if="c.hint" class="clarify__hint">（{{ c.hint }}）</span>
            </el-radio>
            <!-- 其他：用户自行输入口径 -->
            <el-radio :value="CUSTOM_KEY" class="clarify__option">其他（自行输入）</el-radio>
          </el-radio-group>
          <el-input
            v-if="isCustom"
            v-model="customText"
            class="clarify__custom"
            placeholder="请输入你想分析的口径，如：自然流量 ROAS"
            maxlength="50"
            show-word-limit
            clearable
          />

          <!-- 可选：同时追问时间范围 -->
          <template v-if="card.dateRange">
            <p class="clarify__q clarify__q--second">
              <span v-if="card.dateRange.required" class="clarify__req">*</span>
              {{ card.dateRange.label }}
            </p>
            <el-date-picker
              v-model="dateRange"
              class="clarify__date"
              type="daterange"
              range-separator="至"
              start-placeholder="开始日期"
              end-placeholder="结束日期"
            />
          </template>
        </div>

        <footer class="clarify__actions">
          <el-button type="primary" :disabled="!canSubmit" @click="onSubmit">提交</el-button>
        </footer>
      </template>
    </div>
  </div>
</template>

<style scoped lang="scss">
.clarify {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.clarify__lead {
  margin: 0;
  font-size: 14px;
  line-height: 22px;
  color: var(--ads-text-1);
}

.clarify__card {
  max-width: 600px;
  background: var(--ads-bg-white);
  border: 1px solid var(--ads-border-2);
  border-radius: var(--ads-radius-card);
  box-shadow: var(--ads-shadow-1);
  overflow: hidden;
}

.clarify__head {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px 16px;
}

.clarify__title {
  flex: 1;
  font-size: 14px;
  font-weight: 600;
  color: var(--ads-text-1);
}

/* 右上角结束标签：已提交(绿) / 已跳过(红) */
.clarify__badge {
  display: inline-flex;
  align-items: center;
  height: 22px;
  padding: 0 8px;
  font-size: 12px;
  border-radius: var(--ads-radius-base);
}

.clarify__badge--done {
  color: var(--ads-success);
  background: var(--ads-success-bg);
}

.clarify__badge--skip {
  color: var(--ads-danger);
  background: var(--ads-danger-bg);
}

.clarify__collapse {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  color: var(--ads-text-3);
  background: none;
  border: none;
  border-radius: 50%; // icon 按钮 hover 底色圆形（全站统一）
  cursor: pointer;

  &:hover {
    background: var(--ads-fill-2);
    color: var(--ads-text-1);
  }
}

.clarify__body {
  padding: 0 16px 8px;
}

.clarify__q {
  margin: 0 0 10px;
  font-size: 14px;
  color: var(--ads-text-1);
}

.clarify__req {
  color: var(--ads-danger);
  margin-right: 2px;
}

.clarify__options {
  display: flex;
  flex-direction: column;
  align-items: flex-start; // 选项整体居左
  gap: 4px;
  width: 100%;
}

/* 候选项：整行可点、内容左对齐，悬浮高亮 */
.clarify__option {
  display: flex;
  align-items: center;
  justify-content: flex-start; // 选项内容居左
  height: auto;
  margin: 0;
  padding: 8px 10px;
  border-radius: var(--ads-radius-base);
  white-space: normal;
  transition: background 0.15s;

  &:hover {
    background: var(--ads-primary-bg); // 悬浮高亮
  }

  :deep(.el-radio__label) {
    font-size: 14px;
    color: var(--ads-text-1);
  }
}

.clarify__hint {
  color: var(--ads-text-3);
  font-size: 13px;
}

/* 「其他」自定义输入框：缩进到单选框文字下方 */
.clarify__custom {
  margin: 4px 0 0 28px;
  width: calc(100% - 28px);
}

/* 第二问（时间范围）标题：与上一组拉开间距 */
.clarify__q--second {
  margin-top: 16px;
}

/* 时间范围选择器：占满卡片宽度 */
.clarify__date {
  width: 100%;
}

.clarify__actions {
  display: flex;
  gap: 8px;
  padding: 8px 16px 16px;

  // 去掉 Element 相邻按钮默认的 margin-left，间距只由 flex gap 控制（避免跳过按钮左侧多出间距）
  :deep(.el-button + .el-button) {
    margin-left: 0;
  }
}

/* 已提交只读态 */
.clarify__result {
  padding: 0 16px 16px;
}

.clarify__a {
  margin: 0;
  font-size: 14px;
  color: var(--ads-text-2);
}

/* 已跳过的空内容：弱化显示 */
.clarify__a--empty {
  color: var(--ads-text-3);
}

/* 结束态卡片（已提交 / 已跳过）：弱化背景 */
.clarify__card--done {
  background: var(--ads-fill-1);
}
</style>
