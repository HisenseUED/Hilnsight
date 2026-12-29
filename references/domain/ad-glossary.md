---
name: overseas-ads-glossary
description: "海外投放业务术语与指标口径：ROAS/CPA/CTR/CVR/CPM/CPC、广告系列/广告组/受众/出价策略等，统一命名与中英对照，供剧本、图表、明细表使用。"
user-invocable: false
---

# 海外投放术语与指标口径

本文件统一业务词汇，确保剧本、图表、明细表、确认卡里的指标口径一致。**同一指标在所有位置用同一名称、同一图标。**

## 核心指标

| 指标 | 英文 | 口径 | 典型方向 |
|---|---|---|---|
| 花费 | Spend / Cost | 投放实际消耗金额（$） | 成本，越低越好（在达标前提下） |
| 展示 | Impressions | 广告被展示次数 | — |
| 点击 | Clicks | 广告被点击次数 | — |
| 点击率 | CTR (Click-Through Rate) | 点击 / 展示 | 越高越好 |
| 转化 | Conversions | 完成目标动作（购买/注册/安装）次数 | 越高越好 |
| 转化率 | CVR (Conversion Rate) | 转化 / 点击 | 越高越好 |
| 单次转化成本 | CPA (Cost Per Acquisition) | 花费 / 转化 | 越低越好 |
| 千次展示成本 | CPM (Cost Per Mille) | 花费 / 展示 × 1000 | 参考 |
| 单次点击成本 | CPC (Cost Per Click) | 花费 / 点击 | 参考 |
| 广告支出回报率 | ROAS (Return On Ad Spend) | 转化收入 / 花费 | **核心北极星**，越高越好，常以 3.0× 为参照 |
| 预算 | Budget | 日预算 / 总预算（$） | — |

## 投放结构层级（三平台通用抽象）

```
账户 Account
└─ 广告系列 Campaign（目标 + 预算 + 出价策略）
   └─ 广告组 Ad Group / Ad Set（受众 + 定向）
      └─ 广告 Ad / Creative（素材 + 文案 + 落地页）
```

| 层级 | 说明 | 本 skill 图标约定 |
|---|---|---|
| 账户 Account | 投放主体 | 账户图标（统一） |
| 广告系列 Campaign | 一个投放目标单元，带预算与出价策略 | 系列图标（统一） |
| 广告组 Ad Group / Ad Set | 受众与定向单元 | 组图标 |
| 广告 Ad / Creative | 具体创意（图/视频/文案） | 素材图标 |

## 出价与目标

| 概念 | 说明 |
|---|---|
| 出价策略 Bidding | 最大化转化 / 目标 CPA / 目标 ROAS / 手动 CPC |
| 投放目标 Objective | 认知 Awareness / 流量 Traffic / 转化 Conversions / 应用安装 App Installs |
| 受众 Audience | 兴趣定向 / 自定义受众 / 相似受众 Lookalike / 再营销 Remarketing |

## 指标健康度判断（供诊断剧本用）

| 信号 | 可能问题 | 建议方向 |
|---|---|---|
| CPA 偏高 + CVR 偏低 | 落地页或受众不匹配 | 优化落地页 / 收窄受众 |
| CTR 偏低 | 素材或定向不吸引 | 换素材 / 调定向 |
| ROAS < 目标 | 整体效率不足 | 降低出价 / 暂停低效系列 |
| 花费集中少数系列 | 预算分配失衡 | 重新分配预算 |

## 用词铁律
- 指标名在 UI 里中英可并列（如「ROAS 广告支出回报率」），但**同一处用同一写法**，不要一会儿 ROAS 一会儿「回报率」。
- 货币统一 `$` 前缀 + 千分位；百分比保留 1–2 位小数；ROAS 用 `×`（如 `3.2×`）。
