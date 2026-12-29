// 数值 / 货币 / 坐标轴格式化工具
// 事实源：需求 7.2.4.13（数值缩写）+ 7.2.4.12（坐标轴 / 时间轴）。

/* ============================================================
 * 7.2.4.13 指标数值缩写：K / M / B / T + 两位四舍五入 + 进位边界
 *   执行顺序：先按绝对值判断初始单位 → 除以对应除数 → 四舍五入到两位；
 *   若舍入后 ≥ 1000，升级到下一单位再保留两位。
 *   小于 1000 的原值直接显示整数（不强制补 .00）。
 * ============================================================ */

const UNITS: { threshold: number; divisor: number; suffix: string }[] = [
  { threshold: 1_000_000_000_000, divisor: 1_000_000_000_000, suffix: 'T' },
  { threshold: 1_000_000_000, divisor: 1_000_000_000, suffix: 'B' },
  { threshold: 1_000_000, divisor: 1_000_000, suffix: 'M' },
  { threshold: 1_000, divisor: 1_000, suffix: 'K' },
]

/**
 * 缩写格式化：
 * - |n| < 1000 → 原值整数（如 999 → "999"）
 * - 否则取对应单位，除后四舍五入两位；若 ≥ 1000 进位到下一单位。
 * 例：999→999；1000→1.00K；999999→1.00M；7735.4→7.74K；1_000_000→1.00M
 */
export function abbreviateNumber(n: number): string {
  if (!Number.isFinite(n)) return String(n)
  const sign = n < 0 ? '-' : ''
  let abs = Math.abs(n)

  if (abs < 1000) {
    // 小于 1000：显示整数（四舍五入到整数，不补小数）
    return sign + String(Math.round(abs))
  }

  // 找到初始单位（从大到小，第一个满足 abs >= threshold）
  let idx = UNITS.findIndex((u) => abs >= u.threshold)
  if (idx < 0) idx = UNITS.length - 1 // 理论不会发生（已排除 <1000）

  let value = abs / UNITS[idx].divisor
  let rounded = Math.round(value * 100) / 100 // 四舍五入两位

  // 进位：舍入后 ≥ 1000 且还有更大单位 → 升级
  if (rounded >= 1000 && idx > 0) {
    idx -= 1
    value = abs / UNITS[idx].divisor
    rounded = Math.round(value * 100) / 100
  }

  return sign + rounded.toFixed(2) + UNITS[idx].suffix
}

/** 千分位（整数或保留原小数）：1234567 → "1,234,567" */
export function thousands(n: number): string {
  if (!Number.isFinite(n)) return String(n)
  const [int, dec] = String(n).split('.')
  const withSep = int.replace(/\B(?=(\d{3})+(?!\d))/g, ',')
  return dec ? `${withSep}.${dec}` : withSep
}

/**
 * 货币缩写：缩写值前加币种符号（7.2.4.13 货币类）。
 * 例：formatCurrency(1_200_000, '$') → "$1.20M"
 */
export function formatCurrency(n: number, symbol = '$'): string {
  const abbr = abbreviateNumber(n)
  // 负数符号保留在最前：-$1.00K
  if (abbr.startsWith('-')) return `-${symbol}${abbr.slice(1)}`
  return `${symbol}${abbr}`
}

/** 百分比：保留两位 + %（如 2.4 → "2.40%"）*/
export function formatPercent(n: number, digits = 2): string {
  return `${n.toFixed(digits)}%`
}

/* ============================================================
 * 7.2.4.12 坐标轴 / 时间轴格式化
 * ============================================================ */

/** 轴标题："指标名（单位）"，无单位时只显示指标名 */
export function axisTitle(name: string, unit?: string): string {
  return unit ? `${name}（${unit}）` : name
}

/**
 * 数值轴刻度格式化：带千分位；大数自动缩写。
 * 供 ECharts axisLabel.formatter 使用。
 */
export function axisValueLabel(v: number): string {
  if (Math.abs(v) >= 1000) return abbreviateNumber(v)
  return thousands(v)
}

/**
 * 时间轴格式化（按跨度自适应）：
 * - ≤7 天：MM-DD
 * - 8~90 天：MM-DD（刻度由图表 interval 控制为每周一个）
 * - >90 天：YYYY-MM
 * - 跨年强制带年份
 * 入参 dates 为 ISO 或可被 Date 解析的字符串数组，返回与之对应的标签数组。
 */
export function formatTimeAxis(dates: string[]): string[] {
  if (!dates.length) return []
  const parsed = dates.map((d) => new Date(d))
  const first = parsed[0]
  const last = parsed[parsed.length - 1]
  const spanDays = Math.round((last.getTime() - first.getTime()) / 86_400_000) + 1
  const crossYear = first.getFullYear() !== last.getFullYear()

  const mm = (d: Date) => String(d.getMonth() + 1).padStart(2, '0')
  const dd = (d: Date) => String(d.getDate()).padStart(2, '0')

  return parsed.map((d) => {
    if (spanDays > 90) return `${d.getFullYear()}-${mm(d)}` // YYYY-MM
    if (crossYear) return `${d.getFullYear()}-${mm(d)}-${dd(d)}` // 跨年带年份
    return `${mm(d)}-${dd(d)}` // MM-DD
  })
}
