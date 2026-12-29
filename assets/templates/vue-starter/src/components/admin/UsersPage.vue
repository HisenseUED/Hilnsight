<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { ElMessage, ElTooltip, ElDialog, ElButton } from 'element-plus'
import {
  IconPlus, IconRefresh, IconExclamationCircleFill, IconCheckCircleFill,
  IconUpload, IconDownload, IconFile, IconClose,
} from '@arco-design/web-vue/es/icon'
import {
  users, agents, roles, sites, categories, functionPermissions,
  type AdminUser,
} from './adminStore'
import StatusDot from './StatusDot.vue'

const query = ref('')
const roleFilter = ref<string>('all')
const statusFilter = ref<string>('正常')
const agentFilter = ref<string>('all')
const siteFilter = ref<string>('all')
const categoryFilter = ref<string>('all')

const rows = computed(() =>
  users.filter((u) => {
    const q = query.value.toLowerCase().trim()
    return (
      (!q || [u.username, u.name].join(' ').toLowerCase().includes(q)) &&
      (roleFilter.value === 'all' || u.role === roleFilter.value) &&
      (agentFilter.value === 'all' || u.agents.includes(agentFilter.value)) &&
      (siteFilter.value === 'all' || u.sites.includes(siteFilter.value) || u.sites.includes('全部站点')) &&
      (categoryFilter.value === 'all' || u.categories.includes(categoryFilter.value) || u.categories.includes('全部品类')) &&
      (statusFilter.value === 'all' || u.status === statusFilter.value)
    )
  }),
)

function refresh() {
  ElMessage.success('列表已刷新')
}
function resetFilters() {
  query.value = ''
  roleFilter.value = 'all'
  agentFilter.value = 'all'
  siteFilter.value = 'all'
  categoryFilter.value = 'all'
  statusFilter.value = '正常'
}

// —— 新建 / 编辑 Modal ——
const dialogVisible = ref(false)
const editingId = ref<number | null>(null)
const createTab = ref<'single' | 'batch'>('single')

interface UserForm {
  username: string
  email: string
  role: string
  agents: string[]
  sites: string[]
  categories: string[]
  permissions: string[]
}
const form = reactive<UserForm>({
  username: '', email: '', role: '管理员',
  agents: [], sites: [], categories: [], permissions: [],
})

const isEdit = computed(() => editingId.value !== null)

// 重置批量创建的全部状态（tab、已选文件、校验中、导入结果、原生 input、未完成的校验计时器）
function resetBatchState() {
  if (batchTimer) {
    clearTimeout(batchTimer)
    batchTimer = null
  }
  batchLoading.value = false
  batchResult.value = null
  batchFileName.value = ''
  if (batchFileInput.value) batchFileInput.value.value = ''
}

function openUserModal(id?: number) {
  createTab.value = 'single'
  resetBatchState()
  if (id != null) {
    const u = users.find((x) => x.id === id)!
    editingId.value = id
    Object.assign(form, {
      username: u.username,
      email: u.email,
      role: u.role,
      agents: [...u.agents],
      sites: u.sites.includes('全部站点') ? [...sites] : [...u.sites],
      categories: u.categories.includes('全部品类') ? [...categories] : [...u.categories],
      permissions: [...u.permissions],
    })
  } else {
    editingId.value = null
    Object.assign(form, {
      username: '', email: '', role: '管理员',
      agents: [], sites: [], categories: [], permissions: [],
    })
  }
  dialogVisible.value = true
}

function togglePerm(p: string) {
  const i = form.permissions.indexOf(p)
  if (i >= 0) form.permissions.splice(i, 1)
  else form.permissions.push(p)
}

function saveUser() {
  if (!form.username.trim()) {
    ElMessage.warning('请填写用户名')
    return
  }
  if (!form.email.trim()) {
    ElMessage.warning('请填写邮箱')
    return
  }
  if (!form.sites.length || !form.categories.length) {
    ElMessage.warning('请选择至少一个国家和品类')
    return
  }
  if (!form.agents.length) {
    ElMessage.warning('请选择至少一个智能体')
    return
  }
  const sitesVal = form.sites.length === sites.length ? ['全部站点'] : [...form.sites]
  const catsVal = form.categories.length === categories.length ? ['全部品类'] : [...form.categories]
  if (editingId.value != null) {
    const u = users.find((x) => x.id === editingId.value)!
    Object.assign(u, {
      username: form.username.trim(),
      email: form.email.trim(),
      role: form.role,
      agents: [...form.agents],
      permissions: [...form.permissions],
      sites: sitesVal,
      categories: catsVal,
    })
    ElMessage.success('用户信息已保存')
  } else {
    users.unshift({
      id: Date.now(),
      username: form.username.trim(),
      name: form.username.trim(),
      email: form.email.trim(),
      role: form.role,
      agents: [...form.agents],
      permissions: [...form.permissions],
      sites: sitesVal,
      categories: catsVal,
      status: '正常',
    })
    ElMessage.success('用户创建成功')
  }
  dialogVisible.value = false
}

// —— 批量创建 ——
const batchFileName = ref('')
const batchResult = ref<null | { ok: number; failRows: { row: number; field: string; reason: string }[] }>(null)
const batchLoading = ref(false)
const batchFileInput = ref<HTMLInputElement | null>(null)
let batchTimer: ReturnType<typeof setTimeout> | null = null

// 点击上传区：触发隐藏的 file input
function triggerBatchFile() {
  batchFileInput.value?.click()
}
function onBatchFile(e: Event) {
  const f = (e.target as HTMLInputElement).files?.[0]
  batchFileName.value = f ? f.name : ''
}
// 清除已选文件
function clearBatchFile() {
  batchFileName.value = ''
  if (batchFileInput.value) batchFileInput.value.value = ''
}
function downloadTemplate() {
  const text =
    '用户名,邮箱,角色,国家范围,品类范围,关联智能体,管理权限\n' +
    'example1,example1@example.com,viewer,美国站,电视,海外投放智能体,\n' +
    'example2,example2@example.com,analyst,美国站/德国站,电视/冰箱,海外投放智能体,智能体管理'
  const blob = new Blob(['\uFEFF' + text], { type: 'text/csv' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = '用户批量导入模板.csv'
  a.click()
  URL.revokeObjectURL(a.href)
  ElMessage.success('演示模板已下载')
}
function startBatch() {
  if (!batchFileName.value) {
    ElMessage.warning('请先选择 xlsx 文件')
    return
  }
  batchLoading.value = true
  batchResult.value = null
  batchTimer = setTimeout(() => {
    batchTimer = null
    const ok = 6
    for (let i = 0; i < ok; i++) {
      users.unshift({
        id: Date.now() + i,
        username: 'import_user_' + (i + 1),
        name: '导入用户' + (i + 1),
        email: 'import' + (i + 1) + '@example.com',
        role: '测试',
        agents: ['海外投放智能体'],
        permissions: [],
        sites: ['美国站'],
        categories: ['电视'],
        status: '正常',
      })
    }
    batchResult.value = {
      ok,
      failRows: [
        { row: 3, field: '邮箱', reason: '格式不正确：test_noatsign' },
        { row: 7, field: '国家范围', reason: '不在允许列表内：NL' },
      ],
    }
    batchLoading.value = false
  }, 700)
}

function toggleStatus(u: AdminUser) {
  if (u.status === '已删除') return
  u.status = u.status === '禁用' ? '正常' : '禁用'
  ElMessage.success(u.status === '禁用' ? '账户已禁用' : '账户已启用')
}


const permAllChecked = computed({
  get: () => form.permissions.length === functionPermissions.length,
  set: (v: boolean) => {
    form.permissions = v ? [...functionPermissions] : []
  },
})
</script>

<template>
  <div>
    <div class="admin-page-head">
      <div>
        <h1>用户管理</h1>
        <p>管理成员账户、角色与访问权限，让协作各有所属。</p>
      </div>
      <el-button type="primary" :icon="IconPlus" @click="openUserModal()">新建用户</el-button>
    </div>

    <div class="admin-toolbar">
      <!-- 筛选项居左全部展开 -->
      <el-input v-model="query" placeholder="搜索用户名或姓名" style="width: 200px" clearable />
      <el-select v-model="roleFilter" style="width: 120px">
        <el-option label="全部角色" value="all" />
        <el-option v-for="r in roles" :key="r" :label="r" :value="r" />
      </el-select>
      <el-select v-model="statusFilter" style="width: 120px">
        <el-option label="全部状态" value="all" />
        <el-option label="正常" value="正常" />
        <el-option label="禁用" value="禁用" />
        <el-option label="已删除" value="已删除" />
      </el-select>
      <el-select v-model="agentFilter" style="width: 160px">
        <el-option label="全部智能体" value="all" />
        <el-option v-for="a in agents" :key="a.id" :label="a.name" :value="a.name" />
      </el-select>
      <el-select v-model="siteFilter" style="width: 130px">
        <el-option label="全部站点" value="all" />
        <el-option v-for="s in sites" :key="s" :label="s" :value="s" />
      </el-select>
      <el-select v-model="categoryFilter" style="width: 130px">
        <el-option label="全部品类" value="all" />
        <el-option v-for="c in categories" :key="c" :label="c" :value="c" />
      </el-select>
      <el-button @click="resetFilters">重置</el-button>
      <span class="admin-count" aria-live="polite">当前列表 {{ rows.length }} 位成员</span>

      <!-- 刷新：品牌色图标按钮，靠右 -->
      <div class="admin-toolbar-right">
        <el-tooltip content="刷新列表" placement="top">
          <el-button class="admin-refresh-btn" :icon="IconRefresh" @click="refresh" />
        </el-tooltip>
      </div>
    </div>

    <div class="admin-card admin-table-wrap">
      <table class="admin-table">
        <thead>
          <tr>
            <th>用户名 / 成员</th>
            <th>角色</th>
            <th>关联智能体</th>
            <th>站点标签</th>
            <th>品类标签</th>
            <th>管理权限</th>
            <th>状态</th>
            <th class="admin-col-op">操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="u in rows" :key="u.id">
            <td class="name-cell"><b>{{ u.username }}</b><small>{{ u.name }} · {{ u.email }}</small></td>
            <td>{{ u.role }}</td>
            <td class="cell-text">{{ u.agents.join('、') }}</td>
            <td class="cell-text">{{ u.sites.join('、') }}</td>
            <td class="cell-text">{{ u.categories.join('、') }}</td>
            <td class="cell-text">{{ u.permissions.length ? u.permissions.join('、') : '—' }}</td>
            <td><StatusDot :status="u.status" /></td>
            <td class="admin-col-op">
              <div class="admin-op-group">
                <button class="admin-link" @click="openUserModal(u.id)">编辑</button>
                <button class="admin-link warn" @click="toggleStatus(u)">{{ u.status === '禁用' ? '启用' : '禁用' }}</button>
              </div>
            </td>
          </tr>
          <tr v-if="!rows.length">
            <td colspan="8" class="admin-empty">未找到符合条件的用户</td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- 新建 / 编辑 用户 -->
    <el-dialog
      v-model="dialogVisible"
      :title="isEdit ? '编辑用户' : '新建用户'"
      width="720px"
      append-to-body
      class="admin-dialog"
    >
      <template v-if="!isEdit">
        <div class="modal-tabs">
          <button class="modal-tab" :class="{ active: createTab === 'single' }" @click="createTab = 'single'">单个创建</button>
          <button class="modal-tab" :class="{ active: createTab === 'batch' }" @click="createTab = 'batch'">批量创建</button>
          <!-- 批量创建 tab 右侧：下载导入模板 -->
          <el-button
            v-if="createTab === 'batch'"
            class="modal-tabs__action ads-text-btn"
            text
            :icon="IconDownload"
            @click="downloadTemplate"
          >下载导入模板</el-button>
        </div>
      </template>

      <div v-show="createTab === 'single' || isEdit" class="admin-form-grid">
        <div class="admin-field">
          <label><span class="req">*</span> 用户名</label>
          <el-input v-model="form.username" placeholder="请输入登录用户名" />
        </div>
        <div class="admin-field">
          <label><span class="req">*</span> 邮箱</label>
          <el-input v-model="form.email" placeholder="name@example.com" />
        </div>
        <div class="admin-field">
          <label><span class="req">*</span> 角色</label>
          <el-select v-model="form.role" style="width: 100%">
            <el-option v-for="r in roles" :key="r" :label="r" :value="r" />
          </el-select>
        </div>
        <div class="admin-field">
          <label><span class="req">*</span> 关联智能体</label>
          <el-select v-model="form.agents" multiple collapse-tags collapse-tags-tooltip placeholder="请选择" style="width: 100%">
            <el-option v-for="a in agents" :key="a.id" :label="a.name" :value="a.name" />
          </el-select>
        </div>
        <div class="admin-field">
          <label><span class="req">*</span> 国家范围</label>
          <el-select v-model="form.sites" multiple collapse-tags collapse-tags-tooltip placeholder="请选择" style="width: 100%">
            <el-option v-for="s in sites" :key="s" :label="s" :value="s" />
          </el-select>
        </div>
        <div class="admin-field">
          <label><span class="req">*</span> 品类范围</label>
          <el-select v-model="form.categories" multiple collapse-tags collapse-tags-tooltip placeholder="请选择" style="width: 100%">
            <el-option v-for="c in categories" :key="c" :label="c" :value="c" />
          </el-select>
        </div>
        <div class="admin-field full">
          <label>管理权限</label>
          <div class="perm-grid">
            <div
              v-for="p in functionPermissions"
              :key="p"
              class="perm-item"
              :class="{ checked: form.permissions.includes(p) }"
              :title="p"
              @click="togglePerm(p)"
            >
              <el-checkbox
                class="perm-check"
                :model-value="form.permissions.includes(p)"
                @click.stop
                @change="togglePerm(p)"
              />
              <span class="perm-label">{{ p }}</span>
            </div>
          </div>
        </div>
      </div>

      <div v-show="createTab === 'batch' && !isEdit">
        <template v-if="!batchResult">
          <!-- 隐藏的原生 file input，由上传区点击触发 -->
          <input
            ref="batchFileInput"
            type="file"
            accept=".xlsx"
            class="upload-input"
            @change="onBatchFile"
          />

          <!-- 校验中 -->
          <div v-if="batchLoading" class="upload-box is-loading">
            <div class="upload-spinner" aria-label="正在校验" />
            <b class="upload-title">正在校验数据…</b>
          </div>

          <!-- 已选文件：文件卡片 -->
          <div v-else-if="batchFileName" class="upload-file">
            <IconFile class="upload-file__icon" :size="20" />
            <span class="upload-file__name" :title="batchFileName">{{ batchFileName }}</span>
            <el-tooltip content="重新选择" placement="top">
              <button type="button" class="upload-file__action" @click="triggerBatchFile">重新选择</button>
            </el-tooltip>
            <el-tooltip content="移除" placement="top">
              <button type="button" class="upload-file__remove" aria-label="移除" @click="clearBatchFile">
                <IconClose :size="14" />
              </button>
            </el-tooltip>
          </div>

          <!-- 未选文件：拖拽 / 点击上传区 -->
          <div v-else class="upload-box" @click="triggerBatchFile">
            <IconUpload class="upload-icon" :size="28" />
            <b class="upload-title">点击选择或拖拽用户清单</b>
            <p class="upload-hint">仅支持 xlsx 格式，文件不超过 10MB；请按模板格式填写必填字段（用户名、邮箱、角色、国家范围、品类范围）。</p>
          </div>
        </template>
        <template v-else>
          <div class="admin-banner ok">
            <IconCheckCircleFill class="bi" :size="16" />
            <div><b>成功导入 {{ batchResult.ok }} 条</b>，用户已创建并可立即登录。</div>
          </div>
          <div class="admin-banner warn">
            <IconExclamationCircleFill class="bi" :size="16" />
            <div><b>{{ batchResult.failRows.length }} 条校验不通过</b>，请修正后重新上传。</div>
          </div>
          <div class="admin-card admin-table-wrap" style="margin-bottom: 12px">
            <table class="admin-table">
              <thead><tr><th>行号</th><th>字段</th><th>不通过原因</th></tr></thead>
              <tbody>
                <tr v-for="r in batchResult.failRows" :key="r.row">
                  <td>第 {{ r.row }} 行</td>
                  <td>{{ r.field }}</td>
                  <td style="color: var(--ads-danger)">{{ r.reason }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </template>
      </div>

      <template #footer>
        <el-button @click="dialogVisible = false">{{ batchResult ? '完成' : '取消' }}</el-button>
        <el-button
          v-if="createTab === 'single' || isEdit"
          type="primary"
          @click="saveUser"
        >{{ isEdit ? '保存修改' : '创建用户' }}</el-button>
        <el-button
          v-else-if="!batchResult"
          type="primary"
          :loading="batchLoading"
          @click="startBatch"
        >开始导入</el-button>
        <el-button v-else type="primary" :icon="IconDownload" @click="downloadTemplate">下载模板重填</el-button>
      </template>
    </el-dialog>

  </div>
</template>

<style scoped>
.modal-tabs {
  display: flex;
  border-bottom: 1px solid var(--admin-line);
  margin: -6px 0 18px;
}
.modal-tab {
  padding: 10px 16px;
  border: 0;
  border-bottom: 2px solid transparent;
  background: none;
  color: var(--ads-text-3);
  cursor: pointer;
}
.modal-tab.active {
  color: var(--admin-brand-dark);
  border-bottom-color: var(--ads-primary);
  font-weight: 600;
}
/* 隐藏原生 file input（由上传区点击触发）*/
.upload-input {
  display: none;
}

/* 上传拖拽区：虚线框 + 居中图标/标题/提示，hover 品牌色描边 */
.upload-box {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 4px;
  padding: 28px 24px;
  border: 1px dashed var(--ads-border-3);
  border-radius: var(--ads-radius-card);
  background: var(--admin-surface-2);
  text-align: center;
  color: var(--ads-text-3);
  cursor: pointer;
  transition: border-color 0.15s, background 0.15s;
}
.upload-box:hover {
  border-color: var(--ads-primary);
  background: var(--admin-brand-soft);
}
.upload-box.is-loading {
  cursor: default;
}
.upload-icon {
  color: currentColor;
  margin-bottom: 4px;
}
.upload-title {
  font-size: 14px;
  font-weight: 500;
  color: var(--ads-text-1);
}
.upload-hint {
  font-size: 12px;
  color: var(--ads-text-3);
}

/* 已选文件卡片：图标 + 文件名 + 重新选择 / 移除 */
.upload-file {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 14px;
  border: 1px solid var(--admin-line);
  border-radius: var(--ads-radius-card);
  background: var(--ads-bg-white);
}
.upload-file__icon {
  flex: none;
  color: currentColor;
}
.upload-file__name {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
  font-size: 14px;
  color: var(--ads-text-1);
}
.upload-file__action {
  flex: none;
  padding: 2px 6px;
  border: 0;
  background: none;
  color: var(--ads-primary);
  font-size: 13px;
  cursor: pointer;
  border-radius: var(--ads-radius-base);
}
.upload-file__action:hover {
  background: var(--ads-primary-bg);
}
.upload-file__remove {
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  border: 0;
  background: none;
  color: var(--ads-text-3);
  cursor: pointer;
  border-radius: 50%;
}
.upload-file__remove:hover {
  background: var(--ads-fill-2);
  color: var(--ads-text-1);
}

/* 校验中 spinner */
.upload-spinner {
  width: 28px;
  height: 28px;
  margin-bottom: 6px;
  border: 3px solid var(--ads-border-3);
  border-top-color: var(--ads-primary);
  border-radius: 50%;
  animation: upload-spin 0.8s linear infinite;
}
@keyframes upload-spin {
  to {
    transform: rotate(360deg);
  }
}

/* tab 行右侧操作（下载导入模板）：靠右、垂直居中 */
.modal-tabs__action {
  margin-left: auto;
  align-self: center;
}
.perm-item :deep(.el-checkbox) {
  height: auto;
  margin: 0; /* 去掉默认 margin（含底部），与右侧文案垂直居中 */
  display: inline-flex;
  align-items: center;
}
/* 复选框只保留勾选框本体，去掉空 label 占位，确保与文案同一行左右排布 */
.perm-item :deep(.el-checkbox__label) {
  display: none;
}
/* 勾选框本体与文案垂直居中对齐 */
.perm-item :deep(.el-checkbox__input) {
  display: inline-flex;
  align-items: center;
}
</style>
