<script setup lang="ts">
// 搜索框（全站统一组件）：左侧搜索图标 + 可清空（Arco close 图标）。
// 规格：高 36px、聚焦不加品牌色描边（只用默认描边色）、清空图标用 Arco IconClose。
import { ElInput } from 'element-plus'
import { IconSearch, IconClose } from '@arco-design/web-vue/es/icon'

const props = withDefaults(
  defineProps<{
    /** v-model 绑定值 */
    modelValue: string
    placeholder?: string
    /** 是否可清空（默认可清空，清空图标为 Arco IconClose） */
    clearable?: boolean
    /** 自动聚焦 */
    autofocus?: boolean
  }>(),
  { placeholder: '搜索', clearable: true, autofocus: false },
)

const emit = defineEmits<{ (e: 'update:modelValue', v: string): void }>()

// 清空：置空并同步给父级
function onClear() {
  emit('update:modelValue', '')
}
</script>

<template>
  <div class="search-input">
    <el-input
      :model-value="props.modelValue"
      :placeholder="props.placeholder"
      :autofocus="props.autofocus"
      @update:model-value="(v: string) => emit('update:modelValue', v)"
    >
      <template #prefix>
        <IconSearch :size="16" class="search-input__icon" />
      </template>
      <!-- 自定义清空按钮：用 Arco IconClose 替换 Element 默认的 circle-close。
           注意：slot 必须始终提供（不要在 <template #suffix> 上加 v-if），
           否则 Element 判断不到 suffix 插槽、不会渲染后缀容器，按钮就永远不出现。 -->
      <template #suffix>
        <button
          v-if="props.clearable && !!props.modelValue"
          type="button"
          class="search-input__clear"
          aria-label="清空"
          @click="onClear"
        >
          <IconClose :size="14" />
        </button>
      </template>
    </el-input>
  </div>
</template>

<style scoped lang="scss">
.search-input {
  width: 100%;

  // 高度 36px
  :deep(.el-input) {
    --el-input-height: 36px;
    height: 36px;
  }

  :deep(.el-input__wrapper) {
    height: 36px;
    border-radius: var(--ads-radius-base);

    // 聚焦态：不使用品牌色描边，保持默认描边色（只做一层中性描边）
    &.is-focus,
    &:focus-within {
      box-shadow: 0 0 0 1px var(--ads-border-3) inset;
    }
  }
}

.search-input__icon {
  color: var(--ads-text-3);
}

/* 清空按钮：24×24 圆形、icon text-3，hover 浅灰底 + text-1（与全站 icon 按钮一致） */
.search-input__clear {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  color: var(--ads-text-3);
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
</style>
