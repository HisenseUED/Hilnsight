---
name: hilnsight-artifact
description: "产物层组件：对话内图表 ChartBlock、数据结果块 DataResultBlock（表格↔8 视图切换 + 搜索/筛选/排序/导出/全量数据）、多视图渲染 ChartView、全量数据面板 FullDataPanel/FullDataQueryCard、明细表 Campaign/Keyword/Result、SqlPanel、SuggestionList、TablePager。含 ChartSpec/DataResult 契约、ECharts 主题约束与无障碍。"
user-invocable: false
---

# 产物层 Artifact

可查看的结果。本 skill 产物以**图表**和**数据结果块**为核心，共 11 个组件。所有图表配色走注册的 `pangea` ECharts 主题，**option 内不散写 hex**（色阶取自 `theme/echarts-pangea.ts` 的 `PANGEA_PRIMARY_SCALE` 等导出）。

> 与早期蓝本不同：实际组件数为 11（非 3）。图表有两条路径——轻量对话内 `ChartBlock`（固定 ChartSpec 四型）与重型可切换的 `DataResultBlock`（表格 + 8 种视图 + 数据管道）。以本文件为准。

## 组件清单（与实现对齐）

| 组件 | 职责 | 出现位置 |
|---|---|---|
| `ChartBlock.vue` | 对话内轻量 ECharts 图表（trend/bar/pie/funnel 四型） | 内联在助手消息 |
| `DataResultBlock.vue` | 数据结果块：表格 ↔ 8 视图切换 + 搜索/筛选/排序/分页/导出/全量数据 | 内联在助手消息（主力产物） |
| `ChartView.vue` | DataResultBlock 的「非表格视图」渲染器（8 视图里的 7 种图） | 被 DataResultBlock 调用 |
| `ResultTable.vue` | 通用结果表（列格式化：货币/缩写/百分比 + 表头定义问号 + 吸顶） | DataResultBlock / FullDataQueryCard |
| `TablePager.vue` | 翻页器（上一页/下一页 + 跳页 Go），`v-model` 当前页 | 各表格底部 |
| `FullDataPanel.vue` | 右侧「全量数据展示」面板：本次回答全部查询 | 产物区（由 DataResultBlock「全量数据」触发） |
| `FullDataQueryCard.vue` | 全量数据里的一条查询卡（元信息 + 结果表 + SQL 折叠） | FullDataPanel 内 |
| `SqlPanel.vue` | SQL 只读展示（语法高亮 + 可滚动） | FullDataQueryCard 内 |
| `CampaignTable.vue` | 广告系列明细表（花费/展示/点击/CTR/转化/CPA/ROAS + 健康 tag） | 产物面板 Tab |
| `KeywordTable.vue` | 关键词明细表（花费/点击/转化/匹配类型 + 建议 tag） | 产物面板 Tab |
| `SuggestionList.vue` | 优化建议清单（影响度 tag） | 对话内 / 产物面板 |

---

## ChartBlock（对话内轻量图表）
- **Props**：`spec: ChartSpec`（判别联合，见契约）。
- **结构**：`<figure>`（`aria-label=title`）→ `figcaption` 标题 → `<v-chart theme="pangea" autoresize role="img">`（高 280px）→ summary 段落。
- **四型 option**：`trend`(双轴折线/smooth) / `bar`(圆角柱 barWidth 36) / `pie`(环形 45%~70%，色阶 `PANGEA_PRIMARY_SCALE`) / `funnel`(标签 `CHART_LABEL_ON_FILL`)。
- **引入**：按需 `use([...])` 注册 echarts 模块（CanvasRenderer + Line/Bar/Pie/Funnel + Grid/Tooltip/Legend/Title）。
- **无障碍**：`role="img"` + `aria-label` + 文本 `summary`（图表不是唯一信息载体）。
- **样式可复制**：外层卡片语义化 class + scoped SCSS（16px padding / 卡片圆角 / shadow-1）。

## DataResultBlock（主力产物，最复杂）
- **Props**：`data: DataResult`。
- **数据管道（7.2.4.3）**：`处理后行 = 排序(筛选(搜索(rows)))`，表格与图表共用；图表随过滤重绘（传 `processedData` 给 ChartView）。
- **8 视图切换**：表格 / 柱 / 条 / 折线 / 面积 / 饼 / 漏斗 / 组合；默认视图由 `resolveDefaultView(data)` 按 `queryType` 推导（`utils/defaultView.ts`）。
- **工具栏**：搜索（`el-input`）/ 筛选（多条 AND，operator: contains/eq/startsWith/gt/lt）/ 排序（多层级草稿→应用）/ 类型切换菜单 / 导出 / 全量数据文字按钮。浮层点外部关闭（el-select 下拉 teleport 例外）。
- **分页**：默认 10 行/页；前端最多展示 100 行，超出提示去「全量数据」；`TablePager`。
- **导出**：表格→CSV（前 1000 行、BOM 兼容 Excel、含当前排序/筛选）；图表→PNG（`getDataURL` pixelRatio 2）。文件名＝标题_数据范围_时间。
- **全量数据**：经 `inject(FULL_DATA_KEY)`（`composables/useFullData.ts`）通道，`toggle(data, ownerId)` 打开/关闭右侧 `FullDataPanel`；再次点同块则关闭。
- **元信息条**：数据范围 · 更新于 时间。

## ChartView（8 视图渲染器）
- **Props**：`data: DataResult`、`view: DataViewType`（非 table）。**Expose**：`getChartInstance()`（供导出 PNG）。
- **列角色**：首个 `role:'dim'` 为分类轴，`role:'metric'` 为指标系列；格式化走 `utils/formatMetric`（货币/缩写/百分比/轴标题）。
- **视图映射**：bar(分组柱) / hbar(横向，Top 排名倒序) / line(多线 smooth) / area(面积 opacity .18) / pie(环形) / funnel(降序) / combo(双轴：绝对值柱走左轴、相对值线走右轴，按列 `axis` 分配)。高 320px。

## ResultTable / TablePager
- `ResultTable`：**Props** `data: DataResult`、`rows`（当前页，父控分页）、`maxHeight?`、`compact?`。基于 `el-table`，列按 `DataColumn` 格式化（货币符号/缩写/百分比），表头带「定义」问号 Tooltip，支持吸顶与紧凑模式。
- `TablePager`：**Props** `modelValue`(v-model 当前页)、`totalPages`；**Emits** `update:modelValue`。上一页/下一页 + 跳页 Go，全站统一。

## FullDataPanel / FullDataQueryCard / SqlPanel
- `FullDataPanel`：**Props** `data: DataResult`；**Emits** `close`。头部（数据库图标芯片 + 标题 + 共 N 条查询 + 关闭）→ 子标题行（复制全部 SQL）→ `FullDataQueryCard × N`。查询由 `buildFullData(data)`（`utils/fullData.ts`）推导（汇总 + 明细）。
- `FullDataQueryCard`：**Props** `query: FullDataQuery`、`index`。序号徽标 + 查询说明 → 元信息(数据源/方言/技能) → 结果表(50 行/页 + 下载 CSV) → `TablePager` → SQL 折叠(`SqlPanel`)。
- `SqlPanel`：**Props** `sql: string`、`maxHeight?`(默认 440)。只读 SQL + 语法高亮 + 双向滚动。
  - ⚠️ 语法高亮色当前是裸 hex（蓝/紫/绿/橙），属 token 债（decisions D-003），清理时抽成 token。

## CampaignTable / KeywordTable / SuggestionList（业务明细）
- `CampaignTable`：**Props** `rows: CampaignRow[]`；`el-table`，平台/健康映射为 `el-tag`（good→success / warn→warning / bad→danger）。
- `KeywordTable`：**Props** `rows: KeywordRow[]`；建议映射 tag（建议否词→danger / 收紧匹配→warning / 降低出价→info）。
- `SuggestionList`：**Props** `items: Suggestion[]`；每条标题 + 影响度 tag（high→danger / medium→warning / low→info）+ 详情。

---

## 数据契约（见 `types/conversation.ts`）
```ts
// 对话内轻量图表
type ChartSpec =
  | { kind:'trend';  title; summary; x:string[]; series:{name;data:number[];axis?:'left'|'right'}[] }
  | { kind:'funnel'; title; summary; stages:{name;value:number}[] }
  | { kind:'pie';    title; summary; items:{name;value:number}[] }
  | { kind:'bar';    title; summary; categories:string[]; values:number[] }

// 可切换数据结果块
interface DataResult { title; summary?; dataRange; dataUpdated; columns:DataColumn[]; rows:Record<string,string|number>[]; defaultView?; queryType?; currencySymbol?; sql?; fullData?:FullDataQuery[] }
interface DataColumn { key; label; role:'dim'|'metric'; unit?; define?; axis?:'left'|'right'; currency? }
type DataViewType = 'table'|'bar'|'hbar'|'line'|'area'|'pie'|'funnel'|'combo'
```

## 产物是一等公民
- 有产出目标的任务给可点击/可查看交付物，结论文字不算交付。
- 对话流只放摘要，完整明细/全量数据在产物区。
- 过程入口与交付指向同一对象。

## 扩展
- 新 `ChartSpec` 型：扩判别联合 + `ChartBlock` 加 `kind` 分支 + 必要时 `echarts-pangea.ts` 加色序。
- 新 `DataViewType`：扩类型 + `ChartView` 加 `view` 分支 + `DataResultBlock` 菜单加项 + `defaultView.ts` 映射。
- 新非图表产物：`artifact/` 建组件 + `ArtifactPanel` 注册分发（不在壳层写业务分支）。详见 `extension-map.md`。

## 常见坑
- 图表 option 里散写 hex、绕过主题调色盘。
- 图表没有文本摘要（无障碍不过）。
- 把 ChartBlock（轻量四型）与 DataResultBlock（可切换八视图）混为一谈。
- 全量数据面板绕过 `useFullData` 通道自己管开合。
- SqlPanel 语法高亮裸色——清 token 债时一并抽象。
