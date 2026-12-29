---
name: hilnsight-prototype
description: "⚠️ 硬约束（最高优先级）：任何「生成/新建海外投放助手界面」的需求，必须先输出「界面架构需求文档」并经用户明确确认，确认后的下一轮才写代码；禁止同一轮里既出需求文档又动工程。本 skill 是「海外投放助手」智能体产品的前端界面原型参考，产出可直接给前端照抄样式的可运行工程。技术栈固定为 Vite + Vue 3 + TypeScript + Element Plus + ECharts（vue-echarts），品牌视觉保留 Pangea Design Token（主色 #00AAA6）并映射到 Element Plus 的 --el-* CSS 变量。当用户要构建海外投放助手 / 广告投放 AI 助手 / Google·Meta·TikTok Ads 投放诊断·优化·素材生成的对话式界面，或提到沉浸式工作台、对话流、执行过程 L1/L2/L3、动作 Badge、澄清表单、确认卡片、产物面板、对话内 ECharts 图表产物（投放趋势/转化漏斗/地域/花费占比），或用 Vue3 + Element Plus + ECharts 写该助手前端时使用。覆盖需求规格化、四层信息模型、Element Plus←Pangea 主题映射、ECharts 主题绑定、组件体系与质量门禁。"
---

# Agent Overseas Ads Skill

「海外投放助手」智能体产品的 **Vue 3 + Element Plus** 前端界面原型参考。

本 skill 的设计思想蓝本是海信《智能体产品交互设计指南 V1.4》（四层信息模型、执行过程透明、状态语言、风险分级等交互契约），规则已全部写进本 skill，不依赖其它 skill。技术栈上，指南的 React 参考实现用 React + shadcn + Tailwind，本 skill 是 **Vue 3 + Element Plus + ECharts**，组件实现、token 体系、工程脚手架全部重做。

## 本 skill 的定位（务必先读）

| 项 | 内容 |
|---|---|
| 性质 | **前端界面原型 skill**。产出可运行的 Vue 工程，核心价值是**让前端直接把样式复制过去**，不用再调样式 |
| 业务域 | 写死「海外投放助手」：Google / Meta / TikTok Ads 的投放诊断、出价与预算优化、广告素材生成 |
| 技术栈 | Vite + Vue 3 (`<script setup>` + TS) + Element Plus + ECharts（`vue-echarts`） |
| 品牌视觉 | 保留 Pangea Design Token（主色 `#00AAA6`），映射到 Element Plus 的 `--el-*` CSS 变量 |
| 图表 | ECharts，作为**对话内产物**出现在助手回复里（趋势/漏斗/地域/占比），**不做独立看板页** |
| 样式 | SCSS + scoped；语义化 class，样式写得干净可提取，禁止把样式散成难抄的工具类堆 |
| 数据 | mock（原型演示）；**不产出任何后端代码、不接真实投放 API、不引状态管理库** |

## 🔧 维护说明：本 skill 是海外投放助手的单一事实源（务必遵守）

本 skill **专属于「海外投放助手」这一条产品线**，不服务其它项目。模板里的业务内容（产品名、剧本、文案、品牌视觉）都已针对该产品定制，是有意为之，不需要"通用化"。

**改动流程（硬规则）**：以后对 UI / 交互 / token / 图标 / 剧本的任何调整，**必须先改 skill 本身（模板 + 文档），再由 skill 生成/同步到交付工程**；**不要只改生成出来的工程**（如某个 `hilnsight-agent/`），否则 skill 与交付物会漂移，skill 失去单一事实源的意义。

一次调整要同步的落点：

| 改了什么 | 要同步到 |
|---|---|
| 组件 / 样式 / token / 图标 / 剧本 / 数据 | `assets/templates/vue-starter/` 对应文件（+ 必要时 `package.json` / `package-lock.json`） |
| 技术约定、门禁、token 值、结构说明 | `SKILL.md` + `references/`（`theme/design-tokens.md`、`overview/quality-gates.md`、`overview/project-structure.md`、`overview/extension-map.md` 等相关文件） |

**收尾自检**：改完把 `assets/templates/vue-starter/` 拷到临时目录，从零 `npm install` + `npm run gate`（check:tokens + 类型检查 + 构建）必须通过。并确认文档里没有和新基线矛盾的旧描述（如旧圆角值、旧图标说法）。通过后再据此生成/更新交付工程。

> 简记：**改动 = 改 skill（模板 + 文档）→ 自检 gate → 再生成交付工程**。工程是 skill 的产物，不是事实源。

## 🚦 最高优先级：两阶段强制门（先确认需求文档，再写代码）

**任何「生成/新建海外投放助手界面」的需求，必须分两个回合完成，禁止在同一轮里既出需求文档又出工程代码。**

| 阶段 | 你要做的 | 你**禁止**做的 |
|---|---|---|
| **阶段一（本轮）** | 有限轮澄清（最多 1–2 轮，一次性打包问）→ 逐项判断能否用配置/mock 覆盖 → 输出**界面架构需求文档** → 明确请用户确认 → 结束本轮回复，停下等待 | ❌ 创建/修改任何工程文件（含脚手架初始化、复制模板、`npm install`、起 dev server、写组件/页面）<br>❌ 同一条回复里继续进入生成<br>❌ 自问自答"已确认，我继续" |
| **阶段二（用户确认后的下一轮）** | 按已确认文档起脚手架 → 生成 → 类型检查 → 质量门禁 → 交付 | ❌ 偏离已确认文档（要改先说明） |

**判定「已确认」的唯一标准**：用户在**看到需求文档之后**给出明确肯定答复。用户最初那句需求、回答澄清问题、你自己推断"应该没问题"都**不算**确认。

**需求文档只写在对话回复里**——不落盘成工程文件、不放进产出目录、不渲染成页面。

需求规格化流程与文档模板见 [requirement-intake.md](references/overview/requirement-intake.md)。

## 🚦 第二道门：交付物只能是可运行的海外投放助手应用

阶段二的唯一合法产物是一个**能跑起来的沉浸式工作台**——左对话 / 右产物面板，落在用户工作目录的独立 Vue 工程里。以下形态都是错的：设计规范导览站、组件画廊、落地页、配置 JSON 编辑器、把需求文档渲染成页面、无法真正走通一轮对话的静态占位页。

**自检**：产物首屏必须能让用户**发起一次投放委托**（欢迎语 + 3–5 个可点击的投放场景推荐 + 输入区），并能走通至少一轮「委托 → 执行过程 → 结论 → 可点击/可查看产物（含对话内图表）」。

## 固定技术约定

- Vue 3 **组合式 API + `<script setup lang="ts">`**，不用选项式、不用 class。
- **不引入状态管理库**（Pinia/Vuex 都不要），状态用 `ref`/`reactive`/`provide-inject`，归属应用壳层或最近合适组件。
- 组件优先用 **Element Plus**（`el-button`/`el-input`/`el-card`/`el-form` 等）；二次封装只做**业务语义收口**，不自建平行的按钮/输入框基础控件。
- **图标统一用 Arco 图标库** `@arco-design/web-vue/es/icon`（按需 named import，如 `IconPlus`/`IconHome`/`IconCheck`）。**只用图标组件，不引 Arco 组件库、不引 Arco 全量样式**，与 Element Plus 组件共存——这是对"不自建平行体系"的**唯一例外**（Element 官方图标偏细且少，故改用 Arco）。图标走 `currentColor` + `:size`/`:stroke-width`，颜色由组件 CSS 的 `color` 驱动；模板已在 `styles/element-pangea-theme.scss` 补了 `.arco-icon{width:1em;height:1em;…}` 基础规则（因为没引 Arco 样式），新增图标无需再处理尺寸。
- 图表统一 **ECharts via `vue-echarts`**，主题取自 [echarts-theme.md](references/theme/echarts-theme.md) 的 Pangea 调色盘，**不在图表 option 里散写 hex**。
- 颜色**只用 Pangea 映射后的 Element 变量/SCSS 变量**（见 [design-tokens.md](references/theme/design-tokens.md)），**禁止裸 hex/rgb**。
- 样式用 **SCSS + `scoped`**，语义化 class 命名（如 `.ads-message__header`）；避免行内样式堆砌、避免难以提取的工具类长串——因为前端要**照抄**。
- **数据与呈现分离**：对话剧本、图表数据都放 mock 数据文件，**不在模板里内嵌示例数据**。

## 四层信息模型（交互骨架，来自蓝本，技术栈无关）

任何新能力先归位到这四层之一，不要混层：

1. **委托 Delegation**：意图输入 Composer + 首屏投放场景推荐。
2. **对话 Conversation**：用户消息 / 助手消息（头像+名称开场）/ 澄清表单卡片 / 确认卡片。
3. **过程 Process**：执行过程 L1/L2/L3（拉数据→分析→给建议），结论优先、过程默认收起、**绝不硬造 L2**。当前模板不渲染动作 Badge（`actions` 数据保留）。
4. **产物 Artifact**：**对话内 ECharts 图表块** + 数据结果块（表格/图表切换），点「全量数据」在右侧面板打开；推荐动作分节承载建议。有真实产物才可点击。

## 全局交互规则（结论版，细则见 references）

| 规则 | 一句话结论 |
|---|---|
| 首屏引导 | 欢迎语 + 核心能力 + 3–5 个可点击投放场景推荐，禁止"有什么可以帮你"式模糊引导 |
| 身份开场 | 每轮助手侧以头像 + 名称开场 |
| 执行过程 | 结论优先、过程默认收起；只有执行中默认展开；层级反映真实复杂度，不硬造 L2；不把内部调用做成可点击 |
| 追问澄清 | ≤2 项自然语言，>2 项表单卡片（字段 ≤10 / 按钮 ≤3 / 主按钮 ≤1）；**本产品澄清卡只有「提交」、不提供跳过**（v0.1.1 产品决定，优先于公司规范的「可跳过」）；提交后转只读 |
| 操作确认 | 高风险（改预算/改出价/暂停/批量调整/发布）走 `ConfirmCard` 强确认，含对象/动作/影响范围/后果/操作人五字段；只挂在「即将执行」那一轮；未决定时输入框整体阻断；决定后结果回写同一轮 |
| 结果与产物 | 交付物是一等公民，结论文字不算交付；对话流只放摘要，图表/明细作为可查看产物 |
| 状态语言 | 执行中 / 等待回复 / 等待批准 / 完成未读 / 已提交，五种唯一不互借；"等待批准"用 danger 语义 |
| 风险分级 | 低（只读诊断直接执行）/ 中（轻量确认）/ 高（强确认 + 完整字段），写操作不得静默执行 |
| 无障碍 | WCAG AA；纯图标按钮有 `aria-label`；触控 ≥44px；图表有文本摘要/替代说明 |

## Skill 索引

### 先读（生成前）
| 文件 | 适用 |
|---|---|
| [overview/interaction-design.md](references/overview/interaction-design.md) | **交互设计全局规则总纲**：四层模型 / 首屏引导 / L1·L2·L3 / 追问澄清 / 操作确认与待批准阻断 / 五状态 / 风险分级 / 无障碍 / 动效 + 视觉数值契约（断点·对话区·侧栏·间距·卡片宽·字号·圆角·图标）。交互理念源自海信《智能体产品交互设计指南 V1.4》，视觉数值与技术栈已换算到本 skill，**以本文件为准** |
| [overview/requirement-intake.md](references/overview/requirement-intake.md) | 需求规格化流程 + 需求文档模板 + 确认闸门 |
| [overview/quality-gates.md](references/overview/quality-gates.md) | G0–G9 质量门禁 + 样式可复制性 + 反面清单 |
| [overview/project-structure.md](references/overview/project-structure.md) | Vue 工程结构、产物落点、交付校验命令 |
| [overview/extension-map.md](references/overview/extension-map.md) | 要加新东西时查：改哪个文件、别碰哪个文件 |
| [pages/](references/pages/) | 典型页面：工作台主页面状态机/编排、管理中心页；含完整一轮流程 |

### 主题
| 文件 | 适用 |
|---|---|
| [theme/design-tokens.md](references/theme/design-tokens.md) | Element Plus `--el-*` ← Pangea Token 映射总表（主色 #00AAA6） |
| [theme/echarts-theme.md](references/theme/echarts-theme.md) | ECharts 主题，调色盘绑定 Pangea 语义色 |

### 组件（Element Plus 实现）
| 文件 | 适用 |
|---|---|
| [components/shell/](references/components/shell/) | 沉浸式工作台壳：左对话 + 右产物面板布局、响应式降级（WorkbenchShell / SessionSidebar / ArtifactPanel） |
| [components/conversation/](references/components/conversation/) | 对话流、用户/助手消息、Composer、欢迎屏、澄清卡(ClarifyCard)、澄清表单卡(ClarifyFormCard)、高风险确认卡(ConfirmCard)、报错兜底(ErrorAlert)、对话目录(ConversationToc) |
| [components/process/](references/components/process/) | 执行过程 L1/L2/L3、shimmer 运行态 + 计时（ExecutionProcess） |
| [components/artifact/](references/components/artifact/) | 产物面板 + 对话内 ECharts 图表块（ChartBlock/ChartView）、数据结果块(DataResultBlock)、全量数据面板(FullDataPanel)、各类明细表(CampaignTable/KeywordTable/ResultTable)、SQL 面板(SqlPanel)、建议清单(SuggestionList) |
| components/admin/ | 管理中心：智能体 / 用户 / 数据源 / 元数据 / 权限等页面（AdminView + admin/*，经 useAppView 与工作台切换） |

### 业务域（海外投放）
| 文件 | 适用 |
|---|---|
| [domain/ad-glossary.md](references/domain/ad-glossary.md) | ROAS/CPA/CTR/广告系列/受众 等术语与指标口径 |
| [domain/ad-scenarios.md](references/domain/ad-scenarios.md) | 典型委托剧本（诊断表现 / 优化出价 / 生成素材） |
| [domain/ad-platforms.md](references/domain/ad-platforms.md) | Google / Meta / TikTok Ads 概念映射 |

## 预览与交付

需求文档确认后：从 `assets/templates/vue-starter/` 初始化工程 → `npm install` → 跑类型检查/构建确认无错 → 启动 `npm run dev` 并告知预览地址 → 交付前过 [quality-gates.md](references/overview/quality-gates.md)。页面空白/编译报错由你定位修复，不把报错抛给用户。
