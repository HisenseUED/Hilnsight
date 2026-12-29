// 图表/表格标题自动命名
// 事实源：需求 7.2.4.11（聚焦最细维度 + 核心指标 → 「各{维度} {指标}对比」）。

/** 维度优先级（从粗到细）：越靠后颗粒度越细 */
const DIM_LEVELS: { canonical: string; synonyms: string[] }[] = [
  { canonical: '站点', synonyms: ['站点', '国家', '美国站', '德国站', '日本站', '英国站'] },
  { canonical: '广告类型', synonyms: ['广告类型', 'SP', 'SB', 'SD', '推广'] },
  { canonical: '品类', synonyms: ['品类', '空调', '电视', '白电', '冰箱', '洗衣机'] },
  { canonical: '品牌', synonyms: ['品牌'] },
  { canonical: '型号', synonyms: ['型号', 'ASIN', '商品', 'SKU'] },
  { canonical: '关键词', synonyms: ['关键词', '搜索词', '长尾词', '品牌词', '否定词'] },
]

/** 指标识别（越具体越优先，排在前面的先匹配）；英文缩写需前后加空格 */
const METRIC_DEFS: { label: string; synonyms: string[]; en: boolean }[] = [
  { label: 'ROAS', synonyms: ['roas'], en: true },
  { label: 'ROI', synonyms: ['roi'], en: true },
  { label: 'ACoS', synonyms: ['acos'], en: true },
  { label: 'CPC', synonyms: ['cpc'], en: true },
  { label: 'CPM', synonyms: ['cpm'], en: true },
  { label: 'CPA', synonyms: ['cpa'], en: true },
  { label: '转化率', synonyms: ['转化率'], en: false },
  { label: '点击率', synonyms: ['点击率', 'ctr'], en: false },
  { label: '销售额', synonyms: ['销售额', '营收', 'gmv'], en: false },
  { label: '销量', synonyms: ['销量', '销售件数'], en: false },
  { label: '花费', synonyms: ['花费', '消耗', '花钱', 'spend'], en: false },
  { label: '预算', synonyms: ['预算'], en: false },
  { label: '曝光', synonyms: ['曝光', '展示'], en: false },
  { label: '点击', synonyms: ['点击'], en: false },
  { label: '转化', synonyms: ['转化'], en: false },
]

const MAX_DISPLAY = 18 // 前端展示最大字符
const MAX_TITLE = 30 // 上限

/**
 * 根据用户问题生成标题：取最细维度 + 核心指标 → 「各{维度} {指标}对比」。
 * 命不中时返回 fallback（如传入的原始标题）。
 */
export function buildChartTitle(question: string, fallback = ''): string {
  const q = question.toLowerCase()

  // 最细维度：从细到粗找第一个命中（DIM_LEVELS 越靠后越细，故倒序找）
  let dim = ''
  for (let i = DIM_LEVELS.length - 1; i >= 0; i--) {
    if (DIM_LEVELS[i].synonyms.some((s) => q.includes(s.toLowerCase()))) {
      dim = DIM_LEVELS[i].canonical
      break
    }
  }

  // 核心指标：按"越具体越优先"顺序匹配第一个
  let metric = ''
  let metricEn = false
  for (const m of METRIC_DEFS) {
    if (m.synonyms.some((s) => q.includes(s.toLowerCase()))) {
      metric = m.label
      metricEn = m.en
      break
    }
  }

  if (!dim || !metric) return fallback
  // 英文缩写指标前后加空格；中文指标不加
  return metricEn ? `各${dim} ${metric} 对比` : `各${dim}${metric}对比`
}

/** 展示用标题：超过 18 字符截断加「…」（上限 30，仍超则硬截到 30）*/
export function displayTitle(title: string): string {
  if (title.length <= MAX_DISPLAY) return title
  const capped = title.length > MAX_TITLE ? title.slice(0, MAX_TITLE) : title
  return `${capped.slice(0, MAX_DISPLAY)}…`
}

/** 是否被截断（用于判断悬浮是否显示全文 tooltip）*/
export function isTitleTruncated(title: string): boolean {
  return title.length > MAX_DISPLAY
}
