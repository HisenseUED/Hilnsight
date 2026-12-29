---
name: hilnsight-pages
description: "典型页面索引：工作台主页面 workbench（引导态↔澄清态↔对话态状态机 + 生成阶段 + 右产物面板 + 响应式三区）与管理中心 admin（左导航 + 右业务页）。两页经 useAppView 切换。逐页说明编排、状态机、插槽装配与完整流程。"
user-invocable: false
---

# 典型页面 Pages

本 skill 只有**两个根视图**，经 `composables/useAppView.ts` 的全局 ref 切换（无 vue-router）：

| 页面 | 文件 | 形态 | 说明 |
|---|---|---|---|
| 工作台 | `views/WorkbenchView.vue` | 沉浸式对话工作台 | 主页面，承载委托→执行过程→结论→产物全流程 |
| 管理中心 | `views/AdminView.vue` | 经典后台（左导航 + 右表格） | 配置区，见 admin 组件层 |

根装配：`App.vue` 按 `useAppView().view` 渲染 `WorkbenchView` 或 `AdminView`；`main.ts` 挂载 App + Element Plus + 注册 Pangea 主题/ECharts 主题。

- 工作台页逐项见 [workbench.md](workbench.md)
- 管理中心页逐项见 [admin.md](admin.md)
- 页面组装的壳层/组件契约见 [../components/](../components/)

## 完整流程（工作台主路径，交付必须走通）
1. **引导态**：`WelcomeScreen`（欢迎语 + 3–5 可点击投放场景 + 居中 Composer）。
2. 用户发起委托 → 进入**生成态**：最后一轮 `running`，执行过程 shimmer + 计时 + 步骤逐条点亮。
3. 生成结束 → **对话态**：结论优先的 `AssistantMessage`（执行过程默认收起）+ 对话内图表/数据块 + 分节 + 后续引导。
4. 需要澄清 → **澄清态**：单指标 `ClarifyCard` 或多字段 `ClarifyFormCard`，只能提交（不提供跳过），不阻塞输入。
5. 查看产物 → 数据结果块点「全量数据」，右侧 `FullDataPanel` 滑出，对话区让位（`ArtifactPanel` 组件保留但当前未接入）。
6. 高风险写操作 → 确认后回写；报错 → `ErrorAlert` 兜底条。

交付自检（G0.5）：首屏能发起委托，并至少走通一轮「委托 → 执行过程 → 结论 → 可点击/可查看产物（含对话内图表）」。
