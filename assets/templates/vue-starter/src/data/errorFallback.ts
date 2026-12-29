// 前端报错兜底（需求 7.2.9）：8 个场景 → 统一的 Alert 提示条。
// 提示文案与用户操作严格对应需求表；错误码为前端演示用编号（真实码以后端返回为准）。

/** 用户操作：重新发送问题（重试）/ 联系管理员 / 重新登录 */
export type ErrorAction = 'retry' | 'contact-admin' | 'relogin'

export interface ErrorScenario {
  id: string
  /** 场景名（演示对话里展示） */
  scene: string
  /** 提示文案（用户可见） */
  message: string
  /** 用户操作 */
  action: ErrorAction
  /** 演示用错误码 */
  code: string
  /** 演示用触发词：在输入框里发送含该词的消息即模拟该场景 */
  trigger: string
}

/** 一条正在展示的报错 */
export interface ErrorFallback extends Pick<ErrorScenario, 'id' | 'message' | 'action' | 'code'> {
  /** Trace ID（32 位十六进制） */
  traceId: string
}

export const errorScenarios: ErrorScenario[] = [
  { id: 'network', scene: '断网 / 弱网', message: '网络异常，请重新尝试', action: 'retry', code: '1001', trigger: '模拟断网' },
  { id: 'timeout', scene: '请求超时', message: '请求超时，请重新尝试', action: 'retry', code: '1002', trigger: '模拟超时' },
  { id: 'agent', scene: '智能体执行报错', message: '智能体运行错误，请重新尝试', action: 'retry', code: '3002', trigger: '模拟执行报错' },
  { id: 'unavailable', scene: '服务不可用 / 维护', message: '服务暂时不可用，请稍后重试', action: 'retry', code: '5003', trigger: '模拟服务维护' },
  { id: 'forbidden', scene: '数据 / 功能无权限', message: '您暂无查看该数据的权限，请联系管理员开通', action: 'contact-admin', code: '4003', trigger: '模拟无权限' },
  { id: 'auth', scene: '登录态失效', message: '登录状态已失效，请重新登录', action: 'relogin', code: '4001', trigger: '模拟登录失效' },
  { id: 'datasource', scene: '数据源故障', message: '数据源暂时不可用，请稍后重试', action: 'retry', code: '6001', trigger: '模拟数据源故障' },
  { id: 'query', scene: '查询执行失败', message: '数据查询失败，请重新尝试', action: 'retry', code: '6002', trigger: '模拟查询失败' },
]

/** 生成 32 位十六进制 Trace ID */
function genTraceId(): string {
  let s = ''
  for (let i = 0; i < 32; i++) s += Math.floor(Math.random() * 16).toString(16)
  return s
}

/** 由场景生成一条展示用报错（带新的 Trace ID）*/
export function buildErrorFallback(scenario: ErrorScenario): ErrorFallback {
  return {
    id: scenario.id,
    message: scenario.message,
    action: scenario.action,
    code: scenario.code,
    traceId: genTraceId(),
  }
}

/** 从用户输入里识别要模拟的报错场景（含触发词即命中）*/
export function detectErrorScenario(text: string): ErrorScenario | undefined {
  return errorScenarios.find((s) => text.includes(s.trigger))
}

