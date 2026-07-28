<template>
  <div 
    class="absolute bottom-[3vh] left-5 z-20 flex flex-col items-stretch gap-2 w-[calc(100%-32px)] max-w-[1000px] transition-transform duration-300 pointer-events-none"
    :class="{ 'translate-y-[calc(100%+3vh)]': collapsed }"
  >
    <!-- 收合/展開按鈕 -->
    <button 
      class="absolute -top-[18px] left-1/2 -translate-x-1/2 flex items-center justify-center w-12 h-5 p-0 text-[#004f99] border border-[#004f99]/25 border-b-0 rounded-t-lg cursor-pointer shadow-[0_-2px_6px_rgba(0,0,0,0.1)] transition-colors duration-150 bg-gradient-to-br from-[#f0f0f0] via-[#ececec] to-[#d8d8d8] hover:bg-[#004f99] hover:text-white pointer-events-auto"
      @click="toggle"
      :title="collapsed ? '展開面板' : '收合面板'"
    >
      <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4 transition-transform duration-300" :class="collapsed ? 'rotate-180' : ''" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>
    </button>

    <!-- 控制面板內容區 -->
    <div 
      class="flex items-center gap-3 p-2.5 text-gray-800 bg-gradient-to-br from-[#f0f0f0] via-[#ececec] to-[#d8d8d8] border border-gray-300 rounded-lg shadow-lg transition-all duration-300 pointer-events-auto"
      :class="{ 'opacity-0 pointer-events-none translate-y-5': collapsed, 'opacity-100 translate-y-0': !collapsed }"
    >
      <slot name="content">
        <!-- 預設內容 -->
        <div class="flex items-center gap-4 w-full">
           <button class="w-9 h-9 flex items-center justify-center bg-[#2c4b7c] text-white hover:bg-[#1a2f50] transition-colors rounded">
             <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="5 3 19 12 5 21 5 3"/></svg>
           </button>
           <div class="flex-1 bg-white h-4 rounded border border-gray-300"></div>
        </div>
      </slot>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'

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
</style>
