<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { ElMessage, ElTooltip } from 'element-plus'
import { IconLeft, IconPlus, IconInfoCircleFill, IconExclamationCircleFill } from '@arco-design/web-vue/es/icon'
import {
  agents, policies, users, metadata, roles, scopeFields, now,
  type Policy,
} from './adminStore'
import StatusDot from './StatusDot.vue'

const props = defineProps<{ agentId: number | null }>()
const emit = defineEmits<{ (e: 'back'): void }>()

const agent = computed(() => agents.find((a) => a.id === props.agentId) ?? agents[0])
const tab = ref<'scope' | 'policies' | 'preview'>('scope')

/* ====================== 数据范围 ====================== */
const scopeSource = ref('投放数据集 (amazon-vendor)')
const scopeRuntimeKey = ref('amazon-vendor')
const scopeMode = ref('Controlled · 三级数据权限')
const scopeAllTables = ref(true)
const scopeTableChecked = reactive<Record<number, boolean>>(
  Object.fromEntries(metadata.map((_, i) => [i, true])),
)
const activeScopeTable = ref(0)
// 右侧字段：前 12 个预选
const scopeFieldChecked = reactive<Record<string, boolean>>(
  Object.fromEntries(scopeFields.map((f, i) => [f, i < 12])),
)
const scopeSelectedCount = computed(() => scopeFields.filter((f) => scopeFieldChecked[f]).length)

function toggleScopeAll(v: boolean | string | number) {
  const val = !!v
  metadata.forEach((_, i) => (scopeTableChecked[i] = val))
}
function scopeFieldAll(val: boolean) {
  scopeFields.forEach((f) => (scopeFieldChecked[f] = val))
}
function saveScope() {
  ElMessage.success('智能体最大数据范围已保存')
}

/* ====================== 权限策略 ====================== */
const detailVisible = ref(false)
const detailPolicy = ref<Policy | null>(null)
function showDetail(p: Policy) {
  detailPolicy.value = p
  detailVisible.value = true
}

// 策略编辑 Modal
const policyVisible = ref(false)
const policyEditId = ref<number | null>(null)
const isPolicyEdit = computed(() => policyEditId.value !== null)
const pForm = reactive({ subject: '管理员', name: '', desc: '', useUserDim: true })
const pSelectIdx = ref(0)
const pTableSearch = ref('')
// 每张表的字段选中态
const pFieldChecked = reactive<Record<number, Record<string, boolean>>>({})
const pTableChecked = reactive<Record<number, boolean>>({})

function initPolicySelections() {
  metadata.forEach((m, i) => {
    pTableChecked[i] = true
    pFieldChecked[i] = Object.fromEntries(m.columns.map((c) => [c[0], true]))
  })
}

function openPolicyModal(id?: number) {
  initPolicySelections()
  pSelectIdx.value = 0
  pTableSearch.value = ''
  if (id != null) {
    const p = policies.find((x) => x.id === id)!
    policyEditId.value = id
    Object.assign(pForm, { subject: p.subject, name: p.name, desc: p.desc ?? '', useUserDim: p.useUserDim })
  } else {
    policyEditId.value = null
    Object.assign(pForm, { subject: '管理员', name: '', desc: '', useUserDim: true })
  }
  policyVisible.value = true
}

const roleConflict = computed(() =>
  policies.find(
    (p) => p.subject === pForm.subject && p.status === '生效中' && p.id !== (policyEditId.value ?? 0),
  ),
)

const pTableList = computed(() => {
  const kw = pTableSearch.value.toLowerCase().trim()
  return metadata
    .map((m, i) => ({ m, i }))
    .filter(({ m }) => !kw || m.name.toLowerCase().includes(kw))
})

const pActiveTable = computed(() => metadata[pSelectIdx.value])
const pActiveFieldList = computed(() => {
  const kw = pTableSearch.value.toLowerCase().trim()
  return pActiveTable.value.columns.filter((c) => !kw || c[0].toLowerCase().includes(kw))
})
function pTableCount(i: number) {
  const total = metadata[i].columns.length
  const sel = metadata[i].columns.filter((c) => pFieldChecked[i]?.[c[0]]).length
  return `${sel}/${total}`
}
const pActiveSelCount = computed(() => {
  const i = pSelectIdx.value
  return metadata[i].columns.filter((c) => pFieldChecked[i]?.[c[0]]).length
})
function selectPolicyTable(i: number) {
  pSelectIdx.value = i
}
function toggleAllPolicyFields(i: number, val: boolean) {
  metadata[i].columns.forEach((c) => (pFieldChecked[i][c[0]] = val))
}
function onPolicyTableCheck(i: number, v: boolean) {
  pTableChecked[i] = v
  toggleAllPolicyFields(i, v)
}
const pAllTables = computed({
  get: () => metadata.every((_, i) => pTableChecked[i]),
  set: (v: boolean) => {
    metadata.forEach((_, i) => {
      pTableChecked[i] = v
      toggleAllPolicyFields(i, v)
    })
  },
})

function savePolicy(status: '草稿' | '生效中') {
  if (!pForm.name.trim()) {
    ElMessage.warning('请填写策略名称')
    return
  }
  const stamp = now()
  const tablesCount = metadata.filter((_, i) => pTableChecked[i]).length
  let fieldsCount = 0
  metadata.forEach((m, i) => {
    fieldsCount += m.columns.filter((c) => pFieldChecked[i]?.[c[0]]).length
  })
  if (!fieldsCount) fieldsCount = 12
  if (status === '生效中') {
    policies.forEach((p) => {
      if (p.subject === pForm.subject && p.status === '生效中' && p.id !== (policyEditId.value ?? 0)) {
        p.status = '已停用'
      }
    })
  }
  if (policyEditId.value != null) {
    const p = policies.find((x) => x.id === policyEditId.value)!
    Object.assign(p, {
      subject: pForm.subject, name: pForm.name, desc: pForm.desc, status,
      useUserDim: pForm.useUserDim, tables: tablesCount, fields: fieldsCount,
      updated: stamp, editor: '陈晓岑',
    })
    ElMessage.success(status === '草稿' ? '策略已暂存' : '策略已更新')
  } else {
    policies.unshift({
      id: Date.now(), subjectType: '角色', subject: pForm.subject, name: pForm.name,
      desc: pForm.desc, status, useUserDim: pForm.useUserDim, tables: tablesCount,
      fields: fieldsCount, created: stamp, updated: stamp, editor: '陈晓岑', rules: [],
    })
    ElMessage.success(status === '草稿' ? '策略已暂存，可稍后编辑并保存生效' : '策略已保存并立即生效')
  }
  policyVisible.value = false
}

function editFromDetail() {
  const id = detailPolicy.value!.id
  detailVisible.value = false
  openPolicyModal(id)
}

/* ====================== 权限预览 ====================== */
const previewUserId = ref<number>(users[0].id)
const previewUser = computed(() => users.find((u) => u.id === previewUserId.value) ?? users[0])
const previewRolePolicy = computed(
  () => policies.find((p) => p.subject === previewUser.value.role && p.status === '生效中')?.name ?? '未配置，继承上限',
)
function recalc() {
  ElMessage.success('已按最新策略重新计算')
}

const detailTables = computed(() => (detailPolicy.value ? metadata.slice(0, detailPolicy.value.tables) : []))
const previewRows = computed(() => metadata.slice(0, 4))
function previewConstraint(i: number) {
  if (i === 2) return '无额外约束'
  return `country_id IN (${previewUser.value.sites.includes('美国站') ? 'US' : 'DE'})`
}
</script>

<template>
  <div>
    <div class="admin-subhead">
      <el-button class="back-btn" :icon="IconLeft" @click="emit('back')" />
      <div>
        <h1>数据范围与权限：{{ agent.name }}</h1>
        <p>配置智能体最大数据范围及用户/角色访问策略</p>
      </div>
      <!-- 数据范围页：保存 / 取消放右上角 -->
      <div v-if="tab === 'scope'" class="admin-subhead-actions">
        <el-button @click="emit('back')">取消</el-button>
        <el-button type="primary" @click="saveScope">保存</el-button>
      </div>
    </div>

    <div class="admin-tabs">
      <button class="admin-tab" :class="{ active: tab === 'scope' }" @click="tab = 'scope'">数据范围</button>
      <button class="admin-tab" :class="{ active: tab === 'policies' }" @click="tab = 'policies'">权限策略</button>
      <button class="admin-tab" :class="{ active: tab === 'preview' }" @click="tab = 'preview'">权限预览</button>
    </div>

    <!-- ===== 数据范围 ===== -->
    <template v-if="tab === 'scope'">
      <div class="admin-banner">
        <IconInfoCircleFill class="bi" :size="16" />
        <div>此处定义智能体可使用的数据上限及 Runtime Key 映射，不修改 Runtime 侧实际连接。后续策略只能收窄该范围。</div>
      </div>
      <div class="admin-card" style="padding: 16px; margin-bottom: 14px">
        <div class="admin-form-grid">
          <div class="admin-field">
            <label>平台数据源</label>
            <el-select v-model="scopeSource" style="width: 100%">
              <el-option label="投放数据集 (amazon-vendor)" value="投放数据集 (amazon-vendor)" />
              <el-option label="商品主数据 (product-master)" value="商品主数据 (product-master)" />
            </el-select>
          </div>
          <div class="admin-field">
            <label>Runtime Key</label>
            <el-input v-model="scopeRuntimeKey" />
          </div>
          <div class="admin-field full">
            <label>权限模式</label>
            <el-select v-model="scopeMode" style="max-width: 330px">
              <el-option label="Controlled · 三级数据权限" value="Controlled · 三级数据权限" />
              <el-option label="不启用数据权限" value="不启用数据权限" />
            </el-select>
          </div>
        </div>
      </div>

      <div class="tree-layout">
        <div class="tree-panel">
          <div class="panel-head">
            <el-input placeholder="搜索表名、字段名" style="width: 100%" />
          </div>
          <div class="panel-body">
            <label class="tree-row">
              <el-checkbox v-model="scopeAllTables" @change="toggleScopeAll"><b>全部表与字段</b></el-checkbox>
            </label>
            <label
              v-for="(m, i) in metadata"
              :key="m.name"
              class="tree-row"
              :class="{ active: i === activeScopeTable }"
              @click="activeScopeTable = i"
            >
              <el-checkbox v-model="scopeTableChecked[i]" @click.stop />
              <span class="tree-name">{{ m.name }}</span>
              <span class="admin-count">{{ m.fields }}</span>
            </label>
          </div>
        </div>
        <div class="detail-panel">
          <div class="panel-head">
            <b>ads.ads_mrs_mr_amz_advdetail_dd</b>
            <span class="admin-count">已选择 {{ scopeSelectedCount }} / 48 个字段</span>
            <el-button text size="small" style="margin-left: auto" @click="scopeFieldAll(true)">全选</el-button>
            <el-button text size="small" @click="scopeFieldAll(false)">取消全选</el-button>
          </div>
          <div class="panel-body">
            <div class="field-list">
              <label v-for="f in scopeFields" :key="f" class="field-option">
                <el-checkbox v-model="scopeFieldChecked[f]" />
                {{ f }}
              </label>
            </div>
          </div>
        </div>
      </div>
    </template>

    <!-- ===== 权限策略 ===== -->
    <template v-else-if="tab === 'policies'">
      <div class="admin-banner warn">
        <IconExclamationCircleFill class="bi" :size="16" />
        <div>策略在数据范围基础上进一步控制各角色可访问的表与字段，不支持行级维度过滤；每个角色仅一条生效策略，新建时如已有生效策略将自动替代。</div>
      </div>
      <div class="admin-toolbar">
        <span class="admin-count">默认按修改时间倒序</span>
        <el-button type="primary" style="margin-left: auto" :icon="IconPlus" @click="openPolicyModal()">新建策略</el-button>
      </div>
      <div class="admin-card admin-table-wrap">
        <table class="admin-table">
          <thead>
            <tr>
              <th>角色</th><th>策略名称</th><th>状态</th><th>表数</th><th>字段数</th>
              <th>创建时间</th><th>修改时间 / 修改人</th><th class="admin-col-op">操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="p in policies" :key="p.id">
              <td>{{ p.subject }}</td>
              <td><b style="color: var(--ads-text-1)">{{ p.name }}</b></td>
              <td><StatusDot :status="p.status" /></td>
              <td>{{ p.tables }}</td>
              <td>{{ p.fields }}</td>
              <td>{{ p.created }}</td>
              <td>{{ p.updated }}<br /><span class="admin-count">{{ p.editor }}</span></td>
              <td class="admin-col-op">
                <div class="admin-op-group">
                  <button class="admin-link" @click="showDetail(p)">详情</button>
                  <button class="admin-link" @click="openPolicyModal(p.id)">编辑</button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </template>

    <!-- ===== 权限预览 ===== -->
    <template v-else>
      <div class="admin-toolbar">
        <span style="font-size: 12px; color: var(--ads-text-2)">预览用户</span>
        <el-select v-model="previewUserId" style="width: 240px">
          <el-option
            v-for="u in users.filter((x) => x.status !== '已删除')"
            :key="u.id"
            :label="`${u.name}（${u.username}）`"
            :value="u.id"
          />
        </el-select>
        <el-button size="small" @click="recalc">重新计算</el-button>
      </div>
      <div class="admin-banner">
        <IconInfoCircleFill class="bi" :size="16" />
        <div>最终有效权限 = 智能体最大范围 ∩ 主体生效策略 ∩ 用户站点/品类权限。预览仅用于核对，不修改策略。</div>
      </div>
      <div class="permission-chain">
        <div class="chain-node">
          <b>① 智能体最大范围</b>
          <p>9 张表 · 126 个字段<br />Amazon Vendor 数据源</p>
        </div>
        <div class="chain-arrow">∩</div>
        <div class="chain-node">
          <b>② {{ previewUser.role }} 角色策略</b>
          <p>{{ previewRolePolicy }}</p>
        </div>
        <div class="chain-arrow">∩</div>
        <div class="chain-node">
          <b>③ 用户维度权限</b>
          <p>{{ previewUser.sites.join('、') }}<br />{{ previewUser.categories.join('、') }}</p>
        </div>
        <div class="chain-arrow">＝</div>
        <div class="chain-node final">
          <b>最终有效权限</b>
          <p>4 张表 · 38 个字段<br />{{ previewUser.sites.join('、') }}</p>
        </div>
      </div>
      <div class="admin-card admin-table-wrap">
        <table class="admin-table">
          <thead>
            <tr><th>表</th><th>字段范围</th><th>行级约束</th><th>来源</th></tr>
          </thead>
          <tbody>
            <tr v-for="(m, i) in previewRows" :key="m.name">
              <td>{{ m.name }}</td>
              <td>{{ Math.min(m.fields, 12 + i * 3) }} 个字段</td>
              <td>{{ previewConstraint(i) }}</td>
              <td>角色策略、用户维度</td>
            </tr>
          </tbody>
        </table>
      </div>
    </template>

    <!-- 策略详情 -->
    <el-dialog v-model="detailVisible" title="策略详情" width="720px" append-to-body>
      <div v-if="detailPolicy">
        <div class="summary-grid" style="grid-template-columns: repeat(3, 1fr)">
          <div class="summary-card"><span>名称</span><b style="font-size: 14px">{{ detailPolicy.name }}</b></div>
          <div class="summary-card"><span>主体角色</span><b style="font-size: 14px">{{ detailPolicy.subject }}</b></div>
          <div class="summary-card"><span>启用用户维度</span><b style="font-size: 14px" :style="{ color: detailPolicy.useUserDim ? 'var(--admin-brand-dark)' : 'var(--ads-text-2)' }">{{ detailPolicy.useUserDim ? '是' : '否' }}</b></div>
          <div class="summary-card"><span>状态</span><b style="font-size: 14px">{{ detailPolicy.status }}</b></div>
          <div class="summary-card"><span>开放表数 / 字段数</span><b style="font-size: 14px">{{ detailPolicy.tables }} 张 / {{ detailPolicy.fields }} 个</b></div>
          <div class="summary-card"><span>创建时间</span><b style="font-size: 13px">{{ detailPolicy.created }}</b></div>
        </div>
        <div v-for="m in detailTables" :key="m.name" class="admin-card" style="padding: 13px; margin-top: 10px; box-shadow: none">
          <b style="font-size: 12px">{{ m.name }}</b>
          <div style="margin-top: 8px">
            <span v-for="c in m.columns" :key="c[0]" class="admin-tag">{{ c[0] }}</span>
          </div>
        </div>
      </div>
      <template #footer>
        <el-button @click="detailVisible = false">关闭</el-button>
        <el-button type="primary" @click="editFromDetail">编辑</el-button>
      </template>
    </el-dialog>

    <!-- 新建 / 编辑策略 -->
    <el-dialog
      v-model="policyVisible"
      :title="isPolicyEdit ? '编辑权限策略' : '新建权限策略'"
      width="1020px"
      append-to-body
    >
      <div class="admin-form-grid">
        <div class="admin-field">
          <label><span class="req">*</span> 应用角色</label>
          <el-select v-model="pForm.subject" style="width: 100%">
            <el-option v-for="r in roles" :key="r" :label="r" :value="r" />
          </el-select>
        </div>
        <div class="admin-field">
          <label><span class="req">*</span> 名称</label>
          <el-input v-model="pForm.name" placeholder="如：分析师核心指标权限" />
        </div>
        <div v-if="roleConflict" class="admin-field full">
          <div class="admin-banner warn" style="margin: 0; padding: 8px 12px">
            <IconExclamationCircleFill class="bi" :size="16" />
            <div>角色 <b>{{ pForm.subject }}</b> 已有生效策略「<b>{{ roleConflict.name }}</b>」，保存后将自动替代。</div>
          </div>
        </div>
        <div class="admin-field">
          <label>说明</label>
          <el-input v-model="pForm.desc" placeholder="说明策略用途和适用范围" />
        </div>
        <div class="admin-field">
          <label>启用用户维度</label>
          <el-radio-group v-model="pForm.useUserDim" class="dim-group">
            <el-radio-button :value="true">是</el-radio-button>
            <el-radio-button :value="false">否</el-radio-button>
          </el-radio-group>
          <div class="hint">开启后，策略将结合用户的国家和品类维度进行数据过滤</div>
        </div>

        <div class="admin-field full">
          <label>开放表与字段 <span style="color: var(--ads-text-3); font-size: 11px; font-weight: 400">（在数据范围已选基础上进一步控制）</span></label>
          <div class="policy-selector">
            <div class="policy-table-panel">
              <div class="policy-table-search">
                <el-input v-model="pTableSearch" placeholder="搜索表名、字段名" size="small" />
              </div>
              <div class="policy-table-list">
                <label class="policy-table-item policy-table-all">
                  <el-checkbox v-model="pAllTables" /> 全部表与字段
                </label>
                <div
                  v-for="{ m, i } in pTableList"
                  :key="m.name"
                  class="policy-table-item"
                  :class="{ active: i === pSelectIdx }"
                  @click="selectPolicyTable(i)"
                >
                  <el-checkbox
                    :model-value="pTableChecked[i]"
                    @click.stop
                    @change="(v: any) => onPolicyTableCheck(i, !!v)"
                  />
                  <span class="pt-name">{{ m.name.split('.').pop() }}</span>
                  <span class="pt-count">{{ pTableCount(i) }}</span>
                </div>
              </div>
            </div>
            <div class="policy-field-panel">
              <div class="policy-field-header">
                <span class="policy-field-name" :title="pActiveTable.name">{{ pActiveTable.name }}</span>
                <span class="policy-field-count">已选择 {{ pActiveSelCount }} / {{ pActiveTable.columns.length }} 个字段</span>
                <div class="policy-field-actions">
                  <el-button text size="small" @click="toggleAllPolicyFields(pSelectIdx, true)">全选</el-button>
                  <el-button text size="small" @click="toggleAllPolicyFields(pSelectIdx, false)">取消全选</el-button>
                </div>
              </div>
              <div class="policy-field-grid">
                <label v-for="c in pActiveFieldList" :key="c[0]" class="policy-field-item">
                  <el-checkbox v-model="pFieldChecked[pSelectIdx][c[0]]" />
                  <el-tooltip :content="c[0]" placement="top" :show-after="200">
                    <span class="pf-label">{{ c[0] }}</span>
                  </el-tooltip>
                </label>
              </div>
            </div>
          </div>
        </div>
      </div>
      <template #footer>
        <el-button @click="policyVisible = false">取消</el-button>
        <el-button @click="savePolicy('草稿')">暂存</el-button>
        <el-button type="primary" @click="savePolicy('生效中')">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<style scoped>
.back-btn {
  width: 34px;
  height: 34px;
  padding: 0;
}
/* 子页头右上角操作区：保存 / 取消 */
.admin-subhead-actions {
  margin-left: auto;
  display: flex;
  gap: 8px;
  align-items: center;
}
/* 数据范围树布局 */
.tree-layout {
  display: grid;
  grid-template-columns: 270px minmax(0, 1fr);
  gap: 14px;
}
.tree-panel,
.detail-panel {
  border: 1px solid var(--admin-line);
  border-radius: 9px;
  background: var(--ads-bg-white);
  min-height: 420px;
}
.panel-head {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px;
  border-bottom: 1px solid var(--admin-line);
}
.panel-body {
  padding: 10px;
  max-height: 480px;
  overflow: auto;
}
.tree-row {
  display: flex;
  align-items: center;
  gap: 7px;
  padding: 7px 8px;
  border-radius: 6px;
  font-size: 12px;
  color: var(--ads-text-2);
  margin-bottom: 4px;
  cursor: pointer;
}
.tree-row:hover,
.tree-row.active {
  background: var(--admin-brand-soft);
  color: var(--admin-brand-dark);
}
.tree-name {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  flex: 1;
}
.field-list {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
}
.field-option {
  display: flex;
  align-items: center;
  gap: 7px;
  padding: 7px;
  border: 1px solid var(--admin-line);
  border-radius: 6px;
  font-size: 11px;
  color: var(--ads-text-2);
}

/* 权限链 */
.permission-chain {
  display: flex;
  align-items: stretch;
  gap: 8px;
  margin: 16px 0;
}
.chain-node {
  flex: 1;
  padding: 15px;
  border: 1px solid var(--admin-line);
  border-radius: 9px;
  background: var(--ads-bg-white);
}
.chain-node.final {
  border-color: var(--ads-primary);
  background: var(--admin-brand-soft);
}
.chain-node b {
  font-size: 12px;
}
.chain-node p {
  font-size: 10px;
  color: var(--ads-text-3);
  margin-top: 6px;
}
.chain-arrow {
  display: grid;
  place-items: center;
  color: var(--ads-text-3);
}

/* 策略选择器 */
.policy-selector {
  display: grid;
  grid-template-columns: 220px minmax(0, 1fr);
  border: 1px solid var(--admin-line);
  border-radius: 8px;
  overflow: hidden;
  height: 260px;
}
.policy-table-panel {
  border-right: 1px solid var(--admin-line);
  display: flex;
  flex-direction: column;
  overflow: hidden;
  background: var(--admin-surface-2);
}
.policy-table-search {
  padding: 6px 8px;
  border-bottom: 1px solid var(--admin-line);
  background: var(--ads-bg-white);
}
.policy-table-list {
  flex: 1;
  overflow: auto;
}
.policy-table-item {
  display: flex;
  align-items: center;
  gap: 7px;
  padding: 6px 10px;
  cursor: pointer;
  font-size: 12px;
  color: var(--ads-text-2);
  white-space: nowrap;
  user-select: none;
}
.policy-table-item:hover {
  background: var(--admin-row-hover);
}
.policy-table-item.active {
  background: var(--admin-brand-soft);
  color: var(--admin-brand-dark);
}
.policy-table-all {
  background: var(--admin-brand-soft);
  color: var(--admin-brand-dark);
  font-weight: 600;
  border-bottom: 1px solid var(--admin-line);
}
.pt-name {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.pt-count {
  color: var(--ads-text-3);
  font-size: 10px;
  flex-shrink: 0;
}
.policy-field-panel {
  display: flex;
  flex-direction: column;
  overflow: hidden;
  background: var(--ads-bg-white);
}
.policy-field-header {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 7px 14px;
  border-bottom: 1px solid var(--admin-line);
  min-width: 0;
}
.policy-field-name {
  font-weight: 600;
  font-size: 13px;
  color: var(--ads-text-1);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  max-width: 320px;
}
.policy-field-count {
  font-size: 11px;
  color: var(--ads-text-3);
  flex-shrink: 0;
  margin-left: 6px;
}
.policy-field-grid {
  flex: 1;
  overflow: auto;
  padding: 6px 14px;
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 0 8px;
  align-content: start;
}
.policy-field-item {
  display: flex;
  align-items: center;
  flex-wrap: nowrap; /* 左 checkbox 右文案，不堆叠 */
  gap: 7px;
  padding: 5px 0;
  font-size: 12px;
  color: var(--ads-text-2);
  min-width: 0;
}
/* 复选框固定左侧 */
.policy-field-item .el-checkbox {
  flex: none;
  margin-right: 0;
}
/* 字段名在右，超一行 … 省略 */
.pf-label {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}
/* 全选 / 取消全选：间距 8px，推到右侧 */
.policy-field-actions {
  margin-left: auto;
  display: flex;
  align-items: center;
  gap: 8px;
}
/* 去掉 Element text 按钮默认内外边距造成的额外间距，确保净 8px */
.policy-field-actions .el-button + .el-button {
  margin-left: 0;
}
.hint {
  margin-top: 5px;
  color: var(--ads-text-3);
  font-size: 10px;
}
@media (max-width: 1050px) {
  .tree-layout {
    grid-template-columns: 1fr;
  }
  .permission-chain {
    display: block;
  }
  .chain-arrow {
    height: 24px;
    transform: rotate(90deg);
  }
}
</style>
