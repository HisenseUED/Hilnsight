---
name: overseas-ads-project-structure
description: "Vue 工程结构、产物落点、脚手架内部结构与扩展入口、交付校验命令。"
user-invocable: false
---

# 工程结构与生成层级

## 你在哪里工作（先读这节）

**产物落在用户工作目录的独立 Vue 工程里，不是在 skill 仓库里改代码。**

从 `assets/templates/vue-starter/` 复制出一份完整工程到用户目录（或用户指定位置），然后在那份拷贝里生成/修改。skill 仓库的 `assets/templates/` 是**起始素材**，不是交付目标。

> 维护铁律（见仓库 `AGENTS.md`）：任何改动先改 skill（模板 + 文档）→ 自检 → 再生成/同步交付工程。只改生成出来的工程会导致漂移。

## 脚手架内部结构

```
vue-starter/
├── index.html
├── package.json
├── vite.config.ts
├── tsconfig.json
├── scripts/
│   └── check-tokens.mjs            # token 机检（从 skill scripts 同步）
└── src/
    ├── main.ts                     # 挂载 App + Element Plus + 主题
    ├── App.vue                     # 根组件，渲染工作台壳
    ├── styles/
    │   ├── element-pangea-theme.scss   # ★ Element Plus ← Pangea token 映射（主题落地）
    │   └── tokens.scss                 # Pangea 原始 token 的 SCSS 变量
    ├── theme/
    │   └── echarts-pangea.ts       # ECharts 主题注册（调色盘绑定 Pangea）
    ├── i18n/
    │   └── index.ts                # ★ 中英双语字典 + useI18n() + 历史问题分组（改文案只改这里）
    ├── types/
    │   └── conversation.ts         # 对话/执行/产物/图表块的 TS 契约
    ├── data/
    │   ├── scenarios.ts            # ★ useAppConfig() + 对话剧本 mock（改场景/首屏推荐只改这里）
    │   └── charts.ts               # ★ 图表数据 mock
    ├── composables/                # useAppView(切 workbench/admin 根视图) / useFullData / useMediaQuery
    ├── utils/                      # chartTitle / clipboard / defaultView / formatMetric / fullData
    ├── components/
    │   ├── shell/                  # WorkbenchShell / SessionSidebar / ArtifactPanel（ArtifactPanel 当前未接入）
    │   ├── conversation/           # ConversationFlow / UserMessage / AssistantMessage / Composer
    │   │                           #   / WelcomeScreen / ClarifyCard / ClarifyFormCard / ConfirmCard / ErrorAlert / ConversationToc
    │   ├── process/                # ExecutionProcess（L1/L2/L3 + shimmer 运行态 + 计时；动作 Badge 当前不渲染）
    │   ├── artifact/               # ChartBlock(ECharts) / ChartView / DataResultBlock / FullDataPanel
    │   │                           #   / FullDataQueryCard / CampaignTable / KeywordTable / ResultTable
    │   │                           #   / SqlPanel / SuggestionList / TablePager
    │   ├── common/                 # SearchInput 等通用控件
    │   └── admin/                  # 管理中心：AgentsPage / UsersPage / SourcesPage / MetadataPage
    │                               #   / AgentPermissionPage / StubPage / StatusDot / TagList + adminStore.ts
    └── views/
        ├── WorkbenchView.vue       # 沉浸式工作台页（对话主流程）
        └── AdminView.vue           # 管理中心页（与工作台经 useAppView 切换；无独立看板页）
```

> 顶层两个根视图经 `composables/useAppView.ts` 的全局 ref 切换（`workbench` / `admin`），不用 vue-router。

> 图标用 Arco（`@arco-design/web-vue/es/icon`），只引图标不引 Arco 组件/样式；图标基础规则在 `styles/element-pangea-theme.scss` 的 `.arco-icon`。文案双语集中在 `i18n/index.ts`，组件用 `useI18n().t(key)` 取值。

## 扩展入口（改哪里）

| 要做的事 | 改哪个文件 |
|---|---|
| 加/改一个对话场景剧本 | `src/data/scenarios.ts` |
| 加/改图表数据 | `src/data/charts.ts` |
| 改产品名/助手名/头像/首屏推荐 | `src/data/scenarios.ts` 的 `useAppConfig()` + `src/i18n/index.ts` 文案 |
| 改界面文案 / 中英双语 | `src/i18n/index.ts` |
| 改品牌色/圆角/阴影/字体 | `src/styles/element-pangea-theme.scss` + `tokens.scss` |
| 改图标 / 加图标 | 从 `@arco-design/web-vue/es/icon` named import；不删主题文件 `.arco-icon` 基础规则 |
| 改 ECharts 配色 | `src/theme/echarts-pangea.ts` |
| 加一种新图表类型 | `components/artifact/ChartBlock.vue` 增加 series 分支 + `types/conversation.ts` 扩类型 |
| 加一种产物面板内容 | `components/artifact/` 新增组件 + `types/conversation.ts` 扩 `Artifact` + `shell/ArtifactPanel.vue` 注册 |
| 改/加管理中心页面 | `components/admin/` 对应页面 + `adminStore.ts`（状态）；入口在 `views/AdminView.vue`，根视图切换走 `composables/useAppView.ts` |

## 交付校验命令

```bash
npm install
npm run check:tokens   # 扫描裸 hex/rgb
npm run build          # vue-tsc 类型检查 + vite 构建
npm run gate           # = check:tokens + build
npm run dev            # 本地预览
```

交付前：`npm run gate` 必须通过，然后 `npm run dev` 启动并告知预览地址。
