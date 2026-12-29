<script setup lang="ts">
// 「全量数据展示」右侧面板（对标原型 sql-dock）：点击数据结果块的「全量数据」打开，对话区左移让位。
// 结构：头部（图标 + 标题 + 本次回答共 N 条查询 + 关闭）→ 子标题行（查看查询结果与 SQL + 复制全部）
//      → 查询卡片 × N（每条查询一张结果表 + SQL）。
import { computed } from 'vue'
import { ElButton, ElMessage, ElTooltip } from 'element-plus'
import { IconStorage, IconClose, IconCopy } from '@arco-design/web-vue/es/icon'
import type { DataResult } from '@/types/conversation'
import { buildFullData } from '@/utils/fullData'
import { copyText } from '@/utils/clipboard'
import FullDataQueryCard from '@/components/artifact/FullDataQueryCard.vue'

const props = defineProps<{ data: DataResult }>()
const emit = defineEmits<{ (e: 'close'): void }>()

const queries = computed(() => buildFullData(props.data))

// 复制全部：每条查询前加注释标明序号与说明，查询之间空一行
async function onCopyAll() {
  const text = queries.value.map((q, i) => `-- 查询 ${i + 1}：${q.title}\n${q.sql}`).join('\n\n')
  await copyText(text)
  ElMessage.success(`已复制全部 ${queries.value.length} 条 SQL`)
}
</script>

<template>
  <aside class="fdp" aria-label="全量数据展示">
    <header class="fdp__head">
      <span class="fdp__icon" aria-hidden="true">
        <IconStorage :size="18" />
      </span>
      <div class="fdp__head-text">
        <b class="fdp__title">全量数据展示</b>
        <span class="fdp__sub">本次回答共 {{ queries.length }} 条查询</span>
      </div>
      <el-tooltip content="关闭" placement="bottom">
        <button type="button" class="fdp__close" aria-label="关闭" @click="emit('close')">
          <IconClose :size="16" />
        </button>
      </el-tooltip>
    </header>

    <div class="fdp__body">
      <div class="fdp__subrow">
        <span class="fdp__source" :title="data.title">{{ data.title }} · 查询结果与 SQL</span>
        <el-button size="small" :icon="IconCopy" @click="onCopyAll">复制全部</el-button>
      </div>

      <FullDataQueryCard
        v-for="(q, i) in queries"
        :key="`${data.title}-${i}`"
        :query="q"
        :index="i + 1"
      />
    </div>
  </aside>
</template>

<style scoped lang="scss">
.fdp {
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
  background: var(--ads-fill-1); // 与左侧导航同灰（标题栏 + body 共用）
  border-left: 1px solid var(--ads-border-2);
}

.fdp__head {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-shrink: 0;
  height: 56px;
  padding: 0 12px 0 16px;
  border-bottom: 1px solid var(--ads-border-2);
}

/* 图标芯片：品牌浅底 + 品牌色数据库图标 */
.fdp__icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: none;
  width: 32px;
  height: 32px;
  color: var(--ads-primary);
  background: var(--ads-primary-bg);
  border-radius: var(--ads-radius-base);
}

.fdp__head-text {
  display: flex;
  flex: 1;
  min-width: 0;
  flex-direction: column;
  gap: 2px;
}

.fdp__title {
  font-size: 14px;
  font-weight: 600;
  line-height: 20px;
  color: var(--ads-text-1);
}

.fdp__sub {
  font-size: 12px;
  line-height: 18px;
  color: var(--ads-text-3);
}

/* 关闭：28×28 圆形 icon 按钮（全站统一）*/
.fdp__close {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: none;
  width: 28px;
  height: 28px;
  color: var(--ads-text-2);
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

.fdp__body {
  display: flex;
  flex: 1;
  min-height: 0;
  flex-direction: column;
  gap: 12px;
  padding: 16px;
  overflow-y: auto;
}

.fdp__subrow {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.fdp__source {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  font-size: 13px;
  color: var(--ads-text-2);
  white-space: nowrap;
  text-overflow: ellipsis;
}
</style>
