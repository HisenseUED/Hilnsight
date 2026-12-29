import { computed } from 'vue'
import type { AppConfig, ConversationScene, ConversationTurn } from '@/types/conversation'
import { useI18n } from '@/i18n'
import { errorScenarios } from '@/data/errorFallback'
import {
  funnelConversion,
  campaignRows,
  keywordRows,
  dataResultCampaign,
  dataResultTrend,
  dataResultTopKeyword,
  dataResultFunnel,
  dataResultRoiDrop,
  dataResultSpendShare,
} from '@/data/charts'

/**
 * 应用配置（改产品名/助手名/头像/首屏推荐改这里）。
 * 文案全部来自 i18n 字典，语言切换时随之重建 —— 符合「数据与呈现分离」。
 */
export function useAppConfig() {
  const { t } = useI18n()
  return computed<AppConfig>(() => ({
    productName: t('product.name'),
    agentName: t('product.name'),
    agentAvatar: 'H',
    statusPill: t('welcome.statusPill'),
    welcome: t('welcome.greeting'),
    composerPlaceholder: t('composer.placeholder'),
    recommendations: [t('rec.sellingPoint'), t('rec.competitors'), t('rec.urgentAnomaly')],
    platforms: [
      { value: 'google', label: 'Google Ads' },
      { value: 'meta', label: 'Meta Ads' },
      { value: 'tiktok', label: 'TikTok Ads' },
    ],
  }))
}

/**
 * 对话剧本（事实源：skill references/domain/ad-scenarios.md + 原型 React 产物 conversation-data.ts）。
 * 覆盖需求文档 D.5 的四类风险：诊断(低) / 优化(高) / 素材(中) / 日报(低)，
 * 另含与侧栏历史问题一一对应的 ROI / 关键词 / 预算场景，点历史即进真实对话。
 * 文案此处保留中文剧本（演示剧本以中文为主，界面壳层文案走 i18n）。
 */
export const scenarios: ConversationScene[] = [
  /* ===== 图表样式演示（第一期：确认 8 种视图样式）===== */
  {
    id: 'chart-demo',
    title: '看各广告系列的数据图表',
    trigger: ['图表', '数据图表', '各广告系列', '看图表', '图表样式', 'chart'],
    risk: 'low',
    turns: [
      {
        id: 't1',
        userText: '看各广告系列的数据图表',
        execution: {
          conclusion: '已汇总近 7 天各广告系列的花费、转化与 ROAS，可切换表格/柱/条/折线/面积/饼/漏斗/组合视图查看。',
          actions: [{ id: 'a1', label: '拉取近 7 天投放数据' }],
          steps: [
            { id: 's1', title: '拉取账户近 7 天投放数据', status: 'completed' },
            { id: 's2', title: '按系列聚合指标', status: 'completed' },
          ],
        },
        assistant: {
          content: '下面是各广告系列的多指标数据，默认柱状图，点工具栏「切换视图」可切到表格或其它图表类型。',
          dataResult: dataResultCampaign,
        },
      },
      {
        id: 't2',
        userText: '看近 7 天的趋势',
        assistant: {
          content: '近 7 天花费与转化率的趋势如下（默认折线图，可切面积图 / 组合图看双轴）。',
          dataResult: dataResultTrend,
        },
      },
      {
        id: 't3',
        userText: '关键词花费排名',
        assistant: {
          content: '高花费关键词排名（默认条形图），以及转化漏斗如下。',
          dataResult: dataResultTopKeyword,
        },
      },
      {
        id: 't4',
        userText: '转化漏斗',
        assistant: {
          content: 'Holiday Sale 的转化漏斗：',
          dataResult: dataResultFunnel,
        },
      },
    ],
  },

  /* ===== ROI 下降诊断（低风险，只读）—— 对应侧栏「为什么ROI下降了？」 ===== */
  {
    id: 'roi-drop',
    title: '为什么 ROI 下降了？',
    trigger: ['ROI下降', 'ROI 下降', '为什么ROI', 'ROI drop', 'why did roi'],
    risk: 'low',
    turns: [
      {
        id: 't1',
        userText: '为什么ROI下降了？',
        execution: {
          conclusion: '已定位近 14 天 ROI 从 3.6× 下滑到 2.8×，主因是 Holiday Sale 的 CPA 抬升。',
          actions: [
            { id: 'a1', label: '拉取 Google Ads 近 14 天数据' },
            { id: 'a2', label: '归因分析', artifactId: 'art-roi-table' },
          ],
          steps: [
            { id: 's1', title: '拉取账户近 14 天投放数据', status: 'completed' },
            { id: 's2', title: '按系列拆解 ROI 变化', status: 'completed' },
            { id: 's3', title: '定位主要拖累项并归因', status: 'completed' },
          ],
        },
        assistant: {
          content:
            'ROI 较近 7 日均值下滑 6%，主要由「空调线」两条高花费计划拖累，属**结构性问题**而非大盘走弱。整体 ROI 由 **3.6× 降至 2.8×**，下滑集中在 Holiday Sale：其 CPA 从 $21 升到 $28.6，吃掉了其余系列的增益。',
          dataResult: dataResultRoiDrop,
          artifacts: [{ id: 'art-roi-table', type: 'table', title: '各系列 ROI 归因', rows: campaignRows }],
          reasons: [
            '空调_356卡位近 6h ROI 4.1，低于基准 5.5（-25%），贡献 32% 空调线花费',
            '电视_5核心超支且零转化，直接拉低整体 ROI',
            '部分核心词 CVR 环比下降，转化端走弱',
          ],
          recommendedActions: [
            '暂停「电视_5核心」并观察 48 小时',
            '对 Campaign A 高花费无转化关键词加否定词并下调预算 15%',
            '检查变频空调核心词落地页与竞价排名',
          ],
          followUps: ['优化 CPA 偏高的系列', '看 Holiday Sale 的转化漏斗', '对比上一周期'],
        },
      },
    ],
  },

  /* ===== 投放表现诊断（低风险，只读）===== */
  {
    id: 'diagnose',
    title: '投放表现诊断',
    trigger: ['诊断', '表现', '投放效果'],
    risk: 'low',
    turns: [
      {
        id: 't1',
        userText: '诊断我的 Google 广告表现',
        execution: {
          conclusion: '已分析账户近 7 天 3 个广告系列，发现 1 个 CPA 偏高、2 个达标。',
          actions: [
            { id: 'a1', label: '拉取 Google Ads 数据' },
            { id: 'a2', label: '分析指标', artifactId: 'art-table' },
          ],
        },
        assistant: {
          content:
            '近 7 天整体 ROAS 稳定在 3.2×，花费与转化同步上升。其中 **Holiday Sale** 的 CPA 达到 $28.6，明显高于目标 $20，建议优先优化。',
          dataResult: dataResultCampaign,
          artifacts: [{ id: 'art-table', type: 'table', title: '广告系列明细', rows: campaignRows }],
          followUps: ['优化 CPA 偏高的系列', '看 Holiday Sale 的转化漏斗', '对比上一周期'],
        },
      },
    ],
  },

  /* ===== 关键词高花费无转化（低风险，只读）—— 对应侧栏「哪些关键词花费高但没转化」 ===== */
  {
    id: 'keyword-no-convert',
    title: '哪些关键词花费高但没转化',
    trigger: ['关键词花费高', '花费高但没转化', '关键词没转化', "keywords cost a lot"],
    risk: 'low',
    turns: [
      {
        id: 't1',
        userText: '哪些关键词花费高但没转化',
        execution: {
          conclusion: '已筛出 5 个「高花费零转化」关键词，合计浪费约 $612，建议否词或降出价。',
          actions: [
            { id: 'a1', label: '扫描搜索词报告' },
            { id: 'a2', label: '筛选高花费零转化词', artifactId: 'art-keyword-table' },
          ],
          steps: [
            { id: 's1', title: '拉取近 7 天搜索词报告', status: 'completed' },
            { id: 's2', title: '按花费与转化过滤', status: 'completed' },
            { id: 's3', title: '生成否词与降价建议', status: 'completed' },
          ],
        },
        assistant: {
          content:
            '有 3 个关键词花费偏高但转化为 0/极低，合计无效花费约 **$612**，建议今日内处置。其中 "cheap tv 65 inch" 花费最高、转化为 0，匹配到大量低意图流量。',
          dataResult: dataResultTopKeyword,
          artifacts: [{ id: 'art-keyword-table', type: 'keyword-table', title: '高花费零转化关键词', rows: keywordRows }],
          reasons: [
            'running shoes 与商品相关性低，流量泛化导致无效消耗',
            '电视核心词落地页转化断层，点击后流失严重',
            '洗衣机词竞价过高导致 ROI 不达标',
          ],
          recommendedActions: [
            'running shoes 加入否定词并暂停',
            '电视核心词检查落地页与库存',
            '洗衣机词下调出价 10%-15%',
          ],
          followUps: ['把这些词加入否定词', '收紧匹配方式', '看落地页跳出率'],
        },
      },
    ],
  },

  /* ===== 出价与预算优化（高风险，写操作）—— 对应侧栏「空调预算是否超耗」 ===== */
  {
    id: 'optimize',
    title: '出价与预算优化',
    trigger: ['优化 CPA', '降下来', '优化预算', '调整出价', '空调预算', '预算是否超耗', 'budget overspent'],
    risk: 'medium',
    turns: [
      {
        id: 't1',
        userText: '优化 CPA 偏高的广告系列',
        execution: {
          conclusion: '已定位 Holiday Sale 的转化流失环节，并生成出价与预算优化方案。',
          actions: [{ id: 'a1', label: '分析转化漏斗', artifactId: 'art-funnel' }],
          steps: [
            { id: 's1', title: '拉取 Holiday Sale 投放数据', status: 'completed' },
            { id: 's2', title: '分析漏斗各环节转化', status: 'completed' },
            { id: 's3', title: '生成出价与预算建议', status: 'completed' },
          ],
        },
        assistant: {
          content:
            '**Holiday Sale** 落地页到转化的流失较大，主要集中在加购到支付环节。',
          dataResult: dataResultFunnel,
          artifacts: [{ id: 'art-funnel', type: 'chart', title: 'Holiday Sale 转化漏斗', spec: funnelConversion }],
          recommendedActions: [
            '日预算 $200 → $150，收敛低效时段投放',
            '出价策略改为目标 CPA $20，优先保量再压成本',
            '优化落地页加购到支付流程，减少流失',
          ],
          followUps: ['按建议调整预算与出价', '各系列 ROI 对比', '生成今天的投放摘要'],
        },
      },
    ],
  },

  /* ===== 按建议调整预算与出价（高风险写操作，强确认 + 待批准阻断）===== */
  {
    id: 'optimize-apply',
    title: '调整预算与出价',
    trigger: ['按建议调整预算与出价', '执行优化方案'],
    risk: 'high',
    turns: [
      {
        id: 't1',
        userText: '按建议调整预算与出价',
        execution: {
          conclusion: '已核对 Holiday Sale 下受影响的广告组，调整需要你确认后才会执行。',
          actions: [],
        },
        assistant: {
          content: '将按上一轮建议调整 **Holiday Sale** 的预算与出价。这是写操作，请在下方确认。',
          confirm: {
            riskLevel: 'high',
            question: '确认调整 Holiday Sale 的预算与出价？',
            confirmLabel: '确认调整',
            fields: [
              { key: 'object', label: '对象', value: '广告系列 Holiday Sale（Google Ads）' },
              { key: 'action', label: '动作', value: '日预算 $200 → $150；出价策略 → 目标 CPA $20' },
              { key: 'impact-scope', label: '影响范围', value: '该系列下 3 个广告组、12 条广告' },
              { key: 'consequence', label: '后果', value: '预计日花费下降约 25%，转化量可能短期波动' },
              { key: 'operator', label: '操作人', value: '当前登录用户（哈利）' },
            ],
          },
          approvalOutcomes: {
            confirm: '已调整 Holiday Sale：日预算 $150，出价策略为目标 CPA $20。建议 3 天后复盘转化量。',
            cancel: '已取消，Holiday Sale 的预算与出价保持不变。',
            later: '先放着，预算与出价暂不调整。需要时告诉我「按建议调整预算与出价」。',
          },
          followUps: ['生成今天的投放摘要', '帮我生成一版素材脚本'],
        },
      },
    ],
  },

  /* ===== 投放日报（低风险，只读）—— 对应侧栏「生成今天的投放摘要，要求对比昨天」 ===== */
  {
    id: 'daily-summary',
    title: '生成今日投放摘要',
    trigger: ['投放摘要', '投放日报', '生成今天的投放', '对比昨天', 'ad placement summary'],
    risk: 'low',
    turns: [
      {
        id: 't1',
        userText: '生成今天的投放摘要，要求对比昨天',
        execution: {
          conclusion: '已汇总今日投放数据并与昨日对比：花费持平、转化 +8%、ROAS 由 3.0× 升至 3.2×。',
          actions: [
            { id: 'a1', label: '拉取今日与昨日数据' },
            { id: 'a2', label: '生成对比摘要' },
          ],
          steps: [
            { id: 's1', title: '拉取今日 / 昨日投放数据', status: 'completed' },
            { id: 's2', title: '计算环比变化', status: 'completed' },
            { id: 's3', title: '汇总花费结构与结论', status: 'completed' },
          ],
        },
        assistant: {
          content:
            '**今日投放摘要（对比昨日）**：消耗 $640（与昨日持平），转化 28（环比 **+8%**），ROAS 由 3.0× 升至 **3.2×**；整体量增但需关注花费集中度。',
          dataResult: dataResultSpendShare,
          reasons: [
            '规模增长健康，销售增速快于消耗',
            'ROAS 提升主要来自高转化系列的流量承接改善',
            '花费仍集中在 Holiday Sale（占 54%），存在集中度风险',
          ],
          recommendedActions: [
            '维持高 ROI 计划预算，承接更多转化',
            '对超支零转化计划及时止损',
            '降低单一系列预算集中度，分散风险',
          ],
          deliverables: [
            { name: '今日投放摘要_2026-11-02.pdf', typeLabel: 'PDF', sizeLabel: '482 KB' },
            { name: '今日投放数据明细.xlsx', typeLabel: 'XLSX', sizeLabel: '126 KB' },
          ],
          followUps: ['看各系列明细', '降低预算集中度', '生成一周趋势'],
        },
      },
    ],
  },

  /* ===== 首页推荐问题 1：用户卖点价值 ===== */
  {
    id: 'selling-points',
    title: '海信 65E7Q 的用户卖点价值',
    trigger: ['卖点价值', '用户卖点', 'selling points'],
    risk: 'low',
    turns: [
      {
        id: 't1',
        userText: '海信 65E7Q 的用户卖点价值是什么？',
        execution: {
          conclusion: '已汇总近 90 天评论与搜索词，提炼出 4 个核心用户卖点。',
          actions: [{ id: 'a1', label: '分析用户评论与搜索词' }],
          steps: [
            { id: 's1', title: '拉取近 90 天商品评论与搜索词', status: 'completed' },
            { id: 's2', title: '提取高频关注点并聚类', status: 'completed' },
            { id: 's3', title: '按提及占比排序卖点', status: 'completed' },
          ],
        },
        assistant: {
          content:
            '## 核心卖点（按用户提及占比）\n\n1. **画质与亮度**（38%）：Mini LED 分区控光，明亮环境下观感突出。\n2. **游戏体验**（27%）：144Hz 高刷 + 低延迟，主机玩家关注度高。\n3. **性价比**（21%）：同尺寸段价格低于主要竞品 10%–15%。\n4. **系统流畅度**（14%）：开机与应用切换速度获得正面评价。\n\n> 建议广告文案优先主打「画质 + 游戏」，价格优势作为转化促进点。',
          recommendedActions: [
            '素材首屏突出 Mini LED 对比演示',
            '游戏人群单独建组，使用 144Hz 作为核心词',
            '落地页增加与竞品的价格对比模块',
          ],
          followUps: ['海信 65E7Q 的竞品是谁？', '为 TikTok 系列生成短视频脚本', '诊断我的 Google 广告表现'],
        },
      },
    ],
  },

  /* ===== 首页推荐问题 2：竞品 ===== */
  {
    id: 'competitors',
    title: '海信 65E7Q 的竞品',
    trigger: ['竞品', 'competitors'],
    risk: 'low',
    turns: [
      {
        id: 't1',
        userText: '海信 65E7Q 的竞品是谁？',
        execution: {
          conclusion: '已对比同尺寸、同价位段产品，识别出 3 个主要竞品。',
          actions: [{ id: 'a1', label: '检索同价位竞品' }],
          steps: [
            { id: 's1', title: '按尺寸与价位筛选同类产品', status: 'completed' },
            { id: 's2', title: '对比核心参数与广告词重合度', status: 'completed' },
            { id: 's3', title: '评估竞争强度', status: 'completed' },
          ],
        },
        assistant: {
          content:
            '## 主要竞品\n\n- **TCL 65C845**：价格接近，Mini LED 分区更多，与我方搜索词重合度最高（约 62%）。\n- **三星 Q70D 65"**：品牌溢价明显，价格高约 20%，主打 QLED 与生态。\n- **小米 S Pro 65**：价格更低，主攻性价比人群，广告词重合度约 41%。\n\n整体来看，**TCL 65C845** 是最直接的竞争对手，建议在核心词上重点防守。',
          reasons: [
            'TCL 与我方核心词竞价重叠度高，易推高 CPC',
            '小米在价格敏感词上更具优势，转化抢占明显',
          ],
          recommendedActions: [
            '核心词出价保持，同时加强品牌词与对比词布局',
            '对价格敏感人群强调赠品或以旧换新',
          ],
          followUps: ['海信 65E7Q 的用户卖点价值是什么？', '当前最紧急的异常是什么？'],
        },
      },
    ],
  },

  /* ===== 首页推荐问题 3：最紧急的异常 ===== */
  {
    id: 'urgent-anomaly',
    title: '当前最紧急的异常',
    trigger: ['最紧急的异常', '紧急异常', 'urgent anomaly'],
    risk: 'medium',
    turns: [
      {
        id: 't1',
        userText: '当前最紧急的异常是什么？',
        execution: {
          conclusion: '已扫描全账户近 24 小时指标，发现 1 项需立即处理的异常。',
          actions: [{ id: 'a1', label: '扫描账户异常' }],
          steps: [
            { id: 's1', title: '拉取近 24 小时各系列指标', status: 'completed' },
            { id: 's2', title: '对比历史基线检测偏离', status: 'completed' },
            { id: 's3', title: '按影响金额排序异常', status: 'completed' },
          ],
        },
        assistant: {
          content:
            '## 最紧急：电视_5核心 花费异常\n\n近 6 小时花费 **$412**，达到日预算的 **206%**，但转化为 **0**，属于「超支且零转化」，每小时仍在产生约 **$69** 的无效消耗。\n\n其余异常（影响较小）：\n\n- 空调_356卡位 ROI 4.1，低于基准 5.5\n- 3 个关键词 CPC 环比上升超过 30%',
          dataResult: dataResultCampaign,
          reasons: [
            '电视_5核心 近期被竞品抢占展示位，出价被动拉高',
            '落地页近期改版后，加购链路出现转化断点',
          ],
          recommendedActions: [
            '立即暂停「电视_5核心」并观察 48 小时',
            '检查落地页加购按钮与库存状态',
            '为该系列设置日预算上限与异常告警',
          ],
          followUps: ['优化 CPA 偏高的系列', '哪些关键词花费高但没转化', '为什么ROI下降了？'],
        },
      },
    ],
  },

  /* ===== 模糊问题追问演示（集中展示各形态，方便演示讲解）=====
   * 1. 单选澄清卡 · 待处理（可操作，可选「其他」自定义输入）
   * 2. 单选澄清卡 · 已提交（预置结束态，含自定义口径示例）
   * 3. 表单澄清卡 · 待处理（可操作，可选「其他」自定义输入）
   * 4. 表单澄清卡 · 已提交（预置结束态，含自定义口径示例）
   * 注：产品澄清卡无「跳过」，故不再演示「已跳过」态。 */
  {
    id: 'clarify-showcase',
    title: '模糊问题追问演示',
    trigger: [],
    risk: 'low',
    turns: [
      {
        id: 't1',
        userText: '最近 ROI 怎么样？',
        assistant: {
          content: '这是「单选澄清卡 · 待处理」。可以直接选候选项，也可以选「其他」自己填一个口径；下方还带一个时间范围选择器：',
          metricClarify: {
            lead: '询问信息还不够明确，需要你补充一个关键信息，我好帮你落地。',
            title: '问题澄清',
            originalText: '最近 ROI 怎么样？',
            ambiguousTerm: 'roi',
            candidates: [
              { key: 'OverallROI', label: '整体 ROI', hint: '全渠道口径' },
              { key: 'PaidROI', label: '付费 ROI（ROAS）', hint: '仅广告投放' },
              { key: 'OrganicROI', label: '自然流量 ROI', hint: '仅自然流量' },
            ],
            // 同时追问时间范围：展示日期范围组件
            dateRange: { label: '请选择时间范围', required: true },
          },
        },
      },
      {
        id: 't2',
        userText: '上个月卖得怎么样？',
        assistant: {
          content: '这是「单选澄清卡 · 已提交」：用户选了「其他」并自行输入了口径。',
          metricClarify: {
            lead: '询问信息还不够明确，需要你补充一个关键信息，我好帮你落地。',
            title: '问题澄清',
            originalText: '上个月卖得怎么样？',
            ambiguousTerm: '卖得',
            candidates: [
              { key: 'Units', label: '销量（Units）', hint: '销售件数' },
              { key: 'Revenue', label: '销售额（Revenue）', hint: '销售金额' },
              { key: 'Both', label: '两者都看', hint: '销量 + 销售额' },
            ],
            dateRange: { label: '请选择时间范围', required: true },
            preset: {
              state: 'submitted',
              label: '退货率调整后的净销量（自定义口径）',
              values: { dateRange: '2026-10-01 至 2026-10-31' },
            },
          },
        },
      },
      {
        id: 't4',
        userText: '帮我做个投放计划',
        assistant: {
          content: '这是「表单澄清卡 · 待处理」。平台下拉里也有「其他（自行输入）」选项：',
          clarify: {
            question: '帮你制定投放计划前，先补充几个关键信息：',
            fields: [
              {
                key: 'platform', label: '目标投放平台', type: 'select', required: true, placeholder: '请选择平台',
                options: [
                  { label: 'Google Ads', value: 'google' },
                  { label: 'Meta Ads', value: 'meta' },
                  { label: 'TikTok Ads', value: 'tiktok' },
                ],
              },
              { key: 'budget', label: '日预算（美元）', type: 'input', required: true, placeholder: '例如：500' },
              { key: 'note', label: '补充说明（选填）', type: 'textarea', placeholder: '目标受众、主推品类、投放周期等' },
            ],
          },
        },
      },
      {
        id: 't5',
        userText: '帮我做个投放计划，渠道是线下门店',
        assistant: {
          content: '这是「表单澄清卡 · 已提交」：投放平台一栏选了「其他」并填了自定义渠道。',
          clarify: {
            question: '帮你制定投放计划前，先补充几个关键信息：',
            fields: [
              {
                key: 'platform', label: '目标投放平台', type: 'select', required: true,
                options: [
                  { label: 'Google Ads', value: 'google' },
                  { label: 'Meta Ads', value: 'meta' },
                  { label: 'TikTok Ads', value: 'tiktok' },
                ],
              },
              { key: 'budget', label: '日预算（美元）', type: 'input', required: true },
              { key: 'note', label: '补充说明（选填）', type: 'textarea' },
            ],
            preset: {
              state: 'submitted',
              values: {
                platform: '线下门店联合推广（自定义渠道）',
                budget: '300',
                note: '配合周末促销活动，优先覆盖门店周边 5km',
              },
            },
          },
        },
      },
    ],
  },

  /* ===== 报错兜底演示（7.2.9）：点下方推荐问题即可模拟 8 种失败场景 ===== */
  {
    id: 'error-showcase',
    title: '报错兜底演示',
    trigger: [],
    risk: 'low',
    turns: [
      {
        id: 't1',
        userText: '演示一下前端报错兜底',
        assistant: {
          content:
            '## 前端报错兜底演示\n\n点击输入框上方的推荐问题（可用「换一批」切换），即可模拟下面 8 种失败场景，输入框上方会出现对应的 Alert 条：\n\n- **模拟断网** / **模拟超时** / **模拟执行报错** / **模拟服务维护** / **模拟数据源故障** / **模拟查询失败** → 主按钮「重试」，重新提交原问题\n- **模拟无权限** → 主按钮「联系管理员」\n- **模拟登录失效** → 主按钮「重新登录」\n\n也可以直接在输入框发送上面这些关键词。关闭浏览器网络（真实断网）同样会触发「网络异常」。',
          followUps: errorScenarios.map((s) => s.trigger),
        },
      },
    ],
  },

  /* ===== 广告素材生成（中风险）===== */
  {
    id: 'creative',
    title: '广告素材生成',
    trigger: ['生成素材', '文案', '脚本'],
    risk: 'medium',
    turns: [
      {
        id: 't1',
        userText: '为 TikTok 系列生成短视频脚本',
        execution: {
          conclusion: '已生成 3 版 TikTok 短视频脚本，可直接采用或继续调整。',
          actions: [{ id: 'a1', label: '生成素材' }],
          steps: [
            { id: 's1', title: '理解卖点与投放目标', status: 'completed' },
            { id: 's2', title: '生成脚本文案', status: 'completed' },
            { id: 's3', title: '合规自检', status: 'completed' },
          ],
        },
        assistant: {
          content:
            '为你准备了 3 版竖版短视频脚本，主打「限时折扣 + 真实开箱」。\n\n1. **开箱惊喜版**：前 3 秒快速开箱，突出到手价。\n2. **痛点共鸣版**：用场景痛点切入，引出产品解决方案。\n3. **达人口播版**：模拟达人测评语气，强信任感。',
          deliverables: [
            { name: 'TikTok 短视频脚本_3版.docx', typeLabel: 'DOCX', sizeLabel: '64 KB' },
          ],
          followUps: ['把第 1 版扩写成完整分镜', '换成 Meta Reels 风格', '生成对应的广告文案'],
        },
      },
    ],
  },
]

export function matchScene(input: string): ConversationScene | undefined {
  const text = input.trim()
  let best: ConversationScene | undefined
  let bestLen = 0
  for (const scene of scenarios) {
    for (const kw of scene.trigger) {
      if (text.includes(kw) && kw.length > bestLen) {
        best = scene
        bestLen = kw.length
      }
    }
  }
  return best
}

/**
 * 构造一轮对话（turn）：
 * - 命中预设剧本 → 复用该剧本首轮的执行过程与助手回复，但用户气泡用「用户真实输入的原文」；
 * - 未命中 → 回显原文 + 一段通用演示回复。
 * 用于：首条消息建场景、以及在当前对话里追问（多轮）时追加一轮。
 */
export function buildTurn(input: string): ConversationTurn {
  const text = input.trim()
  const matched = matchScene(text)
  const id = `t-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`

  if (matched) {
    const base = matched.turns[0]
    return {
      id,
      userText: text, // 气泡显示用户真实输入
      execution: base?.execution,
      assistant: base?.assistant,
    }
  }

  // 未命中：回显 + 通用回复
  return {
    id,
    userText: text,
    assistant: {
      content:
        '已收到你的消息。这是一个演示回复——当前输入未命中预设剧本，所以回显你的原文。你可以继续在本对话里追问，或试试发送一段很长的多行文字（超过 8 行）看用户气泡的「展开」效果。',
      followUps: ['为什么ROI下降了？', '诊断我的 Google 广告表现', '帮我生成一版素材脚本'],
    },
  }
}

/**
 * 回显/新建场景：首条消息时建立一个新对话场景（命中剧本则直接用该剧本，否则用原文建场景）。
 */
export function buildEchoScene(input: string): ConversationScene {
  const text = input.trim()
  return {
    id: `chat-${Date.now()}`,
    title: text.slice(0, 20) || '新对话',
    trigger: [],
    risk: 'low',
    turns: [buildTurn(text)],
  }
}
