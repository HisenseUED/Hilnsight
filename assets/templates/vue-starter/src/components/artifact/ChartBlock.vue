<script setup lang="ts">
import { computed } from 'vue'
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
import type { ChartSpec } from '@/types/conversation'
import { PANGEA_PRIMARY_SCALE, CHART_LABEL_ON_FILL } from '@/theme/echarts-pangea'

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

const props = defineProps<{ spec: ChartSpec }>()

// 配色由注册的 pangea 主题接管，option 内不写 hex（漏斗/占比的色阶是来自主题调色盘的派生）
const option = computed(() => {
  const s = props.spec
  switch (s.kind) {
    case 'trend':
      return {
        tooltip: { trigger: 'axis' },
        legend: { data: s.series.map((x) => x.name), bottom: 0 },
        grid: { left: 48, right: 48, top: 24, bottom: 36 },
        xAxis: { type: 'category', data: s.x },
        yAxis: [
          { type: 'value', name: s.series[0]?.name },
          { type: 'value', name: s.series[1]?.name },
        ],
        series: s.series.map((ser) => ({
          name: ser.name,
          type: 'line',
          smooth: true,
          yAxisIndex: ser.axis === 'right' ? 1 : 0,
          data: ser.data,
        })),
      }
    case 'bar':
      return {
        tooltip: { trigger: 'axis' },
        grid: { left: 48, right: 24, top: 24, bottom: 36 },
        xAxis: { type: 'category', data: s.categories },
        yAxis: { type: 'value' },
        series: [{ type: 'bar', data: s.values, barWidth: 36, itemStyle: { borderRadius: [4, 4, 0, 0] } }],
      }
    case 'pie':
      return {
        tooltip: { trigger: 'item', formatter: '{b}: {c}%' },
        legend: { bottom: 0 },
        series: [
          {
            type: 'pie',
            radius: ['45%', '70%'],
            data: s.items.map((it, i) => ({
              ...it,
              itemStyle: { color: PANGEA_PRIMARY_SCALE[i % PANGEA_PRIMARY_SCALE.length] },
            })),
            label: { color: 'inherit' },
          },
        ],
      }
    case 'funnel':
      return {
        tooltip: { trigger: 'item', formatter: '{b}: {c}' },
        series: [
          {
            type: 'funnel',
            left: 24,
            right: 24,
            top: 16,
            bottom: 16,
            minSize: '20%',
            data: s.stages.map((st, i) => ({
              ...st,
              itemStyle: { color: PANGEA_PRIMARY_SCALE[i % PANGEA_PRIMARY_SCALE.length] },
            })),
            label: { color: CHART_LABEL_ON_FILL, position: 'inside' },
          },
        ],
      }
    default:
      return {}
  }
})
</script>

<template>
  <figure class="chart-block" :aria-label="spec.title">
    <figcaption class="chart-block__title">{{ spec.title }}</figcaption>
    <v-chart class="chart-block__canvas" :option="option" theme="pangea" autoresize role="img" />
    <p class="chart-block__summary">{{ spec.summary }}</p>
  </figure>
</template>

<style scoped lang="scss">
.chart-block {
  margin: 0;
  padding: 16px;
  background: var(--ads-bg-white);
  border: 1px solid var(--ads-border-2);
  border-radius: var(--ads-radius-card);
  box-shadow: var(--ads-shadow-1);
}

.chart-block__title {
  font-size: 14px;
  font-weight: 600;
  color: var(--ads-text-1);
  margin-bottom: 8px;
}

.chart-block__canvas {
  width: 100%;
  height: 280px;
}

.chart-block__summary {
  margin: 8px 0 0;
  font-size: 13px;
  line-height: 22px;
  color: var(--ads-text-2);
}
</style>
