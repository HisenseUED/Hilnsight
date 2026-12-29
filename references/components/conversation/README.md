---
name: hilnsight-conversation
description: "对话层组件：ConversationFlow / UserMessage / AssistantMessage / Composer / WelcomeScreen / ClarifyCard / ClarifyFormCard / ErrorAlert / ConversationToc。含 props/emits/数据契约、间距契约、状态语言、追问澄清与报错兜底的硬约束。"
user-invocable: false
---

# 对话层 Conversation

一轮对话的结构、消息渲染、追问澄清、报错兜底、对话目录。

> 与早期蓝本不同：本层**没有** `FollowUpSuggestions` 独立组件，后续引导（followUps）由 `WorkbenchView` 汇总成输入框上方的推荐问题行。高风险确认用内置 `ConfirmCard`（v0.1.2 补回）。追问澄清有**两种卡**：单指标口径卡 `ClarifyCard` 与多字段表单卡 `ClarifyFormCard`。以本文件为准。

## 组件清单（与实现对齐，共 10 个）

| 组件 | 职责 | 关键约束 |
|---|---|---|
| `ConversationFlow.vue` | 渲染一个场景的多轮对话（driver） | 数据来自 `data/scenarios.ts`，不内嵌 |
| `UserMessage.vue` | 用户消息，右对齐 + 附件卡 + >8 行折叠 + 复制 | 气泡最大宽 540px |
| `AssistantMessage.vue` | 助手消息：身份开场 + 执行过程 + 正文/图表/数据块/分节/澄清/底部操作 | 每轮必身份开场；运行态只露执行过程 |
| `Composer.vue` | 意图输入区（委托层入口，实现放对话域） | 单行/多行自适应；有附件强制多行；loading 转停止键 |
| `WelcomeScreen.vue` | 引导态欢迎屏（居中 Composer + 推荐场景） | 首屏引导，禁止"有什么可以帮你"式模糊 |
| `ClarifyCard.vue` | 单指标口径澄清卡（单选 + 其他自定义 + 可选时间范围） | 仅「提交」，无跳过；提交后转只读；保留 preset「已跳过」只读态仅供演示 |
| `ClarifyFormCard.vue` | 多字段表单澄清卡（>2 项） | 字段 ≤10、仅「提交」无跳过；提交后转只读 |
| `ConfirmCard.vue` | 高风险写操作强确认卡（五字段 + 确认/取消/稍后） | 只挂在即将执行那一轮；未决定时输入框阻断；决定后同一轮回写结果 |
| `ErrorAlert.vue` | 前端报错兜底条（断网/超时/无权限/登录失效等） | 对话区底部、输入框上方，钻进输入框后 26px |
| `ConversationToc.vue` | 右侧对话快捷目录（dash 轨道，hover 展开） | ≥2 轮且产物面板未开时才显示 |

---

## ConversationFlow
- **Props**：`scene: ConversationScene`、`running?: boolean`（仅最后一轮透传为运行态）。
- **Emits**：`open-artifact(id)` / `follow-up(text)` / `clarify-submit(values)` / `clarify-skip()` / `quote(text)` / `confirm-decide(turnId, decision)` —— 全部向上透传给 `WorkbenchView`。
- **结构**：遍历 `scene.turns`，每轮一个 `.flow__turn`（带 `data-turn-index` 供 TOC 定位）；有 `userText` 渲染 `UserMessage`，有 `assistant` 渲染 `AssistantMessage`。`running && i===最后一轮` 才把运行态传下去。
- **间距**：`.flow` 与 `.flow__turn` 均用 `gap: var(--ads-gap-turn)`。

## UserMessage
- **Props**：`text: string`、`attachments?: UserAttachment[]`。
- **结构**：附件卡区（气泡上方、右对齐、卡宽 240px）→ 气泡（`.user-message__bubble`，淡青绿 `--ads-primary-bg`，圆角 12px，max-width 540px）→ 气泡下方复制按钮（hover 淡入）。
- **折叠**：行高 22px，超过 8 行（176px）裁切并出「展开」（`message.expand`）；展开后按钮消失，**无收起**。用镜像测量 `scrollHeight`，`watch(text)` 重测。
- **附件图标**：PDF→`IconFilePdf`，其余→`IconFile`。
- **无障碍**：复制按钮 28×28 圆形 hover 底，`aria-label` + Tooltip。

## AssistantMessage（对话层最复杂）
- **Props**：`message: AssistantMessage`、`execution?: Execution`、`running?: boolean`。
- **Emits**：`open-artifact(id)` / `follow-up(text)` / `clarify-submit(values)` / `clarify-skip()` / `quote(text)` / `confirm-decide(decision)`。
- **身份开场**：logo（28×28 `brand-logo.svg`）+ 名称（`config.agentName`），间距 4px。
- **运行态（`running`）**：只渲染 `ExecutionProcess`（承载 shimmer + 计时），其余正文/图表/数据块/分节/底部操作全隐藏；无执行过程时退化为打字点动画 `.assistant-message__typing`。
- **完成态**：执行过程（默认收起）→ 正文（轻量 Markdown：标题/列表/加粗/斜体/行内码/链接/分割线，先转义防 XSS）→ 对话内图表 `ChartBlock` → 数据结果块 `DataResultBlock` → 原因摘要/推荐动作分节（左侧色条 bar：warn/success）→ 澄清卡（`ClarifyFormCard`/`ClarifyCard`）→ 底部（AI 生成声明 + 点赞/点踩/复制）。
- **引用追问**：拉选正文文字 → 选区上方浮出青绿「引用追问」胶囊 → 点击 `emit('quote')`；滚动/点别处收起。
- **计时**：内部维护 `elapsedSec` 定时器；`running` 真→实时 `mm:ss`，运行结束冻结总耗时（`秒`/`分秒`），下传给 `ExecutionProcess` 的 `duration`。logo 右侧的耗时文案已按用户要求移除，仅保留下传。
- **反馈弹窗**：点踩弹出分类复选 + 文本域（Element `el-dialog`，走全局 dialog 规范）。

## Composer
- **Props**：`disabled?`、`disabledHint?`、`loading?`（AI 思考，转停止键）、`quote?`（引用条）、`defaultRows?`（首页传 2 → 强制多行）。
- **Emits**：`send(text, files?)` / `stop()` / `clear-quote()`。
- **布局自适应**：`isMultiline = 内容实测多行 || defaultRows>1 || 有附件`。单行＝`+ / 输入 / 发送`横排；多行＝输入在上、底部工具栏（`+` 左、发送右）。有附件时强制多行（见用户修复）。
- **圆角**：单行 pill（999px）；多行或有附件 24px。
- **发送键三态**：禁用（text-4/fill-2）/ 可发送（深色 text-1 底白箭头）/ loading（深色底停止图标，可点暂停）。
- **附件**：`+` 菜单（本地上传 / 文件库二级飞出）；仅 xlsx/csv、单文件 ≤20MB、单次 ≤3 个；附件卡在输入框内上方。
- **提交**：Enter 发送（`@keydown.enter.exact.prevent`）；loading 时点发送＝触发 `stop`。

## WelcomeScreen
- **Emits**：`pick(text, files?)`（透传为发送）、`shuffle()`（换一批）。
- **结构**：标题（`config.welcome`）+ robot 装饰图 + 居中 Composer（`default-rows=2`）+ bg_color 装饰 + 竖排推荐场景胶囊 + 换一批。
- **响应式**：`<860px` 紧凑布局（标题缩小、装饰按比例缩、robot 移到标题上方居中）。
- **首屏引导硬约束**：欢迎语 + 3–5 个**可点击投放场景推荐** + 输入区；禁止模糊引导。

## ClarifyCard（单指标口径澄清）
- **Props**：`card: MetricClarify`。**Emits**：`resolve(candidate)`（`skip()` 仍在类型声明里但 UI 已无跳过入口，不会触发）。
- **结构**：引导语气泡 `lead` + 卡片（标题 + 右上角结束标签 + 折叠）。候选单选（`el-radio-group`，整行可点、hover 青绿高亮）+「其他（自行输入）」→ 出 `el-input`；可选时间范围 `el-date-picker`（`card.dateRange`）。
- **动作**：只有「提交」一个按钮（无「跳过」）——用户必须选定口径后才能提交。
- **可提交**：口径已定（候选或自定义非空）+ 时间范围满足（必填时）。
- **结束态**：提交→右上角绿「已提交」+ 只读展示所选；卡片弱化底 `--ads-fill-1`。`preset`/`skipped` 的「已跳过」渲染代码仍残留但已无数据使用（演示剧本已移除「已跳过」卡），属无害死代码，后续可清。

## ClarifyFormCard（多字段表单澄清）
- **Props**：`form: ClarifyForm`。**Emits**：`submit(values)`（`skip()` 仍在类型声明里但 UI 已无跳过入口）。
- **字段类型**：`select`/`radio`/`date-range`/`input`/`textarea`（Element 控件，**不混原生控件**）；`select`/`radio` 带「其他（自行输入）」→ 出 `el-input`。
- **动作**：只有「提交」一个按钮（无「跳过」）。
- **校验**：必填未齐前提交禁用；提交后转只读 `<dl>`（字段名 + 值）。`preset` 仍支持预置「已跳过」只读态（演示用）。
- **硬约束**：字段 ≤10、按钮 ≤3、主按钮 ≤1；必填项须填齐才能提交（本产品澄清卡不提供跳过）。

## ConfirmCard（高风险强确认）
- **Props**：`data: ConfirmCardData`、`decision?: Decision`。**Emits**：`decide(decision)`，`decision` 为 `confirm | cancel | later`。
- **数据**（挂在 `AssistantMessage` 上）：`confirm: { riskLevel, question, fields, confirmLabel }`、`decision?`、`approvalOutcomes: Record<Decision, string>`。`fields` 的 key 固定为 `object / action / impact-scope / consequence / operator`。
- **结构**：标题 + 右上角状态标签（未决定为 danger「等待批准」，决定后为中性「已确认 / 已取消 / 已暂缓」）→ 字段 `<dl>` 两列 → 底部按钮（危险主按钮 `type="danger"` + 取消 + 文字按钮「稍后再说」）。
- **约束**：`riskLevel: 'high'` 缺任一五字段时确认按钮禁用；按钮 3 个、主按钮 1 个；最大宽 600px；≤659px 按钮均分 36px 高。
- **编排**（`WorkbenchView`）：最后一轮存在未决定的 `confirm` 时 `awaitingApproval=true` → Composer `disabled` + 提示 `composer.awaitApproval`，`onSend` 直接返回（推荐问题行也发不出去）。点决定 → 替换该轮 `assistant` 写入 `decision`，`AssistantMessage` 在卡片下渲染 `approvalOutcomes[decision]`。
- **写剧本**：确认卡只放在「即将执行」那一轮（如 `optimize-apply`），建议轮（如 `optimize`）只给推荐动作，并用后续引导把用户带到执行轮。

## ErrorAlert（报错兜底 7.2.9）
- **Props**：`error: ErrorFallback`（来自 `data/errorFallback.ts`：message/code/traceId/action）。
- **Emits**：`retry` / `dismiss` / `contact-admin` / `relogin`。主按钮按 `error.action` 决定文案与行为。
- **结构**：警示三角 icon（warning-6 内联 SVG，随 currentColor）+ 标题/错误码·TraceID + 右侧「取消 + 主操作」。
- **视觉**：warning-1 底（`--ads-warning-bg`），仅上圆角 12px，`margin-bottom:-26px` + 底部 padding 38px，使文字在输入框上方、底部 26px 钻进输入框后（输入框 z-index 更高）。
- **8 种场景**：断网/超时/执行报错/服务维护/数据源故障/查询失败→重试；无权限→联系管理员；登录失效→重新登录。真实 `offline` 事件也触发「网络异常」。

## ConversationToc（对话目录）
- **Props**：`items: string[]`（每轮用户提问）、`activeIndex: number`。**Emits**：`jump(index)`。
- **交互**：默认只露 12px dash 竖轨；hover 整体展开为 184px 白卡片（右边缘固定，仅向左长，不横向跳）；标题溢出才显 Tooltip（实测 `scrollWidth>clientWidth`）。
- **状态色**：未选 dash `--ads-fill-3`；hover dash→text-2、文字→text-1；选中 dash+文字→`--ads-primary`。
- **显示条件**：`WorkbenchView` 里 ≥2 轮且产物面板未打开时才渲染；列表 max-height 256px 超出滚动。

---

## 一轮对话的间距契约（像素级，用 token，勿各处自定义）
| 间距 | 值 / token |
|---|---|
| 消息块之间 / 轮次之间 | `--ads-gap-turn` |
| 身份（头像+名称）到执行过程 | `--ads-gap-identity` |
| 执行过程到正文 | `--ads-gap-exec` |
| 用户气泡内部、附件到气泡 | 8px |

## 追问澄清（归纳）
- **≤2 项** → 自然语言在助手消息里问，不出卡。
- **>2 项 / 多字段** → `ClarifyFormCard`；**单指标口径歧义** → `ClarifyCard`。
- 必填未齐提交禁用；提交后字段只读 + 显「已提交」。**本产品澄清卡不提供「跳过」**——用户必须选定/填写后提交（preset 的「已跳过」只读态仅用于演示展示）。
- 典型澄清：选账户/平台/时间范围/优化目标/口径。

## 状态语言（五种唯一不混用）
执行中 / 等待回复 / 等待批准 / 完成未读 / 已提交。「需要你的回复」只在当前对话最后一轮未回复的追问上；「等待批准」用 danger 语义，与「等待回复」不互借；状态不只靠颜色。

## 数据契约（见 `types/conversation.ts`）
`ConversationScene{ id, title, trigger, risk, turns }`；`ConversationTurn{ id, userText, attachments?, execution?, assistant? }`；`AssistantMessage{ content, kind?, inlineCharts?, dataResult?, dataTable?, reasons?, recommendedActions?, clarify?, metricClarify?, followUps?, deliverables?, artifacts? }`。对话流只放摘要，完整产物在产物层。

## 常见坑
- 用条件渲染实现悬停操作栏（布局跳动）→ 改常驻占位 + 透明度切换（UserMessage/AssistantMessage 已这么做）。
- 把 followUps 当独立组件找（实际内联在 AssistantMessage）。
- 表单里混用 Element 组件和浏览器原生控件。
- 历史追问持续显示「需要你的回复」。
- Composer 有附件却仍单行布局（已修复：有附件强制多行）。
- 运行态把正文/产物一起显示（应只露执行过程）。
