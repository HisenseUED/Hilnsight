<script setup lang="ts">
import { computed } from 'vue'

const props = withDefaults(
  defineProps<{
    sql: string
    /** 代码区最大高度（超出双向滚动），默认 440 */
    maxHeight?: number
  }>(),
  { maxHeight: 440 },
)

// 行拆分（用于行号）
const lines = computed(() => props.sql.replace(/\n+$/, '').split('\n'))

/* ---------- 极简 SQL 语法高亮（只读展示）----------
   关键字 / 函数 / 字符串 / 数字 用不同颜色。先转义 HTML，再按优先级包 span。*/
const KEYWORDS = [
  'SELECT', 'FROM', 'WHERE', 'GROUP BY', 'ORDER BY', 'HAVING', 'LIMIT', 'AS', 'AND', 'OR',
  'ON', 'JOIN', 'LEFT', 'RIGHT', 'INNER', 'OUTER', 'UNION ALL', 'UNION', 'BETWEEN', 'IN',
  'DESC', 'ASC', 'INTERVAL', 'DAY', 'NULL', 'NOT', 'WITH', 'OVER',
]
const FUNCTIONS = ['SUM', 'COUNT', 'AVG', 'MIN', 'MAX', 'ROUND', 'NULLIF', 'DATE_SUB', 'CURRENT_DATE', 'COALESCE', 'CAST']

function escapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

function highlight(line: string): string {
  // 整行注释（-- ...）
  const commentIdx = line.indexOf('--')
  if (commentIdx === 0 || /^\s*--/.test(line)) {
    return `<span class="sql-cmt">${escapeHtml(line)}</span>`
  }
  let html = escapeHtml(line)
  // 字符串（单引号）
  html = html.replace(/'[^']*'/g, (m) => `<span class="sql-str">${m}</span>`)
  // 关键字（整词，忽略大小写；长词优先）
  for (const kw of [...KEYWORDS].sort((a, b) => b.length - a.length)) {
    const re = new RegExp(`\\b${kw.replace(/ /g, '\\s+')}\\b`, 'gi')
    html = html.replace(re, (m) => `<span class="sql-kw">${m}</span>`)
  }
  // 函数名（后面紧跟左括号）
  for (const fn of FUNCTIONS) {
    const re = new RegExp(`\\b${fn}\\b(?=\\s*\\()`, 'gi')
    html = html.replace(re, (m) => `<span class="sql-fn">${m}</span>`)
  }
  // 数字
  html = html.replace(/\b\d+(\.\d+)?\b/g, (m) => `<span class="sql-num">${m}</span>`)
  return html
}
</script>

<template>
  <!-- 只读代码区：行号 + 高亮，双向滚动 -->
  <div class="sqlp" aria-label="SQL 代码" :style="{ maxHeight: `${props.maxHeight}px` }">
    <ol class="sqlp__lines">
      <li v-for="(ln, i) in lines" :key="i" class="sqlp__line">
        <span class="sqlp__ln">{{ i + 1 }}</span>
        <code class="sqlp__src" v-html="highlight(ln)" />
      </li>
    </ol>
  </div>
</template>

<style scoped lang="scss">
/* 代码区：双向滚动、固定最大高度（弹窗内） */
.sqlp {
  overflow: auto; // 上下 + 左右滚动（最大高度由 maxHeight 属性控制）
  background: var(--ads-fill-1);
  border: 1px solid var(--ads-border-2);
  border-radius: var(--ads-radius-base);
}

.sqlp__lines {
  margin: 0;
  padding: 8px 0;
  list-style: none;
  min-width: max-content; // 不换行 → 触发横向滚动
  font-family: 'SFMono-Regular', Consolas, 'Liberation Mono', Menlo, monospace;
  font-size: 13px;
  line-height: 22px;
}

.sqlp__line {
  display: flex;
  white-space: pre;

  &:hover {
    background: var(--ads-fill-2);
  }
}

.sqlp__ln {
  flex-shrink: 0;
  width: 48px;
  padding-right: 16px;
  text-align: right;
  color: var(--ads-text-4);
  user-select: none;
}

.sqlp__src {
  padding-right: 20px;
  color: var(--ads-text-1);
}

/* 高亮配色 */
:deep(.sql-kw) {
  color: var(--ads-syntax-keyword); // 关键字 蓝
  font-weight: 600;
}
:deep(.sql-fn) {
  color: var(--ads-syntax-func); // 函数 紫
}
:deep(.sql-str) {
  color: var(--ads-syntax-string); // 字符串 绿
}
:deep(.sql-num) {
  color: var(--ads-syntax-number); // 数字 橙
}
:deep(.sql-cmt) {
  color: var(--ads-text-3); // 注释 灰
  font-style: italic;
}
</style>
