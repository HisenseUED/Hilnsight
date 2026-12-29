<script setup lang="ts">
import { computed, reactive, ref, nextTick, watch } from 'vue'
import { ElTooltip, ElDropdown, ElDropdownMenu, ElDropdownItem, ElMessage, ElDialog, ElButton } from 'element-plus'
import {
  IconLayout,
  IconSearch,
  IconClose,
  IconPlus,
  IconLanguage,
  IconMore,
  IconPushpin,
  IconEdit,
  IconDelete,
  IconSettings,
  IconPoweroff,
} from '@arco-design/web-vue/es/icon'
import brandLogo from '@/assets/brand-logo.svg'
import avatarHarry from '@/assets/avatar-harry@3x.png'
import SearchInput from '@/components/common/SearchInput.vue'
import { useAppConfig } from '@/data/scenarios'
import {
  useI18n, historyItems, historyGroupOrder,
  type HistoryGroupKey, type HistoryItem, type HistoryStatus,
} from '@/i18n'
import { useAppView } from '@/composables/useAppView'

const props = defineProps<{
  activeId?: string | null
  drawer?: boolean
  /** 已解决问题的历史条目 id（等待回复态解决后，标签消失）*/
  resolvedHistoryId?: string | null
}>()
const emit = defineEmits<{
  (e: 'new'): void
  /** 点击历史条目：打开该条目对应的「独立对话」（整条切换，不追加）。
   *  status=waiting 时右侧需展示模糊问题卡片（由文案触发澄清检测）。*/
  (e: 'open-history', payload: { id: string; sceneId?: string; text: string; status?: HistoryStatus }): void
  /** 停靠态=收起导航；抽屉态=关闭抽屉 */
  (e: 'collapse'): void
  /** 退出登录 */
  (e: 'logout'): void
  /** 进入管理中心 */
  (e: 'admin'): void
}>()

const { t, locale, toggleLocale } = useI18n()
const config = useAppConfig()
const { openAdmin } = useAppView()

/* ---------- 历史条目本地状态：置顶 & 重命名覆盖 ---------- */
// 条目 id -> 是否置顶
const pinnedMap = reactive<Record<string, boolean>>({})
// 条目 id -> 覆盖后的标题（重命名）
const titleOverride = reactive<Record<string, string>>({})
// 条目 id -> 是否已删除（本地软删除，historyItems 为常量不可变）
const deletedMap = reactive<Record<string, boolean>>({})
// 条目 id -> 是否已读（done=已完成未读绿点；点击条目后置为已读，绿点消失）
const readMap = reactive<Record<string, boolean>>({})
// 条目 id -> 是否已解决（waiting=等待回复；用户点击并解决问题后，标签消失）
const resolvedMap = reactive<Record<string, boolean>>({})

// 父级回传「已解决的历史 id」（澄清卡提交/跳过后触发）→ 清除该条目等待回复标签
watch(
  () => props.resolvedHistoryId,
  (id) => {
    if (id) resolvedMap[id] = true
  },
)

// 计算条目的「实际状态」：
// - done 且已读 → 不再显示绿点
// - waiting 且已解决 → 不再显示等待回复标签
function effectiveStatus(item: HistoryItem): HistoryStatus | undefined {
  if (item.status === 'done' && readMap[item.id]) return undefined
  if (item.status === 'waiting' && resolvedMap[item.id]) return undefined
  return item.status
}
// 条目 id -> 标题是否被截断（出现「…」省略）：仅截断时才显示悬浮气泡
const overflowMap = reactive<Record<string, boolean>>({})

// 鼠标移入时测量标题是否溢出（scrollWidth > clientWidth 即被 CSS 省略截断）
function checkTitleOverflow(id: string, e: MouseEvent) {
  const btn = e.currentTarget as HTMLElement
  const textEl = btn.querySelector<HTMLElement>('.sidebar__item-text')
  if (!textEl) return
  overflowMap[id] = textEl.scrollWidth > textEl.clientWidth
}

// 取条目显示标题：优先用重命名覆盖，否则取 i18n 文案
function itemTitle(id: string, titleKey: string): string {
  return titleOverride[id] ?? t(titleKey)
}

/**
 * 分组逻辑：
 * 1. 所有置顶项聚合为「置顶会话」组，置于最上方（跨时间分组）。
 * 2. 其余项按原时间分组，置顶项从原组移除。
 * 3. 空组不渲染。
 */
const grouped = computed(() => {
  const pinnedItems = historyItems.filter((i) => pinnedMap[i.id] && !deletedMap[i.id])
  const timeGroups = historyGroupOrder.map((group: HistoryGroupKey) => ({
    group,
    label: t(`history.group.${group}`),
    items: historyItems.filter((i) => i.group === group && !pinnedMap[i.id] && !deletedMap[i.id]),
  }))

  const result = [] as { group: string; label: string; items: typeof historyItems }[]
  if (pinnedItems.length) {
    result.push({ group: 'pinned', label: t('history.group.pinned'), items: pinnedItems })
  }
  result.push(...timeGroups)
  return result.filter(({ items }) => items.length > 0)
})

/* ---------- 历史条目选中态：本地记录点击的条目 id ----------
 * 历史对话各自独立，不是场景快捷跳转，因此用本地 activeHistoryId 记录
 * 当前选中的条目；点击条目时设置，发起新对话时清空。
 */
const activeHistoryId = ref<string | null>(null)

// 某个历史条目是否为当前选中项：按条目 id 比对
function isActiveItem(id: string): boolean {
  return activeHistoryId.value === id
}

// 点击历史条目：记为选中、标记已读（done 绿点消失），并打开该条目对应的独立对话（整条切换）
function onPickHistory(item: HistoryItem, text: string) {
  activeHistoryId.value = item.id
  readMap[item.id] = true // 已完成未读 → 点击后即已读，绿点消失
  emit('open-history', { id: item.id, sceneId: item.sceneId, text, status: item.status })
}

// 发起新对话：清空历史选中态
function onNewChat() {
  activeHistoryId.value = null
  emit('new')
}

/* ---------- 搜索历史对话（弹窗）---------- */
const searchVisible = ref(false)
const searchKeyword = ref('')

// 搜索结果：未删除的历史条目里，标题包含关键词（忽略大小写）；无关键词时展示全部（置顶在前）
const searchResults = computed(() => {
  const kw = searchKeyword.value.trim().toLowerCase()
  return historyItems
    .filter((i) => !deletedMap[i.id])
    .filter((i) => !kw || itemTitle(i.id, i.titleKey).toLowerCase().includes(kw))
    .sort((a, b) => Number(!!pinnedMap[b.id]) - Number(!!pinnedMap[a.id]))
})

// 把标题按关键词切成「普通 / 命中」片段，命中片段高亮
function splitByKeyword(title: string): { text: string; hit: boolean }[] {
  const kw = searchKeyword.value.trim()
  if (!kw) return [{ text: title, hit: false }]
  const lower = title.toLowerCase()
  const k = kw.toLowerCase()
  const parts: { text: string; hit: boolean }[] = []
  let from = 0
  let idx = lower.indexOf(k, from)
  while (idx !== -1) {
    if (idx > from) parts.push({ text: title.slice(from, idx), hit: false })
    parts.push({ text: title.slice(idx, idx + k.length), hit: true })
    from = idx + k.length
    idx = lower.indexOf(k, from)
  }
  if (from < title.length) parts.push({ text: title.slice(from), hit: false })
  return parts
}

// 打开搜索弹窗：每次打开清空关键词
function openSearch() {
  searchKeyword.value = ''
  searchVisible.value = true
}

// 点击搜索结果：关闭弹窗并打开该历史对话（与点击侧栏条目一致）
function onPickSearchResult(item: HistoryItem) {
  searchVisible.value = false
  onPickHistory(item, itemTitle(item.id, item.titleKey))
}

/* ---------- 历史条目「更多」菜单动作 ---------- */
// 当前展开「更多」菜单的条目 id（用于给更多按钮加选中态）
const openMenuId = ref<string | null>(null)

// 置顶 / 取消置顶
function togglePin(id: string) {
  pinnedMap[id] = !pinnedMap[id]
}

/* ---------- 内联重命名：就地编辑，点击空白处（blur）确认 ---------- */
const editingId = ref<string | null>(null)
const editingText = ref('')
const editInputRef = ref<HTMLInputElement | HTMLInputElement[] | null>(null)

// 进入编辑态：聚焦并全选
async function startRename(id: string, currentTitle: string) {
  editingId.value = id
  editingText.value = currentTitle
  await nextTick()
  // v-for 下 ref 可能收集为数组，统一取第一个元素
  const el = Array.isArray(editInputRef.value) ? editInputRef.value[0] : editInputRef.value
  el?.focus()
  el?.select()
}

// 确认重命名（blur 或回车触发）：非空则写入覆盖
function confirmRename() {
  if (editingId.value === null) return
  const next = editingText.value.trim()
  if (next) titleOverride[editingId.value] = next
  editingId.value = null
  editingText.value = ''
}

// 取消编辑（Esc）
function cancelRename() {
  editingId.value = null
  editingText.value = ''
}

// 删除会话：自定义确认弹窗（需在删除按钮内放 Arco 图标，故不用 ElMessageBox）
const deleteVisible = ref(false)
const pendingDeleteId = ref<string | null>(null)

// 打开删除确认弹窗
function deleteItem(id: string) {
  pendingDeleteId.value = id
  deleteVisible.value = true
}

// 确认删除：软删除并提示
function confirmDelete() {
  if (pendingDeleteId.value) {
    deletedMap[pendingDeleteId.value] = true
    ElMessage.success(t('history.menu.delete'))
  }
  deleteVisible.value = false
  pendingDeleteId.value = null
}

/* ---------- 底部用户菜单动作 ---------- */
function onAdminCenter() {
  emit('admin')
  openAdmin() // 切换到管理中心独立页面
}

function onLogout() {
  emit('logout')
  ElMessage.success(t('user.menu.logout'))
}
</script>

<template>
  <aside class="sidebar" :class="{ 'sidebar--drawer': drawer }" :aria-label="t('sidebar.aria')">
    <!-- 顶部：品牌 logo + 产品名 + 收起钮 -->
    <header class="sidebar__head">
      <img class="sidebar__logo" :src="brandLogo" alt="" aria-hidden="true" />
      <span class="sidebar__product">{{ config.productName }}</span>
      <!-- 搜索历史对话：收起按钮左侧，点击弹出搜索弹窗 -->
      <el-tooltip :content="t('history.search.title')" placement="bottom">
        <button
          type="button"
          class="sidebar__collapse"
          :aria-label="t('history.search.title')"
          @click="openSearch"
        >
          <IconSearch :size="18" />
        </button>
      </el-tooltip>
      <el-tooltip :content="drawer ? t('collapse.close') : t('collapse.collapse')" placement="right">
        <button
          type="button"
          class="sidebar__collapse"
          :aria-label="drawer ? t('collapse.close') : t('collapse.collapse')"
          @click="emit('collapse')"
        >
          <IconClose v-if="drawer" :size="18" />
          <IconLayout v-else :size="18" />
        </button>
      </el-tooltip>
    </header>

    <!-- 新对话主按钮：填充品牌青绿、满宽 -->
    <button type="button" class="sidebar__new" @click="onNewChat()">
      <IconPlus :size="16" :stroke-width="4" />
      {{ t('nav.newChat') }}
    </button>

    <!-- 历史问题，按时间分组（置顶会话置顶） -->
    <div class="sidebar__history">
      <p class="sidebar__history-label">{{ t('history.label') }}</p>
      <div v-for="{ group, label, items } in grouped" :key="group" class="sidebar__group">
        <p class="sidebar__group-title">
          <IconPushpin v-if="group === 'pinned'" :size="12" class="sidebar__group-pin" />
          {{ label }}
        </p>
        <div
          v-for="item in items"
          :key="item.id"
          class="sidebar__item"
          :class="{ 'sidebar__item--active': isActiveItem(item.id) }"
        >
          <!-- 编辑态：就地内联输入框，blur / 回车确认，Esc 取消 -->
          <input
            v-if="editingId === item.id"
            ref="editInputRef"
            v-model="editingText"
            type="text"
            class="sidebar__item-edit"
            @blur="confirmRename"
            @keydown.enter.prevent="confirmRename"
            @keydown.esc.prevent="cancelRename"
            @click.stop
          />

          <!-- 常规态：标题按钮 + 更多菜单 -->
          <template v-else>
            <el-tooltip
              :content="itemTitle(item.id, item.titleKey)"
              placement="top"
              :show-after="300"
              :offset="2"
              :disabled="!overflowMap[item.id]"
            >
              <button
                type="button"
                class="sidebar__item-main"
                :aria-current="isActiveItem(item.id) ? 'true' : undefined"
                @mouseenter="checkTitleOverflow(item.id, $event)"
                @click="onPickHistory(item, itemTitle(item.id, item.titleKey))"
              >
                <span class="sidebar__item-text">{{ itemTitle(item.id, item.titleKey) }}</span>
              </button>
            </el-tooltip>

            <!-- 状态指示（真实语义，见 design-system 规范）：
                 replying=智能体正在回复(灰色转圈)；done=已完成未读(绿点，点击条目即已读、绿点消失)；
                 waiting=等待回复，有用户待确认的问题(橙标签)。更多出现时自动左移。 -->
            <span v-if="effectiveStatus(item)" class="sidebar__item-status">
              <span v-if="effectiveStatus(item) === 'replying'" class="sidebar__spinner" aria-label="正在回复" />
              <span v-else-if="effectiveStatus(item) === 'done'" class="sidebar__dot" aria-label="已完成未读" />
              <span v-else-if="effectiveStatus(item) === 'waiting'" class="sidebar__tag sidebar__tag--waiting">{{ t('history.status.waiting') }}</span>
            </span>

            <!-- hover 显示「更多」：置顶 / 重命名 / 删除 -->
            <el-dropdown
              trigger="click"
              placement="bottom-start"
              popper-class="sidebar__menu-popper"
              @visible-change="(v: boolean) => (openMenuId = v ? item.id : null)"
              @command="(cmd: string) => {
                if (cmd === 'pin') togglePin(item.id)
                else if (cmd === 'rename') startRename(item.id, itemTitle(item.id, item.titleKey))
                else if (cmd === 'delete') deleteItem(item.id)
              }"
            >
              <button
                type="button"
                class="sidebar__item-more"
                :class="{ 'sidebar__item-more--open': openMenuId === item.id }"
                :aria-label="t('history.more')"
                @click.stop
              >
                <IconMore :size="16" />
              </button>
              <template #dropdown>
                <el-dropdown-menu class="sidebar__menu">
                  <el-dropdown-item command="rename">
                    <IconEdit :size="16" class="sidebar__menu-icon" />
                    {{ t('history.menu.rename') }}
                  </el-dropdown-item>
                  <el-dropdown-item command="pin">
                    <IconPushpin :size="16" class="sidebar__menu-icon" />
                    {{ pinnedMap[item.id] ? t('history.menu.unpin') : t('history.menu.pin') }}
                  </el-dropdown-item>
                  <el-dropdown-item command="delete" divided class="sidebar__menu-item--danger">
                    <IconDelete :size="16" class="sidebar__menu-icon" />
                    {{ t('history.menu.delete') }}
                  </el-dropdown-item>
                </el-dropdown-menu>
              </template>
            </el-dropdown>
          </template>
        </div>
      </div>
    </div>

    <!-- 底部：用户信息（点击弹菜单）+ 语言切换 -->
    <footer class="sidebar__footer">
      <el-dropdown
        trigger="click"
        placement="top-start"
        popper-class="sidebar__menu-popper"
        class="sidebar__user-dropdown"
        @command="(cmd: string) => { if (cmd === 'admin') onAdminCenter(); else if (cmd === 'logout') onLogout() }"
      >
        <button type="button" class="sidebar__user" :aria-label="t('user.name')">
          <img class="sidebar__user-avatar" :src="avatarHarry" :alt="t('user.name')" />
          <span class="sidebar__user-meta">
            <span class="sidebar__user-name">{{ t('user.name') }}</span>
            <el-tooltip :content="t('user.region')" placement="top" :show-after="300">
              <span class="sidebar__user-region">{{ t('user.region') }}</span>
            </el-tooltip>
          </span>
        </button>
        <template #dropdown>
          <el-dropdown-menu class="sidebar__menu">
            <el-dropdown-item command="admin">
              <IconSettings :size="16" class="sidebar__menu-icon" />
              {{ t('user.menu.adminCenter') }}
            </el-dropdown-item>
            <el-dropdown-item command="logout" class="sidebar__menu-item--danger">
              <IconPoweroff :size="16" class="sidebar__menu-icon" />
              {{ t('user.menu.logout') }}
            </el-dropdown-item>
          </el-dropdown-menu>
        </template>
      </el-dropdown>

      <el-tooltip :content="t('lang.switchTo')" placement="top">
        <button type="button" class="sidebar__lang" :aria-label="t('lang.switchTo')" @click="toggleLocale">
          <IconLanguage :size="14" />
          {{ locale === 'zh' ? 'EN' : '中' }}
        </button>
      </el-tooltip>
    </footer>

    <!-- 搜索历史对话弹窗（标题/关闭走全局 dialog 规范）-->
    <el-dialog
      v-model="searchVisible"
      :title="t('history.search.title')"
      width="560"
      align-center
      append-to-body
      class="history-search-dialog"
    >
      <SearchInput
        v-model="searchKeyword"
        :placeholder="t('history.search.placeholder')"
        autofocus
      />

      <ul v-if="searchResults.length" class="history-search__list">
        <li v-for="item in searchResults" :key="item.id">
          <button type="button" class="history-search__item" @click="onPickSearchResult(item)">
            <span class="history-search__title">
              <template v-for="(p, i) in splitByKeyword(itemTitle(item.id, item.titleKey))" :key="i">
                <mark v-if="p.hit" class="history-search__hit">{{ p.text }}</mark>
                <template v-else>{{ p.text }}</template>
              </template>
            </span>
            <span class="history-search__group">{{ t(`history.group.${pinnedMap[item.id] ? 'pinned' : item.group}`) }}</span>
          </button>
        </li>
      </ul>
      <p v-else class="history-search__empty">{{ t('history.search.empty') }}</p>
    </el-dialog>

    <!-- 删除历史对话确认弹窗（标题/关闭/按钮全走全局 dialog 规范）-->
    <el-dialog
      v-model="deleteVisible"
      :title="t('history.delete.title')"
      width="420"
      align-center
      append-to-body
    >
      <p>{{ t('history.delete.confirm') }}</p>
      <template #footer>
        <el-button @click="deleteVisible = false">
          {{ t('history.delete.cancel') }}
        </el-button>
        <el-button type="danger" @click="confirmDelete">
          {{ t('history.delete.ok') }}
        </el-button>
      </template>
    </el-dialog>
  </aside>
</template>

<style scoped lang="scss">
.sidebar {
  display: flex;
  flex-direction: column;
  width: 260px;
  height: 100%;
  background: var(--ads-fill-1); // fill-light（= Element --el-fill-color-light）

  // 抽屉态：宽 320，右侧加分隔 + 阴影浮起
  &--drawer {
    width: 320px;
    border-right: 1px solid var(--ads-border-2);
    box-shadow: var(--ads-shadow-3);
  }
}

/* ---- 顶部 logo ---- */
.sidebar__head {
  display: flex;
  align-items: center;
  gap: 4px; // logo 与产品名间距 4px
  height: 56px;
  padding: 0 12px;
}

.sidebar__logo {
  width: 36px;
  height: 36px;
  flex-shrink: 0;
  object-fit: contain;
}

.sidebar__product {
  flex: 1;
  min-width: 0;
  font-size: 16px;
  font-weight: 600;
  color: var(--ads-text-1);
}

.sidebar__collapse {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  flex-shrink: 0;
  color: var(--ads-text-2); // #4E5969 对应 color-text-2
  background: none;
  border: none;
  border-radius: 50%; // icon 按钮 hover 底色圆形（全站统一）
  cursor: pointer;

  &:hover {
    background: var(--ads-fill-2); // hover 底用 color-fill-2
  }
}

/* ---- 新对话按钮 ---- */
.sidebar__new {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  height: 40px;
  margin: 4px 12px 8px;
  font-size: 14px;
  font-weight: 500;
  color: var(--ads-on-primary);
  background: var(--ads-primary);
  border: none;
  border-radius: var(--ads-radius-card);
  cursor: pointer;
  transition: background 0.15s;

  &:hover {
    background: var(--ads-primary-hover);
  }
}

/* ---- 历史问题 ---- */
.sidebar__history {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 8px 8px 12px;
}

.sidebar__history-label {
  margin: 0 0 4px;
  padding: 0 6px;
  font-size: 12px;
  font-weight: 600; // 「历史问题」标题加粗
  color: var(--ads-text-2);
}

.sidebar__group {
  padding-top: 8px;
}

.sidebar__group-title {
  display: flex;
  align-items: center;
  gap: 4px;
  margin: 0 0 2px;
  padding: 0 6px;
  font-size: 12px;
  color: var(--ads-text-3);
}

.sidebar__group-pin {
  color: var(--ads-text-3);
}

.sidebar__item {
  position: relative;
  display: flex;
  align-items: center;
  width: 100%;
  height: 32px;
  margin-bottom: 2px; // 每条历史对话之间间隔 +2px
  border-radius: var(--ads-radius-base); // 选中/hover 底色圆角 6px
  color: var(--ads-text-2);

  &:hover {
    background: var(--ads-fill-2); // hover 底用 color-fill-2
    color: var(--ads-text-1);

    // hover 时「更多」按钮出现并占位（状态指示随之左移）
    .sidebar__item-more {
      width: 24px;
      margin-right: 4px;
      opacity: 1;
    }
  }

  // 选中某个历史问题：白底 + 文字加粗，比 hover（fill-2）更明确
  &--active {
    background: var(--ads-bg-white);
    color: var(--ads-text-1);
    box-shadow: var(--ads-shadow-xs); // 轻阴影（比 shadow-1 更小）

    &:hover {
      background: var(--ads-bg-white);
    }

    .sidebar__item-text {
      font-weight: 600;
    }
  }
}

// 条目主体（点击发起对话）：占满剩余宽度
.sidebar__item-main {
  display: flex;
  align-items: center;
  gap: 4px;
  flex: 1;
  min-width: 0;
  height: 100%;
  padding: 0 6px;
  font-size: 14px;
  color: inherit;
  background: none;
  border: none;
  border-radius: var(--ads-radius-base);
  cursor: pointer;
  text-align: left;
}

.sidebar__item-text {
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}

// 内联重命名输入框：撑满条目，复用条目的字号与内边距
.sidebar__item-edit {
  width: 100%;
  height: 100%;
  padding: 0 6px;
  font-size: 14px;
  font-family: inherit;
  color: var(--ads-text-1);
  background: var(--ads-bg-white);
  border: 1px solid var(--ads-primary);
  border-radius: var(--ads-radius-card);
  outline: none;
  box-sizing: border-box;
}

/* 历史对话状态指示（标题右侧，更多出现时自动左移——flex 布局天然左移）*/
.sidebar__item-status {
  display: inline-flex;
  align-items: center;
  flex-shrink: 0;
  margin-right: 8px; // 距条目右内边距
}

/* 正在回复：灰色 CSS 旋转 spinner（细圆环）*/
.sidebar__spinner {
  width: 14px;
  height: 14px;
  border: 2px solid var(--ads-border-3); // 灰环
  border-top-color: var(--ads-text-3); // 深一档形成转动缺口
  border-radius: 50%;
  animation: sidebar-spin 0.8s linear infinite;
}

@keyframes sidebar-spin {
  to {
    transform: rotate(360deg);
  }
}

/* 已完成：绿色小圆点 */
.sidebar__dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--ads-success);
}

/* 状态标签基础样式 */
.sidebar__tag {
  padding: 1px 8px;
  font-size: 12px;
  line-height: 18px;
  border-radius: var(--ads-radius-base);
  white-space: nowrap;
}

/* 等待回复：浅橙底 + 橙字（对标截图）*/
.sidebar__tag--waiting {
  color: var(--ads-warning-dark);
  background: var(--ads-warning-dark-bg);
}

// 「更多」按钮：默认隐藏且不占位（状态指示贴右）；hover 条目 / 菜单打开时才出现并占位（把状态挤左）
.sidebar__item-more {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  width: 0; // 默认不占位
  height: 24px;
  margin-right: 0;
  opacity: 0;
  overflow: hidden;
  color: var(--ads-text-2);
  background: none;
  border: none;
  border-radius: 50%; // icon 按钮 hover 底色圆形（全站统一）
  cursor: pointer;
  transition: opacity 0.15s, background 0.15s, color 0.15s;

  // hover 底改浅：用低透明度灰叠加（比 fill-3 浅，但在 fill-2 的条目底上仍可区分）
  &:hover {
    background: var(--ads-overlay-hover-strong);
    color: var(--ads-text-1);
  }

  // 菜单打开：常显 + 占位 + 选中态
  &--open {
    width: 24px;
    margin-right: 4px;
    opacity: 1;
    color: var(--ads-text-1);
    background: var(--ads-overlay-hover-strong);
  }
}

// 下拉菜单项左侧图标间距由非 scoped 的菜单容器 gap 控制

/* ---- 底部用户 ---- */
.sidebar__footer {
  position: relative;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px;

  // 顶部分隔线：左右各留 12px（不贯穿满宽）
  &::before {
    content: '';
    position: absolute;
    top: 0;
    left: 12px;
    right: 12px;
    height: 1px;
    background: var(--ads-border-2);
  }
}

// 用户下拉容器占满剩余宽度
.sidebar__user-dropdown {
  flex: 1;
  min-width: 0;
}

// 用户信息按钮（点击弹菜单）
.sidebar__user {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  padding: 4px 6px;
  background: none;
  border: none;
  border-radius: var(--ads-radius-card);
  cursor: pointer;
  text-align: left;

  &:hover {
    background: var(--ads-fill-2);
  }
}

.sidebar__user-avatar {
  width: 32px;
  height: 32px;
  flex-shrink: 0;
  object-fit: cover;
  border-radius: 50%;
}

.sidebar__user-meta {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-width: 0;
  line-height: 1.3;
}

.sidebar__user-name {
  font-size: 12px; // 哈利 12px
  font-weight: 600; // 加粗
  color: var(--ads-text-1);
}

.sidebar__user-region {
  font-size: 12px;
  color: var(--ads-text-3);
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
  max-width: 100%;
}

.sidebar__lang {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 32px;
  flex-shrink: 0;
  padding: 0 10px;
  font-size: 12px;
  font-weight: 500;
  color: var(--ads-text-1);
  background: var(--ads-bg-white);
  border: 1px solid var(--ads-border-2);
  border-radius: var(--ads-radius-pill);
  cursor: pointer;

  &:hover {
    background: var(--ads-fill-2);
  }
}
</style>

<!-- 非 scoped：ElDropdown 菜单 / ElMessageBox 都 teleport 到 body（参考站点样式还原） -->
<style lang="scss">
/* popper 外层容器：圆角 + 去掉默认方角边框/箭头，由内层菜单承载描边 */
.sidebar__menu-popper.el-popper {
  border: none;
  border-radius: 12px;
  background: transparent;
  box-shadow: none;
  padding: 0;

  // 隐藏 Element 默认的小箭头
  .el-popper__arrow {
    display: none;
  }
}

/* 历史「更多」下拉菜单容器：大圆角 + 阴影 + 内边距 */
.sidebar__menu.el-dropdown-menu {
  padding: 6px;
  border-radius: 12px;
  box-shadow: var(--ads-shadow-3);
  border: 1px solid var(--ads-border-2);
  overflow: hidden; // 确保内容裁切到圆角内

  // 菜单项：图标与文字间距大、项带内边距与圆角、hover 浅灰圆角背景
  .el-dropdown-menu__item {
    gap: 10px;
    height: 40px;
    padding: 0 16px 0 12px;
    margin: 2px 0;
    font-size: 14px;
    color: var(--ads-text-1);
    border-radius: 8px;
    line-height: 1;

    &:not(.is-disabled):hover,
    &:not(.is-disabled):focus {
      color: var(--ads-text-1);
      background: var(--ads-fill-2);
    }

    // 分隔线：左右贴合菜单内边距，上下留白
    &.el-dropdown-menu__item--divided {
      margin-top: 6px;
      border-top: 1px solid var(--ads-border-2);

      // 去掉 Element 默认的伪元素分隔条（避免双线）
      &::before {
        display: none;
      }
    }
  }
}

// 下拉菜单危险项（退出登录 / 删除对话）：red-6
// 加 .sidebar__menu 前缀提升特异性，覆盖菜单容器的 text-1 默认色
.sidebar__menu.el-dropdown-menu .el-dropdown-menu__item.sidebar__menu-item--danger {
  color: var(--ads-danger); // red-6 = #F53F3F

  // 图标继承文字色
  .arco-icon {
    color: var(--ads-danger);
  }

  &:not(.is-disabled):hover,
  &:not(.is-disabled):focus {
    color: var(--ads-danger);
    background: var(--ads-danger-bg);
  }
}

// 菜单项左侧图标间距（由容器 gap 控制，这里清掉旧的 margin）
.sidebar__menu-icon {
  margin-right: 0;
}

/* 搜索历史对话弹窗：搜索框 + 结果列表 */
.history-search-dialog .el-dialog__body {
  padding-top: 4px;
  padding-bottom: 16px; // 底部留白 16px
}

.history-search__list {
  max-height: 360px;
  margin: 12px 0 0;
  padding: 0;
  overflow-y: auto;
  list-style: none;
}

.history-search__item {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  height: 40px;
  padding: 0 10px;
  margin-bottom: 2px;
  font-size: 14px;
  color: var(--ads-text-1);
  background: none;
  border: none;
  border-radius: var(--ads-radius-base);
  cursor: pointer;
  text-align: left;

  &:hover {
    background: var(--ads-fill-2);
  }
}

.history-search__title {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.history-search__hit {
  color: var(--ads-primary);
  background: none;
  font-weight: 600;
}

.history-search__group {
  flex-shrink: 0;
  font-size: 12px;
  color: var(--ads-text-3);
}

.history-search__empty {
  margin: 16px;
  font-size: 14px;
  color: var(--ads-text-3);
  text-align: center;
}

</style>
