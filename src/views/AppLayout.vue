<template>
  <div class="app-layout-container">
    <!-- 左側導覽列 (ToolBar) -->
    <ToolBar 
      @tool-select="onToolSelect" 
    >
      <template #logo>
        <!-- 可以在這裡放新專案的 Logo -->
        <div class="text-xl font-bold text-[#1a5ea8] tracking-wider whitespace-nowrap px-4">新專案名稱</div>
      </template>
    </ToolBar>

    <!-- 主體內容區塊，使用 Split 元件進行左右分割 -->
    <Split v-model:size="mainSplitSize" 
           class="h-full transition-all duration-300 !w-full !ml-0"
           :class="layoutStore.isToolbarCollapsed ? 'md:!w-[calc(100%-85px)] md:!ml-[85px]' : 'md:!w-[calc(100%-270px)] md:!ml-[270px]'"
           @resize="onPaneResize">
           
      <!-- 左側/中間區域 (通常放地圖或主要視覺內容) -->
      <template #first>
        <div class="main-content-area w-full h-full relative">
          <!-- 在這裡放入新專案的 Map 或主要內容 -->
          <div class="bg-gray-100 w-full h-full flex items-center justify-center text-gray-400">
            Main Content (Map / Canvas)
          </div>

          <!-- 上方浮動面板 (FloatingPanel) -->
          <Transition name="floating-panel">
            <FloatingPanel
              v-show="!layoutStore.isFloatingCollapsed"
            >
              <!-- 填入浮動面板的自訂內容 -->
              <div class="p-4">Floating Settings Content</div>
            </FloatingPanel>
          </Transition>

          <!-- 收合浮動面板時的按鈕 -->
          <Transition name="floating-btn">
            <button 
              v-show="layoutStore.isFloatingCollapsed"
              @click="layoutStore.toggleFloating"
              class="absolute top-5 right-[68px] z-[200] p-2.5 bg-white/90 backdrop-blur rounded-xl shadow-md border border-gray-100 hover:bg-white text-gray-700 hover:text-[#1a5ea8] transition-colors focus:outline-none flex items-center justify-center"
              title="展開設定"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"></path><circle cx="12" cy="12" r="3"></circle></svg>
            </button>
          </Transition>

          <!-- 全螢幕切換按鈕 -->
          <button 
            @click="toggleFullscreen" 
            class="absolute top-5 right-5 z-[200] p-2.5 bg-white/90 backdrop-blur rounded-xl shadow-md border border-gray-100 hover:bg-white text-gray-700 hover:text-[#1a5ea8] transition-colors focus:outline-none"
            title="全螢幕切換"
          >
            <svg v-if="layoutStore.isFullscreen" xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 3v3a2 2 0 0 1-2 2H3m18 0h-3a2 2 0 0 1-2-2V3m0 18v-3a2 2 0 0 1 2-2h3M3 16h3a2 2 0 0 1 2 2v3"></path></svg>
            <svg v-else xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"></path></svg>
          </button>
          
          <!-- 底部控制列 (BottomBar) -->
          <BottomBar
            :collapsed="layoutStore.isBottomBarCollapsed"
            @toggle="layoutStore.toggleBottomBar"
          >
            <template #content>
              <div class="text-sm text-gray-600">Bottom Bar Content / Timeline Controls</div>
            </template>
          </BottomBar>
        </div>
      </template>

      <!-- 右側抽屜面板 (RightPanel) -->
      <template #second>
        <RightPanel 
          :collapsed="layoutStore.isRightPanelCollapsed" 
          @toggle="toggleRightPanel"
        >
          <!-- 放入右側內容，如屬性面板、列表等 -->
          <div class="p-4 text-gray-600">Right Panel Content</div>
        </RightPanel>
      </template>
    </Split>
  </div>
</template>

<script setup>
import { ref, nextTick } from 'vue'
import Split from '../components/Split.vue'
import ToolBar from '../components/ToolBar.vue'
import RightPanel from '../components/RightPanel.vue'
import FloatingPanel from '../components/FloatingPanel.vue'
import BottomBar from '../components/BottomBar.vue'
import { useLayoutStore } from '../stores/layoutStore.js'

const layoutStore = useLayoutStore()
const mainSplitSize = ref(layoutStore.isRightPanelCollapsed ? 100 : 75) // 根據 store 狀態初始化

// 處理側邊欄切換
const toggleRightPanel = () => {
  layoutStore.toggleRightPanel()
  mainSplitSize.value = layoutStore.isRightPanelCollapsed ? 100 : 75
  // 在這裡觸發 window resize 或地圖 updateSize
}

// 處理全螢幕
const toggleFullscreen = () => {
  layoutStore.toggleFullscreen()
  mainSplitSize.value = layoutStore.isRightPanelCollapsed ? 100 : 75
}

// 處理拖拉
const onPaneResize = (newSize) => {
  mainSplitSize.value = newSize
  if (layoutStore.isRightPanelCollapsed && mainSplitSize.value <= 90) {
    layoutStore.isRightPanelCollapsed = false
  } else if (!layoutStore.isRightPanelCollapsed && mainSplitSize.value >= 98) {
    layoutStore.isRightPanelCollapsed = true
  }
}

// 處理工具列選擇
const onToolSelect = (toolId) => {
  console.log('Selected Tool:', toolId)
}
</script>

<style scoped>
.app-layout-container {
  width: 100%;
  height: 100vh;
  display: flex;
  overflow: hidden;
  background-color: #f3f4f6;
}

:deep(.split-pane-2) {
  overflow: visible !important;
}

/* 浮動面板動畫 */
.floating-panel-enter-active,
.floating-panel-leave-active {
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}
.floating-panel-enter-from,
.floating-panel-leave-to {
  opacity: 0;
  transform: scale(0.95) translate(20px, -20px);
}

.floating-btn-enter-active,
.floating-btn-leave-active {
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  transition-delay: 0.1s;
}
.floating-btn-enter-from,
.floating-btn-leave-to {
  opacity: 0;
  transform: scale(0.5);
}
</style>
