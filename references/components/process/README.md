---
name: hilnsight-process
description: "过程层组件：执行过程 ExecutionProcess（L1 折叠头 + L2/L3 扁平步骤 + 运行态 shimmer 扫光 + 计时）。结论优先、过程默认收起、只有执行中默认展开、不硬造 L2、不把内部调用做成可点击（当前不渲染动作 Badge）。含 props/状态/视觉数值/代码用法。"
user-invocable: false
---

# 过程层 Process

多步执行的透明展示。投放助手典型执行链：拉账户数据 → 分析指标 → 定位问题 → 给建议/出图表。

> 本层**只有一个组件** `ExecutionProcess.vue`。步骤与状态图标都内联其中，**没有**独立的 `ExecutionStep` / `ActionBadge` 组件（与早期蓝本设想不同，以本文件为准）。

## 组件清单（与实现对齐）

| 组件 | 职责 | 文件 |
|---|---|---|
| `ExecutionProcess.vue` | 一次执行的整体容器：折叠头（状态/结论）+ 展开后的扁平步骤列表；承载运行态 shimmer 扫光与耗时 | `components/process/ExecutionProcess.vue` |

## ExecutionProcess

### Props
| prop | 类型 | 说明 |
|---|---|---|
| `execution` | `Execution` | 必填。执行数据，见下方契约 |
| `running` | `boolean?` | 是否运行中。为真时折叠头默认展开、状态行走 shimmer 扫光、步骤图标转圈 |
| `duration` | `string?` | 耗时文案。运行中为实时计时（如 `00:03`），完成后为总耗时（如 `1分36秒`）。由父组件 `AssistantMessage` 计时下传 |

### Emits
| 事件 | 载荷 | 说明 |
|---|---|---|
| `open-artifact` | `id: string` | 预留：当前不会触发（组件不渲染动作 Badge），`WorkbenchView` 也未监听 |

### 数据契约（`types/conversation.ts`）
```ts
type StepStatus = 'completed' | 'running' | 'pending'
interface ExecutionStep { id: string; title: string; detail?: string; status: StepStatus }
interface Execution {
  conclusion: string                                   // L1 一句话结论
  actions: { id: string; label: string; artifactId?: string }[]  // 动作 Badge 数据：当前不渲染，保留供恢复
  steps?: ExecutionStep[]                              // L2/L3 步骤；简单任务可为空（不硬造 L2）
}
```

### 结构与状态
- **折叠头 `.exec__head`**（行高 24px，`align-self:flex-start`）：左侧状态文案 + 右侧 `IconRight` chevron（展开旋转 90°）。整行是 `<button>`，带 `aria-expanded`。
  - 运行中文案：`任务进行中… {duration}`（`message.taskRunning` + 计时），走 **shimmer 扫光**。
  - 完成文案：`任务耗时 {duration}`（`message.taskElapsed` + 总耗时），纯文字。
- **展开区 `.exec__disclosure`**：用 `grid-template-rows: 0fr↔1fr` + opacity 过渡实现展开/收起双向动画（常驻不卸载，避免截断收起动画）。
  - L1 结论 `.exec__conclusion`（`execution.conclusion`）。
  - L2/L3 步骤 `.exec__steps`（扁平 `<ol>`）：每步一个状态图标 + 标题。
- **默认展开态**：`running` 为真默认展开；完成后默认收起（结论优先）。`watch(running)` 同步。
- **步骤三态图标**（Arco）：`completed`→`IconCheck`(success 色)、`running`→`IconLoading spin`(primary 色)、`pending`→`IconRecord`(text-4，标题也降为 text-4)。

### 运行态 shimmer（本层标志性动效）
- 实现：以 `--ads-text-3` 为底色、`--ads-text-1` 为高光，`linear-gradient(110deg,…)` + `background-clip:text` 裁进文字，背景横向平移（`background-position 100%→0`）产生从右向左扫光；`animation: exec-shimmer 1.6s linear infinite`。
- 移植自参考应用的 shadcn `tw-shimmer`，已换成 `--ads` token，**不写裸色**。
- `prefers-reduced-motion: reduce` 下：关扫光、关 Arco spin、关 chevron/disclosure 过渡，回退为纯文字色。

### 视觉数值契约
| 项 | 值 |
|---|---|
| 折叠头行高 | 24px；状态字号 14 / 行高 22 |
| 头色 | 默认 `--ads-text-3`，hover `--ads-text-1` |
| 展开区上内边距 | 12px；内容块间距 10px |
| 结论 | 字号 14 / 行高 22 / 色 `--ads-text-2` |
| 步骤列表 | 左内边距 4px；项间距 8px；项字号 13 / 色 `--ads-text-2` |
| shimmer | 高光宽 48px；周期 1.6s linear |

### 代码用法
```vue
<ExecutionProcess :execution="turn.execution" :running="isRunning" :duration="durationText"
  @open-artifact="openArtifact" />
```
由 `AssistantMessage.vue` 渲染并下传 `running` 与实时 `duration`；执行数据来自 `data/scenarios.ts` 的剧本，不内嵌。

### 无障碍
- 容器 `aria-live="polite"`；折叠头 `<button>` + `aria-expanded`；收起区 `aria-hidden`。
- 状态不只靠颜色：三态各有图标；运行态另有 shimmer + 计时文字。

## 层级原则（来自蓝本，强约束）
- **L1**：一句话结论/状态，结论优先排在过程之前可读。
- **L2/L3**：步骤扁平呈现，不重复 L1；只有多步任务才有步骤。
- **绝不为"看起来完整"硬造 L2**：简单只读诊断就是 L1 直接出结论，`steps` 留空。
- 层级反映真实复杂度；没有 L2 套 L2。

## 可点击规则
- **当前模板不渲染动作 Badge**，`actions` / `artifactId` 写了也不会显示，更不会打开任何东西。要给用户可查看的产物，用对话内 `inlineCharts` 或 `dataResult`（全量数据面板）。
- 恢复 Badge 时：有 `artifactId` 且工作台真正处理 `open-artifact` 才可点击；内部系统调用（拉数据/查账户）不做成可点击。
- 过程里的产物入口与最终交付指向同一对象。

## 状态与动画
- 只有**当前运行中**的过程带 shimmer/spin，历史与已完成为静态。
- 模拟执行分阶段推进（步骤逐条点亮），不一次性拍出全部结果 —— 由父层 `WorkbenchView.beginGenerating` 驱动。

## 常见坑
- 给简单诊断任务硬加 L2 步骤。
- 把拉数据/查账户做成可点击、点开无内容。
- 历史过程仍带动画 / shimmer。
- 以为有 `ExecutionStep`/`ActionBadge` 独立组件去改——实际都在 `ExecutionProcess.vue` 内联。
