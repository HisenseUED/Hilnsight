<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox, ElTooltip } from 'element-plus'
import { IconPlus, IconRefresh, IconInfoCircleFill } from '@arco-design/web-vue/es/icon'
import { agents, type Agent } from './adminStore'
import StatusDot from './StatusDot.vue'

const emit = defineEmits<{ (e: 'open-permission', id: number): void }>()

const includeStopped = ref(false)

const rows = computed(() => agents.filter((a) => includeStopped.value || a.status === '启用'))

function refresh() {
  ElMessage.success('智能体列表已刷新')
}

// —— 注册 / 编辑 Modal ——
const dialogVisible = ref(false)
const editingId = ref<number | null>(null)
const isEdit = computed(() => editingId.value !== null)
const form = reactive({
  code: '', name: '', runtime: '', assistant: 'research', skill: '本地挂载目录',
})

function openAgentModal(id?: number) {
  if (id != null) {
    const a = agents.find((x) => x.id === id)!
    editingId.value = id
    Object.assign(form, { code: a.code, name: a.name, runtime: a.runtime, assistant: a.assistant, skill: a.skill })
  } else {
    editingId.value = null
    Object.assign(form, { code: '', name: '', runtime: '', assistant: 'research', skill: '本地挂载目录' })
  }
  dialogVisible.value = true
}

function saveAgent() {
  if (!form.code.trim() || !form.name.trim() || !form.runtime.trim()) {
    ElMessage.warning('请填写编码、名称和 Runtime 地址')
    return
  }
  if (editingId.value != null) {
    const a = agents.find((x) => x.id === editingId.value)!
    Object.assign(a, { ...form })
    ElMessage.success('智能体已更新')
  } else {
    agents.push({ id: Date.now(), ...form, status: '启用', health: '未检测' })
    ElMessage.success('智能体注册成功')
  }
  dialogVisible.value = false
}

function checkAgent(a: Agent) {
  a.health = '检测中'
  setTimeout(() => {
    a.health = '健康'
    ElMessage.success('Runtime 连接正常，健康检测通过')
  }, 650)
}

async function toggleStatus(a: Agent) {
  const action = a.status === '启用' ? '停用' : '启用'
  try {
    await ElMessageBox.confirm(
      `确定${action}“${a.name}”吗？${action === '停用' ? '停用后用户将无法发起新的问数任务。' : ''}`,
      `${action}智能体`,
      { type: 'warning', confirmButtonText: '确认', cancelButtonText: '取消' },
    )
    a.status = a.status === '启用' ? '停用' : '启用'
    ElMessage.success(`智能体已${action}`)
  } catch {
    /* cancelled */
  }
}

function healthTextClass(h: Agent['health']) {
  if (h === '健康') return 'health-ok'
  if (h === '异常') return 'health-bad'
  return 'health-muted'
}
</script>

<template>
  <div>
    <div class="admin-page-head">
      <div>
        <h1>智能体管理</h1>
        <p>注册并维护智能体运行配置、技能和数据权限边界。</p>
      </div>
      <el-button type="primary" :icon="IconPlus" @click="openAgentModal()">注册智能体</el-button>
    </div>

    <div class="admin-banner">
      <IconInfoCircleFill class="bi" :size="16" />
      <div>智能体数据范围是权限计算的上限，用户和角色策略只能在此范围内进一步收窄。</div>
    </div>

    <div class="admin-toolbar">
      <el-checkbox v-model="includeStopped">包含已停用</el-checkbox>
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
            <th>编码</th><th>名称</th><th>Runtime 地址</th><th>Assistant</th>
            <th>技能管理</th><th>状态</th><th>健康</th><th class="admin-col-op">操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="a in rows" :key="a.id">
            <td><code>{{ a.code }}</code></td>
            <td><b style="color: var(--ads-text-1)">{{ a.name }}</b></td>
            <td>{{ a.runtime }}</td>
            <td>{{ a.assistant }}</td>
            <td>{{ a.skill }}</td>
            <td><StatusDot :status="a.status === '启用' ? '正常' : '禁用'" /></td>
            <td :class="healthTextClass(a.health)">{{ a.health }}</td>
            <td class="admin-col-op">
              <div class="admin-op-group">
                <button class="admin-link" @click="openAgentModal(a.id)">编辑</button>
                <button class="admin-link" @click="checkAgent(a)">健康检测</button>
                <button class="admin-link" @click="emit('open-permission', a.id)">数据权限</button>
                <button class="admin-link warn" @click="toggleStatus(a)">{{ a.status === '启用' ? '停用' : '启用' }}</button>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <el-dialog
      v-model="dialogVisible"
      :title="isEdit ? '编辑智能体' : '注册智能体'"
      width="460px"
      append-to-body
    >
      <div class="admin-form-grid" style="grid-template-columns: 1fr">
        <div class="admin-field">
          <label><span class="req">*</span> 编码（Agent ID）</label>
          <el-input v-model="form.code" placeholder="如 agent_105" />
        </div>
        <div class="admin-field">
          <label><span class="req">*</span> 名称</label>
          <el-input v-model="form.name" />
        </div>
        <div class="admin-field">
          <label><span class="req">*</span> Runtime 地址</label>
          <el-input v-model="form.runtime" placeholder="http://runtime-host:2024" />
        </div>
        <div class="admin-field">
          <label>Assistant ID</label>
          <el-input v-model="form.assistant" />
        </div>
        <div class="admin-field">
          <label>技能管理方式</label>
          <el-select v-model="form.skill" style="width: 100%">
            <el-option label="OSS 仓库" value="OSS 仓库" />
            <el-option label="本地挂载目录" value="本地挂载目录" />
          </el-select>
        </div>
      </div>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="saveAgent">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<style scoped>
/* 健康状态纯文字配色 */
.health-ok {
  color: var(--ads-success);
}
.health-bad {
  color: var(--ads-danger);
}
.health-muted {
  color: var(--ads-text-3);
}
</style>
