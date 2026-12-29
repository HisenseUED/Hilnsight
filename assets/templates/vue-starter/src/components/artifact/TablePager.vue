<script setup lang="ts">
// 表格翻页器（全站统一）：上一页 / 当前页 / 下一页 + 跳至 N 页 Go。
// 跳页规则：输入非整数或超出 1~总页数 → 不跳转、输入框回填当前页。
import { ref, watch } from 'vue'
import { ElInput, ElButton } from 'element-plus'

const props = defineProps<{
  /** 当前页（从 1 开始），v-model */
  modelValue: number
  /** 总页数（≥1） */
  totalPages: number
}>()
const emit = defineEmits<{ (e: 'update:modelValue', v: number): void }>()

const jumpInput = ref('')

// 外部切页后，跳页输入框不保留旧值（保持空，避免与当前页不一致）
watch(
  () => props.modelValue,
  () => {
    jumpInput.value = ''
  },
)

function go(n: number) {
  emit('update:modelValue', n)
}

function prev() {
  if (props.modelValue > 1) go(props.modelValue - 1)
}

function next() {
  if (props.modelValue < props.totalPages) go(props.modelValue + 1)
}

function doJump() {
  const n = Number(jumpInput.value)
  if (!Number.isInteger(n) || n < 1 || n > props.totalPages) {
    jumpInput.value = String(props.modelValue) // 越界/非法 → 回填当前页，页面不变
    return
  }
  go(n)
}
</script>

<template>
  <div class="tpager">
    <button type="button" class="tpager__btn" :disabled="modelValue <= 1" @click="prev">上一页</button>
    <span class="tpager__cur">{{ modelValue }} / {{ totalPages }}</span>
    <button type="button" class="tpager__btn" :disabled="modelValue >= totalPages" @click="next">下一页</button>
    <span class="tpager__jump">
      跳至
      <el-input v-model="jumpInput" size="small" class="tpager__input" @keydown.enter="doJump" />
      页
      <el-button size="small" @click="doJump">Go</el-button>
    </span>
  </div>
</template>

<style scoped lang="scss">
.tpager {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  font-size: 12px;
  color: var(--ads-text-2);
}

.tpager__btn {
  padding: 4px 10px;
  font-size: 12px;
  color: var(--ads-text-1);
  background: var(--ads-bg-white);
  border: 1px solid var(--ads-border-2);
  border-radius: var(--ads-radius-base);
  cursor: pointer;

  &:hover:not(:disabled) {
    background: var(--ads-fill-2);
  }

  &:disabled {
    color: var(--ads-text-4);
    cursor: not-allowed;
  }
}

.tpager__cur {
  color: var(--ads-text-2);
}

.tpager__jump {
  display: inline-flex;
  align-items: center;
  gap: 4px;

  :deep(.el-input) {
    width: 48px;
  }

  :deep(.el-input__inner) {
    text-align: center;
  }
}
</style>
