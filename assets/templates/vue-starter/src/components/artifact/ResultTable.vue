<script setup lang="ts">
import { computed } from 'vue'
import { ElTable, ElTableColumn, ElTooltip } from 'element-plus'
import { IconQuestionCircle } from '@arco-design/web-vue/es/icon'
import type { DataResult, DataColumn } from '@/types/conversation'
import { abbreviateNumber, formatCurrency } from '@/utils/formatMetric'

const props = defineProps<{
  data: DataResult
  /** 当前页行数据（分页由父组件控制）*/
  rows: Record<string, string | number>[]
  /** 可选：表格最大高度（超出纵向滚动，表头吸顶）*/
  maxHeight?: number
  /** 紧凑模式（窄面板用）：小号行高 + 更窄的列最小宽度 */
  compact?: boolean
}>()

// 列最小宽度：常规（对话内）维度 160 / 指标 120；紧凑（全量数据面板）维度 112 / 指标 84
function colMinWidth(col: DataColumn): number {
  if (props.compact) return col.role === 'dim' ? 112 : 84
  return col.role === 'dim' ? 160 : 120
}

const symbol = computed(() => props.data.currencySymbol ?? '$')

// 单元格值格式化：指标按货币/缩写/百分比，维度原样
function cellText(col: DataColumn, raw: string | number): string {
  if (col.role === 'dim') return String(raw ?? '')
  const v = Number(raw)
  if (!Number.isFinite(v)) return String(raw ?? '')
  if (col.unit === '%') return `${v}%`
  // < 1000 且带小数（ROAS 2.4、CPA 28.6 等比率 / 单价类）：保留最多两位小数，
  // 不走 abbreviateNumber —— 它会把 <1000 的值取整（2.4 → 2），表格里会失真。
  if (Math.abs(v) < 1000 && !Number.isInteger(v)) {
    const s = String(Math.round(v * 100) / 100)
    return col.currency ? `${symbol.value}${s}` : s
  }
  return col.currency ? formatCurrency(v, symbol.value) : abbreviateNumber(v)
}
</script>

<template>
  <div class="result-table">
    <el-table
      :data="rows"
      :size="compact ? 'small' : 'default'"
      style="width: 100%"
      :border="false"
      :max-height="maxHeight"
    >
      <el-table-column
        v-for="col in data.columns"
        :key="col.key"
        :prop="col.key"
        :min-width="colMinWidth(col)"
        :align="col.role === 'metric' ? 'right' : 'left'"
      >
        <!-- 表头：标题 + 指标定义问号 tooltip -->
        <template #header>
          <span class="result-table__th">
            {{ col.label }}
            <el-tooltip v-if="col.define" :content="col.define" placement="top" :show-after="200">
              <IconQuestionCircle class="result-table__q" :size="13" />
            </el-tooltip>
          </span>
        </template>
        <template #default="{ row }">
          {{ cellText(col, row[col.key]) }}
        </template>
      </el-table-column>
    </el-table>
  </div>
</template>

<style scoped lang="scss">
/* 横向滚动：内容超宽时表格区可横滚 */
.result-table {
  width: 100%;
  overflow-x: auto;
}

.result-table__th {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-weight: 600;
  color: var(--ads-text-1);
}

.result-table__q {
  color: var(--ads-text-3);
  cursor: help;

  &:hover {
    color: var(--ads-text-2);
  }
}
</style>
