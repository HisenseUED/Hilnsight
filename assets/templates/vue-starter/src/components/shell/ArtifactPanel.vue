<script setup lang="ts">
import type { Artifact } from '@/types/conversation'
import ChartBlock from '@/components/artifact/ChartBlock.vue'
import CampaignTable from '@/components/artifact/CampaignTable.vue'
import KeywordTable from '@/components/artifact/KeywordTable.vue'
import SuggestionList from '@/components/artifact/SuggestionList.vue'
import { useI18n } from '@/i18n'

defineProps<{ artifacts: Artifact[]; activeId: string | null }>()
const emit = defineEmits<{ (e: 'select', id: string): void; (e: 'close'): void }>()
const { t } = useI18n()
</script>

<template>
  <aside class="panel" :aria-label="t('panel.title')">
    <header class="panel__head">
      <div class="panel__tabs" role="tablist">
        <button
          v-for="a in artifacts"
          :key="a.id"
          role="tab"
          type="button"
          class="panel__tab"
          :class="{ 'panel__tab--active': activeId === a.id }"
          :aria-selected="activeId === a.id"
          @click="emit('select', a.id)"
        >
          {{ a.title }}
        </button>
      </div>
      <button type="button" class="panel__close" :aria-label="t('panel.close')" @click="emit('close')">
        ✕
      </button>
    </header>

    <div class="panel__body">
      <template v-for="a in artifacts" :key="a.id">
        <div v-show="activeId === a.id" class="panel__view">
          <CampaignTable v-if="a.type === 'table'" :rows="a.rows" />
          <KeywordTable v-else-if="a.type === 'keyword-table'" :rows="a.rows" />
          <SuggestionList v-else-if="a.type === 'suggestions'" :items="a.items" />
          <ChartBlock v-else-if="a.type === 'chart'" :spec="a.spec" />
        </div>
      </template>
    </div>
  </aside>
</template>

<style scoped lang="scss">
.panel {
  display: flex;
  flex-direction: column;
  width: 100%; // 改为自适应父容器（父容器是 50%）
  height: 100%;
  background: var(--ads-bg-white);
  border-left: 1px solid var(--ads-border-2);
}

.panel__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 8px 12px;
  border-bottom: 1px solid var(--ads-border-2);
}

.panel__tabs {
  display: flex;
  gap: 4px;
  overflow-x: auto;
}

.panel__tab {
  padding: 6px 12px;
  font-size: 13px;
  white-space: nowrap;
  color: var(--ads-text-2);
  background: none;
  border: none;
  border-radius: var(--ads-radius-base);
  cursor: pointer;

  &--active {
    color: var(--ads-primary-active);
    background: var(--ads-primary-bg);
  }
}

.panel__close {
  flex-shrink: 0;
  width: 28px;
  height: 28px;
  color: var(--ads-text-3);
  background: none;
  border: none;
  border-radius: var(--ads-radius-base);
  cursor: pointer;

  &:hover {
    background: var(--ads-fill-2);
  }
}

.panel__body {
  flex: 1;
  padding: 16px;
  overflow-y: auto;
}
</style>
