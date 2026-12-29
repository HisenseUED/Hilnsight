<script setup lang="ts">
import { ref, computed, reactive, watch, inject, onBeforeUnmount } from 'vue'
import {
  ElInput,
  ElTooltip,
  ElMessage,
  ElSelect,
  ElOption,
  ElButton,
} from 'element-plus'
import {
  IconSearch,
  IconList,
  IconDownload,
  IconFilter,
  IconSort,
  IconClose,
  IconPlus,
} from '@arco-design/web-vue/es/icon'
import type { DataResult, DataViewType, DataColumn } from '@/types/conversation'
import { displayTitle, isTitleTruncated } from '@/utils/chartTitle'
import { resolveDefaultView } from '@/utils/defaultView'
import ResultTable from '@/components/artifact/ResultTable.vue'
import ChartView from '@/components/artifact/ChartView.vue'
import TablePager from '@/components/artifact/TablePager.vue'
import { FULL_DATA_KEY } from '@/composables/useFullData'

const props = defineProps<{ data: DataResult }>()

// 图表实例引用（用于导出 PNG）
const chartViewRef = ref<InstanceType<typeof ChartView> | null>(null)

type Row = Record<string, string | number>

/* ---------- 视图类型 ---------- */
const view = ref<DataViewType>(resolveDefaultView(props.data))
const menuOpen = ref(false)

const VIEW_OPTIONS: { type: DataViewType; label: string }[] = [
  { type: 'table', label: '表格' },
  { type: 'bar', label: '柱状图' },
  { type: 'hbar', label: '条形图' },
  { type: 'line', label: '折线图' },
  { type: 'area', label: '面积图' },
  { type: 'pie', label: '饼图' },
  { type: 'funnel', label: '漏斗图' },
  { type: 'combo', label: '组合图' },
]

function pickView(t: DataViewType) {
  view.value = t
  menuOpen.value = false
}

/* ============================================================
 * 数据管道（7.2.4.3）：处理后行 = 排序( 筛选( 搜索(rows) ) )
 * 表格与图表共用这份结果；图表随过滤重绘。
 * ============================================================ */

/* ---- 搜索 ---- */
const keyword = ref('')

/* ---- 筛选（漏斗）---- */
type Operator = 'contains' | 'eq' | 'startsWith' | 'gt' | 'lt'
interface FilterCond {
  key: string // 维度/指标列 key
  op: Operator
  value: string
}
const OPERATORS: { value: Operator; label: string }[] = [
  { value: 'contains', label: '包含' },
  { value: 'eq', label: '等于' },
  { value: 'startsWith', label: '开头是' },
  { value: 'gt', label: '大于' },
  { value: 'lt', label: '小于' },
]
const filterOpen = ref(false)
const filters = reactive<FilterCond[]>([])
function addFilter() {
  filters.push({ key: props.data.columns[0]?.key ?? '', op: 'contains', value: '' })
}
function removeFilter(i: number) {
  filters.splice(i, 1)
}
// 有「填了值」的筛选条件才算生效
const filterActive = computed(() => filters.some((f) => f.value.trim() !== ''))

function matchFilter(row: Row, f: FilterCond): boolean {
  if (f.value.trim() === '') return true // 空值条件不过滤
  const raw = row[f.key]
  const cellStr = String(raw ?? '').toLowerCase()
  const val = f.value.trim().toLowerCase()
  switch (f.op) {
    case 'contains':
      return cellStr.includes(val)
    case 'eq':
      return cellStr === val
    case 'startsWith':
      return cellStr.startsWith(val)
    case 'gt':
      return Number(raw) > Number(f.value)
    case 'lt':
      return Number(raw) < Number(f.value)
    default:
      return true
  }
}

/* ---- 排序（多层级）---- */
interface SortRule {
  key: string
  dir: 'asc' | 'desc'
}
const sortOpen = ref(false)
// 草稿态（面板里编辑），应用后写入 appliedSorts
const draftSorts = reactive<SortRule[]>([])
const appliedSorts = ref<SortRule[]>([])
const sortActive = computed(() => appliedSorts.value.length > 0)
function addSort() {
  draftSorts.push({ key: props.data.columns[0]?.key ?? '', dir: 'desc' })
}
function removeSort(i: number) {
  draftSorts.splice(i, 1)
}
function applySort() {
  appliedSorts.value = draftSorts.filter((s) => s.key).map((s) => ({ ...s }))
  sortOpen.value = false
  page.value = 1
}
function resetSort() {
  draftSorts.splice(0, draftSorts.length)
  appliedSorts.value = []
  page.value = 1
}

/* ---- 管道计算 ---- */
const columns = computed(() => props.data.columns)
const colByKey = (key: string): DataColumn | undefined => columns.value.find((c) => c.key === key)

const processedRows = computed<Row[]>(() => {
  let rows = [...props.data.rows]

  // 1) 搜索
  const k = keyword.value.trim().toLowerCase()
  if (k) {
    rows = rows.filter((r) => columns.value.some((c) => String(r[c.key] ?? '').toLowerCase().includes(k)))
  }

  // 2) 筛选（多条 AND）
  const active = filters.filter((f) => f.value.trim() !== '')
  if (active.length) {
    rows = rows.filter((r) => active.every((f) => matchFilter(r, f)))
  }

  // 3) 排序（多层级，按添加顺序）
  if (appliedSorts.value.length) {
    rows.sort((a, b) => {
      for (const s of appliedSorts.value) {
        const col = colByKey(s.key)
        const av = a[s.key]
        const bv = b[s.key]
        let cmp: number
        if (col?.role === 'metric') {
          cmp = Number(av) - Number(bv)
        } else {
          cmp = String(av ?? '').localeCompare(String(bv ?? ''))
        }
        if (cmp !== 0) return s.dir === 'asc' ? cmp : -cmp
      }
      return 0
    })
  }

  return rows
})

const totalRows = computed(() => props.data.rows.length)
const matchedRows = computed(() => processedRows.value.length)

/* ============================================================
 * 表格分页（默认 10 行、>100 行前端不展示、跳页 Go）
 * ============================================================ */
const PAGE_SIZE = 10
const MAX_FRONTEND = 100
const page = ref(1)

// 前端最多展示 100 行
const displayRows = computed(() => processedRows.value.slice(0, MAX_FRONTEND))
const totalPages = computed(() => Math.max(1, Math.ceil(displayRows.value.length / PAGE_SIZE)))
const overLimit = computed(() => matchedRows.value > MAX_FRONTEND)

const pagedRows = computed(() =>
  displayRows.value.slice((page.value - 1) * PAGE_SIZE, page.value * PAGE_SIZE),
)

// 过滤/搜索变化后，当前页可能越界 → 收敛到最后一页
watch([matchedRows, totalPages], () => {
  if (page.value > totalPages.value) page.value = totalPages.value
})

/* ---------- 全量数据（替代原 SQL 按钮）----------
 * 点击打开右侧「全量数据展示」面板：本次回答涉及的全部查询（结果表 + SQL）。
 * 通道由 WorkbenchView provide；再次点击同一数据块则关闭面板。*/
const fullData = inject(FULL_DATA_KEY, null)
const ownerId = Symbol('data-result-block')
const fullDataActive = computed(() => fullData?.target.value?.ownerId === ownerId)
function openFullData() {
  if (!fullData) {
    ElMessage.info('当前页面暂不支持查看全量数据')
    return
  }
  fullData.toggle(props.data, ownerId)
}

/* ---------- 导出（7.2.4.6） ---------- */
// 文件名：问题摘要 + 数据范围 + 导出时间
function exportFileName(ext: string): string {
  const title = props.data.title.replace(/[\\/:*?"<>|]/g, '').slice(0, 40)
  const range = props.data.dataRange.replace(/[\\/:*?"<>|\s]/g, '')
  const now = new Date()
  const ts = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}-${String(now.getHours()).padStart(2, '0')}${String(now.getMinutes()).padStart(2, '0')}`
  return `${title}_${range}_${ts}.${ext}`
}

function triggerDownload(url: string, filename: string) {
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
}

function onExport() {
  if (view.value === 'table') {
    // 表格 → CSV（前 1000 行、当前排序/筛选后的结果）
    const cols = props.data.columns
    const header = cols.map((c) => `"${c.label}"`).join(',')
    const body = processedRows.value
      .slice(0, 1000)
      .map((r) => cols.map((c) => `"${String(r[c.key] ?? '').replace(/"/g, '""')}"`).join(','))
      .join('\n')
    const csv = `\uFEFF${header}\n${body}` // BOM 兼容 Excel 中文
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
    triggerDownload(url, exportFileName('csv'))
    URL.revokeObjectURL(url)
    ElMessage.success('已导出 CSV（前 1000 行；全量数据可点击「全量数据」查看并下载）')
  } else {
    // 图表 → PNG（echarts getDataURL）
    const inst = chartViewRef.value?.getChartInstance?.()
    if (!inst) {
      ElMessage.warning('图表尚未就绪，请稍后再试')
      return
    }
    const url = inst.getDataURL({ type: 'png', pixelRatio: 2, backgroundColor: '#fff' })
    triggerDownload(url, exportFileName('png'))
    ElMessage.success('已导出图表 PNG')
  }
}

/* ---------- 标题 ---------- */
const shownTitle = computed(() => displayTitle(props.data.title))
const titleTruncated = computed(() => isTitleTruncated(props.data.title))

// 图表吃过滤后的数据：构造一个 rows 被替换的 DataResult 传给 ChartView
const processedData = computed<DataResult>(() => ({ ...props.data, rows: processedRows.value }))

// 点击面板外部关闭所有浮层（筛选 / 排序 / 类型菜单）
// 例外：el-select 的下拉选项 teleport 到 body，点选项不应关闭面板
function closeAllPanels(e: MouseEvent) {
  const el = e.target as HTMLElement | null
  if (el && el.closest('.el-select-dropdown, .el-popper')) return
  filterOpen.value = false
  sortOpen.value = false
  menuOpen.value = false
}
if (typeof document !== 'undefined') {
  document.addEventListener('click', closeAllPanels)
}
onBeforeUnmount(() => {
  if (typeof document !== 'undefined') document.removeEventListener('click', closeAllPanels)
})
</script>

<template>
  <section class="dr" :aria-label="data.title">
    <!-- 标题 -->
    <header class="dr__head">
      <el-tooltip :content="data.title" placement="top" :disabled="!titleTruncated" :show-after="200">
        <h4 class="dr__title">{{ shownTitle }}</h4>
      </el-tooltip>
    </header>

    <!-- 元信息条（4.1） -->
    <div class="dr__meta">
      <span class="dr__meta-item">数据范围：{{ data.dataRange }}</span>
      <span class="dr__meta-dot">·</span>
      <span class="dr__meta-item">更新于 {{ data.dataUpdated }}</span>
    </div>

    <!-- 工具栏（4.4）：搜索 / 筛选 / 排序 / 类型切换 / 导出 / 全量数据 -->
    <div class="dr__toolbar">
      <div class="dr__search">
        <el-input v-model="keyword" size="small" :prefix-icon="IconSearch" placeholder="搜索数据" clearable />
        <span class="dr__count">共 {{ totalRows }} 行 · 匹配 {{ matchedRows }} 行</span>
      </div>

      <div class="dr__tools">
        <!-- 筛选（漏斗） -->
        <div class="dr__pop">
          <el-tooltip content="筛选" placement="top">
            <button
              type="button"
              class="dr__tool-btn"
              :class="{ 'dr__tool-btn--active': filterActive || filterOpen }"
              aria-label="筛选"
              @click.stop="filterOpen = !filterOpen"
            >
              <IconFilter :size="16" />
            </button>
          </el-tooltip>
          <div v-if="filterOpen" class="dr__panel dr__panel--filter" @click.stop>
            <p class="dr__panel-title">添加筛选（维度 / 值）</p>
            <div v-if="!filters.length" class="dr__panel-empty">暂无筛选条件</div>
            <div v-for="(f, i) in filters" :key="i" class="dr__filter-row">
              <el-select v-model="f.key" size="small" class="dr__f-col">
                <el-option v-for="c in columns" :key="c.key" :label="c.label" :value="c.key" />
              </el-select>
              <el-select v-model="f.op" size="small" class="dr__f-op">
                <el-option v-for="o in OPERATORS" :key="o.value" :label="o.label" :value="o.value" />
              </el-select>
              <el-input v-model="f.value" size="small" class="dr__f-val" placeholder="值" />
              <button type="button" class="dr__row-del" aria-label="删除该筛选" @click="removeFilter(i)">
                <IconClose :size="14" />
              </button>
            </div>
            <button type="button" class="dr__panel-add" @click="addFilter">
              <IconPlus :size="14" /> 添加筛选
            </button>
          </div>
        </div>

        <!-- 排序 -->
        <div class="dr__pop">
          <el-tooltip content="排序" placement="top">
            <button
              type="button"
              class="dr__tool-btn"
              :class="{ 'dr__tool-btn--active': sortActive || sortOpen }"
              aria-label="排序"
              @click.stop="sortOpen = !sortOpen"
            >
              <IconSort :size="16" />
            </button>
          </el-tooltip>
          <div v-if="sortOpen" class="dr__panel dr__panel--sort" @click.stop>
            <p class="dr__panel-title">排序（按添加顺序多层级）</p>
            <div v-if="!draftSorts.length" class="dr__panel-empty">暂无排序规则</div>
            <div v-for="(s, i) in draftSorts" :key="i" class="dr__sort-row">
              <span class="dr__sort-idx">{{ i + 1 }}</span>
              <el-select v-model="s.key" size="small" class="dr__s-col">
                <el-option v-for="c in columns" :key="c.key" :label="c.label" :value="c.key" />
              </el-select>
              <el-select v-model="s.dir" size="small" class="dr__s-dir">
                <el-option label="升序" value="asc" />
                <el-option label="降序" value="desc" />
              </el-select>
              <button type="button" class="dr__row-del" aria-label="删除该排序" @click="removeSort(i)">
                <IconClose :size="14" />
              </button>
            </div>
            <button type="button" class="dr__panel-add" @click="addSort">
              <IconPlus :size="14" /> 添加排序
            </button>
            <div class="dr__panel-foot">
              <el-button size="small" @click="resetSort">重置</el-button>
              <el-button size="small" type="primary" @click="applySort">应用</el-button>
            </div>
          </div>
        </div>

        <!-- 类型切换 -->
        <div class="dr__pop">
          <el-tooltip content="切换表格 / 图表" placement="top">
            <button
              type="button"
              class="dr__tool-btn"
              :class="{ 'dr__tool-btn--active': menuOpen }"
              aria-label="切换视图类型"
              @click.stop="menuOpen = !menuOpen"
            >
              <IconList :size="16" />
            </button>
          </el-tooltip>
          <ul v-if="menuOpen" class="dr__menu" @click.stop>
            <li
              v-for="opt in VIEW_OPTIONS"
              :key="opt.type"
              class="dr__menu-item"
              :class="{ 'dr__menu-item--active': view === opt.type }"
              @click="pickView(opt.type)"
            >
              <span class="dr__menu-icon" aria-hidden="true">
                <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round">
                  <template v-if="opt.type === 'table'"><rect x="2" y="3" width="12" height="10" rx="1" /><path d="M2 6.5h12M6 3v10" /></template>
                  <template v-else-if="opt.type === 'bar'"><path d="M3 13V8M8 13V4M13 13V9" /></template>
                  <template v-else-if="opt.type === 'hbar'"><path d="M3 4h7M3 8h10M3 12h5" /></template>
                  <template v-else-if="opt.type === 'line'"><path d="M2 11l4-4 3 2 5-6" /></template>
                  <template v-else-if="opt.type === 'area'"><path d="M2 11l4-4 3 2 5-6V13H2z" fill="currentColor" fill-opacity="0.25" /></template>
                  <template v-else-if="opt.type === 'pie'"><circle cx="8" cy="8" r="5.5" /><path d="M8 8V2.5M8 8l4.5 3" /></template>
                  <template v-else-if="opt.type === 'funnel'"><path d="M2 3h12l-3.5 5v4L5.5 13V8z" /></template>
                  <template v-else><path d="M3 13V8M13 13V6M2 11l5-4 4 2 4-5" /></template>
                </svg>
              </span>
              <span class="dr__menu-label">{{ opt.label }}</span>
            </li>
          </ul>
        </div>

        <el-tooltip content="导出" placement="top">
          <button type="button" class="dr__tool-btn" aria-label="导出" @click="onExport">
            <IconDownload :size="16" />
          </button>
        </el-tooltip>

        <!-- 全量数据：文字按钮（品牌色、常规字重，hover 灰底；面板打开时浅品牌底高亮）-->
        <button
          type="button"
          class="dr__text-btn"
          :class="{ 'dr__text-btn--active': fullDataActive }"
          :aria-pressed="fullDataActive"
          @click="openFullData"
        >
          全量数据
        </button>
      </div>
    </div>

    <!-- 视图区 -->
    <div class="dr__view">
      <template v-if="view === 'table'">
        <ResultTable :data="data" :rows="pagedRows" />
        <div class="dr__table-foot">
          <span class="dr__table-total">
            共 {{ matchedRows }} 行 · 第 {{ page }}/{{ totalPages }} 页<template v-if="overLimit">（前端展示前 {{ MAX_FRONTEND }} 行，更多请在「全量数据」中查看）</template>
          </span>
          <!-- 翻页器 + 跳页 Go（全站统一组件）-->
          <TablePager v-model="page" :total-pages="totalPages" />
        </div>
      </template>
      <ChartView v-else ref="chartViewRef" :data="processedData" :view="view" />
    </div>

    <!-- 结论摘要 -->
    <p v-if="data.summary" class="dr__summary">{{ data.summary }}</p>
  </section>
</template>

<style scoped lang="scss">
.dr {
  padding: 16px;
  background: var(--ads-bg-white);
  border: 1px solid var(--ads-border-2);
  border-radius: var(--ads-radius-card);
  box-shadow: var(--ads-shadow-1);
}

.dr__title {
  margin: 0;
  font-size: 14px;
  font-weight: 600;
  color: var(--ads-text-1);
}

.dr__meta {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-top: 4px;
  font-size: 12px;
  color: var(--ads-text-3);
}
.dr__meta-dot {
  color: var(--ads-border-3);
}

.dr__toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin: 12px 0;
}

.dr__search {
  display: flex;
  align-items: center;
  gap: 10px;
  flex: 1;
  min-width: 0;

  :deep(.el-input) {
    max-width: 240px;
  }
}

.dr__count {
  font-size: 12px;
  color: var(--ads-text-3);
  white-space: nowrap;
}

.dr__tools {
  display: flex;
  align-items: center;
  gap: 4px;
  flex-shrink: 0;
}

.dr__pop {
  position: relative;
}

.dr__tool-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  color: var(--ads-text-2);
  background: none;
  border: none;
  border-radius: 50%; // icon 按钮 hover 底色圆形（全站统一）
  cursor: pointer;
  transition: background 0.15s, color 0.15s;

  &:hover {
    background: var(--ads-fill-2);
    color: var(--ads-text-1);
  }

  // 生效/展开：青色高亮
  &--active {
    background: var(--ads-primary-bg);
    color: var(--ads-primary);
  }
}

/* 全量数据：品牌色文字按钮（与 .ads-text-btn 同规格），面板打开时浅品牌底 */
.dr__text-btn {
  display: inline-flex;
  align-items: center;
  height: 28px;
  margin-left: 4px;
  padding: 0 8px;
  font-size: 13px;
  font-weight: 400;
  color: var(--ads-primary);
  white-space: nowrap;
  background: none;
  border: none;
  border-radius: var(--ads-radius-base);
  cursor: pointer;
  transition: background 0.15s;

  &:hover {
    background: var(--ads-fill-2);
  }

  &--active,
  &--active:hover {
    background: var(--ads-primary-bg);
  }
}

/* 筛选 / 排序 浮层面板 */
.dr__panel {
  position: absolute;
  top: 36px;
  right: 0;
  z-index: 20;
  width: 320px;
  padding: 12px;
  background: var(--ads-bg-white);
  border: 1px solid var(--ads-border-2);
  border-radius: var(--ads-radius-card);
  box-shadow: var(--ads-shadow-3);
}

.dr__panel-title {
  margin: 0 0 10px;
  font-size: 13px;
  font-weight: 600;
  color: var(--ads-text-1);
}

.dr__panel-empty {
  font-size: 12px;
  color: var(--ads-text-3);
  padding: 4px 0 8px;
}

.dr__filter-row,
.dr__sort-row {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 8px;
}

.dr__f-col {
  flex: 1.2;
}
.dr__f-op {
  width: 80px;
  flex-shrink: 0;
}
.dr__f-val {
  flex: 1;
}
.dr__s-col {
  flex: 1;
}
.dr__s-dir {
  width: 80px;
  flex-shrink: 0;
}

.dr__sort-idx {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 18px;
  height: 18px;
  flex-shrink: 0;
  font-size: 11px;
  color: var(--ads-text-3);
  background: var(--ads-fill-2);
  border-radius: 50%;
}

.dr__row-del {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  flex-shrink: 0;
  color: var(--ads-text-3);
  background: none;
  border: none;
  border-radius: 50%;
  cursor: pointer;
  transition: background 0.15s, color 0.15s;

  &:hover {
    color: var(--ads-text-1);
    background: var(--ads-fill-2);
  }
}

.dr__panel-add {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 4px 0;
  font-size: 13px;
  color: var(--ads-primary);
  background: none;
  border: none;
  cursor: pointer;

  &:hover {
    color: var(--ads-primary-hover);
  }
}

.dr__panel-foot {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  margin-top: 10px;
  padding-top: 10px;
  border-top: 1px solid var(--ads-border-1);

  :deep(.el-button + .el-button) {
    margin-left: 0;
  }
}

/* 类型切换菜单 */
.dr__menu {
  position: absolute;
  top: 36px;
  right: 0;
  z-index: 20;
  width: 140px;
  max-height: 200px;
  overflow-y: auto;
  margin: 0;
  padding: 6px;
  list-style: none;
  background: var(--ads-bg-white);
  border: 1px solid var(--ads-border-2);
  border-radius: var(--ads-radius-card);
  box-shadow: var(--ads-shadow-3);

  &::-webkit-scrollbar {
    width: 6px;
  }
  &::-webkit-scrollbar-thumb {
    background: var(--ads-fill-4, #c9cdd4);
    border-radius: 99px;
  }
}

.dr__menu-item {
  display: flex;
  align-items: center;
  gap: 8px;
  height: 36px;
  padding: 0 10px;
  border-radius: var(--ads-radius-base);
  font-size: 14px;
  color: var(--ads-text-1);
  cursor: pointer;

  &:hover {
    background: var(--ads-fill-2);
  }
  &--active {
    color: var(--ads-primary);
    background: var(--ads-primary-bg);
  }
}

.dr__menu-icon {
  display: inline-flex;
  flex-shrink: 0;
  color: inherit;
}

.dr__menu-label {
  flex: 1;
  white-space: nowrap;
}

/* 视图区 */
.dr__view {
  width: 100%;
  margin-top: 4px;
}

.dr__table-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-top: 12px;
  flex-wrap: wrap;
}

.dr__table-total {
  font-size: 12px;
  color: var(--ads-text-3);
}

.dr__summary {
  margin: 12px 0 0;
  font-size: 13px;
  line-height: 22px;
  color: var(--ads-text-2);
}
</style>


