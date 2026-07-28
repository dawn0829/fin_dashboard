<template>
  <div class="h-full w-full relative z-10"
       :class="collapsed ? '' : 'shadow-[-4px_0_15px_-3px_rgba(0,0,0,0.1)]'">
       
    <!-- 展開/收合控制按鈕 (獨立於 overflow-hidden 之外) -->
    <button 
      class="absolute top-1/2 -translate-y-1/2 w-[40px] h-[64px] bg-[#004f99] border border-[#004f99]/20 border-r-0 rounded-l-[8px] shadow-[-2px_0_5px_-2px_rgba(0,0,0,0.1)] flex items-center justify-center cursor-pointer hover:bg-[#003d7a] z-20 text-white transition-all duration-300"
      :class="collapsed ? '-left-[35px]' : '-left-[40px]'"
      @click="toggle"
      :title="collapsed ? '展開面板' : '收合面板'"
    >
      <svg xmlns="http://www.w3.org/2000/svg" class="w-6 h-6 transition-transform duration-300" :class="collapsed ? 'rotate-180' : ''" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6-6-6"/></svg>
    </button>

    <!-- 內容包裝層：負責裁切內部內容 -->
    <div class="h-full w-full bg-white border-l border-gray-200 overflow-hidden relative">
      <div class="flex flex-col h-full w-full min-w-[320px] max-w-full">
        <!-- 面板頭部 -->
        <header class="shrink-0 h-[60px] px-5 flex items-center justify-between border-b border-gray-100 bg-white">
          <div class="flex items-center gap-3">
            <slot name="header">
              <h2 class="text-base font-bold text-[#1a3a6a] m-0">面板標題</h2>
            </slot>
          </div>
          <button 
            class="p-1.5 rounded-md text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors"
            @click="toggle"
            title="關閉"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
          </button>
        </header>
        
        <!-- 面板內容 -->
        <div class="flex-1 overflow-y-auto w-full custom-scrollbar">
          <slot>
            <!-- 預設內容插槽 -->
          </slot>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
const props = defineProps({
  collapsed: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['toggle'])

const toggle = () => {
  emit('toggle')
}
</script>

<style scoped>
.custom-scrollbar::-webkit-scrollbar {
  width: 6px;
}
.custom-scrollbar::-webkit-scrollbar-track {
  background: transparent;
}
.custom-scrollbar::-webkit-scrollbar-thumb {
  background-color: #cbd5e1;
  border-radius: 10px;
}
</style>
