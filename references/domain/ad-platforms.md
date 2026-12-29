---
name: overseas-ads-platforms
description: "Google / Meta / TikTok Ads 三平台概念映射：层级术语差异、账户切换、平台专属字段，供多平台剧本与账户选择器使用。"
user-invocable: false
---

# 投放平台概念映射

本 skill 覆盖三大海外投放平台。它们的投放结构相似但术语不同，UI 里要按当前平台用对词。

## 层级术语对照

| 通用抽象 | Google Ads | Meta Ads | TikTok Ads |
|---|---|---|---|
| 账户 | Google Ads 账户 | 广告账户（Business Manager 下） | TikTok Ads Manager 账户 |
| 广告系列 | Campaign | Campaign | Campaign |
| 广告组 | Ad Group | Ad Set | Ad Group |
| 广告 | Ad | Ad | Ad |

> 注意：Meta 的中间层叫 **Ad Set**（不是 Ad Group），Google / TikTok 叫 **Ad Group**。剧本里按平台用对。

## 平台特征（供剧本与建议口径）

| 平台 | 主要场景 | 特色能力 | 典型素材 |
|---|---|---|---|
| Google Ads | 搜索 + 展示 + YouTube + Performance Max | 关键词、搜索意图、PMax 自动化 | 文字广告 / 响应式 / 视频 |
| Meta Ads | FB + Instagram 信息流 | 受众定向强（兴趣/相似/再营销）、Advantage+ | 图片 / 轮播 / 视频 / Reels |
| TikTok Ads | 短视频信息流 | 原生短视频、达人合作、Spark Ads | 竖版短视频为主 |

## 账户切换（UI 约定）
- 平台 + 账户是**全局上下文**，影响所有指标口径与可选操作。
- 在 Composer 上方或会话头部提供平台/账户选择器（Element `el-select`）。
- 同一平台/账户图标在选择器、消息流、确认卡里**保持一致**。

## 平台专属字段（图表/明细可选列）
- Google：Search Impression Share（搜索展示份额）、Quality Score（质量得分）
- Meta：Frequency（频次）、Relevance / Quality Ranking
- TikTok：Video Views、6s View Rate、完播率

原型 mock 里不必全给，按剧本需要选取；给了就要口径正确。

## 铁律
- 剧本提到中间层级时，Google/TikTok 用 "Ad Group"，Meta 用 "Ad Set"，不要混。
- 建议口径贴合平台能力（如 TikTok 建议换竖版短视频素材，而不是"加关键词"）。
