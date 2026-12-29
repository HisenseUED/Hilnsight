<script setup lang="ts">
import { computed, ref, type Component } from 'vue'
import { ElTooltip, ElDropdown, ElDropdownMenu, ElDropdownItem, ElMessage } from 'element-plus'
import {
  IconLeft,
  IconUserGroup,
  IconStorage,
  IconRobot,
  IconApps,
  IconFile,
  IconPoweroff,
} from '@arco-design/web-vue/es/icon'
import { useAppView } from '@/composables/useAppView'
import { useI18n } from '@/i18n'
import brandLogo from '@/assets/brand-logo.svg'
import avatarHarry from '@/assets/avatar-harry@3x.png'
import UsersPage from '@/components/admin/UsersPage.vue'
import AgentsPage from '@/components/admin/AgentsPage.vue'
import SourcesPage from '@/components/admin/SourcesPage.vue'
import AgentPermissionPage from '@/components/admin/AgentPermissionPage.vue'
import MetadataPage from '@/components/admin/MetadataPage.vue'
import StubPage from '@/components/admin/StubPage.vue'
import '@/components/admin/admin.scss'

const { openWorkbench } = useAppView()
const { t } = useI18n()

function onLogout() {
  ElMessage.success(t('user.menu.logout'))
  openWorkbench()
}

type Page =
  | 'users'
  | 'sources'
  | 'agents'
  | 'skills'
  | 'mydocs'
  | 'agentPermission'
  | 'metadata'

const page = ref<Page>('users')
const agentId = ref<number | null>(null)
const sourceId = ref<number | null>(null)

interface NavItem {
  key: Page
  icon: Component
  label: string
}
const navItems: NavItem[] = [
  { key: 'users', icon: IconUserGroup, label: '用户管理' },
  { key: 'sources', icon: IconStorage, label: '数据源管理' },
  { key: 'agents', icon: IconRobot, label: '智能体管理' },
  { key: 'skills', icon: IconApps, label: '技能管理' },
  { key: 'mydocs', icon: IconFile, label: '我的文档' },
]

// 侧栏高亮：子页跟随其父级菜单
const activeNav = computed<Page>(() => {
  if (page.value === 'agentPermission') return 'agents'
  if (page.value === 'metadata') return 'sources'
  return page.value
})

function navigate(p: Page) {
  page.value = p
  agentId.value = null
  sourceId.value = null
}

function openPermission(id: number) {
  agentId.value = id
  page.value = 'agentPermission'
}
function openMetadata(id: number) {
  sourceId.value = id
  page.value = 'metadata'
}
</script>

<template>
  <div class="admin-root admin-app">
    <!-- 顶部贯穿 header：返回 + logo + 产品名 + 管理中心 -->
    <header class="admin-top">
      <el-tooltip content="返回对话" placement="bottom">
        <button type="button" class="admin-top__back" aria-label="返回对话" @click="openWorkbench()">
          <IconLeft :size="18" />
        </button>
      </el-tooltip>
      <img class="admin-top__logo" :src="brandLogo" alt="" aria-hidden="true" />
      <span class="admin-top__product">{{ t('product.name') }}</span>
      <span class="admin-top__divider" aria-hidden="true" />
      <span class="admin-top__title">管理中心</span>

      <!-- 右上角：头像 + 名字（点击弹出退出登录）-->
      <el-dropdown
        trigger="click"
        placement="bottom-end"
        popper-class="admin-user-popper"
        class="admin-top__user-wrap"
        @command="(cmd: string) => { if (cmd === 'logout') onLogout() }"
      >
        <button type="button" class="admin-top__user" :aria-label="t('user.name')">
          <img class="admin-top__avatar" :src="avatarHarry" :alt="t('user.name')" />
          <span class="admin-top__name">{{ t('user.name') }}</span>
        </button>
        <template #dropdown>
          <el-dropdown-menu class="admin-user-menu">
            <el-dropdown-item command="logout" class="admin-user-menu__danger">
              <IconPoweroff :size="16" class="admin-user-menu__icon" />
              {{ t('user.menu.logout') }}
            </el-dropdown-item>
          </el-dropdown-menu>
        </template>
      </el-dropdown>
    </header>

    <!-- 下方：左侧导航 + 右侧内容 -->
    <div class="admin-body">
      <aside class="admin-side">
        <nav class="admin-side__nav">
          <button
            v-for="item in navItems"
            :key="item.key"
            type="button"
            class="admin-side__item"
            :class="{ 'admin-side__item--active': activeNav === item.key }"
            @click="navigate(item.key)"
          >
            <component :is="item.icon" class="admin-side__icon" :size="18" />
            <span class="admin-side__text">{{ item.label }}</span>
          </button>
        </nav>
      </aside>

      <main class="admin-main">
        <div class="content">
          <div class="page">
            <UsersPage v-if="page === 'users'" />
            <AgentsPage v-else-if="page === 'agents'" @open-permission="openPermission" />
            <AgentPermissionPage
              v-else-if="page === 'agentPermission'"
              :agent-id="agentId"
              @back="navigate('agents')"
            />
            <SourcesPage v-else-if="page === 'sources'" @open-metadata="openMetadata" />
            <MetadataPage
              v-else-if="page === 'metadata'"
              :source-id="sourceId"
              @back="navigate('sources')"
            />
            <StubPage
              v-else-if="page === 'skills'"
              title="技能管理"
              :icon="IconApps"
              desc="技能管理功能正在建设中，敬请期待。"
            />
            <StubPage
              v-else-if="page === 'mydocs'"
              title="我的文档"
              :icon="IconFile"
              desc="我的文档功能正在建设中，敬请期待。"
            />
          </div>
        </div>
      </main>
    </div>
  </div>
</template>

<style scoped lang="scss">
.admin-app {
  height: 100vh;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  background: var(--ads-bg-page);
  color: var(--ads-text-1);
  font-size: 14px;
  line-height: 1.5;
}

/* 顶部贯穿 header */
.admin-top {
  display: flex;
  align-items: center;
  gap: 8px;
  height: 56px;
  flex-shrink: 0;
  padding: 0 16px;
  background: var(--ads-fill-1); // 与左侧导航（.admin-side）同一灰底
  border-bottom: 1px solid var(--ads-border-2);
}

.admin-top__back {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  color: var(--ads-text-2);
  background: none;
  border: none;
  border-radius: 50%; // icon 按钮 hover 圆形
  cursor: pointer;
  transition: background 0.15s, color 0.15s;

  &:hover {
    background: var(--ads-fill-2);
    color: var(--ads-text-1);
  }
}

.admin-top__logo {
  width: 36px;
  height: 36px;
  flex-shrink: 0;
  object-fit: contain;
  margin-left: 4px;
}

.admin-top__product {
  font-size: 16px;
  font-weight: 600;
  color: var(--ads-text-1);
  margin-left: 4px; // logo 与产品名间距 4px
}

.admin-top__divider {
  width: 1px;
  height: 18px;
  margin: 0 4px;
  background: var(--ads-text-1);
}

.admin-top__title {
  font-size: 16px;
  font-weight: 400; // 常规粗细
  color: var(--ads-text-1);
}

/* 右上角用户：头像 + 名字（点击弹菜单）*/
.admin-top__user-wrap {
  margin-left: auto;
}

.admin-top__user {
  display: flex;
  align-items: center;
  gap: 8px;
  height: 40px;
  padding: 0 10px 0 6px;
  background: none;
  border: none;
  border-radius: var(--ads-radius-pill);
  cursor: pointer;
  transition: background 0.15s;

  &:hover {
    background: var(--ads-fill-2);
  }
}

.admin-top__avatar {
  width: 30px;
  height: 30px;
  flex-shrink: 0;
  object-fit: cover;
  border-radius: 50%;
}

.admin-top__name {
  font-size: 14px;
  font-weight: 600;
  color: var(--ads-text-1);
}

/* 下方主体 */
.admin-body {
  flex: 1;
  min-height: 0;
  display: flex;
  overflow: hidden;
}

/* 左侧导航：对话侧栏风格 */
.admin-side {
  width: 240px;
  flex: 0 0 240px;
  display: flex;
  flex-direction: column;
  background: var(--ads-fill-1); // 与对话侧栏一致
  border-right: 1px solid var(--ads-border-2);
}

.admin-side__nav {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 12px 8px;
}

.admin-side__item {
  display: flex;
  align-items: center;
  width: 100%;
  height: 40px;
  padding: 0 12px;
  margin-bottom: 4px;
  font-size: 14px;
  color: var(--ads-text-2);
  background: none;
  border: none;
  border-radius: var(--ads-radius-card);
  cursor: pointer;
  text-align: left;
  transition: background 0.15s, color 0.15s;

  &:hover {
    background: var(--ads-fill-2);
    color: var(--ads-text-1);
  }

  // 选中：白底 + text-1 加粗（与首页历史对话选中态一致）
  &--active {
    background: var(--ads-bg-white);
    color: var(--ads-text-1);
    font-weight: 600;
    box-shadow: var(--ads-shadow-xs); // 轻阴影（比 shadow-1 更小）

    &:hover {
      background: var(--ads-bg-white);
      color: var(--ads-text-1);
    }
  }
}

.admin-side__icon {
  flex-shrink: 0;
  margin-right: 10px;
  color: inherit;
}

.admin-side__text {
  flex: 1;
  min-width: 0;
}

/* 右侧内容 */
.admin-main {
  min-width: 0;
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  background: var(--ads-bg-white); // 右侧内容区底色：白色
}

.content {
  flex: 1;
  overflow: auto;
  padding: 26px 28px 60px;
}

.page {
  max-width: 1440px;
  margin: 0 auto;
}

@media (max-width: 1050px) {
  .admin-side {
    width: 200px;
    flex-basis: 200px;
  }
  .content {
    padding: 20px;
  }
}
@media (max-width: 760px) {
  .admin-side {
    width: 64px;
    flex-basis: 64px;
  }
  .admin-side__text {
    display: none;
  }
  .admin-side__item {
    justify-content: center;
    padding: 0;
  }
  .admin-side__icon {
    margin-right: 0;
  }
  .admin-top__product,
  .admin-top__divider {
    display: none;
  }
  .content {
    padding: 15px;
  }
}
</style>

<!-- 非 scoped：ElDropdown 菜单 teleport 到 body -->
<style lang="scss">
.admin-user-popper.el-popper {
  border: none;
  border-radius: 12px;
  background: transparent;
  box-shadow: none;
  padding: 0;

  .el-popper__arrow {
    display: none;
  }
}

.admin-user-menu.el-dropdown-menu {
  padding: 6px;
  border-radius: 12px;
  box-shadow: var(--ads-shadow-3);
  border: 1px solid var(--ads-border-2);
  overflow: hidden;

  .el-dropdown-menu__item {
    gap: 10px;
    height: 40px;
    padding: 0 16px 0 12px;
    margin: 2px 0;
    font-size: 14px;
    color: var(--ads-text-1);
    border-radius: 8px;
    line-height: 1;
  }

  .el-dropdown-menu__item.admin-user-menu__danger {
    color: var(--ads-danger);

    .arco-icon {
      color: var(--ads-danger);
    }

    &:not(.is-disabled):hover,
    &:not(.is-disabled):focus {
      color: var(--ads-danger);
      background: var(--ads-danger-bg);
    }
  }
}

.admin-user-menu__icon {
  margin-right: 0;
}
</style>
