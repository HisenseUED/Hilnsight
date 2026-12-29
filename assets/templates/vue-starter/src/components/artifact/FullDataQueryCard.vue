<script setup lang="ts">
// 全量数据面板里的一条查询卡片：序号 + 查询说明 → 元信息（数据源 / 方言 / 技能）
// → 查询结果（已返回 N 行 + 下载）→ 结果表（50 行/页、表头吸顶）→ 翻页 → SQL 语句（默认收起，可展开 / 复制）。
import { computed, ref, watch } from 'vue'
import { ElButton, ElMessage } from 'element-plus'
import { IconDownload, IconCaretRight, IconCaretDown, IconCopy } from '@arco-design/web-vue/es/icon'
import type { DataResult, FullDataQuery } from '@/types/conversation'
import ResultTable from '@/components/artifact/ResultTable.vue'
import TablePager from '@/components/artifact/TablePager.vue'
import SqlPanel from '@/components/artifact/SqlPanel.vue'
import { copyText } from '@/utils/clipboard'

const props = defineProps<{
  query: FullDataQuery
  /** 序号（从 1 开始）*/
  index: number
}>()

/** 每页行数 */
const PAGE_SIZE = 50

const page = ref(1)
const total = computed(() => props.query.rows.length)
const totalPages = computed(() => Math.max(1, Math.ceil(total.value / PAGE_SIZE)))
const pagedRows = computed(() =>
  props.query.rows.slice((page.value - 1) * PAGE_SIZE, page.value * PAGE_SIZE),
)

// 切换到另一份数据时回到第 1 页、收起 SQL
watch(
  () => props.query,
  () => {
    page.value = 1
    sqlOpen.value = false
  },
)

// ResultTable 复用对话内表格的列格式化（货币 / 缩写 / 百分比 + 表头定义问号）
const tableData = computed<DataResult>(() => ({
  title: props.query.title,
  dataRange: '',
  dataUpdated: '',
  columns: props.query.columns,
  rows: props.query.rows,
  currencySymbol: props.query.currencySymbol,
}))

/* ---------- 下载：全量行 → CSV ---------- */
function onDownload() {
  const cols = props.query.columns
  const header = cols.map((c) => `"${c.label}"`).join(',')
  const body = props.query.rows
    .map((r) => cols.map((c) => `"${String(r[c.key] ?? '').replace(/"/g, '""')}"`).join(','))
    .join('\n')
  const csv = `\uFEFF${header}\n${body}` // BOM 兼容 Excel 中文
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
  const now = new Date()
  const ts = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}-${String(now.getHours()).padStart(2, '0')}${String(now.getMinutes()).padStart(2, '0')}`
  const name = props.query.title.replace(/[\\/:*?"<>|]/g, '').slice(0, 40)
  const a = document.createElement('a')
  a.href = url
  a.download = `全量数据_查询${props.index}_${name}_${ts}.csv`
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
  ElMessage.success(`已下载 ${total.value} 行数据`)
}

/* ---------- SQL 语句：默认收起，可展开 / 复制 ---------- */
const sqlOpen = ref(false)

async function onCopySql() {
  await copyText(props.query.sql)
  ElMessage.success('SQL 已复制')
}
</script>

<template>
  <article class="fdq" :aria-label="`查询 ${index}`">
    <!-- 序号 + 查询说明 -->
    <header class="fdq__head">
      <span class="fdq__num">{{ index }}</span>
      <b class="fdq__name">查询 {{ index }}</b>
      <span class="fdq__title" :title="query.title">{{ query.title }}</span>
    </header>

    <!-- 元信息 -->
    <dl class="fdq__meta">
      <div class="fdq__meta-row"><dt>数据源</dt><dd>{{ query.source }}</dd></div>
      <div class="fdq__meta-row"><dt>方言</dt><dd>{{ query.dialect }}</dd></div>
      <div class="fdq__meta-row"><dt>技能</dt><dd>{{ query.skill }}</dd></div>
    </dl>

    <!-- 查询结果：标题 + 行数 + 下载 -->
    <div class="fdq__res-head">
      <b>查询结果</b>
      <div class="fdq__res-right">
        <span class="fdq__rows">已返回 {{ total }} 行</span>
        <el-button size="small" :icon="IconDownload" @click="onDownload">下载</el-button>
      </div>
    </div>

    <ResultTable :data="tableData" :rows="pagedRows" :max-height="320" compact />

    <div v-if="totalPages > 1" class="fdq__pager">
      <TablePager v-model="page" :total-pages="totalPages" />
    </div>

    <!-- SQL 语句：默认收起 -->
    <div class="fdq__sql-row">
      <button
        type="button"
        class="fdq__sql-toggle"
        :aria-expanded="sqlOpen"
        @click="sqlOpen = !sqlOpen"
      >
        <IconCaretDown v-if="sqlOpen" :size="14" />
        <IconCaretRight v-else :size="14" />
        SQL 语句
      </button>
      <el-button v-if="sqlOpen" size="small" :icon="IconCopy" @click="onCopySql">复制</el-button>
    </div>
    <SqlPanel v-if="sqlOpen" class="fdq__sql" :sql="query.sql" :max-height="260" />
  </article>
</template>

<style scoped lang="scss">
.fdq {
  padding: 16px;
  background: var(--ads-bg-white);
  border: 1px solid var(--ads-border-2);
  border-radius: var(--ads-radius-card);
}

.fdq__head {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  margin-bottom: 10px;
}

/* 序号徽标：品牌浅底 + 品牌色数字 */
.fdq__num {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: none;
  width: 20px;
  height: 20px;
  font-size: 12px;
  font-weight: 600;
  color: var(--ads-primary);
  background: var(--ads-primary-bg);
  border-radius: 6px;
}

.fdq__name {
  flex: none;
  font-size: 14px;
  font-weight: 600;
  color: var(--ads-text-1);
}

.fdq__title {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  font-size: 12px;
  color: var(--ads-text-3);
  white-space: nowrap;
  text-overflow: ellipsis;
}

/* 元信息：标签 text-3 固定宽 + 值 text-1 */
.fdq__meta {
  display: flex;
  flex-direction: column;
  gap: 4px;
  margin: 0;
}

.fdq__meta-row {
  display: flex;
  gap: 12px;
  font-size: 12px;
  line-height: 20px;

  dt {
    flex: 0 0 48px;
    color: var(--ads-text-3);
  }

  dd {
    margin: 0;
    color: var(--ads-text-1);
  }
}

.fdq__res-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin: 14px 0 8px;

  b {
    font-size: 13px;
    font-weight: 600;
    color: var(--ads-text-1);
  }
}

.fdq__res-right {
  display: flex;
  align-items: center;
  gap: 10px;
}

.fdq__rows {
  font-size: 12px;
  color: var(--ads-text-3);
}

.fdq__pager {
  margin-top: 10px;
}

.fdq__sql-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  min-height: 28px;
  margin-top: 12px;
}

/* SQL 语句折叠：品牌色文字按钮（hover 灰底，文字色不变）*/
.fdq__sql-toggle {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 28px;
  padding: 0 8px;
  margin-left: -8px; // 文字与卡片内容左对齐
  font-size: 13px;
  font-weight: 400;
  color: var(--ads-primary);
  background: none;
  border: none;
  border-radius: var(--ads-radius-base);
  cursor: pointer;

  &:hover {
    background: var(--ads-fill-2);
  }
}

.fdq__sql {
  margin-top: 8px;
}
</style>
