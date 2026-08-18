<template>
  <div class="absolute left-0 top-0 h-screen flex z-40 pointer-events-none font-sans">
    
    <!-- Mobile Sidebar Menu Button -->
    <button 
      class="md:hidden fixed left-5 top-5 h-10 w-10 text-white bg-blue-700 flex items-center justify-center rounded-lg z-50 transition-colors hover:bg-blue-800 pointer-events-auto shadow-md"
      @click="toggleCollapse"
    >
      <span>☰</span>
    </button>

    <div class="relative flex flex-col h-full bg-white/95 border-r border-gray-200 shadow-lg backdrop-blur-sm pointer-events-auto transition-all duration-300 ease-in-out w-[290px] z-40"
         :class="collapsed ? '-translate-x-full md:translate-x-0 md:w-[85px]' : 'translate-x-0'">
      
      <!-- Logo 與系統標題 -->
      <header class="flex h-[85px] shrink-0 items-center gap-2 overflow-hidden" :class="collapsed ? 'justify-center px-0' : 'justify-between pl-4 pr-5'">
        <a href="/" 
           class="items-center gap-3 no-underline cursor-pointer transition-opacity duration-200 hover:opacity-85 shrink-0"
           :class="collapsed ? 'hidden md:hidden' : 'flex'">
           <!-- 可以替換成您的財經系統 Logo -->
          <div class="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center text-white font-bold text-xl shrink-0">
            F
          </div>
          <div class="flex flex-col leading-tight min-w-max pl-1 py-0.5">
            <span class="text-xl font-[900] text-gray-800 tracking-wide drop-shadow-sm whitespace-nowrap">FinVue3</span>
            <span class="text-xs font-bold text-gray-500 tracking-wider mt-[2px] whitespace-nowrap">財務分析系統</span>
          </div>
        </a>
        
        <!-- 收合按鈕 -->
        <button type="button" @click="toggleCollapse" 
                class="shrink-0 h-[35px] w-[35px] text-gray-500 border border-gray-200 cursor-pointer hidden md:flex bg-white items-center justify-center rounded-lg transition-colors duration-300 z-50 hover:bg-gray-100 hover:text-gray-800"
                :title="collapsed ? '展開工具列' : '收合工具列'">
          <span class="text-xl transition-transform duration-300" :class="collapsed ? 'rotate-180' : ''">◀</span>
        </button>
      </header>

      <!-- 導覽列 (Nav Items) -->
      <nav class="flex flex-col flex-1 min-h-0 pb-0 pt-4 overflow-hidden transition-all duration-300"
           style="scrollbar-width: thin; scrollbar-color: transparent transparent;">
        
        <div class="flex flex-col flex-1 gap-1 overflow-y-auto overflow-x-hidden w-full pb-5">
          
          <template v-for="menu in menus" :key="menu.id">
            <button
              type="button"
              class="flex items-center gap-3 px-[20px] py-[12px] bg-transparent border-l-4 border-transparent cursor-pointer font-sans text-[15px] font-medium text-gray-700 text-left transition-all duration-300 whitespace-nowrap w-full hover:bg-blue-50 hover:text-blue-700 hover:border-blue-700"
              :class="[
                collapsed ? 'md:justify-center md:px-0 md:border-l-0 md:hover:border-l-0' : '',
                activeMenu === menu.id ? 'bg-blue-50 text-blue-700 border-blue-700' : ''
              ]"
              :title="menu.label"
              @click="selectMenu(menu.id)"
            >
              <span class="text-xl shrink-0">{{ menu.icon }}</span>
              <span class="leading-tight overflow-hidden text-ellipsis whitespace-nowrap transition-opacity duration-300 opacity-100 flex-1"
                    :class="collapsed ? 'hidden md:hidden' : 'inline'">
                {{ menu.label }}
              </span>
            </button>
          </template>
          
        </div>
      </nav>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'

const collapsed = ref(false)
const toggleCollapse = () => { collapsed.value = !collapsed.value }

// 乾淨的選單設定
const menus = ref([
  { id: 'dashboard', label: '總覽儀表板', icon: '📊' },
  { id: 'eps-ranking', label: 'EPS 財報排行', icon: '🏆' },
  { id: 'pe-analysis', label: '本益比分析', icon: '📈' },
  { id: 'settings', label: '系統設定', icon: '⚙️' }
])

const activeMenu = ref('dashboard')
const selectMenu = (id) => { activeMenu.value = id }
</script>

<style scoped>
/* 隱藏捲軸但保留捲動功能 */
.overflow-y-auto::-webkit-scrollbar {
  width: 4px;
}
.overflow-y-auto::-webkit-scrollbar-thumb {
  background-color: #e5e7eb;
  border-radius: 4px;
}
</style>
