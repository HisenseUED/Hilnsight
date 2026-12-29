import type { ChartSpec, CampaignRow, KeywordRow } from '@/types/conversation'

// 图表数据 mock（事实源：skill references/theme/echarts-theme.md 类型映射）
// 组件不内嵌数据，全部从这里取。

export const trendSpendVsConversion: ChartSpec = {
  kind: 'trend',
  title: '近 7 天花费 vs 转化',
  summary: '近 7 天花费 $4,210（↑12%），转化 186（↑8%），整体 ROAS 稳定在 3.2×。',
  x: ['10-01', '10-02', '10-03', '10-04', '10-05', '10-06', '10-07'],
  series: [
    { name: '花费（$）', data: [520, 560, 610, 580, 640, 660, 640], axis: 'left' },
    { name: '转化', data: [22, 25, 28, 24, 29, 30, 28], axis: 'right' },
  ],
}

export const trendRoiDrop: ChartSpec = {
  kind: 'trend',
  title: '近 14 天 ROI 走势',
  summary: 'ROI 由 3.6× 下滑至 2.8×，拐点出现在 10-05 后，与 Holiday Sale CPA 抬升同步。',
  x: ['09-24', '09-26', '09-28', '09-30', '10-02', '10-04', '10-06'],
  series: [
    { name: 'ROI（×）', data: [3.6, 3.5, 3.4, 3.3, 3.1, 2.9, 2.8], axis: 'left' },
    { name: 'CPA（$）', data: [21, 22, 23, 24, 26, 27, 28.6], axis: 'right' },
  ],
}

export const barKeywordNoConvert: ChartSpec = {
  kind: 'bar',
  title: '高花费零转化关键词花费',
  summary: '5 个关键词零转化合计浪费 $612，"cheap tv 65 inch" 单词浪费 $186 最多。',
  categories: ['cheap tv 65 inch', 'tv deals', 'best budget tv', '65 inch screen', 'tv sale'],
  values: [186, 142, 118, 94, 72],
}

export const barCampaignCpa: ChartSpec = {
  kind: 'bar',
  title: '各广告系列 CPA 对比',
  summary: 'Holiday Sale CPA $28.6 明显高于目标 $20，Brand Search 与 Retargeting 达标。',
  categories: ['Holiday Sale', 'Brand Search', 'Retargeting'],
  values: [28.6, 15.2, 12.8],
}

export const funnelConversion: ChartSpec = {
  kind: 'funnel',
  title: 'Holiday Sale 转化漏斗',
  summary: '展示到点击 CTR 2.1% 正常，但落地页到转化流失较大（落地 1,240 → 转化 86）。',
  stages: [
    { name: '展示', value: 100000 },
    { name: '点击', value: 2100 },
    { name: '落地', value: 1240 },
    { name: '转化', value: 86 },
  ],
}

export const pieSpendShare: ChartSpec = {
  kind: 'pie',
  title: '花费占比',
  summary: 'Holiday Sale 占总花费 54%，预算集中度偏高。',
  items: [
    { name: 'Holiday Sale', value: 54 },
    { name: 'Brand Search', value: 28 },
    { name: 'Retargeting', value: 18 },
  ],
}

export const keywordRows: KeywordRow[] = [
  { keyword: 'cheap tv 65 inch', platform: 'google', spend: 186, clicks: 420, conversions: 0, matchType: '广泛', advice: '建议否词' },
  { keyword: 'tv deals', platform: 'google', spend: 142, clicks: 310, conversions: 0, matchType: '广泛', advice: '收紧匹配' },
  { keyword: 'best budget tv', platform: 'google', spend: 118, clicks: 260, conversions: 0, matchType: '广泛', advice: '建议否词' },
  { keyword: '65 inch screen', platform: 'google', spend: 94, clicks: 180, conversions: 0, matchType: '词组', advice: '降低出价' },
  { keyword: 'tv sale', platform: 'google', spend: 72, clicks: 150, conversions: 0, matchType: '广泛', advice: '收紧匹配' },
]

export const campaignRows: CampaignRow[] = [
  {
    name: 'Holiday Sale',
    platform: 'google',
    spend: 2260,
    impressions: 100000,
    clicks: 2100,
    ctr: 2.1,
    conversions: 86,
    cpa: 28.6,
    roas: 2.4,
    health: 'bad',
  },
  {
    name: 'Brand Search',
    platform: 'google',
    spend: 1180,
    impressions: 42000,
    clicks: 1680,
    ctr: 4.0,
    conversions: 78,
    cpa: 15.2,
    roas: 4.1,
    health: 'good',
  },
  {
    name: 'Retargeting',
    platform: 'google',
    spend: 770,
    impressions: 31000,
    clicks: 980,
    ctr: 3.2,
    conversions: 60,
    cpa: 12.8,
    roas: 5.2,
    health: 'good',
  },
]


/* ============================================================
 * 数据结果 mock（7.2.4 统一模型）——第一期用于确认 8 种视图样式
 * ============================================================ */
import type { DataResult } from '@/types/conversation'

// 各广告系列多指标（柱 / 条 / 饼 / 表格 / 组合 可切换）
export const dataResultCampaign: DataResult = {
  title: '各广告系列 ROI 对比',
  summary: 'Holiday Sale 花费最高但 ROAS 仅 2.4×，拖累整体；Retargeting ROAS 5.2× 表现最好。',
  dataRange: '近 7 天',
  dataUpdated: '2026-11-02 17:48',
  queryType: 'compare', // 多对象对比 → 默认柱状图（7.2.4.10）
  currencySymbol: '$',
  sql: `-- 用户问题: 各广告系列的 ROI 对比
SELECT
  campaign_name,
  SUM(spend)        AS spend,
  SUM(conversions)  AS conversions,
  ROUND(SUM(revenue) / NULLIF(SUM(spend), 0), 2) AS roas
FROM google_ads.campaign_daily
WHERE stat_date >= DATE_SUB(CURRENT_DATE(), INTERVAL 7 DAY)
GROUP BY campaign_name
ORDER BY spend DESC;`,
  columns: [
    { key: 'name', label: '广告系列', role: 'dim', define: '投放计划名称' },
    { key: 'spend', label: '花费', role: 'metric', unit: 'USD', currency: true, axis: 'left', define: '区间内总广告消耗' },
    { key: 'conversions', label: '转化', role: 'metric', unit: '次', axis: 'left', define: '完成目标动作的次数' },
    { key: 'roas', label: 'ROAS', role: 'metric', unit: '×', axis: 'right', define: '广告销售额 ÷ 广告花费' },
  ],
  rows: [
    { name: 'Holiday Sale', spend: 2260, conversions: 86, roas: 2.4 },
    { name: 'Brand Search', spend: 1180, conversions: 78, roas: 4.1 },
    { name: 'Retargeting', spend: 770, conversions: 60, roas: 5.2 },
    { name: 'Prospecting', spend: 540, conversions: 32, roas: 3.0 },
  ],
}

// 时间趋势（折线 / 面积 / 组合 可切换）
export const dataResultTrend: DataResult = {
  title: '近 7 天花费与转化趋势',
  summary: '花费稳步上行，转化同步提升，ROAS 维持在 3.2× 左右。',
  dataRange: '2026-10-01 至 2026-10-07',
  dataUpdated: '2026-11-02 17:48',
  queryType: 'trend', // 时间趋势 → 默认折线图（7.2.4.10）
  currencySymbol: '$',
  sql: `SELECT
  stat_date,
  SUM(spend) AS spend,
  ROUND(SUM(conversions) / NULLIF(SUM(clicks), 0) * 100, 2) AS cvr
FROM google_ads.campaign_daily
WHERE stat_date BETWEEN '2026-10-01' AND '2026-10-07'
GROUP BY stat_date
ORDER BY stat_date;`,
  columns: [
    { key: 'date', label: '日期', role: 'dim', define: '投放日期' },
    { key: 'spend', label: '花费', role: 'metric', unit: 'USD', currency: true, axis: 'left', define: '当日广告消耗' },
    { key: 'cvr', label: 'CVR', role: 'metric', unit: '%', axis: 'right', define: '转化率 = 转化 ÷ 点击' },
  ],
  rows: [
    { date: '10-01', spend: 520, cvr: 1.8 },
    { date: '10-02', spend: 560, cvr: 2.0 },
    { date: '10-03', spend: 610, cvr: 2.3 },
    { date: '10-04', spend: 580, cvr: 2.1 },
    { date: '10-05', spend: 640, cvr: 2.5 },
    { date: '10-06', spend: 660, cvr: 2.6 },
    { date: '10-07', spend: 640, cvr: 2.4 },
  ],
}

// Top 排名（条形图）
export const dataResultTopKeyword: DataResult = {
  title: '各关键词花费排名',
  summary: '5 个高花费零转化关键词合计浪费 $612，建议加入否定词。',
  dataRange: '近 7 天',
  dataUpdated: '2026-11-02 17:48',
  queryType: 'rank', // Top/Bottom 排名 → 默认条形图（7.2.4.10）
  currencySymbol: '$',
  sql: `SELECT
  keyword,
  SUM(spend) AS spend
FROM google_ads.keyword_daily
WHERE stat_date >= DATE_SUB(CURRENT_DATE(), INTERVAL 7 DAY)
  AND conversions = 0
GROUP BY keyword
ORDER BY spend DESC
LIMIT 10;`,
  columns: [
    { key: 'keyword', label: '关键词', role: 'dim', define: '搜索词 / 投放关键词' },
    { key: 'spend', label: '花费', role: 'metric', unit: 'USD', currency: true, define: '该关键词总消耗' },
  ],
  rows: [
    { keyword: 'cheap tv 65 inch', spend: 186 },
    { keyword: 'tv deals', spend: 142 },
    { keyword: 'best budget tv', spend: 118 },
    { keyword: '65 inch screen', spend: 94 },
    { keyword: 'tv sale', spend: 72 },
  ],
}

// ROI 走势（折线，双指标 ROI + CPA）
export const dataResultRoiDrop: DataResult = {
  title: '近 14 天 ROI 走势',
  summary: 'ROI 由 3.6× 下滑至 2.8×，拐点出现在 10-05 后，与 Holiday Sale CPA 抬升同步。',
  dataRange: '2026-09-24 至 2026-10-06',
  dataUpdated: '2026-11-02 17:48',
  queryType: 'abs-vs-ratio', // ROI 与 CPA 一比率一绝对 → 组合/折线，这里默认折线更直观，用 trend
  currencySymbol: '$',
  columns: [
    { key: 'date', label: '日期', role: 'dim', define: '统计日期' },
    { key: 'roi', label: 'ROI', role: 'metric', unit: '×', axis: 'left', define: '广告销售额 ÷ 广告花费' },
    { key: 'cpa', label: 'CPA', role: 'metric', unit: 'USD', currency: true, axis: 'right', define: '每次转化成本' },
  ],
  rows: [
    { date: '09-24', roi: 3.6, cpa: 21 },
    { date: '09-26', roi: 3.5, cpa: 22 },
    { date: '09-28', roi: 3.4, cpa: 23 },
    { date: '09-30', roi: 3.3, cpa: 24 },
    { date: '10-02', roi: 3.1, cpa: 26 },
    { date: '10-04', roi: 2.9, cpa: 27 },
    { date: '10-06', roi: 2.8, cpa: 28.6 },
  ],
}

// 各广告系列 CPA 对比（柱状）
export const dataResultCampaignCpa: DataResult = {
  title: '各广告系列 CPA 对比',
  summary: 'Holiday Sale CPA $28.6 明显高于目标 $20，Brand Search 与 Retargeting 达标。',
  dataRange: '近 7 天',
  dataUpdated: '2026-11-02 17:48',
  queryType: 'compare',
  currencySymbol: '$',
  columns: [
    { key: 'name', label: '广告系列', role: 'dim', define: '投放计划名称' },
    { key: 'cpa', label: 'CPA', role: 'metric', unit: 'USD', currency: true, define: '每次转化成本' },
  ],
  rows: [
    { name: 'Holiday Sale', cpa: 28.6 },
    { name: 'Brand Search', cpa: 15.2 },
    { name: 'Retargeting', cpa: 12.8 },
  ],
}

// 花费占比（饼图）
export const dataResultSpendShare: DataResult = {
  title: '各广告系列花费占比',
  summary: 'Holiday Sale 占总花费 54%，预算集中度偏高。',
  dataRange: '近 7 天',
  dataUpdated: '2026-11-02 17:48',
  queryType: 'composition',
  currencySymbol: '$',
  columns: [
    { key: 'name', label: '广告系列', role: 'dim', define: '投放计划名称' },
    { key: 'share', label: '花费占比', role: 'metric', unit: '%', define: '该系列花费 ÷ 总花费' },
  ],
  rows: [
    { name: 'Holiday Sale', share: 54 },
    { name: 'Brand Search', share: 28 },
    { name: 'Retargeting', share: 18 },
  ],
}

// 转化漏斗
export const dataResultFunnel: DataResult = {
  title: 'Holiday Sale 转化漏斗',
  summary: '落地页到转化流失较大（落地 1,240 → 转化 86）。',
  dataRange: '近 7 天',
  dataUpdated: '2026-11-02 17:48',
  queryType: 'conversion', // 转化链路 → 默认漏斗图（7.2.4.10）
  sql: `SELECT '展示' AS stage, SUM(impressions) AS value FROM google_ads.campaign_daily WHERE campaign_name = 'Holiday Sale'
UNION ALL SELECT '点击', SUM(clicks) FROM google_ads.campaign_daily WHERE campaign_name = 'Holiday Sale'
UNION ALL SELECT '落地', SUM(landings) FROM google_ads.campaign_daily WHERE campaign_name = 'Holiday Sale'
UNION ALL SELECT '转化', SUM(conversions) FROM google_ads.campaign_daily WHERE campaign_name = 'Holiday Sale';`,
  columns: [
    { key: 'stage', label: '环节', role: 'dim', define: '转化链路环节' },
    { key: 'value', label: '人数', role: 'metric', unit: '次', define: '到达该环节的次数' },
  ],
  rows: [
    { stage: '展示', value: 100000 },
    { stage: '点击', value: 2100 },
    { stage: '落地', value: 1240 },
    { stage: '转化', value: 86 },
  ],
}
