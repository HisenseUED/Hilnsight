<script setup lang="ts">
// 高风险写操作强确认卡：五字段（对象/动作/影响范围/后果/操作人）+ 确认/取消/稍后。
// 内置组件：剧本在 AssistantMessage.confirm 上声明，决定写回 decision，结果文案取 approvalOutcomes。
import { computed } from 'vue'
import { ElButton } from 'element-plus'
import { IconExclamationCircle } from '@arco-design/web-vue/es/icon'
import type { ConfirmCardData, Decision } from '@/types/conversation'
import { useI18n } from '@/i18n'

const props = defineProps<{ data: ConfirmCardData; decision?: Decision }>()
const emit = defineEmits<{ (e: 'decide', decision: Decision): void }>()
const { t } = useI18n()

// 高风险必须五字段齐全，缺字段时禁用确认路径
const REQUIRED = ['object', 'action', 'impact-scope', 'consequence', 'operator'] as const
const complete = computed(
  () => props.data.riskLevel !== 'high' || REQUIRED.every((k) => props.data.fields.some((f) => f.key === k && f.value)),
)
</script>

<template>
  <div class="confirm-card" :class="{ 'confirm-card--decided': decision }">
    <header class="confirm-card__head">
      <h4 class="confirm-card__title">{{ data.question }}</h4>
      <span v-if="!decision" class="confirm-card__badge confirm-card__badge--await">
        <IconExclamationCircle :size="12" />
        {{ t('confirm.awaiting') }}
      </span>
      <span v-else class="confirm-card__badge confirm-card__badge--done">{{ t(`confirm.done.${decision}`) }}</span>
    </header>

    <dl class="confirm-card__fields">
      <template v-for="f in data.fields" :key="f.key">
        <dt>{{ f.label }}</dt>
        <dd>{{ f.value }}</dd>
      </template>
    </dl>

    <footer v-if="!decision" class="confirm-card__actions">
      <el-button type="danger" :disabled="!complete" @click="emit('decide', 'confirm')">{{ data.confirmLabel }}</el-button>
      <el-button @click="emit('decide', 'cancel')">{{ t('confirm.cancel') }}</el-button>
      <el-button text @click="emit('decide', 'later')">{{ t('confirm.later') }}</el-button>
    </footer>
  </div>
</template>

<style scoped lang="scss">
.confirm-card {
  max-width: 600px;
  padding: 16px;
  border: 1px solid var(--ads-danger);
  border-radius: var(--ads-radius-card);
  background: var(--ads-bg-white);
  box-shadow: var(--ads-shadow-1);

  /* 决定后弱化：边框回中性色、底色转浅灰 */
  &--decided {
    border-color: var(--ads-border-2);
    background: var(--ads-fill-1);
    box-shadow: none;
  }
}

.confirm-card__head {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  margin-bottom: 12px;
}

.confirm-card__title {
  flex: 1;
  margin: 0;
  font-size: 15px;
  line-height: 20px;
  color: var(--ads-text-1);
}

.confirm-card__badge {
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 22px;
  padding: 0 8px;
  font-size: 12px;
  border-radius: var(--ads-radius-base);

  /* 等待批准：danger 语义（与「等待回复」的 warning 不互借） */
  &--await {
    color: var(--ads-danger);
    background: var(--ads-danger-bg);
  }

  &--done {
    color: var(--ads-text-2);
    background: var(--ads-fill-2);
  }
}

.confirm-card__fields {
  margin: 0 0 16px;
  display: grid;
  grid-template-columns: auto 1fr;
  gap: 8px 16px;

  dt {
    font-size: 13px;
    line-height: 22px;
    color: var(--ads-text-3);
  }

  dd {
    margin: 0;
    font-size: 13px;
    line-height: 22px;
    color: var(--ads-text-1);
  }
}

.confirm-card--decided .confirm-card__fields {
  margin-bottom: 0;
}

.confirm-card__actions {
  display: flex;
  gap: 8px;

  :deep(.el-button + .el-button) {
    margin-left: 0;
  }
}

@media (max-width: 659px) {
  .confirm-card__actions :deep(.el-button) {
    flex: 1;
    height: 36px;
  }
}
</style>
