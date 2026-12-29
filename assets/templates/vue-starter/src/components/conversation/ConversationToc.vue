<script setup lang="ts">
import { reactive } from 'vue'
import { ElTooltip } from 'element-plus'

const props = defineProps<{
  /** 每轮对话的用户提问文本（按轮次顺序） */
  items: string[]
  /** 当前高亮项索引（随滚动变化） */
  activeIndex: number
}>()
const emit = defineEmits<{
  /** 点击某一项：跳转到对应对话位置 */
  (e: 'jump', index: number): void
}>()

// 悬浮气泡内容：最多展示 30 字，超出截断
const MAX_LABEL = 30
function truncate(text: string): string {
  const t = text.trim()
  return t.length > MAX_LABEL ? `${t.slice(0, MAX_LABEL)}…` : t
}

// 索引 -> 标题是否被截断（出现「…」省略）：与历史对话统一——实测 DOM 溢出才显示气泡
const overflowMap = reactive<Record<number, boolean>>({})

// 鼠标移入时测量标题是否溢出（展开后 184px 的 CSS 省略，或 30 字截断）
// 卡片展开有 0.15s 过渡，延迟测量确保读到展开后的真实宽度
function checkOverflow(index: number, e: MouseEvent) {
  const btn = e.currentTarget as HTMLElement
  const label = btn.querySelector<HTMLElement>('.toc__label')
  if (!label) return
  setTimeout(() => {
    overflowMap[index] = label.scrollWidth > label.clientWidth
  }, 180)
}
</script>

<template>
  <nav v-if="items.length" class="toc" :aria-label="'对话目录'">
    <!-- 默认态：竖排 dash 轨道；hover 整体容器时展开标题卡片 -->
    <div class="toc__rail">
      <ul class="toc__list">
        <li
          v-for="(item, i) in items"
          :key="i"
          class="toc__item"
          :class="{ 'toc__item--active': i === activeIndex }"
        >
          <el-tooltip
            :content="truncate(item)"
            placement="left"
            :show-after="300"
            :offset="8"
            :disabled="!overflowMap[i]"
          >
            <button
              type="button"
              class="toc__btn"
              :aria-label="truncate(item)"
              :aria-current="i === activeIndex ? 'true' : undefined"
              @mouseenter="checkOverflow(i, $event)"
              @click="emit('jump', i)"
            >
              <!-- 展开态显示的标题文本（默认态隐藏） -->
              <span class="toc__label">{{ truncate(item) }}</span>
              <!-- 始终显示的 dash 指示点 -->
              <span class="toc__point"><i class="toc__dash" /></span>
            </button>
          </el-tooltip>
        </li>
      </ul>
    </div>
  </nav>
</template>

<style scoped lang="scss">
/* 右侧对话目录：默认只露 dash 轨道，hover 整体展开为标题卡片（对标 Figma 260:7381）*/
.toc {
  display: flex;
  justify-content: flex-end;
}

.toc__rail {
  // 右侧内边距恒定 16px → dash 轨道的右边缘始终固定，展开只往左长、不横向跳动。
  // 上/右/下恒定，仅左内边距从 8px → 16px。
  padding: 8px 16px 8px 8px;
  border-radius: var(--ads-radius-base); // 8px
  background: transparent;
  border: 1px solid transparent;
  transition: background 0.15s, border-color 0.15s, box-shadow 0.15s, padding-left 0.15s;

  // hover 整体：展开为白卡片（右内边距不变，仅左侧扩展）
  &:hover {
    padding-left: 16px;
    background: var(--ads-bg-white);
    border-color: var(--ads-border-2);
    box-shadow: var(--ads-shadow-2); // 0 4px 10px rgba(0,0,0,.1)
  }
}

.toc__list {
  display: flex;
  flex-direction: column;
  margin: 0;
  padding: 0;
  list-style: none;

  // 列表最大高度 256px，超出滚动（对标 Figma「对话滚动高度限制为 256px」）
  max-height: 256px;
  overflow-y: auto;
  // 默认态列表宽度仅 dash 宽（12px）；hover 展开到 184px
  width: 12px;
  transition: width 0.15s;

  // 细滚动条（仅展开态可见）
  &::-webkit-scrollbar {
    width: 6px;
  }
  &::-webkit-scrollbar-thumb {
    background: var(--ads-fill-4, #c9cdd4);
    border-radius: 99px;
  }
  &::-webkit-scrollbar-track {
    background: transparent;
  }
}

.toc__rail:hover .toc__list {
  width: 184px;
}

.toc__item {
  height: 30px;
  flex-shrink: 0;
}

.toc__btn {
  display: flex;
  align-items: center;
  gap: 0; // 默认态：无间距，dash 贴齐 12px 轨道
  width: 100%;
  height: 30px;
  padding: 4px 0;
  background: none;
  border: none;
  border-radius: 8px;
  cursor: pointer;
}

// 展开态：标题与 dash 之间 8px 间距
.toc__rail:hover .toc__btn {
  gap: 8px;
}

/* 标题文本：默认态隐藏（宽 0），hover 展开态显示，占满剩余宽、单行省略 */
.toc__label {
  flex: 1;
  min-width: 0;
  width: 0;
  overflow: hidden;
  font-size: 14px;
  line-height: 22px;
  white-space: nowrap;
  text-overflow: ellipsis;
  text-align: left;
  color: var(--ads-text-2); // 普通：text-2
  opacity: 0;
  transition: opacity 0.15s;
}

.toc__rail:hover .toc__label {
  width: auto;
  opacity: 1;
}

/* dash 指示点容器：固定 12px 宽 */
.toc__point {
  display: inline-flex;
  align-items: center;
  justify-content: flex-start;
  flex-shrink: 0;
  width: 12px;
  height: 30px;
}

.toc__dash {
  width: 12px; // 横条宽 12px
  height: 3px; // 横条高 3px
  border-radius: 9px;
  background: var(--ads-fill-3); // 未选：fill-3
  transition: background 0.15s;
}

/* hover 单项：dash → fill-5（#4E5969），文字 → text-1 */
.toc__btn:hover {
  .toc__dash {
    background: var(--ads-text-2); // fill-5 = #4E5969 ≈ text-2
  }

  .toc__label {
    color: var(--ads-text-1);
  }
}

/* 选中项：dash + 文字均为品牌色 primary-6 */
.toc__item--active {
  .toc__dash {
    background: var(--ads-primary);
  }

  .toc__label {
    color: var(--ads-primary);
  }

  // 选中项 hover 仍保持品牌色
  .toc__btn:hover {
    .toc__dash {
      background: var(--ads-primary);
    }
    .toc__label {
      color: var(--ads-primary);
    }
  }
}
</style>
