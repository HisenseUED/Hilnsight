<script setup lang="ts">
import { ElTooltip } from 'element-plus'
import { IconSearch, IconRefresh } from '@arco-design/web-vue/es/icon'
import { useMediaQuery } from '@vueuse/core'
import { useAppConfig } from '@/data/scenarios'
import { useI18n } from '@/i18n'
import Composer from '@/components/conversation/Composer.vue'
import type { UserAttachment } from '@/types/conversation'
import bgColorPng from '@/assets/bg_color.png'
import robotPng from '@/assets/robot.png'

const emit = defineEmits<{
  (e: 'pick', text: string, files?: UserAttachment[]): void
  (e: 'shuffle'): void
}>()

const { t } = useI18n()
const config = useAppConfig()

// 新对话页面专用断点（对齐 沉浸式工作台首屏）
const below860 = useMediaQuery('(max-width: 859px)')
</script>

<template>
  <div class="welcome" :class="{ 'welcome--compact': below860 }">
    <div class="welcome__inner">
      <!-- 欢迎标题容器（包含 robot）-->
      <div class="welcome__title-wrapper">
        <h1 class="welcome__title">{{ config.welcome }}</h1>
        <img :src="robotPng" alt="" class="welcome__robot" />
      </div>

      <!-- Composer 区域（包含 bg_color）-->
      <div class="welcome__composer-area">
        <img :src="bgColorPng" alt="" class="welcome__bg-color" />
        <Composer class="welcome__composer" :default-rows="2" @send="(text, files) => emit('pick', text, files)" />
      </div>

      <!-- 推荐场景胶囊（竖向排列）+ 换一批 -->
      <div class="welcome__recs-wrap">
        <div class="welcome__recs">
          <button
            v-for="(rec, i) in config.recommendations"
            :key="i"
            type="button"
            class="welcome__rec"
            @click="emit('pick', rec)"
          >
            <IconSearch :size="14" />
            <span>{{ rec }}</span>
          </button>
        </div>

        <el-tooltip :content="t('welcome.refresh')" placement="top">
          <button type="button" class="welcome__shuffle" :aria-label="t('welcome.refresh')" @click="emit('shuffle')">
            <!-- 换一批：Arco IconRefresh -->
            <IconRefresh :size="16" />
          </button>
        </el-tooltip>
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
/* 定位对齐 沉浸式工作台首屏：
   垂直居中 + overflow-hidden，内容块用 translateY 相对自身高度微微上移，
   这样缩放时不随视口高度跳动（百分比 margin 会跳，translate 相对内容稳定）。 */
.welcome {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100%;
  padding: 24px;
  overflow: hidden;
}

.welcome__inner {
  display: flex;
  flex-direction: column;
  align-items: center;
  width: 100%;
  max-width: 880px;
  transform: translateY(-4%); // 相对自身内容高度上移，稳定不跳
  position: relative; // 为装饰元素提供定位上下文
}

/* ---------- 响应式：<860px 紧凑布局 ---------- */
.welcome--compact {
  padding: 16px; // 减少外边距
  
  .welcome__inner {
    max-width: 100%; // 取消最大宽度限制
    transform: translateY(0); // 取消上移
  }
  
  .welcome__title {
    font-size: 24px; // 缩小标题（30px → 24px）
    line-height: 32px; // 调整行高（40px → 32px）
  }
  
  .welcome__composer-area {
    max-width: 100%; // 输入框占满
  }
  
  .welcome__recs-wrap,
  .welcome__recs {
    gap: 8px; // 减少推荐问题间距（12px → 8px）
  }
  
  .welcome__rec {
    padding: 6px 12px; // 缩小推荐问题胶囊（7px 14px → 6px 12px）
    font-size: 13px; // 缩小字体（14px → 13px）
  }
  
  // 装饰元素按比例缩小
  .welcome__robot {
    // 小屏时：移到标题上方居中
    top: -92px; // robot 84px 高度 + 8px 间距 = -92px
    left: 50%; // 居中
    margin-left: -42px; // 缩小后的 robot 84px 的一半，实现居中
    transform: scale(0.7); // 缩小到 70%（120px → 84px）
    transform-origin: center top; // 从顶部中心缩放
  }
  
  // bg_color 跟随容器宽度自然缩小，不需要额外 scale
}

/* 标题容器：使用 inline-flex 让它根据文字内容宽度自适应 */
.welcome__title-wrapper {
  display: inline-flex;
  align-items: flex-start;
  position: relative;
  margin-bottom: 16px; // title 到 composer 的间距
}

/* Robot - 相对于 title 文字右侧 */
.welcome__robot {
  position: absolute;
  top: -45px;
  left: 100%; // 从 title 文字右侧开始
  margin-left: -10px;
  width: 120px;
  height: 120px;
  pointer-events: none;
  z-index: 0;
}

/* Composer 区域容器 */
.welcome__composer-area {
  position: relative;
  width: 100%;
  max-width: 800px;
}

/* 装饰元素：背景色块 - 相对于 Composer 区域定位 */
.welcome__bg-color {
  position: absolute;
  top: -134px; // top 值保持不变
  left: 50%;
  transform: translateX(-50%); // 只保留居中，不使用 scale
  width: 900px;
  height: 134px;
  max-width: 100%; // 跟随容器宽度缩小（与输入框一致）
  pointer-events: none;
  z-index: 0;
}


/* 欢迎标题（对齐 pangea：title → composer 16px，composer → recs 32px）*/
.welcome__title {
  margin: 0; // margin 移到 title-wrapper 上
  font-size: 30px;
  line-height: 40px;
  font-weight: 600;
  letter-spacing: -0.6px;
  color: var(--ads-text-1);
  text-align: center;
  position: relative;
  z-index: 1; // 确保在装饰元素之上
}

/* Composer 居中（对齐对话区阅读上限 800）*/
.welcome__composer {
  width: 100%;
  max-width: 800px;
  position: relative;
  z-index: 1; // 确保在装饰元素之上
}

/* 推荐问题整体容器：横排胶囊 + 右侧换一批按钮 */
.welcome__recs-wrap {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  margin-top: 16px; // Composer 到推荐问题的间距改为 16px
  position: relative;
  z-index: 1; // 确保在装饰元素之上
}

/* 推荐胶囊：横排，宽度随内容自适应，空间不够自动换行 */
.welcome__recs {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 12px;
  min-width: 0;
}

.welcome__rec {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  max-width: 100%;
  padding: 7px 14px;
  font-size: 14px;
  color: var(--ads-text-2);
  background: var(--ads-bg-white);
  border: 1px solid var(--ads-border-2);
  border-radius: var(--ads-radius-pill);
  cursor: pointer;
  transition: background 0.15s;

  span {
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  svg {
    flex: none;
    color: var(--ads-text-2); // 推荐问题左侧 icon 用 text-2
  }

  // hover 只填充 fill-2，不改边框、不变绿
  &:hover {
    background: var(--ads-fill-2);
  }
}

.welcome__shuffle-icon {
  display: block;
}

.welcome__shuffle {
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  color: var(--ads-text-2);
  background: var(--ads-bg-white);
  border: 1px solid var(--ads-border-2);
  border-radius: 50%;
  cursor: pointer;
  transition: background 0.15s;

  // hover 只填充 fill-2，不改边框、不变绿
  &:hover {
    background: var(--ads-fill-2);
  }
}
</style>
