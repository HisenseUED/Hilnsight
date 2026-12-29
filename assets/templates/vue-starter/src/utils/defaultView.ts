// 查询类型 → 默认图表视图映射
// 事实源：需求 7.2.4.10（图表场景默认展示规则）。只用当前已支持的 8 种视图。
import type { QueryType, DataViewType } from '@/types/conversation'

const QUERY_TO_VIEW: Record<QueryType, DataViewType> = {
  detail: 'table', // 明细查询 → 表格
  compare: 'bar', // 多对象对比 → 柱状图
  rank: 'hbar', // Top/Bottom 排名 → 条形图
  trend: 'line', // 时间趋势 → 折线图
  'trend-cumulative': 'area', // 趋势并强调累计量 → 面积图
  composition: 'pie', // 构成占比 → 饼图
  'multi-metric': 'combo', // 多指标综合对比 → 组合图
  periodic: 'bar', // 周期性分布 → 柱状图
  relation: 'hbar', // 对象与指标关系 → 条形图
  conversion: 'funnel', // 转化链路 → 漏斗图
  'risk-matrix': 'bar', // 多维风险矩阵 → 柱状图
  'abs-vs-ratio': 'combo', // 绝对值与比率同时展示 → 组合图
}

/**
 * 解析数据结果的默认视图：
 * 1. 显式 defaultView 优先；
 * 2. 否则按 queryType 映射；
 * 3. 兜底表格。
 */
export function resolveDefaultView(data: {
  defaultView?: DataViewType
  queryType?: QueryType
}): DataViewType {
  if (data.defaultView) return data.defaultView
  if (data.queryType) return QUERY_TO_VIEW[data.queryType]
  return 'table'
}
