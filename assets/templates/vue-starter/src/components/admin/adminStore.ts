// 管理中心共享状态与 Mock 数据。
// 对照原型 <script> 中的 users / agents / policies / sources / metadata / sites / categories / functionPermissions。
import { reactive } from 'vue'

export interface AdminUser {
  id: number
  username: string
  name: string
  email: string
  role: string
  agents: string[]
  permissions: string[]
  sites: string[]
  categories: string[]
  status: '正常' | '禁用' | '已删除'
}

export interface Agent {
  id: number
  code: string
  name: string
  runtime: string
  assistant: string
  skill: string
  status: '启用' | '停用'
  health: '健康' | '异常' | '未检测' | '检测中'
}

export interface Policy {
  id: number
  subjectType: string
  subject: string
  name: string
  status: '生效中' | '草稿' | '已停用'
  useUserDim: boolean
  desc?: string
  tables: number
  fields: number
  created: string
  updated: string
  editor: string
  rules: unknown[]
}

export interface DataSource {
  id: number
  name: string
  category: string
  type: 'Doris' | 'MySQL' | 'File'
  connection: string
  runtime: string
  status: '正常' | '异常'
  schema: number
  tables: number
}

// 字段：[字段名, 类型, 可空, 显示名, 是否枚举?]
export type MetaColumn = [string, string, string, string, ('enum' | undefined)?]

export interface MetaTable {
  name: string
  fields: number
  status: '已同步' | '待同步'
  columns: MetaColumn[]
}

export const sites = ['美国站', '德国站', '英国站', '法国站', '西班牙站']
export const categories = ['电视', '冰箱', '空调', '洗衣机', '厨电']
export const functionPermissions = ['系统配置', '智能体管理', '用户管理', '数据源管理']
export const roles = ['管理员', '分析师', '管理层', '测试']

export const users = reactive<AdminUser[]>([
  { id: 1, username: 'zhaoming', name: '赵明', email: 'zhaoming@example.com', role: '分析师', agents: ['海外投放智能体'], permissions: ['智能体管理'], sites: ['美国站', '德国站'], categories: ['电视', '冰箱'], status: '正常' },
  { id: 2, username: 'qianhao', name: '钱浩', email: 'qianhao@example.com', role: '管理员', agents: ['海外投放智能体'], permissions: ['系统配置', '智能体管理', '用户管理', '数据源管理'], sites: ['全部站点'], categories: ['全部品类'], status: '正常' },
  { id: 3, username: 'sunyue', name: '孙悦', email: 'sunyue@example.com', role: '管理层', agents: ['海外投放智能体'], permissions: [], sites: ['美国站'], categories: ['空调'], status: '正常' },
  { id: 4, username: 'lijun', name: '李骏', email: 'lijun@example.com', role: '分析师', agents: ['海外投放智能体'], permissions: ['智能体管理'], sites: ['美国站', '英国站'], categories: ['电视', '空调'], status: '正常' },
  { id: 5, username: 'zhouhuan.ex', name: '周欢', email: 'zhouhuan@example.com', role: '管理层', agents: ['海外投放智能体'], permissions: [], sites: ['法国站'], categories: ['厨电'], status: '禁用' },
  { id: 6, username: 'wujiahao', name: '吴嘉豪', email: 'wujiahao@example.com', role: '分析师', agents: ['海外投放智能体', '数据治理助手'], permissions: ['数据源管理'], sites: ['全部站点'], categories: ['全部品类'], status: '正常' },
  { id: 7, username: 'test.user', name: '测试用户', email: 'test.user@example.com', role: '测试', agents: ['海外投放智能体'], permissions: [], sites: ['西班牙站'], categories: ['冰箱'], status: '已删除' },
])

export const agents = reactive<Agent[]>([
  { id: 1, code: 'agent_105', name: '海外投放智能体', runtime: 'http://runtime-host:2024', assistant: 'research', skill: '本地挂载目录', status: '启用', health: '未检测' },
  { id: 2, code: 'agent_208', name: '数据治理助手', runtime: 'http://data-agent:2024', assistant: 'data_governance', skill: 'OSS 仓库', status: '停用', health: '健康' },
])

export const policies = reactive<Policy[]>([
  { id: 1, subjectType: '角色', subject: '管理员', name: '管理员全量权限', status: '生效中', useUserDim: true, tables: 4, fields: 56, created: '2026-09-08 09:00', updated: '2026-09-08 09:00', editor: '陈晓岑', rules: [] },
  { id: 2, subjectType: '角色', subject: '分析师', name: '分析师数据权限', status: '生效中', useUserDim: true, tables: 4, fields: 38, created: '2026-09-10 10:21', updated: '2026-09-12 16:08', editor: '陈晓岑', rules: [] },
  { id: 3, subjectType: '角色', subject: '管理层', name: '管理层基础数据权限', status: '生效中', useUserDim: true, tables: 3, fields: 21, created: '2026-09-10 10:28', updated: '2026-09-11 09:30', editor: '钱浩', rules: [] },
  { id: 4, subjectType: '角色', subject: '测试', name: '测试环境只读权限', status: '生效中', useUserDim: false, tables: 2, fields: 12, created: '2026-09-14 10:00', updated: '2026-09-14 10:00', editor: '陈晓岑', rules: [] },
])

export const sources = reactive<DataSource[]>([
  { id: 1, name: '投放数据集', category: '业务数据库', type: 'Doris', connection: 'ds-gjyx-rw@10.19.96.147:9030', runtime: 'amazon-vendor', status: '正常', schema: 3, tables: 9 },
  { id: 2, name: '用户临时分析文件', category: '文件数据源', type: 'File', connection: '工作空间文件存储', runtime: 'legacy-file', status: '正常', schema: 1, tables: 4 },
  { id: 3, name: '商品主数据', category: '业务数据库', type: 'MySQL', connection: 'product-rw@10.19.88.21:3306', runtime: 'product-master', status: '异常', schema: 2, tables: 12 },
])

export const metadata = reactive<MetaTable[]>([
  { name: 'ads.ads_mrs_meo_imec_stackline_gfk_wd', fields: 36, status: '已同步', columns: [['period_date', 'varchar', '否', '统计周期'], ['country_code', 'varchar', '否', '站点', 'enum'], ['channel_code', 'varchar', '否', '渠道', 'enum'], ['brand_code', 'varchar', '是', '品牌', 'enum']] },
  { name: 'ads.ads_mrs_mr_amz_advdetail_dd', fields: 48, status: '已同步', columns: [['day_dt', 'date', '否', '日期'], ['country_id', 'varchar', '否', '国家', 'enum'], ['campaignid', 'varchar', '否', '广告计划'], ['ams_sales', 'decimal', '是', '广告销售额']] },
  { name: 'dim.dim_mrs_adv_mapping_dd', fields: 18, status: '已同步', columns: [['asin', 'varchar', '否', 'ASIN'], ['brand', 'varchar', '是', '品牌', 'enum'], ['category', 'varchar', '是', '品类', 'enum'], ['adv_type', 'varchar', '是', '广告类型', 'enum']] },
  { name: 'dm.ads_mrs_mr_amzoperate_dd', fields: 56, status: '待同步', columns: [['market', 'varchar', '否', '市场', 'enum'], ['group_name', 'varchar', '是', '产品组', 'enum'], ['ordered_revenue', 'decimal', '是', '销售额'], ['traffic', 'bigint', '是', '流量']] },
])

// 数据范围 Tab 中右侧字段选择器的演示字段
export const scopeFields = [
  'adgroupid', 'adv_type', 'ams_clicks', 'ams_ims', 'ams_orders', 'ams_sales', 'asin',
  'brand', 'campaignid', 'category', 'country_id', 'day_dt', 'spend', 'roas', 'traffic',
]

export function now(): string {
  return new Date().toLocaleString('zh-CN', { hour12: false })
}
