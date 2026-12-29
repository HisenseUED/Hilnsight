// 全量数据推导：给「全量数据展示」面板提供本次回答涉及的全部查询。
// - DataResult.fullData 有值 → 直接使用；
// - 否则自动推导两条查询：① 汇总（即对话里图表/表格所用的那条）② 明细（按日期 × 维度拆开）。
// 明细数值由「种子随机」生成：同一结果每次打开都一致，便于演示。
import type { DataColumn, DataResult, FullDataQuery } from '@/types/conversation'

type Row = Record<string, string | number>

/** 默认元信息（原型演示用） */
const META = { source: 'google_ads', dialect: 'mysql', skill: 'overseas-ads-scene' }

/** 明细按日拆分的天数与截止日 */
const DETAIL_DAYS = 14
const DETAIL_END = new Date(2026, 10, 1) // 2026-11-01

/** 维度本身是日期时，明细改按广告系列拆分 */
const CAMPAIGNS = ['Holiday Sale', 'Brand Search', 'Retargeting', 'Prospecting']
const CAMPAIGN_WEIGHTS = [0.42, 0.27, 0.19, 0.12]

/* ---------- 种子随机（xorshift），保证可复现 ---------- */
function hashStr(s: string): number {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0 || 1
}
function seeded(seed: number): () => number {
  let x = seed
  return () => {
    x ^= x << 13
    x ^= x >>> 17
    x ^= x << 5
    return ((x >>> 0) % 10000) / 10000
  }
}

/* ---------- 指标口径判断 ---------- */
// 可加总指标（花费 / 次数类）按份额拆分；比率类（ROAS / CPA / CVR / 占比…）在基准值附近浮动
function isAdditive(col: DataColumn): boolean {
  if (col.role !== 'metric') return false
  if (col.unit === '次') return true
  return col.unit === 'USD' && !/cpa|cpc/i.test(col.key)
}

function roundFor(col: DataColumn, v: number): number {
  if (col.unit === '次') return Math.round(v)
  if (col.unit === '%') return Math.round(v * 10) / 10
  return Math.round(v * 100) / 100
}

function fmtDate(d: Date): string {
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${m}-${day}`
}

/** 「MM-DD」补全年份（SQL 里用完整日期）*/
function withYear(v: string | number): string {
  const s = String(v)
  return /^\d{2}-\d{2}$/.test(s) ? `2026-${s}` : s
}

/** 字段名（SQL 用）*/
function fieldOf(col: DataColumn): string {
  const map: Record<string, string> = { name: 'campaign_name', date: 'stat_date', keyword: 'keyword', stage: 'stage' }
  return map[col.key] ?? col.key
}

function tableOf(dim: DataColumn | undefined): string {
  return dim?.key === 'keyword' ? 'google_ads.keyword_daily' : 'google_ads.campaign_daily'
}

/** 指标的聚合表达式：可加总用 SUM，比率用 AVG */
function aggExpr(col: DataColumn): string {
  return isAdditive(col) ? `SUM(${col.key})` : `ROUND(AVG(${col.key}), 2)`
}

/* ---------- 汇总查询（对话里图表 / 表格所用）---------- */
function summaryQuery(data: DataResult): FullDataQuery {
  const dim = data.columns.find((c) => c.role === 'dim')
  const metrics = data.columns.filter((c) => c.role === 'metric')
  const sql =
    data.sql ??
    [
      `-- 汇总：${data.title}`,
      'SELECT',
      [`  ${dim ? fieldOf(dim) : 'dim'}`, ...metrics.map((m) => `  ${aggExpr(m)} AS ${m.key}`)].join(',\n'),
      `FROM ${tableOf(dim)}`,
      "WHERE stat_date >= DATE_SUB(CURRENT_DATE(), INTERVAL 7 DAY)",
      `GROUP BY ${dim ? fieldOf(dim) : 'dim'};`,
    ].join('\n')
  return {
    title: `${data.title}（汇总）`,
    ...META,
    sql,
    columns: data.columns,
    rows: data.rows,
    currencySymbol: data.currencySymbol,
  }
}

/* ---------- 明细查询（按日期 × 维度拆分）---------- */
function detailQuery(data: DataResult): FullDataQuery | null {
  const dim = data.columns.find((c) => c.role === 'dim')
  const metrics = data.columns.filter((c) => c.role === 'metric')
  if (!dim || !metrics.length || !data.rows.length) return null

  const rand = seeded(hashStr(data.title))
  const jitter = (lo: number, hi: number) => lo + (hi - lo) * rand()
  const rows: Row[] = []

  const dateCol: DataColumn = { key: 'stat_date', label: '日期', role: 'dim', define: '统计日期' }

  if (dim.key === 'date') {
    // 维度本身是日期 → 每天再按广告系列拆开
    const campCol: DataColumn = { key: 'campaign', label: '广告系列', role: 'dim', define: '投放计划名称' }
    for (const base of data.rows) {
      CAMPAIGNS.forEach((camp, ci) => {
        const r: Row = { [dim.key]: base[dim.key], campaign: camp }
        for (const m of metrics) {
          const b = Number(base[m.key]) || 0
          const v = isAdditive(m) ? b * CAMPAIGN_WEIGHTS[ci] * jitter(0.85, 1.15) : b * jitter(0.85, 1.15)
          r[m.key] = roundFor(m, v)
        }
        rows.push(r)
      })
    }
    const sql = [
      `-- 明细：${data.title}（按日期 × 广告系列拆分）`,
      'SELECT',
      ['  stat_date', '  campaign_name', ...metrics.map((m) => `  ${aggExpr(m)} AS ${m.key}`)].join(',\n'),
      `FROM ${tableOf(dim)}`,
      `WHERE stat_date BETWEEN '${withYear(data.rows[0][dim.key])}' AND '${withYear(data.rows[data.rows.length - 1][dim.key])}'`,
      'GROUP BY stat_date, campaign_name',
      'ORDER BY stat_date, campaign_name;',
    ].join('\n')
    return {
      title: '按日期 × 广告系列明细',
      ...META,
      sql,
      columns: [dim, campCol, ...metrics],
      rows,
      currencySymbol: data.currencySymbol,
    }
  }

  // 其它维度 → 每个维度值再按近 14 天逐日拆开
  const days: string[] = []
  for (let i = DETAIL_DAYS - 1; i >= 0; i--) {
    const d = new Date(DETAIL_END)
    d.setDate(d.getDate() - i)
    days.push(fmtDate(d))
  }
  for (const day of days) {
    for (const base of data.rows) {
      const r: Row = { stat_date: day, [dim.key]: base[dim.key] }
      for (const m of metrics) {
        const b = Number(base[m.key]) || 0
        const v = isAdditive(m) ? (b / DETAIL_DAYS) * jitter(0.6, 1.4) : b * jitter(0.85, 1.15)
        r[m.key] = roundFor(m, v)
      }
      rows.push(r)
    }
  }
  const sql = [
    `-- 明细：${data.title}（按日期 × ${dim.label}拆分）`,
    'SELECT',
    ['  stat_date', `  ${fieldOf(dim)}`, ...metrics.map((m) => `  ${aggExpr(m)} AS ${m.key}`)].join(',\n'),
    `FROM ${tableOf(dim)}`,
    `WHERE stat_date BETWEEN '${days[0]}' AND '${days[days.length - 1]}'`,
    `GROUP BY stat_date, ${fieldOf(dim)}`,
    `ORDER BY stat_date, ${fieldOf(dim)};`,
  ].join('\n')
  return {
    title: `按日期 × ${dim.label}明细`,
    ...META,
    sql,
    columns: [dateCol, dim, ...metrics],
    rows,
    currencySymbol: data.currencySymbol,
  }
}

/** 取一个结果的全量数据查询列表（面板按此顺序渲染为「查询 1 / 查询 2 …」）*/
export function buildFullData(data: DataResult): FullDataQuery[] {
  if (data.fullData?.length) return data.fullData
  const out: FullDataQuery[] = [summaryQuery(data)]
  const detail = detailQuery(data)
  if (detail) out.push(detail)
  return out
}
