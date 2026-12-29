<script setup lang="ts">
defineProps<{
  /** 右侧面板：与对话主区平分（浏览器宽度 − 导航宽度）后的剩余空间，各 50% */
  panelOpen?: boolean
  /** 产物面板是否强制全屏覆盖（窄屏） */
  panelFullscreen?: boolean
  /** 侧栏是否以停靠形态占位（挤压右侧内容）；false 时侧栏不占位 */
  sidebarDocked?: boolean
  /** 抽屉侧栏是否打开（窄屏浮层形态） */
  drawerOpen?: boolean
}>()
const emit = defineEmits<{ (e: 'close-drawer'): void }>()
</script>

<template>
  <div class="workbench">
    <!-- 停靠侧栏：停靠态占位 260px（宽度动画）；非停靠态收到 0、内容滑出 -->
    <div
      class="workbench__sidebar"
      :class="{ 'workbench__sidebar--collapsed': !sidebarDocked }"
      :aria-hidden="!sidebarDocked"
    >
      <div class="workbench__sidebar-inner">
        <slot name="sidebar" />
      </div>
    </div>

    <main class="workbench__main">
      <slot name="main" />
    </main>

    <div
      v-if="panelOpen"
      class="workbench__panel"
      :class="{ 'workbench__panel--fullscreen': panelFullscreen }"
    >
      <slot name="panel" />
    </div>

    <!-- 抽屉侧栏（窄屏浮层 + 半透明遮罩）-->
    <transition name="drawer">
      <div v-if="drawerOpen" class="workbench__drawer">
        <div class="workbench__drawer-panel">
          <slot name="drawer" />
        </div>
        <button
          type="button"
          class="workbench__drawer-mask"
          aria-label="关闭导航"
          @click="emit('close-drawer')"
        />
      </div>
    </transition>
  </div>
</template>

<style scoped lang="scss">
.workbench {
  position: relative;
  display: flex;
  height: 100vh;
  height: 100dvh;
  overflow: hidden;
  background: var(--ads-bg-white);
}

/* ---- 停靠侧栏：宽度动画，非停靠收到 0 ---- */
.workbench__sidebar {
  flex-shrink: 0;
  width: 260px;
  overflow: hidden;
  transition: width 0.2s ease-out;

  &--collapsed {
    width: 0;
  }

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
}

.workbench__sidebar-inner {
  width: 260px;
  height: 100%;
  transition: transform 0.2s ease-out, opacity 0.2s ease-out;

  .workbench__sidebar--collapsed & {
    transform: translateX(-16px);
    opacity: 0;
    pointer-events: none;
  }

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
}

.workbench__main {
  position: relative; // 为主区内绝对定位的浮层（如对话快捷目录）提供锚点
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.workbench__panel {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;

  /* 窄屏：产物面板全屏覆盖 */
  &--fullscreen {
    position: fixed;
    inset: 0;
    z-index: 20;
    flex: none;
  }
}

/* ---- 抽屉侧栏浮层 ---- */
.workbench__drawer {
  position: absolute;
  inset: 0;
  z-index: 40;
  display: flex;
}

.workbench__drawer-panel {
  flex-shrink: 0;
  height: 100%;
}

.workbench__drawer-mask {
  flex: 1;
  border: none;
  background: var(--ads-mask);
  cursor: pointer;
}

/* 抽屉进出动画：面板滑入 + 遮罩淡入 */
.drawer-enter-active .workbench__drawer-panel,
.drawer-leave-active .workbench__drawer-panel {
  transition: transform 0.2s ease-out;
}

.drawer-enter-active .workbench__drawer-mask,
.drawer-leave-active .workbench__drawer-mask {
  transition: opacity 0.2s ease-out;
}

.drawer-enter-from .workbench__drawer-panel,
.drawer-leave-to .workbench__drawer-panel {
  transform: translateX(-100%);
}

.drawer-enter-from .workbench__drawer-mask,
.drawer-leave-to .workbench__drawer-mask {
  opacity: 0;
}

@media (prefers-reduced-motion: reduce) {
  .drawer-enter-active .workbench__drawer-panel,
  .drawer-leave-active .workbench__drawer-panel,
  .drawer-enter-active .workbench__drawer-mask,
  .drawer-leave-active .workbench__drawer-mask {
    transition: none;
  }
}
</style>
