---
name: overseas-ads-extension-map
description: "扩展点地图：要加新能力时先查这里——改哪个文件、不要碰哪个文件、归到四层模型的哪一层。"
user-invocable: false
---

# 扩展点地图

要加"配置覆盖不了"的新能力时先读这里。先把能力归位到四层模型（委托/对话/过程/产物），再查对应扩展入口。

## 决策：先归层

| 新能力属于 | 典型例子 | 归到 |
|---|---|---|
| 用户发起委托的方式 | 新的首屏投放场景入口、快捷指令 | 委托层 |
| 一条消息/一次追问/一次确认 | 新的澄清字段、新的确认场景 | 对话层 |
| 多步执行的展示 | 新的执行步骤、新的动作类型 | 过程层 |
| 可查看的结果 | 新图表、新明细表、新素材类型 | 产物层 |

## 改哪个文件

| 要加的东西 | 改这些 | 不要碰 |
|---|---|---|
| 新对话场景 | `data/scenarios.ts` | 对话组件本身 |
| 新图表类型 | `types/conversation.ts`（扩 ChartSpec 判别联合）→ `artifact/ChartBlock.vue`（加 series 分支）→ `theme/echarts-pangea.ts`（如需新色序） | 不在业务组件里散写图表 option |
| 新表格/图表产物 | 优先配置：`data/charts.ts` 写一个 `DataResult`，挂到 `assistant.dataResult`（自带表格/图表切换 + 全量数据面板）| 不在壳层按类型写业务分支 |
| 新确认/澄清场景 | `data/scenarios.ts` 的剧本数据（确认卡写在 `assistant.confirm` + `approvalOutcomes`，放在即将执行那一轮） | `ConfirmCard.vue`/`ClarifyFormCard.vue` 的通用结构 |
| 新非表格产物（如素材预览） | `artifact/` 新建组件 → `types/conversation.ts` 给 `AssistantMessage` 加字段 → `AssistantMessage.vue` 内联渲染。`ArtifactPanel` 当前未接入工作台，要走右侧 Tab 需先在 `WorkbenchView` 接线 | 不只写 `artifacts` / `artifactId`（当前不渲染） |
| 新执行步骤 | `data/scenarios.ts` 的 `execution.steps`（动作 Badge `actions` 当前不渲染） | `ExecutionProcess.vue` 的层级渲染逻辑 |
| 新增/改界面文案 | `i18n/index.ts`（中英字典 + `useI18n()`；历史问题走 `historyItems`） | 不在组件模板里写死中/英文 |
| 品牌色/圆角/阴影 token | `styles/element-pangea-theme.scss` + `styles/tokens.scss` | 不在组件里写裸 hex |
| 新图标 | 从 `@arco-design/web-vue/es/icon` named import（如 `IconPlus`），`:size`/`:stroke-width` 控制 | 不引 Arco 组件/样式；不删主题文件里的 `.arco-icon` 基础规则 |

## 原则

- **数据与呈现分离**：绝大多数"新场景/新内容"只改 `data/` 下的 mock，不动组件。
- **产物走注册，不走壳层分支**：新产物类型在产物面板按 `type` 注册分发，壳层只管 Tab/布局，不认识具体业务类型。
- **图表配色走主题**：新图表只从 `echarts-pangea.ts` 的调色盘取色，不在 option 里散写 hex。
- **不为假设的未来提前抽象**：形态未定时用占位，不硬造业务流程。
