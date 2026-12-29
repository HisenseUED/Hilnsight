---
name: hilnsight-page-admin
description: "管理中心页 AdminView：顶栏 + 左导航 + 右内容区的经典后台布局；内部 page ref 切换 Users/Agents/AgentPermission/Sources/Metadata 业务页与 StubPage 占位；经 useAppView 与工作台互切。含导航路由与二级页跳转。"
user-invocable: false
---

# 管理中心页 AdminView

投放助手的后台配置区（第二个根视图）。**经典后台形态**：顶栏 + 左导航 + 右内容，不是沉浸式对话。与工作台经 `useAppView()` 切换。

## 结构
- **顶栏**：logo（brand-logo.svg）+ 右侧用户下拉（`el-dropdown`，含退出 → `useAppView` 回工作台 / 登出提示）。
- **左导航**：菜单项列表，`activeNav` 高亮当前页。
- **右内容区**：按内部 `page: Page` ref 条件渲染业务页，滚动区。

## 页面路由（内部 ref，非 router）
`page` 取值：`users` / `agents` / `agent-permission` / `sources` / `metadata` / 其余 → `StubPage`。
- `navigate(p)` 切换；默认 `users`。
- **二级页跳转经 emit 上抛**：`AgentsPage @open-permission` → `agent-permission`（带 agent 上下文）；`SourcesPage @open-metadata` → `metadata`（带数据源上下文）。
- 未实现的菜单项用 `StubPage`（标题 + 说明）兜底，避免空白。

## 业务页（见 components/admin）
| page | 组件 | 内容 |
|---|---|---|
| users | `UsersPage` | 用户：账号/角色/站点范围/状态 |
| agents | `AgentsPage` | 智能体列表；进权限页 |
| agent-permission | `AgentPermissionPage` | 功能权限 + 数据范围策略 |
| sources | `SourcesPage` | 数据源；进元数据页 |
| metadata | `MetadataPage` | 表/列定义（列含枚举标记） |
| 其它 | `StubPage` | 占位 |

数据全部来自 `adminStore.ts`（`reactive` mock，无状态管理库）；展示原子 `StatusDot`（状态圆点）/ `TagList`（标签折叠 +N）；共享样式 `admin.scss`。

## 与工作台的关系
- 两者平级根视图，`App.vue` 按 `useAppView().view` 二选一渲染。
- 从工作台进管理中心：`SessionSidebar @admin` → `useAppView().openAdmin()`。
- 从管理中心回工作台 / 退出：顶栏用户菜单。

## 完整流程
进入管理中心 → 左导航切页 → 列表页操作/筛选 → 二级页（权限/元数据）经列表项进入并带上下文 → 顶栏退出回工作台。

## 常见坑
- 把管理中心做成对话形态（它是左导航 + 右表格）。
- 页面内嵌数据而非走 `adminStore`。
- 未实现菜单项不接 `StubPage` 导致空白页。
- 用 vue-router 实现页面切换（本项目用内部 `page` ref + `useAppView` 切根视图）。
