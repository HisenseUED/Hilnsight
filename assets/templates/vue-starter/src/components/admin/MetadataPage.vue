<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { IconLeft, IconRefresh, IconSearch, IconDown, IconRight } from '@arco-design/web-vue/es/icon'
import { sources, metadata, type MetaTable } from './adminStore'
import StatusDot from './StatusDot.vue'

const props = defineProps<{ sourceId: number | null }>()
const emit = defineEmits<{ (e: 'back'): void }>()

const source = computed(() => sources.find((s) => s.id === props.sourceId) ?? sources[0])

const search = ref('')
const kw = computed(() => search.value.toLowerCase().trim())

// 手动展开的表索引（无搜索时生效）
const openIdx = ref<number | null>(null)

// 每个字段的枚举开关状态：key `${tableIdx}:${fieldName}`，默认取自 mock 的 enum 标记
const enumState = reactive<Record<string, boolean>>({})
metadata.forEach((m, i) => {
  m.columns.forEach((c) => {
    enumState[`${i}:${c[0]}`] = c[4] === 'enum'
  })
})

function fieldMatches(name: string, display: string) {
  return !!kw.value && (name.toLowerCase().includes(kw.value) || display.toLowerCase().includes(kw.value))
}

const tableMatchCount = (i: number) =>
  metadata[i].columns.filter((c) => fieldMatches(c[0], c[3])).length

const totalMatches = computed(() =>
  metadata.reduce((n, _, i) => n + tableMatchCount(i), 0),
)
const matchedTableCount = computed(() => metadata.filter((_, i) => tableMatchCount(i) > 0).length)

function isOpen(i: number) {
  if (kw.value) return tableMatchCount(i) > 0
  return openIdx.value === i
}
function toggleOpen(i: number) {
  if (kw.value) return
  openIdx.value = openIdx.value === i ? null : i
}

function enumCount(i: number) {
  return metadata[i].columns.filter((c) => enumState[`${i}:${c[0]}`]).length
}

function syncSchema() {
  ElMessage.info('正在同步 Schema…')
  setTimeout(() => {
    source.value.schema++
    ElMessage.success('Schema 同步完成，发现 1 个字段变更')
  }, 700)
}
function testConnection() {
  ElMessage.success('连接测试成功，延迟 36ms')
}

function allEnumOn() {
  metadata.forEach((m, i) => m.columns.forEach((c) => (enumState[`${i}:${c[0]}`] = true)))
  ElMessage.success('已开启所有可枚举维度')
}
function batchMetaEnum(enable: boolean) {
  let n = 0
  metadata.forEach((m, i) =>
    m.columns.forEach((c) => {
      if (fieldMatches(c[0], c[3])) {
        enumState[`${i}:${c[0]}`] = enable
        n++
      }
    }),
  )
  ElMessage.success(enable ? `已为 ${n} 个匹配字段开启枚举` : `已为 ${n} 个匹配字段取消枚举`)
}
function onToggleField(i: number, field: string) {
  const key = `${i}:${field}`
  const was = enumState[key]
  enumState[key] = !was
  if (!was) ElMessage.success('已开启枚举')
}

// 枚举值 Modal
const enumVisible = ref(false)
const enumField = ref('')
const enumRows = [
  ['US', '美国站'], ['DE', '德国站'], ['UK', '英国站'], ['FR', '法国站'], ['ES', '西班牙站'],
]
function openEnums(field: string, enabled: boolean) {
  if (!enabled) {
    ElMessage.warning('请先开启枚举后维护枚举值')
    return
  }
  enumField.value = field
  enumVisible.value = true
}
function syncEnum() {
  ElMessage.success('枚举值已同步')
}

function metaStatus(m: MetaTable) {
  return m.status === '已同步' ? '正常' : '草稿'
}
</script>

<template>
  <div>
    <div class="admin-subhead">
      <el-button class="back-btn" :icon="IconLeft" @click="emit('back')" />
      <div>
        <h1>元数据管理：{{ source.name }}</h1>
        <p>同步 Schema、识别维度字段并维护枚举值</p>
      </div>
      <div style="margin-left: auto; display: flex; gap: 8px">
        <el-button @click="testConnection">测试连接</el-button>
        <el-button type="primary" :icon="IconRefresh" @click="syncSchema">同步 Schema</el-button>
      </div>
    </div>

    <div class="summary-grid">
      <div class="summary-card"><span>Schema 版本</span><b>v{{ source.schema }}</b></div>
      <div class="summary-card"><span>表数量</span><b>{{ source.tables }}</b></div>
      <div class="summary-card"><span>已开启枚举维度</span><b>6</b></div>
      <div class="summary-card"><span>同步范围</span><b style="font-size: 13px; margin-top: 9px">仅指定业务表</b></div>
    </div>

    <div class="admin-toolbar">
      <el-input v-model="search" placeholder="跨表搜索字段名或显示名" style="width: 280px" clearable />
      <template v-if="kw && totalMatches > 0">
        <span style="font-size: 12px; color: var(--ads-text-2)">已筛出 <b>{{ totalMatches }}</b> 个匹配字段</span>
        <el-button size="small" @click="batchMetaEnum(true)">全选并开启枚举</el-button>
        <el-button size="small" @click="batchMetaEnum(false)">全选并取消枚举</el-button>
      </template>
      <el-button v-else @click="allEnumOn">一键开启维度枚举</el-button>
    </div>

    <div class="admin-card admin-table-wrap">
      <table class="admin-table meta-table">
        <thead>
          <tr><th></th><th>表（全限定名）</th><th>字段数</th><th>枚举维度</th><th>状态</th></tr>
        </thead>
        <tbody>
          <tr v-if="kw">
            <td colspan="5" style="padding: 4px 0 8px">
              <div class="admin-banner" style="padding: 8px 12px; margin: 0; border-radius: 7px">
                <IconSearch class="bi" :size="16" />
                <div v-if="totalMatches">
                  在 <b>{{ matchedTableCount }}</b> 张表中找到 <b>{{ totalMatches }}</b> 个字段匹配 "<b>{{ kw }}</b>"
                </div>
                <div v-else>未找到匹配字段 "{{ kw }}"，请检查字段名或显示名</div>
              </div>
            </td>
          </tr>
          <template v-for="(m, i) in metadata" :key="m.name">
            <tr :class="{ 'row-hit': kw && tableMatchCount(i) > 0 }">
              <td>
                <button class="expand-btn" @click="toggleOpen(i)">
                  <component :is="isOpen(i) ? IconDown : IconRight" :size="14" />
                </button>
              </td>
              <td>
                <b style="color: var(--ads-text-1)">{{ m.name }}</b>
                <span v-if="kw && tableMatchCount(i) > 0" class="admin-tag brand hit-tag">{{ tableMatchCount(i) }} 匹配</span>
              </td>
              <td>{{ m.fields }}</td>
              <td>{{ enumCount(i) }}</td>
              <td><StatusDot :status="metaStatus(m)" /></td>
            </tr>
            <tr v-if="isOpen(i)" class="meta-detail">
              <td colspan="5" style="padding: 0">
                <div class="meta-fields">
                  <table class="admin-table">
                    <thead>
                      <tr><th>字段名</th><th>类型</th><th>可空</th><th>显示名</th><th>枚举</th><th>操作</th></tr>
                    </thead>
                    <tbody>
                      <tr
                        v-for="c in m.columns"
                        :key="c[0]"
                        :class="{ 'field-hit': fieldMatches(c[0], c[3]) }"
                      >
                        <td><code :class="{ 'hit-code': fieldMatches(c[0], c[3]) }">{{ c[0] }}</code></td>
                        <td>{{ c[1] }}</td>
                        <td>{{ c[2] }}</td>
                        <td>{{ c[3] }}</td>
                        <td>
                          <el-switch
                            :model-value="enumState[`${i}:${c[0]}`]"
                            @change="onToggleField(i, c[0])"
                          />
                        </td>
                        <td>
                          <button
                            v-if="enumState[`${i}:${c[0]}`]"
                            class="admin-link"
                            @click="openEnums(c[0], true)"
                          >枚举值</button>
                          <el-button
                            v-else
                            size="small"
                            @click="openEnums(c[0], false)"
                          >枚举值</el-button>
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </td>
            </tr>
          </template>
        </tbody>
      </table>
    </div>

    <el-dialog v-model="enumVisible" :title="`枚举值：${enumField}`" width="460px" append-to-body>
      <div class="admin-toolbar">
        <el-input placeholder="搜索枚举值" style="width: 210px" />
        <el-button type="primary" size="small" @click="syncEnum">同步枚举</el-button>
      </div>
      <div class="admin-card admin-table-wrap">
        <table class="admin-table">
          <thead><tr><th>编码</th><th>显示名</th><th>状态</th></tr></thead>
          <tbody>
            <tr v-for="r in enumRows" :key="r[0]">
              <td>{{ r[0] }}</td>
              <td>{{ r[1] }}</td>
              <td><StatusDot status="正常" /></td>
            </tr>
          </tbody>
        </table>
      </div>
      <template #footer>
        <el-button @click="enumVisible = false">关闭</el-button>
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
.meta-table td:first-child {
  width: 32px;
}
.expand-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  border: 0;
  background: transparent;
  color: var(--ads-text-3);
  cursor: pointer;
}
.meta-detail > td {
  background: var(--admin-surface-2);
}
.meta-fields {
  padding: 12px 20px 18px;
}
.row-hit > td {
  background: var(--admin-row-hover) !important;
}
.field-hit > td {
  background: var(--admin-row-hover);
}
.hit-code {
  font-weight: 700;
  color: var(--admin-brand-dark);
}
.hit-tag {
  margin-left: 6px;
  font-size: 10px;
}
</style>
