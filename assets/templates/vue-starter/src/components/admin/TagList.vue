<script setup lang="ts">
import { computed } from 'vue'

const props = withDefaults(defineProps<{ items?: string[]; limit?: number }>(), {
  items: () => [],
  limit: 2,
})

const shown = computed(() => props.items.slice(0, props.limit))
const extra = computed(() => Math.max(0, props.items.length - props.limit))
</script>

<template>
  <span v-if="!items.length" class="muted">—</span>
  <template v-else>
    <span v-for="it in shown" :key="it" class="admin-tag">{{ it }}</span>
    <span v-if="extra > 0" class="admin-tag">+{{ extra }}</span>
  </template>
</template>

<style scoped>
.muted {
  color: var(--ads-text-3);
}
.admin-tag {
  display: inline-flex;
  align-items: center;
  height: 22px;
  padding: 0 8px;
  border-radius: 999px;
  background: var(--ads-fill-2);
  color: var(--ads-text-2);
  font-size: 11px;
  margin: 2px 3px 2px 0;
}
</style>
