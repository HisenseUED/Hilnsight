<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{ status: string }>()

const kind = computed(() => {
  const s = props.status
  if (s === '禁用' || s === '已停用') return 'disabled'
  if (s === '已删除' || s === '异常') return 'deleted'
  if (s === '草稿') return 'draft'
  return 'normal'
})
</script>

<template>
  <span class="status-dot" :class="kind">
    <i class="dot" />
    {{ status }}
  </span>
</template>

<style scoped>
.status-dot {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 11px;
  color: var(--ads-success);
}
.status-dot .dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: currentColor;
}
.status-dot.disabled,
.status-dot.draft {
  color: var(--ads-text-3);
}
.status-dot.deleted {
  color: var(--ads-danger);
}
</style>
