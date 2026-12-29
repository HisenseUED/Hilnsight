---
name: hilnsight-page-workbench
description: "工作台主页面 WorkbenchView：引导态/澄清态/对话态三态状态机、发送后生成阶段 beginGenerating、右侧全量数据面板 provide 通道、侧栏停靠/抽屉响应式、推荐问题与对话目录、报错兜底编排。含插槽装配与完整一轮流程。"
user-invocable: false
---

# 工作台页 WorkbenchView

沉浸式投放助手主页面。用 `WorkbenchShell` 的四插槽（sidebar/main/panel/drawer）装配，自身是**状态编排中枢**：管对话状态机、生成阶段、响应式降级、产物面板开合。

## 装配（插槽 → 组件）
| 插槽 | 内容 |
|---|---|
| `sidebar` / `drawer` | `SessionSidebar`（停靠 / 抽屉两份，窄屏用抽屉） |
| `main` | 三态之一：`WelcomeScreen`（引导）／用户气泡 + `ClarifyCard`（澄清）／`ConversationFlow`（对话）+ 底部 `Composer` + 推荐问题行 + `ErrorAlert` + 右侧 `ConversationToc` |
| `panel` | `FullDataPanel`（有 `fullDataTarget` 时） |

## 三态状态机（main 区）
由两个 ref 决定渲染分支：`activeScene`（当前对话场景）、`pendingClarify`（待澄清卡）。
1. **引导态**：`!activeScene && !pendingClarify` → `WelcomeScreen`，不渲染底部 Composer。
2. **澄清态**：`pendingClarify` 存在 → 用户气泡 + `ClarifyCard` + 底部 Composer；提交后在卡下方渲染 `ConversationFlow`（答案），卡保留结束态。
3. **对话态**：`activeScene` 存在 → `ConversationFlow`（多轮）+ 右 `ConversationToc` + 底部 Composer + 推荐问题行。

## 发送编排（onSend）
入口统一 `onSend(rawText, files?, opts?)`，依次判定：
1. 引用追问：有 `quotedText` 则拼到发送文本前。
2. 报错兜底：命中演示触发词（`detectErrorScenario`）→ `showSendFailure`，落用户消息 + 显示 `ErrorAlert`，`return`。
3. 澄清已解决：`pendingClarify && clarifyAnswer` → 把澄清问答落为对话 + 追加一轮。
4. 澄清未解决：对下一条输入做意图路由（`routeReply`）——命中候选/新口径则按其继续，否则当新问题重走检测。
5. 正常输入：`detectClarify(text)` →
   - `clarify-form`（多字段）→ 内联追加一轮表单澄清；
   - `clarify`（单指标）→ 进澄清态插 `ClarifyCard`；
   - `default-fill`/`none` → `runQuestion`（命中剧本进剧本，否则回显建新对话）。

## 生成阶段（beginGenerating，发送即跑 loading）
每次发消息，最后一轮先进运行态再落回复：
- `sceneRunning = true`；把该轮 `execution` 的步骤覆盖为「首步 running、其余 pending」。
- 每 ~800ms 把前面的步标 completed、当前步 running（逐条点亮）。
- 总时长 = `步数×800 + 700`（无步骤 1600ms），到点恢复真实步骤 + `sceneRunning=false`（计时冻结为总耗时）。
- `ConversationFlow` 只把 `running` 透传给**最后一轮**；`AssistantMessage` 运行态只露 `ExecutionProcess`（shimmer + 计时）。
- 计时器存 `genTimers`，`enterScene`/`onNewSession`/`onBeforeUnmount` 都 `clearGenTimers()` 防串台。

## 高风险待批准（ConfirmCard）
- `awaitingApproval`：最后一轮有 `assistant.confirm` 且无 `decision`、且不在生成阶段。
- 为真时 Composer `disabled` + `composer.awaitApproval` 提示；`onSend` 开头直接返回，推荐问题行等入口也无法发起新指令。
- `onConfirmDecide(turnId, decision)`：替换该轮 `assistant` 对象写入 `decision`（不改剧本常量），结果文案取 `approvalOutcomes[decision]`。
- 侧栏「等待批准」标记：当前侧栏为静态历史列表，尚未实现。

## 右侧全量数据面板（provide 通道）
- `provide(FULL_DATA_KEY, { target: fullDataTarget, toggle })`；`DataResultBlock` 经 `inject` 调 `toggle(data, ownerId)`。
- 同块再点关闭、点另一块切换（按 `ownerId` 判断）；`panelOpen = fullDataTarget !== null`。
- 切换会话 `enterScene` 调 `closeFullData()` 清上一个产物。

## 侧栏响应式（对齐沉浸式工作台实测契约）
- 三档断点 980 / 740 / 660（`useMediaQuery`）。
- `sidebarDocked = sidebarOpen && (panelOpen ? !below980 : !below660)`：有产物面板需 ≥980 才停靠，否则 ≥660；不够宽降级为抽屉。
- `panelFullscreen = panelOpen && below740`：窄屏产物强制全屏。
- 降级顺序：先收左会话菜单，再降右产物面板。主区未停靠时左上角出「展开导航」入口。

## 推荐问题 / 对话目录
- 推荐问题：汇总当前场景各轮 `followUps` 去重为池，每次「换一批」偏移 +3 取 3 条，显示在输入框上方。
- 对话目录 `ConversationToc`：取每条有用户消息的轮次提问；滚动监听高亮当前轮，点击平滑滚动（点击期锁定自动高亮防抖）。≥2 轮且产物面板未开才显示。

## 报错兜底（7.2.9）
- `ErrorAlert` 在对话区底部、输入框上方（钻进输入框后 26px）。
- 8 场景：重试类（断网/超时/执行报错/服务维护/数据源故障/查询失败）/ 联系管理员（无权限）/ 重新登录（登录失效）。
- 浏览器真实 `offline` 事件 → 显示「网络异常」，恢复在线自动收起。

## 历史对话（独立对话）
- 侧栏每条历史是独立对话：点击整条切到其 `sceneId` 剧本（`enterScene`），不追加不共享。
- `status=replying` → 进入后最后一轮以运行态呈现；`status=waiting` → 走澄清检测右侧展示模糊问题卡。

## 完整一轮（交付须走通）
欢迎屏点推荐 / 输入发送 → 生成态（shimmer+计时+步骤点亮）→ 对话态（结论 + 对话内图表/数据块 + 分节 + 后续引导）→ 点「全量数据」右侧面板滑出。

## 常见坑
- 发送后不进生成态、秒出结果（应走 `beginGenerating`）。
- 切会话不清 `genTimers`/产物（串台 + Tab 残留）。
- 澄清态阻塞输入框（应不阻塞，可继续输入走路由）。
- 响应式降级顺序搞反（应先左后右）。
