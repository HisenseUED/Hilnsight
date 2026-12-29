<script setup lang="ts">
import { computed, ref } from 'vue'
import VChart from 'vue-echarts'
import { use } from 'echarts/core'
import { CanvasRenderer } from 'echarts/renderers'
import { LineChart, BarChart, PieChart, FunnelChart } from 'echarts/charts'
import {
  GridComponent,
  TooltipComponent,
  LegendComponent,
  TitleComponent,
} from 'echarts/components'
import type { DataResult, DataViewType, DataColumn } from '@/types/conversation'
import { PANGEA_PALETTE, PANGEA_PRIMARY_SCALE, CHART_LABEL_ON_FILL } from '@/theme/echarts-pangea'
import { abbreviateNumber, formatCurrency, axisTitle, axisValueLabel } from '@/utils/formatMetric'

use([
  CanvasRenderer,
  LineChart,
  BarChart,
  PieChart,
  FunnelChart,
  GridComponent,
  TooltipComponent,
  LegendComponent,
  TitleComponent,
])

const props = defineProps<{
  data: DataResult
  view: DataViewType // 当前视图类型（非 table）
}>()

// 暴露底层图表实例给父组件（导出 PNG 用）；VChart 代理了 ECharts 的 getDataURL 等方法
const chartRef = ref<InstanceType<typeof VChart> | null>(null)
defineExpose({
  getChartInstance: () => chartRef.value,
})

// 维度列（取第一个 dim 作为分类轴）与指标列
const dimCol = computed<DataColumn | undefined>(() => props.data.columns.find((c) => c.role === 'dim'))
const metricCols = computed<DataColumn[]>(() => props.data.columns.filter((c) => c.role === 'metric'))

// 分类标签（维度值）
const categories = computed<string[]>(() => {
  const d = dimCol.value
  if (!d) return props.data.rows.map((_, i) => String(i + 1))
  return props.data.rows.map((r) => String(r[d.key] ?? ''))
})

// 某指标列的数值数组
function seriesData(col: DataColumn): number[] {
  return props.data.rows.map((r) => Number(r[col.key] ?? 0))
}

const symbol = computed(() => props.data.currencySymbol ?? '$')

// 指标值格式化（货币加符号，否则缩写；百分比列加 %）
function fmtMetric(col: DataColumn, v: number): string {
  if (col.unit === '%') return `${v}%`
  return col.currency ? formatCurrency(v, symbol.value) : abbreviateNumber(v)
}

const option = computed(() => {
  const metrics = metricCols.value
  const cats = categories.value

  // tooltip：统一用格式化后的值
  const baseTooltip = {
    trigger: 'axis' as const,
    axisPointer: { type: 'shadow' as const },
  }

  switch (props.view) {
    /* 柱状图：维度 × 第一指标（多指标则分组柱） */
    case 'bar':
      return {
        tooltip: baseTooltip,
        legend:
          metrics.length > 1 ? { data: metrics.map((m) => m.label), top: 0, right: 0 } : undefined,
        grid: { left: 56, right: 24, top: metrics.length > 1 ? 48 : 24, bottom: 28 },
        xAxis: { type: 'category', data: cats },
        yAxis: { type: 'value', name: axisTitle(metrics[0]?.label ?? '', metrics[0]?.unit) },
        series: metrics.map((m) => ({
          name: m.label,
          type: 'bar',
          barMaxWidth: 36,
          itemStyle: { borderRadius: [4, 4, 0, 0] },
          data: seriesData(m),
        })),
      }

    /* 条形图：横向，适合 Top/Bottom 排名（类目在 Y 轴，倒序让第一名在上） */
    case 'hbar':
      return {
        tooltip: baseTooltip,
        grid: { left: 24, right: 48, top: 16, bottom: 24, containLabel: true },
        xAxis: { type: 'value', name: axisTitle(metrics[0]?.label ?? '', metrics[0]?.unit) },
        yAxis: { type: 'category', data: [...cats].reverse() },
        series: [
          {
            name: metrics[0]?.label,
            type: 'bar',
            barMaxWidth: 20,
            itemStyle: { borderRadius: [0, 4, 4, 0] },
            data: [...seriesData(metrics[0])].reverse(),
          },
        ],
      }

    /* 折线图：时间趋势（多指标多线） */
    case 'line':
      return {
        tooltip: { trigger: 'axis' },
        legend: { data: metrics.map((m) => m.label), top: 0, right: 0 },
        grid: { left: 56, right: 24, top: 48, bottom: 28 },
        xAxis: { type: 'category', boundaryGap: false, data: cats },
        yAxis: { type: 'value', name: axisTitle(metrics[0]?.label ?? '', metrics[0]?.unit) },
        series: metrics.map((m) => ({
          name: m.label,
          type: 'line',
          smooth: true,
          showSymbol: cats.length <= 14,
          data: seriesData(m),
        })),
      }

    /* 面积图：趋势并强调累计量 */
    case 'area':
      return {
        tooltip: { trigger: 'axis' },
        legend: { data: metrics.map((m) => m.label), top: 0, right: 0 },
        grid: { left: 56, right: 24, top: 48, bottom: 28 },
        xAxis: { type: 'category', boundaryGap: false, data: cats },
        yAxis: { type: 'value', name: axisTitle(metrics[0]?.label ?? '', metrics[0]?.unit) },
        series: metrics.map((m) => ({
          name: m.label,
          type: 'line',
          smooth: true,
          showSymbol: false,
          areaStyle: { opacity: 0.18 },
          data: seriesData(m),
        })),
      }

    /* 饼图：构成占比（取第一指标） */
    case 'pie':
      return {
        tooltip: {
          trigger: 'item',
          formatter: (p: { name: string; value: number; percent: number }) =>
            `${p.name}: ${fmtMetric(metrics[0], p.value)} (${p.percent}%)`,
        },
        legend: { bottom: 0 },
        series: [
          {
            type: 'pie',
            radius: ['45%', '70%'],
            center: ['50%', '45%'],
            data: cats.map((name, i) => ({
              name,
              value: seriesData(metrics[0])[i],
              itemStyle: { color: PANGEA_PRIMARY_SCALE[i % PANGEA_PRIMARY_SCALE.length] },
            })),
            label: { color: 'inherit' },
          },
        ],
      }

    /* 漏斗图：转化链路 */
    case 'funnel':
      return {
        tooltip: {
          trigger: 'item',
          formatter: (p: { name: string; value: number }) => `${p.name}: ${abbreviateNumber(p.value)}`,
        },
        series: [
          {
            type: 'funnel',
            left: 24,
            right: 24,
            top: 16,
            bottom: 16,
            minSize: '20%',
            sort: 'descending',
            data: cats.map((name, i) => ({
              name,
              value: seriesData(metrics[0])[i],
              itemStyle: { color: PANGEA_PRIMARY_SCALE[i % PANGEA_PRIMARY_SCALE.length] },
            })),
            label: { color: CHART_LABEL_ON_FILL, position: 'inside' },
          },
        ],
      }

    /* 组合图（双轴）：左轴绝对值指标、右轴相对值指标（按列 axis 分配）*/
    case 'combo': {
      const leftMetrics = metrics.filter((m) => m.axis !== 'right')
      const rightMetrics = metrics.filter((m) => m.axis === 'right')
      return {
        tooltip: baseTooltip,
        legend: { data: metrics.map((m) => m.label), top: 0, right: 0 },
        grid: { left: 56, right: 56, top: 48, bottom: 28 },
        xAxis: { type: 'category', data: cats },
        yAxis: [
          { type: 'value', name: axisTitle(leftMetrics[0]?.label ?? '', leftMetrics[0]?.unit) },
          {
            type: 'value',
            name: axisTitle(rightMetrics[0]?.label ?? '', rightMetrics[0]?.unit),
            axisLabel: { formatter: (v: number) => axisValueLabel(v) },
            splitLine: { show: false },
          },
        ],
        series: metrics.map((m) => {
          const right = m.axis === 'right'
          return {
            name: m.label,
            // 绝对值走柱、相对值走线（组合图惯例）
            type: right ? 'line' : 'bar',
            yAxisIndex: right ? 1 : 0,
            smooth: right,
            barMaxWidth: 28,
            itemStyle: right ? undefined : { borderRadius: [4, 4, 0, 0] },
            data: seriesData(m),
          }
        }),
      }
    }

    default:
      return {}
  }
})

// 色板暴露（避免未使用告警，组合/分组柱用主题色，故显式引用一次）
void PANGEA_PALETTE
</script>

<template>
  <v-chart ref="chartRef" class="chart-view" :option="option" theme="pangea" autoresize role="img" :aria-label="data.title" />
</template>

<style scoped lang="scss">
.chart-view {
  width: 100%;
  height: 320px;
}
</style>
