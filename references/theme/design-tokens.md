---
name: overseas-ads-design-tokens
description: "Element Plus ← Pangea Design Token 映射总表（唯一事实源）。品牌主色 #00AAA6，映射到 --el-color-primary 及派生色、功能色、文字/边框/填充、圆角、字体、阴影。确保生成代码只走变量不硬编码。"
user-invocable: false
---

# 设计 Token（Element Plus ← Pangea）

> **本 skill 的视觉事实源 = Pangea Design Token**（具体取值见本文件下方各表）。组件库用 Element Plus，但**品牌视觉必须是 Pangea**——通过覆盖 Element Plus 的 `--el-*` CSS 变量实现。
>
> 组件代码**只用变量，禁止裸 hex/rgb**。机检 `npm run check:tokens`。

## 核心动作：覆盖 Element Plus 主色

Element Plus 默认主色是 `#409EFF`（蓝）。本 skill 必须改成 Pangea primary-6 `#00AAA6`（青绿），并生成 light/dark 派生色阶。做法：在 `styles/element-pangea-theme.scss` 里用 Element Plus 的 SCSS 混入覆盖，或直接写 CSS 变量。推荐 CSS 变量方式（更可控、前端易抄）：

```scss
:root {
  /* ---- 品牌主色（Pangea primary）---- */
  --el-color-primary: #00AAA6;              /* primary-6 常规主色 */
  --el-color-primary-light-3: #22BBB3;      /* primary-5 悬浮 */
  --el-color-primary-light-5: #4ACCC1;      /* primary-4 */
  --el-color-primary-light-7: #79DDD1;      /* primary-3 禁用 */
  --el-color-primary-light-8: #ADEEE4;      /* primary-2 */
  --el-color-primary-light-9: #E8FFFB;      /* primary-1 浅底 */
  --el-color-primary-dark-2: #009093;       /* primary-7 点击 */
}
```

## 语义色映射总表

### 品牌色 Primary（Pangea 青绿）
| Element 变量 | Pangea Token | 色值 | 用途 |
|---|---|---|---|
| `--el-color-primary` | primary-6 | `#00AAA6` | 主色（按钮/链接/选中） |
| `--el-color-primary-light-3` | primary-5 | `#22BBB3` | 悬浮 |
| `--el-color-primary-dark-2` | primary-7 | `#009093` | 点击 |
| `--el-color-primary-light-9` | primary-1 | `#E8FFFB` | 浅底（选中态背景） |
| `--el-color-primary-light-7` | primary-3 | `#79DDD1` | 禁用 |

### 功能色 Functional
| Element 变量 | Pangea Token | 色值 | 用途 |
|---|---|---|---|
| `--el-color-success` | success-6 | `#00B42A` | 成功（已完成/正向指标） |
| `--el-color-warning` | warning-6 | `#FF7D00` | 警告（需关注指标） |
| `--el-color-danger` | danger-6 | `#F53F3F` | 危险（等待批准/负向指标/删除） |
| `--el-color-error` | danger-6 | `#F53F3F` | 同 danger |
| `--el-color-info` | info-6 | `#165DFF` | 信息 |

浅底变体（提示卡/标签底色）取各色 `-1` 档：成功 `#E8FFEA`、警告 `#FFF7E8`、危险 `#FFECE8`、信息 `#E8F3FF`。

### 文字 Text
| Element 变量 | Pangea Token | 色值 | 用途 |
|---|---|---|---|
| `--el-text-color-primary` | color-text-1 | `#1D2129` | 标题/强调正文 |
| `--el-text-color-regular` | color-text-2 | `#4E5969` | 常规正文 |
| `--el-text-color-secondary` | color-text-3 | `#86909C` | 次要信息 |
| `--el-text-color-placeholder` | color-text-4 | `#C9CDD4` | 占位/置灰 |
| `--el-color-white` | color-white | `#FFFFFF` | 反白文字 |

### 边框 Border
| Element 变量 | Pangea Token | 色值 | 用途 |
|---|---|---|---|
| `--el-border-color-lighter` | color-border-1 | `#F2F3F5` | 最浅分隔 |
| `--el-border-color` | color-border-2 | `#E5E6EB` | 常规边框 |
| `--el-border-color-hover` | color-border-3 | `#C9CDD4` | 悬浮边框 |
| `--el-border-color-dark` | color-border-4 | `#86909C` | 重边框/按钮描边 |

### 填充 Fill / 背景
| Element 变量 | Pangea Token | 色值 | 用途 |
|---|---|---|---|
| `--el-bg-color` | color-bg-white | `#FFFFFF` | 卡片/弹窗背景 |
| `--el-fill-color-light` | color-fill-1 | `#F7F8FA` | 浅填充/禁用底 |
| `--el-fill-color` | color-fill-2 | `#F2F3F5` | 常规填充/悬浮底 |
| `--el-fill-color-dark` | color-fill-3 | `#E5E6EB` | 深填充 |
| 页面背景（自定义 `--ads-bg-page`） | color-fill-1 | `#F7F8FA` | 工作台最外层背景 |

## 圆角（对照 shadcn 偏大）
| 场景 | 值 | 变量 |
|---|---|---|
| 按钮 / 输入框 | 6px | `--ads-radius-base: 6px` / `--el-border-radius-base: 6px` |
| 小尺寸控件 | 4px | `--el-border-radius-small: 4px` |
| 卡片 / 面板 / 消息气泡 | 12px | `--ads-radius-card: 12px` |
| 全圆 / 胶囊 | 9999 | `--ads-radius-pill` / `--el-border-radius-round` |
| 弹窗 | 8–24px | 按需 |

## 字体
| 项 | 值 |
|---|---|
| 中文字体族 | PingFang SC |
| 英文/数字字体族 | Nunito Sans |
| 字重 | Regular 400 / Semibold 600 |
| 字号/行高阶梯 | 12/20（辅助）· 13/22（正文小）· 14/22（正文）· 16/24（正文大）· 20/28（标题中）· 24/32（标题大） |

`--el-font-size-base` 设 14px。对话正文用 14/22，助手名/时间等辅助用 12/20。

## 阴影（扩散柔和、低不透明度）
| Token | 值 | 用途 |
|---|---|---|
| `--ads-shadow-1` | `0 2px 8px rgba(0,0,0,0.06)` | 卡片 |
| `--ads-shadow-2` | `0 6px 20px rgba(0,0,0,0.08)` | 悬浮 |
| `--ads-shadow-3` | `0 12px 32px rgba(0,0,0,0.1)` | 下拉/弹窗 |

Element 弹层阴影同步覆盖：`--el-box-shadow` / `--el-box-shadow-light` / `--el-box-shadow-lighter` / `--el-box-shadow-dark`，取值与上表一致，保证 `el-dialog`/`el-select` 下拉/`el-popover`/`el-tooltip` 阴影统一柔和。

> `rgba(0,0,0,.06~.1)` 是阴影允许的唯一例外（纯黑半透明阴影），check:tokens 脚本对 `styles/` 下的阴影变量定义行放行；业务组件里仍不得写裸 rgba。

## 图标
- 用 **Arco 图标库** `@arco-design/web-vue/es/icon`（按需 named import），**只用图标、不引 Arco 组件/样式**，与 Element Plus 共存。选用理由：Element 官方图标偏细且少。
- 因为没引 Arco 样式，`styles/element-pangea-theme.scss` 内补了图标基础规则 `.arco-icon { display:inline-block; width:1em; height:1em; fill:none; stroke:currentColor; vertical-align:-0.15em }` + `.arco-icon-spin` 旋转动画。**不要删**，否则图标会退回 viewBox 原始尺寸异常偏大、loading 不转。
- 尺寸用 `:size`（= font-size，1em），线宽用 `:stroke-width`（在 48 viewBox 下，常用 4 ≈ 旧 24 viewBox 的 2）。颜色走组件 CSS 的 `color`（图标 `currentColor`）。

## 使用铁律
- 组件里用变量：`color: var(--el-text-color-primary)`、`background: var(--el-color-primary-light-9)`，**不写 `#00AAA6`**。
- 自定义业务变量统一 `--ads-` 前缀，定义在 `tokens.scss`，组件引用。
- 新增颜色需求先回本表找语义变量；本表没有的，按 Pangea 色阶补一档并记录，**不臆造、不硬编码**。
- 图表颜色不在这里，走 [echarts-theme.md](echarts-theme.md)。
