<script setup lang="ts">
import type { KeywordRow } from '@/types/conversation'

defineProps<{ rows: KeywordRow[] }>()

const platformLabel: Record<string, string> = {
  google: 'Google Ads',
  meta: 'Meta Ads',
  tiktok: 'TikTok Ads',
}
const adviceType: Record<string, 'danger' | 'warning' | 'info'> = {
  建议否词: 'danger',
  收紧匹配: 'warning',
  降低出价: 'info',
}
</script>

<template>
  <el-table :data="rows" class="keyword-table">
    <el-table-column prop="keyword" label="关键词" min-width="150" />
    <el-table-column label="平台" width="120">
      <template #default="{ row }">{{ platformLabel[row.platform] }}</template>
    </el-table-column>
    <el-table-column label="花费" width="100">
      <template #default="{ row }">${{ row.spend.toLocaleString() }}</template>
    </el-table-column>
    <el-table-column prop="clicks" label="点击" width="80" />
    <el-table-column prop="conversions" label="转化" width="80" />
    <el-table-column prop="matchType" label="匹配方式" width="100" />
    <el-table-column label="建议" width="110">
      <template #default="{ row }">
        <el-tag :type="adviceType[row.advice]" size="small" effect="light">
          {{ row.advice }}
        </el-tag>
      </template>
    </el-table-column>
  </el-table>
</template>

<style scoped lang="scss">
.keyword-table {
  width: 100%;
}
</style>
