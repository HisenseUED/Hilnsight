<script setup lang="ts">
import type { CampaignRow } from '@/types/conversation'

defineProps<{ rows: CampaignRow[] }>()

const platformLabel: Record<string, string> = {
  google: 'Google Ads',
  meta: 'Meta Ads',
  tiktok: 'TikTok Ads',
}
const healthType: Record<string, 'success' | 'warning' | 'danger'> = {
  good: 'success',
  warn: 'warning',
  bad: 'danger',
}
const healthLabel: Record<string, string> = {
  good: '健康',
  warn: '需关注',
  bad: 'CPA 偏高',
}
</script>

<template>
  <el-table :data="rows" class="campaign-table">
    <el-table-column prop="name" label="广告系列" min-width="140" />
    <el-table-column label="平台" width="120">
      <template #default="{ row }">{{ platformLabel[row.platform] }}</template>
    </el-table-column>
    <el-table-column label="花费" width="100">
      <template #default="{ row }">${{ row.spend.toLocaleString() }}</template>
    </el-table-column>
    <el-table-column label="CTR" width="90">
      <template #default="{ row }">{{ row.ctr.toFixed(1) }}%</template>
    </el-table-column>
    <el-table-column prop="conversions" label="转化" width="80" />
    <el-table-column label="CPA" width="90">
      <template #default="{ row }">${{ row.cpa.toFixed(1) }}</template>
    </el-table-column>
    <el-table-column label="ROAS" width="90">
      <template #default="{ row }">{{ row.roas.toFixed(1) }}×</template>
    </el-table-column>
    <el-table-column label="健康度" width="110">
      <template #default="{ row }">
        <el-tag :type="healthType[row.health]" size="small" effect="light">
          {{ healthLabel[row.health] }}
        </el-tag>
      </template>
    </el-table-column>
  </el-table>
</template>

<style scoped lang="scss">
.campaign-table {
  width: 100%;
}
</style>
