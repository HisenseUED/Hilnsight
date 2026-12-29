# Hilnsight · 外销电商智能投放助手（前端原型）

Vue 3 + Element Plus + ECharts 的沉浸式投放助手工作台。品牌视觉保留 Pangea Design Token（主色 `#00AAA6`），映射到 Element Plus 的 `--el-*` 变量。界面首页按 Figma 设计稿还原，支持中英双语切换。

## 运行

```bash
npm install
npm run dev       # 本地预览（默认 5173）
npm run gate      # check:tokens + 类型检查 + 构建
```

## 结构

- `src/i18n/` — 中英双语字典 + `useI18n()`（改文案看这里，组件不写死中/英）
- `src/styles/` — Pangea token 与 Element Plus 主题映射（改品牌色看这里）
- `src/theme/echarts-pangea.ts` — ECharts 主题（图表配色）
- `src/data/scenarios.ts` — 应用配置 `useAppConfig()` + 对话剧本（改场景/首屏推荐看这里）
- `src/data/charts.ts` — 图表数据
- `src/components/{shell,conversation,process,artifact}` — 四层组件
- `src/views/WorkbenchView.vue` — 工作台主页面（状态编排：引导态 ↔ 对话态）

## 首页还原

首页设计稿：Figma `[R]外销电商智能投放助手` node `1066:7835`。像素比对截图归档在 `docs/figma-fidelity/`。

## 图标

图标用 **Arco 图标库**（`@arco-design/web-vue/es/icon`，按需 named import），**只用图标、不引 Arco 组件库、不引 Arco 样式**，与 Element Plus 组件共存。图标走 `currentColor` + `size`/`stroke-width`，颜色由各组件 CSS 的 `color` 控制。

## 给前端的说明

每个组件用 `scoped SCSS + 语义化 class`，颜色全部走 CSS 变量，可整块复制到目标工程。改颜色只改 `styles/`，不碰组件。
