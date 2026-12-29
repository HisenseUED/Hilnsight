---
name: hilnsight-shell
description: "壳层组件：WorkbenchShell（停靠侧栏 + 主区 + 右面板 + 抽屉的响应式三区布局）、SessionSidebar（会话历史 + 新建 + 管理中心入口 + 五状态标签）、ArtifactPanel（产物 Tab 框架，按 Artifact.type 注册分发）。含 props/emits、布局契约与降级顺序。"
user-invocable: false
---

# 壳层 Shell

沉浸式工作台的容器层。只管布局、侧栏停靠/抽屉、产物面板去向，**不含业务分支**。

> 实现要点：壳层用**具名插槽**（`sidebar`/`main`/`panel`/`drawer`）承载内容，布局/响应式由 `WorkbenchView` 用媒体查询驱动并以 props 传入。右侧产物有两条路径：轻量 `ArtifactPanel`（Artifact Tab）与重型 `FullDataPanel`（全量数据，见 artifact 层）——都放进 `panel` 插槽。

## 组件清单（与实现对齐，共 3 个）

| 组件 | 职责 |
|---|---|
| `WorkbenchShell.vue` | 三区布局外壳：停靠侧栏 + 主区 + 右面板 + 抽屉浮层；纯布局，内容走插槽 |
| `SessionSidebar.vue` | 左侧会话管理：历史分组 + 新建 + 搜索 + 管理中心/退出入口 + 五状态标签 |
| `ArtifactPanel.vue` | 右侧产物 Tab 框架：按 `Artifact.type` 分发到具体产物组件 |

---

## WorkbenchShell
- **Props**：`panelOpen?`、`panelFullscreen?`（窄屏产物全屏）、`sidebarDocked?`（停靠占位）、`drawerOpen?`（窄屏抽屉）。
- **Emits**：`close-drawer`。
- **插槽**：`sidebar`（停靠侧栏）/ `main`（对话主区）/ `panel`（右产物）/ `drawer`（抽屉侧栏）。
- **布局**：flex 三区，高 `100dvh`，`overflow:hidden`。
  - 停靠侧栏宽 260px，`--collapsed` 时宽动画收到 0、内层 `translateX(-16px)` + 淡出。
  - 主区 `flex:1 min-width:0`，`position:relative`（为对话目录等浮层提供锚点）。
  - 右面板 `flex:1`（与主区平分剩余空间，各 50%）；`--fullscreen` 时 `position:fixed inset:0`。
  - 抽屉：浮层 + 半透明遮罩（`--ads-mask`），`drawer` 过渡滑入/淡入。
- **动效**：均带 `prefers-reduced-motion: reduce` 关闭。

## SessionSidebar
- **Props**：`activeId?`、`drawer?`（抽屉形态）、`resolvedHistoryId?`（等待回复解决后标签消失）。
- **Emits**：`new`（新建会话）、`open-history(payload:{id,sceneId?,text,status?})`、`collapse`（停靠=收起/抽屉=关闭）、`logout`、`admin`（进管理中心）。
- **历史**：按时间分组（今天/更早），每条是**独立对话**（点击整条切换到其 `sceneId` 剧本，不追加、不共享）。来源 `i18n/index.ts` 的 `historyItems`。
- **五状态标签**：`replying`(执行中/回复中) / `done`(完成未读，绿点，点开即读) / `waiting`(等待回复，右侧展示模糊问题卡)；无 status＝普通已读。
- **入口**：新建会话、搜索历史、管理中心、退出。

## ArtifactPanel
> ⚠ **当前未接入**：`WorkbenchView` 的 `panel` 插槽只放 `FullDataPanel`，没有渲染本组件，`AssistantMessage` 也不渲染 `artifacts`。剧本里写的 `artifacts` 不会出现在界面上。以下为组件自身说明，恢复接入时参考。
- **Props**：`artifacts: Artifact[]`、`activeId: string | null`。**Emits**：`select(id)`、`close`。
- **结构**：头部 Tab 条（横向滚动，选中青绿底）+ 关闭；body 按 `activeId` `v-show` 对应产物。
- **类型分发（注册边界）**：`a.type === 'table'`→`CampaignTable`、`'keyword-table'`→`KeywordTable`、`'suggestions'`→`SuggestionList`、`'chart'`→`ChartBlock`。**新类型在此加分支注册**，不在别处散写。
- **Artifact 契约**（`types/conversation.ts`）：`{ id; type:'chart'|'table'|'keyword-table'|'suggestions'; title; … }` 判别联合。

---

## 布局与响应式契约
- 默认三区：停靠侧栏（可收/抽屉）/ 对话主区 / 右产物（有产物才出现）。
- **降级顺序：先收左侧会话菜单，再降级右侧产物面板。** 断点由 `WorkbenchView` 用 `useMediaQuery` 判定（约 980 / 740 / 660）。
  - 有产物面板时需 ≥980 才停靠侧栏，否则 ≥660；不够宽侧栏降级为抽屉。
  - 产物面板在 <740 或无法并列时强制全屏覆盖。
- 移动端一次只显示一个主要区域；窄屏强制全屏时不渲染无效的全屏切换按钮。

## 产物面板生命周期
- 同一产物重复打开 → 切到既有，不重复新建（去重键/ownerId）。
- 切换会话时立即清理上一个会话的产物（`WorkbenchView.enterScene` 调 `closeFullData`）。
- 全屏/关闭是全局操作，带 Tooltip。

## 组合边界
- 壳层只管布局/插槽/面板去向，**不写 `if type==='chart'` 这类业务分支**（分发在 `ArtifactPanel`）。
- 图表两处出现：对话内 `ChartBlock`（主路径，在 AssistantMessage 里）与产物面板（放大查看）。壳层只负责面板侧容器。

## 常见坑
- 在壳层按产物类型分支渲染，破坏注册边界。
- 窄屏保留无效的全屏切换按钮。
- 切换会话未清理上一个产物，Tab/面板残留。
- 停靠/抽屉两种侧栏形态逻辑混用（停靠走 `sidebarDocked`，抽屉走 `drawerOpen`）。
