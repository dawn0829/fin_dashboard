import { defineStore } from 'pinia'
import { ref } from 'vue'

export const useLayoutStore = defineStore('layout', () => {
  // 控制左側工具列收合狀態（手機預設關閉，桌面預設開啟）
  const isToolbarCollapsed = ref(typeof window !== 'undefined' && window.innerWidth < 768)
  
  // 控制右側抽屜面板收合狀態 (預設展開，配合 AppLayout 75% 分割)
  const isRightPanelCollapsed = ref(false)
  
  // 控制全螢幕狀態
  const isFullscreen = ref(false)
  
  // 控制上方浮動面板收合狀態
  const isFloatingCollapsed = ref(false)
  
  // 控制底部狀態列/時間軸收合狀態
  const isBottomBarCollapsed = ref(false)

  const toggleToolbar = () => {
    isToolbarCollapsed.value = !isToolbarCollapsed.value
  }

  const toggleRightPanel = () => {
    isRightPanelCollapsed.value = !isRightPanelCollapsed.value
  }

  const toggleFullscreen = () => {
    isFullscreen.value = !isFullscreen.value
    if (isFullscreen.value) {
      isToolbarCollapsed.value = true
      isRightPanelCollapsed.value = true
      isFloatingCollapsed.value = true
      isBottomBarCollapsed.value = true
    } else {
      isToolbarCollapsed.value = false
      isRightPanelCollapsed.value = false
      isFloatingCollapsed.value = false
      isBottomBarCollapsed.value = false
    }
  }

  const toggleFloating = () => {
    isFloatingCollapsed.value = !isFloatingCollapsed.value
  }

  const toggleBottomBar = () => {
    isBottomBarCollapsed.value = !isBottomBarCollapsed.value
  }

  return {
    isToolbarCollapsed,
    isRightPanelCollapsed,
    isFullscreen,
    isFloatingCollapsed,
    isBottomBarCollapsed,
    
    toggleToolbar,
    toggleRightPanel,
    toggleFullscreen,
    toggleFloating,
    toggleBottomBar,
  }
})
