<template>
  <div class="absolute top-5 left-5 z-[100] pointer-events-auto">
    <div class="bg-white/95 backdrop-blur rounded-xl shadow-lg border border-gray-200/60 p-4 transition-all duration-300 w-[320px]">
      
      <!-- 面板標題列 -->
      <div class="flex items-center justify-between mb-4 pb-2 border-b border-gray-100">
        <div class="flex items-center gap-2">
          <slot name="icon">
             <svg xmlns="http://www.w3.org/2000/svg" class="w-5 h-5 text-[#1a5ea8]" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"></circle><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path></svg>
          </slot>
          <slot name="title">
            <h3 class="text-base font-bold text-[#1a3a6a] m-0 tracking-wide">浮動面板標題</h3>
          </slot>
        </div>
      </div>

      <!-- 面板內容 -->
      <div class="flex flex-col gap-4">
        <slot>
          <!-- 預設表單/內容區 -->
        </slot>
      </div>

    </div>
  </div>
</template>

<script setup>
// 這是一個通用浮動面板的骨架，可用來替換 ConditionSettings.vue 
</script>

<style scoped>
</style>
