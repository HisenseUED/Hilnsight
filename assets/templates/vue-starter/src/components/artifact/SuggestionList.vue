<script setup lang="ts">
import type { Suggestion } from '@/types/conversation'

defineProps<{ items: Suggestion[] }>()

const impactLabel: Record<string, string> = { high: '高影响', medium: '中影响', low: '低影响' }
const impactType: Record<string, 'danger' | 'warning' | 'info'> = {
  high: 'danger',
  medium: 'warning',
  low: 'info',
}
</script>

<template>
  <ul class="suggestion-list">
    <li v-for="item in items" :key="item.id" class="suggestion-list__item">
      <div class="suggestion-list__head">
        <span class="suggestion-list__title">{{ item.title }}</span>
        <el-tag :type="impactType[item.impact]" size="small" effect="light">
          {{ impactLabel[item.impact] }}
        </el-tag>
      </div>
      <p class="suggestion-list__detail">{{ item.detail }}</p>
    </li>
  </ul>
</template>

<style scoped lang="scss">
.suggestion-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.suggestion-list__item {
  padding: 12px 14px;
  background: var(--ads-bg-white);
  border: 1px solid var(--ads-border-2);
  border-radius: var(--ads-radius-card);
}

.suggestion-list__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.suggestion-list__title {
  font-size: 14px;
  font-weight: 600;
  color: var(--ads-text-1);
}

.suggestion-list__detail {
  margin: 6px 0 0;
  font-size: 13px;
  line-height: 22px;
  color: var(--ads-text-2);
}
</style>
