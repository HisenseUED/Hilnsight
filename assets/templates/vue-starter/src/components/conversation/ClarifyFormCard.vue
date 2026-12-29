<script setup lang="ts">
import { ref, computed } from 'vue'
import { ElForm, ElFormItem, ElSelect, ElOption, ElRadioGroup, ElRadio, ElDatePicker, ElInput, ElButton } from 'element-plus'
import type { ClarifyForm } from '@/types/conversation'

const props = defineProps<{ form: ClarifyForm }>()
const emit = defineEmits<{ (e: 'submit', values: Record<string, unknown>): void; (e: 'skip'): void }>()

// 「其他（自行输入）」选项的内置 key：下拉/单选选中后出现对应输入框
const CUSTOM_KEY = '__custom__'

// 原型表单字段类型动态，用 any 承接各 Element 控件的 v-model
const values = ref<Record<string, any>>({})
// 选了「其他」时用户填写的自定义文本，key 对齐字段 key
const customValues = ref<Record<string, string>>({})
// 结束态：submitted=已提交 / skipped=已跳过（二者互斥，均转只读）
// 支持 preset 预置结束态，用于演示对话里直接展示「已提交/已跳过」而不用手动操作
const submitted = ref(props.form.preset?.state === 'submitted')
const skipped = ref(props.form.preset?.state === 'skipped')
if (props.form.preset?.values) customValues.value = { ...props.form.preset.values }
const ended = computed(() => submitted.value || skipped.value)

// 某字段是否「必填且已填」：选了「其他」时要求自定义文本非空
function fieldFilled(key: string): boolean {
  const v = values.value[key]
  if (v == null || v === '') return false
  if (v === CUSTOM_KEY) return !!customValues.value[key]?.trim()
  return true
}

const canSubmit = computed(() =>
  props.form.fields.every((f) => !f.required || fieldFilled(f.key)),
)

function onSubmit() {
  submitted.value = true
  // 选了「其他」的字段，提交值替换为用户填写的自定义文本
  const resolved: Record<string, any> = { ...values.value }
  for (const f of props.form.fields) {
    if (resolved[f.key] === CUSTOM_KEY) resolved[f.key] = customValues.value[f.key]?.trim() ?? ''
  }
  emit('submit', resolved)
}


// 只读态展示值：下拉/单选取 option 文案；日期区间用「至」连接；空值显示占位
function displayValue(f: ClarifyForm['fields'][number]): string {
  const v = values.value[f.key]
  // preset 态：customValues 直接存了展示文本（见 preset.values），优先使用
  if (submitted.value && props.form.preset) return customValues.value[f.key]?.trim() || '—'
  if (v == null || v === '') return '—'
  if (v === CUSTOM_KEY) return customValues.value[f.key]?.trim() || '—'
  if ((f.type === 'select' || f.type === 'radio') && f.options) {
    const hit = f.options.find((o) => o.value === v)
    return hit?.label ?? String(v)
  }
  if (f.type === 'date-range' && Array.isArray(v)) {
    const fmt = (d: unknown) =>
      d instanceof Date ? d.toLocaleDateString() : String(d ?? '')
    return v.length === 2 ? `${fmt(v[0])} 至 ${fmt(v[1])}` : String(v)
  }
  return String(v)
}
</script>

<template>
  <div class="clarify-card" :class="{ 'clarify-card--readonly': ended }">
    <!-- 标题 + 右上角结束标签（已提交/已跳过）-->
    <div class="clarify-card__head">
      <h4 class="clarify-card__title">{{ form.question }}</h4>
      <span v-if="submitted" class="clarify-card__badge clarify-card__badge--done">已提交</span>
      <span v-else-if="skipped" class="clarify-card__badge clarify-card__badge--skip">已跳过</span>
    </div>

    <!-- 未结束：可编辑表单 -->
    <template v-if="!ended">
      <el-form label-position="top" class="clarify-card__form">
        <el-form-item v-for="f in form.fields" :key="f.key" :label="f.label" :required="f.required">
          <template v-if="f.type === 'select'">
            <el-select v-model="values[f.key]" :placeholder="f.placeholder || '请选择'" style="width: 100%">
              <el-option v-for="o in f.options" :key="o.value" :label="o.label" :value="o.value" />
              <!-- 其他：用户自行输入 -->
              <el-option :value="CUSTOM_KEY" label="其他（自行输入）" />
            </el-select>
            <el-input
              v-if="values[f.key] === CUSTOM_KEY"
              v-model="customValues[f.key]"
              class="clarify-card__custom-input"
              :placeholder="`请输入「${f.label}」`"
              style="width: 100%"
            />
          </template>
          <template v-else-if="f.type === 'radio'">
            <el-radio-group v-model="values[f.key]">
              <el-radio v-for="o in f.options" :key="o.value" :value="o.value">{{ o.label }}</el-radio>
              <el-radio :value="CUSTOM_KEY">其他（自行输入）</el-radio>
            </el-radio-group>
            <el-input
              v-if="values[f.key] === CUSTOM_KEY"
              v-model="customValues[f.key]"
              class="clarify-card__custom-input"
              :placeholder="`请输入「${f.label}」`"
              style="width: 100%"
            />
          </template>
          <el-date-picker
            v-else-if="f.type === 'date-range'"
            v-model="values[f.key]"
            type="daterange"
            range-separator="至"
            start-placeholder="开始"
            end-placeholder="结束"
            style="width: 100%"
          />
          <el-input
            v-else-if="f.type === 'input'"
            v-model="values[f.key]"
            :placeholder="f.placeholder || '请输入'"
            style="width: 100%"
          />
          <el-input
            v-else-if="f.type === 'textarea'"
            v-model="values[f.key]"
            type="textarea"
            :rows="3"
            resize="none"
            :placeholder="f.placeholder || '请输入'"
            style="width: 100%"
          />
        </el-form-item>
      </el-form>

      <div class="clarify-card__actions">
        <el-button type="primary" :disabled="!canSubmit" @click="onSubmit">提交</el-button>
      </div>
    </template>

    <!-- 已提交：只读文本（字段 + 已填值）；已跳过：字段只读、内容为空 -->
    <dl v-else class="clarify-card__readout">
      <template v-for="f in form.fields" :key="f.key">
        <dt>{{ f.label }}</dt>
        <dd :class="{ 'clarify-card__readout-empty': skipped }">{{ skipped ? '—' : displayValue(f) }}</dd>
      </template>
    </dl>
  </div>
</template>

<style scoped lang="scss">
.clarify-card {
  max-width: 600px;
  padding: 16px;
  border: 1px solid var(--ads-border-2);
  border-radius: var(--ads-radius-card);
  background: var(--ads-bg-white);
  box-shadow: var(--ads-shadow-1);
}

/* 标题行：标题 + 右上角结束标签 */
.clarify-card__head {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  margin-bottom: 12px;
}

.clarify-card__title {
  flex: 1;
  margin: 0;
  font-size: 15px;
  line-height: 20px;
  color: var(--ads-text-1);
}

/* 右上角结束标签：已提交(绿) / 已跳过(红) */
.clarify-card__badge {
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  height: 22px;
  padding: 0 8px;
  font-size: 12px;
  border-radius: var(--ads-radius-base);
}

.clarify-card__badge--done {
  color: var(--ads-success);
  background: var(--ads-success-bg);
}

.clarify-card__badge--skip {
  color: var(--ads-danger);
  background: var(--ads-danger-bg);
}

.clarify-card__readout-empty {
  color: var(--ads-text-3);
}

/* 选「其他」后出现的自定义输入框：与上方下拉/单选间隔 8px */
.clarify-card__custom-input {
  margin-top: 8px;
}

.clarify-card__actions {
  display: flex;
  gap: 8px;

  // 去掉 Element 相邻按钮默认 margin-left，间距只由 flex gap 控制
  :deep(.el-button + .el-button) {
    margin-left: 0;
  }
}

/* 已提交只读态：字段名 + 填写值的纯文本列表（非禁用表单） */
.clarify-card__readout {
  margin: 0;
  display: grid;
  grid-template-columns: auto 1fr;
  gap: 8px 16px;

  dt {
    font-size: 13px;
    color: var(--ads-text-3);
  }

  dd {
    margin: 0;
    font-size: 14px;
    color: var(--ads-text-1);
  }
}

/* 只读态卡片：弱化背景，区别于可编辑态 */
.clarify-card--readonly {
  background: var(--ads-fill-1);
}
</style>
