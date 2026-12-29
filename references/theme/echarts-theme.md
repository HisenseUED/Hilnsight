---
name: overseas-ads-echarts-theme
description: "ECharts 主题约定：调色盘绑定 Pangea 语义色，坐标轴/网格/提示框样式统一。对话内图表（趋势/漏斗/地域/占比）的配色事实源。"
user-invocable: false
---

# ECharts 主题（绑定 Pangea）

对话内图表是本 skill 的产物形态之一。所有 ECharts 图表**必须注册并使用 Pangea 主题**，不在图表 option 里散写 hex。事实源是脚手架的 `src/theme/echarts-pangea.ts`。

## 调色盘（color series）

主序列以 Pangea primary 青绿为首，再按投放场景常用对比色展开：

| 序号 | 色值 | 来源 | 典型用途 |
|---|---|---|---|
| 1 | `#00AAA6` | primary-6 | 主指标（如花费 / 主系列） |
| 2 | `#165DFF` | info-6 | 对比指标（如转化） |
| 3 | `#FF7D00` | warning-6 | 需关注 |
| 4 | `#00B42A` | success-6 | 正向 |
| 5 | `#F53F3F` | danger-6 | 负向 |
| 6 | `#722ED1` | 紫（扩展） | 第六序列 |
| 7 | `#4ACCC1` | primary-4 | 主色浅变体 |

漏斗 / 占比类单色渐变用 primary 色阶：`#00AAA6 → #22BBB3 → #4ACCC1 → #79DDD1 → #ADEEE4`。

## 统一样式约定

| 元素 | 值 |
|---|---|
| 文字色 | `#4E5969`（color-text-2） |
| 标题色 | `#1D2129`（color-text-1） |
| 坐标轴线 | `#E5E6EB`（color-border-2） |
| 分割线 splitLine | `#F2F3F5`（color-fill-2），虚线或浅实线 |
| tooltip 背景 | `#FFFFFF`，边框 `#E5E6EB`，阴影 `0 4px 10px rgba(0,0,0,0.1)` |
| 字体 | `'Nunito Sans','PingFang SC',sans-serif` |
| 字号 | 轴标签 12，tooltip 13 |

## 主题注册方式

`echarts-pangea.ts` 导出一个 `registerPangeaTheme()`，在 `main.ts` 里调用一次；`vue-echarts` 的 `<v-chart :theme="'pangea'">` 引用。图表组件只传 `option`（series/data），配色由主题接管。

```ts
// 结构示意（实际代码在脚手架）
import * as echarts from 'echarts'
export const PANGEA_PALETTE = ['#00AAA6','#165DFF','#FF7D00','#00B42A','#F53F3F','#722ED1','#4ACCC1']
export function registerPangeaTheme() {
  echarts.registerTheme('pangea', {
    color: PANGEA_PALETTE,
    textStyle: { fontFamily: "'Nunito Sans','PingFang SC',sans-serif", color: '#4E5969' },
    title: { textStyle: { color: '#1D2129' } },
    // axis/grid/tooltip 按上表
  })
}
```

## 投放场景常用图表 → 类型映射

| 产物意图 | ECharts 类型 | 备注 |
|---|---|---|
| 投放趋势（花费 vs 转化随时间） | line（双 Y 轴） | 主序列青绿 + 对比蓝 |
| 转化漏斗（展示→点击→落地→转化） | funnel | primary 色阶渐变 |
| 花费/预算占比 | pie（环形 doughnut） | 调色盘前 N 色 |
| 地域表现 | map / scatter | 原型可用 bar 横向 Top-N 替代地图，降依赖 |
| 广告系列对比 | bar | — |

## 无障碍
图表容器加 `role="img"` + `aria-label`，并在图表外提供一段**文本摘要**（如"近 7 天花费 ↑12%，转化 ↑8%，ROAS 稳定在 3.2"），不让数据只存在于视觉。

## 铁律
- 配色只从 `PANGEA_PALETTE` / primary 色阶取，option 里**不写裸 hex**（主题已接管）。
- 图表数据来自 `src/data/charts.ts`，不内嵌组件。
- 新图表类型先在 [extension-map.md](../overview/extension-map.md) 查扩展入口。
