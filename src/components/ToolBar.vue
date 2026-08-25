<template>
  <div class="absolute left-0 top-0 h-screen flex z-40 pointer-events-none ui-typography">
    
    <!-- Mobile Sidebar Menu Button -->
    <button 
      class="md:hidden fixed left-5 top-5 h-10 w-10 text-white bg-[#004f99] flex items-center justify-center rounded-lg z-50 transition-colors hover:bg-[#003d7a] pointer-events-auto shadow-md"
      @click="toggleCollapse"
    >
      <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="4" x2="20" y1="12" y2="12"/><line x1="4" x2="20" y1="6" y2="6"/><line x1="4" x2="20" y1="18" y2="18"/></svg>
    </button>

    <div class="relative flex flex-col h-full bg-white/95 border-r border-gray-200 shadow-lg backdrop-blur-sm pointer-events-auto transition-all duration-300 ease-in-out w-[290px] z-40"
         :class="collapsed ? '-translate-x-full md:translate-x-0 md:w-[85px]' : 'translate-x-0'">
      
      <!-- Logo 區塊 (提供 slot 以供自訂) -->
      <header class="flex h-[85px] shrink-0 items-center gap-2 overflow-hidden" :class="collapsed ? 'justify-center px-0' : 'justify-between pl-[72px] md:pl-1 pr-5'">
        <a href="/" 
           class="items-center gap-3 no-underline cursor-pointer transition-opacity duration-200 hover:opacity-85 shrink-0"
           :class="collapsed ? 'hidden md:hidden' : 'flex'">
           <slot name="logo">
             <div class="text-xl font-bold text-[#1a5ea8] tracking-wider whitespace-nowrap px-4">LOGO</div>
           </slot>
        </a>
        <button type="button" @click="toggleCollapse" 
                class="shrink-0 h-[35px] w-[35px] text-white border-none cursor-pointer hidden md:flex bg-[#004f99] items-center justify-center rounded-lg transition-colors duration-300 z-50 hover:bg-[#003d7a]"
                :title="collapsed ? '展開工具列' : '收合工具列'">
          <svg xmlns="http://www.w3.org/2000/svg" class="w-6 h-6 transition-transform duration-300" :class="collapsed ? 'rotate-180' : ''" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg>
        </button>
      </header>

      <!-- Nav Items -->
      <nav class="flex flex-col flex-1 min-h-0 pb-0 overflow-hidden transition-all duration-300"
           style="scrollbar-width: thin; scrollbar-color: transparent transparent;">
           
        <!-- 工具列表 (使用外部傳入的 tools prop，或提供預設) -->
        <div class="flex flex-col flex-1 gap-1 overflow-y-auto overflow-x-hidden w-full pb-5 pt-4">
          <template v-for="tool in menuTools" :key="tool.id">
            <button
              type="button"
              class="flex items-center gap-3 px-[15px] py-[11px] bg-transparent border border-transparent rounded-lg cursor-pointer font-sans text-[14px] font-medium text-[#000d1a] text-left transition-all duration-300 whitespace-nowrap w-full hover:bg-[#e6f0fa] hover:text-[#1a5ea8]"
              :class="[
                collapsed ? 'md:justify-center md:px-0' : '',
                resolvedActiveTool === tool.id ? 'bg-[#e6f0fa] text-[#1a5ea8]' : ''
              ]"
              :title="tool.label"
              @click="selectTool(tool.id)"
            >
              <!-- Icon Slot -->
              <span class="w-5 h-5 shrink-0 flex items-center justify-center" v-html="tool.iconSvg || '<div class=\'w-3 h-3 bg-gray-400 rounded-full\'></div>'"></span>
              
              <span class="leading-tight overflow-hidden text-ellipsis whitespace-nowrap transition-opacity duration-300 opacity-100 flex-1"
                    :class="collapsed ? 'hidden md:hidden' : 'inline'">
                {{ tool.label }}
              </span>
            </button>
          </template>
        </div>
      </nav>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useLayoutStore } from '../stores/layoutStore'

const layoutStore = useLayoutStore()
const collapsed = computed(() => layoutStore.isToolbarCollapsed)

const emit = defineEmits(['tool-select'])

const props = defineProps({
  activeId: {
    type: String,
    default: '',
  },
  tools: {
    type: Array,
    default: () => [
      { id: 'tool1', label: '功能一', iconSvg: '' },
      { id: 'tool2', label: '功能二', iconSvg: '' },
      { id: 'tool3', label: '功能三', iconSvg: '' }
    ]
  }
})

const menuTools = computed(() => props.tools)
const activeTool = ref(null)
const resolvedActiveTool = computed(() => props.activeId || activeTool.value)

const toggleCollapse = () => {
  layoutStore.toggleToolbar()
}

const selectTool = (id) => {
  activeTool.value = id
  emit('tool-select', id)

  if (typeof window !== 'undefined' && window.innerWidth < 768) {
    layoutStore.isToolbarCollapsed = true
  }
}
</script>

<style scoped>
.ui-typography {
  font-family: inherit;
}
.overflow-y-auto::-webkit-scrollbar {
  width: 6px;
}
</style>
