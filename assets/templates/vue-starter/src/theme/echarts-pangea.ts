import * as echarts from 'echarts/core'
import { abbreviateNumber, thousands } from '@/utils/formatMetric'

// Pangea 调色盘（事实源：skill references/theme/echarts-theme.md）
export const PANGEA_PALETTE = [
  '#22BBB3', // 主色（图表专用，比全局主色 #00AAA6 略亮；不影响全局 token）
  '#40A6EE', // 辅助 1 蓝
  '#FFA870', // 辅助 2 橙
  '#FF5959', // 辅助 3 红
  '#47C8C5', // 辅助 4 青
  '#71D8F6', // 辅助 5 浅蓝
  '#719BF6', // 辅助 6 蓝紫
  '#719BF6', // 辅助 7 蓝紫
  '#F5C541', // 辅助 8 黄
]

// primary 色阶，用于漏斗 / 占比单色渐变
export const PANGEA_PRIMARY_SCALE = ['#00AAA6', '#22BBB3', '#4ACCC1', '#79DDD1', '#ADEEE4']

// 深色块（如漏斗分段）上的反白文字色
export const CHART_LABEL_ON_FILL = '#FFFFFF'

const TEXT_1 = '#1D2129'
const TEXT_2 = '#4E5969'
const BORDER_2 = '#E5E6EB'
const FILL_2 = '#F2F3F5'

let registered = false

export function registerPangeaTheme(): void {
  if (registered) return
  echarts.registerTheme('pangea', {
    color: PANGEA_PALETTE,
    textStyle: {
      fontFamily: "'Nunito Sans','PingFang SC',sans-serif",
      color: TEXT_2,
    },
    title: {
      textStyle: { color: TEXT_1, fontWeight: 600, fontSize: 14 },
    },
    categoryAxis: {
      axisLine: { lineStyle: { color: BORDER_2 } },
      axisTick: { show: false },
      axisLabel: { color: TEXT_2, fontSize: 12 },
      splitLine: { show: false },
    },
    valueAxis: {
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: {
        color: TEXT_2,
        fontSize: 12,
        // 数值轴刻度：带千分位 / 大数缩写（7.2.4.12）
        formatter: (v: number) => (Math.abs(v) >= 1000 ? abbreviateNumber(v) : thousands(v)),
      },
      splitLine: { lineStyle: { color: FILL_2, type: 'dashed' } },
      nameTextStyle: { color: TEXT_2, fontSize: 12, padding: [0, 0, 0, 0] },
    },
    legend: {
      textStyle: { color: TEXT_2, fontSize: 12 },
    },
    tooltip: {
      backgroundColor: '#FFFFFF',
      borderColor: BORDER_2,
      borderWidth: 1,
      textStyle: { color: TEXT_1, fontSize: 13 },
      extraCssText: 'box-shadow: 0 4px 10px rgba(0,0,0,0.1);',
    },
  })
  registered = true
}
