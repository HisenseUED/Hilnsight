// 模糊指标追问锁定：识别模糊指标 → 分类（默认补全 / 必须澄清）→ 插入澄清卡片 → 输入框回复意图路由。
// 事实源：需求「用户提出模糊问题时的追问锁定」+ Figma 342:10422。
import type { ClarifyCandidate, MetricClarify, ClarifyForm } from '@/types/conversation'

/* ============================================================
 * 1. 必须澄清类词典：模糊词 → 实质候选指标（2~6 个）
 *    仅当指标口径有多个实质候选、且默认值会误导理解时才澄清。
 * ============================================================ */
interface AmbiguousDef {
  /** 命中该模糊词的触发子串（任一出现即命中） */
  triggers: string[]
  /** 候选指标 */
  candidates: ClarifyCandidate[]
}

const AMBIGUOUS_DEFS: AmbiguousDef[] = [
  {
    // 「ROI」——口径有整体 / 自然 / 付费多个实质候选
    // 只要出现 roi（大小写/空格无关），且未明确口径（整体/付费/自然），即视为模糊
    triggers: ['roi'],
    candidates: [
      { key: 'OverallROI', label: '整体 ROI', hint: '全渠道口径' },
      { key: 'PaidROI', label: '付费 ROI（ROAS）', hint: '仅广告投放' },
      { key: 'OrganicROI', label: '自然流量 ROI', hint: '仅自然流量' },
    ],
  },
  {
    // 「效果 / 表现 / 怎么样」——未指明看哪个指标
    triggers: ['效果', '表现'],
    candidates: [
      { key: 'ROAS', label: '广告效率（ROAS）', hint: '广告销售额 ÷ 广告花费' },
      { key: 'CVR', label: '流量转化（CVR）', hint: '转化率' },
      { key: 'Revenue', label: '销售结果（销售额）', hint: 'Sellout Revenue' },
      { key: 'Overall', label: '综合评估', hint: '多维度汇总' },
    ],
  },
  {
    // 「成本 / 花费」——口径有多个
    triggers: ['成本', '花费', '花钱'],
    candidates: [
      { key: 'Spend', label: '广告花费（Spend）', hint: '总广告消耗' },
      { key: 'CPA', label: '转化成本（CPA）', hint: '每次转化成本' },
      { key: 'CPC', label: '单次点击成本（CPC）', hint: '每次点击成本' },
      { key: 'ACoS', label: '广告成本占比（ACoS）', hint: '广告花费 ÷ 广告销售额' },
    ],
  },
  {
    // 「销售规模 / 卖得怎么样」——销量 vs 销售额
    triggers: ['销售规模', '卖得', '销售情况', '卖得怎么样', '卖得好不好'],
    candidates: [
      { key: 'Units', label: '销量（Units）', hint: '销售件数' },
      { key: 'Revenue', label: '销售额（Revenue）', hint: '销售金额' },
      { key: 'Both', label: '两者都看', hint: '销量 + 销售额' },
    ],
  },
]

// 已明确口径的词：出现这些词说明用户已指明指标口径，不再视为模糊（避免过度追问）
const DISAMBIGUATED_HINTS = [
  '整体', '付费', '自然流量', 'roas', 'cvr', 'ctr', 'cpc', 'cpa', 'acos',
  '销量', '销售额', '转化率', '点击率',
]

/* ============================================================
 * 2. 默认补全类：缺省项直接用默认知识补全，不弹卡片
 *    目前：时间范围未填 → 默认近 N 天（N=7）
 * ============================================================ */
export const DEFAULT_TIME_WINDOW_DAYS = 7

/** 判断问题是否已显式给出时间范围 */
function hasExplicitTimeRange(text: string): boolean {
  return /今天|昨天|本周|本月|上周|上月|近\s*\d+\s*天|\d+\s*天内|最近|季度|年|日报|周报|月报|last\s*\d+|this (week|month)|today|yesterday/i.test(
    text,
  )
}

/* ============================================================
 * 3. 新口径匹配：输入框回复时，判断是否命中某个数据列字段
 *    （演示：用候选 label/key 关键词 + 常见指标词做模糊匹配）
 * ============================================================ */
const KNOWN_METRIC_FIELDS = [
  'ROAS', 'ROI', 'CVR', 'CTR', 'CPC', 'CPA', 'ACoS', '花费', '销售额', '销量',
  '转化', '点击', '曝光', '自然流量', '付费',
]

/* ============================================================
 * 识别入口
 * ============================================================ */
export type ClarifyDetect =
  | { kind: 'none' } // 无模糊，正常进场景
  | { kind: 'default-fill'; note: string } // 默认补全（时间范围），直接继续
  | { kind: 'clarify'; card: MetricClarify } // 单指标口径澄清，插入单选卡
  | { kind: 'clarify-form'; form: ClarifyForm } // 多字段补全，插入表单澄清卡（下拉/输入/文本域）

/* ============================================================
 * 表单澄清类：需要一次补全多个关键信息的模糊请求
 *   例：「帮我做个投放计划」「生成一份报告」「新建广告系列」
 *   —— 需补：目标平台(select)、预算(input)、补充说明(textarea) 等。
 * ============================================================ */
interface FormClarifyDef {
  triggers: string[]
  form: ClarifyForm
}

const FORM_CLARIFY_DEFS: FormClarifyDef[] = [
  {
    triggers: ['投放计划', '做个计划', '制定计划', '新建广告系列', '建广告系列', '创建系列', '开个新计划'],
    form: {
      question: '帮你制定投放计划前，先补充几个关键信息：',
      fields: [
        {
          key: 'platform',
          label: '目标投放平台',
          type: 'select',
          required: true,
          placeholder: '请选择平台',
          options: [
            { label: 'Google Ads', value: 'google' },
            { label: 'Meta Ads', value: 'meta' },
            { label: 'TikTok Ads', value: 'tiktok' },
          ],
        },
        {
          key: 'budget',
          label: '日预算（美元）',
          type: 'input',
          required: true,
          placeholder: '例如：500',
        },
        {
          key: 'note',
          label: '补充说明（选填）',
          type: 'textarea',
          placeholder: '目标受众、主推品类、投放周期等',
        },
      ],
    },
  },
  {
    triggers: ['生成报告', '出一份报告', '做份报告', '写个报告', '投放报告'],
    form: {
      question: '生成报告前，先确认报告口径：',
      fields: [
        {
          key: 'scope',
          label: '报告范围',
          type: 'select',
          required: true,
          placeholder: '请选择范围',
          options: [
            { label: '账户整体', value: 'account' },
            { label: '单个广告系列', value: 'campaign' },
            { label: '关键词维度', value: 'keyword' },
          ],
        },
        {
          key: 'range',
          label: '时间范围',
          type: 'date-range',
          required: true,
        },
        {
          key: 'focus',
          label: '重点关注（选填）',
          type: 'textarea',
          placeholder: '如：重点看 ROI 下滑原因、Top 花费系列等',
        },
      ],
    },
  },
]

/**
 * 识别用户问题：
 * 1. 命中「必须澄清」词典 → 返回澄清卡片
 * 2. 否则若缺时间范围 → 默认补全近 7 天（不弹卡片）
 * 3. 否则无模糊
 */
export function detectClarify(input: string): ClarifyDetect {
  const text = input.trim()
  // 归一化：转小写 + 去所有空白，做大小写/空格无关的子串匹配
  const norm = text.toLowerCase().replace(/\s+/g, '')
  // 用户是否已明确口径（已指明具体指标，则不再追问）
  const disambiguated = DISAMBIGUATED_HINTS.some((h) => norm.includes(h.toLowerCase().replace(/\s+/g, '')))

  // —— 表单澄清类（多字段补全：下拉 / 输入 / 文本域）——
  for (const def of FORM_CLARIFY_DEFS) {
    if (def.triggers.some((t) => norm.includes(t.toLowerCase().replace(/\s+/g, '')))) {
      return { kind: 'clarify-form', form: def.form }
    }
  }

  // —— 必须澄清类 ——
  for (const def of AMBIGUOUS_DEFS) {
    const term = def.triggers.find((t) => norm.includes(t.toLowerCase().replace(/\s+/g, '')))
    if (term && !disambiguated) {
      return {
        kind: 'clarify',
        card: {
          lead: '询问信息还不够明确，需要你补充一个关键信息，我好帮你落地。',
          title: '问题澄清',
          originalText: text,
          ambiguousTerm: term,
          candidates: def.candidates,
        },
      }
    }
  }

  // —— 默认补全类：缺时间范围 → 近 7 天 ——
  if (!hasExplicitTimeRange(text)) {
    return {
      kind: 'default-fill',
      note: `未指定时间范围，已默认取近 ${DEFAULT_TIME_WINDOW_DAYS} 天。`,
    }
  }

  return { kind: 'none' }
}

/* ============================================================
 * 意图路由：待澄清卡片存在时，对用户下一条输入做路由
 * ============================================================ */
export type ClarifyRoute =
  | { type: 'option'; candidate: ClarifyCandidate; resolvedText: string } // 命中候选选项
  | { type: 'new-metric'; field: string; resolvedText: string } // 命中新口径（数据列字段）
  | { type: 'new-question' } // 切换新问题

// 序数词 → 索引（第一个/1/a…）
const ORDINALS: RegExp[] = [
  /第?一(个)?|^1$|^a$/i,
  /第?二(个)?|^2$|^b$/i,
  /第?三(个)?|^3$|^c$/i,
  /第?四(个)?|^4$|^d$/i,
  /第?五(个)?|^5$|^e$/i,
  /第?六(个)?|^6$|^f$/i,
]

/**
 * 对输入做意图路由：
 * - 命中卡片候选（「我要 ROAS」「第二个」「选转化成本」）→ option
 * - 命中新口径（「自然流量的 ROAS」等数据列字段）→ new-metric
 * - 否则 → new-question（切换新问题）
 */
export function routeReply(input: string, card: MetricClarify): ClarifyRoute {
  const raw = input.trim()
  const lower = raw.toLowerCase()

  // 1) 序数命中
  const ordIndex = ORDINALS.findIndex((re) => re.test(raw))
  if (ordIndex >= 0 && card.candidates[ordIndex]) {
    const c = card.candidates[ordIndex]
    return { type: 'option', candidate: c, resolvedText: buildResolved(card.originalText, c.label) }
  }

  // 2) 文本命中候选（label / key 关键词）
  for (const c of card.candidates) {
    const labelCore = c.label.replace(/[（）()]/g, ' ').toLowerCase()
    const tokens = [c.key.toLowerCase(), ...labelCore.split(/[\s/、·]+/).filter((x) => x.length >= 2)]
    if (tokens.some((tk) => tk && lower.includes(tk))) {
      return { type: 'option', candidate: c, resolvedText: buildResolved(card.originalText, c.label) }
    }
  }

  // 3) 命中新口径（数据列字段）—— 回复里出现已知指标字段，但不是候选项
  const field = KNOWN_METRIC_FIELDS.find((f) => raw.includes(f) || lower.includes(f.toLowerCase()))
  if (field) {
    return { type: 'new-metric', field, resolvedText: raw }
  }

  // 4) 其余视为新问题
  return { type: 'new-question' }
}

/** 用候选指标重建一条明确的问题文本 */
function buildResolved(original: string, candidateLabel: string): string {
  return `${original}（按「${candidateLabel}」口径）`
}
