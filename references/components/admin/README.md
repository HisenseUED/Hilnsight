---
name: hilnsight-admin
description: "管理中心组件：AdminView 左导航 + 页面切换，UsersPage/AgentsPage/AgentPermissionPage/SourcesPage/MetadataPage 五个业务页 + StubPage 占位，StatusDot/TagList 两个展示原子，adminStore 集中 mock 状态。与工作台经 useAppView 切换。含 props/emits、状态模型与扩展入口。"
user-invocable: false
---

# 管理中心 Admin

投放助手的后台配置区（第二个根视图）。与沉浸式工作台经 `composables/useAppView.ts` 的全局 ref 切换（`workbench` ↔ `admin`），**不用 vue-router**。

> 管理中心是 demo 演进中新增、已纳入 skill 正式范围的一层（早期蓝本未覆盖）。它是**左导航 + 右内容**的经典后台布局，不是沉浸式对话形态；数据集中在 `adminStore.ts`（`reactive` mock）。

## 组件清单（与实现对齐，共 8 个 + 1 store + 1 样式）

| 文件 | 职责 |
|---|---|
| `views/AdminView.vue` | 管理中心页：顶栏（logo + 用户菜单）+ 左导航 + 右内容区；按 `page` 切换业务页 |
| `admin/UsersPage.vue` | 用户管理（账号/角色/站点范围/状态）。筛选栏「重置」右侧显示「当前列表 N 位成员」（N = 当前筛选结果数）；行操作只有编辑、启用/禁用，不提供删除 |
| `admin/AgentsPage.vue` | 智能体管理；`@open-permission` 进权限页 |
| `admin/AgentPermissionPage.vue` | 智能体权限配置（功能/数据范围策略） |
| `admin/SourcesPage.vue` | 数据源管理；`@open-metadata` 进元数据页 |
| `admin/MetadataPage.vue` | 元数据（表/列定义，列含枚举标记） |
| `admin/StubPage.vue` | 通用占位页（未实现的菜单项用它兜底） |
| `admin/StatusDot.vue` | 状态圆点原子：按状态文案映射 normal/disabled/deleted/draft |
| `admin/TagList.vue` | 标签列表原子：超出 `limit`（默认 2）折叠为「+N」 |
| `admin/adminStore.ts` | 集中 mock 状态（users/agents/policies/sources/metadata + 枚举常量 + `now()`） |
| `admin/admin.scss` | 管理中心共享样式（顶栏/导航/表格等） |

---

## AdminView（容器）
- **依赖**：`useAppView()`（切回工作台/退出）、`useI18n()`、brandLogo/avatar 资产。
- **结构**：顶栏（logo + 用户下拉菜单，含退出）→ 左导航（菜单项高亮 `activeNav`）→ 右内容区按 `page` 条件渲染业务页。
- **页面路由**：内部 `page: Page` ref（`users`/`agents`/`agent-permission`/`sources`/`metadata`/其余 StubPage）；`navigate(p)` 切换；`AgentsPage` 经 `open-permission`、`SourcesPage` 经 `open-metadata` 进二级页。
- **布局**：左导航固定宽 + 右内容滚动；样式走 `admin.scss` 的 `.admin-side` / `.admin-user-menu` 等。

## 业务页（Users / Agents / AgentPermission / Sources / Metadata）
- 形态：Element `el-table` + 筛选/操作，数据从 `adminStore` 取（`reactive` 数组，改动即响应）。
- 跨页跳转用 emit 上抛给 AdminView 切 `page`（如 `AgentsPage @open-permission` → `agent-permission`）。
- `StubPage`：**Props** 标题/说明，用于尚未实现的菜单项占位，避免空白。

## 展示原子
- `StatusDot`：**Props** `status: string`。按文案映射：`禁用/已停用`→disabled、`已删除/异常`→deleted、`草稿`→draft，其余→normal；对应不同颜色圆点。
- `TagList`：**Props** `items?: string[]`、`limit?: number`(默认 2)。展示前 `limit` 个，其余折叠为 `+N`。

## 状态模型（`adminStore.ts`）
```ts
interface AdminUser { … }        // 用户：账号/角色/站点范围/状态
interface Agent { … }            // 智能体
interface Policy { … }           // 权限策略
interface DataSource { … }       // 数据源
type MetaColumn = [string,string,string,string,('enum'|undefined)?]  // 元数据列
interface MetaTable { … }        // 元数据表
// 枚举常量：sites / categories / functionPermissions / roles / scopeFields
// 工具：now()
export const users/agents/policies/sources/metadata = reactive([...])
```
所有页面共享这份 store；无状态管理库，直接 import reactive 数据。

## 扩展入口
| 要做的事 | 改哪里 |
|---|---|
| 加/改一个管理页 | `admin/XxxPage.vue` + `AdminView` 的 `Page` 类型 + 导航项 + 条件渲染 |
| 加/改后台数据 | `adminStore.ts`（reactive 数组 + 枚举常量） |
| 加状态类型 | `StatusDot.vue` 的映射分支 |
| 共享样式 | `admin.scss` |

## 常见坑
- 把管理中心做成对话形态（它是经典后台左导航 + 右表格，不是沉浸式工作台）。
- 在页面组件里内嵌数据而非走 `adminStore`。
- 忘了未实现菜单项用 `StubPage` 兜底，导致空白页。
- 在表格里混用 Element 组件与原生控件。
