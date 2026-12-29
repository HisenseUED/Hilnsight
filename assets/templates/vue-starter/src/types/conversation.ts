// 对话 / 执行 / 产物 / 图表 的 TS 契约
// 事实源：skill references/components/*、artifact/README.md 的 ChartSpec

export type Platform = 'google' | 'meta' | 'tiktok'

/* ---------- 图表产物 ---------- */
export type ChartSpec =
  | {
      kind: 'trend'
      title: string
      summary: string
      x: string[]
      series: { name: string; data: number[]; axis?: 'left' | 'right' }[]
    }
  | { kind: 'funnel'; title: string; summary: string; stages: { name: string; value: number }[] }
  | { kind: 'pie'; title: string; summary: string; items: { name: string; value: number }[] }
  | { kind: 'bar'; title: string; summary: string; categories: string[]; values: number[] }

/* ============================================================
 * 数据结果（表格 + 多类型图表统一模型）
 * 事实源：需求 7.2.4（数据表格与图表）。同一份数据可切换 8 种视图。
 * ============================================================ */

/** 视图类型：表格 + 7 种图 */
export type DataViewType =
  | 'table'
  | 'bar' // 柱状图
  | 'hbar' // 条形图
  | 'line' // 折线图
  | 'area' // 面积图
  | 'pie' // 饼图
  | 'funnel' // 漏斗图
  | 'combo' // 组合图（双轴）

/** 列元数据：维度 or 指标，指标带单位与定义 */
export interface DataColumn {
  key: string
  label: string
  /** 维度（分类）or 指标（数值） */
  role: 'dim' | 'metric'
  /** 指标单位，如 USD / 次 / %；用于坐标轴标题 */
  unit?: string
  /** 指标/维度定义，表头问号 tooltip 展示 */
  define?: string
  /** 组合图里走右轴（相对值/单位值类指标：CTR/CVR/CPC/ROAS…） */
  axis?: 'left' | 'right'
  /** 是否货币类（缩写前加币种符号） */
  currency?: boolean
}

export interface DataResult {
  /** 自动命名的标题（7.2.4.11），最细维度 + 核心指标 */
  title: string
  /** 结论摘要（展示在图表下方） */
  summary?: string
  /** 数据范围，如「近 7 天」或「2026-08-25 至 2026-09-22」 */
  dataRange: string
  /** 数据更新时间，精确到分钟，如「2026-11-02 17:48」 */
  dataUpdated: string
  /** 列定义（首列通常是维度，其余为指标） */
  columns: DataColumn[]
  /** 行数据：对象数组，key 对齐 columns.key */
  rows: Record<string, string | number>[]
  /** 默认视图类型（显式指定时优先；否则由 queryType 映射，7.2.4.10） */
  defaultView?: DataViewType
  /** 查询类型（用于映射默认视图，7.2.4.10） */
  queryType?: QueryType
  /** 币种符号（单国家本位币，多国家用 $）；默认 $ */
  currencySymbol?: string
  /** 生成该结果的 SQL（只读展示，7.2.4.7） */
  sql?: string
  /** 全量数据：本次回答涉及的全部查询（每条查询一张结果表 + SQL）。
   *  不填时由 utils/fullData 按结果自动推导（汇总 + 明细两条）。 */
  fullData?: FullDataQuery[]
}

/** 全量数据面板中的一条查询（一张结果表） */
export interface FullDataQuery {
  /** 查询说明，如「各广告系列汇总」 */
  title: string
  /** 数据源 */
  source: string
  /** SQL 方言 */
  dialect: string
  /** 执行该查询的技能 */
  skill: string
  /** 查询 SQL（只读） */
  sql: string
  /** 列定义 */
  columns: DataColumn[]
  /** 全量行数据 */
  rows: Record<string, string | number>[]
  /** 币种符号，默认 $ */
  currencySymbol?: string
}

/** 查询类型 → 默认视图（7.2.4.10） */
export type QueryType =
  | 'detail' // 明细查询 → 表格
  | 'compare' // 多对象对比 → 柱状图
  | 'rank' // Top/Bottom 排名 → 条形图
  | 'trend' // 时间趋势 → 折线图
  | 'trend-cumulative' // 趋势并强调累计量 → 面积图
  | 'composition' // 构成占比 → 饼图
  | 'multi-metric' // 多指标综合对比 → 组合图
  | 'periodic' // 周期性分布 → 柱状图
  | 'relation' // 对象与指标关系 → 条形图
  | 'conversion' // 转化链路 → 漏斗图
  | 'risk-matrix' // 多维风险矩阵 → 柱状图
  | 'abs-vs-ratio' // 绝对值与比率同时展示 → 组合图

/* ---------- 广告系列明细 ---------- */
export interface CampaignRow {
  name: string
  platform: Platform
  spend: number
  impressions: number
  clicks: number
  ctr: number
  conversions: number
  cpa: number
  roas: number
  health: 'good' | 'warn' | 'bad'
}

/* ---------- 优化建议 ---------- */
export interface Suggestion {
  id: string
  title: string
  detail: string
  impact: 'high' | 'medium' | 'low'
}

/* ---------- 执行过程 ---------- */
export type StepStatus = 'completed' | 'running' | 'pending'

export interface ExecutionStep {
  id: string
  title: string
  detail?: string
  status: StepStatus
}

export interface Execution {
  /** L1 一句话结论 */
  conclusion: string
  /** 动作 Badge（有 artifactId 才可点击） */
  actions: { id: string; label: string; artifactId?: string }[]
  /** L2/L3 步骤；简单任务可为空（不硬造 L2） */
  steps?: ExecutionStep[]
}

/* ---------- 产物 ---------- */
export type Artifact =
  | { id: string; type: 'chart'; title: string; spec: ChartSpec }
  | { id: string; type: 'table'; title: string; rows: CampaignRow[] }
  | { id: string; type: 'keyword-table'; title: string; rows: KeywordRow[] }
  | { id: string; type: 'suggestions'; title: string; items: Suggestion[] }

/* ---------- 澄清表单 ---------- */
export interface ClarifyField {
  key: string
  label: string
  type: 'select' | 'date-range' | 'radio' | 'input' | 'textarea'
  options?: { label: string; value: string }[]
  /** input / textarea / select 的占位提示 */
  placeholder?: string
  required?: boolean
}

/** 澄清卡预置结束态（用于演示对话直接展示「已提交 / 已跳过」）*/
export interface ClarifyPreset {
  state: 'submitted' | 'skipped'
  /** 已提交时的字段值（表单卡：key→显示文本；单选卡：用 label） */
  values?: Record<string, string>
  label?: string
}

export interface ClarifyForm {
  question: string
  fields: ClarifyField[] // >2 项才用表单卡
  /** 预置结束态：不填则为可编辑初始态 */
  preset?: ClarifyPreset
}

/* ---------- 消息与一轮对话 ---------- */
/* ---------- 对话内数据表格（对标 hiinsight-demo「Top 对象列表」）---------- */
export interface InlineTableData {
  /** 卡片标题，如「Top 对象列表」 */
  title: string
  /** 数据范围，如「近7天」 */
  dataRange: string
  /** 数据更新时间，如「2026-11-02 17:48」 */
  dataUpdated: string
  /** 列头 */
  columns: string[]
  /** 行数据（每行是单元格字符串数组，与 columns 对齐；最后一列如为优先级会渲染为 tag） */
  rows: string[][]
}

export interface AssistantMessage {
  content: string
  kind?: 'answer' | 'question'
  /** 对话内「已理解 + 问题」意图回显（对标 hiinsight-demo） */
  understoodQuestion?: string
  /** 内联在对话里的图表产物（主路径） */
  inlineCharts?: ChartSpec[]
  /** 内联在对话里的数据表格卡片（对标 hiinsight-demo「Top 对象列表」） */
  dataTable?: InlineTableData
  /** 可点击打开到产物面板的产物摘要 */
  artifacts?: Artifact[]
  /** 原因摘要（分节无序列表，对标 hiinsight-demo 的「原因摘要」） */
  reasons?: string[]
  /** 推荐动作（分节有序列表，对标 hiinsight-demo 的「推荐动作」） */
  recommendedActions?: string[]
  clarify?: ClarifyForm
  /** 内联在回复里的单指标口径澄清卡（单选 + 其他自定义输入）*/
  metricClarify?: MetricClarify
  followUps?: string[]
  /** 数据结果（表格 + 多类型图表统一块，7.2.4） */
  dataResult?: DataResult
  /** 产物：智能体生成的可下载交付物（报告 / 表格 / 文档等），卡片带下载图标 */
  deliverables?: Deliverable[]
  /** 思考耗时（秒），用于展示「思考完成 · 3.2s · 完成时间」；不填则不展示该行 */
  thinkingSeconds?: number
  /** 高风险写操作的强确认卡（五字段），只挂在「即将执行」那一轮 */
  confirm?: ConfirmCardData
  /** 用户对确认卡的决定；未决定且为最后一轮时输入框整体阻断 */
  decision?: Decision
  /** 决定后回写到同一轮的结果文案 */
  approvalOutcomes?: Record<Decision, string>
}

/* ---------- 确认卡（高风险五字段）---------- */
export type Decision = 'confirm' | 'cancel' | 'later'

export interface ConfirmField {
  key: 'object' | 'action' | 'impact-scope' | 'consequence' | 'operator'
  label: string
  value: string
}

export interface ConfirmCardData {
  riskLevel: 'medium' | 'high'
  question: string
  fields: ConfirmField[]
  /** 确认按钮文案（危险动作，type=danger） */
  confirmLabel: string
}

/* ---------- 产物（可下载交付物）---------- */
export interface Deliverable {
  /** 文件名（含扩展名） */
  name: string
  /** 文件类型标签：PDF / XLSX / DOCX / CSV / PNG… */
  typeLabel: string
  /** 大小标签，如「2.4 MB」 */
  sizeLabel: string
  /** 可选：下载地址（原型无则生成占位内容下载） */
  url?: string
}

/** 用户消息附带的文件（发送后在用户气泡上方以文件卡片展示）*/
export interface UserAttachment {
  name: string
  /** 类型标签：XLSX / CSV … */
  typeLabel: string
  /** 大小标签，如「86 KB」 */
  sizeLabel: string
}

export interface ConversationTurn {
  id: string
  userText: string
  /** 用户随消息发送的文件 */
  attachments?: UserAttachment[]
  execution?: Execution
  assistant?: AssistantMessage
}

export interface ConversationScene {
  id: string
  title: string
  trigger: string[] // 关键词，不跨场景重复/互为子串
  risk: 'low' | 'medium' | 'high'
  turns: ConversationTurn[]
}

/* ---------- 应用配置 ---------- */
export interface AppConfig {
  productName: string
  agentName: string
  agentAvatar: string // 字符/首字母，原型用（Hilnsight 用渐变「H」）
  /** 欢迎态大标题上方的状态胶囊（设计稿要求） */
  statusPill: string
  welcome: string
  /** Composer 占位文案（按语言切换） */
  composerPlaceholder: string
  recommendations: string[]
  platforms: { value: Platform; label: string }[]
}

/* ---------- 关键词明细（搜索词诊断产物） ---------- */
export interface KeywordRow {
  keyword: string
  platform: Platform
  spend: number
  clicks: number
  conversions: number
  matchType: '广泛' | '词组' | '精确'
  advice: '建议否词' | '收紧匹配' | '降低出价'
}

/* ---------- 模糊指标澄清（追问锁定） ---------- */
/** 一个候选指标（澄清卡片的单选项） */
export interface ClarifyCandidate {
  /** 候选指标的精确标识（点击后用它继续原问题） */
  key: string
  /** 展示文案 */
  label: string
  /** 可选：候选说明 */
  hint?: string
}

/** 一张「问题澄清」卡片的数据（插入对话流，不阻塞输入框） */
export interface MetricClarify {
  /** 卡片前的一句引导语（气泡） */
  lead: string
  /** 卡片标题（默认「问题澄清」） */
  title: string
  /** 原始模糊问题文本（点击候选后用它 + 候选继续原问题） */
  originalText: string
  /** 命中的模糊词（用于后续输入框回复的意图路由匹配） */
  ambiguousTerm: string
  /** 候选指标（2~6 个实质候选） */
  candidates: ClarifyCandidate[]
  /** 可选：同时追问时间范围（在候选下方加一个日期范围选择器）*/
  dateRange?: {
    label: string
    required?: boolean
  }
  /** 预置结束态：不填则为可编辑初始态 */
  preset?: ClarifyPreset
}
