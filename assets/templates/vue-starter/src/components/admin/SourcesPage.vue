<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox, ElTooltip } from 'element-plus'
import { IconPlus, IconRefresh, IconInfoCircleFill } from '@arco-design/web-vue/es/icon'
import { sources, type DataSource } from './adminStore'
import StatusDot from './StatusDot.vue'

const emit = defineEmits<{ (e: 'open-metadata', id: number): void }>()

const rows = computed(() => sources)

function refresh() {
  ElMessage.success('数据源列表已刷新')
}

const dialogVisible = ref(false)
const editingId = ref<number | null>(null)
const isEdit = computed(() => editingId.value !== null)
const form = reactive({ name: '', type: 'Doris' as DataSource['type'], connection: '', runtime: '' })

function openSourceModal(id?: number) {
  if (id != null) {
    const s = sources.find((x) => x.id === id)!
    editingId.value = id
    Object.assign(form, { name: s.name, type: s.type, connection: s.connection, runtime: s.runtime })
  } else {
    editingId.value = null
    Object.assign(form, { name: '', type: 'Doris', connection: '', runtime: '' })
  }
  dialogVisible.value = true
}

function testConnection() {
  ElMessage.success('连接测试成功')
}

function saveSource() {
  if (!form.name.trim() || !form.connection.trim() || !form.runtime.trim()) {
    ElMessage.warning('请填写名称、连接地址和 Runtime Key')
    return
  }
  if (editingId.value != null) {
    const s = sources.find((x) => x.id === editingId.value)!
    Object.assign(s, { name: form.name, type: form.type, connection: form.connection, runtime: form.runtime })
    ElMessage.success('数据源已更新')
  } else {
    sources.push({
      id: Date.now(),
      name: form.name,
      type: form.type,
      connection: form.connection,
      runtime: form.runtime,
      category: form.type === 'File' ? '文件数据源' : '业务数据库',
      status: '正常',
      schema: 1,
      tables: 0,
    })
    ElMessage.success('数据源创建成功')
  }
  dialogVisible.value = false
}

async function confirmDelete(s: DataSource) {
  try {
    await ElMessageBox.confirm(
      `确定删除“${s.name}”吗？若该数据源仍被智能体引用，将无法删除。`,
      '删除数据源',
      { type: 'warning', confirmButtonText: '确认', cancelButtonText: '取消' },
    )
    if (s.id === 1) {
      ElMessage.error('删除失败：海外投放智能体仍在引用该数据源')
      return
    }
    const i = sources.findIndex((x) => x.id === s.id)
    if (i >= 0) sources.splice(i, 1)
    ElMessage.success('数据源已删除')
  } catch {
    /* cancelled */
  }
}
</script>

<template>
  <div>
    <div class="admin-page-head">
      <div>
        <h1>数据源管理</h1>
        <p>维护数据连接与元数据，为分析建立可靠的数据基础。</p>
      </div>
      <el-button type="primary" :icon="IconPlus" @click="openSourceModal()">新建数据源</el-button>
    </div>

    <div class="admin-banner">
      <IconInfoCircleFill class="bi" :size="16" />
      <div>连接型数据源仅用于平台元数据探查与三级权限配置；Runtime 侧连接独立维护。Legacy dataset/file 沿用旧绑定机制，不参与三级权限。</div>
    </div>

    <div class="admin-toolbar">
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
            <th>名称</th><th>分类</th><th>类型</th><th>连接 / Runtime 配置</th>
            <th>Schema</th><th>状态</th><th class="admin-col-op">操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="s in rows" :key="s.id">
            <td><b style="color: var(--ads-text-1)">{{ s.name }}</b></td>
            <td>{{ s.category }}</td>
            <td>{{ s.type }}</td>
            <td class="name-cell"><b>{{ s.connection }}</b><small>runtime key：{{ s.runtime }}</small></td>
            <td>v{{ s.schema }} · {{ s.tables }} 张表</td>
            <td><StatusDot :status="s.status" /></td>
            <td class="admin-col-op">
              <div class="admin-op-group">
                <button class="admin-link" @click="openSourceModal(s.id)">编辑</button>
                <button class="admin-link" @click="emit('open-metadata', s.id)">元数据</button>
                <button class="admin-link danger" @click="confirmDelete(s)">删除</button>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <el-dialog
      v-model="dialogVisible"
      :title="isEdit ? '编辑数据源' : '新建数据源'"
      width="460px"
      append-to-body
    >
      <div class="admin-form-grid" style="grid-template-columns: 1fr">
        <div class="admin-field">
          <label><span class="req">*</span> 名称</label>
          <el-input v-model="form.name" />
        </div>
        <div class="admin-field">
          <label>数据库类型</label>
          <el-select v-model="form.type" style="width: 100%">
            <el-option label="Doris" value="Doris" />
            <el-option label="MySQL" value="MySQL" />
            <el-option label="File" value="File" />
          </el-select>
        </div>
        <div class="admin-field">
          <label><span class="req">*</span> 连接地址</label>
          <el-input v-model="form.connection" placeholder="host:port / 文件存储" />
        </div>
        <div class="admin-field">
          <label><span class="req">*</span> Runtime Key</label>
          <el-input v-model="form.runtime" placeholder="amazon-vendor" />
        </div>
        <el-button @click="testConnection">测试连接</el-button>
      </div>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="saveSource">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>
