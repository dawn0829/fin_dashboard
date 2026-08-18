<template>
  <div class="finance-shell">
    <ToolBar
      :tools="navTools"
      :active-id="activeNavId"
      @tool-select="onToolSelect"
    >
      <template #logo>
        <div class="brand-mark">
          <span class="brand-title">Finance Core</span>
          <span class="brand-subtitle">Taiwan Market</span>
        </div>
      </template>
    </ToolBar>

    <main
      class="finance-shell-main"
      :class="layoutStore.isToolbarCollapsed ? 'is-toolbar-collapsed' : ''"
    >
      <RouterView />
    </main>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { RouterView, useRoute, useRouter } from 'vue-router'
import ToolBar from '../components/ToolBar.vue'
import { useLayoutStore } from '../stores/layoutStore.js'

const layoutStore = useLayoutStore()
const route = useRoute()
const router = useRouter()

const navTools = [
  { id: 'home', label: '大盤總覽', route: '/', iconSvg: '<span class="nav-glyph">⌂</span>' },
  { id: 'realtime', label: '個股即時資訊', route: '/realtime', iconSvg: '<span class="nav-glyph">⌁</span>' },
  { id: 'rankList', label: 'EPS / 本益比排行', route: '/rankList', iconSvg: '<span class="nav-glyph">≡</span>' },
  { id: 'compare', label: '選股比較', route: '/compare', iconSvg: '<span class="nav-glyph">⇄</span>' },
]

const activeNavId = computed(() => {
  return navTools.find((tool) => tool.route === route.path)?.id ?? 'home'
})

const onToolSelect = (toolId) => {
  const tool = navTools.find((item) => item.id === toolId)
  if (tool && tool.route !== route.path) router.push(tool.route)
}
</script>

<style scoped>
.finance-shell {
  width: 100%;
  height: 100vh;
  overflow: hidden;
  background: #edf2f7;
  color: #1e293b;
}

.brand-mark {
  display: flex;
  flex-direction: column;
  padding: 0 16px;
  line-height: 1.1;
}

.brand-title {
  color: #0f4c81;
  font-size: 19px;
  font-weight: 800;
  letter-spacing: 0;
}

.brand-subtitle {
  margin-top: 4px;
  color: #64748b;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.finance-shell-main {
  height: 100vh;
  margin-left: 290px;
  overflow: hidden;
  transition: margin-left 0.3s ease;
}

.finance-shell-main.is-toolbar-collapsed {
  margin-left: 85px;
}

:deep(.nav-glyph) {
  display: inline-flex;
  width: 20px;
  height: 20px;
  align-items: center;
  justify-content: center;
  font-size: 18px;
  font-weight: 800;
  line-height: 1;
}

@media (max-width: 767px) {
  .finance-shell-main,
  .finance-shell-main.is-toolbar-collapsed {
    margin-left: 0;
    overflow-y: auto;
  }
}
</style>
